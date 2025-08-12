package com.datn.teeshirt.Service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.datn.teeshirt.Entity.Order;
import com.datn.teeshirt.Repository.OrderRepository;
import com.datn.teeshirt.Repository.OrderStatusRepository;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Service để tracking và quản lý delivery information
 * Sử dụng Orders.note để lưu metadata thay vì tạo bảng mới
 */
@Service
public class OrderTrackingService {
    
    @Autowired
    private OrderRepository orderRepository;
    
    @Autowired
    private OrderStatusRepository orderStatusRepository;
    
    /**
     * Đánh dấu đơn hàng đã giao thành công
     * Lưu delivered_date và return_deadline vào Orders.note
     */
    @Transactional
    public void markDelivered(Long orderId, String deliveredBy) {
        Order order = orderRepository.findById(orderId)
            .orElseThrow(() -> new RuntimeException("Không tìm thấy đơn hàng"));
        
        LocalDateTime deliveredDate = LocalDateTime.now();
        LocalDateTime returnDeadline = deliveredDate.plusDays(7);
        
        // Tạo tracking info để lưu vào note
        String trackingInfo = String.format(
            "[TRACKING]DELIVERED_DATE:%s|RETURN_DEADLINE:%s|CAN_RETURN:true",
            deliveredDate.toString(),
            returnDeadline.toString()
        );
        
        // Append vào note hiện tại
        String currentNote = order.getNote() != null ? order.getNote() : "";
        String newNote = currentNote.trim();
        if (!newNote.isEmpty()) {
            newNote += " ";
        }
        newNote += trackingInfo;
        
        order.setNote(newNote);
        orderRepository.save(order);
    }
    
    /**
     * Đánh dấu giao hàng thất bại với lý do
     */
    @Transactional
    public void markDeliveryFailed(Long orderId, String failureReason, String reportedBy) {
        Order order = orderRepository.findById(orderId)
            .orElseThrow(() -> new RuntimeException("Không tìm thấy đơn hàng"));
        
        // Đếm số lần thất bại
        int attemptNumber = getDeliveryAttemptCount(orderId) + 1;
        
        // Tạo failure info
        String failureInfo = String.format(
            "[FAILURE_%d]REASON:%s|REPORTED_BY:%s|ATTEMPT_DATE:%s",
            attemptNumber,
            failureReason,
            reportedBy,
            LocalDateTime.now().toString()
        );
        
        // Append vào note
        String currentNote = order.getNote() != null ? order.getNote() : "";
        String newNote = currentNote.trim();
        if (!newNote.isEmpty()) {
            newNote += " ";
        }
        newNote += failureInfo;
        
        order.setNote(newNote);
        orderRepository.save(order);
    }
    
    /**
     * Extract delivered date từ Orders.note
     */
    public LocalDateTime getDeliveredDate(Order order) {
        if (order.getNote() == null) {
            return null;
        }
        
        Pattern pattern = Pattern.compile("DELIVERED_DATE:([^|\\]]+)");
        Matcher matcher = pattern.matcher(order.getNote());
        
        if (matcher.find()) {
            try {
                return LocalDateTime.parse(matcher.group(1));
            } catch (Exception e) {
                return null;
            }
        }
        return null;
    }
    
    /**
     * Extract return deadline từ Orders.note
     */
    public LocalDateTime getReturnDeadline(Order order) {
        if (order.getNote() == null) {
            return null;
        }
        
        Pattern pattern = Pattern.compile("RETURN_DEADLINE:([^|\\]]+)");
        Matcher matcher = pattern.matcher(order.getNote());
        
        if (matcher.find()) {
            try {
                return LocalDateTime.parse(matcher.group(1));
            } catch (Exception e) {
                return null;
            }
        }
        return null;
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
        
        return LocalDateTime.now().isBefore(deadline);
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
        
        return java.time.Duration.between(now, deadline).toDays();
    }
    
    /**
     * Đếm số lần giao hàng thất bại từ Order_Status history
     */
    public int getDeliveryAttemptCount(Long orderId) {
        return orderStatusRepository.countByOrderOrderIdAndStatusName(orderId, "delivery_failed");
    }
    
    /**
     * Lấy lý do giao hàng thất bại gần nhất
     */
    public String getLatestDeliveryFailureReason(Order order) {
        if (order.getNote() == null) {
            return null;
        }
        
        // Tìm failure info với số attempt cao nhất
        Pattern pattern = Pattern.compile("\\[FAILURE_(\\d+)\\]REASON:([^|]+)");
        Matcher matcher = pattern.matcher(order.getNote());
        
        String latestReason = null;
        int maxAttempt = 0;
        
        while (matcher.find()) {
            int attempt = Integer.parseInt(matcher.group(1));
            if (attempt > maxAttempt) {
                maxAttempt = attempt;
                latestReason = matcher.group(2);
            }
        }
        
        return latestReason;
    }
    
    /**
     * Format thông tin tracking cho hiển thị
     */
    public String getTrackingDisplayInfo(Order order) {
        StringBuilder info = new StringBuilder();
        
        // Delivered info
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
        
        // Failure info
        String failureReason = getLatestDeliveryFailureReason(order);
        if (failureReason != null) {
            int attempts = getDeliveryAttemptCount(order.getOrderId());
            info.append(" | Lý do thất bại (lần ").append(attempts).append("): ").append(failureReason);
        }
        
        return info.toString();
    }
    
    /**
     * Cleanup note - remove old tracking info when status changes
     */
    @Transactional
    public void cleanupTrackingInfo(Long orderId, String keepType) {
        Order order = orderRepository.findById(orderId).orElse(null);
        if (order == null || order.getNote() == null) {
            return;
        }
        
        String note = order.getNote();
        
        // Remove tracking info but keep failure info, or vice versa
        if ("tracking".equals(keepType)) {
            note = note.replaceAll("\\[FAILURE_\\d+\\][^\\]]*\\]", "").trim();
        } else if ("failure".equals(keepType)) {
            note = note.replaceAll("\\[TRACKING\\][^\\]]*\\]", "").trim();
        }
        
        order.setNote(note.isEmpty() ? null : note);
        orderRepository.save(order);
    }
}
