package com.datn.teeshirt.Entity;

public enum OrderStatusEnum {
    PENDING("pending", "Chờ xác nhận", "Đơn hàng đã được tạo, chờ xác nhận"),
    CONFIRMED("confirmed", "Đã xác nhận", "Đơn hàng đã được xác nhận"),
    PROCESSING("processing", "Đang xử lý", "Đơn hàng đang được xử lý"),
    SHIPPING("shipping", "Đang giao", "Đơn hàng đang được giao"),
    DELIVERED("delivered", "Đã giao", "Đơn hàng đã giao thành công"),
    CANCELLED("cancelled", "Đã huỷ", "Đơn hàng đã bị huỷ"),
    RETURNED("returned", "Trả hàng", "Đơn hàng đã trả hàng");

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
            case PENDING:
                return newStatus == CONFIRMED || newStatus == CANCELLED;
            case CONFIRMED:
                return newStatus == PROCESSING;
            case PROCESSING:
                return newStatus == SHIPPING;
            case SHIPPING:
                return newStatus == DELIVERED;
            case DELIVERED:
                return newStatus == RETURNED; // Cho phép chuyển sang returned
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
                return PROCESSING;
            case PROCESSING:
                return SHIPPING;
            case SHIPPING:
                return DELIVERED;
            case DELIVERED:
                return RETURNED; // Có thể chuyển sang returned
            default:
                return null;
        }
    }

    public static boolean isFinalStatus(OrderStatusEnum status) {
        return status == DELIVERED || status == CANCELLED || status == RETURNED;
    }

    public static boolean canBeCancelled(OrderStatusEnum status) {
        // Chỉ cho phép hủy đơn hàng ở trạng thái PENDING (chờ xác nhận)
        return status == PENDING;
    }
} 