from flask import Flask, jsonify, request
from flask_cors import CORS
import sqlite3
import os
from werkzeug.security import generate_password_hash, check_password_hash
import uuid


app = Flask(__name__)
CORS(app)

BASE_DIR = os.path.dirname(__file__)
DB_PATH = os.path.join(BASE_DIR, "database.db")

def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.execute("""
        CREATE TABLE IF NOT EXISTS data (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            content TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)
    conn.commit()
    init_auth_tables(conn)
    init_contact_tables(conn)

    return conn

@app.route("/api/data", methods=["GET"])
def get_data():
    conn = get_db()
    rows = conn.execute("SELECT id, content FROM data").fetchall()
    conn.close()
    return jsonify(rows)

@app.route("/api/data", methods=["POST"])
def add_data():
    content = (request.json or {}).get("content")
    if not content:
        return jsonify(success=False, error="Empty content"), 400
    conn = get_db()
    conn.execute("INSERT INTO data (content) VALUES (?)", (content,))
    conn.commit()
    conn.close()
    return jsonify(success=True)


def init_contact_tables(conn):
    conn.execute("""
        CREATE TABLE IF NOT EXISTS contact_messages (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT,
            email TEXT,
            message TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)

@app.route("/api/contact", methods=["POST"])
def submit_contact():
    data = request.json or {}
    message = (data.get("message") or "").strip()
    if not message:
        return jsonify(success=False, error="Message required"), 400
    conn = get_db()
    conn.execute(
        "INSERT INTO contact_messages (name, email, message) VALUES (?, ?, ?)",
        (data.get("name"), data.get("email"), message)
    )
    conn.commit()
    conn.close()
    return jsonify(success=True)


TOKENS = {}

def _read_auth_payload():
    data = request.get_json(silent=True) or {}
    if not data:
        # fallback for form-encoded submissions
        data = request.form.to_dict() if request.form else {}
    email = (data.get("email") or data.get("username") or "").strip().lower()
    password = (data.get("password") or "").strip()
    return email, password

def init_auth_tables(conn):
    conn.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            email TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)

@app.route("/api/auth/signup", methods=["POST"])
def auth_signup():
    email, password = _read_auth_payload()
    if not email or not password:
        return jsonify(success=False, error="Email and password required"), 400
    conn = get_db()
    try:
        conn.execute(
            "INSERT INTO users (email, password_hash) VALUES (?, ?)",
            (email, generate_password_hash(password))
        )
        conn.commit()
    except Exception:
        conn.close()
        return jsonify(success=False, error="User already exists"), 409
    conn.close()
    return jsonify(success=True)

@app.route("/api/auth/login", methods=["POST"])
def auth_login():
    email, password = _read_auth_payload()
    if not email or not password:
        return jsonify(success=False, error="Email and password required"), 400
    conn = get_db()
    row = conn.execute("SELECT id, password_hash FROM users WHERE email = ?", (email,)).fetchone()
    conn.close()
    if not row or not check_password_hash(row[1], password):
        return jsonify(success=False, error="Invalid credentials"), 401
    token = str(uuid.uuid4())
    TOKENS[token] = row[0]
    return jsonify(success=True, token=token)




@app.route("/api/health")
def health():
    return jsonify(status="ok")

if __name__ == "__main__":
    app.run(port=5001, debug=True)
