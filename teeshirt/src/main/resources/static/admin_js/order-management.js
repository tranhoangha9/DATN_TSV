let currentPage = 0;
let pageSize = 10;
let totalPages = 1;
let currentKeyword = '';
let currentStatus = '';
let currentOrderType = '';
let currentDate = '';
let ordersData = [];
let isRenderingPagination = false; // Flag để tránh render pagination nhiều lần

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


const ORDER_STATUSES = {
    pending: {
        label: 'Chờ xác nhận',
        color: 'badge-pending',
        canTransitionTo: ['confirmed', 'cancelled'], 
        description: 'Đơn hàng mới, chờ xác nhận thanh toán hoặc tồn kho'
    },
    confirmed: {
        label: 'Đã xác nhận',
        color: 'badge-confirmed',
        canTransitionTo: ['preparing', 'cancelled'], 
        description: 'Đơn hàng đã được xác nhận, chuyển sang chuẩn bị hàng'
    },
    preparing: {
        label: 'Đang chuẩn bị',
        color: 'badge-preparing',
        canTransitionTo: ['shipping', 'cancelled'], 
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
        canTransitionTo: ['shipping'], 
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
    currentStatus = statusMap[statusVN] || statusVN; 
    currentOrderType = document.getElementById('filterSource').value;
    currentDate = document.getElementById('filterDate').value;
    currentPage = 0;
    
    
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
    
    // Hiển thị các bộ lọc đang hoạt động (có thể thêm UI element sau)
    console.log('Active filters:', activeFilters);
}

function resetFilters() {
    // Xóa tất cả giá trị filter
    document.getElementById('searchKeyword').value = '';
    document.getElementById('filterStatus').value = '';
    document.getElementById('filterSource').value = '';
    document.getElementById('filterDate').value = '';
    
    // Reset các biến global
    currentKeyword = '';
    currentStatus = '';
    currentOrderType = '';
    currentDate = '';
    currentPage = 0;
    
    // Tải lại dữ liệu
    loadOrders();
    showToast('Đã xóa tất cả bộ lọc', 'success');
}



function formatDateForAPI(dateString) {
    if (!dateString) return null;
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return null;
    return date.toISOString().split('T')[0]; 
}

async function loadOrders() {
    showTableLoading(true);
    let url = `/api/admin/orders?page=${currentPage}&size=${pageSize}`;
    
    // Thêm các tham số lọc
    if (currentKeyword && currentKeyword.trim()) {
        url += `&keyword=${encodeURIComponent(currentKeyword.trim())}`;
    }
    if (currentStatus && currentStatus.trim()) {
        url += `&status=${encodeURIComponent(currentStatus.trim())}`;
    }
    if (currentOrderType && currentOrderType.trim()) {
        url += `&orderType=${encodeURIComponent(currentOrderType.trim())}`;
    }
    if (currentDate && currentDate.trim()) {
        const formattedDate = formatDateForAPI(currentDate.trim());
        if (formattedDate) {
            url += `&createdDate=${formattedDate}`;
        }
    }

    console.log('Loading orders with URL:', url);
    
    try {
        const res = await fetch(url);
        const data = await res.json();
        
        if (data.status === 'ok' && data.data) {
            // Xử lý dữ liệu trả về
            ordersData = data.data.content || [];
            renderOrders(ordersData);
            renderPagination(data.data);
            console.log('Orders loaded successfully:', ordersData.length, 'orders');
        } else {
            console.error('Failed to load orders:', data);
            ordersData = [];
            renderOrders([]);
            renderPagination({ totalPages: 1, currentPage: 0, totalElements: 0 });
            showToast(data.message || 'Không thể tải danh sách đơn hàng', 'danger');
        }
    } catch (e) {
        console.error('Error loading orders:', e);
        ordersData = [];
        renderOrders([]);
        renderPagination({ totalPages: 1, currentPage: 0, totalElements: 0 });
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
        
        
        const createdAt = formatDateTime(order.createdAt);
        const total = formatCurrency(order.finalAmount);
        
        
        const paymentInfo = order.paymentType ? `
            <div class="mt-1">
                <small class="text-muted">
                    <i class="fas fa-credit-card me-1"></i>
                    ${getPaymentTypeVN(order.paymentType)}
                </small>
                <br>
                <span class="badge text-${getPaymentStatusColor(order.paymentStatus || 'pending')} bg-transparent">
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
                    <span class="badge text-${getStatusColor(order.status)} bg-transparent">${statusVN}</span>
                </td>
                <td>${createdAt}</td>
                <td>
                    <span class="badge text-${order.orderType === 'online' ? 'info' : 'secondary'} bg-transparent">${orderTypeVN}</span>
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
    // Bảo vệ: Tránh render pagination nhiều lần
    if (isRenderingPagination) {
        console.log('renderPagination: Already rendering, skipping...');
        return;
    }
    
    // Bảo vệ: Kiểm tra dữ liệu đầu vào
    if (!pageData) {
        console.warn('renderPagination: pageData is null/undefined');
        return;
    }
    
    // Set flag để tránh render nhiều lần
    isRenderingPagination = true;
    
    try {
        // Cập nhật thông tin phân trang từ API response
        totalPages = pageData.totalPages || 1;
        currentPage = pageData.currentPage !== undefined ? pageData.currentPage : (pageData.number || 0);
    
    const pagination = document.getElementById('pagination');
    if (!pagination) {
        console.error('renderPagination: pagination element not found');
        return;
    }
    
    // Xóa tất cả nội dung cũ
    pagination.innerHTML = '';
    
    // Nếu chỉ có 1 trang thì không hiển thị phân trang
    if (totalPages <= 1) {
        return;
    }
    
    // Nút "Trước"
    pagination.innerHTML += `<li class="page-item ${currentPage === 0 ? 'disabled' : ''}">
        <a class="page-link" href="#" onclick="gotoPage(${currentPage - 1})" ${currentPage === 0 ? 'tabindex="-1"' : ''}>Trước</a>
    </li>`;
    
    // Hiển thị số trang với logic thông minh
    let startPage = Math.max(0, currentPage - 2);
    let endPage = Math.min(totalPages - 1, currentPage + 2);
    
    // Điều chỉnh để luôn hiển thị 5 trang nếu có thể
    if (endPage - startPage < 4) {
        if (startPage === 0) {
            endPage = Math.min(totalPages - 1, startPage + 4);
        } else if (endPage === totalPages - 1) {
            startPage = Math.max(0, endPage - 4);
        }
    }
    
    // Hiển thị trang đầu và dấu ... nếu cần
    if (startPage > 0) {
        pagination.innerHTML += `<li class="page-item">
            <a class="page-link" href="#" onclick="gotoPage(0)">1</a>
        </li>`;
        if (startPage > 1) {
            pagination.innerHTML += `<li class="page-item disabled">
                <span class="page-link">...</span>
            </li>`;
        }
    }
    
    // Hiển thị các trang trong khoảng
    for (let i = startPage; i <= endPage; i++) {
        pagination.innerHTML += `<li class="page-item ${i === currentPage ? 'active' : ''}">
            <a class="page-link" href="#" onclick="gotoPage(${i})">${i + 1}</a>
        </li>`;
    }
    
    // Hiển thị dấu ... và trang cuối nếu cần
    if (endPage < totalPages - 1) {
        if (endPage < totalPages - 2) {
            pagination.innerHTML += `<li class="page-item disabled">
                <span class="page-link">...</span>
            </li>`;
        }
        pagination.innerHTML += `<li class="page-item">
            <a class="page-link" href="#" onclick="gotoPage(${totalPages - 1})">${totalPages}</a>
        </li>`;
    }
    
    // Nút "Sau"
    pagination.innerHTML += `<li class="page-item ${currentPage === totalPages - 1 ? 'disabled' : ''}">
        <a class="page-link" href="#" onclick="gotoPage(${currentPage + 1})" ${currentPage === totalPages - 1 ? 'tabindex="-1"' : ''}>Sau</a>
    </li>`;
    
    // Hiển thị thông tin trang hiện tại - SỬA: Xóa thông tin cũ trước khi thêm mới
    const existingPageInfo = pagination.parentElement.querySelector('.page-info');
    if (existingPageInfo) {
        existingPageInfo.remove();
    }
    
    const pageInfo = document.createElement('div');
    pageInfo.className = 'mt-2 text-center text-muted small page-info';
    pageInfo.innerHTML = `Trang ${currentPage + 1} / ${totalPages} (Tổng: ${pageData.totalElements || 0} kết quả)`;
        pagination.parentElement.appendChild(pageInfo);
        
        console.log(`Pagination rendered: Page ${currentPage + 1}/${totalPages}, Total: ${pageData.totalElements || 0}`);
    } catch (error) {
        console.error('Error rendering pagination:', error);
    } finally {
        // Reset flag sau khi hoàn thành
        isRenderingPagination = false;
    }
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


function goToOrderDetail(orderId) {
    window.location.href = `/admin/order/${orderId}`;
}

async function openCancelOrder(orderId) {
    const order = ordersData.find(o => o.orderId === orderId);
    if (!order) {
        showToast('Không tìm thấy đơn hàng', 'danger');
        return;
    }
    
    
    if (!canAdminCancelOrder(order.status)) {
        showToast('Không thể hủy đơn hàng ở trạng thái hiện tại!', 'warning');
        return;
    }
    
    document.getElementById('cancelOrderId').textContent = `#ORD${order.orderId}`;
    document.getElementById('cancelReason').value = '';
    
    
    const confirmBtn = document.querySelector('#cancelOrderModal .btn-danger');
    confirmBtn.onclick = () => confirmCancel(orderId);
    
    const modal = new bootstrap.Modal(document.getElementById('cancelOrderModal'));
    modal.show();
}

function populateOrderDetailModal(order) {
    
    document.getElementById('detailOrderId').textContent = `#ORD${order.orderId}`;
    document.getElementById('detailStatusBadge').textContent = getOrderStatusVN(order.status);
    document.getElementById('detailStatusBadge').className = `badge ${getStatusColor(order.status)}`;
    document.getElementById('detailTotalAmount').textContent = formatCurrency(order.finalAmount);
    document.getElementById('detailCreatedAt').textContent = formatDateTime(order.createdAt);
    
    
    document.getElementById('detailCustomer').textContent = order.shippingAddress?.name || order.customerName || 'Khách lẻ';
    document.getElementById('detailCustomerPhone').textContent = order.shippingAddress?.phone || order.customerPhone || 'N/A';
    document.getElementById('detailCustomerEmail').textContent = order.customerEmail || 'N/A';
    document.getElementById('detailSource').textContent = getOrderTypeVN(order.orderType);
    
    
    document.getElementById('detailShippingName').textContent = order.shippingAddress?.name || 'N/A';
    document.getElementById('detailShippingPhone').textContent = order.shippingAddress?.phone || 'N/A';
    document.getElementById('detailShippingAddress').textContent = order.shippingAddress?.address || 'N/A';
    
    
    document.getElementById('detailPaymentMethod').textContent = order.paymentMethod || 'N/A';
    document.getElementById('detailPaymentStatus').textContent = order.paymentStatus || 'N/A';
    document.getElementById('detailPaymentDate').textContent = order.paymentDate ? formatDateTime(order.paymentDate) : 'N/A';
    document.getElementById('detailNote').textContent = order.note || 'Không có ghi chú';
    
    
    populateOrderItems(order.orderItems);
    
    
    populateStatusDropdown(order.status);
    
    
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
            
            await openOrderDetail(orderId);
            bootstrap.Modal.getInstance(document.getElementById('orderDetailModal')).hide();
            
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
    
    await openOrderDetail(orderId);
    const modal = new bootstrap.Modal(document.getElementById('orderDetailModal'));
    modal.show();
    
    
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