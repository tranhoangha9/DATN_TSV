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
        // Xử lý mới cho trạng thái delivery_failed - KHÔNG CÓ GIAO LẠI
        nextStepBtn.style.display = 'none'; // Ẩn nút next step
        
        // Tạo nút "Yêu cầu hoàn trả" nếu chưa có
        let returnRequestBtn = document.getElementById('returnRequestBtn');
        if (!returnRequestBtn) {
            returnRequestBtn = document.createElement('button');
            returnRequestBtn.id = 'returnRequestBtn';
            returnRequestBtn.className = 'btn btn-warning ms-2';
            returnRequestBtn.innerHTML = '<i class="fas fa-undo me-1"></i>Yêu cầu hoàn trả';
            returnRequestBtn.onclick = function() {
                openReturnRequestModal();
            };
            // Thêm vào container phù hợp
            const buttonContainer = document.querySelector('.btn-group') || nextStepBtn.parentNode;
            buttonContainer.appendChild(returnRequestBtn);
        }
        returnRequestBtn.style.display = 'inline-block';
        
        // Kiểm tra và hiển thị nút "Hoàn tiền" nếu đã thanh toán online
        checkAndShowRefundButton();
        
        // Ẩn các nút không cần thiết
        hideUnnecessaryButtons();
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
    if (!window.orderId) {
        showToast('Không thể xác định ID đơn hàng', 'danger');
        return;
    }

    if (!currentOrderStatus) {
        showToast('Không thể xác định trạng thái hiện tại', 'danger');
        return;
    }

    const availableNextStatuses = getAvailableNextStatuses(currentOrderStatus);
    if (availableNextStatuses.length === 0) {
        showToast('Không có trạng thái tiếp theo', 'warning');
        return;
    }

    const nextStatus = availableNextStatuses[0];
    const nextStatusObj = ORDER_STATUSES.find(s => s.key === nextStatus);

    if (!nextStatusObj) {
        showToast('Trạng thái tiếp theo không hợp lệ', 'danger');
        return;
    }

    // Hiển thị confirm dialog
    if (confirm(`Bạn có chắc muốn ${nextStatusObj.nextLabel.toLowerCase()}?`)) {
        try {
        const response = await fetch(`/api/admin/orders/${window.orderId}/status`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
                body: JSON.stringify({
                    status: nextStatus,
                    note: `Chuyển từ ${getOrderStatusVN(currentOrderStatus)} sang ${nextStatusObj.label}`
                })
        });

            const data = await response.json();

            if (data.status === 'ok') {
                showToast('Cập nhật trạng thái thành công', 'success');
            // Cập nhật trạng thái hiện tại
            currentOrderStatus = nextStatus;
                // Refresh trang để cập nhật thông tin
                location.reload();
        } else {
                showToast(data.message || 'Cập nhật trạng thái thất bại', 'danger');
        }
    } catch (error) {
        console.error('Error updating order status:', error);
            showToast('Lỗi khi cập nhật trạng thái', 'danger');
        }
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
        window.currentOrderStatus = currentOrderStatus;
        console.log('Current order status:', currentOrderStatus);
        console.log('Status element dataset:', statusElement.dataset);
        updateNextStepButton(currentOrderStatus);
    } else {
        console.error('Status element not found');
        // Fallback: lấy từ URL hoặc set default
        currentOrderStatus = 'pending'; // Giả sử đây là trạng thái mặc định
        console.log('Using fallback status:', currentOrderStatus);
        updateNextStepButton(currentOrderStatus);
        
        // Lấy trạng thái thực tế từ API
        getOrderStatusFromAPI();
    }

    // Khởi tạo các event listeners
    setupEventListeners();

    // Load timeline
    loadOrderTimeline();
});

/**
 * Thiết lập các event listeners
 */
