// Notification System
class NotificationSystem {
    constructor() {
        this.notificationBell = document.getElementById('notificationBell');
        this.notificationBadge = document.getElementById('notificationBadge');
        this.notificationDropdown = document.getElementById('notificationDropdown');
        this.notificationList = document.getElementById('notificationList');
        this.updateInterval = null;
        
        this.init();
    }
    
    init() {
        // Toggle dropdown
        this.notificationBell.addEventListener('click', () => {
            this.toggleDropdown();
        });
        
        // Close dropdown when clicking outside
        document.addEventListener('click', (e) => {
            if (!this.notificationBell.contains(e.target) && !this.notificationDropdown.contains(e.target)) {
                this.hideDropdown();
            }
        });
        
        // Load initial notifications
        this.loadNotifications();
        
        // Set up auto-refresh every 30 seconds
        this.updateInterval = setInterval(() => {
            this.loadNotifications();
        }, 30000);
    }
    
    async loadNotifications() {
        try {
            const response = await fetch('/api/notifications/count');
            const data = await response.json();
            
            const totalNotifications = data.totalNotifications || 0;
            this.updateBadge(totalNotifications);
            
            if (totalNotifications > 0) {
                this.loadNotificationDetails();
            } else {
                this.clearNotificationList();
            }
        } catch (error) {
            console.error('Error loading notifications:', error);
        }
    }
    
    async loadNotificationDetails() {
        try {
            const response = await fetch('/api/notifications/details');
            const notifications = await response.json();
            
            this.renderNotifications(notifications);
        } catch (error) {
            console.error('Error loading notification details:', error);
        }
    }
    
    renderNotifications(notifications) {
        if (!notifications || notifications.length === 0) {
            this.clearNotificationList();
            return;
        }
        
        this.notificationList.innerHTML = notifications.map(notification => `
            <div class="notification-item unread" onclick="notificationSystem.handleNotificationClick('${notification.url}')">
                <div class="d-flex align-items-center">
                    <div class="notification-icon ${notification.color}">
                        <i class="fas ${notification.icon}"></i>
                    </div>
                    <div class="notification-content">
                        <div class="notification-title">${notification.title}</div>
                        <div class="notification-message">${notification.message}</div>
                        <div class="notification-time">Vừa xong</div>
                    </div>
                    <div class="notification-count">${notification.count}</div>
                </div>
            </div>
        `).join('');
    }
    
    clearNotificationList() {
        this.notificationList.innerHTML = `
            <div class="no-notifications">
                <i class="fas fa-bell-slash mb-2"></i>
                <div>Không có thông báo mới</div>
            </div>
        `;
    }
    
    updateBadge(count) {
        if (count > 0) {
            this.notificationBadge.textContent = count;
            this.notificationBadge.style.display = 'flex';
            this.notificationBadge.classList.add('has-notifications');
        } else {
            this.notificationBadge.style.display = 'none';
            this.notificationBadge.classList.remove('has-notifications');
        }
    }
    
    toggleDropdown() {
        if (this.notificationDropdown.style.display === 'none') {
            this.showDropdown();
        } else {
            this.hideDropdown();
        }
    }
    
    showDropdown() {
        this.notificationDropdown.style.display = 'block';
    }
    
    hideDropdown() {
        this.notificationDropdown.style.display = 'none';
    }
    
    handleNotificationClick(url) {
        if (url) {
            window.location.href = url;
        }
        this.hideDropdown();
    }
    
    // Method to manually refresh notifications
    refresh() {
        this.loadNotifications();
    }
    
    // Method to destroy the notification system
    destroy() {
        if (this.updateInterval) {
            clearInterval(this.updateInterval);
        }
    }
}

// Initialize notification system when DOM is loaded
let notificationSystem;
document.addEventListener('DOMContentLoaded', function() {
    notificationSystem = new NotificationSystem();
}); 