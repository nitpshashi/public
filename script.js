document.addEventListener('DOMContentLoaded', function() {
    // Initialize Firebase
    const firebaseConfig = {
        apiKey: "YOUR_API_KEY",
        authDomain: "YOUR_AUTH_DOMAIN",
        projectId: "YOUR_PROJECT_ID",
        storageBucket: "YOUR_STORAGE_BUCKET",
        messagingSenderId: "YOUR_SENDER_ID",
        appId: "YOUR_APP_ID"
    };
    
    // Initialize Firebase
    firebase.initializeApp(firebaseConfig);
    const db = firebase.firestore();
    
    // DOM Elements
    const restaurantGrid = document.getElementById('restaurantGrid');
    const roleToggle = document.getElementById('roleToggle');
    const partnerBtn = document.getElementById('partnerBtn');
    const body = document.body;
    const menuModal = document.getElementById('menuModal');
    const cartModal = document.getElementById('cartModal');
    const cartLink = document.getElementById('cartLink');
    const cartCount = document.querySelector('.cart-count');
    const cartItems = document.getElementById('cartItems');
    const cartTotal = document.getElementById('cartTotal');
    const checkoutBtn = document.getElementById('checkoutBtn');
    const partnerDashboard = document.getElementById('partnerDashboard');
    const todaysOrders = document.getElementById('todaysOrders');
    const totalEarnings = document.getElementById('totalEarnings');
    const customerRating = document.getElementById('customerRating');
    
    // Cart state
    let cart = [];
    
    // Load restaurants from Firebase
    function loadRestaurants() {
        restaurantGrid.innerHTML = '<div class="loading">Loading restaurants...</div>';
        
        db.collection('restaurants').get()
            .then((querySnapshot) => {
                restaurantGrid.innerHTML = '';
                
                querySnapshot.forEach((doc) => {
                    const restaurant = doc.data();
                    const restaurantCard = document.createElement('div');
                    restaurantCard.className = 'restaurant-card';
                    restaurantCard.innerHTML = `
                        <div class="restaurant-img">
                            <img src="${restaurant.image || 'https://via.placeholder.com/300x200?text=Restaurant'}" alt="${restaurant.name}">
                        </div>
                        <div class="restaurant-info">
                            <h3 class="restaurant-name">${restaurant.name}</h3>
                            <p class="restaurant-cuisine">${restaurant.cuisine || 'Various cuisines'}</p>
                            <div class="restaurant-footer">
                                <div class="rating">
                                    <i class="fas fa-star"></i>
                                    <span>${restaurant.rating || '4.0'}</span>
                                </div>
                                <div class="delivery-time">${restaurant.deliveryTime || '20-30 min'}</div>
                            </div>
                        </div>
                    `;
                    
                    restaurantCard.addEventListener('click', () => {
                        openRestaurantMenu(doc.id, restaurant);
                    });
                    
                    restaurantGrid.appendChild(restaurantCard);
                });
            })
            .catch((error) => {
                console.error("Error loading restaurants: ", error);
                restaurantGrid.innerHTML = '<div class="error">Failed to load restaurants. Please try again later.</div>';
            });
    }
    
    // Open restaurant menu modal
    function openRestaurantMenu(restaurantId, restaurant) {
        const modal = document.getElementById('menuModal');
        const restaurantName = document.getElementById('restaurantName');
        const restaurantRating = document.getElementById('restaurantRating');
        const menuCategories = document.getElementById('menuCategories');
        const menuItems = document.getElementById('menuItems');
        
        // Set restaurant info
        restaurantName.textContent = restaurant.name;
        restaurantRating.textContent = restaurant.rating || '4.0';
        
        // Load menu categories and items
        menuCategories.innerHTML = '';
        menuItems.innerHTML = '<div class="loading">Loading menu...</div>';
        
        db.collection('restaurants').doc(restaurantId).collection('menu').get()
            .then((querySnapshot) => {
                const categories = new Set();
                const items = [];
                
                querySnapshot.forEach((doc) => {
                    const item = doc.data();
                    item.id = doc.id;
                    items.push(item);
                    if (item.category) {
                        categories.add(item.category);
                    }
                });
                
                // Render categories
                menuCategories.innerHTML = '';
                const allCategoriesBtn = document.createElement('button');
                allCategoriesBtn.textContent = 'All';
                allCategoriesBtn.className = 'active';
                allCategoriesBtn.addEventListener('click', () => filterMenuItems(items));
                menuCategories.appendChild(allCategoriesBtn);
                
                categories.forEach(category => {
                    const categoryBtn = document.createElement('button');
                    categoryBtn.textContent = category;
                    categoryBtn.addEventListener('click', () => {
                        document.querySelectorAll('#menuCategories button').forEach(btn => {
                            btn.classList.remove('active');
                        });
                        categoryBtn.classList.add('active');
                        filterMenuItems(items, category);
                    });
                    menuCategories.appendChild(categoryBtn);
                });
                
                // Render all items initially
                filterMenuItems(items);
            })
            .catch((error) => {
                console.error("Error loading menu: ", error);
                menuItems.innerHTML = '<div class="error">Failed to load menu. Please try again later.</div>';
            });
        
        modal.style.display = 'block';
    }
    
    // Filter menu items by category
    function filterMenuItems(items, category = null) {
        const menuItems = document.getElementById('menuItems');
        menuItems.innerHTML = '';
        
        const filteredItems = category ? 
            items.filter(item => item.category === category) : 
            items;
        
        if (filteredItems.length === 0) {
            menuItems.innerHTML = '<div class="no-items">No items found in this category.</div>';
            return;
        }
        
        filteredItems.forEach(item => {
            const menuItem = document.createElement('div');
            menuItem.className = 'menu-item';
            menuItem.innerHTML = `
                <div class="menu-item-info">
                    <h4 class="menu-item-name">${item.name}</h4>
                    <p class="menu-item-desc">${item.description || ''}</p>
                    <p class="menu-item-price">₹${item.price}</p>
                </div>
                <div class="menu-item-actions">
                    <div class="quantity-control" style="display: none;">
                        <button class="quantity-btn minus">-</button>
                        <span class="quantity">1</span>
                        <button class="quantity-btn plus">+</button>
                    </div>
                    <button class="add-to-cart">Add to Cart</button>
                </div>
            `;
            
            const addToCartBtn = menuItem.querySelector('.add-to-cart');
            const quantityControl = menuItem.querySelector('.quantity-control');
            const minusBtn = menuItem.querySelector('.minus');
            const plusBtn = menuItem.querySelector('.plus');
            const quantityDisplay = menuItem.querySelector('.quantity');
            
            // Check if item is already in cart
            const cartItem = cart.find(ci => ci.id === item.id);
            if (cartItem) {
                addToCartBtn.style.display = 'none';
                quantityControl.style.display = 'flex';
                quantityDisplay.textContent = cartItem.quantity;
            }
            
            addToCartBtn.addEventListener('click', () => {
                addToCart({
                    id: item.id,
                    name: item.name,
                    price: item.price,
                    restaurantId: item.restaurantId,
                    restaurantName: document.getElementById('restaurantName').textContent,
                    quantity: 1
                });
                
                addToCartBtn.style.display = 'none';
                quantityControl.style.display = 'flex';
            });
            
            minusBtn.addEventListener('click', () => {
                let quantity = parseInt(quantityDisplay.textContent);
                if (quantity > 1) {
                    quantity--;
                    quantityDisplay.textContent = quantity;
                    updateCartItemQuantity(item.id, quantity);
                } else {
                    removeFromCart(item.id);
                    addToCartBtn.style.display = 'block';
                    quantityControl.style.display = 'none';
                }
            });
            
            plusBtn.addEventListener('click', () => {
                let quantity = parseInt(quantityDisplay.textContent);
                quantity++;
                quantityDisplay.textContent = quantity;
                updateCartItemQuantity(item.id, quantity);
            });
            
            menuItems.appendChild(menuItem);
        });
    }
    
    // Cart functions
    function addToCart(item) {
        const existingItem = cart.find(ci => ci.id === item.id);
        
        if (existingItem) {
            existingItem.quantity += item.quantity;
        } else {
            cart.push(item);
        }
        
        updateCartDisplay();
    }
    
    function removeFromCart(itemId) {
        cart = cart.filter(item => item.id !== itemId);
        updateCartDisplay();
    }
    
    function updateCartItemQuantity(itemId, quantity) {
        const item = cart.find(ci => ci.id === itemId);
        if (item) {
            item.quantity = quantity;
            updateCartDisplay();
        }
    }
    
    function updateCartDisplay() {
        // Update cart count
        const totalItems = cart.reduce((total, item) => total + item.quantity, 0);
        cartCount.textContent = totalItems;
        
        // Update cart modal if open
        if (cartModal.style.display === 'block') {
            renderCartItems();
        }
    }
    
    function renderCartItems() {
        cartItems.innerHTML = '';
        
        if (cart.length === 0) {
            cartItems.innerHTML = '<div class="empty-cart">Your cart is empty</div>';
            cartTotal.textContent = '₹0';
            return;
        }
        
        let total = 0;
        
        cart.forEach(item => {
            const itemTotal = item.price * item.quantity;
            total += itemTotal;
            
            const cartItem = document.createElement('div');
            cartItem.className = 'cart-item';
            cartItem.innerHTML = `
                <div class="cart-item-info">
                    <h4 class="cart-item-name">${item.name}</h4>
                    <p class="cart-item-price">₹${itemTotal} (${item.quantity} x ₹${item.price})</p>
                </div>
                <div class="cart-item-actions">
                    <span class="remove-item" data-id="${item.id}"><i class="fas fa-trash"></i></span>
                </div>
            `;
            
            cartItems.appendChild(cartItem);
        });
        
        // Add event listeners to remove buttons
        document.querySelectorAll('.remove-item').forEach(btn => {
            btn.addEventListener('click', () => {
                removeFromCart(btn.dataset.id);
            });
        });
        
        cartTotal.textContent = `₹${total}`;
    }
    
    // Toggle between User and Partner views
    roleToggle.addEventListener('change', function() {
        if(this.checked) {
            body.classList.add('partner-view');
            partnerBtn.textContent = 'Learn More';
            loadPartnerDashboard();
        } else {
            body.classList.remove('partner-view');
            partnerBtn.textContent = 'Partner With Us';
        }
    });
    
    // Load partner dashboard data
    function loadPartnerDashboard() {
        // In a real app, you would fetch this data from Firebase
        // For demo purposes, we'll use mock data
        todaysOrders.textContent = '12';
        totalEarnings.textContent = '₹8,450';
        customerRating.textContent = '4.7';
    }
    
    // Modal functionality
    const closeButtons = document.querySelectorAll('.close-modal');
    closeButtons.forEach(button => {
        button.addEventListener('click', () => {
            menuModal.style.display = 'none';
            cartModal.style.display = 'none';
        });
    });
    
    window.addEventListener('click', (event) => {
        if (event.target === menuModal) {
            menuModal.style.display = 'none';
        }
        if (event.target === cartModal) {
            cartModal.style.display = 'none';
        }
    });
    
    // Cart link click
    cartLink.addEventListener('click', (e) => {
        e.preventDefault();
        renderCartItems();
        cartModal.style.display = 'block';
    });
    
    // Checkout button
    checkoutBtn.addEventListener('click', () => {
        alert('Order placed successfully!');
        cart = [];
        updateCartDisplay();
        cartModal.style.display = 'none';
    });
    
    // Initialize the app
    loadRestaurants();
});