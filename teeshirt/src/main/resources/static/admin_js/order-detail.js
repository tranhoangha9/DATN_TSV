// Biến global để lưu trạng thái hiện tại
let currentOrderStatus = null;

// Định nghĩa các trạng thái đơn hàng theo database schema mới
const ORDER_STATUSES = [
    { key: 'pending', label: 'Chờ xác nhận', nextLabel: 'Chuyển sang Đã xác nhận' },
    { key: 'confirmed', label: 'Đã xác nhận', nextLabel: 'Chuyển sang Đang chuẩn bị hàng' },
    { key: 'processing', label: 'Đang chuẩn bị hàng', nextLabel: 'Chuyển sang Đang giao hàng' },
    { key: 'shipping', label: 'Đang giao hàng', nextLabel: 'Chuyển sang Đã giao hàng' },
    { key: 'delivered', label: 'Đã giao hàng', nextLabel: 'Chuyển sang Hoàn trả' },
    { key: 'cancelled', label: 'Đã huỷ', nextLabel: null },
    { key: 'returned', label: 'Hoàn trả', nextLabel: null }
];

// Mapping từ trạng thái cũ sang trạng thái mới
const STATUS_MAPPING = {
    'pending': 'pending',
    'confirmed': 'confirmed',
    'processing': 'processing',
    'shipping': 'shipping',
    'delivered': 'delivered',
    'cancelled': 'cancelled',
    'returned': 'returned'
};

// Định nghĩa các chuyển đổi trạng thái hợp lệ
const STATUS_TRANSITIONS = {
    'pending': ['confirmed', 'cancelled'],
    'confirmed': ['processing', 'cancelled'],
    'processing': ['shipping', 'cancelled'],
    'shipping': ['delivered', 'cancelled'],
    'delivered': ['returned'],
    'cancelled': [],
    'returned': []
};

// Lấy trạng thái có thể chuyển tiếp từ trạng thái hiện tại
function getAvailableNextStatuses(currentStatus) {
    const mappedStatus = STATUS_MAPPING[currentStatus] || currentStatus;
    return STATUS_TRANSITIONS[mappedStatus] || [];
}

// Cập nhật nút "Bước tiếp theo" dựa trên trạng thái hiện tại
function updateNextStepButton(currentStatus) {
    console.log('Updating next step button for status:', currentStatus);
    
    const nextStepBtn = document.getElementById('nextStepBtn');
    const nextStepText = document.getElementById('nextStepText');
    
    if (!nextStepBtn || !nextStepText) {
        console.error('Next step button elements not found');
        console.log('nextStepBtn:', nextStepBtn);
        console.log('nextStepText:', nextStepText);
        return;
    }
    
    const availableNextStatuses = getAvailableNextStatuses(currentStatus);
    console.log('Available next statuses:', availableNextStatuses);
    
    if (availableNextStatuses.length === 0) {
        // Không có trạng thái tiếp theo, ẩn nút
        nextStepBtn.style.display = 'none';
        console.log('No next statuses available, hiding button');
        return;
    }
    
    // Hiển thị nút và cập nhật text
    nextStepBtn.style.display = 'inline-block';
    const nextStatus = availableNextStatuses[0];
    const nextStatusObj = ORDER_STATUSES.find(s => s.key === nextStatus);
    
    if (nextStatusObj) {
        nextStepText.textContent = nextStatusObj.nextLabel || `Chuyển sang ${nextStatusObj.label}`;
        console.log('Updated button text to:', nextStepText.textContent);
    } else {
        nextStepText.textContent = `Chuyển sang ${nextStatus}`;
        console.log('Updated button text to:', nextStepText.textContent);
    }
}

// Biến để tránh multiple clicks
let isUpdatingStatus = false;

