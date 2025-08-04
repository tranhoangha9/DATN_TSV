package com.datn.teeshirt.Controller.API;

import com.datn.teeshirt.Controller.ResponseObject;
import com.datn.teeshirt.DTO.OrderCreateRequestDTO;
import com.datn.teeshirt.Entity.Order;
import com.datn.teeshirt.Service.GuestOrderService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/guest/orders")
public class GuestOrderController {
    
    @Autowired
    private GuestOrderService guestOrderService;
    
    /**
     * Tạo đơn hàng cho khách hàng chưa đăng nhập
     */
    @PostMapping
    public ResponseEntity<ResponseObject> createGuestOrder(@RequestBody OrderCreateRequestDTO orderDTO) {
        try {
            // Validate order items trước khi tạo
            if (!guestOrderService.validateGuestOrderItems(orderDTO.getItems())) {
                return ResponseEntity.ok(new ResponseObject("error", "Một số sản phẩm không đủ tồn kho hoặc không tồn tại", null));
            }
            
            // Tạo đơn hàng
            Order createdOrder = guestOrderService.createGuestOrder(orderDTO);
            
            // Tạo response DTO để tránh circular reference
            Map<String, Object> orderResponse = new HashMap<>();
            orderResponse.put("orderId", createdOrder.getOrderId());
            orderResponse.put("status", createdOrder.getStatus());
            orderResponse.put("finalAmount", createdOrder.getFinalAmount());
            orderResponse.put("createdAt", createdOrder.getCreatedAt());
            
            System.out.println("Guest order created successfully: " + createdOrder.getOrderId());
            
            return ResponseEntity.ok(new ResponseObject("ok", "Đặt hàng thành công!", orderResponse));
            
        } catch (IllegalArgumentException e) {
            return ResponseEntity.ok(new ResponseObject("error", e.getMessage(), null));
        } catch (Exception e) {
            return ResponseEntity.ok(new ResponseObject("error", "Có lỗi xảy ra khi đặt hàng: " + e.getMessage(), null));
        }
    }
} 