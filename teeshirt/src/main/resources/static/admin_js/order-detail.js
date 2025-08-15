
let currentOrderStatus = null;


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
    
    'cho-xac-nhan': 'pending',
    'da-xac-nhan': 'confirmed',
    'dang-chuan-bi-hang': 'preparing',
    'dang-giao-hang': 'shipping',
    'da-giao-hang': 'delivered',
    'giao-hang-that-bai': 'delivery_failed',
    'da-huy': 'cancelled',
    'hoan-tra': 'returned'
};


const STATUS_TRANSITIONS = {
    'pending': ['confirmed', 'cancelled'],
    'confirmed': ['preparing', 'cancelled'],
    'preparing': ['shipping', 'cancelled'],
    'shipping': ['delivered', 'delivery_failed', 'cancelled'],
    'delivered': [], 
    'delivery_failed': ['shipping', 'return_requested'], 
    'return_requested': ['returned'],
    'returned': [], 
    'cancelled': [] 
};


function getAvailableNextStatuses(currentStatus) {
    
    const mappedStatus = STATUS_MAPPING[currentStatus] || currentStatus;
    
    const availableStatuses = STATUS_TRANSITIONS[mappedStatus] || [];
    
    return availableStatuses;
}


function updateNextStepButton(currentStatus) {
    

    const nextStepBtn = document.getElementById('nextStepBtn');
    const nextStepText = document.getElementById('nextStepText');

    if (!nextStepBtn || !nextStepText) {
        console.error('Next step button elements not found');
        
        
        return;
    }

    const availableNextStatuses = getAvailableNextStatuses(currentStatus);
    

    if (availableNextStatuses.length === 0) {
        
        nextStepBtn.style.display = 'none';
        
        return;
    }

    
    if (currentStatus === 'shipping') {
        
        nextStepBtn.style.display = 'inline-block';
        nextStepText.textContent = 'Giao hàng thành công';
        
        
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
        
        
        nextStepBtn.onclick = function() {
            
            updateOrderStatusTo('delivered');
        };
    } else if (currentStatus === 'delivery_failed') {
        
        nextStepBtn.style.display = 'none'; 
        
        
        let returnRequestBtn = document.getElementById('returnRequestBtn');
        if (!returnRequestBtn) {
            returnRequestBtn = document.createElement('button');
            returnRequestBtn.id = 'returnRequestBtn';
            returnRequestBtn.className = 'btn btn-warning ms-2';
            returnRequestBtn.innerHTML = '<i class="fas fa-undo me-1"></i>Yêu cầu hoàn trả';
            returnRequestBtn.onclick = function() {
                openReturnRequestModal();
            };
            
            const buttonContainer = document.querySelector('.btn-group') || nextStepBtn.parentNode;
            buttonContainer.appendChild(returnRequestBtn);
        }
        returnRequestBtn.style.display = 'inline-block';
        
        
        checkAndShowRefundButton();
        
        
        hideUnnecessaryButtons();
    } else {
        
        nextStepBtn.style.display = 'inline-block';
        const nextStatus = availableNextStatuses[0];
        const nextStatusObj = ORDER_STATUSES.find(s => s.key === nextStatus);

        
        
        
        

        if (nextStatusObj) {
            
            const currentStatusObj = ORDER_STATUSES.find(s => s.key === currentStatus);
            if (currentStatusObj && currentStatusObj.nextLabel) {
                nextStepText.textContent = currentStatusObj.nextLabel;
            } else {
                nextStepText.textContent = `Chuyển sang ${nextStatusObj.label}`;
            }
            
            
            
            nextStepBtn.onclick = function() {
                
                
                
                if (confirm(`Bạn có chắc muốn ${nextStepText.textContent.toLowerCase()}?`)) {
                    updateOrderStatusTo(nextStatus);
                }
            };
            
            
        } else {
            nextStepText.textContent = `Chuyển sang ${nextStatus}`;
            
            
            nextStepBtn.onclick = function() {
                
                if (confirm(`Bạn có chắc muốn chuyển trạng thái sang "${nextStatus}"?`)) {
                    updateOrderStatusTo(nextStatus);
                }
            };
        }
        
        
        let deliveryFailedBtnToHide2 = document.getElementById('deliveryFailedBtn');
        if (deliveryFailedBtnToHide2) {
            deliveryFailedBtnToHide2.style.display = 'none';
        }
        
        
        let returnRequestBtnToHide3 = document.getElementById('returnRequestBtn');
        if (returnRequestBtnToHide3) {
            returnRequestBtnToHide3.style.display = 'none';
        }
    }

    
    const cancelOrderBtn = document.getElementById('cancelOrderBtn');
    
    if (cancelOrderBtn) {
        
        
        const canCancelStatuses = ['pending', 'confirmed', 'preparing'];
        
        
        

        if (canCancelStatuses.includes(currentStatus)) {
            cancelOrderBtn.style.display = 'inline-block';
            
        } else {
            cancelOrderBtn.style.display = 'none';
            
        }
    } else {
        console.error('Cancel button not found in DOM');
    }
}


