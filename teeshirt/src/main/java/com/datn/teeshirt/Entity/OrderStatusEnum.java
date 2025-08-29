package com.datn.teeshirt.Entity;

public enum OrderStatusEnum {
    
    PENDING("pending", "Chờ xác nhận", "Đơn hàng mới tạo, chờ admin xác nhận"),
    CONFIRMED("confirmed", "Đã xác nhận", "Admin đã xác nhận đơn hàng"),
    PREPARING("preparing", "Đang chuẩn bị", "Đang chuẩn bị hàng hóa"),
    SHIPPING("shipping", "Đang giao hàng", "Đơn hàng đang được giao"),
    DELIVERED("delivered", "Đã giao thành công", "Giao hàng thành công"),
    
    
    CANCELLED("cancelled", "Đã hủy", "Đơn hàng đã bị hủy"),
    DELIVERY_FAILED("delivery_failed", "Giao hàng thất bại", "Không thể giao hàng"),
    RETURN_REQUESTED("return_requested", "Yêu cầu trả hàng", "Khách hàng yêu cầu trả hàng"),
    RETURNED("returned", "Đã trả hàng", "Đã xác nhận trả hàng");

    private final String code;
    private final String displayName;
    private final String description;

    OrderStatusEnum(String code, String displayName, String description) {
        this.code = code;
        this.displayName = displayName;
        this.description = description;
    }

    public String getCode() {
        return code;
    }

    public String getDisplayName() {
        return displayName;
    }

    public String getDescription() {
        return description;
    }

    public static OrderStatusEnum fromCode(String code) {
        for (OrderStatusEnum status : values()) {
            if (status.code.equals(code)) {
                return status;
            }
        }
        return null;
    }

    public static boolean canTransitionTo(OrderStatusEnum currentStatus, OrderStatusEnum newStatus) {
        if (currentStatus == null || newStatus == null) {
            return false;
        }
        
        if (isFinalStatus(currentStatus)) {
            return false;
        }
        
        
        switch (currentStatus) {
            case PENDING:
                return newStatus == CONFIRMED || newStatus == CANCELLED;
                
            case CONFIRMED:
                return newStatus == PREPARING || newStatus == CANCELLED;
                
            case PREPARING:
                return newStatus == SHIPPING || newStatus == CANCELLED;
                
            case SHIPPING:
                return newStatus == DELIVERED || newStatus == DELIVERY_FAILED;
                
            case DELIVERY_FAILED:
                
                return newStatus == RETURNED;
                
            case DELIVERED:
                // DELIVERED có thể chuyển sang RETURN_REQUESTED hoặc RETURNED
                // Không phải final status vì có thể hoàn trả
                return newStatus == RETURN_REQUESTED || newStatus == RETURNED;
                
            case RETURN_REQUESTED:
                return newStatus == RETURNED || newStatus == DELIVERED; 
                
            default:
                return false;
        }
    }

    public static OrderStatusEnum getNextLogicalStatus(OrderStatusEnum currentStatus) {
        if (currentStatus == null || isFinalStatus(currentStatus)) {
            return null;
        }
        switch (currentStatus) {
            case PENDING:
                return CONFIRMED;
            case CONFIRMED:
                return PREPARING;
            case PREPARING:
                return SHIPPING;
            case SHIPPING:
                return DELIVERED;
            case DELIVERY_FAILED:
                return RETURNED; 
            case DELIVERED:
                // DELIVERED có thể chuyển sang RETURN_REQUESTED nếu cần
                // Hoặc giữ nguyên nếu không có yêu cầu hoàn trả
                return RETURN_REQUESTED;
            case RETURN_REQUESTED:
                return RETURNED;
            default:
                return null;
        }
    }

    public static boolean isFinalStatus(OrderStatusEnum status) {
        // DELIVERED không phải final status vì có thể chuyển sang RETURNED
        // Chỉ CANCELLED và RETURNED là final status thực sự
        return status == CANCELLED || status == RETURNED;
    }

    
    
    /**
     * Kiểm tra khách hàng có thể hủy đơn hàng không
     */
    public static boolean canCustomerCancel(OrderStatusEnum status) {
        return status == PENDING; 
    }
    
    /**
     * Kiểm tra admin có thể hủy đơn hàng không
     */
    public static boolean canAdminCancel(OrderStatusEnum status) {
        return status == PENDING || status == CONFIRMED || status == PREPARING;
    }
    
    /**
     * Kiểm tra khách hàng có thể yêu cầu trả hàng không
     * Chỉ có thể yêu cầu hoàn trả khi đã giao hàng thành công (DELIVERED)
     */
    public static boolean canCustomerReturn(OrderStatusEnum status) {
        return status == DELIVERED;
    }
    
    /**
     * Kiểm tra admin có thể xác nhận đơn hàng không
     */
    public static boolean canAdminConfirm(OrderStatusEnum status) {
        return status == PENDING;
    }
    
    /**
     * Kiểm tra có thể đánh dấu giao hàng thất bại không
     */
    public static boolean canMarkDeliveryFailed(OrderStatusEnum status) {
        return status == SHIPPING;
    }
}

/**
 * Enum cho các lý do giao hàng thất bại
 */
enum DeliveryFailureReason {
    LOST_PACKAGE("lost_package", "Mất hàng", false),
    CUSTOMER_REFUSED("customer_refused", "Khách từ chối nhận", true),
    OTHER("other", "Lý do khác", true);
    
    private final String code;
    private final String displayName;
    private final boolean shouldReturnToStock; 
    
    DeliveryFailureReason(String code, String displayName, boolean shouldReturnToStock) {
        this.code = code;
        this.displayName = displayName;
        this.shouldReturnToStock = shouldReturnToStock;
    }
    
    public String getCode() {
        return code;
    }
    
    public String getDisplayName() {
        return displayName;
    }
    
    public boolean shouldReturnToStock() {
        return shouldReturnToStock;
    }
    
    public static DeliveryFailureReason fromCode(String code) {
        for (DeliveryFailureReason reason : values()) {
            if (reason.code.equals(code)) {
                return reason;
            }
        }
        return null;
    }
} 