function setupEventListeners() {
    // Nút xem lịch sử
    const historyBtn = document.getElementById('historyBtn');
    if (historyBtn) {
        historyBtn.addEventListener('click', function() {
            openHistoryModal();
        });
    }
    
    // Nút thêm ghi chú
    const addNoteBtn = document.getElementById('addNoteBtn');
    if (addNoteBtn) {
        addNoteBtn.addEventListener('click', function() {
            openNoteModal();
        });
    }
    
    // Nút lưu ghi chú
    const saveNoteBtn = document.getElementById('saveNoteBtn');
    if (saveNoteBtn) {
        saveNoteBtn.addEventListener('click', function() {
            saveOrderNote();
        });
    }
    
    // Nút hủy đơn hàng
    const cancelOrderBtn = document.getElementById('cancelOrderBtn');
    if (cancelOrderBtn) {
        cancelOrderBtn.addEventListener('click', function() {
            openCancelOrderModal();
        });
    }
    
    // Nút xác nhận hủy đơn hàng
    const confirmCancelBtn = document.getElementById('confirmCancelBtn');
    if (confirmCancelBtn) {
        confirmCancelBtn.addEventListener('click', function() {
            confirmCancelOrder();
        });
    }
    
    // === EVENT LISTENERS MỚI ===
    
    // Nút xác nhận giao hàng thất bại
    const confirmDeliveryFailureBtn = document.getElementById('confirmDeliveryFailureBtn');
    if (confirmDeliveryFailureBtn) {
        confirmDeliveryFailureBtn.addEventListener('click', function() {
            handleDeliveryFailureSubmit();
        });
    }
    
    // Nút xác nhận hoàn tiền
    const confirmRefundBtn = document.getElementById('confirmRefundBtn');
    if (confirmRefundBtn) {
        confirmRefundBtn.addEventListener('click', function() {
            handleRefundSubmit();
        });
    }
    
    // Xử lý thay đổi lý do giao hàng thất bại
    const failureReasonSelect = document.getElementById('failureReason');
    if (failureReasonSelect) {
        failureReasonSelect.addEventListener('change', function() {
            handleFailureReasonChange();
        });
    }
}

/**
 * Mở modal lịch sử trạng thái đơn hàng
 */
function openHistoryModal() {
    try {
        console.log('Opening history modal for order:', window.orderId);
        
        // Load lịch sử trạng thái đơn hàng
        loadOrderStatusHistory();
        
        // Mở modal
        const modal = new bootstrap.Modal(document.getElementById('historyModal'));
        modal.show();
    } catch (error) {
        console.error('Error opening history modal:', error);
        showToast('Lỗi khi mở modal lịch sử', 'danger');
    }
}

/**
 * Load lịch sử trạng thái đơn hàng
 */
async function loadOrderStatusHistory() {
    try {
        console.log('Loading order status history for order:', window.orderId);
        
        const response = await fetch(`/api/admin/orders/${window.orderId}/status-history`);
        const data = await response.json();
        
        if (data.status === 'ok' && data.data) {
            const statusHistory = data.data;
            console.log('Status history loaded:', statusHistory);
            
            // Hiển thị lịch sử trong bảng
            displayStatusHistory(statusHistory);
        } else {
            console.log('Failed to load status history:', data);
            showToast('Không thể load lịch sử trạng thái', 'warning');
        }
    } catch (error) {
        console.error('Error loading status history:', error);
        showToast('Lỗi khi load lịch sử trạng thái', 'danger');
    }
}

/**
 * Hiển thị lịch sử trạng thái trong bảng
 */
