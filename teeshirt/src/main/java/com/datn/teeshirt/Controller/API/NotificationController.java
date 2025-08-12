package com.datn.teeshirt.Controller.API;

import com.datn.teeshirt.Service.NotificationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {
    
    @Autowired
    private NotificationService notificationService;
    
    /**
     * Lấy tổng số thông báo
     */
    @GetMapping("/count")
    public ResponseEntity<Map<String, Object>> getNotificationCount() {
        Map<String, Object> notifications = notificationService.getAllNotifications();
        return ResponseEntity.ok(notifications);
    }
    
    /**
     * Lấy danh sách chi tiết thông báo
     */
    @GetMapping("/details")
    public ResponseEntity<List<Map<String, Object>>> getNotificationDetails() {
        List<Map<String, Object>> notifications = notificationService.getNotificationDetails();
        return ResponseEntity.ok(notifications);
    }
} 