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
    
    private BigDecimal totalRevenue;
    private BigDecimal onlineRevenue;
    private BigDecimal counterRevenue;
    private BigDecimal averageOrderValue;
    
    
    private Long totalOrders;
    private Long onlineOrders;
    private Long counterOrders;
    private Long pendingOrders;
    private Long confirmedOrders;
    private Long processingOrders;
    private Long shippingOrders;
    private Long completedOrders;
    private Long deliveredOrders;
    private Long cancelledOrders;
    private Long refundedOrders;
    
    
    private Map<String, Long> orderStatusDistribution;
    private Map<String, BigDecimal> revenueByStatus;
    
    
    private Long totalProducts;
    private Long productsSold;
    private Long lowStockProducts;
    private Long outOfStockProducts;
    
    
    private Long totalCustomers;
    private Long newCustomers;
    private Long activeCustomers;
    
    
    private Double conversionRate;
    private Double returnRate;
    private Double customerRetentionRate;
    
    
    private String period;
    private String lastUpdated;
} 