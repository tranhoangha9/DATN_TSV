package com.datn.teeshirt.Controller.API;

import com.datn.teeshirt.Controller.ResponseObject;
import com.datn.teeshirt.DTO.OrderCreateRequestDTO;
import com.datn.teeshirt.Entity.Customer;
import com.datn.teeshirt.Entity.Order;
import com.datn.teeshirt.Service.OrderService;
import com.datn.teeshirt.Security.CustomUserDetailsService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;
import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/customer/orders")
public class CustomerOrderController {
    
    @Autowired
    private OrderService orderService;
    
    @Autowired
    private CustomUserDetailsService customUserDetailsService;

    // Tạo đơn hàng mới cho customer
    @PostMapping
    public ResponseEntity<ResponseObject> createOrder(@RequestBody OrderCreateRequestDTO orderDTO, Authentication authentication) {
        try {
            // Lấy thông tin customer từ authentication
            Customer currentCustomer = customUserDetailsService.getCustomerInfo();
            if (currentCustomer == null) {
                return ResponseEntity.ok(new ResponseObject("false", "Không tìm thấy thông tin khách hàng", null));
            }
            
            // Tạo đơn hàng từ DTO
            Order createdOrder = orderService.createOrderFromDTO(orderDTO, currentCustomer);
            
            // Tạo response DTO để tránh circular reference
            Map<String, Object> orderResponse = new HashMap<>();
            orderResponse.put("orderId", createdOrder.getOrderId());
            orderResponse.put("status", createdOrder.getStatus());
            orderResponse.put("finalAmount", createdOrder.getFinalAmount());
            orderResponse.put("createdAt", createdOrder.getCreatedAt());
            
            System.out.println("Order created successfully: " + createdOrder.getOrderId());
            
            return ResponseEntity.ok(new ResponseObject("ok", "Đặt hàng thành công!", orderResponse));
            
        } catch (IllegalArgumentException e) {
            return ResponseEntity.ok(new ResponseObject("false", e.getMessage(), null));
        } catch (Exception e) {
            return ResponseEntity.ok(new ResponseObject("false", "Có lỗi xảy ra khi đặt hàng: " + e.getMessage(), null));
        }
    }

    // Lấy danh sách đơn hàng của customer
    @GetMapping
    public ResponseEntity<ResponseObject> getCustomerOrders(Authentication authentication) {
        try {
            Customer currentCustomer = customUserDetailsService.getCustomerInfo();
            if (currentCustomer == null) {
                return ResponseEntity.ok(new ResponseObject("false", "Không tìm thấy thông tin khách hàng", null));
            }
            
            var orders = orderService.getOrdersByCustomerId(currentCustomer.getCustomerId());
            // Tạo response DTO để tránh circular reference
            List<Map<String, Object>> orderResponses = orders.stream()
                    .map(order -> {
                        Map<String, Object> orderResponse = new HashMap<>();
                        orderResponse.put("orderId", order.getOrderId());
                        orderResponse.put("status", order.getStatus());
                        orderResponse.put("finalAmount", order.getFinalAmount());
                        orderResponse.put("createdAt", order.getCreatedAt());
                        return orderResponse;
                    })
                    .collect(Collectors.toList());
            return ResponseEntity.ok(new ResponseObject("ok", "Lấy danh sách đơn hàng thành công", orderResponses));
            
        } catch (Exception e) {
            return ResponseEntity.ok(new ResponseObject("false", "Có lỗi xảy ra: " + e.getMessage(), null));
        }
    }

    // Lấy chi tiết đơn hàng của customer
    @GetMapping("/{orderId}")
    public ResponseEntity<ResponseObject> getOrderDetail(@PathVariable Long orderId, Authentication authentication) {
        try {
            Customer currentCustomer = customUserDetailsService.getCustomerInfo();
            if (currentCustomer == null) {
                return ResponseEntity.ok(new ResponseObject("false", "Không tìm thấy thông tin khách hàng", null));
            }
            
            Order order = orderService.getOrderById(orderId)
                    .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy đơn hàng"));
            
            // Kiểm tra xem đơn hàng có thuộc về customer này không
            if (!order.getCustomer().getCustomerId().equals(currentCustomer.getCustomerId())) {
                return ResponseEntity.ok(new ResponseObject("false", "Bạn không có quyền xem đơn hàng này", null));
            }
            
            // Tạo response DTO để tránh circular reference
            Map<String, Object> orderResponse = new HashMap<>();
            orderResponse.put("orderId", order.getOrderId());
            orderResponse.put("status", order.getStatus());
            orderResponse.put("finalAmount", order.getFinalAmount());
            orderResponse.put("createdAt", order.getCreatedAt());
            orderResponse.put("note", order.getNote());
            
            return ResponseEntity.ok(new ResponseObject("ok", "Lấy chi tiết đơn hàng thành công", orderResponse));
            
        } catch (IllegalArgumentException e) {
            return ResponseEntity.ok(new ResponseObject("false", e.getMessage(), null));
        } catch (Exception e) {
            return ResponseEntity.ok(new ResponseObject("false", "Có lỗi xảy ra: " + e.getMessage(), null));
        }
    }

    // Hủy đơn hàng
    @PostMapping("/{orderId}/cancel")
    public ResponseEntity<ResponseObject> cancelOrder(@PathVariable Long orderId, Authentication authentication) {
        try {
            Customer currentCustomer = customUserDetailsService.getCustomerInfo();
            if (currentCustomer == null) {
                return ResponseEntity.ok(new ResponseObject("false", "Không tìm thấy thông tin khách hàng", null));
            }
            
            Order order = orderService.getOrderById(orderId)
                    .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy đơn hàng"));
            
            // Kiểm tra xem đơn hàng có thuộc về customer này không
            if (!order.getCustomer().getCustomerId().equals(currentCustomer.getCustomerId())) {
                return ResponseEntity.ok(new ResponseObject("false", "Bạn không có quyền hủy đơn hàng này", null));
            }
            
            // Hủy đơn hàng
            orderService.cancelOrder(orderId, "Hủy bởi khách hàng");
            
            return ResponseEntity.ok(new ResponseObject("ok", "Hủy đơn hàng thành công", null));
            
        } catch (Exception e) {
            return ResponseEntity.ok(new ResponseObject("false", "Có lỗi xảy ra: " + e.getMessage(), null));
        }
    }
    

} 