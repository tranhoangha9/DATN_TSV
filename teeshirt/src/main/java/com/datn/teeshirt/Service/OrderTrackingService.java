package com.datn.teeshirt.Service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.datn.teeshirt.Entity.Order;
import com.datn.teeshirt.Entity.OrderStatus;
import com.datn.teeshirt.Repository.OrderRepository;
import com.datn.teeshirt.Repository.OrderStatusRepository;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.List;

/**
 * Service để tracking và quản lý delivery information
 * Sử dụng Order_Status table để lấy thông tin tracking thay vì Order.note
 */
@Service
public class OrderTrackingService {
    
    @Autowired
    private OrderRepository orderRepository;
    
    @Autowired
    private OrderStatusRepository orderStatusRepository;
    
    /**
     * Đánh dấu đơn hàng đã giao thành công
     * Tạo OrderStatus mới với status 'delivered' thay vì lưu vào note
     */
    @Transactional
    public void markDelivered(Long orderId, String deliveredBy) {
        Order order = orderRepository.findById(orderId)
            .orElseThrow(() -> new RuntimeException("Không tìm thấy đơn hàng"));
        
        // Tạo OrderStatus mới cho trạng thái 'delivered'
        OrderStatus deliveredStatus = OrderStatus.builder()
            .order(order)
            .statusName("delivered")
            .previousStatus(order.getStatus())
            .updatedBy(deliveredBy)
            .note("Đơn hàng đã giao thành công")
            .isAutomatic(false)
            .build();
        
        orderStatusRepository.save(deliveredStatus);
        
        // Cập nhật trạng thái đơn hàng
        order.setStatus("delivered");
        orderRepository.save(order);
    }
    
    /**
     * Đánh dấu giao hàng thất bại với lý do
     * Tạo OrderStatus mới với status 'delivery_failed' thay vì lưu vào note
     */
    @Transactional
    public void markDeliveryFailed(Long orderId, String failureReason, String reportedBy) {
        Order order = orderRepository.findById(orderId)
            .orElseThrow(() -> new RuntimeException("Không tìm thấy đơn hàng"));
        
        // Tạo OrderStatus mới cho trạng thái 'delivery_failed'
        OrderStatus failedStatus = OrderStatus.builder()
            .order(order)
            .statusName("delivery_failed")
            .previousStatus(order.getStatus())
            .updatedBy(reportedBy)
            .note("Giao hàng thất bại: " + failureReason)
            .isAutomatic(false)
            .build();
        
        orderStatusRepository.save(failedStatus);
        
        // Cập nhật trạng thái đơn hàng
        order.setStatus("delivery_failed");
        orderRepository.save(order);
    }
    
    /**
     * Lấy ngày giao hàng từ Order_Status table
     */
    public LocalDateTime getDeliveredDate(Order order) {
        List<OrderStatus> deliveredStatuses = orderStatusRepository
            .findByOrderIdAndStatusName(order.getOrderId(), "delivered");
        
        if (!deliveredStatuses.isEmpty()) {
            // Lấy trạng thái delivered đầu tiên (gần nhất)
            return deliveredStatuses.get(0).getCreatedAt();
        }
        return null;
    }
    
    /**
     * Lấy ngày giao hàng từ Order_Status table theo orderId
     */
    public LocalDateTime getDeliveredDate(Long orderId) {
        List<OrderStatus> deliveredStatuses = orderStatusRepository
            .findByOrderIdAndStatusName(orderId, "delivered");
        
        if (!deliveredStatuses.isEmpty()) {
            return deliveredStatuses.get(0).getCreatedAt();
        }
        return null;
    }
    
    /**
     * Tính return deadline dựa trên ngày giao hàng + 7 ngày
     */
    public LocalDateTime getReturnDeadline(Order order) {
        LocalDateTime deliveredDate = getDeliveredDate(order);
        if (deliveredDate == null) {
            return null;
        }
        return deliveredDate.plusDays(7);
    }
    
    /**
     * Tính return deadline theo orderId
     */
    public LocalDateTime getReturnDeadline(Long orderId) {
        LocalDateTime deliveredDate = getDeliveredDate(orderId);
        if (deliveredDate == null) {
            return null;
        }
        return deliveredDate.plusDays(7);
    }
    
