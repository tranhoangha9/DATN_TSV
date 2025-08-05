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

@Service
public class OrderService {
    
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
        
        // Nếu chuyển sang cancelled hoặc returned, trả lại số lượng hàng
        if ("cancelled".equals(newStatus) || "returned".equals(newStatus)) {
            returnInventoryToStock(order, "Chuyển sang trạng thái: " + newStatus);
        }
        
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
        
        // Thêm "(admin)" vào ghi chú nếu chưa có
        String finalNote = note;
        if (note != null && !note.trim().isEmpty() && !note.contains("(admin)")) {
            finalNote = "(admin) " + note;
        }
        
        order.setNote(finalNote);
        order.setUpdatedAt(LocalDateTime.now());
        orderRepository.save(order);
    }

    @Transactional
    public void cancelOrder(Long orderId, String reason) {
        // Kiểm tra xem đơn hàng có thể hủy không
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy đơn hàng"));
        
        OrderStatusEnum currentStatus = getOrderStatusEnum(order.getStatus());
        if (currentStatus == null || !OrderStatusEnum.canBeCancelled(currentStatus)) {
            throw new IllegalArgumentException("Không thể hủy đơn hàng ở trạng thái '" + 
                (currentStatus != null ? currentStatus.getDisplayName() : order.getStatus()) + "'");
        }
        
        // Trả lại số lượng hàng
        returnInventoryToStock(order, "Hủy đơn hàng");
        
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

    /**
     * Trả lại số lượng hàng cho đơn hàng
     */
    private void returnInventoryToStock(Order order, String reason) {
        if (order.getOrderItems() != null && !order.getOrderItems().isEmpty()) {
            for (OrderItem orderItem : order.getOrderItems()) {
                ProductVariant variant = orderItem.getVariant();
                if (variant != null) {
                    // Cộng lại số lượng đã trừ khi tạo đơn hàng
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
        
        // Shipping address
        if (order.getShippingAddress() != null) {
            dto.setShippingName(order.getShippingAddress().getName());
            dto.setShippingPhone(order.getShippingAddress().getPhone());
            
            // Tạo địa chỉ đầy đủ từ các thành phần
            StringBuilder fullAddress = new StringBuilder();
            fullAddress.append(order.getShippingAddress().getSpecificAddress());
            
            // Thêm thông tin tỉnh/thành phố, quận/huyện, phường/xã
            try {
                // Lấy tên phường/xã
                String wardName = getWardNameById(order.getShippingAddress().getWardId());
                if (wardName != null && !wardName.equals("Không xác định")) {
                    fullAddress.append(", ").append(wardName);
                }             
                // Lấy tên tỉnh/thành phố
                String provinceName = getProvinceNameById(order.getShippingAddress().getProvinceId());
                if (provinceName != null && !provinceName.equals("Không xác định")) {
                    fullAddress.append(", ").append(provinceName);
                }
            } catch (Exception e) {
                // Nếu có lỗi khi lấy tên địa chỉ, chỉ hiển thị địa chỉ cụ thể
                System.err.println("Lỗi khi lấy tên địa chỉ: " + e.getMessage());
            }
            
            dto.setShippingAddress(fullAddress.toString());
        }
        
        // Payment info
        if (order.getPayments() != null && !order.getPayments().isEmpty()) {
            var payment = order.getPayments().get(0);
            dto.setPaymentType(payment.getPaymentType().name());
            dto.setPaymentStatus(payment.getPaymentStatus());
            dto.setPaymentAmount(payment.getAmount());
        } else {
            // Nếu không có payment record, set null để frontend xử lý
            dto.setPaymentType(null);
            dto.setPaymentStatus(null);
            dto.setPaymentAmount(null);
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
}
