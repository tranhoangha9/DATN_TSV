package com.datn.teeshirt.Service;

import com.datn.teeshirt.DTO.CartItemDTO;
import com.datn.teeshirt.DTO.CartItemRequest;
import com.datn.teeshirt.Entity.ProductVariant;
import com.datn.teeshirt.Repository.ProductVariantRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@Service
public class GuestCartService {
    
    @Autowired
    private ProductVariantRepository productVariantRepository;
    
    /**
     * Tạo CartItemDTO từ CartItemRequest cho guest user
     */
    public CartItemDTO createCartItemDTO(CartItemRequest request) {
        ProductVariant variant = productVariantRepository.findById(request.getVariantId())
                .orElseThrow(() -> new RuntimeException("Không tìm thấy sản phẩm"));
        
        String productName = variant.getProduct().getName();
        String color = variant.getColor().getName();
        String size = variant.getSize().getName();
        Double price = variant.getDiscountPrice() != null ? 
                variant.getDiscountPrice().doubleValue() : 
                variant.getPrice().doubleValue();
        
        String imageUrl = null;
        String productImageUrl = null;
        
        // Lấy hình ảnh variant nếu có
        if (variant.getImages() != null && !variant.getImages().isEmpty()) {
            imageUrl = variant.getImages().get(0).getImageUrl();
        }
        
        // Lấy hình ảnh product nếu variant không có ảnh
        if (variant.getProduct() != null && variant.getProduct().getImages() != null && !variant.getProduct().getImages().isEmpty()) {
            productImageUrl = variant.getProduct().getImages().get(0).getImageUrl();
        }
        
        return CartItemDTO.builder()
                .variantId(variant.getVariantId())
                .productName(productName)
                .color(color)
                .size(size)
                .quantity(request.getQuantity())
                .price(price)
                .imageUrl(imageUrl)
                .productImageUrl(productImageUrl)
                .sku(variant.getSku())
                .build();
    }
    
    /**
     * Validate cart items cho guest user
     */
    public List<CartItemDTO> validateGuestCartItems(List<CartItemRequest> cartItems) {
        List<CartItemDTO> validatedItems = new ArrayList<>();
        
        for (CartItemRequest request : cartItems) {
            try {
                ProductVariant variant = productVariantRepository.findById(request.getVariantId())
                        .orElse(null);
                
                if (variant != null && variant.getQuantityInStock() >= request.getQuantity()) {
                    validatedItems.add(createCartItemDTO(request));
                }
            } catch (Exception e) {
                
                continue;
            }
        }
        
        return validatedItems;
    }
    
    /**
     * Kiểm tra tồn kho cho guest cart
     */
    public boolean checkStockAvailability(Long variantId, Integer quantity) {
        Optional<ProductVariant> variant = productVariantRepository.findById(variantId);
        return variant.isPresent() && variant.get().getQuantityInStock() >= quantity;
    }
} 