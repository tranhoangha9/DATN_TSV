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

@Service
public class OrderService {
    
    @Autowired
    private OrderTrackingService orderTrackingService;
    
    // Cache để tránh gọi API nhiều lần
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
        // Kiểm tra xem keyword có phải là số hoặc có format ORD# không
        Long orderId = null;
        try {
            // Loại bỏ các ký tự không phải số từ keyword
            String numericPart = keyword.replaceAll("[^0-9]", "");
            if (!numericPart.isEmpty()) {
                orderId = Long.parseLong(numericPart);
            }
        } catch (NumberFormatException e) {
            // Nếu không parse được, set orderId = null
        }
        
        return orderRepository.searchOrders(keyword, orderId, pageable);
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
    
    // Method helper để lấy payment đúng cho order
    private Payment getBestPaymentForOrder(Order order) {
        if (order.getPayments() == null || order.getPayments().isEmpty()) {
            return null;
        }
        
        // Ưu tiên 1: Payment có status completed
        var completedPayment = order.getPayments().stream()
            .filter(p -> "completed".equals(p.getPaymentStatus()))
            .findFirst();
        
        if (completedPayment.isPresent()) {
            System.out.println("Found completed payment: " + completedPayment.get().getPaymentId());
            return completedPayment.get();
        }
        
        // Ưu tiên 2: Payment có paymentDate (đã được xử lý)
        var processedPayment = order.getPayments().stream()
            .filter(p -> p.getPaymentDate() != null)
            .max((p1, p2) -> p1.getPaymentDate().compareTo(p2.getPaymentDate()));
        
        if (processedPayment.isPresent()) {
            System.out.println("Found processed payment: " + processedPayment.get().getPaymentId());
            return processedPayment.get();
        }
        
        // Ưu tiên 3: Payment mới nhất (theo ID)
        var latestPayment = order.getPayments().stream()
            .max((p1, p2) -> p1.getPaymentId().compareTo(p2.getPaymentId()));
        
        if (latestPayment.isPresent()) {
            System.out.println("Found latest payment: " + latestPayment.get().getPaymentId());
            return latestPayment.get();
        }
        
        // Fallback: Payment đầu tiên
        var firstPayment = order.getPayments().get(0);
        System.out.println("Using first payment: " + firstPayment.getPaymentId());
        return firstPayment;
    }
    
    // Method test để kiểm tra payment trực tiếp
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
        // Đảm bảo finalAmount không null
        if (order.getFinalAmount() == null) {
            BigDecimal totalAmount = order.getTotalAmount() != null ? order.getTotalAmount() : BigDecimal.ZERO;
            BigDecimal shippingFee = order.getShippingFee() != null ? order.getShippingFee() : BigDecimal.ZERO;
            BigDecimal discountAmount = order.getDiscountAmount() != null ? order.getDiscountAmount() : BigDecimal.ZERO;
            order.setFinalAmount(calculateFinalAmount(totalAmount, shippingFee, discountAmount));
        }
        
        // Đặt trạng thái mặc định dựa trên loại đơn hàng
        String defaultStatus = "pending";
        if ("offline".equals(order.getOrderType())) {
            defaultStatus = "delivered"; // Đơn hàng offline được coi như đã giao xong
        }
        order.setStatus(defaultStatus);
        order.setCreatedAt(LocalDateTime.now());
        order.setUpdatedAt(LocalDateTime.now());
        
        Order savedOrder = orderRepository.save(order);
        
        // Tạo bản ghi trạng thái đầu tiên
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
        
        // Trừ tồn kho ngay cho đơn hàng offline (vì đã hoàn thành)
        if ("offline".equals(order.getOrderType())) {
            deductInventoryFromStock(savedOrder, "Tạo đơn hàng offline");
        }
        
