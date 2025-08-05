package com.datn.teeshirt.Controller.Admin;

import com.datn.teeshirt.DTO.DashboardStatsDTO;
import com.datn.teeshirt.Service.DashboardService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/admin/api/dashboard")
public class DashboardController {

    @Autowired
    private DashboardService dashboardService;

    @GetMapping("/stats")
    public ResponseEntity<DashboardStatsDTO> getDashboardStats(
            @RequestParam(defaultValue = "today") String period) {
        DashboardStatsDTO stats = dashboardService.getDashboardStats(period);
        return ResponseEntity.ok(stats);
    }

    @GetMapping("/revenue-chart")
    public ResponseEntity<Map<String, Object>> getRevenueChart(
            @RequestParam(defaultValue = "7") int days) {
        Map<String, Object> chartData = dashboardService.getRevenueChartData(days);
        return ResponseEntity.ok(chartData);
    }

    @GetMapping("/order-status-chart")
    public ResponseEntity<Map<String, Object>> getOrderStatusChart() {
        Map<String, Object> chartData = dashboardService.getOrderStatusChartData();
        return ResponseEntity.ok(chartData);
    }

    @GetMapping("/top-products")
    public ResponseEntity<Map<String, Object>> getTopProducts(
            @RequestParam(defaultValue = "10") int limit) {
        Map<String, Object> topProducts = dashboardService.getTopProducts(limit);
        return ResponseEntity.ok(topProducts);
    }

    @GetMapping("/low-stock-products")
    public ResponseEntity<Map<String, Object>> getLowStockProducts(
            @RequestParam(defaultValue = "10") int limit) {
        Map<String, Object> lowStockProducts = dashboardService.getLowStockProducts(limit);
        return ResponseEntity.ok(lowStockProducts);
    }

    @GetMapping("/recent-orders")
    public ResponseEntity<Map<String, Object>> getRecentOrders(
            @RequestParam(defaultValue = "10") int limit) {
        Map<String, Object> recentOrders = dashboardService.getRecentOrders(limit);
        return ResponseEntity.ok(recentOrders);
    }

    @GetMapping("/customer-stats")
    public ResponseEntity<Map<String, Object>> getCustomerStats() {
        Map<String, Object> customerStats = dashboardService.getCustomerStats();
        return ResponseEntity.ok(customerStats);
    }
} 