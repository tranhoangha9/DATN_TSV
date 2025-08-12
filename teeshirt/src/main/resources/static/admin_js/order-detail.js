// Biến global để lưu trạng thái hiện tại
let currentOrderStatus = null;

// Định nghĩa các trạng thái đơn hàng theo workflow mới
const ORDER_STATUSES = [
    { key: 'pending', label: 'Chờ xác nhận', nextLabel: 'Xác nhận đơn hàng' },
    { key: 'confirmed', label: 'Đã xác nhận', nextLabel: 'Chuyển sang đang chuẩn bị hàng' },
    { key: 'preparing', label: 'Đang chuẩn bị hàng', nextLabel: 'Chuyển sang đang giao hàng' },
    { key: 'shipping', label: 'Đang giao hàng', nextLabel: 'Chuyển sang đã giao hàng' },
    { key: 'delivered', label: 'Đã giao hàng', nextLabel: null },
    { key: 'delivery_failed', label: 'Giao hàng thất bại', nextLabel: null },
    { key: 'return_requested', label: 'Yêu cầu hoàn trả', nextLabel: 'Xác nhận hoàn trả' },
    { key: 'returned', label: 'Đã hoàn trả', nextLabel: null }
];

// Mapping từ trạng thái cũ sang trạng thái mới
const STATUS_MAPPING = {
    'pending': 'pending',
    'confirmed': 'confirmed',
    'preparing': 'preparing',
    'shipping': 'shipping',
    'delivered': 'delivered',
    'delivery_failed': 'delivery_failed',
    'return_requested': 'return_requested',
    'returned': 'returned',
    'cancelled': 'cancelled',
    // Thêm mapping cho các trạng thái có thể có từ backend
    'cho-xac-nhan': 'pending',
    'da-xac-nhan': 'confirmed',
    'dang-chuan-bi-hang': 'preparing',
    'dang-giao-hang': 'shipping',
    'da-giao-hang': 'delivered',
    'giao-hang-that-bai': 'delivery_failed',
    'da-huy': 'cancelled',
    'hoan-tra': 'returned'
};

// Định nghĩa các chuyển đổi trạng thái hợp lệ theo workflow mới
const STATUS_TRANSITIONS = {
    'pending': ['confirmed', 'cancelled'],
    'confirmed': ['preparing', 'cancelled'],
    'preparing': ['shipping', 'cancelled'],
    'shipping': ['delivered', 'delivery_failed', 'cancelled'],
    'delivered': [], // Không thể chuyển tiếp từ đã giao hàng
    'delivery_failed': ['shipping', 'return_requested'], // Có thể thử giao lại hoặc yêu cầu hoàn trả
    'return_requested': ['returned'],
    'returned': [], // Không thể chuyển tiếp từ đã hoàn trả
    'cancelled': [] // Không thể chuyển tiếp từ đã hủy
};