// Chuyển sang trạng thái tiếp theo
async function updateOrderStatusNext() {
    // Prevent multiple clicks
    if (isUpdatingStatus) {
        console.log('Update already in progress, ignoring click');
        return;
    }
    
    console.log('updateOrderStatusNext called');
    console.log('Current status:', currentOrderStatus);
    console.log('Order ID:', window.orderId);
    
    if (!window.orderId) {
        showToast('Không tìm thấy ID đơn hàng!', 'error');
        return;
    }
    
    const currentStatus = currentOrderStatus;
    const availableNextStatuses = getAvailableNextStatuses(currentStatus);
    
    console.log('Available next statuses:', availableNextStatuses);
    
    if (availableNextStatuses.length === 0) {
        showToast('Không thể chuyển trạng thái tiếp theo!', 'warning');
        return;
    }
    
    const nextStatus = availableNextStatuses[0];
    const nextStatusObj = ORDER_STATUSES.find(s => s.key === nextStatus);
    
    console.log('Next status:', nextStatus);
    console.log('Next status object:', nextStatusObj);
    
    if (!confirm(`Bạn có chắc muốn chuyển trạng thái sang "${nextStatusObj.label}"?`)) {
        return;
    }
    
    // Set flag to prevent multiple clicks
    isUpdatingStatus = true;
    
    // Disable button
    const nextStepBtn = document.getElementById('nextStepBtn');
    if (nextStepBtn) {
        nextStepBtn.disabled = true;
        nextStepBtn.innerHTML = '<i class="fas fa-spinner fa-spin me-1"></i>Đang cập nhật...';
    }
    
    try {
        const requestBody = {
            status: nextStatus,
            note: `Chuyển từ ${getStatusLabel(currentStatus)} sang ${nextStatusObj.label}`
        };
        
        console.log('Request body:', requestBody);
        
        const response = await fetch(`/api/admin/orders/${window.orderId}/status`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(requestBody)
        });
        
        console.log('Response status:', response.status);
        const result = await response.json();
        console.log('Response result:', result);
        
        if (result.status === 'ok') {
            showToast('Cập nhật trạng thái thành công!', 'success');
            // Cập nhật trạng thái hiện tại
            currentOrderStatus = nextStatus;
            updateNextStepButton(currentOrderStatus);
            // Reload trang để cập nhật thông tin
            setTimeout(() => {
                location.reload();
            }, 1000);
        } else {
            showToast(result.message || 'Cập nhật trạng thái thất bại!', 'error');
            // Re-enable button
            if (nextStepBtn) {
                nextStepBtn.disabled = false;
                nextStepBtn.innerHTML = '<i class="fas fa-arrow-right me-1"></i><span id="nextStepText">Bước tiếp theo</span>';
            }
        }
    } catch (error) {
        console.error('Error updating order status:', error);
        showToast('Lỗi khi cập nhật trạng thái!', 'error');
        // Re-enable button
        if (nextStepBtn) {
            nextStepBtn.disabled = false;
            nextStepBtn.innerHTML = '<i class="fas fa-arrow-right me-1"></i><span id="nextStepText">Bước tiếp theo</span>';
        }
    } finally {
        // Reset flag
        isUpdatingStatus = false;
    }
}

// Quay lại trạng thái trước đó
async function updateOrderStatusBack() {
    // Prevent multiple clicks
    if (isUpdatingStatus) {
        console.log('Update already in progress, ignoring click');
        return;
    }
    
    if (!window.orderId) {
        showToast('Không tìm thấy ID đơn hàng!', 'error');
        return;
    }
    
    try {
        const response = await fetch(`/api/admin/orders/${window.orderId}/status-history`);
        const result = await response.json();
        
        if (result.status === 'ok' && result.data && result.data.length > 1) {
            const previousStatus = result.data[1]; // Lấy trạng thái trước đó
            
            if (confirm(`Bạn có chắc muốn quay lại trạng thái "${getStatusLabel(previousStatus.statusName)}"?`)) {
                // Set flag to prevent multiple clicks
                isUpdatingStatus = true;
                
                // Disable button
                const backStepBtn = document.getElementById('backStepBtn');
                if (backStepBtn) {
                    backStepBtn.disabled = true;
                    backStepBtn.innerHTML = '<i class="fas fa-spinner fa-spin me-1"></i>Đang cập nhật...';
                }
                
                const updateResponse = await fetch(`/api/admin/orders/${window.orderId}/status`, {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        status: previousStatus.statusName,
                        note: `Quay lại trạng thái ${getStatusLabel(previousStatus.statusName)}`
                    })
                });
                
                const updateResult = await updateResponse.json();
                
                if (updateResult.status === 'ok') {
                    showToast('Quay lại trạng thái thành công!', 'success');
                    // Cập nhật trạng thái hiện tại
                    currentOrderStatus = previousStatus.statusName;
                    updateNextStepButton(currentOrderStatus);
                    // Reload trang để cập nhật thông tin
                    setTimeout(() => {
                        location.reload();
                    }, 1000);
                } else {
                    showToast(updateResult.message || 'Quay lại trạng thái thất bại!', 'error');
                    // Re-enable button
                    if (backStepBtn) {
                        backStepBtn.disabled = false;
                        backStepBtn.innerHTML = '<i class="fas fa-arrow-left me-1"></i> Quay lại';
                    }
                }
            }
        } else {
            showToast('Không có trạng thái trước đó để quay lại!', 'warning');
        }
    } catch (error) {
        console.error('Error reverting order status:', error);
        showToast('Lỗi khi quay lại trạng thái!', 'error');
        // Re-enable button
        const backStepBtn = document.getElementById('backStepBtn');
        if (backStepBtn) {
            backStepBtn.disabled = false;
            backStepBtn.innerHTML = '<i class="fas fa-arrow-left me-1"></i> Quay lại';
        }
    } finally {
        // Reset flag
        isUpdatingStatus = false;
    }
}

