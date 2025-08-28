
let revenueChart;


function initializeCharts() {
    
    const revenueCtx = document.getElementById('revenueChart').getContext('2d');
    revenueChart = new Chart(revenueCtx, {
        type: 'line',
        data: {
            labels: [],
            datasets: [
                {
                    label: 'Doanh thu tại quầy',
                    data: [],
                    borderColor: '#1E90FF',
                    backgroundColor: 'rgba(30, 144, 255, 0.2)',
                    fill: true,
                    tension: 0.4
                },
                {
                    label: 'Doanh thu online',
                    data: [],
                    borderColor: '#FF6347',
                    backgroundColor: 'rgba(255, 99, 71, 0.2)',
                    fill: true,
                    tension: 0.4
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    beginAtZero: true,
                    title: {
                        display: true,
                        text: 'Doanh thu (VNĐ)'
                    }
                },
                x: {
                    title: {
                        display: true,
                        text: 'Ngày'
                    }
                }
            },
            plugins: {
                legend: {
                    position: 'top'
                }
            }
        }
    });

    





}


function formatCurrency(amount) {
    return new Intl.NumberFormat('vi-VN', {
        style: 'currency',
        currency: 'VND'
    }).format(amount);
}


function formatNumber(number) {
    return new Intl.NumberFormat('vi-VN').format(number);
}


async function loadDashboardData(period = 'today') {
    try {
        setLoading(true);
        
        
        const statsResponse = await fetch(`/admin/api/dashboard/stats?period=${period}`);
        const stats = await statsResponse.json();
        updateStatsCards(stats);
        updateOrderStatusSummary(stats);
        
        await loadRevenueChart(7);

        
        
        await loadTopProducts();
        await loadLowStockProducts();
        await loadRecentOrders();
        
    } catch (error) {
        console.error('Error loading dashboard data:', error);
        showError('Có lỗi xảy ra khi tải dữ liệu dashboard');
    } finally {
        setLoading(false);
    }
}


function updateStatsCards(stats) {
    document.getElementById('totalRevenue').textContent = formatCurrency(stats.totalRevenue || 0);
    document.getElementById('totalOrders').textContent = formatNumber(stats.totalOrders || 0);
    document.getElementById('productsSold').textContent = formatNumber(stats.productsSold || 0);
    document.getElementById('newCustomers').textContent = formatNumber(stats.newCustomers || 0);
    document.getElementById('counterOrders').textContent = formatNumber(stats.counterOrders || 0);
    document.getElementById('onlineOrders').textContent = formatNumber(stats.onlineOrders || 0);
    document.getElementById('lowStockProducts').textContent = formatNumber(stats.lowStockProducts || 0);
    document.getElementById('averageOrderValue').textContent = formatCurrency(stats.averageOrderValue || 0);
}

function updateOrderStatusSummary(stats) {
    const container = document.getElementById('orderStatusSummary');
    if (!container) return;
    
    const statusConfig = [
        { key: 'pending', label: 'Chờ xử lý', count: stats.pendingOrders || 0 },
        { key: 'confirmed', label: 'Đã xác nhận', count: stats.confirmedOrders || 0 },
        { key: 'processing', label: 'Đang xử lý', count: stats.processingOrders || 0 },
        { key: 'shipping', label: 'Đang giao', count: stats.shippingOrders || 0 },
        { key: 'completed', label: 'Hoàn thành', count: stats.completedOrders || 0 },
        { key: 'delivered', label: 'Đã giao', count: stats.deliveredOrders || 0 },
        { key: 'cancelled', label: 'Đã hủy', count: stats.cancelledOrders || 0 },
        { key: 'refunded', label: 'Đã hoàn tiền', count: stats.refundedOrders || 0 }
    ];
    
    // Lọc chỉ hiển thị các trạng thái có đơn hàng
    const activeStatuses = statusConfig.filter(status => status.count > 0);
    
    if (activeStatuses.length === 0) {
        container.innerHTML = '<p class="text-muted text-center">Không có đơn hàng nào</p>';
        return;
    }
    
    container.innerHTML = activeStatuses.map(status => `
        <div class="status-item status-${status.key}">
            <div class="status-info">
                <div class="status-dot"></div>
                <span class="status-label">${status.label}</span>
            </div>
            <span class="status-count">${formatNumber(status.count)}</span>
        </div>
    `).join('');
}





async function loadRevenueChart(days) {
    try {
        const response = await fetch(`/admin/api/dashboard/revenue-chart?days=${days}`);
        const data = await response.json();
        
        revenueChart.data.labels = data.labels || [];
        revenueChart.data.datasets[0].data = data.counterRevenue || [];
        revenueChart.data.datasets[1].data = data.onlineRevenue || [];
        revenueChart.update();
    } catch (error) {
        console.error('Error loading revenue chart:', error);
    }
}





