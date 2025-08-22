document.addEventListener('DOMContentLoaded', function() {
    // Xử lý nút ngừng bán sản phẩm
    document.addEventListener('click', function(e) {
        if (e.target.closest('.btn-delete')) {
            e.preventDefault();
            const button = e.target.closest('.btn-delete');
            const productId = button.getAttribute('data-id');
            const productName = button.getAttribute('data-name');
            
            showStopSellingModal(productId, productName);
        }
        
        if (e.target.closest('.btn-restore')) {
            e.preventDefault();
            const button = e.target.closest('.btn-restore');
            const productId = button.getAttribute('data-id');
            const productName = button.getAttribute('data-name');
            
            showRestoreSellingModal(productId, productName);
        }
    });
});

function showStopSellingModal(productId, productName) {
    const modalHtml = `
        <div class="modal fade" id="stopSellingModal" tabindex="-1" aria-labelledby="stopSellingModalLabel" aria-hidden="true">
            <div class="modal-dialog">
                <div class="modal-content">
                    <div class="modal-header">
                        <h5 class="modal-title" id="stopSellingModalLabel">
                            <i class="fas fa-exclamation-triangle text-warning me-2"></i>
                            Xác nhận ngừng bán sản phẩm
                        </h5>
                        <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
                    </div>
                    <div class="modal-body">
                        <p>Bạn có chắc chắn muốn <strong class="text-warning">ngừng bán</strong> sản phẩm:</p>
                        <div class="alert alert-info">
                            <strong>${productName}</strong>
                        </div>
                        <p class="text-muted small">
                            <i class="fas fa-info-circle me-1"></i>
                            Sản phẩm sẽ không còn hiển thị cho khách hàng và không thể đặt hàng.
                        </p>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">
                            <i class="fas fa-times me-1"></i>Hủy
                        </button>
                        <button type="button" class="btn btn-warning" onclick="confirmStopSelling(${productId})">
                            <i class="fas fa-pause me-1"></i>Ngừng bán
                        </button>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    // Xóa modal cũ nếu có
    const existingModal = document.getElementById('stopSellingModal');
    if (existingModal) {
        existingModal.remove();
    }
    
    // Thêm modal mới vào body
    document.body.insertAdjacentHTML('beforeend', modalHtml);
    
    // Hiển thị modal
    const modal = new bootstrap.Modal(document.getElementById('stopSellingModal'));
    modal.show();
}

function showRestoreSellingModal(productId, productName) {
    const modalHtml = `
        <div class="modal fade" id="restoreSellingModal" tabindex="-1" aria-labelledby="restoreSellingModalLabel" aria-hidden="true">
            <div class="modal-dialog">
                <div class="modal-content">
                    <div class="modal-header">
                        <h5 class="modal-title" id="restoreSellingModalLabel">
                            <i class="fas fa-check-circle text-success me-2"></i>
                            Xác nhận khôi phục bán sản phẩm
                        </h5>
                        <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
                    </div>
                    <div class="modal-body">
                        <p>Bạn có chắc chắn muốn <strong class="text-success">khôi phục bán</strong> sản phẩm:</p>
                        <div class="alert alert-success">
                            <strong>${productName}</strong>
                        </div>
                        <p class="text-muted small">
                            <i class="fas fa-info-circle me-1"></i>
                            Sản phẩm sẽ được hiển thị lại cho khách hàng và có thể đặt hàng.
                        </p>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">
                            <i class="fas fa-times me-1"></i>Hủy
                        </button>
                        <button type="button" class="btn btn-success" onclick="confirmRestoreSelling(${productId})">
                            <i class="fas fa-play me-1"></i>Khôi phục bán
                        </button>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    // Xóa modal cũ nếu có
    const existingModal = document.getElementById('restoreSellingModal');
    if (existingModal) {
        existingModal.remove();
    }
    
    // Thêm modal mới vào body
    document.body.insertAdjacentHTML('beforeend', modalHtml);
    
    // Hiển thị modal
    const modal = new bootstrap.Modal(document.getElementById('restoreSellingModal'));
    modal.show();
}

async function confirmStopSelling(productId) {
    try {
        const response = await fetch(`/admin/product/${productId}/status`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'X-Requested-With': 'XMLHttpRequest'
            },
            body: JSON.stringify({ status: false })
        });
        
        const result = await response.json();
        
        if (result.success) {
            // Hiển thị thông báo thành công
            showNotification('success', result.message);
            
            // Đóng modal
            const modal = bootstrap.Modal.getInstance(document.getElementById('stopSellingModal'));
            modal.hide();
            
            // Reload trang để cập nhật UI
            setTimeout(() => {
                location.reload();
            }, 1000);
        } else {
            showNotification('error', result.message || 'Có lỗi xảy ra');
        }
    } catch (error) {
        console.error('Error:', error);
        showNotification('error', 'Có lỗi xảy ra khi cập nhật trạng thái sản phẩm');
    }
}

async function confirmRestoreSelling(productId) {
    try {
        const response = await fetch(`/admin/product/${productId}/status`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'X-Requested-With': 'XMLHttpRequest'
            },
            body: JSON.stringify({ status: true })
        });
        
        const result = await response.json();
        
        if (result.success) {
            // Hiển thị thông báo thành công
            showNotification('success', result.message);
            
            // Đóng modal
            const modal = bootstrap.Modal.getInstance(document.getElementById('restoreSellingModal'));
            modal.hide();
            
            // Reload trang để cập nhật UI
            setTimeout(() => {
                location.reload();
            }, 1000);
        } else {
            showNotification('error', result.message || 'Có lỗi xảy ra');
        }
    } catch (error) {
        console.error('Error:', error);
        showNotification('error', 'Có lỗi xảy ra khi cập nhật trạng thái sản phẩm');
    }
}

function showNotification(type, message) {
    // Kiểm tra xem có Bootstrap Toast không
    if (typeof bootstrap !== 'undefined' && bootstrap.Toast) {
        // Tạo toast notification
        const toastHtml = `
            <div class="toast align-items-center text-white bg-${type === 'success' ? 'success' : 'danger'} border-0" role="alert" aria-live="assertive" aria-atomic="true">
                <div class="d-flex">
                    <div class="toast-body">
                        <i class="fas fa-${type === 'success' ? 'check-circle' : 'exclamation-circle'} me-2"></i>
                        ${message}
                    </div>
                    <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button>
                </div>
            </div>
        `;
        
        // Thêm toast vào container
        let toastContainer = document.getElementById('toastContainer');
        if (!toastContainer) {
            toastContainer = document.createElement('div');
            toastContainer.id = 'toastContainer';
            toastContainer.className = 'toast-container position-fixed top-0 end-0 p-3';
            toastContainer.style.zIndex = '9999';
            document.body.appendChild(toastContainer);
        }
        
        toastContainer.insertAdjacentHTML('beforeend', toastHtml);
        
        // Hiển thị toast cuối cùng
        const toastElement = toastContainer.lastElementChild;
        const toast = new bootstrap.Toast(toastElement);
        toast.show();
        
        // Tự động xóa toast sau khi ẩn
        toastElement.addEventListener('hidden.bs.toast', function() {
            toastElement.remove();
        });
    } else {
        // Fallback: sử dụng alert nếu không có Bootstrap
        alert(message);
    }
}