function displayStatusHistory(statusHistory) {
    const tableBody = document.getElementById('historyTableBody');
    if (!tableBody) {
        console.error('History table body not found');
        return;
    }
    
    // Clear bảng cũ
    tableBody.innerHTML = '';
    
    if (!statusHistory || statusHistory.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="4" class="text-center text-muted">
                    <i class="fas fa-info-circle me-2"></i>
                    Chưa có lịch sử trạng thái
                </td>
            </tr>
        `;
        return;
    }
    
    // Hiển thị từng bản ghi trạng thái
    statusHistory.forEach((status, index) => {
        const row = document.createElement('tr');
        
        // Format thời gian
        const createdAt = new Date(status.createdAt);
        const timeString = createdAt.toLocaleString('vi-VN');
        
        // Format trạng thái
        const statusDisplay = getOrderStatusVN(status.statusName);
        const statusClass = getStatusBadgeClass(status.statusName);
        
        // Format người thay đổi
        const updatedBy = status.updatedBy || 'Hệ thống';
        
        // Format ghi chú
        const note = status.note || 'Không có ghi chú';
        
        row.innerHTML = `
            <td>
                <i class="fas fa-clock me-1"></i>
                ${timeString}
            </td>
            <td>
                <span class="badge ${statusClass}">
                    ${statusDisplay}
                </span>
            </td>
            <td>
                <i class="fas fa-user me-1"></i>
                ${updatedBy}
            </td>
            <td>
                <i class="fas fa-comment me-1"></i>
                ${note}
            </td>
        `;
        
        tableBody.appendChild(row);
    });
    
    console.log('Status history displayed successfully');
}

/**
 * Mở modal ghi chú và load ghi chú hiện tại
 */
function openNoteModal() {
    try {
        console.log('Opening note modal for order:', window.orderId);
        
        // Load ghi chú hiện tại của đơn hàng
        loadCurrentOrderNote();
        
        // Mở modal
        const modal = new bootstrap.Modal(document.getElementById('noteModal'));
        modal.show();
    } catch (error) {
        console.error('Error opening note modal:', error);
        showToast('Lỗi khi mở modal ghi chú', 'danger');
    }
}

/**
 * Load ghi chú hiện tại của đơn hàng
 */
async function loadCurrentOrderNote() {
    try {
        const response = await fetch(`/api/admin/orders/${window.orderId}`);
        const data = await response.json();
        
        if (data.status === 'ok' && data.data) {
            const order = data.data;
            const currentNote = order.note || 'Chưa có ghi chú';
            
            // Hiển thị ghi chú hiện tại
            const currentNoteText = document.getElementById('currentNoteText');
            if (currentNoteText) {
                currentNoteText.innerHTML = currentNote.replace(/\n/g, '<br>');
            }
            
            // Ẩn/hiện phần ghi chú hiện tại
            const currentNoteDisplay = document.getElementById('currentNoteDisplay');
            if (currentNoteDisplay) {
                if (order.note && order.note.trim() !== '') {
                    currentNoteDisplay.style.display = 'block';
                } else {
                    currentNoteDisplay.style.display = 'none';
                }
            }
            
            console.log('Current note loaded:', currentNote);
        }
    } catch (error) {
        console.error('Error loading current note:', error);
        // Hiển thị ghi chú mặc định nếu có lỗi
        const currentNoteText = document.getElementById('currentNoteText');
        if (currentNoteText) {
            currentNoteText.innerHTML = 'Không thể load ghi chú hiện tại';
        }
    }
}

/**
 * Lưu ghi chú đơn hàng
 */
async function saveOrderNote() {
    try {
        const newNote = document.getElementById('orderNote').value.trim();
        
        if (!newNote) {
            showToast('Vui lòng nhập ghi chú', 'warning');
            return;
        }
        
        console.log('Saving note for order:', window.orderId);
        console.log('New note:', newNote);
        
        // Gọi API để cập nhật ghi chú
        const response = await fetch(`/api/admin/orders/${window.orderId}/note`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                note: newNote
            })
        });
        
        const data = await response.json();
        
        if (data.status === 'ok') {
            showToast('Ghi chú đã được lưu thành công', 'success');
            
            // Đóng modal
            const modal = bootstrap.Modal.getInstance(document.getElementById('noteModal'));
            modal.hide();
            
            // Clear form
            document.getElementById('orderNote').value = '';
            
            // Refresh trang để cập nhật ghi chú
            location.reload();
        } else {
            showToast(data.message || 'Lỗi khi lưu ghi chú', 'danger');
        }
    } catch (error) {
        console.error('Error saving note:', error);
        showToast('Lỗi khi lưu ghi chú', 'danger');
    }
}

/**
 * Xử lý thay đổi lý do giao hàng thất bại
 */
function handleFailureReasonChange() {
    const failureReason = document.getElementById('failureReason').value;
    const returnToInventoryCheckbox = document.getElementById('returnToInventory');
    
    if (failureReason === 'LOST_PACKAGE') {
        // Nếu mất hàng thì không thể trả kho
        returnToInventoryCheckbox.checked = false;
        returnToInventoryCheckbox.disabled = true;
    } else {
        // Các trường hợp khác có thể trả kho
        returnToInventoryCheckbox.disabled = false;
        returnToInventoryCheckbox.checked = true;
    }
}

/**
 * Xử lý submit form giao hàng thất bại
 */
async function handleDeliveryFailureSubmit() {
    const failureReason = document.getElementById('failureReason').value;
    const failureNote = document.getElementById('failureNote').value;
    
    if (!failureReason) {
        showToast('Vui lòng chọn lý do giao hàng thất bại', 'warning');
        return;
    }
    
    try {
        // Sử dụng API cập nhật trạng thái thông thường
        const response = await fetch(`/api/admin/orders/${window.orderId}/status`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                status: 'delivery_failed',
                note: `Giao hàng thất bại - Lý do: ${failureReason}. ${failureNote}`
            })
        });
        
        const data = await response.json();
        
        if (data.status === 'ok') {
            showToast('Xử lý giao hàng thất bại thành công', 'success');
            // Đóng modal
            bootstrap.Modal.getInstance(document.getElementById('deliveryFailureModal')).hide();
            // Refresh trang để cập nhật thông tin
            location.reload();
        } else {
            showToast(data.message || 'Xử lý giao hàng thất bại thất bại', 'danger');
        }
    } catch (error) {
        console.error('Error handling delivery failure:', error);
        showToast('Lỗi khi xử lý giao hàng thất bại', 'danger');
    }
}

// Lấy trạng thái order từ API
async function getOrderStatusFromAPI() {
    if (!window.orderId) {
        console.error('No order ID available');
        return;
    }
    
    try {
        const response = await fetch(`/api/admin/orders/${window.orderId}/status`);
        const data = await response.json();
        
        if (data.status === 'ok' && data.data) {
            currentOrderStatus = data.data.status;
            console.log('Order status from API:', currentOrderStatus);
                updateNextStepButton(currentOrderStatus);
        } else {
            console.error('Failed to get order status from API:', data);
        }
    } catch (error) {
        console.error('Error fetching order status:', error);
    }
}

// Load timeline đơn hàng
async function loadOrderTimeline() {
    if (!window.orderId) {
        console.error('No order ID available for timeline');
        return;
    }

    try {
        const response = await fetch(`/api/admin/orders/${window.orderId}/status-history`);
        const data = await response.json();

            if (data.status === 'ok' && data.data) {
        console.log('Timeline data received:', data.data);
        renderOrderTimeline(data.data);
        } else {
        console.error('Failed to load order timeline:', data);
        }
    } catch (error) {
        console.error('Error loading order timeline:', error);
    }
}

// Render timeline đơn hàng
function renderOrderTimeline(timelineData) {
    const timelineContainer = document.getElementById('orderTimeline');
    if (!timelineContainer) {
        console.log('Timeline container not found, skipping timeline render');
        return;
    }

    if (!timelineData || timelineData.length === 0) {
        // Tạo timeline mặc định từ trạng thái hiện tại
        const currentStatus = window.currentOrderStatus || 'pending';
        const currentStatusText = getOrderStatusVN(currentStatus);
        const currentTime = new Date().toLocaleString('vi-VN');
        
        timelineContainer.innerHTML = `
            <div class="timeline-container">
                <div class="timeline-item current">
                    <div class="timeline-marker">
                        <div class="marker-icon" style="background-color: #007bff">
                            <i class="${getStatusIcon(currentStatus)}"></i>
                        </div>
                    </div>
                    <div class="timeline-content">
                        <div class="status-title">${currentStatusText}</div>
                        <div class="status-time">${currentTime}</div>
                    </div>
                </div>
            </div>
        `;
        return;
    }

    // Định nghĩa các trạng thái chính theo thứ tự
    const mainStatuses = [
        { status: 'pending', text: 'Chờ xác nhận', icon: 'fas fa-clock', color: '#6c757d' },
        { status: 'confirmed', text: 'Đã xác nhận', icon: 'fas fa-check', color: '#28a745' },
        { status: 'preparing', text: 'Đang chuẩn bị hàng', icon: 'fas fa-box', color: '#17a2b8' },
        { status: 'shipping', text: 'Đang giao hàng', icon: 'fas fa-truck', color: '#ffc107' },
        { status: 'delivered', text: 'Đã giao hàng', icon: 'fas fa-home', color: '#28a745' },
        { status: 'delivery_failed', text: 'Giao hàng thất bại', icon: 'fas fa-exclamation-triangle', color: '#dc3545' }
    ];
    
    const currentOrderStatus = window.currentOrderStatus;
    
    let timelineHTML = '<div class="timeline-container">';
    mainStatuses.forEach((statusInfo, index) => {
        const status = statusInfo.status;
        const statusText = statusInfo.text;
        const icon = statusInfo.icon;
        const color = statusInfo.color;
        
        let itemClass = 'timeline-item';
        let isCurrent = status === currentOrderStatus;
        let isCompleted = isStatusCompleted(status, currentOrderStatus);
        
        if (isCurrent) {
            itemClass += ' current';
        } else if (isCompleted) {
            itemClass += ' completed';
        } else {
            itemClass += ' upcoming';
        }
        
        if (status === 'delivery_failed') {
            itemClass += ' failed';
        }
        
        const statusTime = getStatusTime(status, timelineData);
        
        timelineHTML += `
            <div class="${itemClass}">
                <div class="timeline-marker">
                    <div class="marker-icon" style="background-color: ${color}">
                        <i class="${icon}"></i>
                </div>
                    ${index < mainStatuses.length - 1 ? '<div class="marker-line"></div>' : ''}
                </div>
                <div class="timeline-content">
                    <div class="status-title">${statusText}</div>
                    <div class="status-time">${statusTime || 'Chưa đến'}</div>
                </div>
            </div>
        `;
    });
    timelineHTML += '</div>';
    
    timelineContainer.innerHTML = timelineHTML;
}

// Hàm lấy thời gian cho từng trạng thái
function getStatusTime(status, timelineData) {
    if (!timelineData || timelineData.length === 0) return '';
    
    const statusItem = timelineData.find(item => 
        (item.status || item.statusName) === status
    );
    
    if (statusItem) {
        const createdAt = statusItem.createdAt || statusItem.updatedAt;
        return formatDateTime(createdAt);
    }
    
    return '';
}

// Hàm kiểm tra trạng thái đã hoàn thành
function isStatusCompleted(status, currentOrderStatus) {
    const statusOrder = [
        'pending',
        'confirmed', 
        'preparing',
        'shipping',
        'delivered',
        'delivery_failed',
        'returned',
        'cancelled'
    ];
    
    const statusIndex = statusOrder.indexOf(status);
    const currentIndex = statusOrder.indexOf(currentOrderStatus);
    
    // Trạng thái được coi là hoàn thành nếu nó đứng trước trạng thái hiện tại
    return statusIndex < currentIndex;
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
                                <li>Cập nhật trạng thái đơn hàng thành "Giao hàng thất bại"</li>
                                <li>Tự động quyết định có trả kho hay không dựa trên lý do</li>
                                <li>Ghi chú chi tiết lý do thất bại</li>
                            </ul>
                        </div>
                        
                        <div class="mb-4">
                            <label class="form-label fw-bold">
                                <i class="fas fa-list me-2"></i>
                                Chọn lý do giao hàng thất bại:
                            </label>
                            <div class="delivery-failed-reasons">
                                <div class="form-check mb-2">
                                    <input class="form-check-input" type="radio" name="deliveryFailedReason" id="reason1" value="Mất hàng">
                                    <label class="form-check-label" for="reason1">
                                        <i class="fas fa-box-open me-2 text-warning"></i>
                                        <strong>Mất hàng</strong>
                                        <small class="text-muted d-block">Hàng bị mất trong quá trình vận chuyển → Không trả kho</small>
                                    </label>
                                </div>
                                
                                <div class="form-check mb-2">
                                    <input class="form-check-input" type="radio" name="deliveryFailedReason" id="reason2" value="Khách từ chối nhận">
                                    <label class="form-check-label" for="reason2">
                                        <i class="fas fa-user-times me-2 text-danger"></i>
                                        <strong>Khách từ chối nhận</strong>
                                        <small class="text-muted d-block">Khách hàng không nhận hàng → Tự động trả kho</small>
                                    </label>
                                </div>
                                
                                <div class="form-check mb-2">
                                    <input class="form-check-input" type="radio" name="deliveryFailedReason" id="reason3" value="Lý do khác">
                                    <label class="form-check-label" for="reason3">
                                        <i class="fas fa-ellipsis-h me-2 text-secondary"></i>
                                        <strong>Lý do khác</strong>
                                        <small class="text-muted d-block">Các lý do khác → Tự động trả kho</small>
                                    </label>
                                </div>
                            </div>
                        </div>
                        
                        <div class="mb-3">
                            <label for="failureNote" class="form-label fw-bold">
                                <i class="fas fa-edit me-2"></i>
                                Ghi chú chi tiết:
                            </label>
                            <textarea 
                                class="form-control" 
                                id="failureNote" 
                                rows="3" 
                                placeholder="Nhập mô tả chi tiết lý do giao hàng thất bại..."
                                maxlength="500"
                            ></textarea>
                            <div class="form-text">
                                <span id="charCount">0</span>/500 ký tự
                            </div>
                        </div>
                        
                        <div class="alert alert-info mt-3">
                            <i class="fas fa-info-circle me-2"></i>
                            <strong>Lưu ý:</strong> Hệ thống sẽ tự động quyết định có trả kho hay không dựa trên lý do bạn chọn:
                            <ul class="mb-0 mt-2">
                                <li><strong>Mất hàng:</strong> Không trả kho (hàng đã mất)</li>
                                <li><strong>Khách từ chối/Lý do khác:</strong> Tự động trả kho</li>
                                        </ul>
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">
                            <i class="fas fa-times me-1"></i>
                            Hủy
                        </button>
                        <button type="button" class="btn btn-danger" id="confirmDeliveryFailedBtn">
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
        
        // Thêm event listener cho nút xác nhận
        const confirmBtn = modal.querySelector('#confirmDeliveryFailedBtn');
        if (confirmBtn) {
            confirmBtn.addEventListener('click', confirmDeliveryFailed);
        }
    }
    
    // Hiển thị modal
    const bootstrapModal = new bootstrap.Modal(modal);
    bootstrapModal.show();
}

// Thiết lập các event listeners cho modal
function setupDeliveryFailedModalEvents() {
    const modal = document.getElementById('deliveryFailedModal');
    
    // Xử lý đếm ký tự cho textarea
    const failureNote = document.getElementById('failureNote');
    const charCount = document.getElementById('charCount');
    
    if (failureNote && charCount) {
        failureNote.addEventListener('input', function() {
            charCount.textContent = this.value.length;
        });
    }
    
    // Xử lý khi chọn radio button để hiển thị/ẩn ghi chú
    const reasonRadios = modal.querySelectorAll('input[name="deliveryFailedReason"]');
    reasonRadios.forEach(radio => {
        radio.addEventListener('change', function() {
            const failureNoteDiv = document.getElementById('failureNote').closest('.mb-3');
            if (this.value === 'Lý do khác') {
                failureNoteDiv.style.display = 'block';
            } else {
                failureNoteDiv.style.display = 'block';
            }
        });
    });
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
    const failureNote = document.getElementById('failureNote').value.trim();
    
    if (!selectedReason) {
        showToast('Vui lòng chọn lý do giao hàng thất bại!', 'warning');
        return;
    }
    
    try {
        // Disable button để tránh double click
        const confirmBtn = document.getElementById('confirmDeliveryFailedBtn');
        if (confirmBtn) {
            confirmBtn.disabled = true;
            confirmBtn.innerHTML = '<i class="fas fa-spinner fa-spin me-1"></i>Đang xử lý...';
        }
        
        // Tạo ghi chú chi tiết
        const reasonText = selectedReason.value;
        const note = failureNote ? ` - ${failureNote}` : '';
        const currentTime = new Date().toLocaleString('vi-VN');
        const evidence = `Xác nhận bởi: Admin lúc ${currentTime}`;
        
        const detailedNote = `GIAO HÀNG THẤT BẠI - Lý do: ${reasonText}${note} - ${evidence}`;
        
        // Cập nhật trạng thái
        await updateOrderStatusTo('delivery_failed', detailedNote);
        
        // Đóng modal
        const modal = bootstrap.Modal.getInstance(document.getElementById('deliveryFailedModal'));
        if (modal) {
            modal.hide();
        }
        
        // Hiển thị thông báo thành công
        showToast('Đã cập nhật trạng thái giao hàng thất bại thành công!', 'success');
        
        // Reload trang để cập nhật thông tin
        setTimeout(() => {
            location.reload();
        }, 1000);
        
    } catch (error) {
        console.error('Error updating to delivery failed:', error);
        showToast('Lỗi khi cập nhật trạng thái!', 'error');
        
        // Re-enable button
        if (confirmBtn) {
            confirmBtn.disabled = false;
            confirmBtn.innerHTML = '<i class="fas fa-check me-1"></i>Xác nhận & Xử lý';
        }
    }
}

// Các function không cần thiết đã được xóa để đơn giản hóa workflow

// Function xử lý logic nghiệp vụ đã được đơn giản hóa

// Function log sự kiện đã được xóa để đơn giản hóa workflow

// Function xử lý hoàn tiền đã được xóa để đơn giản hóa workflow

// Hàm gửi thông báo cho khách hàng
// Function gửi thông báo đã được xóa để đơn giản hóa workflow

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

/**
 * Kiểm tra và hiển thị nút hoàn tiền nếu đơn hàng đã thanh toán online
 */
async function checkAndShowRefundButton() {
    try {
        console.log('=== CHECKING REFUND BUTTON ===');
        console.log('Order ID:', window.orderId);
        console.log('Current Order Status:', window.currentOrderStatus);
        
        // Kiểm tra trạng thái đơn hàng trước
        if (window.currentOrderStatus !== 'delivery_failed') {
            console.log('❌ Refund button hidden - Order status is not delivery_failed (current:', window.currentOrderStatus, ')');
            hideRefundButton();
            return;
        }
        
        const response = await fetch(`/api/admin/orders/${window.orderId}/payment-info`);
        const data = await response.json();
        
        console.log('Payment info response:', data);
        
        if (data.status === 'ok' && data.data) {
            const paymentInfo = data.data;
            console.log('Payment info:', paymentInfo);
            
            // Validation đầy đủ cho nút hoàn tiền:
            // 1. Đơn hàng giao thất bại (đã kiểm tra ở trên)
            // 2. Đã thanh toán VNPay thành công
            // 3. Không phải COD (khi nhận hàng)
            
            const isDeliveryFailed = window.currentOrderStatus === 'delivery_failed';
            const isVNPayCompleted = paymentInfo.paymentType === 'VNPAY' && paymentInfo.paymentStatus === 'completed';
            const isNotCOD = paymentInfo.paymentType !== 'COD';
            
            console.log('Validation results:');
            console.log('- Is Delivery Failed:', isDeliveryFailed);
            console.log('- Is VNPay Completed:', isVNPayCompleted);
            console.log('- Is Not COD:', isNotCOD);
            
            if (isDeliveryFailed && isVNPayCompleted && isNotCOD) {
                console.log('✅ All conditions met - Showing refund button');
                showRefundButton();
            } else {
                console.log('❌ Refund button hidden - Conditions not met:');
                if (!isDeliveryFailed) console.log('  - Order not delivery_failed');
                if (!isVNPayCompleted) console.log('  - Not VNPay completed');
                if (!isNotCOD) console.log('  - Is COD payment');
                hideRefundButton();
            }
        } else {
            console.log('❌ Payment info not available:', data);
            hideRefundButton();
        }
    } catch (error) {
        console.error('❌ Error checking payment info:', error);
        hideRefundButton();
    }
}

/**
 * Hiển thị nút hoàn tiền
 */
function showRefundButton() {
    const refundBtn = document.getElementById('refundBtn');
    if (refundBtn) {
        refundBtn.style.display = 'inline-block';
        console.log('✅ Refund button shown');
    } else {
        console.error('❌ Refund button not found in HTML');
    }
}

/**
 * Ẩn nút hoàn tiền
 */
function hideRefundButton() {
    const refundBtn = document.getElementById('refundBtn');
    if (refundBtn) {
        refundBtn.style.display = 'none';
        console.log('🔒 Refund button hidden');
    }
}

/**
 * Ẩn các nút không cần thiết
 */
function hideUnnecessaryButtons() {
    // Ẩn nút "giao hàng thất bại" nếu có
    let deliveryFailedBtn = document.getElementById('deliveryFailedBtn');
    if (deliveryFailedBtn) {
        deliveryFailedBtn.style.display = 'none';
    }
    
    // Ẩn nút "yêu cầu hoàn trả" nếu có (sẽ được tạo lại ở trên)
    let returnRequestBtn = document.getElementById('returnRequestBtn');
    if (returnRequestBtn) {
        returnRequestBtn.style.display = 'none';
    }
}

/**
 * Mở modal xử lý giao hàng thất bại
 */
function openDeliveryFailureModal() {
    const modal = new bootstrap.Modal(document.getElementById('deliveryFailureModal'));
    modal.show();
}

/**
 * Mở modal hoàn tiền
 */
function openRefundModal() {
    // Lấy thông tin payment trước khi mở modal
    fetchPaymentInfoAndOpenRefundModal();
}

/**
 * Lấy thông tin payment và mở modal hoàn tiền
 */
async function fetchPaymentInfoAndOpenRefundModal() {
    try {
        const response = await fetch(`/api/admin/orders/${window.orderId}/payment-info`);
        const data = await response.json();
        
        if (data.status === 'ok' && data.data) {
            const paymentInfo = data.data;
            populateRefundModal(paymentInfo);
            const modal = new bootstrap.Modal(document.getElementById('refundModal'));
            modal.show();
        } else {
            showToast('Không thể lấy thông tin thanh toán', 'danger');
        }
    } catch (error) {
        console.error('Error fetching payment info:', error);
        showToast('Lỗi khi lấy thông tin thanh toán', 'danger');
    }
}

/**
 * Điền thông tin vào modal hoàn tiền
 */
function populateRefundModal(paymentInfo) {
    // Hiển thị thông tin thanh toán
    document.getElementById('paymentInfo').innerHTML = `
        <div class="alert alert-info">
            <strong>Thông tin thanh toán:</strong><br>
            Phương thức: ${getPaymentTypeVN(paymentInfo.paymentType)}<br>
            Số tiền: ${formatCurrency(paymentInfo.amount)}<br>
            Trạng thái: <span class="badge bg-success">${getPaymentStatusVN(paymentInfo.paymentStatus)}</span>
        </div>
    `;
}

/**
 * Xử lý xác nhận hoàn tiền
 */
async function handleRefundSubmit() {
    try {
        console.log('Confirming refund for order:', window.orderId);
        
        const response = await fetch(`/api/admin/orders/${window.orderId}/refund`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                refundAmount: 0, // Không cần số tiền cụ thể
                reason: 'Đã hoàn tiền cho khách hàng',
                note: 'Xác nhận hoàn tiền thành công'
            })
        });
        
        console.log('Response status:', response.status);
        
        const data = await response.json();
        console.log('Response data:', data);
        
        if (data.status === 'ok') {
            showToast('Xác nhận hoàn tiền thành công', 'success');
            // Đóng modal
            bootstrap.Modal.getInstance(document.getElementById('refundModal')).hide();
            // Refresh trang để cập nhật thông tin
            location.reload();
        } else {
            showToast(data.message || 'Xác nhận hoàn tiền thất bại', 'danger');
        }
    } catch (error) {
        console.error('Error confirming refund:', error);
        showToast('Lỗi khi xác nhận hoàn tiền', 'danger');
    }
}

// === REFUND MODAL FUNCTIONS ===

// Function để test nút hoàn tiền (tạm thời) - ĐÃ XÓA
// Nút hoàn tiền giờ chỉ hiển thị khi đáp ứng đủ điều kiện

/**
 * Lấy class CSS cho badge trạng thái
 */
function getStatusBadgeClass(status) {
    switch (status) {
        case 'pending':
            return 'bg-warning';
        case 'confirmed':
            return 'bg-info';
        case 'preparing':
            return 'bg-primary';
        case 'shipping':
            return 'bg-primary';
        case 'delivered':
            return 'bg-success';
        case 'cancelled':
            return 'bg-danger';
        case 'delivery_failed':
            return 'bg-danger';
        case 'return_requested':
            return 'bg-warning';
        case 'returned':
            return 'bg-secondary';
        default:
            return 'bg-secondary';
    }
}

/**
 * Hiển thị toast message
 */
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
    
    // Hiển thị toast
    const toastElement = toastContainer.lastElementChild;
    const toast = new bootstrap.Toast(toastElement);
    toast.show();
    
    // Tự động ẩn sau 3 giây
    setTimeout(() => {
        toast.hide();
        toastElement.remove();
    }, 3000);
}

/**
 * Tạo toast container nếu chưa có
 */
function createToastContainer() {
    const container = document.createElement('div');
    container.id = 'toastContainer';
    container.className = 'toast-container position-fixed top-0 end-0 p-3';
    container.style.zIndex = '9999';
    document.body.appendChild(container);
    return container;
}

// Lấy class CSS cho status badge
function getStatusBadgeClass(status) {
    switch (status) {
        case 'pending': return 'bg-warning';
        case 'confirmed': return 'bg-info';
        case 'preparing': return 'bg-primary';
        case 'shipping': return 'bg-primary';
        case 'delivered': return 'bg-success';
        case 'delivery_failed': return 'bg-danger';
        case 'return_requested': return 'bg-warning';
        case 'returned': return 'bg-secondary';
        case 'cancelled': return 'bg-danger';
        default: return 'bg-secondary';
    }
}

