package com.datn.teeshirt.Controller.API;

import com.datn.teeshirt.Controller.ResponseObject;
import com.datn.teeshirt.DTO.CartItemDTO;
import com.datn.teeshirt.DTO.CartItemRequest;
import com.datn.teeshirt.Service.GuestCartService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/guest/cart")
public class GuestCartController {
    
    @Autowired
    private GuestCartService guestCartService;
    
    /**
     * Validate cart items cho guest user
     */
    @PostMapping("/validate")
    public ResponseEntity<ResponseObject> validateGuestCart(@RequestBody List<CartItemRequest> cartItems) {
        try {
            List<CartItemDTO> validatedItems = guestCartService.validateGuestCartItems(cartItems);
            return ResponseEntity.ok(new ResponseObject("ok", "Validate giỏ hàng thành công", validatedItems));
        } catch (Exception e) {
            return ResponseEntity.ok(new ResponseObject("error", "Có lỗi xảy ra: " + e.getMessage(), null));
        }
    }
    
    /**
     * Kiểm tra tồn kho cho một sản phẩm
     */
    @GetMapping("/check-stock")
    public ResponseEntity<ResponseObject> checkStock(@RequestParam Long variantId, @RequestParam Integer quantity) {
        try {
            boolean available = guestCartService.checkStockAvailability(variantId, quantity);
            return ResponseEntity.ok(new ResponseObject("ok", "Kiểm tra tồn kho thành công", available));
        } catch (Exception e) {
            return ResponseEntity.ok(new ResponseObject("error", "Có lỗi xảy ra: " + e.getMessage(), null));
        }
    }
    
    /**
     * Tạo CartItemDTO cho guest user
     */
    @PostMapping("/create-item")
    public ResponseEntity<ResponseObject> createCartItem(@RequestBody CartItemRequest request) {
        try {
            CartItemDTO cartItem = guestCartService.createCartItemDTO(request);
            return ResponseEntity.ok(new ResponseObject("ok", "Tạo cart item thành công", cartItem));
        } catch (Exception e) {
            return ResponseEntity.ok(new ResponseObject("error", "Có lỗi xảy ra: " + e.getMessage(), null));
        }
    }
} 