let isUpdatingStatus = false;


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
            
            currentOrderStatus = nextStatus;
                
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


let isUpdatingNote = false;


async function updateOrderNote() {
    
    if (isUpdatingNote) {
        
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

    
    isUpdatingNote = true;

    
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
            
            const modal = bootstrap.Modal.getInstance(document.getElementById('noteModal'));
            if (modal) {
                modal.hide();
            }
            
            setTimeout(() => {
                location.reload();
            }, 1000);
        } else {
            showToast(result.message || 'Cập nhật ghi chú thất bại!', 'error');
            
            if (saveNoteBtn) {
                saveNoteBtn.disabled = false;
                saveNoteBtn.innerHTML = 'Lưu ghi chú';
            }
        }
    } catch (error) {
        console.error('Error updating order note:', error);
        showToast('Lỗi khi cập nhật ghi chú!', 'error');
        
        if (saveNoteBtn) {
            saveNoteBtn.disabled = false;
            saveNoteBtn.innerHTML = 'Lưu ghi chú';
        }
    } finally {
        
        isUpdatingNote = false;
    }
}


function getStatusLabel(statusKey) {
    const statusObj = ORDER_STATUSES.find(s => s.key === statusKey);
    return statusObj ? statusObj.label : statusKey;
}




function showToast(message, type = 'info') {
    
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

    
    const toasts = toastContainer.querySelectorAll('.toast');
    const lastToast = toasts[toasts.length - 1];

    const bsToast = new bootstrap.Toast(lastToast);
    bsToast.show();

    
    lastToast.addEventListener('hidden.bs.toast', () => {
        lastToast.remove();
    });
}


function createToastContainer() {
    const container = document.createElement('div');
    container.id = 'toastContainer';
    container.className = 'toast-container position-fixed top-0 end-0 p-3';
    container.style.zIndex = '9999';
    document.body.appendChild(container);
    return container;
}


document.addEventListener('DOMContentLoaded', function () {
    

    
    const orderIdElement = document.querySelector('[data-order-id]');
    if (orderIdElement) {
        window.orderId = orderIdElement.dataset.orderId;
        
    } else {
        
        const pathParts = window.location.pathname.split('/');
        const orderIdFromUrl = pathParts[pathParts.length - 1];
        if (orderIdFromUrl && !isNaN(orderIdFromUrl)) {
            window.orderId = orderIdFromUrl;
            
        } else {
            console.error('Order ID not found in URL or data attribute');
            return;
        }
    }

    
    const statusElement = document.querySelector('[data-current-status]');
    
    if (statusElement) {
        currentOrderStatus = statusElement.dataset.currentStatus;
        window.currentOrderStatus = currentOrderStatus;
        
        
        updateNextStepButton(currentOrderStatus);
    } else {
        console.error('Status element not found');
        
        currentOrderStatus = 'pending'; 
        
        updateNextStepButton(currentOrderStatus);
        
        
        getOrderStatusFromAPI();
    }

    
    setupEventListeners();

    
    loadOrderTimeline();
});

/**
 * Thiết lập các event listeners
 */
