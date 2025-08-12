// Dashboard JavaScript
let revenueChart, orderStatusChart;

// Initialize charts
function initializeCharts() {
    // Revenue Chart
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

    // Order Status Chart
    const orderStatusCtx = document.getElementById('orderStatusChart').getContext('2d');
    orderStatusChart = new Chart(orderStatusCtx, {
        type: 'doughnut',
        data: {
            labels: [],
            datasets: [{
                label: 'Trạng thái đơn hàng',
                data: [],
                backgroundColor: ['#FFCE56', '#36A2EB', '#4BC0C0', '#FF6384', '#9966FF', '#FF9F40', '#C9CBCF'],
                borderColor: ['#D4A017', '#2E8BC0', '#3BA3A3', '#D53F5A', '#7A5FD4', '#D47A2A', '#A8A8A8'],
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        padding: 20,
                        usePointStyle: true
                    }
                }
            }
        }
    });
}

// Format currency
function formatCurrency(amount) {
    return new Intl.NumberFormat('vi-VN', {
        style: 'currency',
        currency: 'VND'
    }).format(amount);
}

// Format number
function formatNumber(number) {
    return new Intl.NumberFormat('vi-VN').format(number);
}

// Load dashboard data
async function loadDashboardData(period = 'today') {
    try {
        setLoading(true);
        
        // Load stats
        const statsResponse = await fetch(`/admin/api/dashboard/stats?period=${period}`);
        const stats = await statsResponse.json();
        updateStatsCards(stats);
        updateOrderStatusGrid(stats);
        
        // Load charts
        await loadRevenueChart(7);
        await loadOrderStatusChart();
        
        // Load tables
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

// Update stats cards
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

// Update order status grid
function updateOrderStatusGrid(stats) {
    const grid = document.getElementById('orderStatusGrid');
    grid.innerHTML = '';
    
    const statusConfig = [
        { key: 'pending', label: 'Chờ xử lý', color: '#FFCE56', count: stats.pendingOrders || 0 },
        { key: 'confirmed', label: 'Đã xác nhận', color: '#36A2EB', count: stats.confirmedOrders || 0 },
        { key: 'processing', label: 'Đang xử lý', color: '#4BC0C0', count: stats.processingOrders || 0 },
        { key: 'shipping', label: 'Đang giao', color: '#FF6384', count: stats.shippingOrders || 0 },
        { key: 'completed', label: 'Hoàn thành', color: '#9966FF', count: stats.completedOrders || 0 },
        { key: 'cancelled', label: 'Đã hủy', color: '#FF9F40', count: stats.cancelledOrders || 0 },
        { key: 'refunded', label: 'Đã hoàn tiền', color: '#C9CBCF', count: stats.refundedOrders || 0 }
    ];
    
    statusConfig.forEach(status => {
        if (status.count > 0) {
            const card = document.createElement('div');
            card.className = `order-status-card ${status.key}`;
            card.innerHTML = `
                <div class="d-flex justify-content-between align-items-center">
                    <div>
                        <h6 class="mb-1">${status.label}</h6>
                        <h4 class="mb-0">${formatNumber(status.count)}</h4>
                    </div>
                    <div class="status-badge badge" style="background-color: ${status.color}; color: white;">
                        ${status.key.toUpperCase()}
                    </div>
                </div>
            `;
            grid.appendChild(card);
        }
    });
}

// Load revenue chart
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

// Load order status chart
async function loadOrderStatusChart() {
    try {
        const response = await fetch('/admin/api/dashboard/order-status-chart');
        const data = await response.json();
        
        orderStatusChart.data.labels = data.labels || [];
        orderStatusChart.data.datasets[0].data = data.data || [];
        orderStatusChart.update();
    } catch (error) {
        console.error('Error loading order status chart:', error);
    }
}

// Load top products
async function loadTopProducts() {
    try {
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

// Load low stock products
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

// Load recent orders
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

// Helper functions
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
    // You can implement a toast notification here
    console.error(message);
}

function getStatusText(status) {
    const statusTexts = {
        'pending': 'Chờ xử lý',
        'confirmed': 'Đã xác nhận',
        'processing': 'Đang xử lý',
        'shipping': 'Đang giao',
        'completed': 'Hoàn thành',
        'cancelled': 'Đã hủy',
        'refunded': 'Đã hoàn tiền'
    };
    return statusTexts[status] || status;
}

function formatDateTime(dateTimeString) {
    if (!dateTimeString) return 'N/A';
    const date = new Date(dateTimeString);
    return date.toLocaleString('vi-VN');
}

// Update dashboard based on time filter
function updateDashboard() {
    const timeFilter = document.getElementById('timeFilter').value;
    loadDashboardData(timeFilter);
}

// Initialize dashboard on page load
document.addEventListener('DOMContentLoaded', function() {
    initializeCharts();
    loadDashboardData();
}); 