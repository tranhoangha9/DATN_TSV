package com.datn.teeshirt.Controller.API;

import com.datn.teeshirt.Entity.Coupon;
import com.datn.teeshirt.Repository.CouponRepository;
import com.datn.teeshirt.Repository.OrderRepository;
import com.datn.teeshirt.Controller.ResponseObject;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class CouponController {
    @Autowired
    private CouponRepository couponRepository;
    @Autowired
    private OrderRepository orderRepository;

    
    @GetMapping("/coupons/validate")
    public ResponseEntity<?> validateCoupon(@RequestParam String code, @RequestParam(required = false) Double total, @RequestParam(required = false) Long userId) {
        Coupon coupon = couponRepository.findByCode(code).orElse(null);
        java.time.LocalDateTime now = java.time.LocalDateTime.now();
        if (coupon == null || !Boolean.TRUE.equals(coupon.getIsActive())) {
            return ResponseEntity.ok(java.util.Map.of("valid", false, "message", "Mã giảm giá không hợp lệ!"));
        }
        
        if (now.isBefore(coupon.getStartDate()) || now.isAfter(coupon.getEndDate())) {
            return ResponseEntity.ok(java.util.Map.of("valid", false, "message", "Phiếu giảm giá đã hết hạn hoặc chưa đến thời gian sử dụng!"));
        }
        
        
        if (coupon.getMaxUsage() != null && coupon.getUsageCount() != null && coupon.getUsageCount() >= coupon.getMaxUsage()) {
            return ResponseEntity.ok(java.util.Map.of("valid", false, "message", "Phiếu giảm giá đã hết lượt sử dụng!"));
        }
        double orderTotal = total != null ? total : 0;
        
        if (coupon.getMinOrderValue() != null && orderTotal < coupon.getMinOrderValue().doubleValue()) {
            return ResponseEntity.ok(java.util.Map.of("valid", false, "message", "Đơn hàng chưa đủ giá trị tối thiểu!"));
        }
        String type = coupon.getType() != null ? coupon.getType() : "fixed";
        double discount = 0;
        if ("percentage".equalsIgnoreCase(type)) {
            
            double percent = coupon.getDiscountValue().doubleValue();
            if (percent > 99) percent = 99;
            discount = orderTotal * (percent / 100.0);
        } else {
            discount = coupon.getDiscountValue().doubleValue();
            
            if (discount > orderTotal) {
                return ResponseEntity.ok(java.util.Map.of("valid", false, "message", "Mã giảm giá không hợp lệ với giá trị đơn hàng hiện tại!"));
            }
        }
        
        if (discount > orderTotal) discount = orderTotal;
        
        if (discount > orderTotal * 0.99) discount = Math.floor(orderTotal * 0.99);
        if (orderTotal - discount < 0) {
            return ResponseEntity.ok(java.util.Map.of("valid", false, "message", "Giá trị đơn hàng sau giảm không hợp lệ!"));
        }
        
        if (userId != null) {
            
            long usedCount = orderRepository.countByCustomerCustomerIdAndCouponCouponId(userId, coupon.getCouponId());
            if (usedCount > 0) {
                return ResponseEntity.ok(java.util.Map.of("valid", false, "message", "Bạn đã sử dụng mã giảm giá này rồi!"));
            }
        }
        return ResponseEntity.ok(java.util.Map.of(
            "valid", true,
            "couponId", coupon.getCouponId(),
            "discountAmount", discount,
            "type", type,
            "message", "Áp dụng thành công: Giảm " + ("percentage".equalsIgnoreCase(type) ? (coupon.getDiscountValue().doubleValue() + "%") : (discount + "đ"))
        ));
    }

    // API endpoint để deactivate coupon (chỉ dành cho admin)
    @PutMapping("/admin/coupon/{couponId}/deactivate")
    public ResponseEntity<ResponseObject> deactivateCoupon(@PathVariable Long couponId) {
        try {
            Coupon coupon = couponRepository.findById(couponId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy phiếu giảm giá"));
            
            // Tắt hoạt động coupon
            coupon.setIsActive(false);
            couponRepository.save(coupon);
            
            return ResponseEntity.ok(new ResponseObject("ok", "Đã ngừng hoạt động phiếu giảm giá thành công", null));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new ResponseObject("error", "Lỗi khi ngừng hoạt động: " + e.getMessage(), null));
        }
    }
} 