function setupEventListeners() {
    
    const historyBtn = document.getElementById('historyBtn');
    if (historyBtn) {
        historyBtn.addEventListener('click', function() {
            openHistoryModal();
        });
    }
    
    
    const addNoteBtn = document.getElementById('addNoteBtn');
    if (addNoteBtn) {
        addNoteBtn.addEventListener('click', function() {
            openNoteModal();
        });
    }
    
    
    const saveNoteBtn = document.getElementById('saveNoteBtn');
    if (saveNoteBtn) {
        saveNoteBtn.addEventListener('click', function() {
            saveOrderNote();
        });
    }
    
    
    const cancelOrderBtn = document.getElementById('cancelOrderBtn');
    if (cancelOrderBtn) {
        cancelOrderBtn.addEventListener('click', function() {
            openCancelOrderModal();
        });
    }
    
    
    const confirmCancelBtn = document.getElementById('confirmCancelBtn');
    if (confirmCancelBtn) {
        confirmCancelBtn.addEventListener('click', function() {
            confirmCancelOrder();
        });
    }
    
    
    
    
    const confirmDeliveryFailureBtn = document.getElementById('confirmDeliveryFailureBtn');
    if (confirmDeliveryFailureBtn) {
        confirmDeliveryFailureBtn.addEventListener('click', function() {
            handleDeliveryFailureSubmit();
        });
    }
    
    
    const confirmRefundBtn = document.getElementById('confirmRefundBtn');
    if (confirmRefundBtn) {
        confirmRefundBtn.addEventListener('click', function() {
            handleRefundSubmit();
        });
    }
    
    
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
        
        
        
        loadOrderStatusHistory();
        
        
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
        
        
        const response = await fetch(`/api/admin/orders/${window.orderId}/status-history`);
        const data = await response.json();
        
        if (data.status === 'ok' && data.data) {
            const statusHistory = data.data;
            
            
            
            displayStatusHistory(statusHistory);
        } else {
            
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
    
    
    statusHistory.forEach((status, index) => {
        const row = document.createElement('tr');
        
        
        const createdAt = new Date(status.createdAt);
        const timeString = createdAt.toLocaleString('vi-VN');
        
        
        const statusDisplay = getOrderStatusVN(status.statusName);
        const statusClass = getStatusBadgeClass(status.statusName);
        
        
        const updatedBy = status.updatedBy || 'Hệ thống';
        
        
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
    
    
}

/**
 * Mở modal ghi chú và load ghi chú hiện tại
 */
function openNoteModal() {
    try {
        
        
        
        loadCurrentOrderNote();
        
        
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
            
            
            const currentNoteText = document.getElementById('currentNoteText');
            if (currentNoteText) {
                currentNoteText.innerHTML = currentNote.replace(/\n/g, '<br>');
            }
            
            
            const currentNoteDisplay = document.getElementById('currentNoteDisplay');
            if (currentNoteDisplay) {
                if (order.note && order.note.trim() !== '') {
                    currentNoteDisplay.style.display = 'block';
                } else {
                    currentNoteDisplay.style.display = 'none';
                }
            }
            
            
        }
    } catch (error) {
        console.error('Error loading current note:', error);
        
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
            
            
            const modal = bootstrap.Modal.getInstance(document.getElementById('noteModal'));
            modal.hide();
            
            
            document.getElementById('orderNote').value = '';
            
            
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
        
        returnToInventoryCheckbox.checked = false;
        returnToInventoryCheckbox.disabled = true;
    } else {
        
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
            
            bootstrap.Modal.getInstance(document.getElementById('deliveryFailureModal')).hide();
            
            location.reload();
        } else {
            showToast(data.message || 'Xử lý giao hàng thất bại thất bại', 'danger');
        }
    } catch (error) {
        console.error('Error handling delivery failure:', error);
        showToast('Lỗi khi xử lý giao hàng thất bại', 'danger');
    }
}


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
            
                updateNextStepButton(currentOrderStatus);
        } else {
            console.error('Failed to get order status from API:', data);
        }
    } catch (error) {
        console.error('Error fetching order status:', error);
    }
}


async function loadOrderTimeline() {
    if (!window.orderId) {
        console.error('No order ID available for timeline');
        return;
    }

    try {
        const response = await fetch(`/api/admin/orders/${window.orderId}/status-history`);
        const data = await response.json();

            if (data.status === 'ok' && data.data) {
        
        renderOrderTimeline(data.data);
        } else {
        console.error('Failed to load order timeline:', data);
        }
    } catch (error) {
        console.error('Error loading order timeline:', error);
    }
}


