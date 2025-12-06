// Основное приложение
class RestaurantApp {
    constructor() {
        this.cart = [];
        this.currentRating = 0;
        this.currentUser = null;
        this.init();
    }

    init() {
        this.loadMenu();
        this.setupEventListeners();
        this.setupSmoothScroll();
        this.loadNews();
        this.loadReviews();
        this.checkAuthStatus();
        this.setupDateValidation();
    }

    setupDateValidation() {
        // Устанавливаем минимальную и максимальную дату для бронирования
        const dateInput = document.getElementById('reservationDate');
        const today = new Date();
        const maxDate = new Date();
        maxDate.setFullYear(today.getFullYear() + 1);
        
        dateInput.min = today.toISOString().split('T')[0];
        dateInput.max = maxDate.toISOString().split('T')[0];
    }

    setupEventListeners() {
        // Фильтрация меню
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                this.filterMenu(e.target.dataset.category);
            });
        });

        // Рейтинг звездами
        document.querySelectorAll('.stars i').forEach(star => {
            star.addEventListener('click', (e) => {
                const rating = parseInt(e.target.dataset.rating);
                this.setRating(rating);
            });
        });

        // Формы
        document.getElementById('reservationForm').addEventListener('submit', (e) => this.handleReservation(e));
        document.getElementById('feedbackForm').addEventListener('submit', (e) => this.handleFeedback(e));
        document.getElementById('orderForm').addEventListener('submit', (e) => this.handleOrder(e));
        document.getElementById('loginForm').addEventListener('submit', (e) => this.handleLogin(e));
        document.getElementById('registerForm').addEventListener('submit', (e) => this.handleRegister(e));
        document.getElementById('profileForm').addEventListener('submit', (e) => this.handleProfileUpdate(e));

        // Валидация форм в реальном времени
        this.setupRealTimeValidation();

        // Проверка доступности бронирования
        document.getElementById('reservationDate').addEventListener('change', () => this.checkAvailability());
        document.getElementById('reservationTime').addEventListener('change', () => this.checkAvailability());

        // Автозаполнение данных пользователя при фокусе
        document.getElementById('reservationName').addEventListener('focus', () => this.fillUserData());
        document.getElementById('reservationEmail').addEventListener('focus', () => this.fillUserData());
        document.getElementById('reservationPhone').addEventListener('focus', () => this.fillUserData());
        document.getElementById('feedbackName').addEventListener('focus', () => this.fillFeedbackData());
        document.getElementById('feedbackEmail').addEventListener('focus', () => this.fillFeedbackData());
        document.getElementById('orderName').addEventListener('focus', () => this.fillOrderData());
        document.getElementById('orderEmail').addEventListener('focus', () => this.fillOrderData());
        document.getElementById('orderPhone').addEventListener('focus', () => this.fillOrderData());

        // Закрытие модальных окон
        document.querySelectorAll('.modal').forEach(modal => {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    modal.style.display = 'none';
                }
            });
        });
    }

    setupRealTimeValidation() {
        document.querySelectorAll('input[data-validate], textarea[data-validate]').forEach(input => {
            input.addEventListener('input', (e) => {
                this.validateField(e.target);
            });
            
            input.addEventListener('blur', (e) => {
                this.validateField(e.target);
            });

            // Сбрасываем стили при фокусе
            input.addEventListener('focus', (e) => {
                e.target.classList.remove('valid', 'invalid');
                const messageElement = e.target.nextElementSibling;
                if (messageElement && messageElement.classList.contains('validation-message')) {
                    messageElement.textContent = '';
                }
            });
        });
    }

    validateField(field) {
        const value = field.value.trim();
        const type = field.dataset.validate;
        let isValid = false;
        let message = '';

        // Если поле пустое, сбрасываем стили
        if (value === '') {
            field.classList.remove('valid', 'invalid');
            const messageElement = field.nextElementSibling;
            if (messageElement && messageElement.classList.contains('validation-message')) {
                messageElement.textContent = '';
            }
            return false;
        }

        switch (type) {
            case 'name':
                isValid = value.length >= 2;
                message = isValid ? '' : 'Имя должно содержать минимум 2 символа';
                break;
            case 'email':
                const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
                isValid = emailRegex.test(value);
                message = isValid ? '' : 'Введите корректный email';
                break;
            case 'phone':
                // ИСПРАВЛЕННАЯ ВАЛИДАЦИЯ ТЕЛЕФОНА
                const phoneRegex = /^(\+?375|80)(29|25|44|33|17|16|15)(\d{7})$/;
                const cleanPhone = value.replace(/\D/g, '');
                
                // Если номер начинается с 80, заменяем на 375
                let normalizedPhone = cleanPhone;
                if (normalizedPhone.startsWith('80')) {
                    normalizedPhone = '375' + normalizedPhone.substring(2);
                }
                
                isValid = phoneRegex.test(normalizedPhone);
                message = isValid ? '' : 'Введите номер в формате +375XXXXXXXXX';
                break;
            case 'number':
                isValid = !isNaN(value) && value > 0;
                message = isValid ? '' : 'Введите положительное число';
                break;
            case 'guests':
                isValid = !isNaN(value) && value > 0 && value <= 20;
                message = isValid ? '' : 'Количество гостей должно быть от 1 до 20';
                break;
            case 'date':
                const selectedDate = new Date(value);
                const today = new Date();
                today.setHours(0, 0, 0, 0);
                const maxDate = new Date();
                maxDate.setFullYear(maxDate.getFullYear() + 1);
                isValid = value && selectedDate >= today && selectedDate <= maxDate;
                message = isValid ? '' : 'Выберите дату в пределах года';
                break;
            case 'time':
                isValid = value !== '';
                message = isValid ? '' : 'Выберите время';
                break;
            case 'text':
                // ИСПРАВЛЕННАЯ ВАЛИДАЦИЯ ТЕКСТА
                isValid = value.length >= 10;
                message = isValid ? '' : 'Текст должен содержать минимум 10 символов';
                break;
            default:
                isValid = value !== '';
                message = isValid ? '' : 'Это поле обязательно для заполнения';
        }

        // Обновление стилей
        field.classList.remove('valid', 'invalid');
        if (isValid) {
            field.classList.add('valid');
        } else {
            field.classList.add('invalid');
        }

        // Обновление сообщения
        const messageElement = field.nextElementSibling;
        if (messageElement && messageElement.classList.contains('validation-message')) {
            messageElement.textContent = message;
        }

        return isValid;
    }

    setupSmoothScroll() {
        document.querySelectorAll('a[href^="#"]').forEach(anchor => {
            anchor.addEventListener('click', function (e) {
                e.preventDefault();
                const target = document.querySelector(this.getAttribute('href'));
                if (target) {
                    target.scrollIntoView({
                        behavior: 'smooth',
                        block: 'start'
                    });
                }
            });
        });
    }

    scrollToSection(sectionId) {
        document.getElementById(sectionId).scrollIntoView({
            behavior: 'smooth'
        });
    }

    toggleCart() {
        const cartSidebar = document.getElementById('cartSidebar');
        cartSidebar.classList.toggle('active');
    }

    async checkAuthStatus() {
        const token = localStorage.getItem('userToken');
        if (token) {
            this.currentUser = JSON.parse(token);
            this.updateUserInterface();
        }
    }

    updateUserInterface() {
        const userBtn = document.getElementById('userBtn');
        const userMenu = document.getElementById('userMenu');
        
        if (this.currentUser) {
            userMenu.innerHTML = `
                <a href="#" onclick="openProfileModal()">Мой профиль</a>
                ${this.currentUser.role === 'admin' ? 
                    '<a href="/admin" target="_blank">Панель администратора</a>' : ''}
                <a href="#" onclick="app.logout()">Выйти</a>
            `;
        } else {
            userMenu.innerHTML = `
                <a href="#" onclick="openLoginModal()">Войти</a>
                <a href="#" onclick="openRegisterModal()">Регистрация</a>
            `;
        }
    }

    fillUserData() {
        if (this.currentUser) {
            document.getElementById('reservationName').value = this.currentUser.name;
            document.getElementById('reservationEmail').value = this.currentUser.email;
            document.getElementById('reservationPhone').value = this.currentUser.phone || '';
            
            // Валидируем заполненные поля
            this.validateField(document.getElementById('reservationName'));
            this.validateField(document.getElementById('reservationEmail'));
            if (this.currentUser.phone) {
                this.validateField(document.getElementById('reservationPhone'));
            }
        }
    }

    fillFeedbackData() {
        if (this.currentUser) {
            document.getElementById('feedbackName').value = this.currentUser.name;
            document.getElementById('feedbackEmail').value = this.currentUser.email;
            
            // Валидируем заполненные поля
            this.validateField(document.getElementById('feedbackName'));
            this.validateField(document.getElementById('feedbackEmail'));
        }
    }

    fillOrderData() {
        if (this.currentUser) {
            document.getElementById('orderName').value = this.currentUser.name;
            document.getElementById('orderEmail').value = this.currentUser.email;
            document.getElementById('orderPhone').value = this.currentUser.phone || '';
            
            // Валидируем заполненные поля
            this.validateField(document.getElementById('orderName'));
            this.validateField(document.getElementById('orderEmail'));
            if (this.currentUser.phone) {
                this.validateField(document.getElementById('orderPhone'));
            }
        }
    }

    async loadMenu() {
        try {
            const response = await fetch('/api/menu');
            const menuItems = await response.json();
            this.renderMenu(menuItems);
        } catch (error) {
            console.error('Ошибка загрузки меню:', error);
        }
    }

    renderMenu(menuItems) {
        const menuGrid = document.getElementById('menuGrid');
        menuGrid.innerHTML = '';

        menuItems.forEach(item => {
            const menuItem = document.createElement('div');
            menuItem.className = 'menu-item';
            menuItem.dataset.category = item.category;
            
            menuItem.innerHTML = `
                <div class="menu-item-image">
                    ${item.image_url ? 
                        `<img src="${item.image_url}" alt="${item.name}" style="width: 100%; height: 100%; object-fit: cover;">` :
                        `<i class="fas fa-utensils fa-3x"></i>`
                    }
                </div>
                <div class="menu-item-content">
                    <div class="menu-item-header">
                        <h3 class="menu-item-name">${item.name}</h3>
                        <span class="menu-item-price">${item.price.toFixed(2)} руб.</span>
                    </div>
                    <p class="menu-item-description">${item.description}</p>
                    <button class="add-to-cart-btn" onclick="app.addToCart('${item.id}', '${item.name}', ${item.price})">
                        Добавить в корзину
                    </button>
                </div>
            `;
            
            menuGrid.appendChild(menuItem);
        });
    }

    filterMenu(category) {
        const menuItems = document.querySelectorAll('.menu-item');
        
        menuItems.forEach(item => {
            if (category === 'all' || item.dataset.category === category) {
                item.style.display = 'block';
            } else {
                item.style.display = 'none';
            }
        });
    }

    addToCart(itemId, itemName, itemPrice) {
        const existingItem = this.cart.find(item => item.id === itemId);
        
        if (existingItem) {
            existingItem.quantity += 1;
        } else {
            this.cart.push({
                id: itemId,
                name: itemName,
                price: itemPrice,
                quantity: 1
            });
        }
        
        this.updateCartDisplay();
        this.showNotification('Товар добавлен в корзину', 'success');
    }

    removeFromCart(itemId) {
        this.cart = this.cart.filter(item => item.id !== itemId);
        this.updateCartDisplay();
    }

    updateCartQuantity(itemId, change) {
        const item = this.cart.find(item => item.id === itemId);
        if (item) {
            item.quantity += change;
            if (item.quantity <= 0) {
                this.removeFromCart(itemId);
            } else {
                this.updateCartDisplay();
            }
        }
    }

    updateCartDisplay() {
        const cartItems = document.getElementById('cartItems');
        const cartTotal = document.getElementById('cartTotal');
        const cartCount = document.getElementById('cartCount');
        
        cartItems.innerHTML = '';
        
        if (this.cart.length === 0) {
            cartItems.innerHTML = '<p style="text-align: center; color: var(--text-light);">Корзина пуста</p>';
            cartTotal.textContent = '0';
            cartCount.textContent = '0';
            return;
        }
        
        let total = 0;
        let totalCount = 0;
        
        this.cart.forEach(item => {
            const itemTotal = item.price * item.quantity;
            total += itemTotal;
            totalCount += item.quantity;
            
            const cartItem = document.createElement('div');
            cartItem.className = 'cart-item';
            cartItem.innerHTML = `
                <div class="cart-item-info">
                    <span>${item.name}</span>
                </div>
                <div class="cart-item-quantity">
                    <button class="quantity-btn" onclick="app.updateCartQuantity('${item.id}', -1)">-</button>
                    <span>${item.quantity}</span>
                    <button class="quantity-btn" onclick="app.updateCartQuantity('${item.id}', 1)">+</button>
                    <span>${itemTotal.toFixed(2)} руб.</span>
                    <button class="quantity-btn" onclick="app.removeFromCart('${item.id}')" style="background: var(--accent-color); margin-left: 10px;">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            `;
            
            cartItems.appendChild(cartItem);
        });
        
        cartTotal.textContent = total.toFixed(2);
        cartCount.textContent = totalCount;
    }

    setRating(rating) {
        this.currentRating = rating;
        const stars = document.querySelectorAll('.stars i');
        
        stars.forEach((star, index) => {
            if (index < rating) {
                star.classList.add('active');
                star.classList.remove('far');
                star.classList.add('fas');
            } else {
                star.classList.remove('active');
                star.classList.remove('fas');
                star.classList.add('far');
            }
        });
    }

    async checkAvailability() {
        const date = document.getElementById('reservationDate').value;
        const time = document.getElementById('reservationTime').value;
        
        if (!date || !time) return;
        
        try {
            const response = await fetch(`/api/reservations/availability?date=${date}&time=${time}`);
            const result = await response.json();
            
            const availabilityCheck = document.getElementById('availabilityCheck');
            
            if (result.available) {
                availabilityCheck.className = 'availability-check availability-available';
                availabilityCheck.innerHTML = `
                    <i class="fas fa-check-circle"></i>
                    Доступно столов: ${result.availableTables} из ${result.maxTables}
                `;
            } else {
                availabilityCheck.className = 'availability-check availability-unavailable';
                availabilityCheck.innerHTML = `
                    <i class="fas fa-times-circle"></i>
                    ${result.reason || 'Нет доступных столов на это время'}
                `;
            }
        } catch (error) {
            console.error('Ошибка проверки доступности:', error);
        }
    }

    async handleReservation(e) {
        e.preventDefault();
        
        // Валидация всех полей
        let isValid = true;
        const form = e.target;
        const inputs = form.querySelectorAll('input[data-validate], textarea[data-validate]');
        
        inputs.forEach(input => {
            if (!this.validateField(input)) {
                isValid = false;
            }
        });
        
        if (!isValid) {
            this.showNotification('Пожалуйста, исправьте ошибки в форме', 'error');
            return;
        }
        
        const reservationData = {
            customer_name: document.getElementById('reservationName').value,
            customer_email: document.getElementById('reservationEmail').value,
            customer_phone: document.getElementById('reservationPhone').value,
            reservation_date: document.getElementById('reservationDate').value,
            reservation_time: document.getElementById('reservationTime').value,
            guests: parseInt(document.getElementById('reservationGuests').value),
            notes: document.getElementById('reservationNotes').value
        };

        // Если пользователь авторизован, добавляем его ID
        if (this.currentUser) {
            reservationData.user_id = this.currentUser.id;
        }

        try {
            const response = await fetch('/api/reservations', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(reservationData)
            });

            const result = await response.json();
            
            if (response.ok) {
                this.showNotification('Бронирование успешно создано!', 'success');
                e.target.reset();
                document.getElementById('availabilityCheck').innerHTML = '';
                
                // Сбрасываем стили валидации после успешной отправки
                inputs.forEach(input => {
                    input.classList.remove('valid', 'invalid');
                    const messageElement = input.nextElementSibling;
                    if (messageElement && messageElement.classList.contains('validation-message')) {
                        messageElement.textContent = '';
                    }
                });
            } else {
                this.showNotification(result.error, 'error');
            }
        } catch (error) {
            this.showNotification('Ошибка при создании бронирования', 'error');
        }
    }

    async handleFeedback(e) {
        e.preventDefault();
        
        if (this.currentRating === 0) {
            this.showNotification('Пожалуйста, поставьте оценку', 'error');
            return;
        }
        
        // Валидация полей
        let isValid = true;
        const form = e.target;
        const inputs = form.querySelectorAll('input[data-validate], textarea[data-validate]');
        
        inputs.forEach(input => {
            if (!this.validateField(input)) {
                isValid = false;
            }
        });
        
        if (!isValid) {
            this.showNotification('Пожалуйста, исправьте ошибки в форме', 'error');
            return;
        }
        
        const feedbackData = {
            customer_name: document.getElementById('feedbackName').value,
            customer_email: document.getElementById('feedbackEmail').value,
            message: document.getElementById('feedbackMessage').value,
            rating: this.currentRating
        };

        // Если пользователь авторизован, добавляем его ID
        if (this.currentUser) {
            feedbackData.user_id = this.currentUser.id;
        }

        try {
            const response = await fetch('/api/feedback', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(feedbackData)
            });

            const result = await response.json();
            
            if (response.ok) {
                this.showNotification('Отзыв успешно отправлен!', 'success');
                e.target.reset();
                this.setRating(0);
                this.loadReviews();
                
                // Сбрасываем стили валидации
                inputs.forEach(input => {
                    input.classList.remove('valid', 'invalid');
                    const messageElement = input.nextElementSibling;
                    if (messageElement && messageElement.classList.contains('validation-message')) {
                        messageElement.textContent = '';
                    }
                });
            } else {
                this.showNotification(result.error, 'error');
            }
        } catch (error) {
            this.showNotification('Ошибка при отправке отзыва', 'error');
        }
    }

    async handleOrder(e) {
        e.preventDefault();
        
        if (this.cart.length === 0) {
            this.showNotification('Корзина пуста', 'error');
            return;
        }

        const orderData = {
            customer_name: document.getElementById('orderName').value,
            customer_email: document.getElementById('orderEmail').value,
            customer_phone: document.getElementById('orderPhone').value,
            delivery_address: document.getElementById('orderAddress').value,
            notes: document.getElementById('orderNotes').value,
            items: this.cart.map(item => ({
                menu_item_id: item.id,
                quantity: item.quantity,
                price: item.price
            }))
        };

        // Если пользователь авторизован, добавляем его ID
        if (this.currentUser) {
            orderData.user_id = this.currentUser.id;
        }

        try {
            const response = await fetch('/api/orders', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(orderData)
            });

            const result = await response.json();
            
            if (response.ok) {
                this.showNotification('Заказ успешно создан!', 'success');
                this.cart = [];
                this.updateCartDisplay();
                this.toggleCart();
                closeOrderModal();
                e.target.reset();
            } else {
                this.showNotification(result.error, 'error');
            }
        } catch (error) {
            this.showNotification('Ошибка при создании заказа', 'error');
        }
    }

    async handleLogin(e) {
        e.preventDefault();
        
        const loginData = {
            email: document.getElementById('loginEmail').value,
            password: document.getElementById('loginPassword').value
        };

        try {
            const response = await fetch('/api/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(loginData)
            });

            const result = await response.json();
            
            if (response.ok) {
                this.currentUser = result.user;
                localStorage.setItem('userToken', JSON.stringify(result.user));
                this.showNotification('Успешный вход!', 'success');
                this.updateUserInterface();
                closeLoginModal();
                
                // Если пользователь администратор, сохраняем токен для админ-панели
                if (this.currentUser.role === 'admin') {
                    localStorage.setItem('adminToken', JSON.stringify(result.user));
                }
            } else {
                this.showNotification(result.error, 'error');
            }
        } catch (error) {
            this.showNotification('Ошибка при входе', 'error');
        }
    }

    async handleRegister(e) {
        e.preventDefault();
        
        const registerData = {
            name: document.getElementById('registerName').value,
            email: document.getElementById('registerEmail').value,
            phone: document.getElementById('registerPhone').value,
            password: document.getElementById('registerPassword').value
        };

        try {
            const response = await fetch('/api/register', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(registerData)
            });

            const result = await response.json();
            
            if (response.ok) {
                this.showNotification('Регистрация успешна! Теперь вы можете войти.', 'success');
                closeRegisterModal();
                openLoginModal();
            } else {
                this.showNotification(result.error, 'error');
            }
        } catch (error) {
            this.showNotification('Ошибка при регистрации', 'error');
        }
    }

    async handleProfileUpdate(e) {
        e.preventDefault();
        
        const profileData = {
            name: document.getElementById('profileName').value,
            email: document.getElementById('profileEmail').value,
            phone: document.getElementById('profilePhone').value
        };

        try {
            const response = await fetch(`/api/user/${this.currentUser.id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(profileData)
            });

            const result = await response.json();
            
            if (response.ok) {
                this.showNotification('Профиль успешно обновлен!', 'success');
                // Обновляем данные пользователя
                this.currentUser = { ...this.currentUser, ...profileData };
                localStorage.setItem('userToken', JSON.stringify(this.currentUser));
                this.updateUserInterface();
            } else {
                this.showNotification(result.error, 'error');
            }
        } catch (error) {
            this.showNotification('Ошибка при обновлении профиля', 'error');
        }
    }

    logout() {
        this.currentUser = null;
        localStorage.removeItem('userToken');
        localStorage.removeItem('adminToken');
        this.updateUserInterface();
        this.showNotification('Вы вышли из системы', 'success');
        closeProfileModal();
    }

    async loadNews() {
        try {
            const response = await fetch('/api/news');
            const news = await response.json();
            // Можно добавить отображение новостей на главной странице
            console.log('Новости загружены:', news);
        } catch (error) {
            console.error('Ошибка загрузки новостей:', error);
        }
    }

    async loadReviews() {
        try {
            const response = await fetch('/api/admin/feedback');
            const feedback = await response.json();
            this.renderReviews(feedback.filter(item => item.rating));
        } catch (error) {
            console.error('Ошибка загрузки отзывов:', error);
        }
    }

    renderReviews(reviews) {
        const reviewsGrid = document.getElementById('reviewsGrid');
        reviewsGrid.innerHTML = '';

        const recentReviews = reviews.slice(0, 6); // Показываем 6 последних отзывов

        recentReviews.forEach(review => {
            let stars = '';
            for (let i = 1; i <= 5; i++) {
                stars += i <= review.rating ? '★' : '☆';
            }
            
            const reviewCard = document.createElement('div');
            reviewCard.className = 'review-card';
            reviewCard.innerHTML = `
                <div class="review-header">
                    <div class="review-author">${review.customer_name}</div>
                    <div class="review-rating">${stars}</div>
                </div>
                <div class="review-text">${review.message}</div>
                ${review.reply_text ? `
                    <div class="review-reply" style="margin-top: 1rem; padding-top: 1rem; border-top: 1px solid #eee;">
                        <strong>Ответ ресторана:</strong>
                        <p>${review.reply_text}</p>
                    </div>
                ` : ''}
            `;
            reviewsGrid.appendChild(reviewCard);
        });
    }

    async loadProfileData() {
        if (!this.currentUser) return;
        
        await this.loadProfileOrders();
        await this.loadProfileReservations();
        await this.loadProfileReviews();
        this.loadProfileInfo();
    }

    loadProfileInfo() {
        if (this.currentUser) {
            document.getElementById('profileName').value = this.currentUser.name;
            document.getElementById('profileEmail').value = this.currentUser.email;
            document.getElementById('profilePhone').value = this.currentUser.phone || '';
        }
    }

    async loadProfileOrders() {
        if (!this.currentUser) return;
        
        try {
            const response = await fetch(`/api/user/${this.currentUser.id}/orders`);
            const orders = await response.json();
            this.renderProfileOrders(orders);
        } catch (error) {
            console.error('Ошибка загрузки заказов:', error);
        }
    }

    async loadProfileReservations() {
        if (!this.currentUser) return;
        
        try {
            const response = await fetch(`/api/user/${this.currentUser.id}/reservations`);
            const reservations = await response.json();
            this.renderProfileReservations(reservations);
        } catch (error) {
            console.error('Ошибка загрузки бронирований:', error);
        }
    }

    async loadProfileReviews() {
        if (!this.currentUser) return;
        
        try {
            const response = await fetch(`/api/user/${this.currentUser.id}/feedback`);
            const reviews = await response.json();
            this.renderProfileReviews(reviews);
        } catch (error) {
            console.error('Ошибка загрузки отзывов:', error);
        }
    }

    renderProfileOrders(orders) {
        const ordersList = document.getElementById('profileOrdersList');
        ordersList.innerHTML = '';

        if (orders.length === 0) {
            ordersList.innerHTML = '<p>У вас пока нет заказов</p>';
            return;
        }

        orders.forEach(order => {
            const orderItem = document.createElement('div');
            orderItem.className = 'admin-list-item';
            orderItem.innerHTML = `
                <div>
                    <strong>Заказ #${order.id.slice(-8)}</strong>
                    <p>Сумма: ${order.total_amount.toFixed(2)} руб.</p>
                    <p>Статус: <span class="status-badge status-${order.status}">${this.getStatusText(order.status)}</span></p>
                    <p>Дата: ${new Date(order.created_at).toLocaleDateString()}</p>
                    ${order.items ? `
                        <div style="margin-top: 0.5rem;">
                            <strong>Состав заказа:</strong>
                            ${order.items.map(item => `
                                <div>${item.name} - ${item.quantity} x ${item.price.toFixed(2)} руб.</div>
                            `).join('')}
                        </div>
                    ` : ''}
                </div>
            `;
            ordersList.appendChild(orderItem);
        });
    }

    renderProfileReservations(reservations) {
        const reservationsList = document.getElementById('profileReservationsList');
        reservationsList.innerHTML = '';

        if (reservations.length === 0) {
            reservationsList.innerHTML = '<p>У вас пока нет бронирований</p>';
            return;
        }

        reservations.forEach(reservation => {
            const reservationItem = document.createElement('div');
            reservationItem.className = 'admin-list-item';
            reservationItem.innerHTML = `
                <div>
                    <strong>Бронирование #${reservation.id.slice(-8)}</strong>
                    <p>${reservation.reservation_date} в ${reservation.reservation_time}</p>
                    <p>Гостей: ${reservation.guests}</p>
                    <p>Статус: <span class="status-badge status-${reservation.status}">${this.getStatusText(reservation.status)}</span></p>
                    <p>Дата создания: ${new Date(reservation.created_at).toLocaleDateString()}</p>
                </div>
            `;
            reservationsList.appendChild(reservationItem);
        });
    }

    renderProfileReviews(reviews) {
        const reviewsList = document.getElementById('profileReviewsList');
        reviewsList.innerHTML = '';

        if (reviews.length === 0) {
            reviewsList.innerHTML = '<p>У вас пока нет отзывов</p>';
            return;
        }

        reviews.forEach(review => {
            let stars = '';
            for (let i = 1; i <= 5; i++) {
                stars += i <= review.rating ? '★' : '☆';
            }
            
            const reviewItem = document.createElement('div');
            reviewItem.className = 'admin-list-item';
            reviewItem.innerHTML = `
                <div>
                    <div style="color: gold; margin-bottom: 0.5rem;">${stars}</div>
                    <p>${review.message}</p>
                    <small>${new Date(review.created_at).toLocaleDateString()}</small>
                    ${review.replied ? `
                        <div style="margin-top: 0.5rem; padding: 0.5rem; background: #f8f9fa; border-radius: 5px;">
                            <strong>Ответ ресторана:</strong>
                            <p>${review.reply_text}</p>
                        </div>
                    ` : ''}
                </div>
            `;
            reviewsList.appendChild(reviewItem);
        });
    }

    getStatusText(status) {
        const statusMap = {
            'pending': 'Ожидание',
            'confirmed': 'Подтверждено',
            'completed': 'Завершено',
            'delivered': 'Доставлен',
            'cancelled': 'Отменено'
        };
        return statusMap[status] || status;
    }

    showNotification(message, type) {
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.textContent = message;
        
        document.body.appendChild(notification);
        
        setTimeout(() => {
            notification.remove();
        }, 3000);
    }
}

// Глобальные функции для работы с модальными окнами
function openLoginModal() {
    document.getElementById('loginModal').style.display = 'block';
}

function closeLoginModal() {
    document.getElementById('loginModal').style.display = 'none';
    document.getElementById('loginForm').reset();
}

function openRegisterModal() {
    document.getElementById('registerModal').style.display = 'block';
}

function closeRegisterModal() {
    document.getElementById('registerModal').style.display = 'none';
    document.getElementById('registerForm').reset();
}

function switchToRegister() {
    closeLoginModal();
    openRegisterModal();
}

function switchToLogin() {
    closeRegisterModal();
    openLoginModal();
}

function openOrderModal() {
    if (app.cart.length === 0) {
        app.showNotification('Корзина пуста', 'error');
        return;
    }
    document.getElementById('orderModal').style.display = 'block';
}

function closeOrderModal() {
    document.getElementById('orderModal').style.display = 'none';
    document.getElementById('orderForm').reset();
}

function openProfileModal() {
    if (!app.currentUser) {
        openLoginModal();
        return;
    }
    app.loadProfileData();
    document.getElementById('profileModal').style.display = 'block';
}

function closeProfileModal() {
    document.getElementById('profileModal').style.display = 'none';
    document.getElementById('profileForm').reset();
}

function openProfileTab(tabName) {
    // Скрыть все вкладки
    document.querySelectorAll('.profile-tab-content').forEach(tab => {
        tab.style.display = 'none';
    });
    
    // Убрать активный класс со всех кнопок
    document.querySelectorAll('.profile-tabs .tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    
    // Показать выбранную вкладку и активировать кнопку
    document.getElementById(`profile${tabName.charAt(0).toUpperCase() + tabName.slice(1)}`).style.display = 'block';
    event.target.classList.add('active');
}

// Инициализация приложения
const app = new RestaurantApp();
