let currentPage = 0;
let pageSize = 10;
let totalPages = 1;
let currentKeyword = '';
let currentStatus = '';
let currentOrderType = '';
let currentDate = '';
let ordersData = [];

window.onload = function () {
    bindFilterEvents();
    loadOrders();
};

function bindFilterEvents() {
    document.getElementById('searchKeyword').onkeyup = debounce(applyFilters, 400);
    document.getElementById('filterStatus').onchange = applyFilters;
    document.getElementById('filterSource').onchange = applyFilters;
    document.getElementById('filterDate').onchange = applyFilters;
    document.getElementById('filterForm').onsubmit = e => { e.preventDefault(); applyFilters(); };
    document.querySelector('.btn-primary')?.addEventListener('click', applyFilters);
    document.querySelector('.btn-secondary')?.addEventListener('click', resetFilters);
    document.getElementById('statusDropdown')?.addEventListener('click', (e) => {
        if (e.target.tagName === 'A') {
            const status = e.target.getAttribute('data-status');
            document.getElementById('filterStatus').value = status === 'all' ? '' : status;
            applyFilters();
        }
    });
}

function debounce(fn, delay) {
    let timeout;
    return function (...args) {
        clearTimeout(timeout);
        timeout = setTimeout(() => fn.apply(this, args), delay);
    };
}

// New Workflow Status System
const ORDER_STATUSES = {
    pending: {
        label: 'Chờ xác nhận',
        color: 'badge-pending',
        canTransitionTo: ['confirmed', 'cancelled'], // Changed: pending -> confirmed
        description: 'Đơn hàng mới, chờ xác nhận thanh toán hoặc tồn kho'
    },
    confirmed: {
        label: 'Đã xác nhận',
        color: 'badge-confirmed',
        canTransitionTo: ['preparing', 'cancelled'], // Changed: confirmed -> preparing
        description: 'Đơn hàng đã được xác nhận, chuyển sang chuẩn bị hàng'
    },
    preparing: {
        label: 'Đang chuẩn bị',
        color: 'badge-preparing',
        canTransitionTo: ['shipping', 'cancelled'], // Changed: preparing -> shipping
        description: 'Đang chuẩn bị hàng và sẵn sàng giao'
    },
    shipping: {
        label: 'Đang giao hàng',
        color: 'badge-shipping',
        canTransitionTo: ['delivered', 'delivery_failed', 'cancelled'],
        description: 'Đơn hàng đang được giao đến khách hàng'
    },
    delivered: {
        label: 'Đã giao hàng',
        color: 'badge-delivered',
        canTransitionTo: ['return_requested'],
        description: 'Đơn hàng đã được giao thành công'
    },
    delivery_failed: {
        label: 'Giao hàng thất bại',
        color: 'badge-delivery_failed',
        canTransitionTo: ['shipping'], // Can retry delivery
        description: 'Giao hàng thất bại, có thể thử giao lại'
    },
    return_requested: {
        label: 'Yêu cầu hoàn trả',
        color: 'badge-return-requested',
        canTransitionTo: ['returned'],
        description: 'Khách hàng yêu cầu hoàn trả hàng'
    },
    returned: {
        label: 'Đã hoàn trả',
        color: 'badge-returned',
        canTransitionTo: [],
        description: 'Đơn hàng đã được hoàn trả thành công'
    },
    cancelled: {
        label: 'Đã huỷ',
        color: 'badge-cancelled',
        canTransitionTo: [],
        description: 'Đơn hàng đã bị huỷ'
    }
};

// Legacy status mapping for backward compatibility
const statusMap = {
    'cho-xac-nhan': 'pending',
    'da-xac-nhan': 'confirmed',
    'dang-chuan-bi-hang': 'preparing',
    'dang-giao-hang': 'shipping',
    'da-giao-hang': 'delivered',
    'giao-hang-that-bai': 'delivery_failed',
    'da-huy': 'cancelled',
    'hoan-tra': 'returned'
};

function applyFilters() {
    currentKeyword = document.getElementById('searchKeyword').value.trim();
    let statusVN = document.getElementById('filterStatus').value;
    currentStatus = statusMap[statusVN] || statusVN; // chuyển sang tiếng Anh nếu có
    currentOrderType = document.getElementById('filterSource').value;
    currentDate = document.getElementById('filterDate').value;
    currentPage = 0;
    
    // Show active filters
    showActiveFilters();
    
    loadOrders();
}