function renderOrderTimeline(timelineData) {
    const timelineContainer = document.getElementById('orderTimeline');
    if (!timelineContainer) {
        
        return;
    }

    if (!timelineData || timelineData.length === 0) {
        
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
    
    
    return statusIndex < currentIndex;
}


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


function initializeEventListeners() {
    
    const nextStepBtn = document.getElementById('nextStepBtn');
    if (nextStepBtn) {
        
        nextStepBtn.removeEventListener('click', updateOrderStatusNext);
        
    }


    
    const saveNoteBtn = document.getElementById('saveNoteBtn');
    if (saveNoteBtn) {
        
        saveNoteBtn.removeEventListener('click', updateOrderNote);
        saveNoteBtn.addEventListener('click', updateOrderNote);
    }

    
    const confirmCancelBtn = document.getElementById('confirmCancelBtn');
    if (confirmCancelBtn) {
        
        confirmCancelBtn.removeEventListener('click', confirmCancelOrder);
        confirmCancelBtn.addEventListener('click', confirmCancelOrder);
    }
    const noteModal = document.getElementById('noteModal');
    if (noteModal) {
        noteModal.addEventListener('show.bs.modal', loadOrderDetail);
    }
}


let isCancellingOrder = false;




function openCancelOrderModal() {
    if (!window.orderId) {
        showToast('Không tìm thấy ID đơn hàng!', 'error');
        return;
    }

    
    
    const canCancelStatuses = ['pending', 'pending_payment'];
    if (!canCancelStatuses.includes(currentOrderStatus)) {
        showToast('Không thể hủy đơn hàng ở trạng thái hiện tại!', 'warning');
        return;
    }

    
    const cancelReasonTextarea = document.getElementById('cancelReason');
    if (cancelReasonTextarea) {
        cancelReasonTextarea.value = '';
    }

    
    const modal = new bootstrap.Modal(document.getElementById('cancelOrderModal'));
    modal.show();
}


async function confirmCancelOrder() {
    
    if (isCancellingOrder) {
        
        return;
    }

    if (!window.orderId) {
        showToast('Không tìm thấy ID đơn hàng!', 'error');
        return;
    }

    
    const cancelReason = document.getElementById('cancelReason').value.trim();
    if (!cancelReason) {
        showToast('Vui lòng nhập lý do hủy đơn hàng!', 'warning');
        return;
    }

    
    isCancellingOrder = true;

    
    const confirmCancelBtn = document.getElementById('confirmCancelBtn');
    if (confirmCancelBtn) {
        confirmCancelBtn.disabled = true;
        confirmCancelBtn.innerHTML = '<i class="fas fa-spinner fa-spin me-1"></i>Đang hủy...';
    }

    try {
        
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
            
            const modal = bootstrap.Modal.getInstance(document.getElementById('cancelOrderModal'));
            if (modal) {
                modal.hide();
            }
            
            currentOrderStatus = 'cancelled';
            updateNextStepButton(currentOrderStatus);
            
            setTimeout(() => {
                location.reload();
            }, 1000);
        } else {
            showToast(result.message || 'Hủy đơn hàng thất bại!', 'error');
            
            if (confirmCancelBtn) {
                confirmCancelBtn.disabled = false;
                confirmCancelBtn.innerHTML = '<i class="fas fa-times me-1"></i> Xác nhận hủy';
            }
        }
    } catch (error) {
        console.error('Error cancelling order:', error);
        showToast('Lỗi khi hủy đơn hàng!', 'error');
        
        if (confirmCancelBtn) {
            confirmCancelBtn.disabled = false;
            confirmCancelBtn.innerHTML = '<i class="fas fa-times me-1"></i> Xác nhận hủy';
        }
    } finally {
        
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
        
        document.getElementById('orderNote').value = '';
    }
}


function openDeliveryFailedModal() {
    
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
        
        
        setupDeliveryFailedModalEvents();
        
        
        const confirmBtn = modal.querySelector('#confirmDeliveryFailedBtn');
        if (confirmBtn) {
            confirmBtn.addEventListener('click', confirmDeliveryFailed);
        }
    }
    
    
    const bootstrapModal = new bootstrap.Modal(modal);
    bootstrapModal.show();
}


