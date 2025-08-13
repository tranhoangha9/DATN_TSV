package com.datn.teeshirt.Controller.API.AdminAPI;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;
import java.math.BigDecimal;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.datn.teeshirt.Controller.ResponseObject;
import com.datn.teeshirt.Entity.Order;
import com.datn.teeshirt.Entity.OrderStatus;
import com.datn.teeshirt.Repository.OrderRepository;
import com.datn.teeshirt.Repository.OrderStatusRepository;
import com.datn.teeshirt.Service.OrderService;
import com.datn.teeshirt.Service.ReturnRequestService;

@RestController
@RequestMapping("/api/admin/orders")
public class OrderAPI {

    @Autowired
    private OrderService orderService;

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private OrderStatusRepository orderStatusRepository;

    @Autowired
    private ReturnRequestService returnRequestService;

    @GetMapping
    public ResponseEntity<ResponseObject> getAllOrders(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String keyword) {
        
        try {
            Pageable pageable = PageRequest.of(page, size);
            Page<Order> orders;
            
            if (keyword != null && !keyword.trim().isEmpty()) {
                orders = orderService.searchOrders(keyword.trim(), pageable);
            } else if (status != null && !status.trim().isEmpty()) {
                orders = orderService.getOrdersByStatus(status.trim(), pageable);
            } else {
                orders = orderService.getAllOrders(pageable);
            }
            
            // Convert to DTO to avoid circular reference
            List<Map<String, Object>> orderResponses = orders.getContent().stream()
                    .map(order -> {
                        Map<String, Object> orderResponse = new HashMap<>();
                        orderResponse.put("orderId", order.getOrderId());
                        orderResponse.put("status", order.getStatus());
                        orderResponse.put("orderType", order.getOrderType());
                        orderResponse.put("totalAmount", order.getTotalAmount());
                        orderResponse.put("shippingFee", order.getShippingFee());
                        orderResponse.put("discountAmount", order.getDiscountAmount());
                        orderResponse.put("finalAmount", order.getFinalAmount());
                        orderResponse.put("createdAt", order.getCreatedAt());
                        orderResponse.put("updatedAt", order.getUpdatedAt());
                        orderResponse.put("note", order.getNote());
                        orderResponse.put("customerName", order.getCustomer() != null ? order.getCustomer().getName() : null);
                        orderResponse.put("customerPhone", order.getCustomer() != null ? order.getCustomer().getPhone() : null);
                        orderResponse.put("customerEmail", order.getCustomer() != null ? order.getCustomer().getEmail() : null);
                        orderResponse.put("employeeName", order.getEmployee() != null ? order.getEmployee().getFullName() : null);
                        if (order.getShippingAddress() != null) {
                            Map<String, Object> shippingAddress = new HashMap<>();
                            shippingAddress.put("name", order.getShippingAddress().getName());
                            shippingAddress.put("phone", order.getShippingAddress().getPhone());
                            shippingAddress.put("specificAddress", order.getShippingAddress().getSpecificAddress());
                            shippingAddress.put("provinceId", order.getShippingAddress().getProvinceId());
                            shippingAddress.put("wardId", order.getShippingAddress().getWardId());
                            orderResponse.put("shippingAddress", shippingAddress);
                        } else {
                            orderResponse.put("shippingAddress", null);
                        }
                        return orderResponse;
                    })
                    .collect(Collectors.toList());
            
            Map<String, Object> response = new HashMap<>();
            response.put("content", orderResponses);
            response.put("totalElements", orders.getTotalElements());
            response.put("totalPages", orders.getTotalPages());
            response.put("currentPage", orders.getNumber());
            
            return ResponseEntity.ok(new ResponseObject("ok", "Lấy danh sách đơn hàng thành công", response));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new ResponseObject("error", "Lỗi khi lấy danh sách đơn hàng", e.getMessage()));
        }
    }

    @GetMapping("/{orderId}")
    public ResponseEntity<ResponseObject> getOrderById(@PathVariable Long orderId) {
        try {
            Order order = orderService.getOrderById(orderId)
                    .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy đơn hàng"));
            
            // Convert to DTO to avoid circular reference
            Map<String, Object> orderResponse = new HashMap<>();
            orderResponse.put("orderId", order.getOrderId());
            orderResponse.put("status", order.getStatus());
            orderResponse.put("orderType", order.getOrderType());
            orderResponse.put("totalAmount", order.getTotalAmount());
            orderResponse.put("shippingFee", order.getShippingFee());
            orderResponse.put("discountAmount", order.getDiscountAmount());
            orderResponse.put("finalAmount", order.getFinalAmount());
            orderResponse.put("createdAt", order.getCreatedAt());
            orderResponse.put("updatedAt", order.getUpdatedAt());
            orderResponse.put("note", order.getNote());
            orderResponse.put("customerName", order.getCustomer() != null ? order.getCustomer().getName() : null);
            orderResponse.put("customerPhone", order.getCustomer() != null ? order.getCustomer().getPhone() : null);
            orderResponse.put("customerEmail", order.getCustomer() != null ? order.getCustomer().getEmail() : null);
            orderResponse.put("employeeName", order.getEmployee() != null ? order.getEmployee().getFullName() : null);
            
            return ResponseEntity.ok(new ResponseObject("ok", "Lấy thông tin đơn hàng thành công", orderResponse));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new ResponseObject("error", "Lỗi khi lấy thông tin đơn hàng", e.getMessage()));
        }
    }

    @PutMapping("/{orderId}/status")
    public ResponseEntity<ResponseObject> updateOrderStatus(@PathVariable Long orderId, @RequestBody Map<String, String> body) {
        try {
            String status = body.get("status");
            String note = body.get("note");
            
            if (status == null || status.trim().isEmpty()) {
                return ResponseEntity.badRequest().body(new ResponseObject("error", "Trạng thái không được để trống", null));
            }
            
            orderService.updateOrderStatus(orderId, status.trim(), note, "admin", false);
            return ResponseEntity.ok(new ResponseObject("ok", "Cập nhật trạng thái thành công", null));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new ResponseObject("error", "Cập nhật trạng thái thất bại", e.getMessage()));
        }
    }
    
    /**
     * Xử lý giao hàng thất bại với lý do cụ thể
     */
    @PutMapping("/{orderId}/delivery-failed")
    public ResponseEntity<ResponseObject> handleDeliveryFailure(@PathVariable Long orderId, @RequestBody Map<String, String> body) {
        try {
            String failureReason = body.get("failureReason");
            String note = body.get("note");
            
            if (failureReason == null || failureReason.trim().isEmpty()) {
                return ResponseEntity.badRequest().body(new ResponseObject("error", "Lý do giao hàng thất bại không được để trống", null));
            }
            
            // Tạo ghi chú chi tiết
            String detailedNote = String.format("Lý do: %s. %s", 
                failureReason, note != null ? note : "");
            
            orderService.updateOrderStatus(orderId, "delivery_failed", detailedNote, "admin", false);
            return ResponseEntity.ok(new ResponseObject("ok", "Xử lý giao hàng thất bại thành công", null));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new ResponseObject("error", "Xử lý giao hàng thất bại thất bại", e.getMessage()));
        }
    }
    
    /**
     * Lấy lịch sử trạng thái đơn hàng
     */
    @GetMapping("/{orderId}/status-history")
    public ResponseEntity<ResponseObject> getOrderStatusHistory(@PathVariable Long orderId) {
        try {
            System.out.println("=== GET ORDER STATUS HISTORY ===");
            System.out.println("Order ID: " + orderId);
            
            // Gọi service để lấy lịch sử trạng thái
            List<OrderStatus> statusHistory = orderService.getOrderStatusHistory(orderId);
            System.out.println("Found " + statusHistory.size() + " status records");
            
            // Convert to DTO
            List<Map<String, Object>> historyDTOs = statusHistory.stream()
                .map(status -> {
                    Map<String, Object> dto = new HashMap<>();
                    dto.put("orderStatusId", status.getOrderStatusId());
                    dto.put("statusName", status.getStatusName());
                    dto.put("previousStatus", status.getPreviousStatus());
                    dto.put("updatedBy", status.getUpdatedBy());
                    dto.put("note", status.getNote());
                    dto.put("isAutomatic", status.getIsAutomatic());
                    dto.put("createdAt", status.getCreatedAt());
                    return dto;
                })
                .collect(Collectors.toList());
            
            return ResponseEntity.ok(new ResponseObject("ok", "Lấy lịch sử trạng thái thành công", historyDTOs));
        } catch (Exception e) {
            System.out.println("ERROR in getOrderStatusHistory: " + e.getMessage());
            e.printStackTrace();
            return ResponseEntity.badRequest().body(new ResponseObject("error", "Lấy lịch sử trạng thái thất bại: " + e.getMessage(), null));
        }
    }
    
    /**
     * Cập nhật ghi chú đơn hàng
     */
    @PutMapping("/{orderId}/note")
    public ResponseEntity<ResponseObject> updateOrderNote(@PathVariable Long orderId, @RequestBody Map<String, Object> body) {
        try {
            System.out.println("=== UPDATE ORDER NOTE ===");
            System.out.println("Order ID: " + orderId);
            System.out.println("Request body: " + body);
            
            String newNote = (String) body.get("note");
            if (newNote == null || newNote.trim().isEmpty()) {
                return ResponseEntity.badRequest().body(new ResponseObject("error", "Ghi chú không được để trống", null));
            }
            
            // Gọi service để cập nhật ghi chú
            orderService.updateOrderNote(orderId, newNote.trim());
            System.out.println("Order note updated successfully");
            
            return ResponseEntity.ok(new ResponseObject("ok", "Ghi chú đã được cập nhật thành công", null));
        } catch (Exception e) {
            System.out.println("ERROR in updateOrderNote: " + e.getMessage());
            e.printStackTrace();
            return ResponseEntity.badRequest().body(new ResponseObject("error", "Cập nhật ghi chú thất bại: " + e.getMessage(), null));
        }
    }
    
    /**
     * Xử lý hoàn tiền cho đơn hàng đã thanh toán online
     */
    @PostMapping("/{orderId}/refund")
    public ResponseEntity<ResponseObject> processRefund(@PathVariable Long orderId, @RequestBody Map<String, Object> body) {
        try {
            System.out.println("=== REFUND DEBUG ===");
            System.out.println("Order ID: " + orderId);
            System.out.println("Request body: " + body);
            
            // Đơn giản hóa - chỉ cần xác nhận hoàn tiền
            String reason = "Đã hoàn tiền cho khách hàng";
            String note = "Xác nhận hoàn tiền thành công";
            
            System.out.println("Processing refund with reason: " + reason);
            
            // Gọi service để cập nhật trạng thái payment
            orderService.processRefund(orderId, BigDecimal.ZERO, reason, "admin");
            System.out.println("Refund processed successfully");
            
            return ResponseEntity.ok(new ResponseObject("ok", "Xác nhận hoàn tiền thành công", null));
        } catch (Exception e) {
            System.out.println("ERROR in processRefund: " + e.getMessage());
            e.printStackTrace();
            return ResponseEntity.badRequest().body(new ResponseObject("error", "Xác nhận hoàn tiền thất bại: " + e.getMessage(), null));
        }
    }
    
    /**
     * Lấy thông tin payment của đơn hàng
     */
    @GetMapping("/{orderId}/payment-info")
    public ResponseEntity<ResponseObject> getOrderPaymentInfo(@PathVariable Long orderId) {
        try {
            Map<String, Object> paymentInfo = orderService.getOrderPaymentInfo(orderId);
            return ResponseEntity.ok(new ResponseObject("ok", "Lấy thông tin payment thành công", paymentInfo));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new ResponseObject("error", "Lấy thông tin payment thất bại", e.getMessage()));
        }
    }

    // Method updateOrderNote cũ đã được thay thế bằng method mới ở trên

    @GetMapping("/debug/{orderId}")
    public ResponseEntity<ResponseObject> debugOrder(@PathVariable Long orderId) {
        try {
            System.out.println("=== DEBUG: Checking order " + orderId + " ===");
            
            // Kiểm tra order có tồn tại không
            Optional<Order> orderOpt = orderRepository.findById(orderId);
            if (!orderOpt.isPresent()) {
                System.out.println("=== DEBUG: Order " + orderId + " not found ===");
                return ResponseEntity.ok(new ResponseObject("error", "Order not found", null));
            }
            
            Order order = orderOpt.get();
            System.out.println("=== DEBUG: Order found - ID: " + order.getOrderId() + ", Status: " + order.getStatus() + " ===");
            
            // Kiểm tra status history
            List<OrderStatus> statusHistory = orderStatusRepository.findByOrderOrderIdOrderByCreatedAtDesc(orderId);
            System.out.println("=== DEBUG: Status history count: " + statusHistory.size() + " ===");
            
            // Hiển thị chi tiết từng status
            for (OrderStatus status : statusHistory) {
                System.out.println("=== DEBUG: Status - ID: " + status.getOrderStatusId() + 
                    ", Name: " + status.getStatusName() + 
                    ", Previous: " + status.getPreviousStatus() + 
                    ", Created: " + status.getCreatedAt() + " ===");
            }
            
            Map<String, Object> result = new HashMap<>();
            result.put("orderId", order.getOrderId());
            result.put("orderStatus", order.getStatus());
            result.put("statusHistoryCount", statusHistory.size());
            result.put("statusHistory", statusHistory.stream()
                .map(status -> {
                    Map<String, Object> statusMap = new HashMap<>();
                    statusMap.put("id", status.getOrderStatusId());
                    statusMap.put("name", status.getStatusName());
                    statusMap.put("previous", status.getPreviousStatus());
                    statusMap.put("createdAt", status.getCreatedAt());
                    return statusMap;
                })
                .collect(Collectors.toList()));
            
            return ResponseEntity.ok(new ResponseObject("ok", "Debug info", result));
        } catch (Exception e) {
            System.out.println("=== DEBUG: Exception: " + e.getMessage() + " ===");
            e.printStackTrace();
            return ResponseEntity.ok(new ResponseObject("error", "Debug failed", e.getMessage()));
        }
    }

    @GetMapping("/test-data")
    public ResponseEntity<ResponseObject> testData() {
        try {
            System.out.println("=== DEBUG: Testing data ===");
            
            // Kiểm tra số lượng orders
            long orderCount = orderRepository.count();
            System.out.println("=== DEBUG: Total orders: " + orderCount + " ===");
            
            // Kiểm tra số lượng order status
            long statusCount = orderStatusRepository.count();
            System.out.println("=== DEBUG: Total order statuses: " + statusCount + " ===");
            
            // Lấy tất cả orders
            List<Order> orders = orderRepository.findAll();
            List<Map<String, Object>> orderData = orders.stream()
                    .map(order -> {
                        Map<String, Object> data = new HashMap<>();
                        data.put("orderId", order.getOrderId());
                        data.put("status", order.getStatus());
                        data.put("createdAt", order.getCreatedAt());
                        
                        // Kiểm tra số lượng status history cho order này
                        List<OrderStatus> statusHistory = orderStatusRepository.findByOrderOrderIdOrderByCreatedAtDesc(order.getOrderId());
                        data.put("statusHistoryCount", statusHistory.size());
                        
                        return data;
                    })
                    .collect(Collectors.toList());
            
            Map<String, Object> result = new HashMap<>();
            result.put("orderCount", orderCount);
            result.put("statusCount", statusCount);
            result.put("orders", orderData);
            
            return ResponseEntity.ok(new ResponseObject("ok", "Test data retrieved", result));
        } catch (Exception e) {
            System.out.println("=== DEBUG: Exception in test: " + e.getMessage() + " ===");
            e.printStackTrace();
            return ResponseEntity.badRequest().body(new ResponseObject("error", "Test failed", e.getMessage()));
        }
    }

    // Method getOrderStatusHistory duplicate đã được xóa - sử dụng method ở trên

    @GetMapping("/{orderId}/available-statuses")
    public ResponseEntity<ResponseObject> getAvailableNextStatuses(@PathVariable Long orderId) {
        try {
            Order order = orderService.getOrderById(orderId)
                    .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy đơn hàng"));
            
            List<String> availableStatuses = orderService.getAvailableNextStatuses(order.getStatus());
            return ResponseEntity.ok(new ResponseObject("ok", "Lấy danh sách trạng thái có thể chuyển thành công", availableStatuses));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new ResponseObject("error", "Lỗi khi lấy danh sách trạng thái", e.getMessage()));
        }
    }

    @DeleteMapping("/{orderId}")
    public ResponseEntity<ResponseObject> cancelOrder(@PathVariable Long orderId, @RequestBody Map<String, String> body) {
        try {
            String reason = body.get("reason");
            orderService.cancelOrder(orderId, reason != null ? reason : "Hủy bởi admin");
            return ResponseEntity.ok(new ResponseObject("ok", "Hủy đơn hàng thành công", null));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new ResponseObject("error", "Hủy đơn hàng thất bại", e.getMessage()));
        }
    }

    @PostMapping("/{orderId}/cancel")
    public ResponseEntity<ResponseObject> adminCancelOrder(@PathVariable Long orderId, @RequestBody(required = false) Map<String, String> request) {
        try {
            String reason = request != null ? request.get("reason") : "Huỷ bởi admin";
            orderService.cancelOrder(orderId, reason);
            return ResponseEntity.ok(new ResponseObject("ok", "Hủy đơn hàng thành công", null));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new ResponseObject("error", "Hủy đơn hàng thất bại", e.getMessage()));
        }
    }

    @PostMapping("/{orderId}/return-request")
    public ResponseEntity<ResponseObject> adminCreateReturnRequest(
            @PathVariable Long orderId,
            @RequestParam("reason") String reason,
            @RequestParam("description") String description,
            @RequestParam("products") String productsJson,
            @RequestParam(value = "images", required = false) List<MultipartFile> images,
            @RequestParam("returnType") String returnType) {
        try {
            // Gọi service để tạo return request - sử dụng customerId = null cho admin
            String result = returnRequestService.createReturnRequest(orderId, reason, description, productsJson, images, null, returnType);
            if (result.contains("thành công")) {
                return ResponseEntity.ok(new ResponseObject("ok", result, null));
            } else {
                return ResponseEntity.badRequest().body(new ResponseObject("error", result, null));
            }
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new ResponseObject("error", "Tạo yêu cầu hoàn trả thất bại", e.getMessage()));
        }
    }
}
