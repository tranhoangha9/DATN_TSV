package com.datn.teeshirt.DTO;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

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
    private Long completedOrders;
    private Long cancelledOrders;
    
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