// Biến để tránh multiple clicks cho ghi chú
let isUpdatingNote = false;

// Cập nhật ghi chú đơn hàng
async function updateOrderNote() {
    // Prevent multiple clicks
    if (isUpdatingNote) {
        console.log('Note update already in progress, ignoring click');
        return;
    }
    
    const noteText = document.getElementById('orderNote').value.trim();
    
    if (!noteText) {
        showToast('Vui lòng nhập ghi chú!', 'warning');
        return;
    }
    
    if (!window.orderId) {
        showToast('Không tìm thấy ID đơn hàng!', 'error');
        return;
    }
    
    // Set flag to prevent multiple clicks
    isUpdatingNote = true;
    
    // Disable save button
    const saveNoteBtn = document.getElementById('saveNoteBtn');
    if (saveNoteBtn) {
        saveNoteBtn.disabled = true;
        saveNoteBtn.innerHTML = '<i class="fas fa-spinner fa-spin me-1"></i>Đang lưu...';
    }
    
    try {
        const response = await fetch(`/api/admin/orders/${window.orderId}/note`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                note: noteText
            })
        });
        
        const result = await response.json();
        
        if (result.status === 'ok') {
            showToast('Cập nhật ghi chú thành công!', 'success');
            // Đóng modal
            const modal = bootstrap.Modal.getInstance(document.getElementById('noteModal'));
            if (modal) {
                modal.hide();
            }
            // Reload trang để cập nhật thông tin
            setTimeout(() => {
                location.reload();
            }, 1000);
        } else {
            showToast(result.message || 'Cập nhật ghi chú thất bại!', 'error');
            // Re-enable button
            if (saveNoteBtn) {
                saveNoteBtn.disabled = false;
                saveNoteBtn.innerHTML = 'Lưu ghi chú';
            }
        }
    } catch (error) {
        console.error('Error updating order note:', error);
        showToast('Lỗi khi cập nhật ghi chú!', 'error');
        // Re-enable button
        if (saveNoteBtn) {
            saveNoteBtn.disabled = false;
            saveNoteBtn.innerHTML = 'Lưu ghi chú';
        }
    } finally {
        // Reset flag
        isUpdatingNote = false;
    }
}

// Lấy label của trạng thái
function getStatusLabel(statusKey) {
    const statusObj = ORDER_STATUSES.find(s => s.key === statusKey);
    return statusObj ? statusObj.label : statusKey;
}

// Hàm mapping trạng thái đơn hàng sang tiếng Việt (tương tự như trong order-management.js)
function getOrderStatusVN(status) {
    const map = {
        'pending': 'Chờ xác nhận',
        'confirmed': 'Đã xác nhận',
        'processing': 'Đang chuẩn bị hàng',
        'shipping': 'Đang giao hàng',
        'delivered': 'Đã giao hàng',
        'cancelled': 'Đã huỷ',
        'returned': 'Hoàn trả'
    };
    return map[status] || status;
}

// Hàm mapping loại đơn hàng sang tiếng Việt
function getOrderTypeVN(type) {
    const map = {
        'online': 'Đặt online',
        'offline': 'Tại quầy'
    };
    return map[type] || type;
}

// Hiển thị toast message
function showToast(message, type = 'info') {
    // Tạo toast element
    const toastContainer = document.getElementById('toastContainer') || createToastContainer();
    
    const toastHtml = `
        <div class="toast align-items-center text-white bg-${type === 'error' ? 'danger' : type === 'success' ? 'success' : type === 'warning' ? 'warning' : 'info'} border-0" role="alert" aria-live="assertive" aria-atomic="true">
            <div class="d-flex">
                <div class="toast-body">
                    ${message}
                </div>
                <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button>
            </div>
        </div>
    `;
    
    toastContainer.insertAdjacentHTML('beforeend', toastHtml);
    
    // Hiển thị toast cuối cùng
    const toasts = toastContainer.querySelectorAll('.toast');
    const lastToast = toasts[toasts.length - 1];
    
    const bsToast = new bootstrap.Toast(lastToast);
    bsToast.show();
    
    // Xóa toast sau khi ẩn
    lastToast.addEventListener('hidden.bs.toast', () => {
        lastToast.remove();
    });
}