async function loadTopProducts() {
    try {
        // Lấy sản phẩm bán chạy từ đơn hàng đã giao thành công (delivered)
        // Không tính sản phẩm từ đơn hàng đã hoàn trả (returned)
        const response = await fetch('/admin/api/dashboard/top-products?limit=5');
        const data = await response.json();
        
        const tbody = document.getElementById('topProductsTable');
        tbody.innerHTML = '';
        
        if (data.products && data.products.length > 0) {
            data.products.forEach(product => {
                const row = document.createElement('tr');
                row.className = 'table-row-link';
                row.innerHTML = `
                    <td><a href="/admin/product/detail/${product.productId}">${product.productName || 'N/A'}</a></td>
                    <td>${formatNumber(product.totalSold || 0)}</td>
                    <td>${formatCurrency(product.totalRevenue || 0)}</td>
                `;
                tbody.appendChild(row);
            });
        } else {
            tbody.innerHTML = '<tr><td colspan="3" class="text-center">Không có dữ liệu</td></tr>';
        }
    } catch (error) {
        console.error('Error loading top products:', error);
    }
}


async function loadLowStockProducts() {
    try {
        const response = await fetch('/admin/api/dashboard/low-stock-products?limit=5');
        const data = await response.json();
        
        const tbody = document.getElementById('lowStockTable');
        tbody.innerHTML = '';
        
        if (data.products && data.products.length > 0) {
            data.products.forEach(product => {
                const row = document.createElement('tr');
                row.className = 'table-row-link';
                row.innerHTML = `
                    <td><a href="/admin/product/detail/${product.productId}">${product.productName || 'N/A'}</a></td>
                    <td>${product.colorName || ''} - ${product.sizeName || ''}</td>
                    <td class="text-warning fw-bold">${product.stock || 0}</td>
                `;
                tbody.appendChild(row);
            });
        } else {
            tbody.innerHTML = '<tr><td colspan="3" class="text-center">Không có sản phẩm tồn kho thấp</td></tr>';
        }
    } catch (error) {
        console.error('Error loading low stock products:', error);
    }
}


async function loadRecentOrders() {
    try {
        const response = await fetch('/admin/api/dashboard/recent-orders?limit=10');
        const data = await response.json();
        
        const tbody = document.getElementById('recentOrdersTable');
        tbody.innerHTML = '';
        
        if (data.orders && data.orders.length > 0) {
            data.orders.forEach(order => {
                const row = document.createElement('tr');
                row.className = 'table-row-link';
                row.innerHTML = `
                    <td><a href="/admin/order/${order.orderId}">#${order.orderId}</a></td>
                    <td>${order.customerName || 'Khách lẻ'}</td>
                    <td class="fw-bold">${formatCurrency(order.totalAmount || 0)}</td>
                    <td><span class="badge bg-${getStatusColor(order.status)}">${getStatusText(order.status)}</span></td>
                    <td>${formatDateTime(order.createdAt)}</td>
                `;
                tbody.appendChild(row);
            });
        } else {
            tbody.innerHTML = '<tr><td colspan="5" class="text-center">Không có đơn hàng gần đây</td></tr>';
        }
    } catch (error) {
        console.error('Error loading recent orders:', error);
    }
}


function setLoading(loading) {
    const cards = document.querySelectorAll('.stat-card');
    cards.forEach(card => {
        if (loading) {
            card.classList.add('loading');
        } else {
            card.classList.remove('loading');
        }
    });
}

function showError(message) {
    
    console.error(message);
}

function getStatusColor(status) {
    if (!status) return 'secondary';
    const statusColors = {
        'pending': 'warning',
        'confirmed': 'info', 
        'processing': 'primary',
        'shipping': 'info',
        'delivered': 'success',
        'completed': 'success',
        'cancelled': 'danger',
        'refunded': 'secondary',
        'return_requested': 'warning'
    };
    return statusColors[status.toLowerCase()] || 'secondary';
}

function getStatusText(status) {
    const statusTexts = {
        'pending': 'Chờ xử lý',
        'confirmed': 'Đã xác nhận',
        'processing': 'Đang xử lý',
        'shipping': 'Đang giao',
        'delivered': 'Đã giao',
        'completed': 'Hoàn thành',
        'cancelled': 'Đã hủy',
        'refunded': 'Đã hoàn tiền',
        'return_requested': 'Yêu cầu hoàn trả'
    };
    return statusTexts[status] || status;
}

function formatDateTime(dateTimeString) {
    if (!dateTimeString) return 'N/A';
    const date = new Date(dateTimeString);
    return date.toLocaleString('vi-VN');
}


function updateDashboard() {
    const timeFilter = document.getElementById('timeFilter').value;
    loadDashboardData(timeFilter);
}


document.addEventListener('DOMContentLoaded', function() {
    initializeCharts();
    loadDashboardData();
}); 