package com.datn.teeshirt.Service;

import com.datn.teeshirt.Repository.OrderRepository;
import com.datn.teeshirt.Repository.ProductVariantRepository;
import com.datn.teeshirt.Repository.ReturnRequestRepository;
import com.datn.teeshirt.Repository.PromotionRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class NotificationService {
    
    @Autowired
    private OrderRepository orderRepository;
    
    @Autowired
    private ProductVariantRepository productVariantRepository;
    
    @Autowired
    private ReturnRequestRepository returnRequestRepository;
    
    @Autowired
    private PromotionRepository promotionRepository;
    
    /**
     * Lấy tất cả thông báo hiện tại
     */
    public Map<String, Object> getAllNotifications() {
        Map<String, Object> notifications = new HashMap<>();
        
        // Đếm đơn hàng mới (trong 24h qua)
        long newOrders = getNewOrdersCount();
        notifications.put("newOrders", newOrders);
        
        // Đếm sản phẩm tồn kho thấp
        long lowStockProducts = getLowStockProductsCount();
        notifications.put("lowStockProducts", lowStockProducts);
        
        // Đếm sản phẩm hết hàng
        long outOfStockProducts = getOutOfStockProductsCount();
        notifications.put("outOfStockProducts", outOfStockProducts);
        
        // Đếm yêu cầu trả hàng chưa xử lý
        long pendingRefunds = getPendingRefundsCount();
        notifications.put("pendingRefunds", pendingRefunds);
        
        // Đếm khuyến mãi sắp hết hạn
        long expiringPromotions = getExpiringPromotionsCount();
        notifications.put("expiringPromotions", expiringPromotions);
        
        // Tổng số thông báo
        long totalNotifications = newOrders + lowStockProducts + outOfStockProducts + pendingRefunds + expiringPromotions;
        notifications.put("totalNotifications", totalNotifications);
        
        return notifications;
    }
    
    /**
     * Lấy danh sách chi tiết thông báo
     */
    public List<Map<String, Object>> getNotificationDetails() {
        List<Map<String, Object>> notifications = new ArrayList<>();
        
        // Thông báo đơn hàng mới
        long newOrders = getNewOrdersCount();
        if (newOrders > 0) {
            Map<String, Object> notification = new HashMap<>();
            notification.put("type", "ORDER_NEW");
            notification.put("title", "Đơn hàng mới");
            notification.put("message", "Có " + newOrders + " đơn hàng mới trong 24h qua");
            notification.put("icon", "fa-shopping-cart");
            notification.put("color", "text-primary");
            notification.put("count", newOrders);
            notification.put("url", "/admin/order");
            notifications.add(notification);
        }
        
        // Thông báo sản phẩm tồn kho thấp
        long lowStockProducts = getLowStockProductsCount();
        if (lowStockProducts > 0) {
            Map<String, Object> notification = new HashMap<>();
            notification.put("type", "LOW_STOCK");
            notification.put("title", "Sản phẩm tồn kho thấp");
            notification.put("message", "Có " + lowStockProducts + " sản phẩm có tồn kho dưới 10");
            notification.put("icon", "fa-exclamation-triangle");
            notification.put("color", "text-warning");
            notification.put("count", lowStockProducts);
            notification.put("url", "/admin/product");
            notifications.add(notification);
        }
        
        // Thông báo sản phẩm hết hàng
        long outOfStockProducts = getOutOfStockProductsCount();
        if (outOfStockProducts > 0) {
            Map<String, Object> notification = new HashMap<>();
            notification.put("type", "OUT_OF_STOCK");
            notification.put("title", "Sản phẩm hết hàng");
            notification.put("message", "Có " + outOfStockProducts + " sản phẩm đã hết hàng");
            notification.put("icon", "fa-times-circle");
            notification.put("color", "text-danger");
            notification.put("count", outOfStockProducts);
            notification.put("url", "/admin/product");
            notifications.add(notification);
        }
        
        // Thông báo yêu cầu trả hàng
        long pendingRefunds = getPendingRefundsCount();
        if (pendingRefunds > 0) {
            Map<String, Object> notification = new HashMap<>();
            notification.put("type", "REFUND_REQUEST");
            notification.put("title", "Yêu cầu trả hàng");
            notification.put("message", "Có " + pendingRefunds + " yêu cầu trả hàng chưa xử lý");
            notification.put("icon", "fa-undo");
            notification.put("color", "text-warning");
            notification.put("count", pendingRefunds);
            notification.put("url", "/admin/refund-management");
            notifications.add(notification);
        }
        
        // Thông báo khuyến mãi sắp hết hạn
        long expiringPromotions = getExpiringPromotionsCount();
        if (expiringPromotions > 0) {
            Map<String, Object> notification = new HashMap<>();
            notification.put("type", "PROMOTION_EXPIRING");
            notification.put("title", "Khuyến mãi sắp hết hạn");
            notification.put("message", "Có " + expiringPromotions + " khuyến mãi sắp hết hạn trong 7 ngày tới");
            notification.put("icon", "fa-clock");
            notification.put("color", "text-info");
            notification.put("count", expiringPromotions);
            notification.put("url", "/admin/promotion");
            notifications.add(notification);
        }
        
        return notifications;
    }
    
    /**
     * Đếm đơn hàng mới trong 24h qua
     */
    private long getNewOrdersCount() {
        try {
            java.time.LocalDateTime yesterday = java.time.LocalDateTime.now().minusHours(24);
            return orderRepository.countByDateRange(yesterday, java.time.LocalDateTime.now());
        } catch (Exception e) {
            return 0;
        }
    }
    
    /**
     * Đếm sản phẩm có tồn kho dưới 10
     */
    private long getLowStockProductsCount() {
        try {
            return productVariantRepository.countLowStockProducts();
        } catch (Exception e) {
            return 0;
        }
    }
    
    /**
     * Đếm sản phẩm hết hàng
     */
    private long getOutOfStockProductsCount() {
        try {
            return productVariantRepository.countOutOfStockProducts();
        } catch (Exception e) {
            return 0;
        }
    }
    
    /**
     * Đếm yêu cầu trả hàng chưa xử lý
     */
    private long getPendingRefundsCount() {
        try {
            return returnRequestRepository.countByReturnStatus(com.datn.teeshirt.Entity.ReturnRequest.ReturnStatus.pending);
        } catch (Exception e) {
            return 0;
        }
    }
    
    /**
     * Đếm khuyến mãi sắp hết hạn trong 7 ngày tới
     */
    private long getExpiringPromotionsCount() {
        try {
            // Tạm thời return 0 vì PromotionRepository chưa có method này
            // Có thể thêm method sau nếu cần
            return 0;
        } catch (Exception e) {
            return 0;
        }
    }
} 