// Biến global để lưu trạng thái hiện tại
let currentOrderStatus = null;

// Định nghĩa các trạng thái đơn hàng theo database schema mới
const ORDER_STATUSES = [
    { key: 'pending', label: 'Chờ xác nhận', nextLabel: 'Chuyển sang Chờ xác nhận' },
    { key: 'confirmed', label: 'Đã xác nhận', nextLabel: 'Chuyển sang Đã xác nhận' },
    { key: 'processing', label: 'Đang chuẩn bị hàng', nextLabel: 'Chuyển sang đang chuẩn bị hàng' },
    { key: 'shipping', label: 'Đang giao hàng', nextLabel: 'Chuyển sang Đang giao hàng' },
    { key: 'delivered', label: 'Đã giao hàng', nextLabel: 'Chuyển sang Đã giao hàng' },
    { key: 'cancelled', label: 'Đã huỷ', nextLabel: null },
    { key: 'returned', label: 'Trả hàng', nextLabel: null }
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
    'confirmed': ['processing'],
    'processing': ['shipping'],
    'shipping': ['delivered'],
    'delivered': [], // Admin không có bước tiếp theo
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
        console.log('Setting button for normal status update');
        // Sử dụng onclick cho trạng thái thường
        nextStepBtn.onclick = function() {
            console.log('Button clicked - updating order status');
            updateOrderStatusNext();
        };
        console.log('Button onclick set for normal status update');
        console.log('Updated button text to:', nextStepText.textContent);
    } else {
        nextStepText.textContent = `Chuyển sang ${nextStatus}`;
        console.log('Updated button text to:', nextStepText.textContent);
    }

    // Cập nhật hiển thị nút hủy đơn hàng
    const cancelOrderBtn = document.getElementById('cancelOrderBtn');
    console.log('Looking for cancel button:', cancelOrderBtn);
    if (cancelOrderBtn) {
        
        const canCancelStatuses = ['pending', 'pending_payment'];
        console.log('Current status:', currentStatus);
        console.log('Can cancel statuses:', canCancelStatuses);
        console.log('Can cancel?', canCancelStatuses.includes(currentStatus));

        if (canCancelStatuses.includes(currentStatus)) {
            cancelOrderBtn.style.display = 'inline-block';
            console.log('Order can be cancelled, showing cancel button');
        } else {
            cancelOrderBtn.style.display = 'none';
            console.log('Order cannot be cancelled, hiding cancel button');
        }
    } else {
        console.error('Cancel button not found in DOM');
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

    // Nếu trạng thái tiếp theo là "returned", không xử lý ở đây
    if (nextStatus === 'returned') {
        console.log('Next status is returned, should not be handled here');
        return;
    }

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
                updateNextStepButton(currentOrderStatus);
            }
        }
    } catch (error) {
        console.error('Error updating order status:', error);
        showToast('Lỗi khi cập nhật trạng thái!', 'error');
        // Re-enable button
        if (nextStepBtn) {
            nextStepBtn.disabled = false;
            updateNextStepButton(currentOrderStatus);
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
        'processing': 'Đang xử lý',
        'shipping': 'Đang giao',
        'delivered': 'Đã giao',
        'cancelled': 'Đã huỷ',
        'returned': 'Trả hàng'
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
document.addEventListener('DOMContentLoaded', function () {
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
    console.log('Status element:', statusElement);
    if (statusElement) {
        currentOrderStatus = statusElement.dataset.currentStatus;
        console.log('Current order status:', currentOrderStatus);
        console.log('Status element dataset:', statusElement.dataset);
        updateNextStepButton(currentOrderStatus);
    } else {
        console.error('Status element not found');
        // Fallback: lấy từ URL hoặc set default
        currentOrderStatus = 'delivered'; // Giả sử đây là trạng thái mặc định
        console.log('Using fallback status:', currentOrderStatus);
        updateNextStepButton(currentOrderStatus);
        
        // Lấy trạng thái thực tế từ API
        getOrderStatusFromAPI();
    }

    // Khởi tạo các event listeners
    initializeEventListeners();

    // Load timeline
    loadOrderTimeline();
});

// Lấy trạng thái order từ API
async function getOrderStatusFromAPI() {
    if (!window.orderId) return;
    
    try {
        const response = await fetch(`/api/admin/orders/${window.orderId}`);
        const result = await response.json();
        if (result.status === 'ok' && result.data) {
            const actualStatus = result.data.status;
            console.log('Actual order status from API:', actualStatus);
            console.log('Current fallback status:', currentOrderStatus);
            
            if (actualStatus !== currentOrderStatus) {
                console.log('Status mismatch! Updating...');
                currentOrderStatus = actualStatus;
                updateNextStepButton(currentOrderStatus);
            }
        } else {
            console.error('Failed to get order status from API');
        }
    } catch (error) {
        console.error('Error getting order status:', error);
    }
}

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

    // Sắp xếp theo thời gian cũ nhất trước (để hiển thị timeline đúng thứ tự)
    const sortedHistory = statusHistory.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));

    let timelineHtml = '<div class="timeline">';
    sortedHistory.forEach((status, index) => {
        const isActive = index === sortedHistory.length - 1; // Trạng thái mới nhất (cuối cùng)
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
    // Event listener cho nút "Bước tiếp theo" - sẽ được xử lý động trong updateNextStepButton
    const nextStepBtn = document.getElementById('nextStepBtn');
    if (nextStepBtn) {
        // Remove existing listeners to avoid duplicates
        nextStepBtn.removeEventListener('click', updateOrderStatusNext);
        // Không add event listener ở đây, sẽ được xử lý trong updateNextStepButton
    }


    // Event listener cho nút "Lưu ghi chú"
    const saveNoteBtn = document.getElementById('saveNoteBtn');
    if (saveNoteBtn) {
        // Remove existing listeners to avoid duplicates
        saveNoteBtn.removeEventListener('click', updateOrderNote);
        saveNoteBtn.addEventListener('click', updateOrderNote);
    }

    // Event listener cho nút "Xác nhận hủy đơn hàng"
    const confirmCancelBtn = document.getElementById('confirmCancelBtn');
    if (confirmCancelBtn) {
        // Remove existing listeners to avoid duplicates
        confirmCancelBtn.removeEventListener('click', confirmCancelOrder);
        confirmCancelBtn.addEventListener('click', confirmCancelOrder);
    }
    const noteModal = document.getElementById('noteModal');
    if (noteModal) {
        noteModal.addEventListener('show.bs.modal', loadOrderDetail);
    }
}

// Biến để tránh multiple clicks cho hủy đơn hàng
let isCancellingOrder = false;



// Mở modal xác nhận hủy đơn hàng
function openCancelOrderModal() {
    if (!window.orderId) {
        showToast('Không tìm thấy ID đơn hàng!', 'error');
        return;
    }

    // Kiểm tra xem đơn hàng có thể hủy không
    // Chỉ cho phép hủy đơn hàng ở trạng thái pending (chờ xác nhận)
    const canCancelStatuses = ['pending', 'pending_payment'];
    if (!canCancelStatuses.includes(currentOrderStatus)) {
        showToast('Không thể hủy đơn hàng ở trạng thái hiện tại!', 'warning');
        return;
    }

    // Reset textarea
    const cancelReasonTextarea = document.getElementById('cancelReason');
    if (cancelReasonTextarea) {
        cancelReasonTextarea.value = '';
    }

    // Hiển thị modal
    const modal = new bootstrap.Modal(document.getElementById('cancelOrderModal'));
    modal.show();
}

// Xác nhận hủy đơn hàng
async function confirmCancelOrder() {
    // Prevent multiple clicks
    if (isCancellingOrder) {
        console.log('Cancel order already in progress, ignoring click');
        return;
    }

    if (!window.orderId) {
        showToast('Không tìm thấy ID đơn hàng!', 'error');
        return;
    }

    // Kiểm tra lý do hủy
    const cancelReason = document.getElementById('cancelReason').value.trim();
    if (!cancelReason) {
        showToast('Vui lòng nhập lý do hủy đơn hàng!', 'warning');
        return;
    }

    // Set flag to prevent multiple clicks
    isCancellingOrder = true;

    // Disable confirm button
    const confirmCancelBtn = document.getElementById('confirmCancelBtn');
    if (confirmCancelBtn) {
        confirmCancelBtn.disabled = true;
        confirmCancelBtn.innerHTML = '<i class="fas fa-spinner fa-spin me-1"></i>Đang hủy...';
    }

    try {
        // Gọi API huỷ đơn hàng riêng cho admin với lý do
        const response = await fetch(`/api/admin/orders/${window.orderId}/cancel`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                reason: cancelReason
            })
        });

        const result = await response.json();

        if (result.status === 'ok') {
            showToast('Hủy đơn hàng thành công!', 'success');
            // Đóng modal
            const modal = bootstrap.Modal.getInstance(document.getElementById('cancelOrderModal'));
            if (modal) {
                modal.hide();
            }
            // Cập nhật trạng thái hiện tại
            currentOrderStatus = 'cancelled';
            updateNextStepButton(currentOrderStatus);
            // Reload trang để cập nhật thông tin
            setTimeout(() => {
                location.reload();
            }, 1000);
        } else {
            showToast(result.message || 'Hủy đơn hàng thất bại!', 'error');
            // Re-enable button
            if (confirmCancelBtn) {
                confirmCancelBtn.disabled = false;
                confirmCancelBtn.innerHTML = '<i class="fas fa-times me-1"></i> Xác nhận hủy';
            }
        }
    } catch (error) {
        console.error('Error cancelling order:', error);
        showToast('Lỗi khi hủy đơn hàng!', 'error');
        // Re-enable button
        if (confirmCancelBtn) {
            confirmCancelBtn.disabled = false;
            confirmCancelBtn.innerHTML = '<i class="fas fa-times me-1"></i> Xác nhận hủy';
        }
    } finally {
        // Reset flag
        isCancellingOrder = false;
    }
}

async function loadOrderDetail() {
    try {
        const response = await fetch(`/api/admin/orders/${window.orderId}`);
        const result = await response.json();
        if (result.status === "ok" && result.data && result.data.note){
            document.getElementById('orderNote').value = result.data.note;
        } else {
            document.getElementById('orderNote').value = '';
        }
    } catch (error) {
        console.log('Error loading order detail:', error);
        document.getElementById('orderNote').value = '';
    }
}
