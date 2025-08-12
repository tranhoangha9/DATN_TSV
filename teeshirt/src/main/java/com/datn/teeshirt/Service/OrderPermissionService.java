package com.datn.teeshirt.Service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.datn.teeshirt.Entity.Order;
import com.datn.teeshirt.Entity.OrderStatusEnum;

import java.time.LocalDateTime;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Service để kiểm tra quyền hạn thao tác với đơn hàng
 * Theo business rules mới cho quy trình đơn hàng
 */
@Service
public class OrderPermissionService {
    
    @Autowired
    private OrderTrackingService orderTrackingService;
    
    /**
     * Kiểm tra khách hàng có thể hủy đơn hàng không
     * Rule: Chỉ cho phép hủy khi đơn hàng ở trạng thái PENDING
     */
    public boolean canCustomerCancelOrder(Order order, Long customerId) {
        // Kiểm tra ownership
        if (order.getCustomer() == null || !order.getCustomer().getCustomerId().equals(customerId)) {
            return false;
        }
        
        // Kiểm tra trạng thái
        OrderStatusEnum status = OrderStatusEnum.fromCode(order.getStatus());
        return status != null && OrderStatusEnum.canCustomerCancel(status);
    }
    
    /**
     * Kiểm tra khách hàng có thể yêu cầu trả hàng không
     * Rule: Chỉ cho phép khi delivered và trong vòng 7 ngày
     */
    public boolean canCustomerRequestReturn(Order order, Long customerId) {
        // Kiểm tra ownership
        if (order.getCustomer() == null || !order.getCustomer().getCustomerId().equals(customerId)) {
            return false;
        }
        
        // Kiểm tra trạng thái
        OrderStatusEnum status = OrderStatusEnum.fromCode(order.getStatus());
        if (!OrderStatusEnum.canCustomerReturn(status)) {
            return false;
        }
        
        // Kiểm tra deadline 7 ngày từ Orders.note
        return orderTrackingService.canReturn(order);
    }
    
    /**
     * Kiểm tra admin có thể hủy đơn hàng không
     * Rule: Có thể hủy ở pending, confirmed, preparing
     */
    public boolean canAdminCancelOrder(Order order) {
        OrderStatusEnum status = OrderStatusEnum.fromCode(order.getStatus());
        return status != null && OrderStatusEnum.canAdminCancel(status);
    }
    
    /**
     * Kiểm tra admin có thể xác nhận đơn hàng không
     * Rule: Chỉ có thể xác nhận khi pending
     */
    public boolean canAdminConfirmOrder(Order order) {
        OrderStatusEnum status = OrderStatusEnum.fromCode(order.getStatus());
        return status != null && OrderStatusEnum.canAdminConfirm(status);
    }
    
    /**
     * Kiểm tra có thể đánh dấu giao hàng thất bại không
     * Rule: Chỉ khi đang shipping
     */
    public boolean canMarkDeliveryFailed(Order order) {
        OrderStatusEnum status = OrderStatusEnum.fromCode(order.getStatus());
        return status != null && OrderStatusEnum.canMarkDeliveryFailed(status);
    }
    
    /**
     * Kiểm tra có thể chuyển trạng thái không
     */
    public boolean canTransitionTo(Order order, String newStatus) {
        OrderStatusEnum currentStatus = OrderStatusEnum.fromCode(order.getStatus());
        OrderStatusEnum targetStatus = OrderStatusEnum.fromCode(newStatus);
        
        return OrderStatusEnum.canTransitionTo(currentStatus, targetStatus);
    }
    
    /**
     * Lấy danh sách trạng thái tiếp theo có thể chuyển
     */
    public java.util.List<String> getAvailableNextStatuses(Order order) {
        OrderStatusEnum currentStatus = OrderStatusEnum.fromCode(order.getStatus());
        java.util.List<String> availableStatuses = new java.util.ArrayList<>();
        
        if (currentStatus == null) {
            return availableStatuses;
        }
        
        // Check all possible transitions
        for (OrderStatusEnum status : OrderStatusEnum.values()) {
            if (OrderStatusEnum.canTransitionTo(currentStatus, status)) {
                availableStatuses.add(status.getCode());
            }
        }
        
        return availableStatuses;
    }
    
    /**
     * Kiểm tra xem có thể thử giao lại không
     * Rule: Khi delivery_failed
     */
    public boolean canRetryDelivery(Order order) {
        return "delivery_failed".equals(order.getStatus());
    }
    
    /**
     * Lấy số lần giao hàng thất bại từ note
     */
    public int getDeliveryFailureCount(Order order) {
        if (order.getNote() == null) {
            return 0;
        }
        
        Pattern pattern = Pattern.compile("Lần thử: (\\d+)");
        Matcher matcher = pattern.matcher(order.getNote());
        
        int maxAttempt = 0;
        while (matcher.find()) {
            int attempt = Integer.parseInt(matcher.group(1));
            maxAttempt = Math.max(maxAttempt, attempt);
        }
        
        return maxAttempt;
    }
    
    /**
     * Kiểm tra có thể tự động hủy do quá thời hạn không
     */
    public boolean canAutoCancel(Order order) {
        if (!"pending".equals(order.getStatus())) {
            return false;
        }
        
        // Quá 24 giờ kể từ khi tạo
        LocalDateTime cutoff = LocalDateTime.now().minusHours(24);
        return order.getCreatedAt().isBefore(cutoff);
    }
}
