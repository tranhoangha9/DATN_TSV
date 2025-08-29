package com.datn.teeshirt.Service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestTemplate;

import com.datn.teeshirt.DTO.OrderCreateRequestDTO;
import com.datn.teeshirt.DTO.OrderDetailDTO;
import com.datn.teeshirt.DTO.OrderItemDTO;
import com.datn.teeshirt.DTO.OrderItemDetailDTO;
import com.datn.teeshirt.DTO.PaymentDTO;
import com.datn.teeshirt.DTO.ShippingAddressDTO;
import com.datn.teeshirt.Entity.Coupon;
import com.datn.teeshirt.Entity.Customer;
import com.datn.teeshirt.Entity.Order;
import com.datn.teeshirt.Entity.OrderItem;
import com.datn.teeshirt.Entity.OrderStatus;
import com.datn.teeshirt.Entity.OrderStatusEnum;
import com.datn.teeshirt.Entity.Payment;
import com.datn.teeshirt.Entity.ProductVariant;
import com.datn.teeshirt.Entity.ShippingAddress;
import com.datn.teeshirt.Repository.CouponRepository;
import com.datn.teeshirt.Repository.EmployeeRepository;
import com.datn.teeshirt.Repository.OrderItemRepository;
import com.datn.teeshirt.Repository.OrderRepository;
import com.datn.teeshirt.Repository.OrderStatusRepository;
import com.datn.teeshirt.Repository.PaymentRepository;
import com.datn.teeshirt.Repository.ProductVariantRepository;
import com.datn.teeshirt.Repository.ShippingAddressRepository;
import com.datn.teeshirt.Service.AddressService;
import com.datn.teeshirt.Service.CouponService;

@Service
public class OrderService {
    
    @Autowired
    private OrderTrackingService orderTrackingService;
    
    
    private final Map<String, String> provinceCache = new HashMap<>();
    private final Map<String, String> districtCache = new HashMap<>();
    private final Map<String, String> wardCache = new HashMap<>();
    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private OrderStatusRepository orderStatusRepository;

    @Autowired
    private OrderItemRepository orderItemRepository;

    @Autowired
    private ProductVariantRepository productVariantRepository;

    @Autowired
    private CouponRepository couponRepository;

    @Autowired
    private ShippingAddressRepository shippingAddressRepository;

    @Autowired
    private PaymentRepository paymentRepository;

    @Autowired
    private EmployeeRepository employeeRepository;

    @Autowired
    private AddressService addressService;

    @Autowired
    private CouponService couponService;

    /**
     * Lấy variant bao gồm cả soft-deleted để hiển thị trong order
     */
    private ProductVariant getVariantIncludingDeleted(Long variantId) {
        try {
            return productVariantRepository.findByIdIncludingDeleted(variantId)
                    .orElse(null);
        } catch (Exception e) {
            System.err.println("Error getting variant including deleted for ID: " + variantId + " - " + e.getMessage());
            return null;
        }
    }
    
    /**
     * Lấy variantId từ OrderItem khi không thể truy cập qua relationship
     */
    private Long getVariantIdFromOrderItem(Long orderItemId) {
        try {
            return orderItemRepository.findVariantIdByOrderItemId(orderItemId);
        } catch (Exception e) {
            System.err.println("Error getting variantId from OrderItem: " + orderItemId + " - " + e.getMessage());
            return null;
        }
    }


    public Page<Order> getAllOrders(Pageable pageable) {
        return orderRepository.findAllOrderByCreatedAtDesc(pageable);
    }

    public Page<Order> getOrdersByStatus(String status, Pageable pageable) {
        return orderRepository.findByStatusOrderByCreatedAtDesc(status, pageable);
    }

    public Page<Order> getOrdersByOrderType(String orderType, Pageable pageable) {
        return orderRepository.findByOrderTypeOrderByCreatedAtDesc(orderType, pageable);
    }

    public Page<Order> getOrdersByCreatedDate(LocalDate createdDate, Pageable pageable) {
        return orderRepository.findByCreatedDateOrderByCreatedAtDesc(createdDate, pageable);
    }

    public Page<Order> searchOrders(String keyword, Pageable pageable) {
        
        Long orderId = null;
        try {
            
            String numericPart = keyword.replaceAll("[^0-9]", "");
            if (!numericPart.isEmpty()) {
                orderId = Long.parseLong(numericPart);
            }
        } catch (NumberFormatException e) {
            
        }
        
        return orderRepository.searchOrders(keyword, orderId, pageable);
    }

    /**
     * Tìm kiếm đơn hàng với các bộ lọc
     */
    public Page<Order> searchOrdersWithFilters(String keyword, String status, String orderType, String createdDate, Pageable pageable) {
        Long orderId = null;
        try {
            String numericPart = keyword.replaceAll("[^0-9]", "");
            if (!numericPart.isEmpty()) {
                orderId = Long.parseLong(numericPart);
            }
        } catch (NumberFormatException e) {
            // Ignore parsing error
        }
        
        LocalDate date = null;
        if (createdDate != null && !createdDate.trim().isEmpty()) {
            try {
                date = LocalDate.parse(createdDate);
            } catch (Exception e) {
                // Ignore parsing error
            }
        }
        
        return orderRepository.searchOrdersWithFilters(keyword, orderId, status, orderType, date, pageable);
    }

    /**
     * Lấy đơn hàng với các bộ lọc (không có keyword)
     */
    public Page<Order> getOrdersWithFilters(String status, String orderType, String createdDate, Pageable pageable) {
        LocalDate date = null;
        if (createdDate != null && !createdDate.trim().isEmpty()) {
            try {
                date = LocalDate.parse(createdDate);
            } catch (Exception e) {
                // Ignore parsing error
            }
        }
        
        return orderRepository.findOrdersWithFilters(status, orderType, date, pageable);
    }

    public Optional<Order> getOrderById(Long orderId) {
        return orderRepository.findById(orderId);
    }
    