// Lấy trạng thái có thể chuyển tiếp từ trạng thái hiện tại
function getAvailableNextStatuses(currentStatus) {
    console.log('getAvailableNextStatuses called with:', currentStatus);
    const mappedStatus = STATUS_MAPPING[currentStatus] || currentStatus;
    console.log('Mapped status:', mappedStatus);
    const availableStatuses = STATUS_TRANSITIONS[mappedStatus] || [];
    console.log('Available statuses from transitions:', availableStatuses);
    return availableStatuses;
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

    // Xử lý đặc biệt cho trạng thái shipping
    if (currentStatus === 'shipping') {
        // Hiển thị cả nút "giao hàng thành công" và "giao hàng thất bại"
        nextStepBtn.style.display = 'inline-block';
        nextStepText.textContent = 'Giao hàng thành công';
        
        // Tạo nút "giao hàng thất bại" nếu chưa có
        let deliveryFailedBtn = document.getElementById('deliveryFailedBtn');
        if (!deliveryFailedBtn) {
            deliveryFailedBtn = document.createElement('button');
            deliveryFailedBtn.id = 'deliveryFailedBtn';
            deliveryFailedBtn.className = 'btn btn-danger ms-2';
            deliveryFailedBtn.innerHTML = '<i class="fas fa-times me-1"></i>Giao hàng thất bại';
            deliveryFailedBtn.onclick = function() {
                openDeliveryFailedModal();
            };
            nextStepBtn.parentNode.appendChild(deliveryFailedBtn);
        }
        deliveryFailedBtn.style.display = 'inline-block';
        
        // Sử dụng onclick cho giao hàng thành công
        nextStepBtn.onclick = function() {
            console.log('Button clicked - delivery successful');
            updateOrderStatusTo('delivered');
        };
    } else if (currentStatus === 'delivery_failed') {
        // Xử lý đặc biệt cho trạng thái delivery_failed
        nextStepBtn.style.display = 'inline-block';
        nextStepText.textContent = 'Thử giao lại';
        
        // Tạo nút "yêu cầu hoàn trả" nếu chưa có
        let returnRequestBtn = document.getElementById('returnRequestBtn');
        if (!returnRequestBtn) {
            returnRequestBtn = document.createElement('button');
            returnRequestBtn.id = 'returnRequestBtn';
            returnRequestBtn.className = 'btn btn-warning ms-2';
            returnRequestBtn.innerHTML = '<i class="fas fa-undo me-1"></i>Yêu cầu hoàn trả';
            returnRequestBtn.onclick = function() {
                openReturnRequestModal();
            };
            nextStepBtn.parentNode.appendChild(returnRequestBtn);
        }
        returnRequestBtn.style.display = 'inline-block';
        
        // Sử dụng onclick cho thử giao lại
        nextStepBtn.onclick = function() {
            console.log('Button clicked - retry delivery');
            if (confirm('Bạn có chắc muốn thử giao hàng lại?')) {
                retryDelivery();
            }
        };
        
        // Ẩn nút "giao hàng thất bại" nếu có
        let deliveryFailedBtnToHide = document.getElementById('deliveryFailedBtn');
        if (deliveryFailedBtnToHide) {
            deliveryFailedBtnToHide.style.display = 'none';
        }
        
        // Ẩn nút "yêu cầu hoàn trả" nếu có
        let returnRequestBtnToHide2 = document.getElementById('returnRequestBtn');
        if (returnRequestBtnToHide2) {
            returnRequestBtnToHide2.style.display = 'none';
        }
    } else {
        // Hiển thị nút và cập nhật text cho các trạng thái khác
        nextStepBtn.style.display = 'inline-block';
        const nextStatus = availableNextStatuses[0];
        const nextStatusObj = ORDER_STATUSES.find(s => s.key === nextStatus);

        console.log('Current status:', currentStatus);
        console.log('Available next statuses:', availableNextStatuses);
        console.log('Next status:', nextStatus);
        console.log('Next status object:', nextStatusObj);

        if (nextStatusObj) {
            // Sử dụng nextLabel từ trạng thái hiện tại, không phải trạng thái tiếp theo
            const currentStatusObj = ORDER_STATUSES.find(s => s.key === currentStatus);
            if (currentStatusObj && currentStatusObj.nextLabel) {
                nextStepText.textContent = currentStatusObj.nextLabel;
            } else {
                nextStepText.textContent = `Chuyển sang ${nextStatusObj.label}`;
            }
            console.log('Setting button for normal status update');
            console.log('Button text set to:', nextStepText.textContent);
            // Sử dụng onclick cho trạng thái thường
            nextStepBtn.onclick = function() {
                console.log('Button clicked - updating order status');
                console.log('Will update to status:', nextStatus);
                // Hiển thị confirm dialog với text chính xác
                if (confirm(`Bạn có chắc muốn ${nextStepText.textContent.toLowerCase()}?`)) {
                    updateOrderStatusTo(nextStatus);
                }
            };
            console.log('Button onclick set for normal status update');
            console.log('Updated button text to:', nextStepText.textContent);
        } else {
            nextStepText.textContent = `Chuyển sang ${nextStatus}`;
            console.log('Updated button text to:', nextStepText.textContent);
            // Sử dụng onclick cho trạng thái thường
            nextStepBtn.onclick = function() {
                console.log('Button clicked - updating order status');
                if (confirm(`Bạn có chắc muốn chuyển trạng thái sang "${nextStatus}"?`)) {
                    updateOrderStatusTo(nextStatus);
                }
            };
        }
        
        // Ẩn nút "giao hàng thất bại" nếu có
        let deliveryFailedBtnToHide2 = document.getElementById('deliveryFailedBtn');
        if (deliveryFailedBtnToHide2) {
            deliveryFailedBtnToHide2.style.display = 'none';
        }
        
        // Ẩn nút "yêu cầu hoàn trả" nếu có
        let returnRequestBtnToHide3 = document.getElementById('returnRequestBtn');
        if (returnRequestBtnToHide3) {
            returnRequestBtnToHide3.style.display = 'none';
        }
    }

    // Cập nhật hiển thị nút hủy đơn hàng
    const cancelOrderBtn = document.getElementById('cancelOrderBtn');
    console.log('Looking for cancel button:', cancelOrderBtn);
    if (cancelOrderBtn) {
        
        // Chỉ hiển thị nút hủy ở các trạng thái được phép
        const canCancelStatuses = ['pending', 'confirmed', 'preparing'];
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

// Sử dụng functions từ order-utils.js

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

    let timelineHtml = '<div class="timeline';
    
    // Thêm class để CSS biết khi nào cần center và khi nào cần scroll
    if (sortedHistory.length > 3) {
        timelineHtml += ' has-many-items';
    }
    
    timelineHtml += '">';
    
    sortedHistory.forEach((status, index) => {
        const isActive = index === sortedHistory.length - 1; // Trạng thái mới nhất (cuối cùng)
        const statusLabel = getStatusLabel(status.statusName);
        const date = new Date(status.createdAt).toLocaleDateString('vi-VN');
        
        // Chọn icon phù hợp với trạng thái
        const statusIcon = getStatusIcon(status.statusName);

        timelineHtml += `
            <div class="timeline-item ${isActive ? 'active' : 'completed'}">
                <div class="timeline-dot">
                    <i class="${statusIcon}"></i>
                </div>
                <div class="timeline-label">${statusLabel}</div>
                <div class="timeline-date">${date}</div>
            </div>
        `;
    });
    timelineHtml += '</div>';

    timelineContainer.innerHTML = timelineHtml;
}

// Hàm trả về icon phù hợp với trạng thái
function getStatusIcon(statusName) {
    const statusIconMap = {
        'pending': 'fas fa-clock',
        'confirmed': 'fas fa-check-circle',
        'preparing': 'fas fa-box',
        'shipping': 'fas fa-truck',
        'delivered': 'fas fa-home',
        'delivery_failed': 'fas fa-exclamation-triangle',
        'return_requested': 'fas fa-undo',
        'returned': 'fas fa-undo-alt',
        'cancelled': 'fas fa-times-circle',
        // Mapping cho các trạng thái tiếng Việt
        'cho-xac-nhan': 'fas fa-clock',
        'da-xac-nhan': 'fas fa-check-circle',
        'dang-chuan-bi-hang': 'fas fa-box',
        'dang-giao-hang': 'fas fa-truck',
        'da-giao-hang': 'fas fa-home',
        'giao-hang-that-bai': 'fas fa-exclamation-triangle',
        'yeu-cau-hoan-tra': 'fas fa-undo',
        'da-hoan-tra': 'fas fa-undo-alt',
        'da-huy': 'fas fa-times-circle'
    };
    
    return statusIconMap[statusName] || 'fas fa-circle';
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

// Hàm mở modal giao hàng thất bại
function openDeliveryFailedModal() {
    // Tạo modal nếu chưa có
    let modal = document.getElementById('deliveryFailedModal');
    if (!modal) {
        modal = document.createElement('div');
        modal.className = 'modal fade';
        modal.id = 'deliveryFailedModal';
        modal.innerHTML = `
            <div class="modal-dialog modal-lg">
                <div class="modal-content">
                    <div class="modal-header bg-danger text-white">
                        <h5 class="modal-title">
                            <i class="fas fa-exclamation-triangle me-2"></i>
                            Giao hàng thất bại
                        </h5>
                        <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
                    </div>
                    <div class="modal-body">
                        <div class="alert alert-info">
                            <i class="fas fa-info-circle me-2"></i>
                            <strong>Lưu ý:</strong> Khi xác nhận giao hàng thất bại, hệ thống sẽ tự động:
                            <ul class="mb-0 mt-2">
                                <li>Log chi tiết sự kiện với thời gian và người xác nhận</li>
                                <li><span class="text-muted">Xử lý hoàn tiền (tạm thời chưa tự động - cần xử lý thủ công)</span></li>
                                <li>Gửi thông báo cho khách hàng qua email/SMS</li>
                            </ul>
                        </div>
                        
                        <div class="mb-4">
                            <label class="form-label fw-bold">
                                <i class="fas fa-list me-2"></i>
                                Chọn lý do giao hàng thất bại:
                            </label>
                            <div class="delivery-failed-reasons">
                                <div class="form-check mb-2">
                                    <input class="form-check-input" type="radio" name="deliveryFailedReason" id="reason1" value="lost_package">
                                    <label class="form-check-label" for="reason1">
                                        <i class="fas fa-box-open me-2 text-warning"></i>
                                        <strong>Mất hàng</strong>
                                        <small class="text-muted d-block">Hàng bị mất trong quá trình vận chuyển → Tự động hoàn tiền + bồi thường</small>
                                    </label>
                                </div>
                                
                                <div class="form-check mb-2">
                                    <input class="form-check-input" type="radio" name="deliveryFailedReason" id="reason2" value="customer_rejected">
                                    <label class="form-check-label" for="reason2">
                                        <i class="fas fa-user-times me-2 text-danger"></i>
                                        <strong>Khách từ chối nhận</strong>
                                        <small class="text-muted d-block">Khách hàng không nhận hàng → Xử lý theo chính sách</small>
                                    </label>
                                </div>
                                
                                <div class="form-check mb-2">
                                    <input class="form-check-input" type="radio" name="deliveryFailedReason" id="reason3" value="other">
                                    <label class="form-check-label" for="reason3">
                                        <i class="fas fa-ellipsis-h me-2 text-secondary"></i>
                                        <strong>Lý do khác</strong>
                                        <small class="text-muted d-block">Các lý do khác không thuộc nhóm trên</small>
                                    </label>
                                </div>
                            </div>
                        </div>
                        
                        <div class="mb-3" id="otherReasonDiv" style="display: none;">
                            <label for="otherReasonInput" class="form-label fw-bold">
                                <i class="fas fa-edit me-2"></i>
                                Mô tả chi tiết:
                            </label>
                            <textarea 
                                class="form-control" 
                                id="otherReasonInput" 
                                rows="3" 
                                placeholder="Nhập mô tả chi tiết lý do giao hàng thất bại..."
                                maxlength="500"
                            ></textarea>
                            <div class="form-text">
                                <span id="charCount">0</span>/500 ký tự
                            </div>
                        </div>
                        
                        <div class="mb-3" id="nextActionDiv" style="display: none;">
                            <label class="form-label fw-bold">
                                <i class="fas fa-arrow-right me-2"></i>
                                Hành động tiếp theo:
                            </label>
                            <div class="form-check" id="retryDeliveryOption">
                                <input class="form-check-input" type="radio" name="nextAction" id="action1" value="retry_delivery" checked>
                                <label class="form-check-label" for="action1">
                                    <i class="fas fa-redo me-2 text-primary"></i>
                                    <strong>Giao lại</strong>
                                    <small class="text-muted d-block">Thử giao hàng lại cho khách</small>
                                </label>
                            </div>
                            <div class="form-check" id="returnToWarehouseOption">
                                <input class="form-check-input" type="radio" name="nextAction" id="action2" value="return_to_warehouse">
                                <label class="form-check-label" for="action2">
                                    <i class="fas fa-warehouse me-2 text-warning"></i>
                                    <strong>Trả về kho</strong>
                                    <small class="text-muted d-block">Đưa hàng về kho để xử lý</small>
                                </label>
                            </div>
                        </div>
                        
                        <div class="alert alert-warning">
                            <i class="fas fa-exclamation-triangle me-2"></i>
                            <strong>Quy trình xử lý tự động:</strong>
                            <div class="mt-2">
                                <div class="row">
                                    <div class="col-md-6">
                                        <small><strong>Online Payment:</strong></small>
                                        <ul class="mb-0 mt-1">
                                            <li><span class="text-muted">Hoàn tiền 100% về tài khoản (cần xử lý thủ công)</span></li>
                                            <li>Bồi thường 10% giá trị đơn hàng</li>
                                            <li>Gửi lại sản phẩm mới (nếu khách yêu cầu)</li>
                                        </ul>
                                    </div>
                                    <div class="col-md-6">
                                        <small><strong>COD:</strong></small>
                                        <ul class="mb-0 mt-1">
                                            <li>Không thu tiền</li>
                                            <li>Gửi lại sản phẩm mới</li>
                                            <li>Bồi thường 10% giá trị đơn hàng</li>
                                        </ul>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">
                            <i class="fas fa-times me-1"></i>
                            Hủy
                        </button>
                        <button type="button" class="btn btn-danger" id="confirmDeliveryFailedBtn" onclick="confirmDeliveryFailed()">
                            <i class="fas fa-check me-1"></i>
                            Xác nhận & Xử lý
                        </button>
                    </div>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
        
        // Thêm event listeners
        setupDeliveryFailedModalEvents();
    }
    
    // Hiển thị modal
    const bootstrapModal = new bootstrap.Modal(modal);
    bootstrapModal.show();
}

// Thiết lập các event listeners cho modal
function setupDeliveryFailedModalEvents() {
    const modal = document.getElementById('deliveryFailedModal');
    
    // Xử lý khi chọn radio button
    const reasonRadios = modal.querySelectorAll('input[name="deliveryFailedReason"]');
    reasonRadios.forEach(radio => {
        radio.addEventListener('change', function() {
            const otherReasonDiv = document.getElementById('otherReasonDiv');
            const nextActionDiv = document.getElementById('nextActionDiv');
            const retryDeliveryOption = document.getElementById('retryDeliveryOption');
            const returnToWarehouseOption = document.getElementById('returnToWarehouseOption');
            
            if (this.value === 'other') {
                otherReasonDiv.style.display = 'block';
                nextActionDiv.style.display = 'block';
                
                // Kiểm tra số lần giao thất bại để quyết định hiển thị nút giao lại
                checkAndUpdateRetryOption(retryDeliveryOption);
                
            } else if (this.value === 'lost_package') {
                otherReasonDiv.style.display = 'none';
                nextActionDiv.style.display = 'block';
                
                // Mất hàng → Ẩn nút "Trả về kho"
                if (returnToWarehouseOption) {
                    returnToWarehouseOption.style.display = 'none';
                }
                
                // Kiểm tra số lần giao thất bại để quyết định hiển thị nút giao lại
                checkAndUpdateRetryOption(retryDeliveryOption);
                
            } else {
                otherReasonDiv.style.display = 'none';
                nextActionDiv.style.display = 'block';
                
                // Hiển thị lại nút "Trả về kho" cho các lý do khác
                if (returnToWarehouseOption) {
                    returnToWarehouseOption.style.display = 'block';
                }
                
                // Kiểm tra số lần giao thất bại để quyết định hiển thị nút giao lại
                checkAndUpdateRetryOption(retryDeliveryOption);
            }
        });
    });
    
    // Xử lý đếm ký tự cho textarea
    const otherReasonInput = document.getElementById('otherReasonInput');
    const charCount = document.getElementById('charCount');
    
    if (otherReasonInput && charCount) {
        otherReasonInput.addEventListener('input', function() {
            charCount.textContent = this.value.length;
        });
    }
}

// Hàm kiểm tra và cập nhật tùy chọn giao lại dựa trên số lần giao thất bại
async function checkAndUpdateRetryOption(retryDeliveryOption) {
    try {
        // Lấy thông tin đơn hàng để kiểm tra số lần giao thất bại
        const orderInfo = await getOrderInfo();
        if (!orderInfo) {
            console.warn('Không thể lấy thông tin đơn hàng để kiểm tra số lần giao thất bại');
            return;
        }
        
        // Đếm số lần giao thất bại từ lịch sử trạng thái
        const deliveryFailedCount = await countDeliveryFailedAttempts(orderInfo.orderId);
        
        if (deliveryFailedCount >= 2) {
            // Giao thất bại quá 2 lần → Ẩn nút "Thử giao lại"
            if (retryDeliveryOption) {
                retryDeliveryOption.style.display = 'none';
                
                // Tự động chọn "Trả về kho" nếu còn hiển thị
                const returnToWarehouseRadio = document.querySelector('input[name="nextAction"][value="return_to_warehouse"]');
                if (returnToWarehouseRadio && returnToWarehouseRadio.closest('.form-check').style.display !== 'none') {
                    returnToWarehouseRadio.checked = true;
                }
            }
            
            // Hiển thị cảnh báo
            showDeliveryFailedWarning();
            
        } else {
            // Còn có thể giao lại → Hiển thị nút "Thử giao lại"
            if (retryDeliveryOption) {
                retryDeliveryOption.style.display = 'block';
            }
        }
        
    } catch (error) {
        console.error('Error checking delivery failed attempts:', error);
        // Nếu có lỗi, vẫn hiển thị nút giao lại để đảm bảo UX
        if (retryDeliveryOption) {
            retryDeliveryOption.style.display = 'block';
        }
    }
}

// Hàm đếm số lần giao thất bại
async function countDeliveryFailedAttempts(orderId) {
    try {
        const response = await fetch(`/api/admin/orders/${orderId}/delivery-failed-count`);
        if (response.ok) {
            const result = await response.json();
            return result.count || 0;
        }
        return 0;
    } catch (error) {
        console.error('Error counting delivery failed attempts:', error);
        return 0;
    }
}

// Hàm hiển thị cảnh báo khi giao thất bại quá 2 lần
function showDeliveryFailedWarning() {
    // Tạo cảnh báo nếu chưa có
    let warningDiv = document.getElementById('deliveryFailedWarning');
    if (!warningDiv) {
        warningDiv = document.createElement('div');
        warningDiv.id = 'deliveryFailedWarning';
        warningDiv.className = 'alert alert-danger mt-3';
        warningDiv.innerHTML = `
            <i class="fas fa-exclamation-triangle me-2"></i>
            <strong>Cảnh báo:</strong> Đơn hàng đã giao thất bại quá 2 lần. 
            Không thể thử giao lại nữa. Vui lòng xử lý theo chính sách hoàn trả.
        `;
        
        // Thêm vào modal
        const modalBody = document.querySelector('#deliveryFailedModal .modal-body');
        if (modalBody) {
            modalBody.appendChild(warningDiv);
        }
    }
    
    warningDiv.style.display = 'block';
}

// Hàm xác nhận giao hàng thất bại
async function confirmDeliveryFailed() {
    const selectedReason = document.querySelector('input[name="deliveryFailedReason"]:checked');
    
    if (!selectedReason) {
        showToast('Vui lòng chọn lý do giao hàng thất bại!', 'warning');
        return;
    }
    
    let reason = selectedReason.value;
    let reasonText = '';
    let nextAction = '';
    
    // Xác định text lý do
    switch (reason) {
        case 'lost_package':
            reasonText = 'Mất hàng';
            break;
        case 'customer_rejected':
            reasonText = 'Khách từ chối nhận';
            break;
        case 'other':
            const otherInput = document.getElementById('otherReasonInput');
            if (!otherInput.value.trim()) {
                showToast('Vui lòng nhập mô tả chi tiết lý do!', 'warning');
                return;
            }
            reasonText = `Lý do khác: ${otherInput.value.trim()}`;
            break;
    }
    
    // Lấy hành động tiếp theo
    const selectedAction = document.querySelector('input[name="nextAction"]:checked');
    if (selectedAction) {
        nextAction = selectedAction.value;
    }
    
    // Kiểm tra xem có thể giao lại không
    const canRetry = await checkCanRetryDelivery();
    
    try {
        // Disable button để tránh double click
        const confirmBtn = document.getElementById('confirmDeliveryFailedBtn');
        if (confirmBtn) {
            confirmBtn.disabled = true;
            confirmBtn.innerHTML = '<i class="fas fa-spinner fa-spin me-1"></i>Đang xử lý...';
        }
        
        // Tạo log chi tiết với thông tin đầy đủ
        const currentTime = new Date().toLocaleString('vi-VN');
        const adminUser = getCurrentAdminUser(); // Lấy thông tin admin hiện tại
        const evidence = `Xác nhận bởi: ${adminUser.name} (${adminUser.email}) lúc ${currentTime}`;
        
        // Thêm thông tin về khả năng giao lại
        const retryInfo = canRetry ? '' : ' - KHÔNG THỂ GIAO LẠI (đã thất bại quá 2 lần)';
        const manualRefundNote = ' - HOÀN TIỀN CẦN XỬ LÝ THỦ CÔNG (chưa implement API tự động)';
        const detailedNote = `GIAO HÀNG THẤT BẠI - Lý do: ${reasonText} - Hành động: ${getNextActionText(nextAction)}${retryInfo}${manualRefundNote} - ${evidence}`;
        
        // Cập nhật trạng thái
        await updateOrderStatusTo('delivery_failed', detailedNote);
        
        // Xử lý tài chính và thông báo
        await handleDeliveryFailedBusinessLogic(reasonText, reason);
        
        // Đóng modal
        const modal = bootstrap.Modal.getInstance(document.getElementById('deliveryFailedModal'));
        if (modal) {
            modal.hide();
        }
        
        // Hiển thị thông báo thành công
        if (canRetry) {
            showToast('Đã cập nhật trạng thái giao hàng thất bại và xử lý nghiệp vụ!', 'success');
        } else {
            showToast('Đã cập nhật trạng thái giao hàng thất bại. Đơn hàng không thể giao lại nữa!', 'warning');
        }
        
        // Hiển thị tùy chọn tiếp theo nếu cần
        showNextActionOptions(nextAction, reasonText, canRetry);
        
    } catch (error) {
        console.error('Error updating to delivery failed:', error);
        showToast('Lỗi khi cập nhật trạng thái!', 'error');
        
        // Re-enable button
        if (confirmBtn) {
            confirmBtn.disabled = false;
            confirmBtn.innerHTML = '<i class="fas fa-check me-1"></i>Xác nhận';
        }
    }
}

// Hàm kiểm tra xem có thể giao lại không
async function checkCanRetryDelivery() {
    try {
        const orderInfo = await getOrderInfo();
        if (!orderInfo) {
            return true; // Nếu không lấy được thông tin, mặc định cho phép giao lại
        }
        
        const deliveryFailedCount = await countDeliveryFailedAttempts(orderInfo.orderId);
        return deliveryFailedCount < 2;
        
    } catch (error) {
        console.error('Error checking can retry delivery:', error);
        return true; // Nếu có lỗi, mặc định cho phép giao lại
    }
}

// Hàm hiển thị tùy chọn tiếp theo
function showNextActionOptions(nextAction, reasonText, canRetry = true) {
    let message = `Đơn hàng đã được cập nhật thành "Giao hàng thất bại" với lý do: ${reasonText}`;
    
    if (nextAction === 'retry_delivery' && canRetry) {
        message += '\n\nBạn có muốn thử giao hàng lại không?';
        
        if (confirm(message)) {
            // Chuyển về trạng thái shipping để giao lại
            retryDelivery();
        }
    } else if (nextAction === 'retry_delivery' && !canRetry) {
        // Không thể giao lại
        message += '\n\nĐơn hàng đã giao thất bại quá 2 lần, không thể giao lại nữa.';
        message += '\nVui lòng xử lý theo chính sách hoàn trả hoặc liên hệ khách hàng.';
        showToast(message, 'warning');
        
    } else if (nextAction === 'return_to_warehouse') {
        message += '\n\nHàng sẽ được trả về kho để xử lý.';
        showToast(message, 'info');
    }
}

// Hàm xử lý logic nghiệp vụ khi giao hàng thất bại
async function handleDeliveryFailedBusinessLogic(reasonText, reasonCode) {
    try {
        // Lấy thông tin đơn hàng
        const orderInfo = await getOrderInfo();
        if (!orderInfo) {
            throw new Error('Không thể lấy thông tin đơn hàng');
        }
        
        // 1. Log sự kiện giao hàng thất bại
        await logDeliveryFailedEvent(orderInfo, reasonText, reasonCode);
        
        // 2. Xử lý tài chính (TẠM THỜI BỎ QUA - chưa implement API hoàn tiền)
        // await handleFinancialRefund(orderInfo, reasonText);
        console.log('Tạm thời bỏ qua phần tự động hoàn tiền - chưa implement API hoàn tiền');
        
        // 3. Gửi thông báo cho khách hàng
        await sendCustomerNotification(orderInfo, reasonText);
        
        console.log('Đã xử lý xong tất cả nghiệp vụ cho giao hàng thất bại');
        
    } catch (error) {
        console.error('Error handling delivery failed business logic:', error);
        throw error;
    }
}

// Hàm log sự kiện giao hàng thất bại
async function logDeliveryFailedEvent(orderInfo, reasonText, reasonCode) {
    try {
        const logData = {
            orderId: orderInfo.orderId,
            eventType: 'DELIVERY_FAILED',
            reason: reasonText,
            reasonCode: reasonCode,
            timestamp: new Date().toISOString(),
            adminUser: getCurrentAdminUser(),
            orderDetails: {
                customerId: orderInfo.customerId,
                customerName: orderInfo.customerName,
                totalAmount: orderInfo.totalAmount,
                paymentType: orderInfo.paymentType,
                paymentStatus: orderInfo.paymentStatus
            }
        };
        
        // Gọi API để log vào hệ thống
        const response = await fetch('/api/admin/orders/log-event', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(logData)
        });
        
        if (!response.ok) {
            console.warn('Không thể log sự kiện vào hệ thống, nhưng vẫn tiếp tục xử lý');
        }
        
        console.log('Đã log sự kiện giao hàng thất bại:', logData);
        
    } catch (error) {
        console.error('Error logging delivery failed event:', error);
        // Không throw error để không ảnh hưởng đến luồng chính
    }
}

// Hàm xử lý hoàn tiền
async function handleFinancialRefund(orderInfo, reasonText) {
    try {
        const { paymentType, paymentStatus, totalAmount, orderId } = orderInfo;
        
        if (paymentType === 'VNPAY' && paymentStatus === 'completed') {
            // Khách đã thanh toán online → Hoàn tiền
            console.log('Xử lý hoàn tiền cho đơn hàng online:', orderId);
            
            const refundData = {
                orderId: orderId,
                amount: totalAmount,
                reason: `Giao hàng thất bại: ${reasonText}`,
                refundMethod: 'VNPAY_REFUND',
                adminUser: getCurrentAdminUser()
            };
            
            // Gọi API hoàn tiền
            const response = await fetch('/api/admin/orders/refund', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(refundData)
            });
            
            if (response.ok) {
                const result = await response.json();
                console.log('Hoàn tiền thành công:', result);
                
                // Cập nhật trạng thái thanh toán
                await updatePaymentStatus(orderId, 'refunded');
                
            } else {
                console.error('Lỗi khi hoàn tiền:', response.statusText);
                // Ghi log lỗi để xử lý sau
                await logRefundError(orderId, totalAmount, reasonText);
            }
            
        } else if (paymentType === 'COD') {
            // Khách thanh toán COD → Không thu tiền, đơn được đóng
            console.log('Đơn hàng COD, không cần hoàn tiền:', orderId);
            
            // Cập nhật trạng thái thanh toán
            await updatePaymentStatus(orderId, 'cancelled');
            
        } else {
            console.log('Trạng thái thanh toán không rõ ràng:', { paymentType, paymentStatus });
        }
        
    } catch (error) {
        console.error('Error handling financial refund:', error);
        // Không throw error để không ảnh hưởng đến luồng chính
    }
}

// Hàm gửi thông báo cho khách hàng
async function sendCustomerNotification(orderInfo, reasonText) {
    try {
        const { orderId, customerName, customerEmail, customerPhone, totalAmount, paymentType } = orderInfo;
        
        // Tạo nội dung thông báo
        let messageContent = '';
        let subject = '';
        
        if (reasonText === 'Mất hàng') {
            subject = `Thông báo quan trọng về đơn hàng #${orderId}`;
            messageContent = `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                    <h2 style="color: #dc3545;">Chúng tôi rất tiếc thông báo</h2>
                    <p>Kính gửi <strong>${customerName}</strong>,</p>
                    <p>Chúng tôi rất tiếc phải thông báo rằng đơn hàng <strong>#${orderId}</strong> của bạn đã bị thất lạc trong quá trình vận chuyển.</p>
                    
                    <div style="background: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0;">
                        <h3 style="color: #495057; margin-top: 0;">Chi tiết đơn hàng:</h3>
                        <p><strong>Mã đơn hàng:</strong> #${orderId}</p>
                        <p><strong>Giá trị:</strong> ${formatCurrency(totalAmount)}</p>
                        <p><strong>Phương thức thanh toán:</strong> ${getPaymentTypeText(paymentType)}</p>
                    </div>
                    
                    <h3 style="color: #28a745;">Chúng tôi sẽ xử lý như sau:</h3>
                    <ul>
                        <li>Gửi lại sản phẩm mới hoàn toàn</li>
                        <li>Hoặc hoàn tiền 100% nếu bạn không muốn nhận lại</li>
                        <li>Bồi thường thêm 10% giá trị đơn hàng</li>
                    </ul>
                    
                    <p>Chúng tôi xin lỗi vì sự bất tiện này và cam kết sẽ cải thiện dịch vụ vận chuyển.</p>
                    
                    <p>Trân trọng,<br>
                    <strong>Đội ngũ TeeShirtVibe</strong></p>
                </div>
            `;
        } else {
            subject = `Cập nhật trạng thái đơn hàng #${orderId}`;
            messageContent = `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                    <h2 style="color: #ffc107;">Cập nhật đơn hàng</h2>
                    <p>Kính gửi <strong>${customerName}</strong>,</p>
                    <p>Đơn hàng <strong>#${orderId}</strong> của bạn đã được cập nhật trạng thái thành "Giao hàng thất bại".</p>
                    
                    <div style="background: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0;">
                        <h3 style="color: #495057; margin-top: 0;">Lý do:</h3>
                        <p>${reasonText}</p>
                    </div>
                    
                    <p>Chúng tôi sẽ liên hệ với bạn trong thời gian sớm nhất để xử lý.</p>
                    
                    <p>Trân trọng,<br>
                    <strong>Đội ngũ TeeShirtVibe</strong></p>
                </div>
            `;
        }
        
        // Gửi email
        if (customerEmail) {
            await sendEmailNotification(customerEmail, subject, messageContent);
        }
        
        // Gửi SMS (nếu có)
        if (customerPhone) {
            await sendSMSNotification(customerPhone, `Đơn hàng #${orderId} giao thất bại. Chúng tôi sẽ liên hệ sớm nhất.`);
        }
        
        // Gửi notification trong app (nếu có)
        await sendAppNotification(orderInfo.customerId, {
            title: 'Cập nhật đơn hàng',
            body: `Đơn hàng #${orderId} đã được cập nhật trạng thái`,
            data: { orderId, status: 'delivery_failed' }
        });
        
        console.log('Đã gửi thông báo cho khách hàng:', { customerEmail, customerPhone });
        
    } catch (error) {
        console.error('Error sending customer notification:', error);
        // Không throw error để không ảnh hưởng đến luồng chính
    }
}

// Các hàm utility
function getCurrentAdminUser() {
    // Lấy thông tin admin từ session/localStorage
    // Có thể thay đổi theo cách lưu trữ thông tin user của bạn
    return {
        id: localStorage.getItem('adminId') || 'unknown',
        name: localStorage.getItem('adminName') || 'Admin',
        email: localStorage.getItem('adminEmail') || 'admin@teeshirtvibe.com'
    };
}

function getPaymentTypeText(paymentType) {
    switch (paymentType) {
        case 'VNPAY': return 'Thanh toán online (VNPAY)';
        case 'COD': return 'Thanh toán khi nhận hàng (COD)';
        default: return paymentType;
    }
}

function formatCurrency(amount) {
    return new Intl.NumberFormat('vi-VN', {
        style: 'currency',
        currency: 'VND'
    }).format(amount);
}

// Các hàm API calls
async function getOrderInfo() {
    try {
        const response = await fetch(`/api/admin/orders/${window.orderId}/info`);
        if (response.ok) {
            return await response.json();
        }
        return null;
    } catch (error) {
        console.error('Error getting order info:', error);
        return null;
    }
}

async function updatePaymentStatus(orderId, status) {
    try {
        const response = await fetch(`/api/admin/orders/${orderId}/payment-status`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status })
        });
        return response.ok;
    } catch (error) {
        console.error('Error updating payment status:', error);
        return false;
    }
}