function setupDeliveryFailedModalEvents() {
    const modal = document.getElementById('deliveryFailedModal');
    
    
    const failureNote = document.getElementById('failureNote');
    const charCount = document.getElementById('charCount');
    
    if (failureNote && charCount) {
        failureNote.addEventListener('input', function() {
            charCount.textContent = this.value.length;
        });
    }
    
    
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


async function checkAndUpdateRetryOption(retryDeliveryOption) {
    try {
        
        const orderInfo = await getOrderInfo();
        if (!orderInfo) {
            console.warn('Không thể lấy thông tin đơn hàng để kiểm tra số lần giao thất bại');
            return;
        }
        
        
        const deliveryFailedCount = await countDeliveryFailedAttempts(orderInfo.orderId);
        
        if (deliveryFailedCount >= 2) {
            
            if (retryDeliveryOption) {
                retryDeliveryOption.style.display = 'none';
                
                
                const returnToWarehouseRadio = document.querySelector('input[name="nextAction"][value="return_to_warehouse"]');
                if (returnToWarehouseRadio && returnToWarehouseRadio.closest('.form-check').style.display !== 'none') {
                    returnToWarehouseRadio.checked = true;
                }
            }
            
            
            showDeliveryFailedWarning();
            
        } else {
            
            if (retryDeliveryOption) {
                retryDeliveryOption.style.display = 'block';
            }
        }
        
    } catch (error) {
        console.error('Error checking delivery failed attempts:', error);
        
        if (retryDeliveryOption) {
            retryDeliveryOption.style.display = 'block';
        }
    }
}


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


function showDeliveryFailedWarning() {
    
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
        
        
        const modalBody = document.querySelector('#deliveryFailedModal .modal-body');
        if (modalBody) {
            modalBody.appendChild(warningDiv);
        }
    }
    
    warningDiv.style.display = 'block';
}


async function confirmDeliveryFailed() {
    const selectedReason = document.querySelector('input[name="deliveryFailedReason"]:checked');
    const failureNote = document.getElementById('failureNote').value.trim();
    
    if (!selectedReason) {
        showToast('Vui lòng chọn lý do giao hàng thất bại!', 'warning');
        return;
    }
    
    try {
        
        const confirmBtn = document.getElementById('confirmDeliveryFailedBtn');
        if (confirmBtn) {
            confirmBtn.disabled = true;
            confirmBtn.innerHTML = '<i class="fas fa-spinner fa-spin me-1"></i>Đang xử lý...';
        }
        
        
        const reasonText = selectedReason.value;
        const note = failureNote ? ` - ${failureNote}` : '';
        const currentTime = new Date().toLocaleString('vi-VN');
        const evidence = `Xác nhận bởi: Admin lúc ${currentTime}`;
        
        const detailedNote = `GIAO HÀNG THẤT BẠI - Lý do: ${reasonText}${note} - ${evidence}`;
        
        
        await updateOrderStatusTo('delivery_failed', detailedNote);
        
        
        const modal = bootstrap.Modal.getInstance(document.getElementById('deliveryFailedModal'));
        if (modal) {
            modal.hide();
        }
        
        
        showToast('Đã cập nhật trạng thái giao hàng thất bại thành công!', 'success');
        
        
        setTimeout(() => {
            location.reload();
        }, 1000);
        
    } catch (error) {
        console.error('Error updating to delivery failed:', error);
        showToast('Lỗi khi cập nhật trạng thái!', 'error');
        
        
        if (confirmBtn) {
            confirmBtn.disabled = false;
            confirmBtn.innerHTML = '<i class="fas fa-check me-1"></i>Xác nhận & Xử lý';
        }
    }
}













function getCurrentAdminUser() {
    
    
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


async function retryDelivery() {
    let deliveryFailedBtn = null;
    
    try {
        
        deliveryFailedBtn = document.getElementById('deliveryFailedBtn');
        if (deliveryFailedBtn) {
            deliveryFailedBtn.disabled = true;
            deliveryFailedBtn.innerHTML = '<i class="fas fa-spinner fa-spin me-1"></i>Đang xử lý...';
        }
        
        
        const retryNote = 'THỬ GIAO LẠI - Đơn hàng được thử giao lại sau khi giao thất bại';
        await updateOrderStatusTo('shipping', retryNote);
        
        showToast('Đã chuyển đơn hàng về trạng thái "Đang giao hàng" để thử giao lại!', 'success');
        
        
        updateOrderStatusDisplay('shipping');
        
    } catch (error) {
        console.error('Error retrying delivery:', error);
        showToast('Lỗi khi thử giao lại!', 'error');
        
        
        if (deliveryFailedBtn) {
            deliveryFailedBtn.disabled = false;
            deliveryFailedBtn.innerHTML = '<i class="fas fa-times me-1"></i>Giao hàng thất bại';
        }
    }
}


function openReturnRequestModal() {
    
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
        
        
        const returnReasonInput = document.getElementById('returnRequestReason');
        const returnCharCount = document.getElementById('returnCharCount');
        
        if (returnReasonInput && returnCharCount) {
            returnReasonInput.addEventListener('input', function() {
                returnCharCount.textContent = this.value.length;
            });
        }
    }
    
    
    const bootstrapModal = new bootstrap.Modal(modal);
    bootstrapModal.show();
}