    @Transactional(readOnly = true)
    public Optional<Order> getOrderByIdWithPayments(Long orderId) {
        Optional<Order> orderOpt = orderRepository.findByIdWithPayments(orderId);
        
        if (orderOpt.isPresent()) {
            Order order = orderOpt.get();
            System.out.println("=== ORDER FETCH DEBUG ===");
            System.out.println("Order ID: " + order.getOrderId());
            System.out.println("Order Status: " + order.getStatus());
            System.out.println("Order Type: " + order.getOrderType());
            System.out.println("Payments Count: " + (order.getPayments() != null ? order.getPayments().size() : "null"));
            
            if (order.getPayments() != null && !order.getPayments().isEmpty()) {
                var payment = order.getPayments().get(0);
                System.out.println("First Payment ID: " + payment.getPaymentId());
                System.out.println("First Payment Type: " + payment.getPaymentType());
                System.out.println("First Payment Status: " + payment.getPaymentStatus());
                System.out.println("First Payment Amount: " + payment.getAmount());
            }
            System.out.println("=== ORDER FETCH DEBUG END ===");
        }
        
        return orderOpt;
    }
    
    
    private Payment getBestPaymentForOrder(Order order) {
        if (order.getPayments() == null || order.getPayments().isEmpty()) {
            return null;
        }
        
        
        var completedPayment = order.getPayments().stream()
            .filter(p -> "completed".equals(p.getPaymentStatus()))
            .findFirst();
        
        if (completedPayment.isPresent()) {
            System.out.println("Found completed payment: " + completedPayment.get().getPaymentId());
            return completedPayment.get();
        }
        
        
        var processedPayment = order.getPayments().stream()
            .filter(p -> p.getPaymentDate() != null)
            .max((p1, p2) -> p1.getPaymentDate().compareTo(p2.getPaymentDate()));
        
        if (processedPayment.isPresent()) {
            System.out.println("Found processed payment: " + processedPayment.get().getPaymentId());
            return processedPayment.get();
        }
        
        
        var latestPayment = order.getPayments().stream()
            .max((p1, p2) -> p1.getPaymentId().compareTo(p2.getPaymentId()));
        
        if (latestPayment.isPresent()) {
            System.out.println("Found latest payment: " + latestPayment.get().getPaymentId());
            return latestPayment.get();
        }
        
        
        var firstPayment = order.getPayments().get(0);
        System.out.println("Using first payment: " + firstPayment.getPaymentId());
        return firstPayment;
    }
    
    
    public void debugPaymentForOrder(Long orderId) {
        System.out.println("=== DIRECT PAYMENT DEBUG ===");
        System.out.println("Checking payment for Order ID: " + orderId);
        
        Optional<Order> orderOpt = orderRepository.findByIdWithPayments(orderId);
        if (orderOpt.isPresent()) {
            Order order = orderOpt.get();
            System.out.println("Order found: " + order.getOrderId());
            
            if (order.getPayments() != null && !order.getPayments().isEmpty()) {
                System.out.println("Payments found: " + order.getPayments().size());
                order.getPayments().forEach(payment -> {
                    System.out.println("--- Payment Details ---");
                    System.out.println("Payment ID: " + payment.getPaymentId());
                    System.out.println("Payment Type: " + payment.getPaymentType());
                    System.out.println("Payment Status: " + payment.getPaymentStatus());
                    System.out.println("Payment Amount: " + payment.getAmount());
                    System.out.println("Transaction ID: " + payment.getTransactionId());
                    System.out.println("Payment Date: " + payment.getPaymentDate());
                    System.out.println("Payment Details: " + payment.getPaymentDetails());
                });
            } else {
                System.out.println("No payments found for this order");
            }
        } else {
            System.out.println("Order not found");
        }
        System.out.println("=== DIRECT PAYMENT DEBUG END ===");
    }

    public List<Order> getOrdersByCustomerId(Long customerId) {
        return orderRepository.findByCustomerCustomerId(customerId);
    }

    @Transactional
    public Order createOrder(Order order) {
        
        if (order.getFinalAmount() == null) {
            BigDecimal totalAmount = order.getTotalAmount() != null ? order.getTotalAmount() : BigDecimal.ZERO;
            BigDecimal shippingFee = order.getShippingFee() != null ? order.getShippingFee() : BigDecimal.ZERO;
            BigDecimal discountAmount = order.getDiscountAmount() != null ? order.getDiscountAmount() : BigDecimal.ZERO;
            order.setFinalAmount(calculateFinalAmount(totalAmount, shippingFee, discountAmount));
        }
        
        
        String defaultStatus = "pending";
        if ("offline".equals(order.getOrderType())) {
            defaultStatus = "delivered"; 
        }
        order.setStatus(defaultStatus);
        order.setCreatedAt(LocalDateTime.now());
        order.setUpdatedAt(LocalDateTime.now());
        
        Order savedOrder = orderRepository.save(order);
        
        
        OrderStatus initialStatus = OrderStatus.builder()
                .order(savedOrder)
                .statusName(defaultStatus)
                .previousStatus(null)
                .updatedBy("system")
                .note("Đơn hàng được tạo")
                .isAutomatic(true)
                .createdAt(LocalDateTime.now())
                .build();
        
        orderStatusRepository.save(initialStatus);
        
        
        if ("offline".equals(order.getOrderType())) {
            deductInventoryFromStock(savedOrder, "Tạo đơn hàng offline");
        }
        
        // Tăng số lần sử dụng coupon nếu có
        if (order.getCoupon() != null && order.getCoupon().getCouponId() != null) {
            try {
                couponService.incrementUsageCount(order.getCoupon().getCouponId());
                System.out.println("Đã tăng số lần sử dụng cho coupon ID: " + order.getCoupon().getCouponId());
            } catch (Exception e) {
                System.err.println("Lỗi khi tăng số lần sử dụng coupon: " + e.getMessage());
            }
        }
        
        return savedOrder;
    }