async function logRefundError(orderId, amount, reason) {
    try {
        const logData = {
            orderId,
            eventType: 'REFUND_ERROR',
            amount,
            reason,
            timestamp: new Date().toISOString(),
            adminUser: getCurrentAdminUser()
        };
        
        await fetch('/api/admin/orders/log-event', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(logData)
        });
    } catch (error) {
        console.error('Error logging refund error:', error);
    }
}

async function sendEmailNotification(email, subject, content) {
    try {
        const response = await fetch('/api/admin/notifications/send-email', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, subject, content })
        });
        return response.ok;
    } catch (error) {
        console.error('Error sending email:', error);
        return false;
    }
}

async function sendSMSNotification(phone, message) {
    try {
        const response = await fetch('/api/admin/notifications/send-sms', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ phone, message })
        });
        return response.ok;
    } catch (error) {
        console.error('Error sending SMS:', error);
        return false;
    }
}

async function sendAppNotification(customerId, notification) {
    try {
        const response = await fetch('/api/admin/notifications/send-app', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ customerId, notification })
        });
        return response.ok;
    } catch (error) {
        console.error('Error sending app notification:', error);
        return false;
    }
}

// Hàm lấy text cho hành động tiếp theo
function getNextActionText(action) {
    switch (action) {
        case 'retry_delivery':
            return 'Giao lại';
        case 'return_to_warehouse':
            return 'Trả về kho';
        default:
            return 'Chưa xác định';
    }
}

