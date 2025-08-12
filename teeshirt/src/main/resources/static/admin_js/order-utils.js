// Utility functions for order management
// Hàm mapping trạng thái đơn hàng sang tiếng Việt
function getOrderStatusVN(status) {
    const map = {
        'pending': 'Chờ xác nhận',
        'confirmed': 'Đã xác nhận',
        'preparing': 'Đang chuẩn bị',
        'shipping': 'Đang giao hàng',
        'delivered': 'Đã giao hàng',
        'delivery_failed': 'Giao hàng thất bại',
        'return_requested': 'Yêu cầu hoàn trả',
        'returned': 'Đã hoàn trả',
        'cancelled': 'Đã huỷ'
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

// Hàm lấy màu badge cho trạng thái
function getStatusColor(status) {
    switch (status) {
        case 'pending': return 'warning';
        case 'preparing': return 'info';
        case 'confirmed': return 'success';
        case 'shipping': return 'primary';
        case 'delivered': return 'success';
        case 'delivery_failed': return 'danger';
        case 'return_requested': return 'warning';
        case 'returned': return 'secondary';
        case 'cancelled': return 'danger';
        default: return 'secondary';
    }
}

// Hàm format tiền tệ
function formatCurrency(amount) {
    if (!amount) return '0 VNĐ';
    return new Intl.NumberFormat('vi-VN').format(amount) + ' VNĐ';
}

// Hàm format ngày tháng
function formatDateTime(dateString) {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleString('vi-VN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
    });
}

// Hàm format ngày tháng ngắn
function formatDate(dateString) {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('vi-VN');
} 