function showActiveFilters() {
    const activeFilters = [];
    if (currentKeyword) activeFilters.push(`Tìm kiếm: "${currentKeyword}"`);
    if (currentStatus) {
        const statusVN = Object.keys(statusMap).find(key => statusMap[key] === currentStatus);
        activeFilters.push(`Trạng thái: ${statusVN || currentStatus}`);
    }
    if (currentOrderType) {
        const orderTypeVN = currentOrderType === 'online' ? 'Online' : 'Tại quầy';
        activeFilters.push(`Loại đơn: ${orderTypeVN}`);
    }
    if (currentDate) activeFilters.push(`Ngày: ${currentDate}`);
    
    // You can add a visual indicator of active filters here
    console.log('Active filters:', activeFilters);
}

function resetFilters() {
    document.getElementById('filterForm').reset();
    currentKeyword = '';
    currentStatus = '';
    currentOrderType = '';
    currentDate = '';
    currentPage = 0;
    loadOrders();
}

function formatDateForAPI(dateString) {
    if (!dateString) return null;
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return null;
    return date.toISOString().split('T')[0]; // Format: yyyy-MM-dd
}

async function loadOrders() {
    showTableLoading(true);
    let url = `/api/admin/orders?page=${currentPage}&size=${pageSize}`;
    if (currentKeyword) url += `&keyword=${encodeURIComponent(currentKeyword)}`;
    if (currentStatus) url += `&status=${encodeURIComponent(currentStatus)}`;
    if (currentOrderType) url += `&orderType=${encodeURIComponent(currentOrderType)}`;
    if (currentDate) {
        const formattedDate = formatDateForAPI(currentDate);
        if (formattedDate) {
            url += `&createdDate=${formattedDate}`;
        }
    }

    console.log('Loading orders with URL:', url);
    
    try {
        const res = await fetch(url);
        const data = await res.json();
        if (data.status === 'ok' && data.data) {
            // data.data is a Page object with content and pagination info
            ordersData = data.data.content || data.data;
            renderOrders(ordersData);
            renderPagination(data.data);
        } else {
            ordersData = [];
            renderOrders([]);
            renderPagination({ totalPages: 1, number: 0 });
        }
    } catch (e) {
        console.log('Error loading orders:', e);
        ordersData = [];
        renderOrders([]);
        renderPagination({ totalPages: 1, number: 0 });
        showToast('Lỗi kết nối server', 'danger');
    } finally {
        showTableLoading(false);
    }
}

