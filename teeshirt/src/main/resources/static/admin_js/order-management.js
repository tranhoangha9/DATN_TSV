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

// Map trạng thái tiếng Việt sang tiếng Anh cho filter
const statusMap = {
    'cho-xac-nhan': 'pending',
    'da-xac-nhan': 'confirmed',
    'dang-chuan-bi-hang': 'processing',
    'dang-giao-hang': 'shipping',
    'da-giao-hang': 'delivered',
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

async function loadOrders() {
    showTableLoading(true);
    let url = `/api/admin/orders?page=${currentPage}&size=${pageSize}`;
    if (currentKeyword) url += `&keyword=${encodeURIComponent(currentKeyword)}`;
    if (currentStatus) url += `&status=${encodeURIComponent(currentStatus)}`;
    if (currentOrderType) url += `&orderType=${encodeURIComponent(currentOrderType)}`;
    if (currentDate) url += `&createdDate=${currentDate}`;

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
        
        tbody.innerHTML += `
            <tr>
                <td>${idx + 1 + currentPage * pageSize}</td>
                <td><strong>#ORD${order.orderId}</strong></td>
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
                </td>
                <td><strong>${total}</strong></td>
                <td>
                    <a href="/admin/order/${order.orderId}" class="btn btn-sm btn-primary" title="Xem chi tiết">
                        <i class="fa-solid fa-eye"></i>
                    </a>
                    ${order.status !== 'cancelled' && order.status !== 'delivered' && order.status !== 'returned' ? 
                        `<button class="btn btn-sm btn-danger ms-2" onclick="openCancelOrder(${order.orderId})" title="Hủy đơn hàng">
                            <i class="fa-solid fa-trash"></i>
                        </button>` : 
                        ''}
                </td>
            </tr>
        `;
    });
}

// Hàm mapping trạng thái đơn hàng sang tiếng Việt
function getOrderStatusVN(status) {
    const map = {
        'pending_payment': 'Chờ thanh toán',
        'pending_confirmation': 'Chờ xác nhận',
        'confirmed': 'Đã xác nhận',
        'processing': 'Đang xử lý',
        'ready_to_ship': 'Sẵn sàng giao',
        'shipping': 'Đang giao',
        'out_for_delivery': 'Đang giao hàng',
        'delivered': 'Đã giao',
        'completed': 'Hoàn thành',
        'cancelled': 'Đã hủy',
        'returned': 'Đã trả hàng',
        'refunded': 'Đã hoàn tiền',
        'failed_delivery': 'Giao thất bại',
        'expired': 'Hết hạn'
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

function getStatusColor(status) {
    switch (status) {
        case 'pending_payment': return 'warning';
        case 'pending_confirmation': return 'warning';
        case 'confirmed': return 'info';
        case 'processing': return 'info';
        case 'ready_to_ship': return 'primary';
        case 'shipping': return 'primary';
        case 'out_for_delivery': return 'primary';
        case 'delivered': return 'success';
        case 'completed': return 'success';
        case 'cancelled': return 'danger';
        case 'returned': return 'secondary';
        case 'refunded': return 'secondary';
        case 'failed_delivery': return 'danger';
        case 'expired': return 'secondary';
        default: return 'secondary';
    }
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

async function openCancelOrder(orderId) {
    const order = ordersData.find(o => o.orderId === orderId);
    if (!order) {
        showToast('Không tìm thấy đơn hàng', 'danger');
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

async function confirmCancel(orderId) {
    const reason = document.getElementById('cancelReason').value.trim();
    if (!reason) {
        showToast('Vui lòng nhập lý do hủy', 'warning');
        return;
    }
    showTableLoading(true);
    try {
        const res = await fetch(`/api/admin/orders/${orderId}/cancel`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ reason })
        });
        const data = await res.json();
        if (data.status === 'ok') {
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