    /**
     * Kiểm tra có thể return trong 7 ngày không
     */
    public boolean canReturn(Order order) {
        if (!"delivered".equals(order.getStatus())) {
            return false;
        }
        
        LocalDateTime deadline = getReturnDeadline(order);
        if (deadline == null) {
            return false;
        }
        
        // Kiểm tra xem hiện tại có trước deadline không
        return LocalDateTime.now().isBefore(deadline) || LocalDateTime.now().isEqual(deadline);
    }
    
    /**
     * Lấy số ngày còn lại để return
     */
    public long getDaysLeftForReturn(Order order) {
        LocalDateTime deadline = getReturnDeadline(order);
        if (deadline == null) {
            return 0;
        }
        
        LocalDateTime now = LocalDateTime.now();
        if (now.isAfter(deadline)) {
            return 0;
        }
        
        return ChronoUnit.DAYS.between(now, deadline);
    }
    
    /**
     * Đếm số lần giao hàng thất bại từ Order_Status history
     */
    public int getDeliveryAttemptCount(Long orderId) {
        return orderStatusRepository.countByOrderOrderIdAndStatusName(orderId, "delivery_failed");
    }
    
    /**
     * Lấy lý do giao hàng thất bại gần nhất từ Order_Status
     */
    public String getLatestDeliveryFailureReason(Order order) {
        List<OrderStatus> failedStatuses = orderStatusRepository
            .findByOrderIdAndStatusName(order.getOrderId(), "delivery_failed");
        
        if (!failedStatuses.isEmpty()) {
            // Lấy trạng thái delivery_failed gần nhất
            OrderStatus latestFailure = failedStatuses.get(0);
            return latestFailure.getNote();
        }
        return null;
    }
    
    /**
     * Lấy thông tin người báo cáo giao hàng thất bại gần nhất
     */
    public String getLatestDeliveryFailureReportedBy(Order order) {
        List<OrderStatus> failedStatuses = orderStatusRepository
            .findByOrderIdAndStatusName(order.getOrderId(), "delivery_failed");
        
        if (!failedStatuses.isEmpty()) {
            return failedStatuses.get(0).getUpdatedBy();
        }
        return null;
    }
    
    /**
     * Lấy ngày giao hàng thất bại gần nhất
     */
    public LocalDateTime getLatestDeliveryFailureDate(Order order) {
        List<OrderStatus> failedStatuses = orderStatusRepository
            .findByOrderIdAndStatusName(order.getOrderId(), "delivery_failed");
        
        if (!failedStatuses.isEmpty()) {
            return failedStatuses.get(0).getCreatedAt();
        }
        return null;
    }
    
    /**
     * Format thông tin tracking cho hiển thị
     */
    public String getTrackingDisplayInfo(Order order) {
        StringBuilder info = new StringBuilder();
        
        // Lấy thông tin từ Order_Status thay vì note
        LocalDateTime deliveredDate = getDeliveredDate(order);
        if (deliveredDate != null) {
            info.append("Giao hàng: ").append(deliveredDate.format(DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm")));
            
            LocalDateTime deadline = getReturnDeadline(order);
            if (deadline != null) {
                long daysLeft = getDaysLeftForReturn(order);
                if (daysLeft > 0) {
                    info.append(" (Còn ").append(daysLeft).append(" ngày để trả hàng)");
                } else {
                    info.append(" (Hết hạn trả hàng)");
                }
            }
        }
        
        // Lấy thông tin giao hàng thất bại từ Order_Status
        String failureReason = getLatestDeliveryFailureReason(order);
        if (failureReason != null) {
            int attempts = getDeliveryAttemptCount(order.getOrderId());
            info.append(" | Lý do thất bại (lần ").append(attempts).append("): ").append(failureReason);
        }
        
        return info.toString();
    }
    
    /**
     * Lấy lịch sử trạng thái đơn hàng
     */
    public List<OrderStatus> getOrderStatusHistory(Long orderId) {
        return orderStatusRepository.findStatusHistoryByOrderId(orderId);
    }
    
    /**
     * Lấy trạng thái hiện tại của đơn hàng
     */
    public OrderStatus getCurrentOrderStatus(Long orderId) {
        return orderStatusRepository.findLatestByOrderId(orderId);
    }
}
