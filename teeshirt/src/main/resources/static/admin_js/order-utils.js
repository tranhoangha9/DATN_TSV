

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
        
        'PREPARING': 'Đang chuẩn bị hàng',
        'CONFIRMED': 'Đã xác nhận',
        'PENDING': 'Chờ xác nhận',
        'SHIPPING': 'Đang giao hàng',
        'DELIVERED': 'Đã giao hàng',
        'CANCELLED': 'Đã huỷ'
    };
    return map[status] || status;
}


function getOrderTypeVN(type) {
    const map = {
        'online': 'Đặt online',
        'offline': 'Tại quầy'
    };
    return map[type] || type;
}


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


function formatCurrency(amount) {
    if (!amount) return '0 VNĐ';
    return new Intl.NumberFormat('vi-VN').format(amount) + ' VNĐ';
}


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


function formatDate(dateString) {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('vi-VN');
}




function getPaymentTypeVN(type) {
    const map = {
        'VNPAY': 'VNPay',
        'COD': 'Tiền mặt khi nhận hàng',
        'BANK_TRANSFER': 'Chuyển khoản ngân hàng'
    };
    return map[type] || type;
}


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


function canRefundOrder(paymentType, paymentStatus, orderStatus) {
    
    
    
    
    const validOrderStatuses = ['delivery_failed', 'cancelled', 'returned'];
    
    return paymentType === 'VNPAY' && 
           paymentStatus === 'completed' && 
           validOrderStatuses.includes(orderStatus);
}


function canHandleDeliveryFailure(orderStatus) {
    return orderStatus === 'shipping';
} 