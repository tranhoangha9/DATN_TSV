// Utility functions for order management
// Hàm mapping trạng thái đơn hàng sang tiếng Việt
function getOrderStatusVN(status) {
    const map = {
        'pending': 'Chờ xác nhận',
        'confirmed': 'Đã xác nhận',
        'preparing': 'Đang chuẩn bị hàng',
        'shipping': 'Đang giao hàng',
        'delivered': 'Đã giao hàng',
        'delivery_failed': 'Giao hàng thất bại',
        'return_requested': 'Yêu cầu hoàn trả',
        'returned': 'Đã hoàn trả',
        'cancelled': 'Đã huỷ',
        // Thêm mapping cho các trạng thái có thể có từ backend
        'PREPARING': 'Đang chuẩn bị hàng',
        'CONFIRMED': 'Đã xác nhận',
        'PENDING': 'Chờ xác nhận',
        'SHIPPING': 'Đang giao hàng',
        'DELIVERED': 'Đã giao hàng',
        'CANCELLED': 'Đã huỷ'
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

// === PAYMENT HELPER FUNCTIONS ===

// Hàm mapping loại thanh toán sang tiếng Việt
function getPaymentTypeVN(type) {
    const map = {
        'VNPAY': 'VNPay',
        'COD': 'Tiền mặt khi nhận hàng',
        'BANK_TRANSFER': 'Chuyển khoản ngân hàng'
    };
    return map[type] || type;
}

// Hàm mapping trạng thái thanh toán sang tiếng Việt
function getPaymentStatusVN(status) {
    const map = {
        'pending': 'Chờ thanh toán',
        'completed': 'Đã thanh toán',
        'failed': 'Thất bại',
        'refunded': 'Đã hoàn tiền',
        'partially_refunded': 'Hoàn tiền một phần'
    };
    return map[status] || status;
}

// Hàm lấy màu badge cho trạng thái thanh toán
function getPaymentStatusColor(status) {
    const colorMap = {
        'pending': 'warning',
        'completed': 'success',
        'failed': 'danger',
        'refunded': 'info',
        'partially_refunded': 'primary'
    };
    return colorMap[status] || 'secondary';
}

// Hàm kiểm tra đơn hàng có thể hoàn tiền không
function canRefundOrder(paymentType, paymentStatus, orderStatus) {
    // Chỉ cho phép hoàn tiền khi:
    // - Đã thanh toán online (VNPay)
    // - Payment status là completed
    // - Order status phù hợp
    const validOrderStatuses = ['delivery_failed', 'cancelled', 'returned'];
    
    return paymentType === 'VNPAY' && 
           paymentStatus === 'completed' && 
           validOrderStatuses.includes(orderStatus);
}

// Hàm kiểm tra đơn hàng có thể xử lý giao hàng thất bại không
function canHandleDeliveryFailure(orderStatus) {
    return orderStatus === 'shipping';
} 