package com.datn.teeshirt.Controller.API;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.datn.teeshirt.Controller.ResponseObject;
import com.datn.teeshirt.DTO.CartItemDTO;
import com.datn.teeshirt.DTO.CartItemRequest;
import com.datn.teeshirt.DTO.CouponDTO;
import com.datn.teeshirt.Service.CartService;
import com.datn.teeshirt.Service.CouponService;

@RestController
@RequestMapping("/api/cart")
public class CartController {
    @Autowired
    private CartService cartService;
    @Autowired
    private CouponService couponService;

    
    @GetMapping("")
    public ResponseEntity<ResponseObject> getCart(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()
                || authentication.getPrincipal().equals("anonymousUser")) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(new ResponseObject("error", "Bạn chưa đăng nhập", null));
        }
        List<CartItemDTO> cartItems = cartService.getCartItems(authentication);

        return ResponseEntity.ok(new ResponseObject("ok", "Lấy giỏ hàng thành công", cartItems));
    }

    
    @PostMapping("/add")
    public ResponseEntity<ResponseObject> addToCart(@RequestBody CartItemRequest request,
            Authentication authentication) {
        cartService.addToCart(request, authentication);
        return ResponseEntity.ok(new ResponseObject("ok", "Thêm sản phẩm vào giỏ thành công", request));
    }

    
    @PutMapping("/update")
    public ResponseEntity<ResponseObject> updateCartItem(@RequestBody CartItemRequest request,
            Authentication authentication) {
        cartService.updateCartItem(request, authentication);
        return ResponseEntity.ok(new ResponseObject("ok", "Cập nhật số lượng thành công", null));
    }

    
    @DeleteMapping("/remove/{variantId}")
    public ResponseEntity<ResponseObject> removeCartItem(@PathVariable Long variantId, Authentication authentication) {
        try {
            cartService.removeCartItem(variantId, authentication);
            return ResponseEntity.ok(new ResponseObject("ok", "Xóa sản phẩm khỏi giỏ thành công", null));
        } catch (RuntimeException e) {
            return ResponseEntity
                    .status(HttpStatus.BAD_REQUEST)
                    .body(new ResponseObject("error", e.getMessage(), null));
        } catch (Exception e) {
            return ResponseEntity
                    .status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new ResponseObject("error", "Có lỗi xảy ra khi xóa sản phẩm khỏi giỏ hàng", e.getMessage()));
        }
    }

    
    @DeleteMapping("/remove-multiple")
    public ResponseEntity<ResponseObject> removeMultipleCartItems(@RequestBody List<Long> variantIds,
            Authentication authentication) {
        try {
            if (authentication == null || !authentication.isAuthenticated()
                    || authentication.getPrincipal().equals("anonymousUser")) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                        .body(new ResponseObject("error", "Bạn chưa đăng nhập", null));
            }

            cartService.removeMultipleCartItems(variantIds, authentication);
            return ResponseEntity.ok(new ResponseObject("ok", "Xóa sản phẩm khỏi giỏ thành công", null));
        } catch (RuntimeException e) {
            return ResponseEntity
                    .status(HttpStatus.BAD_REQUEST)
                    .body(new ResponseObject("error", e.getMessage(), null));
        } catch (Exception e) {
            return ResponseEntity
                    .status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new ResponseObject("error", "Có lỗi xảy ra khi xóa sản phẩm khỏi giỏ hàng", e.getMessage()));
        }
    }

    
    @GetMapping("/coupons/available")
    public ResponseEntity<ResponseObject> getAvailableCoupons() {
        try {
            
            List<CouponDTO> availableCoupons = couponService.getAvailableCouponsForCustomer();
            return ResponseEntity.ok(new ResponseObject("ok", "Lấy mã giảm giá thành công", availableCoupons));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new ResponseObject("error", "Có lỗi khi lấy mã giảm giá", null));
        }
    }

    
    @GetMapping("/coupons/validate")
    public ResponseEntity<ResponseObject> validateCoupon(@RequestParam String code,
            @RequestParam java.math.BigDecimal totalAmount) {
        try {
            var result = couponService.validateAndCalculateDiscount(code, totalAmount);
            boolean success = Boolean.TRUE.equals(result.get("success"));
            String message = (String) result.get("message");
            Object data = result.get("data");
            if (success) {
                return ResponseEntity.ok(new ResponseObject("ok", message, data));
            } else {
                return ResponseEntity.ok(new ResponseObject("error", message, null));
            }
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(new ResponseObject("error", "Có lỗi xảy ra khi kiểm tra mã giảm giá", null));
        }
    }
    @GetMapping("/coupons/list")
    public ResponseEntity<ResponseObject> getCouponList() {
        List<CouponDTO> coupons = couponService.getAvailableCouponsForCustomer();
        return ResponseEntity.ok(new ResponseObject("ok", "Lấy danh sách mã giảm giá thành công", coupons));
    }
    
    
    @PostMapping("/coupons/use/{couponId}")
    public ResponseEntity<ResponseObject> useCoupon(@PathVariable Long couponId) {
        try {
            couponService.incrementUsageCount(couponId);
            return ResponseEntity.ok(new ResponseObject("ok", "Đã cập nhật số lần sử dụng coupon", null));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(new ResponseObject("error", "Có lỗi xảy ra khi cập nhật coupon", e.getMessage()));
        }
    }
}