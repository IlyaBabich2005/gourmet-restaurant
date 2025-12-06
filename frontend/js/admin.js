class AdminPanel {
    constructor() {
        this.currentAdmin = null;
        this.init();
    }

    async init() {
        await this.checkAuth();
        this.setupEventListeners();
        this.loadCurrentSection();
    }

    async checkAuth() {
        const token = localStorage.getItem('adminToken');
        if (!token) {
            // Если токена нет, проверяем есть ли пользователь в userToken с ролью admin
            const userToken = localStorage.getItem('userToken');
            if (userToken) {
                const user = JSON.parse(userToken);
                if (user.role === 'admin') {
                    this.currentAdmin = user;
                    localStorage.setItem('adminToken', userToken);
                    document.getElementById('adminUserName').textContent = this.currentAdmin.name;
                    return;
                }
            }
            window.location.href = '/';
            return;
        }

        try {
            this.currentAdmin = JSON.parse(token);
            document.getElementById('adminUserName').textContent = this.currentAdmin.name;
            
            // Загружаем начальные данные
            await this.loadOrders();
            await this.loadSettings();
        } catch (error) {
            console.error('Ошибка проверки авторизации:', error);
            this.logout();
        }
    }

    setupEventListeners() {
        // Навигация
        document.querySelectorAll('.admin-nav-link').forEach(link => {
            link.addEventListener('click', (e) => {
                const section = e.target.dataset.section;
                this.showSection(section);
            });
        });

        // Фильтры
        document.getElementById('orderStatusFilter').addEventListener('change', () => this.loadOrders());
        document.getElementById('reservationStatusFilter').addEventListener('change', () => this.loadReservations());

        // Формы
        document.getElementById('settingsForm').addEventListener('submit', (e) => this.handleSettingsUpdate(e));
        document.getElementById('addMenuItemForm').addEventListener('submit', (e) => this.handleAddMenuItem(e));
        document.getElementById('addAdminForm').addEventListener('submit', (e) => this.handleAddAdmin(e));
        document.getElementById('editMenuItemForm').addEventListener('submit', (e) => this.handleEditMenuItem(e));

        // Модальные окна
        document.querySelectorAll('.modal').forEach(modal => {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    modal.style.display = 'none';
                }
            });
        });
    }

    showSection(sectionName) {
        // Скрыть все секции
        document.querySelectorAll('.admin-section').forEach(section => {
            section.classList.remove('active');
        });
        
        // Убрать активный класс со всех кнопок
        document.querySelectorAll('.admin-nav-link').forEach(link => {
            link.classList.remove('active');
        });
        
        // Показать выбранную секцию
        document.getElementById(`${sectionName}-section`).classList.add('active');
        
        // Активировать кнопку
        document.querySelector(`[data-section="${sectionName}"]`).classList.add('active');

        // Загрузить данные для секции
        this.loadSectionData(sectionName);
    }

    loadSectionData(sectionName) {
        switch (sectionName) {
            case 'orders':
                this.loadOrders();
                break;
            case 'reservations':
                this.loadReservations();
                break;
            case 'feedback':
                this.loadFeedback();
                break;
            case 'menu':
                this.loadMenu();
                break;
            case 'users':
                this.loadUsers();
                break;
            case 'settings':
                this.loadSettings();
                break;
        }
    }

    loadCurrentSection() {
        const activeSection = document.querySelector('.admin-section.active');
        if (activeSection) {
            const sectionName = activeSection.id.replace('-section', '');
            this.loadSectionData(sectionName);
        }
    }

    async loadOrders() {
        const statusFilter = document.getElementById('orderStatusFilter').value;
        
        try {
            const response = await fetch('/api/admin/orders');
            const orders = await response.json();
            
            const filteredOrders = statusFilter === 'all' 
                ? orders 
                : orders.filter(order => order.status === statusFilter);
            
            this.renderOrders(filteredOrders);
        } catch (error) {
            console.error('Ошибка загрузки заказов:', error);
            this.showNotification('Ошибка загрузки заказов', 'error');
        }
    }

    renderOrders(orders) {
        const ordersList = document.getElementById('ordersList');
        
        if (orders.length === 0) {
            ordersList.innerHTML = '<div class="no-data">Заказов нет</div>';
            return;
        }

        ordersList.innerHTML = orders.map(order => `
            <div class="admin-list-item">
                <div class="admin-list-item-header">
                    <div class="admin-list-item-content">
                        <h3>Заказ #${order.id.slice(-8)}</h3>
                        <p><strong>Клиент:</strong> ${order.customer_name} • ${order.customer_phone}</p>
                        <p><strong>Email:</strong> ${order.customer_email}</p>
                        <p><strong>Сумма:</strong> ${order.total_amount.toFixed(2)} руб.</p>
                        <p><strong>Дата:</strong> ${new Date(order.created_at).toLocaleString()}</p>
                        ${order.delivery_address ? `<p><strong>Адрес:</strong> ${order.delivery_address}</p>` : ''}
                        ${order.notes ? `<p><strong>Примечания:</strong> ${order.notes}</p>` : ''}
                    </div>
                    <div class="admin-list-item-actions">
                        <span class="status-badge status-${order.status}">${this.getStatusText(order.status)}</span>
                    </div>
                </div>
                <div class="admin-actions">
                    <button class="btn btn-success btn-sm" onclick="admin.updateOrderStatus('${order.id}', 'confirmed')">
                        <i class="fas fa-check"></i> Подтвердить
                    </button>
                    <button class="btn btn-primary btn-sm" onclick="admin.updateOrderStatus('${order.id}', 'completed')">
                        <i class="fas fa-check-double"></i> Завершить
                    </button>
                    <button class="btn btn-primary btn-sm" onclick="admin.updateOrderStatus('${order.id}', 'delivered')">
                        <i class="fas fa-truck"></i> Доставлен
                    </button>
                    <button class="btn btn-danger btn-sm" onclick="admin.deleteOrder('${order.id}')">
                        <i class="fas fa-trash"></i> Удалить
                    </button>
                </div>
            </div>
        `).join('');
    }

    async loadReservations() {
        const statusFilter = document.getElementById('reservationStatusFilter').value;
        
        try {
            const response = await fetch('/api/admin/reservations');
            const reservations = await response.json();
            
            const filteredReservations = statusFilter === 'all' 
                ? reservations 
                : reservations.filter(reservation => reservation.status === statusFilter);
            
            this.renderReservations(filteredReservations);
        } catch (error) {
            console.error('Ошибка загрузки бронирований:', error);
            this.showNotification('Ошибка загрузки бронирований', 'error');
        }
    }

    renderReservations(reservations) {
        const reservationsList = document.getElementById('reservationsList');
        
        if (reservations.length === 0) {
            reservationsList.innerHTML = '<div class="no-data">Бронирований нет</div>';
            return;
        }

        reservationsList.innerHTML = reservations.map(reservation => `
            <div class="admin-list-item">
                <div class="admin-list-item-header">
                    <div class="admin-list-item-content">
                        <h3>Бронирование #${reservation.id.slice(-8)}</h3>
                        <p><strong>Клиент:</strong> ${reservation.customer_name} • ${reservation.customer_phone}</p>
                        <p><strong>Email:</strong> ${reservation.customer_email}</p>
                        <p><strong>Дата и время:</strong> ${reservation.reservation_date} в ${reservation.reservation_time}</p>
                        <p><strong>Гостей:</strong> ${reservation.guests}</p>
                        <p><strong>Создано:</strong> ${new Date(reservation.created_at).toLocaleString()}</p>
                        ${reservation.notes ? `<p><strong>Примечания:</strong> ${reservation.notes}</p>` : ''}
                    </div>
                    <div class="admin-list-item-actions">
                        <span class="status-badge status-${reservation.status}">${this.getStatusText(reservation.status)}</span>
                    </div>
                </div>
                <div class="admin-actions">
                    <button class="btn btn-success btn-sm" onclick="admin.updateReservationStatus('${reservation.id}', 'confirmed')">
                        <i class="fas fa-check"></i> Подтвердить
                    </button>
                    <button class="btn btn-primary btn-sm" onclick="admin.updateReservationStatus('${reservation.id}', 'completed')">
                        <i class="fas fa-check-double"></i> Завершить
                    </button>
                    <button class="btn btn-danger btn-sm" onclick="admin.deleteReservation('${reservation.id}')">
                        <i class="fas fa-trash"></i> Удалить
                    </button>
                </div>
            </div>
        `).join('');
    }

    async loadFeedback() {
        try {
            const response = await fetch('/api/admin/feedback');
            const feedback = await response.json();
            this.renderFeedback(feedback);
        } catch (error) {
            console.error('Ошибка загрузки отзывов:', error);
            this.showNotification('Ошибка загрузки отзывов', 'error');
        }
    }

    renderFeedback(feedback) {
        const feedbackList = document.getElementById('feedbackList');
        
        if (feedback.length === 0) {
            feedbackList.innerHTML = '<div class="no-data">Отзывов нет</div>';
            return;
        }

        feedbackList.innerHTML = feedback.map(item => {
            let stars = '';
            for (let i = 1; i <= 5; i++) {
                stars += i <= item.rating ? '★' : '☆';
            }
            
            return `
                <div class="admin-list-item">
                    <div class="admin-list-item-header">
                        <div class="admin-list-item-content">
                            <h3>${item.customer_name}</h3>
                            <div style="color: gold; margin: 0.5rem 0;">${stars}</div>
                            <p>${item.message}</p>
                            <p><small>${new Date(item.created_at).toLocaleString()}</small></p>
                            ${item.replied ? `
                                <div style="margin-top: 1rem; padding: 1rem; background: #f8f9fa; border-radius: 5px;">
                                    <strong>Ответ ресторана:</strong>
                                    <p>${item.reply_text}</p>
                                </div>
                            ` : ''}
                        </div>
                    </div>
                    <div class="admin-actions">
                        ${!item.replied ? `
                            <button class="btn btn-primary btn-sm" onclick="admin.openReplyModal('${item.id}')">
                                <i class="fas fa-reply"></i> Ответить
                            </button>
                        ` : ''}
                        <button class="btn btn-danger btn-sm" onclick="admin.deleteFeedback('${item.id}')">
                            <i class="fas fa-trash"></i> Удалить
                        </button>
                    </div>
                </div>
            `;
        }).join('');
    }

    async loadMenu() {
        try {
            const response = await fetch('/api/admin/menu');
            const menu = await response.json();
            this.renderMenu(menu);
        } catch (error) {
            console.error('Ошибка загрузки меню:', error);
            this.showNotification('Ошибка загрузки меню', 'error');
        }
    }

    renderMenu(menu) {
        const menuList = document.getElementById('menuList');
        
        if (menu.length === 0) {
            menuList.innerHTML = '<div class="no-data">Блюд в меню нет</div>';
            return;
        }

        menuList.innerHTML = menu.map(item => `
            <div class="admin-list-item">
                <div class="admin-list-item-header">
                    <div style="display: flex; align-items: flex-start; gap: 1rem; flex: 1;">
                        ${item.image_url ? 
                            `<img src="${item.image_url}" alt="${item.name}" style="width: 80px; height: 80px; object-fit: cover; border-radius: 5px;">` :
                            `<div style="width: 80px; height: 80px; background: #f0f0f0; display: flex; align-items: center; justify-content: center; border-radius: 5px; color: #999;">
                                <i class="fas fa-utensils fa-2x"></i>
                            </div>`
                        }
                        <div class="admin-list-item-content">
                            <h3>${item.name}</h3>
                            <p>${item.description}</p>
                            <p><strong>Цена:</strong> ${item.price.toFixed(2)} руб.</p>
                            <p><strong>Категория:</strong> ${this.getCategoryText(item.category)}</p>
                            <p><strong>Статус:</strong> ${item.available ? 'Доступно' : 'Не доступно'}</p>
                        </div>
                    </div>
                </div>
                <div class="admin-actions">
                    <button class="btn btn-primary btn-sm" onclick="admin.openEditMenuItemModal('${item.id}')">
                        <i class="fas fa-edit"></i> Редактировать
                    </button>
                    <button class="btn btn-danger btn-sm" onclick="admin.deleteMenuItem('${item.id}')">
                        <i class="fas fa-trash"></i> Удалить
                    </button>
                </div>
            </div>
        `).join('');
    }

    async loadUsers() {
        try {
            const response = await fetch('/api/admin/users');
            const users = await response.json();
            this.renderUsers(users);
        } catch (error) {
            console.error('Ошибка загрузки пользователей:', error);
            this.showNotification('Ошибка загрузки пользователей', 'error');
        }
    }

    renderUsers(users) {
        const usersList = document.getElementById('usersList');
        
        if (users.length === 0) {
            usersList.innerHTML = '<div class="no-data">Пользователей нет</div>';
            return;
        }

        usersList.innerHTML = users.map(user => `
            <div class="admin-list-item">
                <div class="admin-list-item-header">
                    <div class="admin-list-item-content">
                        <h3>${user.name}</h3>
                        <p><strong>Email:</strong> ${user.email}</p>
                        <p><strong>Телефон:</strong> ${user.phone || 'Не указан'}</p>
                        <p><strong>Роль:</strong> ${user.role === 'admin' ? 'Администратор' : 'Пользователь'}</p>
                        <p><strong>Зарегистрирован:</strong> ${new Date(user.created_at).toLocaleDateString()}</p>
                    </div>
                </div>
            </div>
        `).join('');
    }

    async loadSettings() {
        try {
            const response = await fetch('/api/admin/settings');
            const settings = await response.json();
            this.renderSettings(settings);
        } catch (error) {
            console.error('Ошибка загрузки настроек:', error);
            this.showNotification('Ошибка загрузки настроек', 'error');
        }
    }

    renderSettings(settings) {
        document.getElementById('openingTime').value = settings.opening_time;
        document.getElementById('closingTime').value = settings.closing_time;
        document.getElementById('maxTables').value = settings.max_tables;
        document.getElementById('maxGuests').value = settings.max_guests_per_table;
    }

    // Методы для работы с заказами
    async updateOrderStatus(orderId, status) {
        try {
            const response = await fetch(`/api/admin/orders/${orderId}/status`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ status })
            });

            if (response.ok) {
                this.showNotification('Статус заказа обновлен', 'success');
                this.loadOrders();
            } else {
                this.showNotification('Ошибка обновления статуса', 'error');
            }
        } catch (error) {
            this.showNotification('Ошибка обновления статуса', 'error');
        }
    }

    async deleteOrder(orderId) {
        if (!confirm('Вы уверены, что хотите удалить этот заказ?')) return;
        
        try {
            const response = await fetch(`/api/admin/orders/${orderId}`, {
                method: 'DELETE'
            });

            if (response.ok) {
                this.showNotification('Заказ успешно удален', 'success');
                this.loadOrders();
            } else {
                this.showNotification('Ошибка удаления заказа', 'error');
            }
        } catch (error) {
            this.showNotification('Ошибка удаления заказа', 'error');
        }
    }

    // Методы для работы с бронированиями
    async updateReservationStatus(reservationId, status) {
        try {
            const response = await fetch(`/api/admin/reservations/${reservationId}/status`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ status })
            });

            if (response.ok) {
                this.showNotification('Статус бронирования обновлен', 'success');
                this.loadReservations();
            } else {
                this.showNotification('Ошибка обновления статуса', 'error');
            }
        } catch (error) {
            this.showNotification('Ошибка обновления статуса', 'error');
        }
    }

    async deleteReservation(reservationId) {
        if (!confirm('Вы уверены, что хотите удалить это бронирование?')) return;
        
        try {
            const response = await fetch(`/api/admin/reservations/${reservationId}`, {
                method: 'DELETE'
            });

            if (response.ok) {
                this.showNotification('Бронирование успешно удалено', 'success');
                this.loadReservations();
            } else {
                this.showNotification('Ошибка удаления бронирования', 'error');
            }
        } catch (error) {
            this.showNotification('Ошибка удаления бронирования', 'error');
        }
    }

    // Методы для работы с отзывами
    async deleteFeedback(feedbackId) {
        if (!confirm('Вы уверены, что хотите удалить этот отзыв?')) return;
        
        try {
            const response = await fetch(`/api/admin/feedback/${feedbackId}`, {
                method: 'DELETE'
            });

            if (response.ok) {
                this.showNotification('Отзыв успешно удален', 'success');
                this.loadFeedback();
            } else {
                this.showNotification('Ошибка удаления отзыва', 'error');
            }
        } catch (error) {
            this.showNotification('Ошибка удаления отзыва', 'error');
        }
    }

    openReplyModal(feedbackId) {
        const replyText = prompt('Введите ответ на отзыв:');
        if (replyText && replyText.trim()) {
            this.submitReply(feedbackId, replyText.trim());
        }
    }

    async submitReply(feedbackId, replyText) {
        try {
            const response = await fetch(`/api/admin/feedback/${feedbackId}/reply`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ reply_text: replyText })
            });

            if (response.ok) {
                this.showNotification('Ответ на отзыв сохранен', 'success');
                this.loadFeedback();
            } else {
                this.showNotification('Ошибка сохранения ответа', 'error');
            }
        } catch (error) {
            this.showNotification('Ошибка сохранения ответа', 'error');
        }
    }

    // Методы для работы с меню
    openAddMenuItemModal() {
        document.getElementById('addMenuItemModal').style.display = 'block';
    }

    closeAddMenuItemModal() {
        document.getElementById('addMenuItemModal').style.display = 'none';
        document.getElementById('addMenuItemForm').reset();
    }

    async handleAddMenuItem(e) {
        e.preventDefault();
        
        const formData = new FormData();
        formData.append('name', document.getElementById('itemName').value);
        formData.append('description', document.getElementById('itemDescription').value);
        formData.append('price', document.getElementById('itemPrice').value);
        formData.append('category', document.getElementById('itemCategory').value);
        
        const imageFile = document.getElementById('itemImage').files[0];
        if (imageFile) {
            formData.append('image', imageFile);
        }

        try {
            const response = await fetch('/api/admin/menu', {
                method: 'POST',
                body: formData
            });

            const result = await response.json();
            
            if (response.ok) {
                this.showNotification('Блюдо успешно добавлено!', 'success');
                this.closeAddMenuItemModal();
                this.loadMenu();
            } else {
                this.showNotification(result.error, 'error');
            }
        } catch (error) {
            this.showNotification('Ошибка при добавлении блюда', 'error');
        }
    }

    async openEditMenuItemModal(menuItemId) {
        try {
            const response = await fetch(`/api/admin/menu/${menuItemId}`);
            const item = await response.json();
            
            if (response.ok) {
                document.getElementById('editItemId').value = item.id;
                document.getElementById('editItemName').value = item.name;
                document.getElementById('editItemDescription').value = item.description;
                document.getElementById('editItemPrice').value = item.price;
                document.getElementById('editItemCategory').value = item.category;
                document.getElementById('editItemAvailable').checked = item.available;
                
                const currentImage = document.getElementById('currentImage');
                if (item.image_url) {
                    currentImage.innerHTML = `
                        <p>Текущее изображение:</p>
                        <img src="${item.image_url}" alt="${item.name}" style="width: 100px; height: 100px; object-fit: cover; border-radius: 5px;">
                    `;
                } else {
                    currentImage.innerHTML = '<p>Изображение не установлено</p>';
                }
                
                document.getElementById('editMenuItemModal').style.display = 'block';
            }
        } catch (error) {
            this.showNotification('Ошибка загрузки данных блюда', 'error');
        }
    }

    closeEditMenuItemModal() {
        document.getElementById('editMenuItemModal').style.display = 'none';
        document.getElementById('editMenuItemForm').reset();
        document.getElementById('currentImage').innerHTML = '';
    }

    async handleEditMenuItem(e) {
        e.preventDefault();
        
        const itemId = document.getElementById('editItemId').value;
        const formData = new FormData();
        formData.append('name', document.getElementById('editItemName').value);
        formData.append('description', document.getElementById('editItemDescription').value);
        formData.append('price', document.getElementById('editItemPrice').value);
        formData.append('category', document.getElementById('editItemCategory').value);
        formData.append('available', document.getElementById('editItemAvailable').checked);
        
        const imageFile = document.getElementById('editItemImage').files[0];
        if (imageFile) {
            formData.append('image', imageFile);
        }

        try {
            const response = await fetch(`/api/admin/menu/${itemId}`, {
                method: 'PUT',
                body: formData
            });

            if (response.ok) {
                this.showNotification('Блюдо успешно обновлено!', 'success');
                this.closeEditMenuItemModal();
                this.loadMenu();
            } else {
                const result = await response.json();
                this.showNotification(result.error, 'error');
            }
        } catch (error) {
            this.showNotification('Ошибка при обновлении блюда', 'error');
        }
    }

    async deleteMenuItem(menuItemId) {
        if (!confirm('Вы уверены, что хотите удалить это блюдо?')) return;
        
        try {
            const response = await fetch(`/api/admin/menu/${menuItemId}`, {
                method: 'DELETE'
            });

            if (response.ok) {
                this.showNotification('Блюдо успешно удалено', 'success');
                this.loadMenu();
            } else {
                this.showNotification('Ошибка удаления блюда', 'error');
            }
        } catch (error) {
            this.showNotification('Ошибка удаления блюда', 'error');
        }
    }

    // Методы для работы с пользователями
    openAddAdminModal() {
        document.getElementById('addAdminModal').style.display = 'block';
    }

    closeAddAdminModal() {
        document.getElementById('addAdminModal').style.display = 'none';
        document.getElementById('addAdminForm').reset();
    }

    async handleAddAdmin(e) {
        e.preventDefault();
        
        const adminData = {
            name: document.getElementById('adminName').value,
            email: document.getElementById('adminNewEmail').value,
            phone: document.getElementById('adminPhone').value,
            password: document.getElementById('adminNewPassword').value
        };

        try {
            const response = await fetch('/api/admin/users', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(adminData)
            });

            const result = await response.json();
            
            if (response.ok) {
                this.showNotification('Администратор успешно добавлен!', 'success');
                this.closeAddAdminModal();
                this.loadUsers();
            } else {
                this.showNotification(result.error, 'error');
            }
        } catch (error) {
            this.showNotification('Ошибка при добавлении администратора', 'error');
        }
    }

    // Методы для работы с настройками
    async handleSettingsUpdate(e) {
        e.preventDefault();
        
        const settingsData = {
            opening_time: document.getElementById('openingTime').value,
            closing_time: document.getElementById('closingTime').value,
            max_tables: parseInt(document.getElementById('maxTables').value),
            max_guests_per_table: parseInt(document.getElementById('maxGuests').value)
        };

        try {
            const response = await fetch('/api/admin/settings', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(settingsData)
            });

            if (response.ok) {
                this.showNotification('Настройки успешно обновлены!', 'success');
            } else {
                this.showNotification('Ошибка обновления настроек', 'error');
            }
        } catch (error) {
            this.showNotification('Ошибка при обновлении настроек', 'error');
        }
    }

    // Вспомогательные методы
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

    getCategoryText(category) {
        const categoryMap = {
            'main': 'Основные блюда',
            'salads': 'Салаты',
            'desserts': 'Десерты',
            'drinks': 'Напитки'
        };
        return categoryMap[category] || category;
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

    logout() {
        localStorage.removeItem('adminToken');
        window.location.href = '/';
    }
}

// Глобальные функции
function logoutAdmin() {
    if (confirm('Вы уверены, что хотите выйти?')) {
        admin.logout();
    }
}

function openAddMenuItemModal() {
    admin.openAddMenuItemModal();
}

function closeAddMenuItemModal() {
    admin.closeAddMenuItemModal();
}

function openAddAdminModal() {
    admin.openAddAdminModal();
}

function closeAddAdminModal() {
    admin.closeAddAdminModal();
}

function closeEditMenuItemModal() {
    admin.closeEditMenuItemModal();
}

// Инициализация админ-панели
const admin = new AdminPanel();