    @Transactional
    public Order createOrderFromDTO(OrderCreateRequestDTO orderDTO, Customer customer) {
        
        if (orderDTO.getItems() == null || orderDTO.getItems().isEmpty()) {
            throw new IllegalArgumentException("Đơn hàng phải có ít nhất một sản phẩm");
        }      
        if (orderDTO.getPayment() == null) {
            throw new IllegalArgumentException("Thông tin thanh toán không được để trống");
        }
        
        

        
        BigDecimal finalAmount = orderDTO.getFinalAmount();
        if (finalAmount == null) {
            
            BigDecimal totalAmount = BigDecimal.ZERO;
            BigDecimal shippingFee = orderDTO.getShippingFee() != null ? orderDTO.getShippingFee() : BigDecimal.ZERO;
            BigDecimal discountAmount = orderDTO.getDiscountAmount() != null ? orderDTO.getDiscountAmount() : BigDecimal.ZERO;
            
            
            if (orderDTO.getItems() != null) {
                for (OrderItemDTO itemDTO : orderDTO.getItems()) {
                    if (itemDTO.getPrice() != null) {
                        totalAmount = totalAmount.add(itemDTO.getPrice().multiply(BigDecimal.valueOf(itemDTO.getQuantity())));
                    }
                }
            }
            
            finalAmount = calculateFinalAmount(totalAmount, shippingFee, discountAmount);
        }

        
        LocalDateTime now = LocalDateTime.now();
        
        
        String defaultStatus = "pending";
        if ("offline".equals(orderDTO.getOrderType())) {
            defaultStatus = "delivered"; 
        }
        Order order = Order.builder()                
        		.customer(customer)
                .totalAmount(finalAmount.add(orderDTO.getDiscountAmount() != null ? orderDTO.getDiscountAmount() : BigDecimal.ZERO))
                .shippingFee(orderDTO.getShippingFee() != null ? orderDTO.getShippingFee() : BigDecimal.ZERO)
                .discountAmount(orderDTO.getDiscountAmount() != null ? orderDTO.getDiscountAmount() : BigDecimal.ZERO)
                .finalAmount(finalAmount)
                .orderType(orderDTO.getOrderType())
                .note(orderDTO.getNote())
                .status(defaultStatus) 
                .createdAt(now)
                .updatedAt(now)
                .build();
        
        
        if (orderDTO.getEmployeeId() != null) {
            order.setEmployee(employeeRepository.findById(orderDTO.getEmployeeId()).orElse(null));
        }
        
        
        if (orderDTO.getCouponId() != null && orderDTO.getCouponId() > 0) {
            order.setCoupon(couponRepository.findById(orderDTO.getCouponId()).orElse(null));
        }
        
        Order savedOrder = orderRepository.save(order);
        
        if (orderDTO.getItems() != null) {
            System.out.println("=== TẠO ORDER ITEMS ===");
            System.out.println("Items count: " + orderDTO.getItems().size());
            
            for (OrderItemDTO itemDTO : orderDTO.getItems()) {
                System.out.println("--- Processing ItemDTO ---");
                System.out.println("ProductVariantId: " + itemDTO.getProductVariantId());
                System.out.println("Quantity: " + itemDTO.getQuantity());
                System.out.println("Price: " + itemDTO.getPrice());
                
                ProductVariant variant = productVariantRepository.findByIdIncludingDeleted(itemDTO.getProductVariantId())
                        .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy biến thể sản phẩm: " + itemDTO.getProductVariantId()));

                System.out.println("Found Variant ID: " + variant.getVariantId());
                System.out.println("Variant SKU: " + variant.getSku());
                System.out.println("Variant Stock: " + variant.getQuantityInStock());

                
                if (variant.getQuantityInStock() < itemDTO.getQuantity()) {
                    throw new IllegalArgumentException("Sản phẩm " + variant.getProduct().getName() + " không đủ tồn kho");
                }

                
                OrderItem orderItem = OrderItem.builder()
                        .order(savedOrder)
                        .variant(variant)
                        .quantity(itemDTO.getQuantity())
                        .price(itemDTO.getPrice())
                        .priceAtPurchase(itemDTO.getPrice())
                        .build();
                orderItemRepository.save(orderItem);
                
                System.out.println("Created OrderItem ID: " + orderItem.getOrderItemId());
                System.out.println("OrderItem Variant: " + (orderItem.getVariant() != null ? orderItem.getVariant().getVariantId() : "NULL"));
                
                
                if ("offline".equals(orderDTO.getOrderType())) {
                    
                    int oldStock = variant.getQuantityInStock();
                    variant.setQuantityInStock(variant.getQuantityInStock() - itemDTO.getQuantity());
                    productVariantRepository.save(variant);
                    
                    System.out.println("Stock updated: " + oldStock + " -> " + variant.getQuantityInStock());
                    System.out.println("Đã trừ " + itemDTO.getQuantity() + " sản phẩm " + 
                        (variant.getProduct() != null ? variant.getProduct().getName() : "Unknown") + 
                        " cho variant ID: " + variant.getVariantId() + " - Lý do: Tạo đơn hàng offline");
                }
            }
            System.out.println("=== HOÀN THÀNH TẠO ORDER ITEMS ===");
        }
        
        if (orderDTO.getShippingAddress() != null) {
            ShippingAddressDTO addressDTO = orderDTO.getShippingAddress();
            ShippingAddress shippingAddress = ShippingAddress.builder()
                    .order(savedOrder)
                    .provinceId(addressDTO.getProvinceId())
                    .wardId(addressDTO.getWardId())
                    .specificAddress(addressDTO.getSpecificAddress())
                    .phone(addressDTO.getPhone())
                    .name(addressDTO.getName())
                    .note(addressDTO.getNote())
                    .build();
            shippingAddressRepository.save(shippingAddress);
        }
        
        if (orderDTO.getPayment() != null) {
			PaymentDTO paymentDTO = orderDTO.getPayment();
            
            
            Payment.PaymentType paymentType = paymentDTO.getPaymentType();
            String paymentStatus = "pending";
            LocalDateTime paymentDate = null;
            
            
            if ("offline".equals(orderDTO.getOrderType())) {
                paymentType = Payment.PaymentType.COD;
                paymentStatus = "completed";
                paymentDate = LocalDateTime.now();
            }
            
            Payment payment = Payment.builder()
                    .order(savedOrder)
                    .paymentType(paymentType)
                    .amount(paymentDTO.getAmount())
                    .paymentStatus(paymentStatus)
                    .paymentDate(paymentDate)
                    .transactionId(null)
                    .paymentDetails(paymentDTO.getPaymentDetails())
                    .build();
            paymentRepository.save(payment);
        }
        
        OrderStatus initialStatus = OrderStatus.builder()
                .order(savedOrder)
                .statusName(defaultStatus)
                .previousStatus(null)
                .updatedBy("system")
                .note("Đơn hàng được tạo")
                .isAutomatic(true)
                .createdAt(LocalDateTime.now())
                .build();
        orderStatusRepository.save(initialStatus);
        
        
        if ("offline".equals(orderDTO.getOrderType())) {
            System.out.println("=== HOÀN THÀNH TẠO ĐƠN HÀNG OFFLINE ===");
            System.out.println("Order ID: " + savedOrder.getOrderId());
            System.out.println("Tồn kho đã được trừ trong quá trình tạo OrderItem");
        }
        
        // Tăng số lần sử dụng coupon nếu có
        if (orderDTO.getCouponId() != null && orderDTO.getCouponId() > 0) {
            try {
                couponService.incrementUsageCount(orderDTO.getCouponId());
                System.out.println("Đã tăng số lần sử dụng cho coupon ID: " + orderDTO.getCouponId());
            } catch (Exception e) {
                System.err.println("Lỗi khi tăng số lần sử dụng coupon: " + e.getMessage());
            }
        }
        return savedOrder;
    }

    @Transactional
    public void updateOrderStatus(Long orderId, String newStatus, String note, String updatedBy, boolean isAutomatic) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy đơn hàng"));
        OrderStatusEnum currentStatusEnum = getOrderStatusEnum(order.getStatus());
        OrderStatusEnum newStatusEnum = getOrderStatusEnum(newStatus);
        if (currentStatusEnum == null || newStatusEnum == null) {
            throw new IllegalArgumentException("Trạng thái không hợp lệ");
        }
        if (!OrderStatusEnum.canTransitionTo(currentStatusEnum, newStatusEnum)) {
            throw new IllegalArgumentException("Không thể chuyển từ trạng thái '" + 
                currentStatusEnum.getDisplayName() + "' sang '" + newStatusEnum.getDisplayName() + "'");
        }
        
