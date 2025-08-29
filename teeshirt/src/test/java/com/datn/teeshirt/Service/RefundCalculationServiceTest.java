package com.datn.teeshirt.Service;

import com.datn.teeshirt.Entity.Order;
import com.datn.teeshirt.Entity.OrderItem;
import com.datn.teeshirt.Entity.ProductVariant;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.DisplayName;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.*;

class RefundCalculationServiceTest {

    private RefundCalculationService refundCalculationService;
    private Order order;
    private OrderItem orderItem;

    @BeforeEach
    void setUp() {
        refundCalculationService = new RefundCalculationService();
        
        // Tạo đơn hàng mẫu: tổng tiền 1,000,000, giảm giá 150,000, tiền thực tế 850,000
        order = Order.builder()
            .orderId(1L)
            .totalAmount(new BigDecimal("1000000"))
            .discountAmount(new BigDecimal("150000"))
            .finalAmount(new BigDecimal("850000"))
            .build();
        
        // Tạo item mẫu: giá 500,000
        ProductVariant variant = ProductVariant.builder()
            .variantId(1L)
            .build();
            
        orderItem = OrderItem.builder()
            .orderItemId(1L)
            .variant(variant)
            .priceAtPurchase(new BigDecimal("500000"))
            .quantity(1)
            .build();
    }

    @Test
    @DisplayName("Tính tiền hoàn trả khi không có giảm giá")
    void testCalculateRefundAmountWithoutDiscount() {
        // Đơn hàng không có giảm giá
        Order orderNoDiscount = Order.builder()
            .orderId(2L)
            .totalAmount(new BigDecimal("1000000"))
            .discountAmount(BigDecimal.ZERO)
            .finalAmount(new BigDecimal("1000000"))
            .build();
        
        BigDecimal refundAmount = refundCalculationService
            .calculateRefundAmountWithDiscount(orderNoDiscount, orderItem, 1);
        
        // Kết quả mong đợi: 500,000 (giá gốc)
        assertEquals(new BigDecimal("500000"), refundAmount);
    }

    @Test
    @DisplayName("Tính tiền hoàn trả khi có giảm giá 15%")
    void testCalculateRefundAmountWithDiscount() {
        BigDecimal refundAmount = refundCalculationService
            .calculateRefundAmountWithDiscount(order, orderItem, 1);
        
        // Kết quả mong đợi: 500,000 × (1 - 0.15) = 425,000
        assertEquals(new BigDecimal("425000"), refundAmount);
    }

    @Test
    @DisplayName("Tính tiền hoàn trả với số lượng > 1")
    void testCalculateRefundAmountWithMultipleQuantity() {
        BigDecimal refundAmount = refundCalculationService
            .calculateRefundAmountWithDiscount(order, orderItem, 2);
        
        // Kết quả mong đợi: 425,000 × 2 = 850,000
        assertEquals(new BigDecimal("850000"), refundAmount);
    }

    @Test
    @DisplayName("Tính tiền hoàn trả với giảm giá 50%")
    void testCalculateRefundAmountWith50PercentDiscount() {
        Order order50PercentDiscount = Order.builder()
            .orderId(3L)
            .totalAmount(new BigDecimal("1000000"))
            .discountAmount(new BigDecimal("500000"))
            .finalAmount(new BigDecimal("500000"))
            .build();
        
        BigDecimal refundAmount = refundCalculationService
            .calculateRefundAmountWithDiscount(order50PercentDiscount, orderItem, 1);
        
        // Kết quả mong đợi: 500,000 × (1 - 0.5) = 250,000
        assertEquals(new BigDecimal("250000"), refundAmount);
    }

    @Test
    @DisplayName("Tính tiền hoàn trả với giảm giá 100%")
    void testCalculateRefundAmountWith100PercentDiscount() {
        Order order100PercentDiscount = Order.builder()
            .orderId(4L)
            .totalAmount(new BigDecimal("1000000"))
            .discountAmount(new BigDecimal("1000000"))
            .finalAmount(BigDecimal.ZERO)
            .build();
        
        BigDecimal refundAmount = refundCalculationService
            .calculateRefundAmountWithDiscount(order100PercentDiscount, orderItem, 1);
        
        // Kết quả mong đợi: 500,000 × (1 - 1) = 0
        assertEquals(BigDecimal.ZERO, refundAmount);
    }

    @Test
    @DisplayName("Tính tiền hoàn trả với dữ liệu null")
    void testCalculateRefundAmountWithNullData() {
        BigDecimal refundAmount = refundCalculationService
            .calculateRefundAmountWithDiscount(null, orderItem, 1);
        
        assertEquals(BigDecimal.ZERO, refundAmount);
        
        refundAmount = refundCalculationService
            .calculateRefundAmountWithDiscount(order, null, 1);
        
        assertEquals(BigDecimal.ZERO, refundAmount);
    }

    @Test
    @DisplayName("Tính tiền hoàn trả với số lượng <= 0")
    void testCalculateRefundAmountWithInvalidQuantity() {
        BigDecimal refundAmount = refundCalculationService
            .calculateRefundAmountWithDiscount(order, orderItem, 0);
        
        assertEquals(BigDecimal.ZERO, refundAmount);
        
        refundAmount = refundCalculationService
            .calculateRefundAmountWithDiscount(order, orderItem, -1);
        
        assertEquals(BigDecimal.ZERO, refundAmount);
    }

    @Test
    @DisplayName("So sánh hai cách tính tiền hoàn trả")
    void testCompareTwoCalculationMethods() {
        BigDecimal method1Result = refundCalculationService
            .calculateRefundAmountWithDiscount(order, orderItem, 1);
        
        BigDecimal method2Result = refundCalculationService
            .calculateRefundAmountWithProportionalDiscount(order, orderItem, 1);
        
        // Hai cách tính phải cho kết quả giống nhau
        assertEquals(method1Result, method2Result);
        
        // Kết quả phải nhỏ hơn giá gốc khi có giảm giá
        assertTrue(method1Result.compareTo(orderItem.getPriceAtPurchase()) < 0);
    }

    @Test
    @DisplayName("Kiểm tra làm tròn số thập phân")
    void testDecimalRounding() {
        // Tạo đơn hàng với giảm giá không chia hết
        Order orderWithDecimalDiscount = Order.builder()
            .orderId(5L)
            .totalAmount(new BigDecimal("1000000"))
            .discountAmount(new BigDecimal("333333"))
            .finalAmount(new BigDecimal("666667"))
            .build();
        
        BigDecimal refundAmount = refundCalculationService
            .calculateRefundAmountWithDiscount(orderWithDecimalDiscount, orderItem, 1);
        
        // Kết quả phải được làm tròn đến 2 chữ số thập phân
        assertEquals(2, refundAmount.scale());
        
        // Kết quả phải hợp lý (nhỏ hơn giá gốc)
        assertTrue(refundAmount.compareTo(orderItem.getPriceAtPurchase()) < 0);
        assertTrue(refundAmount.compareTo(BigDecimal.ZERO) > 0);
    }
}