function renderOrders(orders) {
    const tbody = document.getElementById('orderTablex');
    tbody.innerHTML = '';
    if (!orders.length) {
        tbody.innerHTML = `<tr><td colspan="8" class="text-center">Không có đơn hàng nào</td></tr>`;
        return;
    }
    orders.forEach((order, idx) => {
        const statusVN = getOrderStatusVN(order.status);
        const orderTypeVN = getOrderTypeVN(order.orderType);
        
        const customerName = order.shippingAddress?.name || order.customerName || 'Khách lẻ';
        const customerPhone = order.shippingAddress?.phone || order.customerPhone || '';
        
        // Format date properly
        const createdAt = formatDateTime(order.createdAt);
        const total = formatCurrency(order.finalAmount);
        
        // Thông tin thanh toán
        const paymentInfo = order.paymentType ? `
            <div class="mt-1">
                <small class="text-muted">
                    <i class="fas fa-credit-card me-1"></i>
                    ${getPaymentTypeVN(order.paymentType)}
                </small>
                <br>
                <span class="badge bg-${getPaymentStatusColor(order.paymentStatus || 'pending')}">
                    ${getPaymentStatusVN(order.paymentStatus || 'pending')}
                </span>
            </div>
        ` : '';
        
        tbody.innerHTML += `
            <tr>
                <td>${idx + 1 + currentPage * pageSize}</td>
                <td><strong>${order.orderId}</strong></td>
                <td>
                    <div><strong>${customerName}</strong></div>
                    ${customerPhone ? `<small class="text-muted">${customerPhone}</small>` : ''}
                </td>
                <td>
                    <span class="badge bg-${getStatusColor(order.status)}">${statusVN}</span>
                </td>
                <td>${createdAt}</td>
                <td>
                    <span class="badge bg-${order.orderType === 'online' ? 'info' : 'secondary'}">${orderTypeVN}</span>
                    ${paymentInfo}
                </td>
                <td><strong>${total}</strong></td>
                <td>
                    <div class="btn-group" role="group">
                        <button class="btn btn-sm btn-primary" onclick="goToOrderDetail(${order.orderId})" title="Xem chi tiết nhanh">
                            <i class="fa-solid fa-eye"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    });
}

// Sử dụng functions từ order-utils.js

// Permission Helper Functions
function canAdminCancelOrder(status) {
    return ['pending', 'preparing', 'confirmed', 'shipping'].includes(status);
}

function canAdminUpdateStatus(status) {
    return ['pending', 'preparing', 'confirmed', 'shipping'].includes(status);
}

function getAvailableStatusTransitions(currentStatus) {
    return ORDER_STATUSES[currentStatus]?.canTransitionTo || [];
}

function renderPagination(pageData) {
    // Handle both Page object and simple pagination data
    if (pageData.content) {
        // Page object from Spring Data
        totalPages = pageData.totalPages || 1;
        currentPage = pageData.number || 0;
    } else {
        // Simple pagination data
        totalPages = pageData.totalPages || 1;
        currentPage = pageData.number || 0;
    }
    
    const pagination = document.getElementById('pagination');
    pagination.innerHTML = '';
    
    // Previous button
    pagination.innerHTML += `<li class="page-item ${currentPage === 0 ? 'disabled' : ''}"><a class="page-link" href="#" onclick="gotoPage(${currentPage - 1})">Trước</a></li>`;
    
    // Page numbers
    for (let i = 0; i < totalPages; i++) {
        pagination.innerHTML += `<li class="page-item ${i === currentPage ? 'active' : ''}"><a class="page-link" href="#" onclick="gotoPage(${i})">${i + 1}</a></li>`;
    }
    
    // Next button
    pagination.innerHTML += `<li class="page-item ${currentPage === totalPages - 1 ? 'disabled' : ''}"><a class="page-link" href="#" onclick="gotoPage(${currentPage + 1})">Sau</a></li>`;
}

function gotoPage(page) {
    if (page < 0 || page >= totalPages) return;
    currentPage = page;
    loadOrders();
}

async function openOrderDetail(orderId) {
    try {
        const response = await fetch(`/api/admin/order/${orderId}/detail`);
        const data = await response.json();
        
        if (data.status === 'success') {
            populateOrderDetailModal(data.data);
            const modal = new bootstrap.Modal(document.getElementById('orderDetailModal'));
            modal.show();
        } else {
            showToast(data.message || 'Không thể tải thông tin đơn hàng', 'danger');
        }
    } catch (error) {
        console.error('Error loading order detail:', error);
        showToast('Lỗi khi tải thông tin đơn hàng', 'danger');
    }
}

// Hàm chuyển đến trang order-detail.html
function goToOrderDetail(orderId) {
    window.location.href = `/admin/order/${orderId}`;
}

async function openCancelOrder(orderId) {
    const order = ordersData.find(o => o.orderId === orderId);
    if (!order) {
        showToast('Không tìm thấy đơn hàng', 'danger');
        return;
    }
    
    // Kiểm tra xem đơn hàng có thể hủy không
    if (!canAdminCancelOrder(order.status)) {
        showToast('Không thể hủy đơn hàng ở trạng thái hiện tại!', 'warning');
        return;
    }
    
    document.getElementById('cancelOrderId').textContent = `#ORD${order.orderId}`;
    document.getElementById('cancelReason').value = '';
    
    // Set up the confirm button with the correct orderId
    const confirmBtn = document.querySelector('#cancelOrderModal .btn-danger');
    confirmBtn.onclick = () => confirmCancel(orderId);
    
    const modal = new bootstrap.Modal(document.getElementById('cancelOrderModal'));
    modal.show();
}

function populateOrderDetailModal(order) {
    // Populate order summary
    document.getElementById('detailOrderId').textContent = `#ORD${order.orderId}`;
    document.getElementById('detailStatusBadge').textContent = getOrderStatusVN(order.status);
    document.getElementById('detailStatusBadge').className = `badge ${getStatusColor(order.status)}`;
    document.getElementById('detailTotalAmount').textContent = formatCurrency(order.finalAmount);
    document.getElementById('detailCreatedAt').textContent = formatDateTime(order.createdAt);
    
    // Populate customer info
    document.getElementById('detailCustomer').textContent = order.shippingAddress?.name || order.customerName || 'Khách lẻ';
    document.getElementById('detailCustomerPhone').textContent = order.shippingAddress?.phone || order.customerPhone || 'N/A';
    document.getElementById('detailCustomerEmail').textContent = order.customerEmail || 'N/A';
    document.getElementById('detailSource').textContent = getOrderTypeVN(order.orderType);
    
    // Populate shipping info
    document.getElementById('detailShippingName').textContent = order.shippingAddress?.name || 'N/A';
    document.getElementById('detailShippingPhone').textContent = order.shippingAddress?.phone || 'N/A';
    document.getElementById('detailShippingAddress').textContent = order.shippingAddress?.address || 'N/A';
    
    // Populate payment info
    document.getElementById('detailPaymentMethod').textContent = order.paymentMethod || 'N/A';
    document.getElementById('detailPaymentStatus').textContent = order.paymentStatus || 'N/A';
    document.getElementById('detailPaymentDate').textContent = order.paymentDate ? formatDateTime(order.paymentDate) : 'N/A';
    document.getElementById('detailNote').textContent = order.note || 'Không có ghi chú';
    
    // Populate order items
    populateOrderItems(order.orderItems);
    
    // Populate status dropdown
    populateStatusDropdown(order.status);
    
    // Load order timeline
    loadOrderTimeline(order.orderId);
}

function populateOrderItems(orderItems) {
    const tbody = document.getElementById('orderItems');
    tbody.innerHTML = '';
    
    if (!orderItems || !orderItems.length) {
        tbody.innerHTML = '<tr><td colspan="5" class="text-center text-muted">Không có sản phẩm nào</td></tr>';
        return;
    }
    
    orderItems.forEach(item => {
        const attributes = item.productAttributes ? 
            Object.entries(item.productAttributes).map(([key, value]) => `${key}: ${value}`).join(', ') : 
            'N/A';
        
        tbody.innerHTML += `
            <tr>
                <td>
                    <div class="d-flex align-items-center">
                        <img src="${item.productImage || '/images/product-placeholder.jpg'}" 
                             alt="${item.productName}" 
                             class="rounded me-3" 
                             style="width: 50px; height: 50px; object-fit: cover;">
                        <div>
                            <strong>${item.productName}</strong>
                            <br><small class="text-muted">SKU: ${item.sku || 'N/A'}</small>
                        </div>
                    </div>
                </td>
                <td><small class="text-muted">${attributes}</small></td>
                <td class="text-center">
                    <span class="badge bg-primary">${item.quantity}</span>
                </td>
                <td class="text-end">${formatCurrency(item.unitPrice)}</td>
                <td class="text-end"><strong>${formatCurrency(item.unitPrice * item.quantity)}</strong></td>
            </tr>
        `;
    });
}

function populateStatusDropdown(currentStatus) {
    const select = document.getElementById('newStatus');
    select.innerHTML = '<option value="">Chọn trạng thái...</option>';
    
    const availableTransitions = getAvailableStatusTransitions(currentStatus);
    availableTransitions.forEach(status => {
        select.innerHTML += `<option value="${status}">${getOrderStatusVN(status)}</option>`;
    });
}

async function loadOrderTimeline(orderId) {
    try {
        const response = await fetch(`/api/admin/order/${orderId}/timeline`);
        const data = await response.json();
        
        if (data.status === 'success') {
            renderOrderTimeline(data.data);
        }
    } catch (error) {
        console.error('Error loading order timeline:', error);
    }
}

function renderOrderTimeline(timelineData) {
    const container = document.getElementById('orderTimeline');
    container.innerHTML = '';
    
    if (!timelineData || !timelineData.length) {
        container.innerHTML = '<p class="text-muted text-center">Chưa có lịch sử cập nhật</p>';
        return;
    }
    
    container.innerHTML = '<div class="timeline">';
    timelineData.forEach(item => {
        container.innerHTML += `
            <div class="timeline-item">
                <div class="timeline-content">
                    <div class="d-flex justify-content-between align-items-start">
                        <div>
                            <strong>${getOrderStatusVN(item.status)}</strong>
                            <p class="mb-1 text-muted">${item.note || ''}</p>
                        </div>
                        <small class="text-muted">${formatDateTime(item.updatedAt)}</small>
                    </div>
                </div>
            </div>
        `;
    });
    container.innerHTML += '</div>';
}

async function updateOrderStatus() {
    const newStatus = document.getElementById('newStatus').value;
    const note = document.getElementById('statusNote').value.trim();
    
    if (!newStatus) {
        showToast('Vui lòng chọn trạng thái mới', 'warning');
        return;
    }
    
    const orderId = document.getElementById('detailOrderId').textContent.replace('#ORD', '');
    
    try {
        const response = await fetch(`/api/admin/order/${orderId}/status`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                newStatus: newStatus,
                note: note
            })
        });
        
        const data = await response.json();
        
        if (data.status === 'success') {
            showToast('Cập nhật trạng thái thành công', 'success');
            // Refresh order detail and close modal
            await openOrderDetail(orderId);
            bootstrap.Modal.getInstance(document.getElementById('orderDetailModal')).hide();
            // Refresh order list
            loadOrders();
        } else {
            showToast(data.message || 'Không thể cập nhật trạng thái', 'danger');
        }
    } catch (error) {
        console.error('Error updating order status:', error);
        showToast('Lỗi khi cập nhật trạng thái', 'danger');
    }
}

