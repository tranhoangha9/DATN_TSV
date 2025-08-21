// =====================================================
// NOTIFICATION UTILITIES - Dùng chung cho tất cả trang admin
// =====================================================

// Đảm bảo các function chỉ được định nghĩa một lần
if (!window.NotificationUtils) {
    window.NotificationUtils = {};
}

// Global utility functions để tránh lỗi "Illegal invocation" - Sử dụng toast cho tất cả
window.showError = (message, title = 'Lỗi') => {
    try {
        // Luôn sử dụng toast notification
        window.showToast(message, 'error', title);
    } catch (error) {
        console.error('Error in showError:', error);
        alert(title + ': ' + message);
    }
};

window.showSuccess = (message, title = 'Thành công') => {
    try {
        // Luôn sử dụng toast notification
        window.showToast(message, 'success', title);
    } catch (error) {
        console.error('Error in showSuccess:', error);
        alert(title + ': ' + message);
    }
};

window.showWarning = (message, title = 'Cảnh báo') => {
    try {
        // Luôn sử dụng toast notification
        window.showToast(message, 'warning', title);
    } catch (error) {
        console.error('Error in showWarning:', error);
        alert(title + ': ' + message);
    }
};

window.showToast = (message, type = 'info', title = null) => {
    try {
        const toastContainer = document.querySelector('.toast-container') || window.createToastContainer();
        if (!toastContainer) {
            alert(message);
            return;
        }
        
        const toastId = 'toast-' + Date.now();
        const iconClass = type === 'success' ? 'fa-check-circle text-success' : 
                         type === 'error' ? 'fa-exclamation-triangle text-danger' : 
                         type === 'warning' ? 'fa-exclamation-triangle text-warning' :
                         'fa-info-circle text-info';
        
        // Sử dụng title nếu có, không thì dùng default
        const displayTitle = title || (type === 'success' ? 'Thành công' : 
                                      type === 'error' ? 'Lỗi' : 
                                      type === 'warning' ? 'Cảnh báo' : 'Thông báo');
        
        const toastHTML = `
            <div id="${toastId}" class="toast" role="alert" aria-live="assertive" aria-atomic="true">
                <div class="toast-header">
                    <i class="fas ${iconClass} me-2"></i>
                    <strong class="me-auto">${displayTitle}</strong>
                    <button type="button" class="btn-close" data-bs-dismiss="toast" aria-label="Close"></button>
                </div>
                <div class="toast-body">${message}</div>
            </div>
        `;
        
        toastContainer.insertAdjacentHTML('beforeend', toastHTML);
        const toast = new bootstrap.Toast(document.getElementById(toastId));
        toast.show();
        
        // Auto remove after hidden
        document.getElementById(toastId).addEventListener('hidden.bs.toast', function() {
            this.remove();
        });
        
        // Auto hide sau 5 giây
        setTimeout(() => {
            if (document.getElementById(toastId)) {
                toast.hide();
            }
        }, 5000);
        
    } catch (error) {
        console.error('Error in showToast:', error);
        alert(message);
    }
};

window.createToastContainer = () => {
    try {
        const container = document.createElement('div');
        container.className = 'toast-container position-fixed top-0 end-0 p-3';
        container.style.cssText = 'z-index: 9999; max-width: 400px;';
        document.body.appendChild(container);
        return container;
    } catch (error) {
        console.error('Error in createToastContainer:', error);
        return null;
    }
};

// Function để hiển thị thông tin chi tiết về kết quả áp dụng promotion
window.showPromotionResultDetails = (data) => {
    try {
        if (!data.warningMessage) return;
        
        // Hiển thị thông báo chính bằng toast
        window.showToast(data.warningMessage, 'info', 'Kết quả áp dụng chương trình giảm giá');
        
        // Hiển thị thông tin chi tiết về sản phẩm đã áp dụng
        if (data.appliedCount !== undefined && data.appliedCount > 0) {
            setTimeout(() => {
                window.showToast(`✅ Đã áp dụng thành công cho ${data.appliedCount} sản phẩm`, 'success', 'Thành công');
            }, 1000);
        }
        
        // Hiển thị thông tin chi tiết về sản phẩm bị bỏ qua
        if (data.skippedCount !== undefined && data.skippedCount > 0) {
            setTimeout(() => {
                window.showToast(`⚠️ Đã bỏ qua ${data.skippedCount} sản phẩm do xung đột với chương trình khác`, 'warning', 'Cảnh báo');
                
                // Nếu có danh sách sản phẩm bị bỏ qua, hiển thị chi tiết
                if (data.skippedProducts && data.skippedProducts.length > 0) {
                    setTimeout(() => {
                        const skippedNames = data.skippedProducts.slice(0, 3).map(p => p.name || p.productName || 'Sản phẩm').join(', ');
                        const moreText = data.skippedProducts.length > 3 ? ` và ${data.skippedProducts.length - 3} sản phẩm khác` : '';
                        window.showToast(`Sản phẩm bị bỏ qua: ${skippedNames}${moreText}`, 'warning', 'Chi tiết sản phẩm bị bỏ qua');
                    }, 2000);
                }
                
                // Nếu có thông tin về chương trình xung đột
                if (data.conflictingPromotions && data.conflictingPromotions.length > 0) {
                    setTimeout(() => {
                        const conflictNames = data.conflictingPromotions.slice(0, 2).map(p => p.name || p.promotionName || 'Chương trình').join(', ');
                        const moreText = data.conflictingPromotions.length > 2 ? ` và ${data.conflictingPromotions.length - 2} chương trình khác` : '';
                        window.showToast(`Xung đột với: ${conflictNames}${moreText}`, 'warning', 'Chương trình xung đột');
                    }, 3000);
                }
            }, 1500);
        }
        
        // Hiển thị thông tin tổng kết
        if (data.totalProducts !== undefined) {
            setTimeout(() => {
                const summary = `Tổng cộng: ${data.appliedCount || 0} áp dụng, ${data.skippedCount || 0} bỏ qua / ${data.totalProducts} sản phẩm`;
                window.showToast(summary, 'info', 'Tổng kết');
            }, 4000);
        }
        
    } catch (error) {
        console.error('Error in showPromotionResultDetails:', error);
        alert('Có lỗi khi hiển thị thông tin chi tiết: ' + error.message);
    }
};

// Utility function để xử lý API calls với error handling
window.apiCall = async (url, options = {}) => {
    try {
        const response = await fetch(url, options);
        
        // Kiểm tra nếu response là redirect (thường là do session hết hạn)
        if (response.redirected || response.url.includes('/admin/login')) {
            window.location.href = '/admin/login';
            return null;
        }
        
        // Kiểm tra HTTP status
        if (!response.ok) {
            if (response.status === 401 || response.status === 403) {
                // Redirect to login nếu unauthorized
                window.location.href = '/admin/login';
                return null;
            }
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        // Kiểm tra content type
        const contentType = response.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
            return await response.json();
        } else {
            // Nếu không phải JSON, có thể là redirect
            const text = await response.text();
            if (text.includes('redirect:') || text.includes('window.location')) {
                window.location.href = '/admin/login';
                return null;
            }
            throw new Error('Response is not JSON');
        }
    } catch (error) {
        console.error('API call error:', error);
        if (error.message.includes('redirect:')) {
            window.location.href = '/admin/login';
            return null;
        }
        throw error;
    }
};

// Đánh dấu đã load xong
window.NotificationUtils.loaded = true;
console.log('✅ Notification utilities loaded successfully');
