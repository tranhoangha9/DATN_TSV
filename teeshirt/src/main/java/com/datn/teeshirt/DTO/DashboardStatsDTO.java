package com.datn.teeshirt.DTO;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.Map;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DashboardStatsDTO {
    // Doanh thu
    private BigDecimal totalRevenue;
    private BigDecimal onlineRevenue;
    private BigDecimal counterRevenue;
    private BigDecimal averageOrderValue;
    
    // Đơn hàng
    private Long totalOrders;
    private Long onlineOrders;
    private Long counterOrders;
    private Long pendingOrders;
    private Long confirmedOrders;
    private Long processingOrders;
    private Long shippingOrders;
    private Long completedOrders;
    private Long cancelledOrders;
    private Long refundedOrders;
    
    // Phân bố trạng thái đơn hàng
    private Map<String, Long> orderStatusDistribution;
    private Map<String, BigDecimal> revenueByStatus;
    
    // Sản phẩm
    private Long totalProducts;
    private Long productsSold;
    private Long lowStockProducts;
    private Long outOfStockProducts;
    
    // Khách hàng
    private Long totalCustomers;
    private Long newCustomers;
    private Long activeCustomers;
    
    // Tỷ lệ
    private Double conversionRate;
    private Double returnRate;
    private Double customerRetentionRate;
    
    // Thời gian
    private String period;
    private String lastUpdated;
} 