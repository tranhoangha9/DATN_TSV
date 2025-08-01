package com.datn.teeshirt.Service;

import java.math.BigDecimal;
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

@Service
public class OrderService {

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
        return orderRepository.findAll(pageable);
    }

    public Page<Order> getOrdersByStatus(String status, Pageable pageable) {
        return orderRepository.findByStatus(status, pageable);
    }

    public Page<Order> searchOrders(String keyword, Pageable pageable) {
        return orderRepository.searchOrders(keyword, pageable);
    }

    public Optional<Order> getOrderById(Long orderId) {
        return orderRepository.findById(orderId);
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
        
        // Đặt trạng thái mặc định
        order.setStatus("pending_payment");
        order.setCreatedAt(LocalDateTime.now());
        order.setUpdatedAt(LocalDateTime.now());
        
        Order savedOrder = orderRepository.save(order);
        
        // Tạo bản ghi trạng thái đầu tiên
        OrderStatus initialStatus = OrderStatus.builder()
                .order(savedOrder)
                .statusName("pending_payment")
                .previousStatus(null)
                .updatedBy("system")
                .note("Đơn hàng được tạo")
                .isAutomatic(true)
                .createdAt(LocalDateTime.now())
                .build();
        
        orderStatusRepository.save(initialStatus);
        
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
        Order order = Order.builder()
                .customer(customer)
                .totalAmount(finalAmount.add(orderDTO.getDiscountAmount() != null ? orderDTO.getDiscountAmount() : BigDecimal.ZERO))
                .shippingFee(orderDTO.getShippingFee() != null ? orderDTO.getShippingFee() : BigDecimal.ZERO)
                .discountAmount(orderDTO.getDiscountAmount() != null ? orderDTO.getDiscountAmount() : BigDecimal.ZERO)
                .finalAmount(finalAmount)
                .orderType(orderDTO.getOrderType())
                .note(orderDTO.getNote())
                .status("pending_payment") // Sử dụng đúng giá trị theo database constraint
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
            for (OrderItemDTO itemDTO : orderDTO.getItems()) {
                ProductVariant variant = productVariantRepository.findById(itemDTO.getProductVariantId())
                        .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy biến thể sản phẩm: " + itemDTO.getProductVariantId()));

                // Kiểm tra tồn kho
                if (variant.getQuantityInStock() < itemDTO.getQuantity()) {
                    throw new IllegalArgumentException("Sản phẩm " + variant.getProduct().getName() + " không đủ tồn kho");
                }

                // trừ tồn kho
                variant.setQuantityInStock(variant.getQuantityInStock() - itemDTO.getQuantity());
                productVariantRepository.save(variant);

                // tạo orderItem
                OrderItem orderItem = OrderItem.builder()
                        .order(savedOrder)
                        .variant(variant)
                        .quantity(itemDTO.getQuantity())
                        .price(itemDTO.getPrice())
                        .priceAtPurchase(itemDTO.getPrice())
                        .build();
                orderItemRepository.save(orderItem);
            }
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
            // Tạo payment cho cả COD và VNPAY với status pending
            Payment payment = Payment.builder()
                    .order(savedOrder)
                    .paymentType(paymentDTO.getPaymentType())
                    .amount(paymentDTO.getAmount())
                    .paymentStatus("pending") // Luôn là pending khi tạo đơn hàng
                    .paymentDate(null)
                    .transactionId(null)
                    .paymentDetails(paymentDTO.getPaymentDetails())
                    .build();
            paymentRepository.save(payment);
        }
        // Tạo bản ghi trạng thái đầu tiên
        OrderStatus initialStatus = OrderStatus.builder()
                .order(savedOrder)
                .statusName("pending_payment")
                .previousStatus(null)
                .updatedBy("system")
                .note("Đơn hàng được tạo")
                .isAutomatic(true)
                .createdAt(LocalDateTime.now())
                .build();
        orderStatusRepository.save(initialStatus);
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
        // Cập nhật trạng thái đơn hàng
        order.setStatus(newStatus);
        order.setUpdatedAt(LocalDateTime.now());
        orderRepository.save(order);
        // Nếu chuyển sang delivered và là COD thì cập nhật payment sang completed
        if ("delivered".equals(newStatus)) {
            java.util.List<Payment> payments = paymentRepository.findByOrder_OrderId(orderId);
            if (payments != null && !payments.isEmpty()) {
                Payment payment = payments.get(0);
                if (payment.getPaymentType() == Payment.PaymentType.COD && "pending".equalsIgnoreCase(payment.getPaymentStatus())) {
                    payment.setPaymentStatus("completed");
                    payment.setPaymentDate(java.time.LocalDateTime.now());
                    paymentRepository.save(payment);
                }
            }
        }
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
        
        order.setNote(note);
        order.setUpdatedAt(LocalDateTime.now());
        orderRepository.save(order);
    }

    @Transactional
    public void cancelOrder(Long orderId, String reason) {
        updateOrderStatus(orderId, "cancelled", reason, "admin", false);
    }

    public List<OrderStatus> getOrderStatusHistory(Long orderId) {
        return orderStatusRepository.findByOrderOrderIdOrderByCreatedAtDesc(orderId);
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
        return statusEnum != null && OrderStatusEnum.canBeCancelled(statusEnum);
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
        
        // Shipping address
        if (order.getShippingAddress() != null) {
            dto.setShippingName(order.getShippingAddress().getName());
            dto.setShippingPhone(order.getShippingAddress().getPhone());
            // Tạo địa chỉ đầy đủ từ các thành phần
            String fullAddress = addressService.buildFullAddress(
                order.getShippingAddress().getSpecificAddress(),
                order.getShippingAddress().getProvinceId(),
                order.getShippingAddress().getWardId()
            );
            dto.setShippingAddress(fullAddress);
        }
        
        // Payment info
        if (order.getPayments() != null && !order.getPayments().isEmpty()) {
            var payment = order.getPayments().get(0);
            dto.setPaymentType(payment.getPaymentType().name());
            dto.setPaymentStatus(payment.getPaymentStatus());
            dto.setPaymentAmount(payment.getAmount());
            

        }
        
        // Order items
        if (order.getOrderItems() != null) {
            List<OrderItemDetailDTO> itemDTOs = order.getOrderItems().stream()
                    .map(item -> {
                        OrderItemDetailDTO itemDTO = new OrderItemDetailDTO();
                        itemDTO.setOrderItemId(item.getOrderItemId());
                        itemDTO.setProductVariantId(item.getVariant().getVariantId());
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
                        itemMap.put("price", item.getPrice());
                        itemMap.put("priceAtPurchase", item.getPriceAtPurchase());
                        
                        // Add variant info
                        Map<String, Object> variantMap = new HashMap<>();
                        if (item.getVariant() != null) {
                            variantMap.put("variantId", item.getVariant().getVariantId());
                            variantMap.put("name", item.getVariant().getName());
                            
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
}
