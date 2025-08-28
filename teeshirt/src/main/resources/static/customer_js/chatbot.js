// Chatbot JavaScript
class ChatbotWidget {
    constructor() {
        this.sessionId = null;
        this.isOpen = false;
        this.isTyping = false;
        this.lastUserMessage = '';
        this.lastAction = null;
        
        this.init();
    }
    
    init() {
        this.generateSessionId();
        this.loadWelcomeMessage();
        this.setupEventListeners();
        this.showNotification();
    }
    
    generateSessionId() {
        this.sessionId = 'chat_' + Math.random().toString(36).substr(2, 9);
    }
    
    async loadWelcomeMessage() {
        try {
            const response = await fetch(`/api/chatbot/welcome?sessionId=${this.sessionId}`);
            const data = await response.json();
            
            if (response.ok) {
                this.displayBotMessage(data);
                this.updateQuickActions(data.actions);
            } else {
                console.error('Failed to load welcome message:', data);
            }
        } catch (error) {
            console.error('Error loading welcome message:', error);
            this.showError('Không thể tải tin nhắn chào mừng. Vui lòng thử lại.');
        }
    }
    
    setupEventListeners() {
        // Input field events
        const input = document.getElementById('chatbot-input');
        if (input) {
            input.addEventListener('input', () => {
                this.toggleSendButton();
            });
        }
        
        // Quick action buttons
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('suggestion-btn')) {
                this.handleSuggestionClick(e.target.textContent);
            } else if (e.target.classList.contains('action-btn')) {
                this.handleActionClick(e.target.textContent);
            } else if (e.target.classList.contains('quick-action-btn')) {
                this.handleQuickActionClick(e.target.textContent);
            }
        });
    }
    
    toggleChatbot() {
        const window = document.getElementById('chatbot-window');
        const button = document.getElementById('chatbot-button');
        
        if (this.isOpen) {
            window.style.display = 'none';
            button.style.transform = 'scale(1)';
            this.isOpen = false;
        } else {
            window.style.display = 'flex';
            button.style.transform = 'scale(1.05)';
            this.isOpen = true;
            this.hideNotification();
            this.scrollToBottom();
        }
    }
    
    async sendMessage() {
        const input = document.getElementById('chatbot-input');
        const message = input.value.trim();
        
        if (!message) return;
        
        // Display user message
        this.displayUserMessage(message);
        this.lastUserMessage = message;
        
        // Clear input
        input.value = '';
        this.toggleSendButton();
        
        // Show typing indicator
        this.showTypingIndicator();
        
        try {
            // Send message to API
            const response = await fetch('/api/chatbot/chat', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    message: message,
                    sessionId: this.sessionId,
                    timestamp: Date.now()
                })
            });
            
            const data = await response.json();
            
            if (response.ok) {
                // Hide typing indicator
                this.hideTypingIndicator();
                
                // Display bot response
                this.displayBotMessage(data);
                
                // Update quick actions
                this.updateQuickActions(data.actions);
                
                // Check if human support is required
                if (data.requiresHumanSupport) {
                    this.showHumanSupportPrompt();
                }
                
            } else {
                throw new Error(data.message || 'Có lỗi xảy ra');
            }
            
        } catch (error) {
            console.error('Error sending message:', error);
            this.hideTypingIndicator();
            this.showError('Không thể gửi tin nhắn. Vui lòng thử lại.');
        }
        
        this.scrollToBottom();
    }
    
    displayUserMessage(message) {
        const messagesContainer = document.getElementById('chatbot-messages');
        const messageElement = document.createElement('div');
        messageElement.className = 'chatbot-message user';
        
        messageElement.innerHTML = `
            <div class="message-content user">
                ${this.escapeHtml(message)}
                <div class="message-timestamp">${this.getCurrentTime()}</div>
            </div>
        `;
        
        messagesContainer.appendChild(messageElement);
    }
    
    displayBotMessage(response) {
        const messagesContainer = document.getElementById('chatbot-messages');
        const messageElement = document.createElement('div');
        messageElement.className = 'chatbot-message bot';
        
        let messageHtml = `
            <div class="message-content bot">
                ${this.formatMessage(response.message)}
                <div class="message-timestamp">${this.getCurrentTime()}</div>
            </div>
        `;
        
        // Add suggestions if available
        if (response.suggestions && response.suggestions.length > 0) {
            messageHtml += `
                <div class="chatbot-suggestions">
                    ${response.suggestions.map(suggestion => 
                        `<button class="suggestion-btn" onclick="chatbot.handleSuggestionClick('${this.escapeHtml(suggestion)}')">${this.escapeHtml(suggestion)}</button>`
                    ).join('')}
                </div>
            `;
        }
        
        // Add actions if available
        if (response.actions && response.actions.length > 0) {
            messageHtml += `
                <div class="chatbot-actions">
                    ${response.actions.map(action => 
                        `<button class="action-btn" onclick="chatbot.handleActionClick('${this.escapeHtml(action)}')">${this.escapeHtml(action)}</button>`
                    ).join('')}
                </div>
            `;
        }
        
        messageElement.innerHTML = messageHtml;
        messagesContainer.appendChild(messageElement);
    }
    
    showTypingIndicator() {
        if (this.isTyping) return;
        
        this.isTyping = true;
        const messagesContainer = document.getElementById('chatbot-messages');
        const typingElement = document.createElement('div');
        typingElement.className = 'chatbot-message bot';
        typingElement.id = 'typing-indicator';
        
        typingElement.innerHTML = `
            <div class="typing-indicator">
                <div class="typing-dot"></div>
                <div class="typing-dot"></div>
                <div class="typing-dot"></div>
            </div>
        `;
        
        messagesContainer.appendChild(typingElement);
        this.scrollToBottom();
    }
    
    hideTypingIndicator() {
        this.isTyping = false;
        const typingElement = document.getElementById('typing-indicator');
        if (typingElement) {
            typingElement.remove();
        }
    }
    
    updateQuickActions(actions) {
        const quickActionsContainer = document.getElementById('chatbot-quick-actions');
        if (!quickActionsContainer || !actions) return;
        
        quickActionsContainer.innerHTML = actions.map(action => 
            `<button class="quick-action-btn">${this.escapeHtml(action)}</button>`
        ).join('');
    }
    
    handleSuggestionClick(suggestion) {
        this.lastAction = 'suggestion';
        this.sendSuggestion(suggestion);
    }
    
    handleActionClick(action) {
        this.lastAction = 'action';
        this.sendAction(action);
    }
    
    handleQuickActionClick(action) {
        this.lastAction = 'quick_action';
        this.sendQuickAction(action);
    }
    
    async sendSuggestion(suggestion) {
        // Display user message
        this.displayUserMessage(suggestion);
        
        // Show typing indicator
        this.showTypingIndicator();
        
        try {
            const response = await fetch('/api/chatbot/chat', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    message: suggestion,
                    sessionId: this.sessionId,
                    timestamp: Date.now()
                })
            });
            
            const data = await response.json();
            
            if (response.ok) {
                this.hideTypingIndicator();
                this.displayBotMessage(data);
                this.updateQuickActions(data.actions);
            } else {
                throw new Error(data.message || 'Có lỗi xảy ra');
            }
            
        } catch (error) {
            console.error('Error sending suggestion:', error);
            this.hideTypingIndicator();
            this.showError('Không thể gửi gợi ý. Vui lòng thử lại.');
        }
        
        this.scrollToBottom();
    }
    
    async sendAction(action) {
        // Handle specific actions
        switch (action.toLowerCase()) {
            case 'tìm kiếm':
                this.handleSearchAction();
                break;
            case 'xem sản phẩm':
                this.handleViewProductsAction();
                break;
            case 'kiểm tra đơn hàng':
                this.handleCheckOrderAction();
                break;
            case 'liên hệ hỗ trợ':
                this.handleContactSupportAction();
                break;
            default:
                // Send as regular message
                this.sendSuggestion(action);
        }
    }
    
    async sendQuickAction(action) {
        this.sendSuggestion(action);
    }
    
    handleSearchAction() {
        // Redirect to product search page
        window.location.href = '/product/list';
    }
    
    handleViewProductsAction() {
        // Redirect to product list page
        window.location.href = '/product/list';
    }
    
    handleCheckOrderAction() {
        // Redirect to account page or show order check modal
        if (window.location.pathname.includes('/account')) {
            // Already on account page, show orders tab
            this.showOrdersTab();
        } else {
            // Redirect to account page
            window.location.href = '/account';
        }
    }
    
    handleContactSupportAction() {
        this.requestHumanSupport();
    }
    
    showOrdersTab() {
        // This would need to be implemented based on your account page structure
        console.log('Show orders tab');
    }
    
    async showHelp() {
        try {
            const response = await fetch(`/api/chatbot/help?sessionId=${this.sessionId}`);
            const data = await response.json();
            
            if (response.ok) {
                this.displayBotMessage(data);
                this.updateQuickActions(data.actions);
            } else {
                throw new Error(data.message || 'Có lỗi xảy ra');
            }
            
        } catch (error) {
            console.error('Error loading help:', error);
            this.showError('Không thể tải thông tin trợ giúp. Vui lòng thử lại.');
        }
        
        this.scrollToBottom();
    }
    
    async requestHumanSupport() {
        try {
            const response = await fetch(`/api/chatbot/human-support?sessionId=${this.sessionId}`);
            const data = await response.json();
            
            if (response.ok) {
                this.displayBotMessage(data);
                this.updateQuickActions(data.actions);
            } else {
                throw new Error(data.message || 'Có lỗi xảy ra');
            }
            
        } catch (error) {
            console.error('Error requesting human support:', error);
            this.showError('Không thể kết nối với nhân viên hỗ trợ. Vui lòng thử lại.');
        }
        
        this.scrollToBottom();
    }
    
    showHumanSupportPrompt() {
        // Show a special prompt for human support
        const messagesContainer = document.getElementById('chatbot-messages');
        const promptElement = document.createElement('div');
        promptElement.className = 'chatbot-message bot';
        
        promptElement.innerHTML = `
            <div class="message-content bot" style="background: #fff3cd; border-color: #ffeaa7; color: #856404;">
                <strong>💡 Gợi ý:</strong> Bạn có muốn được hỗ trợ bởi nhân viên không? 
                Nhân viên sẽ hỗ trợ bạn trong thời gian sớm nhất!
                <div class="message-timestamp">${this.getCurrentTime()}</div>
            </div>
        `;
        
        messagesContainer.appendChild(promptElement);
    }
    
    showNotification() {
        const notification = document.getElementById('chatbot-notification');
        if (notification) {
            notification.style.display = 'block';
        }
    }
    
    hideNotification() {
        const notification = document.getElementById('chatbot-notification');
        if (notification) {
            notification.style.display = 'none';
        }
    }
    
    showError(message) {
        const errorModal = document.getElementById('chatbot-error-modal');
        const errorMessage = document.getElementById('error-message');
        
        if (errorModal && errorMessage) {
            errorMessage.textContent = message;
            errorModal.style.display = 'flex';
        }
    }
    
    closeErrorModal() {
        const errorModal = document.getElementById('chatbot-error-modal');
        if (errorModal) {
            errorModal.style.display = 'none';
        }
    }
    
    retryLastAction() {
        this.closeErrorModal();
        
        if (this.lastAction === 'suggestion' && this.lastUserMessage) {
            this.sendSuggestion(this.lastUserMessage);
        } else if (this.lastAction === 'action' && this.lastUserMessage) {
            this.sendAction(this.lastUserMessage);
        } else {
            this.sendMessage();
        }
    }
    
    toggleSendButton() {
        const input = document.getElementById('chatbot-input');
        const sendBtn = document.getElementById('chatbot-send');
        
        if (input && sendBtn) {
            const hasText = input.value.trim().length > 0;
            sendBtn.disabled = !hasText;
        }
    }
    
    scrollToBottom() {
        const messagesContainer = document.getElementById('chatbot-messages');
        if (messagesContainer) {
            messagesContainer.scrollTop = messagesContainer.scrollHeight;
        }
    }
    
    formatMessage(message) {
        if (!message) return '';
        
        // Convert line breaks to HTML
        return this.escapeHtml(message).replace(/\n/g, '<br>');
    }
    
    escapeHtml(text) {
        if (!text) return '';
        
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
    
    getCurrentTime() {
        const now = new Date();
        return now.toLocaleTimeString('vi-VN', { 
            hour: '2-digit', 
            minute: '2-digit' 
        });
    }
}

// Global functions for HTML onclick handlers
function toggleChatbot() {
    chatbot.toggleChatbot();
}

function sendMessage() {
    chatbot.sendMessage();
}

function handleChatbotKeyPress(event) {
    if (event.key === 'Enter') {
        sendMessage();
    }
}

function showHelp() {
    chatbot.showHelp();
}

function requestHumanSupport() {
    chatbot.requestHumanSupport();
}

function closeErrorModal() {
    chatbot.closeErrorModal();
}

function retryLastAction() {
    chatbot.retryLastAction();
}

// Initialize chatbot when DOM is loaded
let chatbot;
document.addEventListener('DOMContentLoaded', function() {
    chatbot = new ChatbotWidget();
});

// Export for global access
window.chatbot = chatbot;
