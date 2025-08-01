package com.datn.teeshirt.Entity;

public enum OrderStatusEnum {
    PENDING_PAYMENT("pending_payment", "Chờ thanh toán", "Đơn hàng đã được tạo, chờ thanh toán"),
    PENDING("pending", "Chờ xác nhận", "Đơn hàng đã được tạo, chờ xác nhận"),
    CONFIRMED("confirmed", "Đã xác nhận", "Đơn hàng đã được xác nhận"),
    PROCESSING("processing", "Đang chuẩn bị hàng", "Đơn hàng đang được chuẩn bị"),
    SHIPPING("shipping", "Đang giao hàng", "Đơn hàng đang được giao"),
    DELIVERED("delivered", "Đã giao hàng", "Đơn hàng đã giao thành công"),
    CANCELLED("cancelled", "Đã huỷ", "Đơn hàng đã bị huỷ"),
    RETURNED("returned", "Hoàn trả", "Đơn hàng đã hoàn trả");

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
        // Không cho phép chuyển tiếp từ trạng thái cuối cùng
        if (isFinalStatus(currentStatus)) {
            return false;
        }
        // Chỉ cho phép chuyển tiếp đúng thứ tự
        switch (currentStatus) {
            case PENDING_PAYMENT:
                return newStatus == PENDING || newStatus == CANCELLED;
            case PENDING:
                return newStatus == CONFIRMED || newStatus == CANCELLED;
            case CONFIRMED:
                return newStatus == PROCESSING || newStatus == CANCELLED;
            case PROCESSING:
                return newStatus == SHIPPING || newStatus == CANCELLED;
            case SHIPPING:
                return newStatus == DELIVERED || newStatus == CANCELLED;
            case DELIVERED:
                return newStatus == RETURNED;
            default:
                return false;
        }
    }

    public static OrderStatusEnum getNextLogicalStatus(OrderStatusEnum currentStatus) {
        if (currentStatus == null || isFinalStatus(currentStatus)) {
            return null;
        }
        switch (currentStatus) {
            case PENDING_PAYMENT:
                return PENDING;
            case PENDING:
                return CONFIRMED;
            case CONFIRMED:
                return PROCESSING;
            case PROCESSING:
                return SHIPPING;
            case SHIPPING:
                return DELIVERED;
            case DELIVERED:
                return RETURNED;
            default:
                return null;
        }
    }

    public static boolean isFinalStatus(OrderStatusEnum status) {
        return status == DELIVERED || status == CANCELLED || status == RETURNED;
    }

    public static boolean canBeCancelled(OrderStatusEnum status) {
        return status == PENDING_PAYMENT || status == PENDING || status == CONFIRMED || status == PROCESSING || status == SHIPPING;
    }
} 