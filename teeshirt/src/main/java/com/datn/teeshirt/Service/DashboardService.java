package com.datn.teeshirt.Service;

import com.datn.teeshirt.DTO.DashboardStatsDTO;
import com.datn.teeshirt.Entity.*;
import com.datn.teeshirt.Repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class DashboardService {

    @Autowired
    private OrderRepository orderRepository;
    
    @Autowired
    private ProductRepository productRepository;
    
    @Autowired
    private CustomerRepository customerRepository;
    
    @Autowired
    private ProductVariantRepository productVariantRepository;
    
    @Autowired
    private OrderItemRepository orderItemRepository;

    public DashboardStatsDTO getDashboardStats(String period) {
        LocalDateTime startDate = getStartDate(period);
        LocalDateTime endDate = LocalDateTime.now();
        
        // Tính toán doanh thu (chỉ đơn hàng đã được xác nhận thanh toán)
        BigDecimal totalRevenue = calculateTotalRevenue(startDate, endDate);
        BigDecimal onlineRevenue = calculateOnlineRevenue(startDate, endDate);
        BigDecimal counterRevenue = calculateCounterRevenue(startDate, endDate);
        BigDecimal averageOrderValue = calculateAverageOrderValue(startDate, endDate);
        
        // Tính toán đơn hàng
        Long totalOrders = countTotalOrders(startDate, endDate);
        Long onlineOrders = countOnlineOrders(startDate, endDate);
        Long counterOrders = countCounterOrders(startDate, endDate);
        Long pendingOrders = countOrdersByStatus("pending", startDate, endDate);
        Long confirmedOrders = countOrdersByStatus("confirmed", startDate, endDate);
        Long processingOrders = countOrdersByStatus("processing", startDate, endDate);
        Long shippingOrders = countOrdersByStatus("shipping", startDate, endDate);
        Long completedOrders = countOrdersByStatus("completed", startDate, endDate);
        Long cancelledOrders = countOrdersByStatus("cancelled", startDate, endDate);
        Long refundedOrders = countOrdersByStatus("refunded", startDate, endDate);
        
        // Phân bố trạng thái đơn hàng
        Map<String, Long> orderStatusDistribution = getOrderStatusDistribution(startDate, endDate);
        Map<String, BigDecimal> revenueByStatus = getRevenueByStatus(startDate, endDate);
        
        // Tính toán sản phẩm
        Long totalProducts = productRepository.count();
        Long productsSold = countProductsSold(startDate, endDate);
        Long lowStockProducts = countLowStockProducts();
        Long outOfStockProducts = countOutOfStockProducts();
        
        // Tính toán khách hàng
        Long totalCustomers = customerRepository.count();
        Long newCustomers = countNewCustomers(startDate, endDate);
        Long activeCustomers = countActiveCustomers(startDate, endDate);
        
        // Tính toán tỷ lệ
        Double conversionRate = calculateConversionRate(startDate, endDate);
        Double returnRate = calculateReturnRate(startDate, endDate);
        Double customerRetentionRate = calculateCustomerRetentionRate(startDate, endDate);
        
        return DashboardStatsDTO.builder()
                .totalRevenue(totalRevenue)
                .onlineRevenue(onlineRevenue)
                .counterRevenue(counterRevenue)
                .averageOrderValue(averageOrderValue)
                .totalOrders(totalOrders)
                .onlineOrders(onlineOrders)
                .counterOrders(counterOrders)
                .pendingOrders(pendingOrders)
                .confirmedOrders(confirmedOrders)
                .processingOrders(processingOrders)
                .shippingOrders(shippingOrders)
                .completedOrders(completedOrders)
                .cancelledOrders(cancelledOrders)
                .refundedOrders(refundedOrders)
                .orderStatusDistribution(orderStatusDistribution)
                .revenueByStatus(revenueByStatus)
                .totalProducts(totalProducts)
                .productsSold(productsSold)
                .lowStockProducts(lowStockProducts)
                .outOfStockProducts(outOfStockProducts)
                .totalCustomers(totalCustomers)
                .newCustomers(newCustomers)
                .activeCustomers(activeCustomers)
                .conversionRate(conversionRate)
                .returnRate(returnRate)
                .customerRetentionRate(customerRetentionRate)
                .period(period)
                .lastUpdated(LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss")))
                .build();
    }

    public Map<String, Object> getRevenueChartData(int days) {
        List<Map<String, Object>> data = new ArrayList<>();
        LocalDateTime endDate = LocalDateTime.now();
        
        for (int i = days - 1; i >= 0; i--) {
            LocalDateTime date = endDate.minusDays(i);
            LocalDateTime startOfDay = date.toLocalDate().atStartOfDay();
            LocalDateTime endOfDay = date.toLocalDate().atTime(23, 59, 59);
            
            BigDecimal onlineRevenue = calculateOnlineRevenue(startOfDay, endOfDay);
            BigDecimal counterRevenue = calculateCounterRevenue(startOfDay, endOfDay);
            
            Map<String, Object> dayData = new HashMap<>();
            dayData.put("date", date.format(DateTimeFormatter.ofPattern("dd/MM")));
            dayData.put("onlineRevenue", onlineRevenue);
            dayData.put("counterRevenue", counterRevenue);
            dayData.put("totalRevenue", onlineRevenue.add(counterRevenue));
            
            data.add(dayData);
        }
        
        Map<String, Object> result = new HashMap<>();
        result.put("labels", data.stream().map(d -> d.get("date")).collect(Collectors.toList()));
        result.put("onlineRevenue", data.stream().map(d -> d.get("onlineRevenue")).collect(Collectors.toList()));
        result.put("counterRevenue", data.stream().map(d -> d.get("counterRevenue")).collect(Collectors.toList()));
        result.put("totalRevenue", data.stream().map(d -> d.get("totalRevenue")).collect(Collectors.toList()));
        
        return result;
    }

    public Map<String, Object> getOrderStatusChartData() {
        Map<String, Object> result = new HashMap<>();
        
        // Lấy phân bố trạng thái đơn hàng
        Map<String, Long> statusDistribution = getOrderStatusDistribution(null, null);
        
        // Chuẩn bị dữ liệu cho biểu đồ
        List<String> labels = new ArrayList<>();
        List<Long> data = new ArrayList<>();
        List<String> colors = Arrays.asList("#FFCE56", "#36A2EB", "#4BC0C0", "#FF6384", "#9966FF", "#FF9F40", "#C9CBCF");
        
        // Map trạng thái sang tiếng Việt
        Map<String, String> statusLabels = new HashMap<>();
        statusLabels.put("pending", "Chờ xử lý");
        statusLabels.put("confirmed", "Đã xác nhận");
        statusLabels.put("processing", "Đang xử lý");
        statusLabels.put("shipping", "Đang giao");
        statusLabels.put("completed", "Hoàn thành");
        statusLabels.put("cancelled", "Đã hủy");
        statusLabels.put("refunded", "Đã hoàn tiền");
        
        // Thêm dữ liệu theo thứ tự
        String[] statusOrder = {"pending", "confirmed", "processing", "shipping", "completed", "cancelled", "refunded"};
        int colorIndex = 0;
        
        for (String status : statusOrder) {
            Long count = statusDistribution.getOrDefault(status, 0L);
            if (count > 0) {
                labels.add(statusLabels.getOrDefault(status, status));
                data.add(count);
                colorIndex++;
            }
        }
        
        result.put("labels", labels);
        result.put("data", data);
        result.put("colors", colors.subList(0, Math.min(colorIndex, colors.size())));
        
        return result;
    }

    public Map<String, Object> getTopProducts(int limit) {
        LocalDateTime startDate = LocalDateTime.now().minusDays(30); // Lấy dữ liệu 30 ngày gần đây
        LocalDateTime endDate = LocalDateTime.now();
        List<Map<String, Object>> topProducts = orderItemRepository.findTopProducts(startDate, endDate, limit);
        
        Map<String, Object> result = new HashMap<>();
        result.put("products", topProducts);
        
        return result;
    }

    public Map<String, Object> getLowStockProducts(int limit) {
        List<Map<String, Object>> lowStockProducts = productVariantRepository.findLowStockProducts(limit);
        
        Map<String, Object> result = new HashMap<>();
        result.put("products", lowStockProducts);
        
        return result;
    }

    public Map<String, Object> getRecentOrders(int limit) {
        List<Order> recentOrders = orderRepository.findRecentOrders(limit);
        
        List<Map<String, Object>> ordersData = recentOrders.stream()
                .limit(limit) // Limit ở Java level
                .map(order -> {
                    Map<String, Object> orderData = new HashMap<>();
                    orderData.put("orderId", order.getOrderId());
                    orderData.put("customerName", order.getCustomer() != null ? order.getCustomer().getName() : "Khách lẻ");
                    orderData.put("totalAmount", order.getTotalAmount());
                    orderData.put("status", order.getStatus());
                    orderData.put("createdAt", order.getCreatedAt());
                    return orderData;
                })
                .collect(Collectors.toList());
        
        Map<String, Object> result = new HashMap<>();
        result.put("orders", ordersData);
        
        return result;
    }

    public Map<String, Object> getCustomerStats() {
        Long totalCustomers = customerRepository.count();
        Long newCustomersThisMonth = countNewCustomers(
                LocalDateTime.now().withDayOfMonth(1).withHour(0).withMinute(0).withSecond(0),
                LocalDateTime.now()
        );
        Long activeCustomers = countActiveCustomers(
                LocalDateTime.now().minusDays(30),
                LocalDateTime.now()
        );
        
        Map<String, Object> result = new HashMap<>();
        result.put("totalCustomers", totalCustomers);
        result.put("newCustomersThisMonth", newCustomersThisMonth);
        result.put("activeCustomers", activeCustomers);
        result.put("customerGrowthRate", calculateCustomerGrowthRate());
        
        return result;
    }

    // Helper methods
    private LocalDateTime getStartDate(String period) {
        LocalDateTime now = LocalDateTime.now();
        switch (period.toLowerCase()) {
            case "today":
                return now.toLocalDate().atStartOfDay();
            case "week":
                return now.minusDays(7);
            case "month":
                return now.minusDays(30);
            case "year":
                return now.minusDays(365);
            default:
                return now.toLocalDate().atStartOfDay();
        }
    }

    private BigDecimal calculateTotalRevenue(LocalDateTime startDate, LocalDateTime endDate) {
        return orderRepository.calculateTotalRevenue(startDate, endDate);
    }

    private BigDecimal calculateOnlineRevenue(LocalDateTime startDate, LocalDateTime endDate) {
        return orderRepository.calculateRevenueByType("online", startDate, endDate);
    }

    private BigDecimal calculateCounterRevenue(LocalDateTime startDate, LocalDateTime endDate) {
        return orderRepository.calculateRevenueByType("offline", startDate, endDate);
    }

    private BigDecimal calculateAverageOrderValue(LocalDateTime startDate, LocalDateTime endDate) {
        BigDecimal totalRevenue = calculateTotalRevenue(startDate, endDate);
        Long totalOrders = countTotalOrders(startDate, endDate);
        
        if (totalOrders > 0) {
            return totalRevenue.divide(BigDecimal.valueOf(totalOrders), 2, RoundingMode.HALF_UP);
        }
        return BigDecimal.ZERO;
    }

    private Long countTotalOrders(LocalDateTime startDate, LocalDateTime endDate) {
        return orderRepository.countByDateRange(startDate, endDate);
    }

    private Long countOnlineOrders(LocalDateTime startDate, LocalDateTime endDate) {
        return orderRepository.countByTypeAndDateRange("online", startDate, endDate);
    }

    private Long countCounterOrders(LocalDateTime startDate, LocalDateTime endDate) {
        return orderRepository.countByTypeAndDateRange("offline", startDate, endDate);
    }

    private Long countOrdersByStatus(String status, LocalDateTime startDate, LocalDateTime endDate) {
        return orderRepository.countByStatusAndDateRange(status, startDate, endDate);
    }

    private Long countProductsSold(LocalDateTime startDate, LocalDateTime endDate) {
        return orderItemRepository.countProductsSoldByDateRange(startDate, endDate);
    }

    private Long countLowStockProducts() {
        return productVariantRepository.countLowStockProducts();
    }

    private Long countOutOfStockProducts() {
        return productVariantRepository.countOutOfStockProducts();
    }

    private Long countNewCustomers(LocalDateTime startDate, LocalDateTime endDate) {
        return customerRepository.countNewCustomers(startDate, endDate);
    }

    private Long countActiveCustomers(LocalDateTime startDate, LocalDateTime endDate) {
        return customerRepository.countActiveCustomers(startDate, endDate);
    }

    private Double calculateConversionRate(LocalDateTime startDate, LocalDateTime endDate) {
        // Logic tính tỷ lệ chuyển đổi (visitors to customers)
        return 0.0; // Placeholder
    }

    private Double calculateReturnRate(LocalDateTime startDate, LocalDateTime endDate) {
        // Logic tính tỷ lệ trả hàng
        return 0.0; // Placeholder
    }

    private Double calculateCustomerRetentionRate(LocalDateTime startDate, LocalDateTime endDate) {
        // Logic tính tỷ lệ khách hàng quay lại
        return 0.0; // Placeholder
    }

    private Double calculateCustomerGrowthRate() {
        // Logic tính tỷ lệ tăng trưởng khách hàng
        return 0.0; // Placeholder
    }
    
    // Thêm method để lấy phân bố trạng thái đơn hàng
    private Map<String, Long> getOrderStatusDistribution(LocalDateTime startDate, LocalDateTime endDate) {
        List<Object[]> results = orderRepository.getOrderStatusDistribution(startDate, endDate);
        Map<String, Long> distribution = new HashMap<>();
        
        for (Object[] result : results) {
            String status = (String) result[0];
            Long count = (Long) result[1];
            distribution.put(status, count);
        }
        
        return distribution;
    }
    
    // Thêm method để lấy doanh thu theo trạng thái
    private Map<String, BigDecimal> getRevenueByStatus(LocalDateTime startDate, LocalDateTime endDate) {
        List<Object[]> results = orderRepository.getRevenueByStatus(startDate, endDate);
        Map<String, BigDecimal> revenueByStatus = new HashMap<>();
        
        for (Object[] result : results) {
            String status = (String) result[0];
            BigDecimal revenue = (BigDecimal) result[1];
            revenueByStatus.put(status, revenue);
        }
        
        return revenueByStatus;
    }
} 