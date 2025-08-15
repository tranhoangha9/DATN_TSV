package com.datn.teeshirt.Service;

import com.datn.teeshirt.DTO.OrderCreateRequestDTO;
import com.datn.teeshirt.DTO.OrderItemDTO;
import com.datn.teeshirt.DTO.ShippingAddressDTO;
import com.datn.teeshirt.Entity.*;
import com.datn.teeshirt.Repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Service
public class GuestOrderService {
    
    @Autowired
    private OrderRepository orderRepository;
    
    @Autowired
    private OrderItemRepository orderItemRepository;
    
    @Autowired
    private OrderStatusRepository orderStatusRepository;
    
    @Autowired
    private ShippingAddressRepository shippingAddressRepository;
    
    @Autowired
    private PaymentRepository paymentRepository;
    
    @Autowired
    private ProductVariantRepository productVariantRepository;
    
    @Autowired
    private GuestCartService guestCartService;
    
    /**
     * Tạo đơn hàng cho khách hàng chưa đăng nhập
     */
    @Transactional
    public Order createGuestOrder(OrderCreateRequestDTO orderDTO) {
        
        if (orderDTO.getItems() == null || orderDTO.getItems().isEmpty()) {
            throw new IllegalArgumentException("Đơn hàng phải có ít nhất một sản phẩm");
        }
        if (orderDTO.getShippingAddress() == null) {
            throw new IllegalArgumentException("Thông tin địa chỉ giao hàng không được để trống");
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
        
        
        Order order = Order.builder()
                .customer(null) 
                .totalAmount(finalAmount.add(orderDTO.getDiscountAmount() != null ? orderDTO.getDiscountAmount() : BigDecimal.ZERO))
                .shippingFee(orderDTO.getShippingFee() != null ? orderDTO.getShippingFee() : BigDecimal.ZERO)
                .discountAmount(orderDTO.getDiscountAmount() != null ? orderDTO.getDiscountAmount() : BigDecimal.ZERO)
                .finalAmount(finalAmount)
                .orderType(orderDTO.getOrderType())
                .status("pending")
                .note(orderDTO.getNote())
                .createdAt(LocalDateTime.now())
                .updatedAt(LocalDateTime.now())
                .build();
        
        Order savedOrder = orderRepository.save(order);
        
        
        ShippingAddressDTO addressDTO = orderDTO.getShippingAddress();
        ShippingAddress shippingAddress = ShippingAddress.builder()
                .order(savedOrder)
                .name(addressDTO.getName())
                .phone(addressDTO.getPhone())
                .provinceId(addressDTO.getProvinceId())
                .wardId(addressDTO.getWardId())
                .specificAddress(addressDTO.getSpecificAddress())
                .build();
        shippingAddressRepository.save(shippingAddress);
        
        
        List<OrderItem> orderItems = new ArrayList<>();
        for (OrderItemDTO itemDTO : orderDTO.getItems()) {
            ProductVariant variant = productVariantRepository.findById(itemDTO.getProductVariantId())
                    .orElseThrow(() -> new RuntimeException("Không tìm thấy sản phẩm"));
            
            OrderItem orderItem = OrderItem.builder()
                    .order(savedOrder)
                    .variant(variant)
                    .quantity(itemDTO.getQuantity())
                    .price(itemDTO.getPrice())
                    .build();
            orderItems.add(orderItem);
        }
        orderItemRepository.saveAll(orderItems);
        
        
        Payment payment = Payment.builder()
                .order(savedOrder)
                .paymentType(orderDTO.getPayment().getPaymentType())
                .amount(savedOrder.getFinalAmount())
                .paymentStatus("pending")
                .build();
        paymentRepository.save(payment);
        
        
        OrderStatus initialStatus = OrderStatus.builder()
                .order(savedOrder)
                .statusName("pending")
                .note("Đơn hàng được tạo bởi khách hàng chưa đăng nhập")
                .build();
        orderStatusRepository.save(initialStatus);
        
        return savedOrder;
    }
    
    /**
     * Tính toán final amount
     */
    private BigDecimal calculateFinalAmount(BigDecimal totalAmount, BigDecimal shippingFee, BigDecimal discountAmount) {
        return totalAmount.add(shippingFee).subtract(discountAmount != null ? discountAmount : BigDecimal.ZERO);
    }
    
    /**
     * Validate guest cart items trước khi tạo đơn hàng
     */
    public boolean validateGuestOrderItems(List<OrderItemDTO> items) {
        for (OrderItemDTO item : items) {
            if (!guestCartService.checkStockAvailability(item.getProductVariantId(), item.getQuantity())) {
                return false;
            }
        }
        return true;
    }
} 