// Hàm thử giao hàng lại
async function retryDelivery() {
    let deliveryFailedBtn = null;
    
    try {
        // Disable button để tránh double click
        deliveryFailedBtn = document.getElementById('deliveryFailedBtn');
        if (deliveryFailedBtn) {
            deliveryFailedBtn.disabled = true;
            deliveryFailedBtn.innerHTML = '<i class="fas fa-spinner fa-spin me-1"></i>Đang xử lý...';
        }
        
        // Cập nhật trạng thái về shipping
        const retryNote = 'THỬ GIAO LẠI - Đơn hàng được thử giao lại sau khi giao thất bại';
        await updateOrderStatusTo('shipping', retryNote);
        
        showToast('Đã chuyển đơn hàng về trạng thái "Đang giao hàng" để thử giao lại!', 'success');
        
        // Cập nhật UI
        updateOrderStatusDisplay('shipping');
        
    } catch (error) {
        console.error('Error retrying delivery:', error);
        showToast('Lỗi khi thử giao lại!', 'error');
        
        // Re-enable button
        if (deliveryFailedBtn) {
            deliveryFailedBtn.disabled = false;
            deliveryFailedBtn.innerHTML = '<i class="fas fa-times me-1"></i>Giao hàng thất bại';
        }
    }
}

