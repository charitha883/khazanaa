
// ===== NovaForge Preview Guard =====
const IS_PREVIEW = window.location.protocol === "about:";
if (IS_PREVIEW) {
  console.warn("Preview mode active: backend calls disabled");
}

document.addEventListener('DOMContentLoaded', () => {
            const navLinks = document.querySelectorAll('.nav-link, [data-nav-target]');
            const sections = document.querySelectorAll('main section');
            const cartCountSpan = document.getElementById('cart-count');
            const loginForm = document.getElementById('login-form');
            const signupForm = document.getElementById('signup-form');
            const loginError = document.getElementById('login-error');
            const loginSuccess = document.getElementById('login-success');
            const signupError = document.getElementById('signup-error');
            const signupSuccess = document.getElementById('signup-success');
            const fetchDataBtn = document.getElementById('fetch-data-btn');
            const dataOutput = document.getElementById('data-output');
            const authToggleLinks = document.querySelectorAll('[data-auth-toggle]');
            const logoutBtn = document.getElementById('logout-btn');
            const shopNowBtn = document.querySelector('.hero button');
            const productCards = document.querySelectorAll('.product-card'); // For clicking to PDP
            const mainProductImage = document.getElementById('main-product-image');
            const productThumbnails = document.querySelectorAll('.product-detail-thumbnails img');
            const variantOptions = document.querySelectorAll('.variant-options .variant-option');
            const addToCartBtns = document.querySelectorAll('.add-to-cart-btn');
            const cartItemsContainer = document.getElementById('cart-items');
            const accordions = document.querySelectorAll('.accordion-item');
            const priceRangeInput = document.getElementById('price-range');
            const priceValueSpan = document.getElementById('price-value');
            const colorOptions = document.querySelectorAll('.color-option');


            // --- Navigation Logic ---
            const showPage = (targetId) => {
                sections.forEach(section => {
                    section.classList.remove('active');
                });
                const targetSection = document.getElementById(targetId);
                if (targetSection) {
                    targetSection.classList.add('active');
                } else {
                    console.warn(`Section with ID '${targetId}' not found.`);
                }

                navLinks.forEach(link => link.classList.remove('active'));
                const activeLink = document.querySelector(`[data-nav-target="${targetId}"]`);
                if (activeLink) {
                    activeLink.classList.add('active');
                }
                 // Hide all auth related messages on page change
                [loginError, loginSuccess, signupError, signupSuccess].forEach(el => {
                    if (el) el.hidden = true;
                });

                // Scroll to top of the page when navigating
                window.scrollTo({ top: 0, behavior: 'smooth' });
            };

            navLinks.forEach(link => {
                link.addEventListener('click', (e) => {
                    e.preventDefault();
                    const target = e.currentTarget.getAttribute('data-nav-target');
                    if (target) {
                        showPage(target);
                    }
                });
            });

            // Handle "Shop Now" button on hero
            if (shopNowBtn) {
                shopNowBtn.addEventListener('click', (e) => {
                    e.preventDefault();
                    showPage('shop-page');
                });
            }

            // Initially show home page
            showPage('home-page');

            // --- Cart Logic (Client-side Placeholder) ---
            let cart = JSON.parse(localStorage.getItem('khazanaCart')) || [];

            const updateCartCount = () => {
                const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
                cartCountSpan.textContent = `(${totalItems})`;
            };

            const saveCart = () => {
                localStorage.setItem('khazanaCart', JSON.stringify(cart));
            };

            const addToCart = (productId, quantity = 1, productDetails = {}) => {
                const existingItem = cart.find(item => item.id === productId);
                if (existingItem) {
                    existingItem.quantity += quantity;
                } else {
                    cart.push({ id: productId, quantity, ...productDetails });
                }
                saveCart();
                updateCartCount();
                alert(`${productDetails.name || 'Item'} added to cart!`);
                renderCart(); // Re-render cart if on cart page
            };

            // Event delegation for "Add to Cart" buttons
            document.body.addEventListener('click', (e) => {
                if (e.target.classList.contains('add-to-cart-btn')) {
                    const productId = e.target.getAttribute('data-product-id');
                    const productCard = e.target.closest('.product-card');
                    let productDetails = {};
                    if (productCard) {
                        productDetails.name = productCard.querySelector('h3')?.textContent || 'Unknown Product';
                        productDetails.price = productCard.querySelector('.price')?.textContent || '$0.00';
                        productDetails.image = productCard.querySelector('img')?.src || 'https://via.placeholder.com/100x100';
                    } else if (e.target.closest('#product-detail-page')) {
                        // For PDP, get details from the product-detail section
                        productDetails.name = document.querySelector('#product-detail-page h2')?.textContent || 'Unknown Product';
                        productDetails.price = document.querySelector('#product-detail-page .price')?.textContent || '$0.00';
                        productDetails.image = document.getElementById('main-product-image')?.src || 'https://via.placeholder.com/100x100';
                        const selectedColor = document.querySelector('.variant-options[data-variant-type="color"] .variant-option.selected')?.getAttribute('data-variant-value');
                        const selectedSize = document.querySelector('.variant-options[data-variant-type="size"] .variant-option.selected')?.getAttribute('data-variant-value');
                        productDetails.variant = { color: selectedColor, size: selectedSize };
                        const quantityInput = document.getElementById('product-quantity');
                        const quantity = parseInt(quantityInput.value, 10) || 1;
                        addToCart(productId, quantity, productDetails);
                        return; // Exit as cart addition already handled with quantity
                    }
                    addToCart(productId, 1, productDetails);
                }
            });

            // Function to render cart items on the cart page
            const renderCart = () => {
                if (!cartItemsContainer) return;

                cartItemsContainer.innerHTML = '';
                let subtotal = 0;

                if (cart.length === 0) {
                    cartItemsContainer.innerHTML = '<p class="text-center">Your cart is empty.</p>';
                    document.getElementById('cart-subtotal').textContent = '$0.00';
                    document.getElementById('cart-shipping').textContent = '$0.00';
                    document.getElementById('cart-discount').textContent = '$0.00';
                    document.getElementById('cart-total').textContent = '$0.00';
                    document.getElementById('checkout-subtotal').textContent = '$0.00';
                    document.getElementById('checkout-shipping').textContent = '$0.00';
                    document.getElementById('checkout-discount').textContent = '$0.00';
                    document.getElementById('checkout-total').textContent = '$0.00';
                    return;
                }

                cart.forEach(item => {
                    const price = parseFloat(item.price.replace(/[^0-9.-]+/g,""));
                    const itemTotal = price * item.quantity;
                    subtotal += itemTotal;

                    const cartItemElement = document.createElement('div');
                    cartItemElement.classList.add('cart-item');
                    cartItemElement.innerHTML = `
                        <img src="${item.image}" alt="${item.name}">
                        <div class="cart-item-details">
                            <h3>${item.name}</h3>
                            ${item.variant ? `<p>${item.variant.color ? `Color: ${item.variant.color}, ` : ''}${item.variant.size ? `Size: ${item.variant.size}` : ''}</p>` : ''}
                        </div>
                        <div class="cart-item-actions">
                            <input type="number" value="${item.quantity}" min="1" data-product-id="${item.id}" class="cart-item-qty" aria-label="Quantity for ${item.name}">
                            <button class="secondary remove-from-cart-btn" data-product-id="${item.id}">Remove</button>
                        </div>
                        <div class="cart-item-price">$${itemTotal.toFixed(2)}</div>
                    `;
                    cartItemsContainer.appendChild(cartItemElement);
                });

                const shippingCost = subtotal > 0 && subtotal < 100 ? 5.00 : 0.00; // Example shipping rule
                const total = subtotal + shippingCost; // No discount applied in this demo

                document.getElementById('cart-subtotal').textContent = `$${subtotal.toFixed(2)}`;
                document.getElementById('cart-shipping').textContent = `$${shippingCost.toFixed(2)}`;
                document.getElementById('cart-discount').textContent = `-$0.00`; // Placeholder for discount
                document.getElementById('cart-total').textContent = `$${total.toFixed(2)}`;

                // Update checkout summary as well
                document.getElementById('checkout-subtotal').textContent = `$${subtotal.toFixed(2)}`;
                document.getElementById('checkout-shipping').textContent = `$${shippingCost.toFixed(2)}`;
                document.getElementById('checkout-discount').textContent = `-$0.00`;
                document.getElementById('checkout-total').textContent = `$${total.toFixed(2)}`;
            };

            // Event listeners for quantity change and remove button
            if (cartItemsContainer) {
                cartItemsContainer.addEventListener('change', (e) => {
                    if (e.target.classList.contains('cart-item-qty')) {
                        const productId = e.target.getAttribute('data-product-id');
                        const newQuantity = parseInt(e.target.value, 10);
                        const itemIndex = cart.findIndex(item => item.id === productId);
                        if (itemIndex > -1 && newQuantity >= 1) {
                            cart[itemIndex].quantity = newQuantity;
                            saveCart();
                            updateCartCount();
                            renderCart();
                        } else if (newQuantity < 1) {
                            // If quantity is set to 0 or less, remove the item
                            cart = cart.filter(item => item.id !== productId);
                            saveCart();
                            updateCartCount();
                            renderCart();
                        }
                    }
                });

                cartItemsContainer.addEventListener('click', (e) => {
                    if (e.target.classList.contains('remove-from-cart-btn')) {
                        const productId = e.target.getAttribute('data-product-id');
                        cart = cart.filter(item => item.id !== productId);
                        saveCart();
                        updateCartCount();
                        renderCart();
                    }
                });
            }

            updateCartCount();
            // Call renderCart whenever cart page is shown (or once on load if needed, but nav takes care of it)
            // Example of how to trigger renderCart when cart-page becomes active:
            const observer = new MutationObserver((mutations) => {
                mutations.forEach((mutation) => {
                    if (mutation.attributeName === 'class' && mutation.target.id === 'cart-page') {
                        if (mutation.target.classList.contains('active')) {
                            renderCart();
                        }
                    }
                });
            });
            const cartPage = document.getElementById('cart-page');
            if (cartPage) {
                observer.observe(cartPage, { attributes: true });
            }

            // --- Product Detail Page Interactions ---
            productCards.forEach(card => {
                card.addEventListener('click', (e) => {
                    if (!e.target.classList.contains('add-to-cart-btn')) { // Don't trigger if Add to Cart is clicked
                        e.preventDefault();
                        // In a real app, this would load product data based on ID
                        // For this demo, just show the placeholder PDP
                        showPage('product-detail-page');
                        // Optionally update PDP content based on card clicked
                        // Example: mainProductImage.src = card.querySelector('img').src;
                        // document.querySelector('#product-detail-page h2').textContent = card.querySelector('h3').textContent;
                        // document.querySelector('#product-detail-page .price').textContent = card.querySelector('.price').textContent;
                    }
                });
            });

            productThumbnails.forEach(thumbnail => {
                thumbnail.addEventListener('click', () => {
                    mainProductImage.src = thumbnail.getAttribute('data-full-src');
                    productThumbnails.forEach(t => t.classList.remove('active'));
                    thumbnail.classList.add('active');
                });
            });

            variantOptions.forEach(option => {
                option.addEventListener('click', () => {
                    const parent = option.closest('.variant-options');
                    parent.querySelectorAll('.variant-option').forEach(opt => opt.classList.remove('selected'));
                    option.classList.add('selected');
                    // In a real app, this would update stock, price, etc. based on variant
                    const stockSpan = document.getElementById('current-stock');
                    if (stockSpan) stockSpan.textContent = Math.floor(Math.random() * 20) + 5; // Mock stock update
                });
            });

            // --- Auth Forms Logic ---
            const showAuthForm = (formType) => {
                showPage(formType === 'login' ? 'login-page' : 'signup-page');
            };

            authToggleLinks.forEach(link => {
                link.addEventListener('click', (e) => {
                    e.preventDefault();
                    showAuthForm(e.target.getAttribute('data-auth-toggle'));
                });
            });

            // Set account page to show login/signup if not authenticated (placeholder)
            document.querySelector('[data-nav-target="account-page"]').addEventListener('click', (e) => {
                e.preventDefault();
                // In a real app, check if user is logged in
                const isLoggedIn = localStorage.getItem('khazanaAuthToken'); // Mock check
                if (isLoggedIn) {
                    showPage('account-page');
                } else {
                    showAuthForm('login');
                }
            });

            if (loginForm) {
                loginForm.addEventListener('submit', async (e) => {
                    e.preventDefault();
                    loginError.hidden = true;
                    loginSuccess.hidden = true;
                    const email = document.getElementById('login-email').value;
                    const password = document.getElementById('login-password').value;

                    try {
                        const response = await fetch('http://localhost:5001/api/auth/login', {
                            method: 'POST',
                            headers: {
                                'Content-Type': 'application/json'
                            },
                            body: JSON.stringify({ email, password })
                        });

                        const data = await response.json();

                        if (response.ok) {
                            loginSuccess.textContent = data.message || 'Login successful!';
                            loginSuccess.hidden = false;
                            // *** AUTHENTICATION SUCCESS ***
                            // In a real application:
                            // 1. Save the received JWT token (e.g., in localStorage)
                            localStorage.setItem('khazanaAuthToken', data.token); // Assuming 'token' field
                            // 2. Redirect to account page or dashboard
                            showPage('account-page');
                            // 3. Update UI to show logged-in state (e.g., change 'Account' button text to 'My Profile')
                            console.log('Login successful. Token:', data.token);
                        } else {
                            loginError.textContent = data.message || 'Login failed. Please check your credentials.';
                            loginError.hidden = false;
                            console.error('Login failed:', data.message);
                        }
                    } catch (error) {
                        loginError.textContent = 'Could not connect to the authentication server. Please try again later.';
                        loginError.hidden = false;
                        console.error('Network error during login:', error);
                    }
                });
            }

            if (signupForm) {
                signupForm.addEventListener('submit', async (e) => {
                    e.preventDefault();
                    signupError.hidden = true;
                    signupSuccess.hidden = true;
                    const email = document.getElementById('signup-email').value;
                    const password = document.getElementById('signup-password').value;
                    const confirmPassword = document.getElementById('signup-confirm-password').value;

                    if (password !== confirmPassword) {
                        signupError.textContent = 'Passwords do not match.';
                        signupError.hidden = false;
                        return;
                    }

                    try {
                        const response = await fetch('http://localhost:5001/api/auth/signup', {
                            method: 'POST',
                            headers: {
                                'Content-Type': 'application/json'
                            },
                            body: JSON.stringify({ email, password })
                        });

                        const data = await response.json();

                        if (response.ok) {
                            signupSuccess.textContent = data.message || 'Signup successful! Please login.';
                            signupSuccess.hidden = false;
                            signupForm.reset();
                            // *** AUTHENTICATION SUCCESS ***
                            // In a real application, you might automatically log them in
                            // or direct them to the login page.
                            showAuthForm('login');
                            console.log('Signup successful:', data.message);
                        } else {
                            signupError.textContent = data.message || 'Signup failed. Please try again.';
                            signupError.hidden = false;
                            console.error('Signup failed:', data.message);
                        }
                    } catch (error) {
                        signupError.textContent = 'Could not connect to the authentication server. Please try again later.';
                        signupError.hidden = false;
                        console.error('Network error during signup:', error);
                    }
                });
            }

            if (logoutBtn) {
                logoutBtn.addEventListener('click', (e) => {
                    e.preventDefault();
                    // *** AUTHENTICATION LOGOUT ***
                    // Remove auth token from storage
                    localStorage.removeItem('khazanaAuthToken');
                    alert('You have been logged out.');
                    // Redirect to home or login page
                    showPage('home-page');
                    // Update UI to reflect logged-out state
                });
            }


            // --- API Data Demo Logic ---
            if (fetchDataBtn) {
                fetchDataBtn.addEventListener('click', async () => {
                    dataOutput.textContent = 'Fetching data...';
                    try {
                        const response = await fetch('http://localhost:5001/api/data');
                        if (!response.ok) {
                            // If the response is not OK (e.g., 404, 500), throw an error
                            // Check if it's a JSON response first
                            const errorText = await response.text();
                            throw new Error(`HTTP error! Status: ${response.status}. Response: ${errorText}`);
                        }
                        const data = await response.json();
                        dataOutput.textContent = JSON.stringify(data, null, 2);
                    } catch (error) {
                        dataOutput.textContent = `Failed to fetch data: ${error.message}. Is the backend running at http://localhost:5001?`;
                        console.error('Error fetching data:', error);
                    }
                });
            }

            // --- Accordion Logic for FAQ ---
            accordions.forEach(item => {
                const header = item.querySelector('.accordion-header');
                header.addEventListener('click', () => {
                    item.classList.toggle('active');
                });
            });

            // --- Filter UI Logic (Client-side only) ---
            if (priceRangeInput && priceValueSpan) {
                priceRangeInput.addEventListener('input', () => {
                    priceValueSpan.textContent = `$0 - $${priceRangeInput.value}`;
                });
            }

            colorOptions.forEach(option => {
                option.addEventListener('click', () => {
                    colorOptions.forEach(opt => opt.classList.remove('selected'));
                    option.classList.add('selected');
                    // In a real app, this would trigger product filtering
                    console.log('Selected color for filter:', option.getAttribute('data-color'));
                });
            });

            // Initial render of cart, if on cart page (handled by observer)
            updateCartCount();
        });