        return savedOrder;
    }

    @Transactional
    public Order createOrderFromDTO(OrderCreateRequestDTO orderDTO, Customer customer) {
        // Validation
        if (orderDTO.getItems() == null || orderDTO.getItems().isEmpty()) {
            throw new IllegalArgumentException("Đơn hàng phải có ít nhất một sản phẩm");
        }      
        if (orderDTO.getPayment() == null) {
            throw new IllegalArgumentException("Thông tin thanh toán không được để trống");
        }
        // Customer có thể null cho counter-sale
        // ShippingAddress chỉ bắt buộc khi có yêu cầu giao hàng (customer != null hoặc có shippingAddress)

        // Tính toán finalAmount nếu chưa có
        BigDecimal finalAmount = orderDTO.getFinalAmount();
        if (finalAmount == null) {
            // Tính toán từ các thành phần
            BigDecimal totalAmount = BigDecimal.ZERO;
            BigDecimal shippingFee = orderDTO.getShippingFee() != null ? orderDTO.getShippingFee() : BigDecimal.ZERO;
            BigDecimal discountAmount = orderDTO.getDiscountAmount() != null ? orderDTO.getDiscountAmount() : BigDecimal.ZERO;
            
            // Tính tổng từ items
            if (orderDTO.getItems() != null) {
                for (OrderItemDTO itemDTO : orderDTO.getItems()) {
                    if (itemDTO.getPrice() != null) {
                        totalAmount = totalAmount.add(itemDTO.getPrice().multiply(BigDecimal.valueOf(itemDTO.getQuantity())));
                    }
                }
            }
            
            finalAmount = calculateFinalAmount(totalAmount, shippingFee, discountAmount);
        }

        // Tạo Order với timestamp unique
        LocalDateTime now = LocalDateTime.now();
        
        // Đặt trạng thái mặc định dựa trên loại đơn hàng
        String defaultStatus = "pending";
        if ("offline".equals(orderDTO.getOrderType())) {
            defaultStatus = "delivered"; // Đơn hàng offline được coi như đã giao xong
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
        
        // Set employee nếu có (cho counter-sale)
        if (orderDTO.getEmployeeId() != null) {
            order.setEmployee(employeeRepository.findById(orderDTO.getEmployeeId()).orElse(null));
        }
        
        // Set coupon if provided (chỉ khi có couponId)
        if (orderDTO.getCouponId() != null && orderDTO.getCouponId() > 0) {
            order.setCoupon(couponRepository.findById(orderDTO.getCouponId()).orElse(null));
        }
        // Save order first
        Order savedOrder = orderRepository.save(order);
        // Create OrderItems
        if (orderDTO.getItems() != null) {
            System.out.println("=== TẠO ORDER ITEMS ===");
            System.out.println("Items count: " + orderDTO.getItems().size());
            
            for (OrderItemDTO itemDTO : orderDTO.getItems()) {
                System.out.println("--- Processing ItemDTO ---");
                System.out.println("ProductVariantId: " + itemDTO.getProductVariantId());
                System.out.println("Quantity: " + itemDTO.getQuantity());
                System.out.println("Price: " + itemDTO.getPrice());
                
                ProductVariant variant = productVariantRepository.findById(itemDTO.getProductVariantId())
                        .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy biến thể sản phẩm: " + itemDTO.getProductVariantId()));

                System.out.println("Found Variant ID: " + variant.getVariantId());
                System.out.println("Variant SKU: " + variant.getSku());
                System.out.println("Variant Stock: " + variant.getQuantityInStock());

                // Kiểm tra tồn kho (chỉ kiểm tra, không trừ ngay)
                if (variant.getQuantityInStock() < itemDTO.getQuantity()) {
                    throw new IllegalArgumentException("Sản phẩm " + variant.getProduct().getName() + " không đủ tồn kho");
                }

                // tạo orderItem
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
                
                // Trừ tồn kho ngay sau khi tạo OrderItem cho đơn hàng offline
                if ("offline".equals(orderDTO.getOrderType())) {
                    System.out.println("=== TRỪ TỒN KHO NGAY CHO ORDER ITEM ===");
                    System.out.println("Trừ " + itemDTO.getQuantity() + " sản phẩm cho variant ID: " + variant.getVariantId());
                    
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
        // Create ShippingAddress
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
        // Create Payment
        if (orderDTO.getPayment() != null) {
			PaymentDTO paymentDTO = orderDTO.getPayment();
            
            // Xác định payment type và status dựa trên loại đơn hàng
            Payment.PaymentType paymentType = paymentDTO.getPaymentType();
            String paymentStatus = "pending";
            LocalDateTime paymentDate = null;
            
            // Nếu là đơn hàng offline (tại quầy), luôn sử dụng COD và completed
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
        // Tạo bản ghi trạng thái đầu tiên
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
        
        // Tồn kho đã được trừ trong vòng lặp tạo OrderItem cho đơn hàng offline
        if ("offline".equals(orderDTO.getOrderType())) {
            System.out.println("=== HOÀN THÀNH TẠO ĐƠN HÀNG OFFLINE ===");
            System.out.println("Order ID: " + savedOrder.getOrderId());
            System.out.println("Tồn kho đã được trừ trong quá trình tạo OrderItem");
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
        // Lưu trạng thái cũ trước khi cập nhật
        String previousStatus = order.getStatus();
        
        // Xử lý business logic cho từng transition
        handleStatusTransition(order, previousStatus, newStatus, updatedBy, note);
        
        // Cập nhật trạng thái đơn hàng
        order.setStatus(newStatus);
        order.setUpdatedAt(LocalDateTime.now());
        orderRepository.save(order);
        
        // Tạo bản ghi lịch sử trạng thái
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

    // Overload method cho backward compatibility
    @Transactional
    public void updateOrderStatus(Long orderId, String newStatus) {
        updateOrderStatus(orderId, newStatus, null, "admin", false);
    }

    @Transactional
    public void updateOrderNote(Long orderId, String note) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy đơn hàng"));
        
        // Thêm "(admin)" vào ghi chú nếu chưa có
        String finalNote = note;
        if (note != null && !note.trim().isEmpty() && !note.contains("(admin)")) {
            finalNote = "(admin) " + note;
        }
        
        order.setNote(finalNote);
        order.setUpdatedAt(LocalDateTime.now());
        orderRepository.save(order);
    }
    
    /**
     * Xử lý business logic cho từng status transition
     */
    private void handleStatusTransition(Order order, String fromStatus, String toStatus, String updatedBy, String note) {
        switch (toStatus) {
            case "confirmed":
                // Trừ tồn kho khi xác nhận đơn hàng
                deductInventoryFromStock(order, "Xác nhận đơn hàng");
                break;
                
            case "delivered":
                // Set delivered date và return deadline vào Orders.note
                orderTrackingService.markDelivered(order.getOrderId(), updatedBy);
     
                // Cập nhật COD payment status
                updateCODPaymentStatus(order);
                break;
                
            case "delivery_failed":
                // Xử lý giao hàng thất bại mới
                handleDeliveryFailure(order, note, updatedBy);
                break;
                
            case "cancelled":
                // Hoàn tồn kho nếu đã confirmed
                if (!"pending".equals(fromStatus)) {
                    returnInventoryToStock(order, "Hủy đơn hàng");
                }
                break;
                
            case "returned":
                // Hoàn tồn kho khi trả hàng
                returnInventoryToStock(order, "Trả hàng");
                break;
        }
    }
    
    /**
     * Xử lý giao hàng thất bại với logic mới
     */
    private void handleDeliveryFailure(Order order, String note, String updatedBy) {
        // Lưu thông tin giao hàng thất bại
        String failureReason = note != null ? note : "Không rõ lý do";
        orderTrackingService.markDeliveryFailed(order.getOrderId(), failureReason, updatedBy);
        
        // Phân tích lý do để quyết định có trả kho hay không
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
        
        // Các lý do KHÔNG trả kho
        if (lowerNote.contains("mất hàng") || lowerNote.contains("lost")) {
            return false;
        }
        
        // Các lý do CÓ trả kho
        if (lowerNote.contains("khách từ chối") || lowerNote.contains("customer refused") ||
            lowerNote.contains("lý do khác") || lowerNote.contains("other")) {
            return true;
        }
        
        // Mặc định không trả kho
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
        // Kiểm tra xem đơn hàng có thể hủy không
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy đơn hàng"));
        
        OrderStatusEnum currentStatus = getOrderStatusEnum(order.getStatus());
        if (currentStatus == null || !OrderStatusEnum.canAdminCancel(currentStatus)) {
            throw new IllegalArgumentException("Không thể hủy đơn hàng ở trạng thái '" + 
                (currentStatus != null ? currentStatus.getDisplayName() : order.getStatus()) + "'");
        }
        
        // Chỉ trả lại tồn kho nếu đơn hàng đã được xác nhận (confirmed trở lên)
        if (!"pending".equals(order.getStatus())) {
            returnInventoryToStock(order, "Hủy đơn hàng");
        }
        
        updateOrderStatus(orderId, "cancelled", reason, "admin", false);
    }

    // Method getOrderStatusHistory đã được định nghĩa ở cuối file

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
                    
                    // Kiểm tra lại tồn kho trước khi trừ
                    if (variant.getQuantityInStock() < orderItem.getQuantity()) {
                        throw new IllegalArgumentException("Sản phẩm " + variant.getProduct().getName() + 
                            " không đủ tồn kho để xác nhận đơn hàng. Hiện tại: " + variant.getQuantityInStock() + 
                            ", Cần: " + orderItem.getQuantity());
                    }
                    
                    // Trừ tồn kho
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
        
        // Lấy OrderItems trực tiếp từ repository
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
                
                // Kiểm tra lại tồn kho trước khi trừ
                if (variant.getQuantityInStock() < orderItem.getQuantity()) {
                    throw new IllegalArgumentException("Sản phẩm " + variant.getProduct().getName() + 
                        " không đủ tồn kho. Hiện tại: " + variant.getQuantityInStock() + 
                        ", Cần: " + orderItem.getQuantity());
                }
                
                // Trừ tồn kho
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
                    // Cộng lại số lượng đã trừ khi xác nhận đơn hàng
                    variant.setQuantityInStock(variant.getQuantityInStock() + orderItem.getQuantity());
                    productVariantRepository.save(variant);
                    
                    System.out.println("Đã trả lại " + orderItem.getQuantity() + " sản phẩm " + 
                        (variant.getProduct() != null ? variant.getProduct().getName() : "Unknown") + 
                        " cho variant ID: " + variant.getVariantId() + " - Lý do: " + reason);
                }
            }
        }
    }

    // Các method khác cho việc tính toán giá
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
        
        // Customer info
        if (order.getCustomer() != null) {
            dto.setCustomerName(order.getCustomer().getName());
            dto.setCustomerEmail(order.getCustomer().getEmail());
            dto.setCustomerPhone(order.getCustomer().getPhone());
        }
        
        // Shipping address info
        if (order.getShippingAddress() != null) {
            ShippingAddress shippingAddress = order.getShippingAddress();
            dto.setShippingName(shippingAddress.getName());
            dto.setShippingPhone(shippingAddress.getPhone());
            dto.setShippingAddress(shippingAddress.getSpecificAddress());
            dto.setShippingProvinceId(shippingAddress.getProvinceId());
            dto.setShippingWardId(shippingAddress.getWardId());
            dto.setShippingNote(shippingAddress.getNote());
            
            // Lấy tên đầy đủ của tỉnh thành và phường xã
            String provinceName = addressService.getProvinceNameByCode(shippingAddress.getProvinceId());
            String wardName = addressService.getWardNameByCode(shippingAddress.getWardId());
            dto.setShippingProvinceName(provinceName);
            dto.setShippingWardName(wardName);
            
            // Tạo địa chỉ đầy đủ
            String fullAddress = addressService.buildFullAddress(
                shippingAddress.getSpecificAddress(),
                shippingAddress.getProvinceId(),
                shippingAddress.getWardId()
            );
            dto.setShippingFullAddress(fullAddress);
        }
        
        // Payment info - Sử dụng method helper để lấy payment đúng
        if (order.getPayments() != null && !order.getPayments().isEmpty()) {
            var payment = getBestPaymentForOrder(order);
            
            // Debug log chi tiết trước khi set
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
            
            // Sửa lỗi: PaymentType là enum, cần lấy code thay vì name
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
            // Nếu không có payment record, set null để frontend xử lý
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
        
        // Order items
        if (order.getOrderItems() != null) {
            List<OrderItemDetailDTO> itemDTOs = order.getOrderItems().stream()
                    .map(item -> {
                        OrderItemDetailDTO itemDTO = new OrderItemDetailDTO();
                        itemDTO.setOrderItemId(item.getOrderItemId());
                        itemDTO.setProductVariantId(item.getVariant().getVariantId());
                        itemDTO.setSku(item.getVariant().getSku());
                        itemDTO.setQuantity(item.getQuantity());
                        itemDTO.setPrice(item.getPrice());
                        itemDTO.setPriceAtPurchase(item.getPriceAtPurchase());
                        
                        if (item.getVariant().getProduct() != null) {
                            itemDTO.setProductName(item.getVariant().getProduct().getName());
                            itemDTO.setVariantName(item.getVariant().getName());
                        }
                        
                        if (item.getVariant().getColor() != null) {
                            itemDTO.setColorName(item.getVariant().getColor().getName());
                        }
                        
                        if (item.getVariant().getSize() != null) {
                            itemDTO.setSizeName(item.getVariant().getSize().getName());
                        }
                        
                        // Get first image
                        if (item.getVariant().getImages() != null && !item.getVariant().getImages().isEmpty()) {
                            itemDTO.setProductImageUrl(item.getVariant().getImages().get(0).getImageUrl());
                        }
                        
                        return itemDTO;
                    })
                    .collect(Collectors.toList());
            dto.setOrderItems(itemDTOs);
            
            // Add items for customer view (with variant info)
            List<Map<String, Object>> itemsForCustomer = order.getOrderItems().stream()
                    .map(item -> {
                        Map<String, Object> itemMap = new HashMap<>();
                        itemMap.put("orderItemId", item.getOrderItemId());
                        itemMap.put("quantity", item.getQuantity());
                        itemMap.put("sku", item.getVariant().getSku());
                        itemMap.put("price", item.getPrice());
                        itemMap.put("priceAtPurchase", item.getPriceAtPurchase());
                        
                        // Add variant info
                        Map<String, Object> variantMap = new HashMap<>();
                        if (item.getVariant() != null) {
                            variantMap.put("variantId", item.getVariant().getVariantId());
                            variantMap.put("name", item.getVariant().getName());
                            variantMap.put("sku", item.getVariant().getSku());
                            
                            if (item.getVariant().getProduct() != null) {
                                variantMap.put("productName", item.getVariant().getProduct().getName());
                            }
                            
                            if (item.getVariant().getColor() != null) {
                                variantMap.put("colorName", item.getVariant().getColor().getName());
                            }
                            
                            if (item.getVariant().getSize() != null) {
                                variantMap.put("sizeName", item.getVariant().getSize().getName());
                            }
                            
                            // Add images
                            if (item.getVariant().getImages() != null && !item.getVariant().getImages().isEmpty()) {
                                List<Map<String, Object>> images = item.getVariant().getImages().stream()
                                        .map(img -> {
                                            Map<String, Object> imgMap = new HashMap<>();
                                            imgMap.put("imageUrl", img.getImageUrl());
                                            return imgMap;
                                        })
                                        .collect(Collectors.toList());
                                variantMap.put("images", images);
                            }
                        }
                        itemMap.put("variant", variantMap);
                        return itemMap;
                    })
                    .collect(Collectors.toList());
            dto.setItems(itemsForCustomer);
        }
        
        return dto;
    }

    // === NEW WORKFLOW METHODS ===
    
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
        updateOrderStatus(orderId, "shipping", note != null ? note : "Thử giao lại", updatedBy, false);
    }
    
    /**
     * Mark delivered với tracking info
     */
    @Transactional  
    public void markDelivered(Long orderId, String deliveredBy) {
        updateOrderStatus(orderId, "delivered", "Giao hàng thành công", deliveredBy, false);
    }
    
    /**
     * Customer cancel order
     */
    @Transactional
    public void customerCancelOrder(Long orderId, Long customerId, String reason) {
        Order order = orderRepository.findById(orderId)
            .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy đơn hàng"));
            
        // Validate permission
        if (!OrderStatusEnum.canCustomerCancel(OrderStatusEnum.fromCode(order.getStatus()))) {
            throw new IllegalArgumentException("Không thể hủy đơn hàng ở trạng thái hiện tại");
        }
        
        if (!order.getCustomer().getCustomerId().equals(customerId)) {
            throw new IllegalArgumentException("Không có quyền hủy đơn hàng này");
        }
        
        updateOrderStatus(orderId, "cancelled", "Khách hàng hủy: " + reason, "customer", false);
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

    // Method to get ward name by ID using API
    private String getWardNameById(String wardId) {
        if (wardId == null || wardId.trim().isEmpty()) {
            return "Không xác định";
        }
        if (wardCache.containsKey(wardId)) {
            return wardCache.get(wardId);
        }
        try {
            RestTemplate restTemplate = new RestTemplate();
            String url = "https://provinces.open-api.vn/api/w/" + wardId;
            Map<String, Object> response = restTemplate.getForObject(url, Map.class);
            String name = response != null && response.containsKey("name") ? (String) response.get("name") : "Không xác định";
            wardCache.put(wardId, name);
            return name;
        } catch (Exception e) {
            wardCache.put(wardId, "Không xác định");
            return "Không xác định";
        }
    }

    // Method to get district name by ID using API
    private String getDistrictNameById(String districtId) {
        if (districtId == null || districtId.trim().isEmpty()) {
            return "Không xác định";
        }
        if (districtCache.containsKey(districtId)) {
            return districtCache.get(districtId);
        }
        try {
            RestTemplate restTemplate = new RestTemplate();
            String url = "https://provinces.open-api.vn/api/d/" + districtId;
            Map<String, Object> response = restTemplate.getForObject(url, Map.class);
            String name = response != null && response.containsKey("name") ? (String) response.get("name") : "Không xác định";
            districtCache.put(districtId, name);
            return name;
        } catch (Exception e) {
            districtCache.put(districtId, "Không xác định");
            return "Không xác định";
        }
    }

    // Method to get province name by ID using API
    private String getProvinceNameById(String provinceId) {
        if (provinceId == null || provinceId.trim().isEmpty()) {
            return "Không xác định";
        }
        if (provinceCache.containsKey(provinceId)) {
            return provinceCache.get(provinceId);
        }
        try {
            RestTemplate restTemplate = new RestTemplate();
            String url = "https://provinces.open-api.vn/api/p/" + provinceId;
            Map<String, Object> response = restTemplate.getForObject(url, Map.class);
            String name = response != null && response.containsKey("name") ? (String) response.get("name") : "Không xác định";
            provinceCache.put(provinceId, name);
            return name;
        } catch (Exception e) {
            provinceCache.put(provinceId, "Không xác định");
            return "Không xác định";
        }
    }

    /**
     * Xử lý hoàn tiền cho đơn hàng đã thanh toán online
     */
    @Transactional
    public void processRefund(Long orderId, BigDecimal refundAmount, String reason, String processedBy) {
        System.out.println("=== PROCESS REFUND DEBUG ===");
        System.out.println("Order ID: " + orderId);
        System.out.println("Refund Amount: " + refundAmount);
        System.out.println("Reason: " + reason);
        System.out.println("Processed By: " + processedBy);
        
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy đơn hàng"));
        
        System.out.println("Order found: " + order.getOrderId());
        System.out.println("Order Type: " + order.getOrderType());
        System.out.println("Order Status: " + order.getStatus());
        
        // Kiểm tra đơn hàng có thể hoàn tiền không
        System.out.println("Checking if order can be refunded...");
        if (!canRefund(order)) {
            System.out.println("ERROR: Order cannot be refunded");
            throw new IllegalArgumentException("Đơn hàng không thể hoàn tiền");
        }
        
        // Cập nhật trạng thái payment
        System.out.println("Updating payment status...");
        List<Payment> payments = paymentRepository.findByOrder_OrderId(orderId);
        System.out.println("Found payments: " + payments.size());
        
        if (!payments.isEmpty()) {
            // Lấy payment duy nhất của order
            Payment payment = payments.get(0);
            System.out.println("Payment ID: " + payment.getPaymentId());
            System.out.println("Old Payment Status: " + payment.getPaymentStatus());
            
            payment.setPaymentStatus("refunded");
            System.out.println("New Payment Status: " + payment.getPaymentStatus());
            
            // Lưu thông tin hoàn tiền vào note thay vì các trường mới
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
        
        // Cập nhật ghi chú đơn hàng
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
        
        // Kiểm tra đơn hàng có thể hoàn tiền không
        // - Đã thanh toán online (VNPay)
        // - Chưa hoàn tiền
        // - Chỉ cho phép hoàn tiền khi giao hàng thất bại
        
        if (order.getOrderType() == null || !"online".equals(order.getOrderType())) {
            System.out.println("CAN REFUND: false - Order type is not online");
            return false;
        }
        
        // Kiểm tra trạng thái đơn hàng - chỉ cho phép hoàn tiền khi giao hàng thất bại
        String orderStatus = order.getStatus();
        if (!"delivery_failed".equals(orderStatus)) {
            System.out.println("CAN REFUND: false - Order status is not delivery_failed (current: " + orderStatus + ")");
            return false;
        }
        
        // Kiểm tra payment status - mỗi order chỉ có 1 payment
        List<Payment> payments = paymentRepository.findByOrder_OrderId(order.getOrderId());
        System.out.println("Total payments found: " + payments.size());
        
        if (payments.isEmpty()) {
            System.out.println("CAN REFUND: false - No payments found");
            return false;
        }
        
        // Lấy payment duy nhất của order
        Payment payment = payments.get(0);
        System.out.println("Payment ID: " + payment.getPaymentId());
        System.out.println("Payment Status: " + payment.getPaymentStatus());
        System.out.println("Payment Type: " + payment.getPaymentType());
        System.out.println("Payment Amount: " + payment.getAmount());
        System.out.println("Payment Date: " + payment.getPaymentDate());
        
        // Kiểm tra đã thanh toán VNPay thành công và chưa hoàn tiền
        if (!"completed".equalsIgnoreCase(payment.getPaymentStatus())) {
            System.out.println("CAN REFUND: false - Payment not completed");
            return false;
        }
        
        // Kiểm tra payment type phải là VNPAY
        if (payment.getPaymentType() != Payment.PaymentType.VNPAY) {
            System.out.println("CAN REFUND: false - Payment type is not VNPAY (current: " + payment.getPaymentType() + ")");
            return false;
        }
        
        // Tất cả điều kiện đều thỏa mãn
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
            // Lấy payment duy nhất của order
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
