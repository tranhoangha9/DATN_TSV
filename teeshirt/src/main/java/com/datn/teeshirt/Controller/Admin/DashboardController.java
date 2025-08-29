package com.datn.teeshirt.Controller.Admin;

import com.datn.teeshirt.DTO.DashboardStatsDTO;
import com.datn.teeshirt.Service.DashboardService;
import com.datn.teeshirt.Utils.SecurityUtils;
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
        // Chỉ admin mới có thể truy cập API này
        if (!SecurityUtils.isAdmin()) {
            return ResponseEntity.status(403).build();
        }
        DashboardStatsDTO stats = dashboardService.getDashboardStats(period);
        return ResponseEntity.ok(stats);
    }

    @GetMapping("/revenue-chart")
    public ResponseEntity<Map<String, Object>> getRevenueChart(
            @RequestParam(defaultValue = "7") int days) {
        // Chỉ admin mới có thể truy cập API này
        if (!SecurityUtils.isAdmin()) {
            return ResponseEntity.status(403).build();
        }
        Map<String, Object> chartData = dashboardService.getRevenueChartData(days);
        return ResponseEntity.ok(chartData);
    }

    @GetMapping("/top-products")
    public ResponseEntity<Map<String, Object>> getTopProducts(
            @RequestParam(defaultValue = "10") int limit) {
        // Chỉ admin mới có thể truy cập API này
        if (!SecurityUtils.isAdmin()) {
            return ResponseEntity.status(403).build();
        }
        Map<String, Object> topProducts = dashboardService.getTopProducts(limit);
        return ResponseEntity.ok(topProducts);
    }

    @GetMapping("/low-stock-products")
    public ResponseEntity<Map<String, Object>> getLowStockProducts(
            @RequestParam(defaultValue = "10") int limit) {
        // Chỉ admin mới có thể truy cập API này
        if (!SecurityUtils.isAdmin()) {
            return ResponseEntity.status(403).build();
        }
        Map<String, Object> lowStockProducts = dashboardService.getLowStockProducts(limit);
        return ResponseEntity.ok(lowStockProducts);
    }

    @GetMapping("/recent-orders")
    public ResponseEntity<Map<String, Object>> getRecentOrders(
            @RequestParam(defaultValue = "10") int limit) {
        // Chỉ admin mới có thể truy cập API này
        if (!SecurityUtils.isAdmin()) {
            return ResponseEntity.status(403).build();
        }
        Map<String, Object> recentOrders = dashboardService.getRecentOrders(limit);
        return ResponseEntity.ok(recentOrders);
    }
} 