// Hàm mở modal yêu cầu hoàn trả
function openReturnRequestModal() {
    // Tạo modal nếu chưa có
    let modal = document.getElementById('returnRequestModal');
    if (!modal) {
        modal = document.createElement('div');
        modal.className = 'modal fade';
        modal.id = 'returnRequestModal';
        modal.innerHTML = `
            <div class="modal-dialog modal-lg">
                <div class="modal-content">
                    <div class="modal-header bg-warning text-dark">
                        <h5 class="modal-title">
                            <i class="fas fa-undo me-2"></i>
                            Yêu cầu hoàn trả
                        </h5>
                        <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                    </div>
                    <div class="modal-body">
                        <div class="alert alert-info">
                            <i class="fas fa-info-circle me-2"></i>
                            <strong>Lưu ý:</strong> Đơn hàng sẽ được chuyển về trạng thái "Yêu cầu hoàn trả" để xử lý.
                        </div>
                        
                        <div class="mb-3">
                            <label for="returnRequestReason" class="form-label fw-bold">
                                <i class="fas fa-edit me-2"></i>
                                Lý do yêu cầu hoàn trả:
                            </label>
                            <textarea 
                                class="form-control" 
                                id="returnRequestReason" 
                                rows="4" 
                                placeholder="Nhập lý do yêu cầu hoàn trả..."
                                maxlength="500"
                                required
                            ></textarea>
                            <div class="form-text">
                                <span id="returnCharCount">0</span>/500 ký tự
                            </div>
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">
                            <i class="fas fa-times me-1"></i>
                            Hủy
                        </button>
                        <button type="button" class="btn btn-warning" id="confirmReturnRequestBtn" onclick="confirmReturnRequest()">
                            <i class="fas fa-check me-1"></i>
                            Xác nhận
                        </button>
                    </div>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
        
        // Thêm event listener cho đếm ký tự
        const returnReasonInput = document.getElementById('returnRequestReason');
        const returnCharCount = document.getElementById('returnCharCount');
        
        if (returnReasonInput && returnCharCount) {
            returnReasonInput.addEventListener('input', function() {
                returnCharCount.textContent = this.value.length;
            });
        }
    }
    
    // Hiển thị modal
    const bootstrapModal = new bootstrap.Modal(modal);
    bootstrapModal.show();
}

// Hàm xác nhận yêu cầu hoàn trả
async function confirmReturnRequest() {
    const reason = document.getElementById('returnRequestReason').value.trim();
    
    if (!reason) {
        showToast('Vui lòng nhập lý do yêu cầu hoàn trả!', 'warning');
        return;
    }
    
    try {
        // Disable button để tránh double click
        const confirmBtn = document.getElementById('confirmReturnRequestBtn');
        if (confirmBtn) {
            confirmBtn.disabled = true;
            confirmBtn.innerHTML = '<i class="fas fa-spinner fa-spin me-1"></i>Đang xử lý...';
        }
        
        // Cập nhật trạng thái sang return_requested
        const returnNote = `YÊU CẦU HOÀN TRẢ - Lý do: ${reason}`;
        await updateOrderStatusTo('return_requested', returnNote);
        
        // Đóng modal
        const modal = bootstrap.Modal.getInstance(document.getElementById('returnRequestModal'));
        if (modal) {
            modal.hide();
        }
        
        showToast('Đã chuyển đơn hàng sang trạng thái "Yêu cầu hoàn trả"!', 'success');
        
    } catch (error) {
        console.error('Error updating to return requested:', error);
        showToast('Lỗi khi cập nhật trạng thái!', 'error');
        
        // Re-enable button
        if (confirmBtn) {
            confirmBtn.disabled = false;
            confirmBtn.innerHTML = '<i class="fas fa-check me-1"></i>Xác nhận';
        }
    }
}

// Hàm cập nhật trạng thái đơn hàng sang trạng thái cụ thể
async function updateOrderStatusTo(targetStatus, note = '') {
    if (!window.orderId) {
        showToast('Không tìm thấy ID đơn hàng!', 'error');
        return;
    }
    
    const targetStatusObj = ORDER_STATUSES.find(s => s.key === targetStatus);
    if (!targetStatusObj) {
        showToast('Trạng thái không hợp lệ!', 'error');
        return;
    }
    
    // Xóa confirm dialog ở đây vì đã có confirm trong button onclick
    // if (!confirm(`Bạn có chắc muốn chuyển trạng thái sang "${targetStatusObj.label}"?`)) {
    //     return;
    // }
    
    try {
        const requestBody = {
            status: targetStatus,
            note: note || `Chuyển sang ${targetStatusObj.label}`
        };
        
        const response = await fetch(`/api/admin/orders/${window.orderId}/status`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(requestBody)
        });
        
        const result = await response.json();
        
        if (result.status === 'ok') {
            showToast('Cập nhật trạng thái thành công!', 'success');
            // Cập nhật trạng thái hiện tại
            currentOrderStatus = targetStatus;
            updateNextStepButton(currentOrderStatus);
            // Reload trang để cập nhật thông tin
            setTimeout(() => {
                location.reload();
            }, 1000);
        } else {
            showToast(result.message || 'Cập nhật trạng thái thất bại!', 'error');
        }
    } catch (error) {
        console.error('Error updating order status:', error);
        showToast('Lỗi khi cập nhật trạng thái!', 'error');
    }
}

// Test function để debug các trạng thái khác nhau
function testOrderStatuses() {
    console.log('=== TESTING ORDER STATUSES ===');
    
    const testStatuses = ['pending', 'confirmed', 'preparing', 'shipping', 'delivered'];
    
    testStatuses.forEach(status => {
        console.log(`\n--- Testing status: ${status} ---`);
        const availableNextStatuses = getAvailableNextStatuses(status);
        console.log(`Available next statuses:`, availableNextStatuses);
        
        if (availableNextStatuses.length > 0) {
            const nextStatus = availableNextStatuses[0];
            const nextStatusObj = ORDER_STATUSES.find(s => s.key === nextStatus);
            console.log(`Next status: ${nextStatus}`);
            console.log(`Next status object:`, nextStatusObj);
            if (nextStatusObj) {
                console.log(`Button text would be: ${nextStatusObj.nextLabel}`);
            }
        } else {
            console.log('No next statuses available');
        }
    });
}

// Gọi test function khi page load để debug
document.addEventListener('DOMContentLoaded', function() {
    // Test các trạng thái
    setTimeout(() => {
        testOrderStatuses();
    }, 1000);
});

// === MODAL LỊCH SỬ ĐƠN HÀNG ===

/**
 * Mở modal lịch sử đơn hàng
 */
function openHistoryModal() {
    const orderId = getOrderIdFromPage();
    if (!orderId) {
        showToast('Không thể xác định ID đơn hàng', 'error');
        return;
    }
    
    // Load dữ liệu lịch sử
    loadOrderHistory(orderId);
}

/**
 * Load lịch sử đơn hàng từ API
 */
async function loadOrderHistory(orderId) {
    try {
        // Hiển thị loading
        document.getElementById('historyTableBody').innerHTML = '<tr><td colspan="4" class="text-center"><i class="fas fa-spinner fa-spin"></i> Đang tải...</td></tr>';
        
        const response = await fetch(`/api/admin/orders/${orderId}/status-history`);
        const data = await response.json();
        
        if (data.status === 'ok' && data.data) {
            const statusHistory = data.data;
            
            if (statusHistory.length === 0) {
                // Không có lịch sử
                document.getElementById('historyTableBody').innerHTML = '<tr><td colspan="4" class="text-center text-muted">Chưa có lịch sử trạng thái</td></tr>';
                return;
            }
            
            // Sắp xếp theo thời gian (mới nhất trước)
            statusHistory.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
            
            // Render bảng
            renderHistoryTable(statusHistory);
            
        } else {
            throw new Error(data.message || 'Không thể tải lịch sử');
        }
        
    } catch (error) {
        console.error('Error loading order history:', error);
        document.getElementById('historyTableBody').innerHTML = '<tr><td colspan="4" class="text-center text-danger">Lỗi khi tải lịch sử</td></tr>';
    }
}

/**
 * Render bảng lịch sử
 */
function renderHistoryTable(statusHistory) {
    const tableBody = document.getElementById('historyTableBody');
    
    const tableHtml = statusHistory.map(status => {
        const statusLabel = getOrderStatusVN(status.statusName);
        const statusColor = getStatusColor(status.statusName);
        
        return `
            <tr>
                <td>
                    <i class="fas fa-clock me-2 text-muted"></i>
                    ${formatDateTime(status.createdAt)}
                </td>
                <td>
                    <span>${statusLabel}</span>
                </td>
                <td>
                    ${status.updatedBy || '<span class="text-muted">Hệ thống</span>'}
                </td>
                <td>
                    ${status.note || '<span class="text-muted">Không có ghi chú</span>'}
                </td>
            </tr>
        `;
    }).join('');
    
    tableBody.innerHTML = tableHtml;
}

/**
 * Lấy ID đơn hàng từ trang
 */
function getOrderIdFromPage() {
    // Thử lấy từ data attribute
    const orderDataElement = document.querySelector('[data-order-id]');
    if (orderDataElement) {
        return orderDataElement.getAttribute('data-order-id');
    }
    
    // Thử lấy từ URL
    const urlParams = new URLSearchParams(window.location.search);
    const orderId = urlParams.get('orderId');
    if (orderId) {
        return orderId;
    }
    
    // Thử lấy từ path
    const pathParts = window.location.pathname.split('/');
    const orderIdIndex = pathParts.indexOf('order-detail');
    if (orderIdIndex !== -1 && pathParts[orderIdIndex + 1]) {
        return pathParts[orderIdIndex + 1];
    }
    
    return null;
}
