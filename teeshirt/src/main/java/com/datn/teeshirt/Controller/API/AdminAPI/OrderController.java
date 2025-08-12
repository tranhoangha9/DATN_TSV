package com.datn.teeshirt.Controller.API.AdminAPI;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.datn.teeshirt.Controller.ResponseObject;
import com.datn.teeshirt.DTO.OrderCreateRequestDTO;
import com.datn.teeshirt.DTO.OrderDetailDTO;
import com.datn.teeshirt.Entity.Order;
import com.datn.teeshirt.Entity.OrderItem;
import com.datn.teeshirt.Entity.ProductVariant;
import com.datn.teeshirt.Repository.OrderItemRepository;
import com.datn.teeshirt.Repository.ProductVariantRepository;
import com.datn.teeshirt.Service.OrderService;

import java.util.ArrayList;

@RestController
@RequestMapping("/api/counter-sale/orders")
public class OrderController {
    @Autowired private OrderService orderService;
    @Autowired private ProductVariantRepository productVariantRepository;
    @Autowired private OrderItemRepository orderItemRepository;

    // Tạo đơn hàng mới
    @PostMapping
    public ResponseEntity<ResponseObject> createOrder(@RequestBody OrderCreateRequestDTO orderDTO) {
        try {
            // Sử dụng createOrderFromDTO với customer null cho counter-sale
            Order createdOrder = orderService.createOrderFromDTO(orderDTO, null);
            // Trả về DTO đơn giản
            OrderDetailDTO dto = orderService.convertToOrderDetailDTO(createdOrder);
            return ResponseEntity.ok(new ResponseObject("ok", "Tạo đơn hàng thành công", dto));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new ResponseObject("error", "Tạo đơn hàng thất bại: " + e.getMessage(), null));
        }
    }

    // Lấy chi tiết đơn hàng (để in hóa đơn)
    @GetMapping("/{id}")
    public ResponseEntity<ResponseObject> getOrderDetail(@PathVariable Long id) {
        try {
            Order order = orderService.getOrderById(id)
                    .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy đơn hàng"));
            OrderDetailDTO dto = orderService.convertToOrderDetailDTO(order);
            return ResponseEntity.ok(new ResponseObject("ok", "Lấy chi tiết đơn hàng thành công", dto));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new ResponseObject("error", "Lấy chi tiết đơn hàng thất bại: " + e.getMessage(), null));
        }
    }

    // API để kiểm tra tồn kho của variant
    @GetMapping("/check-stock/{variantId}")
    public ResponseEntity<ResponseObject> checkVariantStock(@PathVariable Long variantId) {
        try {
            ProductVariant variant = productVariantRepository.findById(variantId)
                    .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy biến thể sản phẩm"));
            
            Map<String, Object> stockInfo = new HashMap<>();
            stockInfo.put("variantId", variant.getVariantId());
            stockInfo.put("sku", variant.getSku());
            stockInfo.put("quantityInStock", variant.getQuantityInStock());
            stockInfo.put("productName", variant.getProduct() != null ? variant.getProduct().getName() : "Unknown");
            
            return ResponseEntity.ok(new ResponseObject("ok", "Kiểm tra tồn kho thành công", stockInfo));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new ResponseObject("error", "Kiểm tra tồn kho thất bại: " + e.getMessage(), null));
        }
    }

    // API để kiểm tra OrderItems của một đơn hàng
    @GetMapping("/{orderId}/items")
    public ResponseEntity<ResponseObject> getOrderItems(@PathVariable Long orderId) {
        try {
            List<OrderItem> orderItems = orderItemRepository.findByOrder_OrderId(orderId);
            
            List<Map<String, Object>> itemsInfo = new ArrayList<>();
            for (OrderItem item : orderItems) {
                Map<String, Object> itemInfo = new HashMap<>();
                itemInfo.put("orderItemId", item.getOrderItemId());
                itemInfo.put("quantity", item.getQuantity());
                itemInfo.put("price", item.getPrice());
                
                if (item.getVariant() != null) {
                    itemInfo.put("variantId", item.getVariant().getVariantId());
                    itemInfo.put("sku", item.getVariant().getSku());
                    itemInfo.put("productName", item.getVariant().getProduct() != null ? 
                        item.getVariant().getProduct().getName() : "Unknown");
                }
                
                itemsInfo.add(itemInfo);
            }
            
            return ResponseEntity.ok(new ResponseObject("ok", "Lấy OrderItems thành công", itemsInfo));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new ResponseObject("error", "Lấy OrderItems thất bại: " + e.getMessage(), null));
        }
    }

    // Lấy danh sách đơn hàng có phân trang, tìm kiếm, lọc
    @GetMapping
    public ResponseEntity<ResponseObject> getOrders(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String orderType,
            @RequestParam(required = false) @DateTimeFormat(pattern = "yyyy-MM-dd") java.time.LocalDate createdDate
    ) {
        try {
            Pageable pageable = PageRequest.of(page, size);
            List<Order> orders;
            if (keyword != null && !keyword.trim().isEmpty()) {
                orders = orderService.searchOrders(keyword.trim(), pageable).getContent();
            } else if (status != null && !status.trim().isEmpty()) {
                orders = orderService.getOrdersByStatus(status.trim(), pageable).getContent();
            } else {
                orders = orderService.getAllOrders(pageable).getContent();
            }
            // Trả về danh sách DTO đơn giản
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
            return ResponseEntity.badRequest().body(new ResponseObject("error", "Lấy danh sách đơn hàng thất bại: " + e.getMessage(), null));
        }
    }

    // Helper method để convert DTO sang Entity
    private Order convertToOrder(OrderCreateRequestDTO orderDTO) {
        Order order = Order.builder()
                .totalAmount(orderDTO.getFinalAmount() != null ? orderDTO.getFinalAmount() : BigDecimal.ZERO)
                .shippingFee(orderDTO.getShippingFee() != null ? orderDTO.getShippingFee() : BigDecimal.ZERO)
                .discountAmount(orderDTO.getDiscountAmount() != null ? orderDTO.getDiscountAmount() : BigDecimal.ZERO)
                .finalAmount(orderDTO.getFinalAmount() != null ? orderDTO.getFinalAmount() : BigDecimal.ZERO)
                .orderType(orderDTO.getOrderType())
                .note(orderDTO.getNote())
                .status("pending")
                .createdAt(LocalDateTime.now())
                .updatedAt(LocalDateTime.now())
                .build();
        
        // Đảm bảo finalAmount không null
        if (order.getFinalAmount() == null) {
            BigDecimal totalAmount = order.getTotalAmount() != null ? order.getTotalAmount() : BigDecimal.ZERO;
            BigDecimal shippingFee = order.getShippingFee() != null ? order.getShippingFee() : BigDecimal.ZERO;
            BigDecimal discountAmount = order.getDiscountAmount() != null ? order.getDiscountAmount() : BigDecimal.ZERO;
            order.setFinalAmount(orderService.calculateFinalAmount(totalAmount, shippingFee, discountAmount));
        }
        
        return order;
    }
} 