        String previousStatus = order.getStatus();
        
        
        handleStatusTransition(order, previousStatus, newStatus, updatedBy, note);
        
        
        order.setStatus(newStatus);
        order.setUpdatedAt(LocalDateTime.now());
        orderRepository.save(order);
        
        
        OrderStatus status = OrderStatus.builder()
                .order(order)
                .statusName(newStatus)
                .previousStatus(previousStatus)
                .updatedBy(updatedBy != null ? updatedBy : "system")
                .note(note)
                .isAutomatic(isAutomatic)
                .createdAt(LocalDateTime.now())
                .build();
        orderStatusRepository.save(status);
    }

    
    @Transactional
    public void updateOrderStatus(Long orderId, String newStatus) {
        updateOrderStatus(orderId, newStatus, null, "admin", false);
    }
    
    /**
     * Cập nhật trạng thái đơn hàng mà KHÔNG cập nhật inventory
     * Sử dụng khi inventory đã được cập nhật ở nơi khác
     */
    @Transactional
    public void updateOrderStatusWithoutInventoryUpdate(Long orderId, String newStatus, String note, String updatedBy, boolean isAutomatic) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy đơn hàng"));
        OrderStatusEnum currentStatusEnum = getOrderStatusEnum(order.getStatus());
        OrderStatusEnum newStatusEnum = getOrderStatusEnum(newStatus);
        if (currentStatusEnum == null || newStatusEnum == null) {
            throw new IllegalArgumentException("Trạng thái không hợp lệ");
        }
        if (!OrderStatusEnum.canTransitionTo(currentStatusEnum, newStatusEnum)) {
            throw new IllegalArgumentException("Không thể chuyển từ trạng thái '" + 
                currentStatusEnum.getDisplayName() + "' sang '" + newStatusEnum.getDisplayName() + "'");
        }
        
        String previousStatus = order.getStatus();
        
        // KHÔNG gọi handleStatusTransition để tránh cập nhật inventory
        // handleStatusTransition(order, previousStatus, newStatus, updatedBy, note);
        
        order.setStatus(newStatus);
        order.setUpdatedAt(LocalDateTime.now());
        orderRepository.save(order);
        
        OrderStatus status = OrderStatus.builder()
                .order(order)
                .statusName(newStatus)
                .previousStatus(previousStatus)
                .updatedBy(updatedBy != null ? updatedBy : "system")
                .note(note)
                .isAutomatic(isAutomatic)
                .createdAt(LocalDateTime.now())
                .build();
        orderStatusRepository.save(status);
    }

    @Transactional
    public void updateOrderNote(Long orderId, String note) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy đơn hàng"));
        
        order.setNote(note);
        order.setUpdatedAt(LocalDateTime.now());
        orderRepository.save(order);
    }
    
    /**
     * Xử lý business logic cho từng status transition
     */
    private void handleStatusTransition(Order order, String fromStatus, String toStatus, String updatedBy, String note) {
        switch (toStatus) {
            case "confirmed":
                
                deductInventoryFromStock(order, "Xác nhận đơn hàng");
                break;
                
            case "delivered":
                
                orderTrackingService.markDelivered(order.getOrderId(), updatedBy);
     
                
                updateCODPaymentStatus(order);
                break;
                
            case "delivery_failed":
                
                handleDeliveryFailure(order, note, updatedBy);
                break;
                
            case "cancelled":
                
                if (!"pending".equals(fromStatus)) {
                    returnInventoryToStock(order, "Hủy đơn hàng");
                }
                break;
                
            case "returned":
                
                returnInventoryToStock(order, "Trả hàng");
                break;
        }
    }
    
    /**
     * Xử lý giao hàng thất bại với logic mới
     */
    private void handleDeliveryFailure(Order order, String note, String updatedBy) {
        
        String failureReason = note != null ? note : "Không rõ lý do";
        orderTrackingService.markDeliveryFailed(order.getOrderId(), failureReason, updatedBy);
        
        
        if (shouldReturnToStockForDeliveryFailure(note)) {
            returnInventoryToStock(order, "Giao hàng thất bại: " + failureReason);
        }
    }
    
    /**
     * Kiểm tra xem có nên trả kho khi giao hàng thất bại không
     */
    private boolean shouldReturnToStockForDeliveryFailure(String note) {
        if (note == null || note.trim().isEmpty()) {
            return false;
        }
        
        String lowerNote = note.toLowerCase();
        
        
        if (lowerNote.contains("mất hàng") || lowerNote.contains("lost")) {
            return false;
        }
        
        
        if (lowerNote.contains("khách từ chối") || lowerNote.contains("customer refused") ||
            lowerNote.contains("lý do khác") || lowerNote.contains("other")) {
            return true;
        }
        
        
        return false;
    }
    
    /**
     * Cập nhật payment status cho COD khi delivered
     */
    private void updateCODPaymentStatus(Order order) {
        java.util.List<Payment> payments = paymentRepository.findByOrder_OrderId(order.getOrderId());
        if (payments != null && !payments.isEmpty()) {
            Payment payment = payments.get(0);
            if (payment.getPaymentType() == Payment.PaymentType.COD && 
                "pending".equalsIgnoreCase(payment.getPaymentStatus())) {
                payment.setPaymentStatus("completed");
                payment.setPaymentDate(LocalDateTime.now());
                paymentRepository.save(payment);
            }
        }
    }

    @Transactional
    public void cancelOrder(Long orderId, String reason) {
        
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy đơn hàng"));
        
        OrderStatusEnum currentStatus = getOrderStatusEnum(order.getStatus());
        if (currentStatus == null || !OrderStatusEnum.canAdminCancel(currentStatus)) {
            throw new IllegalArgumentException("Không thể hủy đơn hàng ở trạng thái '" + 
                (currentStatus != null ? currentStatus.getDisplayName() : order.getStatus()) + "'");
        }
        
        
        if (!"pending".equals(order.getStatus())) {
            returnInventoryToStock(order, "Hủy đơn hàng");
        }
        
        // Giảm số lần sử dụng coupon nếu đơn hàng có sử dụng coupon
        if (order.getCoupon() != null && order.getCoupon().getCouponId() != null) {
            try {
                // Tìm coupon và giảm số lần sử dụng
                Coupon coupon = couponRepository.findById(order.getCoupon().getCouponId()).orElse(null);
                if (coupon != null && coupon.getUsageCount() > 0) {
                    coupon.setUsageCount(coupon.getUsageCount() - 1);
                    couponRepository.save(coupon);
                    System.out.println("Đã giảm số lần sử dụng cho coupon ID: " + coupon.getCouponId() + " (Hủy đơn hàng)");
                }
            } catch (Exception e) {
                System.err.println("Lỗi khi giảm số lần sử dụng coupon: " + e.getMessage());
            }
        }
        
        updateOrderStatus(orderId, "cancelled", reason, "admin", false);
    }

    

    public OrderStatusEnum getOrderStatusEnum(String status) {
        return OrderStatusEnum.fromCode(status);
    }

    public OrderStatusEnum getNextLogicalStatus(String currentStatus) {
        OrderStatusEnum currentEnum = getOrderStatusEnum(currentStatus);
        if (currentEnum == null) {
            return null;
        }
        return OrderStatusEnum.getNextLogicalStatus(currentEnum);
    }

    public boolean canTransitionTo(String currentStatus, String newStatus) {
        OrderStatusEnum currentEnum = getOrderStatusEnum(currentStatus);
        OrderStatusEnum newEnum = getOrderStatusEnum(newStatus);
        
        if (currentEnum == null || newEnum == null) {
            return false;
        }
        
        return OrderStatusEnum.canTransitionTo(currentEnum, newEnum);
    }

    public List<String> getAvailableNextStatuses(String currentStatus) {
        OrderStatusEnum currentEnum = getOrderStatusEnum(currentStatus);
        if (currentEnum == null) {
            return List.of();
        }

        return List.of(OrderStatusEnum.values()).stream()
                .filter(nextStatus -> OrderStatusEnum.canTransitionTo(currentEnum, nextStatus))
                .map(OrderStatusEnum::getCode)
                .collect(Collectors.toList());
    }

    public boolean isFinalStatus(String status) {
        OrderStatusEnum statusEnum = getOrderStatusEnum(status);
        return statusEnum != null && OrderStatusEnum.isFinalStatus(statusEnum);
    }

    public boolean canBeCancelled(String status) {
        OrderStatusEnum statusEnum = getOrderStatusEnum(status);
        return statusEnum != null && OrderStatusEnum.canAdminCancel(statusEnum);
    }

    /**
     * Trừ tồn kho khi xác nhận đơn hàng
     */
    private void deductInventoryFromStock(Order order, String reason) {
        System.out.println("=== CHI TIẾT TRỪ TỒN KHO ===");
        System.out.println("Order ID: " + order.getOrderId());
        System.out.println("Order Items: " + (order.getOrderItems() != null ? order.getOrderItems().size() : 0));
        
        if (order.getOrderItems() != null && !order.getOrderItems().isEmpty()) {
            for (OrderItem orderItem : order.getOrderItems()) {
                System.out.println("--- Processing OrderItem ---");
                System.out.println("OrderItem ID: " + orderItem.getOrderItemId());
                System.out.println("OrderItem Quantity: " + orderItem.getQuantity());
                System.out.println("OrderItem Price: " + orderItem.getPrice());
                
                ProductVariant variant = orderItem.getVariant();
                System.out.println("Variant: " + (variant != null ? "Found" : "NULL"));
                
                if (variant != null) {
                    System.out.println("Variant ID: " + variant.getVariantId());
                    System.out.println("Variant SKU: " + variant.getSku());
                    System.out.println("Current Stock: " + variant.getQuantityInStock());
                    System.out.println("Required Quantity: " + orderItem.getQuantity());
                    
                    
                    if (variant.getQuantityInStock() < orderItem.getQuantity()) {
                        throw new IllegalArgumentException("Sản phẩm " + variant.getProduct().getName() + 
                            " không đủ tồn kho để xác nhận đơn hàng. Hiện tại: " + variant.getQuantityInStock() + 
                            ", Cần: " + orderItem.getQuantity());
                    }
                    
                    
                    int oldStock = variant.getQuantityInStock();
                    variant.setQuantityInStock(variant.getQuantityInStock() - orderItem.getQuantity());
                    productVariantRepository.save(variant);
                    
                    System.out.println("Stock updated: " + oldStock + " -> " + variant.getQuantityInStock());
                    System.out.println("Đã trừ " + orderItem.getQuantity() + " sản phẩm " + 
                        (variant.getProduct() != null ? variant.getProduct().getName() : "Unknown") + 
                        " cho variant ID: " + variant.getVariantId() + " - Lý do: " + reason);
                } else {
                    System.out.println("ERROR: Variant is NULL for OrderItem ID: " + orderItem.getOrderItemId());
                }
            }
        } else {
            System.out.println("WARNING: Order has no items or items list is null");
        }
        System.out.println("=== KẾT THÚC TRỪ TỒN KHO ===");
    }

    /**
     * Trừ tồn kho trực tiếp từ OrderItem (không dựa vào relationship)
     */
    private void deductInventoryFromOrderItems(Long orderId, String reason) {
        System.out.println("=== TRỪ TỒN KHO TỪ ORDER ITEMS ===");
        System.out.println("Order ID: " + orderId);
        
        
        List<OrderItem> orderItems = orderItemRepository.findByOrder_OrderId(orderId);
        System.out.println("Found OrderItems: " + orderItems.size());
        
        for (OrderItem orderItem : orderItems) {
            System.out.println("--- Processing OrderItem ---");
            System.out.println("OrderItem ID: " + orderItem.getOrderItemId());
            System.out.println("OrderItem Quantity: " + orderItem.getQuantity());
            
            ProductVariant variant = orderItem.getVariant();
            if (variant != null) {
                System.out.println("Variant ID: " + variant.getVariantId());
                System.out.println("Current Stock: " + variant.getQuantityInStock());
                
                
                if (variant.getQuantityInStock() < orderItem.getQuantity()) {
                    throw new IllegalArgumentException("Sản phẩm " + variant.getProduct().getName() + 
                        " không đủ tồn kho. Hiện tại: " + variant.getQuantityInStock() + 
                        ", Cần: " + orderItem.getQuantity());
                }
                
                
                int oldStock = variant.getQuantityInStock();
                variant.setQuantityInStock(variant.getQuantityInStock() - orderItem.getQuantity());
                productVariantRepository.save(variant);
                
                System.out.println("Stock updated: " + oldStock + " -> " + variant.getQuantityInStock());
                System.out.println("Đã trừ " + orderItem.getQuantity() + " sản phẩm " + 
                    (variant.getProduct() != null ? variant.getProduct().getName() : "Unknown") + 
                    " cho variant ID: " + variant.getVariantId() + " - Lý do: " + reason);
            } else {
                System.out.println("ERROR: Variant is NULL for OrderItem ID: " + orderItem.getOrderItemId());
            }
        }
        
        System.out.println("=== KẾT THÚC TRỪ TỒN KHO TỪ ORDER ITEMS ===");
    }

    /**
     * Trả lại số lượng hàng cho đơn hàng
     */
    private void returnInventoryToStock(Order order, String reason) {
        if (order.getOrderItems() != null && !order.getOrderItems().isEmpty()) {
            for (OrderItem orderItem : order.getOrderItems()) {
                ProductVariant variant = orderItem.getVariant();
                if (variant != null) {
                    
                    variant.setQuantityInStock(variant.getQuantityInStock() + orderItem.getQuantity());
                    productVariantRepository.save(variant);
                    
                    System.out.println("Đã trả lại " + orderItem.getQuantity() + " sản phẩm " + 
                        (variant.getProduct() != null ? variant.getProduct().getName() : "Unknown") + 
                        " cho variant ID: " + variant.getVariantId() + " - Lý do: " + reason);
                }
            }
        }
    }

    
    public BigDecimal calculateTotalAmount(List<OrderItem> items) {
        return items.stream()
                .map(item -> item.getPrice().multiply(BigDecimal.valueOf(item.getQuantity())))
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    public BigDecimal calculateFinalAmount(BigDecimal totalAmount, BigDecimal shippingFee, BigDecimal discountAmount) {
        return totalAmount.add(shippingFee).subtract(discountAmount);
    }
    
    public OrderDetailDTO convertToOrderDetailDTO(Order order) {
        OrderDetailDTO dto = new OrderDetailDTO();
        dto.setOrderId(order.getOrderId());
        dto.setStatus(order.getStatus());
        dto.setOrderType(order.getOrderType());
        dto.setTotalAmount(order.getTotalAmount());
        dto.setShippingFee(order.getShippingFee());
        dto.setDiscountAmount(order.getDiscountAmount());
        dto.setFinalAmount(order.getFinalAmount());
        dto.setNote(order.getNote());
        dto.setCreatedAt(order.getCreatedAt());
        dto.setUpdatedAt(order.getUpdatedAt());
        
        
        if (order.getCustomer() != null) {
            dto.setCustomerName(order.getCustomer().getName());
            dto.setCustomerEmail(order.getCustomer().getEmail());
            dto.setCustomerPhone(order.getCustomer().getPhone());
        }
        
        
        if (order.getShippingAddress() != null) {
            ShippingAddress shippingAddress = order.getShippingAddress();
            dto.setShippingName(shippingAddress.getName());
            dto.setShippingPhone(shippingAddress.getPhone());
            dto.setShippingAddress(shippingAddress.getSpecificAddress());
            dto.setShippingProvinceId(shippingAddress.getProvinceId());
            dto.setShippingWardId(shippingAddress.getWardId());
            dto.setShippingNote(shippingAddress.getNote());
            
            
            String provinceName = addressService.getProvinceNameByCode(shippingAddress.getProvinceId());
            String wardName = addressService.getWardNameByCode(shippingAddress.getWardId());
            dto.setShippingProvinceName(provinceName);
            dto.setShippingWardName(wardName);
            
            
            String fullAddress = addressService.buildFullAddress(
                shippingAddress.getSpecificAddress(),
                shippingAddress.getProvinceId(),
                shippingAddress.getWardId()
            );
            dto.setShippingFullAddress(fullAddress);
        }
        
        
        if (order.getPayments() != null && !order.getPayments().isEmpty()) {
            var payment = getBestPaymentForOrder(order);
            
            
            System.out.println("=== PAYMENT DEBUG START ===");
            System.out.println("Order ID: " + order.getOrderId());
            System.out.println("Total Payments: " + order.getPayments().size());
            System.out.println("Selected Payment ID: " + payment.getPaymentId());
            System.out.println("Selected Payment Status: " + payment.getPaymentStatus());
            System.out.println("Raw Payment Type: " + payment.getPaymentType());
            System.out.println("Raw Payment Status: " + payment.getPaymentStatus());
            System.out.println("Payment Amount: " + payment.getAmount());
            System.out.println("Transaction ID: " + payment.getTransactionId());
            System.out.println("Payment Date: " + payment.getPaymentDate());
            System.out.println("Payment Details: " + payment.getPaymentDetails());
            
            
            String paymentTypeCode = payment.getPaymentType().getCode();
            String paymentStatus = payment.getPaymentStatus();
            
            System.out.println("Processed Payment Type Code: " + paymentTypeCode);
            System.out.println("Processed Payment Status: " + paymentStatus);
            System.out.println("=== PAYMENT DEBUG END ===");
            
            dto.setPaymentType(paymentTypeCode);
            dto.setPaymentStatus(paymentStatus);
            dto.setPaymentAmount(payment.getAmount());
            dto.setPaymentDate(payment.getPaymentDate());
            dto.setTransactionId(payment.getTransactionId());
            dto.setPaymentDetails(payment.getPaymentDetails());
        } else {
            
            System.out.println("=== PAYMENT DEBUG - NO PAYMENTS ===");
            System.out.println("Order ID: " + order.getOrderId() + " - No payment records found");
            System.out.println("Order payments list: " + order.getPayments());
            System.out.println("=== PAYMENT DEBUG END ===");
            
            dto.setPaymentType(null);
            dto.setPaymentStatus(null);
            dto.setPaymentAmount(null);
            dto.setPaymentDate(null);
            dto.setTransactionId(null);
            dto.setPaymentDetails(null);
        }
        
        
        if (order.getOrderItems() != null) {
            List<OrderItemDetailDTO> itemDTOs = order.getOrderItems().stream()
                    .map(item -> {
                        OrderItemDetailDTO itemDTO = new OrderItemDetailDTO();
                        itemDTO.setOrderItemId(item.getOrderItemId());
                        
                        // Lấy variant bao gồm cả soft-deleted
                        Long variantId = null;
                        try {
                            if (item.getVariant() != null) {
                                variantId = item.getVariant().getVariantId();
                            }
                        } catch (Exception e) {
                            // Nếu có lỗi khi truy cập variant (soft-deleted), thử lấy từ database
                            System.err.println("Error accessing variant from OrderItem: " + item.getOrderItemId() + " - " + e.getMessage());
                            variantId = getVariantIdFromOrderItem(item.getOrderItemId());
                        }
                        
                        ProductVariant variant = null;
                        if (variantId != null) {
                            try {
                                variant = getVariantIncludingDeleted(variantId);
                            } catch (Exception e) {
                                System.err.println("Error getting variant for order item: " + item.getOrderItemId() + " - " + e.getMessage());
                            }
                        }
                        
                        if (variant != null) {
                            itemDTO.setProductVariantId(variant.getVariantId());
                            itemDTO.setSku(variant.getSku());
                            itemDTO.setQuantity(item.getQuantity());
                            itemDTO.setPrice(item.getPrice());
                            itemDTO.setPriceAtPurchase(item.getPriceAtPurchase());
                            
                            if (variant.getProduct() != null) {
                                String productName = variant.getProduct().getName();
                                if (variant.getDeletedAt() != null) {
                                    productName += " (Đã xóa)";
                                }
                                itemDTO.setProductId(variant.getProduct().getProductId());
                                itemDTO.setProductName(productName);
                                itemDTO.setVariantName(variant.getName() != null ? variant.getName() : "Biến thể đã xóa");
                            }
                            
                            if (variant.getColor() != null) {
                                itemDTO.setColorName(variant.getColor().getName());
                            }
                            
                            if (variant.getSize() != null) {
                                itemDTO.setSizeName(variant.getSize().getName());
                            }
                            
                            if (variant.getImages() != null && !variant.getImages().isEmpty()) {
                                String variantImageUrl = variant.getImages().get(0).getImageUrl();
                                itemDTO.setImageUrl(variantImageUrl);
                                System.out.println("DEBUG - OrderItem " + item.getOrderItemId() + " - Variant Image URL: " + variantImageUrl);
                            } else {
                                System.out.println("DEBUG - OrderItem " + item.getOrderItemId() + " - No variant images found");
                            }
                            
                            if (variant.getProduct() != null && variant.getProduct().getImages() != null && !variant.getProduct().getImages().isEmpty()) {
                                String productImageUrl = variant.getProduct().getImages().get(0).getImageUrl();
                                itemDTO.setProductImageUrl(productImageUrl);
                                System.out.println("DEBUG - OrderItem " + item.getOrderItemId() + " - Product Image URL: " + productImageUrl);
                            } else {
                                System.out.println("DEBUG - OrderItem " + item.getOrderItemId() + " - No product images found");
                            }
                        } else {
                            // Variant không tồn tại hoặc bị lỗi
                            itemDTO.setProductVariantId(variantId);
                            itemDTO.setSku("N/A");
                            itemDTO.setQuantity(item.getQuantity());
                            itemDTO.setPrice(item.getPrice());
                            itemDTO.setPriceAtPurchase(item.getPriceAtPurchase());
                            itemDTO.setProductName("Sản phẩm không tồn tại");
                            itemDTO.setVariantName("Biến thể không tồn tại");
                        }
                        
                        return itemDTO;
                    })
                    .collect(Collectors.toList());
            dto.setOrderItems(itemDTOs);
            
            // Debug: Kiểm tra dữ liệu cuối cùng
            System.out.println("DEBUG - Final OrderItemDetailDTOs:");
            for (OrderItemDetailDTO itemDTO : itemDTOs) {
                System.out.println("  - OrderItem " + itemDTO.getOrderItemId() + 
                                " - imageUrl: " + itemDTO.getImageUrl() + 
                                " - productImageUrl: " + itemDTO.getProductImageUrl());
            }
            
            List<Map<String, Object>> itemsForCustomer = order.getOrderItems().stream()
                    .map(item -> {
                        Map<String, Object> itemMap = new HashMap<>();
                        itemMap.put("orderItemId", item.getOrderItemId());
                        itemMap.put("quantity", item.getQuantity());
                        
                        // Lấy variant bao gồm cả soft-deleted
                        Long variantId = null;
                        try {
                            if (item.getVariant() != null) {
                                variantId = item.getVariant().getVariantId();
                            }
                        } catch (Exception e) {
                            // Nếu có lỗi khi truy cập variant (soft-deleted), thử lấy từ database
                            System.err.println("Error accessing variant from OrderItem: " + item.getOrderItemId() + " - " + e.getMessage());
                            variantId = getVariantIdFromOrderItem(item.getOrderItemId());
                        }
                        
                        ProductVariant variant = null;
                        if (variantId != null) {
                            try {
                                variant = getVariantIncludingDeleted(variantId);
                            } catch (Exception e) {
                                System.err.println("Error getting variant for customer item: " + item.getOrderItemId() + " - " + e.getMessage());
                            }
                        }
                        
                        Map<String, Object> variantMap = new HashMap<>();
                        if (variant != null) {
                            variantMap.put("variantId", variant.getVariantId());
                            variantMap.put("name", variant.getName() != null ? variant.getName() : "Biến thể đã xóa");
                            variantMap.put("sku", variant.getSku() != null ? variant.getSku() : "N/A");
                            
                            if (variant.getProduct() != null) {
                                String productName = variant.getProduct().getName();
                                if (variant.getDeletedAt() != null) {
                                    productName += " (Đã xóa)";
                                }
                                variantMap.put("productName", productName);
                            }
                            
                            if (variant.getColor() != null) {
                                variantMap.put("colorName", variant.getColor().getName());
                            }
                            
                            if (variant.getSize() != null) {
                                variantMap.put("sizeName", variant.getSize().getName());
                            }
                            
                            if (variant.getImages() != null && !variant.getImages().isEmpty()) {
                                List<Map<String, Object>> images = variant.getImages().stream()
                                        .map(img -> {
                                            Map<String, Object> imgMap = new HashMap<>();
                                            imgMap.put("imageUrl", img.getImageUrl());
                                            return imgMap;
                                        })
                                        .collect(Collectors.toList());
                                variantMap.put("images", images);
                            }
                        } else {
                            // Variant không tồn tại hoặc bị lỗi
                            variantMap.put("variantId", variantId);
                            variantMap.put("name", "Biến thể không tồn tại");
                            variantMap.put("sku", "N/A");
                            variantMap.put("productName", "Sản phẩm không tồn tại");
                        }
                        
                        itemMap.put("sku", variant != null ? variant.getSku() : "N/A");
                        itemMap.put("price", item.getPrice());
                        itemMap.put("priceAtPurchase", item.getPriceAtPurchase());
                        itemMap.put("variant", variantMap);
                        return itemMap;
                    })
                    .collect(Collectors.toList());
            dto.setItems(itemsForCustomer);
        }
        
        return dto;
    }

    
    
    /**
     * Delivery failed với lý do
     */
    @Transactional
    public void markDeliveryFailed(Long orderId, String failureReason, String reportedBy) {
        updateOrderStatus(orderId, "delivery_failed", failureReason, reportedBy, false);
    }
    
    /**
     * Retry delivery
     */
    @Transactional
    public void retryDelivery(Long orderId, String note, String updatedBy) {
        updateOrderStatus(orderId, "shipping", note, updatedBy, false);
    }
    
    /**
     * Mark delivered
     */
    @Transactional  
    public void markDelivered(Long orderId, String deliveredBy) {
        updateOrderStatus(orderId, "delivered", "", deliveredBy, false);
    }
    
    /**
     * Customer cancel order
     */
    @Transactional
    public void customerCancelOrder(Long orderId, Long customerId, String reason) {
        Order order = orderRepository.findById(orderId)
            .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy đơn hàng"));
            
        
        if (!OrderStatusEnum.canCustomerCancel(OrderStatusEnum.fromCode(order.getStatus()))) {
            throw new IllegalArgumentException("Không thể hủy đơn hàng ở trạng thái hiện tại");
        }
        
        if (!order.getCustomer().getCustomerId().equals(customerId)) {
            throw new IllegalArgumentException("Không có quyền hủy đơn hàng này");
        }
        
        // Giảm số lần sử dụng coupon nếu đơn hàng có sử dụng coupon
        if (order.getCoupon() != null && order.getCoupon().getCouponId() != null) {
            try {
                // Tìm coupon và giảm số lần sử dụng
                Coupon coupon = couponRepository.findById(order.getCoupon().getCouponId()).orElse(null);
                if (coupon != null && coupon.getUsageCount() > 0) {
                    coupon.setUsageCount(coupon.getUsageCount() - 1);
                    couponRepository.save(coupon);
                    System.out.println("Đã giảm số lần sử dụng cho coupon ID: " + coupon.getCouponId() + " (Khách hàng hủy đơn hàng)");
                }
            } catch (Exception e) {
                System.err.println("Lỗi khi giảm số lần sử dụng coupon: " + e.getMessage());
            }
        }
        
        updateOrderStatus(orderId, "cancelled", reason, "customer", false);
    }
    
    /**
     * Lấy danh sách trạng thái tiếp theo có thể chuyển
     */
    public java.util.List<String> getAvailableNextStatuses(Long orderId) {
        Order order = orderRepository.findById(orderId).orElse(null);
        if (order == null) {
            return new java.util.ArrayList<>();
        }
        
        OrderStatusEnum currentStatus = OrderStatusEnum.fromCode(order.getStatus());
        java.util.List<String> availableStatuses = new java.util.ArrayList<>();
        
        if (currentStatus != null) {
            for (OrderStatusEnum status : OrderStatusEnum.values()) {
                if (OrderStatusEnum.canTransitionTo(currentStatus, status)) {
                    availableStatuses.add(status.getCode());
                }
            }
        }
        
        return availableStatuses;
    }

    /**
     * Xử lý hoàn tiền cho đơn hàng đã thanh toán online
     */
    @Transactional
    public void processRefund(Long orderId, BigDecimal refundAmount, String reason, String processedBy) {
                Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy đơn hàng"));
        if (!canRefund(order)) {
            throw new IllegalArgumentException("Đơn hàng không thể hoàn tiền");
        }
        List<Payment> payments = paymentRepository.findByOrder_OrderId(orderId);
        System.out.println("Found payments: " + payments.size());
        
        if (!payments.isEmpty()) {
            
            Payment payment = payments.get(0);
            System.out.println("Payment ID: " + payment.getPaymentId());
            System.out.println("Old Payment Status: " + payment.getPaymentStatus());
            
            payment.setPaymentStatus("refunded");
            System.out.println("New Payment Status: " + payment.getPaymentStatus());
            
            
            String refundNote = String.format( "Hoàn tiền: " + payment.getAmount() + " VNĐ. Lý do:  " + reason + ". Bởi: " + processedBy);
            System.out.println("Refund Note: " + refundNote);
            
            String oldDetails = payment.getPaymentDetails();
            String newDetails = (oldDetails != null ? oldDetails + "\n" : "") + refundNote;
            payment.setPaymentDetails(newDetails);
            
            paymentRepository.save(payment);
            System.out.println("Payment updated successfully");
        } else {
            System.out.println("WARNING: No payments found for order");
        }
        
        
        String refundNote = String.format("Đã hoàn tiền: %s VNĐ. Lý do: %s", 
            refundAmount, reason);
        updateOrderNote(orderId, refundNote);
    }
    
    /**
     * Kiểm tra đơn hàng có thể hoàn tiền không
     */
    private boolean canRefund(Order order) {
        System.out.println("=== CAN REFUND DEBUG ===");
        System.out.println("Order ID: " + order.getOrderId());
        System.out.println("Order Type: " + order.getOrderType());
        System.out.println("Order Status: " + order.getStatus());
        
        
        
        
        
        
        if (order.getOrderType() == null || !"online".equals(order.getOrderType())) {
            System.out.println("CAN REFUND: false - Order type is not online");
            return false;
        }
        
        
        String orderStatus = order.getStatus();
        if (!"delivery_failed".equals(orderStatus)) {
            System.out.println("CAN REFUND: false - Order status is not delivery_failed (current: " + orderStatus + ")");
            return false;
        }
        
        
        List<Payment> payments = paymentRepository.findByOrder_OrderId(order.getOrderId());
        System.out.println("Total payments found: " + payments.size());
        
        if (payments.isEmpty()) {
            System.out.println("CAN REFUND: false - No payments found");
            return false;
        }
        
        
        Payment payment = payments.get(0);
        System.out.println("Payment ID: " + payment.getPaymentId());
        System.out.println("Payment Status: " + payment.getPaymentStatus());
        System.out.println("Payment Type: " + payment.getPaymentType());
        System.out.println("Payment Amount: " + payment.getAmount());
        System.out.println("Payment Date: " + payment.getPaymentDate());
        
        
        if (!"completed".equalsIgnoreCase(payment.getPaymentStatus())) {
            System.out.println("CAN REFUND: false - Payment not completed");
            return false;
        }
        
        
        if (payment.getPaymentType() != Payment.PaymentType.VNPAY) {
            System.out.println("CAN REFUND: false - Payment type is not VNPAY (current: " + payment.getPaymentType() + ")");
            return false;
        }
        
        
        System.out.println("CAN REFUND: true - All conditions met");
        System.out.println("✓ Order type: online");
        System.out.println("✓ Order status: delivery_failed");
        System.out.println("✓ Payment status: completed");
        System.out.println("✓ Payment type: VNPAY");
        return true;
    }
    
    /**
     * Lấy lịch sử trạng thái đơn hàng
     */
    public List<OrderStatus> getOrderStatusHistory(Long orderId) {
        return orderStatusRepository.findByOrderOrderIdOrderByCreatedAtDesc(orderId);
    }
    
    /**
     * Lấy thông tin payment của đơn hàng
     */
    public Map<String, Object> getOrderPaymentInfo(Long orderId) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy đơn hàng"));
        
        Map<String, Object> paymentInfo = new HashMap<>();
        
        List<Payment> payments = paymentRepository.findByOrder_OrderId(orderId);
        System.out.println("Total payments found: " + payments.size());
        if (!payments.isEmpty()) {
            
            Payment payment = payments.get(0);
            paymentInfo.put("orderId", payment.getOrder().getOrderId());
            paymentInfo.put("paymentType", payment.getPaymentType().name());
            paymentInfo.put("paymentStatus", payment.getPaymentStatus());
            paymentInfo.put("amount", payment.getAmount());
            paymentInfo.put("paymentDate", payment.getPaymentDate());
            paymentInfo.put("transactionId", payment.getTransactionId());
            paymentInfo.put("canRefund", canRefund(order));
        } else {
            paymentInfo.put("paymentType", "N/A");
            paymentInfo.put("paymentStatus", "N/A");
            paymentInfo.put("amount", BigDecimal.ZERO);
            paymentInfo.put("canRefund", false);
        }
        
        return paymentInfo;
    }
}