async function confirmReturnRequest() {
    const reason = document.getElementById('returnRequestReason').value.trim();
    
    if (!reason) {
        showToast('Vui lòng nhập lý do yêu cầu hoàn trả!', 'warning');
        return;
    }
    
    try {
        
        const confirmBtn = document.getElementById('confirmReturnRequestBtn');
        if (confirmBtn) {
            confirmBtn.disabled = true;
            confirmBtn.innerHTML = '<i class="fas fa-spinner fa-spin me-1"></i>Đang xử lý...';
        }
        
        
        const returnNote = `YÊU CẦU HOÀN TRẢ - Lý do: ${reason}`;
        await updateOrderStatusTo('return_requested', returnNote);
        
        
        const modal = bootstrap.Modal.getInstance(document.getElementById('returnRequestModal'));
        if (modal) {
            modal.hide();
        }
        
        showToast('Đã chuyển đơn hàng sang trạng thái "Yêu cầu hoàn trả"!', 'success');
        
    } catch (error) {
        console.error('Error updating to return requested:', error);
        showToast('Lỗi khi cập nhật trạng thái!', 'error');
        
        
        if (confirmBtn) {
            confirmBtn.disabled = false;
            confirmBtn.innerHTML = '<i class="fas fa-check me-1"></i>Xác nhận';
        }
    }
}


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
            
            currentOrderStatus = targetStatus;
            updateNextStepButton(currentOrderStatus);
            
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
        
        
        
        
        
        if (window.currentOrderStatus !== 'delivery_failed') {
            
            hideRefundButton();
            return;
        }
        
        const response = await fetch(`/api/admin/orders/${window.orderId}/payment-info`);
        const data = await response.json();
        
        
        
        if (data.status === 'ok' && data.data) {
            const paymentInfo = data.data;
            
            
            
            
            
            
            
            const isDeliveryFailed = window.currentOrderStatus === 'delivery_failed';
            const isVNPayCompleted = paymentInfo.paymentType === 'VNPAY' && paymentInfo.paymentStatus === 'completed';
            const isNotCOD = paymentInfo.paymentType !== 'COD';
            
            
            
            
            
            
            if (isDeliveryFailed && isVNPayCompleted && isNotCOD) {
                
                showRefundButton();
            } else {
                
                if (!isDeliveryFailed) 
                if (!isVNPayCompleted) 
                if (!isNotCOD) 
                hideRefundButton();
            }
        } else {
            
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
        
    }
}

/**
 * Ẩn các nút không cần thiết
 */
function hideUnnecessaryButtons() {
    
    let deliveryFailedBtn = document.getElementById('deliveryFailedBtn');
    if (deliveryFailedBtn) {
        deliveryFailedBtn.style.display = 'none';
    }
    
    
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
        
        
        const response = await fetch(`/api/admin/orders/${window.orderId}/refund`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                refundAmount: 0, 
                reason: 'Đã hoàn tiền cho khách hàng',
                note: 'Xác nhận hoàn tiền thành công'
            })
        });
        
        
        
        const data = await response.json();
        
        
        if (data.status === 'ok') {
            showToast('Xác nhận hoàn tiền thành công', 'success');
            
            bootstrap.Modal.getInstance(document.getElementById('refundModal')).hide();
            
            location.reload();
        } else {
            showToast(data.message || 'Xác nhận hoàn tiền thất bại', 'danger');
        }
    } catch (error) {
        console.error('Error confirming refund:', error);
        showToast('Lỗi khi xác nhận hoàn tiền', 'danger');
    }
}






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
    
    
    const toastElement = toastContainer.lastElementChild;
    const toast = new bootstrap.Toast(toastElement);
    toast.show();
    
    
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