// Tạo toast container nếu chưa có
function createToastContainer() {
    const container = document.createElement('div');
    container.id = 'toastContainer';
    container.className = 'toast-container position-fixed top-0 end-0 p-3';
    container.style.zIndex = '9999';
    document.body.appendChild(container);
    return container;
}

// Khởi tạo khi trang load
document.addEventListener('DOMContentLoaded', function() {
    console.log('Order detail page loaded');
    
    // Lấy orderId từ URL hoặc data attribute
    const orderIdElement = document.querySelector('[data-order-id]');
    if (orderIdElement) {
        window.orderId = orderIdElement.dataset.orderId;
        console.log('Order ID found:', window.orderId);
    } else {
        // Fallback: lấy từ URL path
        const pathParts = window.location.pathname.split('/');
        const orderIdFromUrl = pathParts[pathParts.length - 1];
        if (orderIdFromUrl && !isNaN(orderIdFromUrl)) {
            window.orderId = orderIdFromUrl;
            console.log('Order ID from URL:', window.orderId);
        } else {
            console.error('Order ID not found in URL or data attribute');
            return;
        }
    }
    
    // Lấy trạng thái hiện tại từ element
    const statusElement = document.querySelector('[data-current-status]');
    if (statusElement) {
        currentOrderStatus = statusElement.dataset.currentStatus;
        console.log('Current order status:', currentOrderStatus);
        updateNextStepButton(currentOrderStatus);
    } else {
        console.error('Status element not found');
    }
    
    // Khởi tạo các event listeners
    initializeEventListeners();
    
    // Load timeline
    loadOrderTimeline();
});

// Load timeline của đơn hàng
async function loadOrderTimeline() {
    if (!window.orderId) {
        console.error('Order ID not available');
        return;
    }
    
    try {
        const response = await fetch(`/api/admin/orders/${window.orderId}/status-history`);
        const result = await response.json();
        console.log('Timeline response:', result);
        if (result.status === 'ok' && result.data) {
             
            renderOrderTimeline(result.data);
        } else {
            console.error('Failed to load timeline:', result.message);
        }
    } catch (error) {
        console.error('Error loading timeline:', error);
    }
}

// Render timeline
function renderOrderTimeline(statusHistory) {
    const timelineContainer = document.getElementById('orderTimeline');
    if (!timelineContainer) {
        console.error('Timeline container not found');
        return;
    }
    
    if (!statusHistory || statusHistory.length === 0) {
        timelineContainer.innerHTML = '<p class="text-muted">Chưa có lịch sử trạng thái</p>';
        return;
    }
    
    // Sắp xếp theo thời gian mới nhất trước
    const sortedHistory = statusHistory.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    
    let timelineHtml = '<div class="timeline">';
    sortedHistory.forEach((status, index) => {
        const isActive = index === 0; // Trạng thái mới nhất
        const statusLabel = getStatusLabel(status.statusName);
        const date = new Date(status.createdAt).toLocaleDateString('vi-VN');
        
        timelineHtml += `
            <div class="timeline-item ${isActive ? 'active' : 'completed'}">
                <div class="timeline-dot">
                    <i class="fas fa-check"></i>
                </div>
                <div class="timeline-label">${statusLabel}</div>
                <div class="timeline-date">${date}</div>
            </div>
        `;
    });
    timelineHtml += '</div>';
    
    timelineContainer.innerHTML = timelineHtml;
}

// Khởi tạo các event listeners
function initializeEventListeners() {
    // Event listener cho nút "Bước tiếp theo"
    const nextStepBtn = document.getElementById('nextStepBtn');
    if (nextStepBtn) {
        // Remove existing listeners to avoid duplicates
        nextStepBtn.removeEventListener('click', updateOrderStatusNext);
        nextStepBtn.addEventListener('click', updateOrderStatusNext);
    }
    
    // Event listener cho nút "Quay lại"
    const backStepBtn = document.getElementById('backStepBtn');
    if (backStepBtn) {
        // Remove existing listeners to avoid duplicates
        backStepBtn.removeEventListener('click', updateOrderStatusBack);
        backStepBtn.addEventListener('click', updateOrderStatusBack);
    }
    
    // Event listener cho nút "Lưu ghi chú"
    const saveNoteBtn = document.getElementById('saveNoteBtn');
    if (saveNoteBtn) {
        // Remove existing listeners to avoid duplicates
        saveNoteBtn.removeEventListener('click', updateOrderNote);
        saveNoteBtn.addEventListener('click', updateOrderNote);
    }
}