async function openStatusUpdate(orderId) {
    // Open order detail modal first, then focus on status update
    await openOrderDetail(orderId);
    const modal = new bootstrap.Modal(document.getElementById('orderDetailModal'));
    modal.show();
    
    // Scroll to status update section
    setTimeout(() => {
        const statusSection = document.querySelector('.card-header.bg-secondary').closest('.card');
        statusSection.scrollIntoView({ behavior: 'smooth' });
    }, 500);
}

async function confirmCancel(orderId) {
    const reason = document.getElementById('cancelReason').value.trim();
    if (!reason) {
        showToast('Vui lòng nhập lý do hủy', 'warning');
        return;
    }
    showTableLoading(true);
    try {
        const res = await fetch(`/api/admin/order/${orderId}/status`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                newStatus: 'cancelled',
                note: `Hủy đơn hàng: ${reason}` 
            })
        });
        const data = await res.json();
        if (data.status === 'success') {
            showToast('Hủy đơn hàng thành công', 'success');
            const modal = bootstrap.Modal.getInstance(document.getElementById('cancelOrderModal'));
            modal.hide();
            loadOrders();
        } else {
            showToast(data.message || 'Lỗi khi hủy đơn hàng', 'danger');
        }
    } catch (e) {
        console.error('Error cancelling order:', e);
        showToast('Lỗi kết nối server', 'danger');
    } finally {
        showTableLoading(false);
    }
}

function showTableLoading(show) {
    const tbody = document.getElementById('orderTablex');
    if (show) {
        tbody.innerHTML = `<tr><td colspan="8" class="text-center"><div class='spinner-border text-primary' role='status'><span class='visually-hidden'>Loading...</span></div></td></tr>`;
    }
}

function showToast(message, type = 'success') {
    const toastContainer = document.querySelector('.toast-container');
    const toast = document.createElement('div');
    toast.className = `toast align-items-center text-white bg-${type} border-0`;
    toast.setAttribute('role', 'alert');
    toast.setAttribute('aria-live', 'assertive');
    toast.setAttribute('aria-atomic', 'true');
    toast.innerHTML = `
    <div class="d-flex">
        <div class="toast-body">${message}</div>
        <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button>
    </div>
`;
    toastContainer.appendChild(toast);
    const bsToast = new bootstrap.Toast(toast);
    bsToast.show();
    setTimeout(() => bsToast.hide(), 3000);
}