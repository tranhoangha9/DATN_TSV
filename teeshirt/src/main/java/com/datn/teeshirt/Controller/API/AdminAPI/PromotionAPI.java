package com.datn.teeshirt.Controller.API.AdminAPI;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import org.springframework.data.domain.Page;
import com.datn.teeshirt.DTO.PromotionDTO;
import com.datn.teeshirt.DTO.CouponDTO;

import com.datn.teeshirt.Service.CouponService;
import com.datn.teeshirt.Service.PromotionService;
import com.datn.teeshirt.Service.CategoryService;
import com.datn.teeshirt.Service.ProductService;
import com.datn.teeshirt.DTO.CategoryDTO;
import com.datn.teeshirt.DTO.ProductDTO;
import com.datn.teeshirt.DTO.ProductVariantDTO;
import com.datn.teeshirt.Utils.SecurityUtils;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
public class PromotionAPI {
    @Autowired
    PromotionService promotionService;

    @Autowired
    CouponService couponService;
    
    @Autowired
    CategoryService categoryService;
    
    @Autowired
    ProductService productService;

    
    @GetMapping("/promotion")
    public Page<PromotionDTO> getAllPromotions(@RequestParam(defaultValue = "0") int page,
                                               @RequestParam(defaultValue = "10") int size,
                                               @RequestParam(name="keyword", required = false) String keyword) {
        // Chỉ admin mới có thể truy cập API này
        if (!SecurityUtils.isAdmin()) {
            return Page.empty();
        }
        return promotionService.getAll(page, size, keyword);
    }
    
    @GetMapping("/promotions")
    public Page<PromotionDTO> getAllPromotionsForAdmin(@RequestParam(defaultValue = "0") int page,
                                                       @RequestParam(defaultValue = "10") int size,
                                                       @RequestParam(name="keyword", required = false) String keyword) {
        // Chỉ admin mới có thể truy cập API này
        if (!SecurityUtils.isAdmin()) {
            return Page.empty();
        }
        return promotionService.getAll(page, size, keyword);
    }

    @GetMapping("/promotion/{id}")
    public PromotionDTO getPromotionById(@PathVariable Long id) {
        // Chỉ admin mới có thể truy cập API này
        if (!SecurityUtils.isAdmin()) {
            return null;
        }
        return promotionService.getById(id);
    }

    @PostMapping("/promotion")
    public Object createPromotion(@RequestBody PromotionDTO promotionDTO) {
        // Chỉ admin mới có thể truy cập API này
        if (!SecurityUtils.isAdmin()) {
            return null;
        }
        return promotionService.create(promotionDTO);
    }

    @PutMapping("/promotion/{id}")
    public Object updatePromotion(@PathVariable Long id, @RequestBody PromotionDTO dto) {
        return promotionService.update(id, dto);
    }
    
    @DeleteMapping("/promotion/{id}")
    public Object deletePromotion(@PathVariable Long id) {
        try {
            promotionService.delete(id);
            return Map.of("status", "success", "message", "Đã xóa chương trình giảm giá thành công");
        } catch (Exception e) {
            return Map.of("status", "error", "message", e.getMessage());
        }
    }

    
    @GetMapping("/coupon")
    public Page<CouponDTO> getAllCoupons(@RequestParam(defaultValue = "0") int page,
                                         @RequestParam(defaultValue = "10") int size,
                                         @RequestParam(name="keyword", required = false) String keyword) {
        return couponService.getAll(page, size, keyword);
    }

    @PostMapping("/coupon")
    public CouponDTO createCoupon(@RequestBody CouponDTO dto) {
        return couponService.create(dto);
    }

    @PutMapping("/coupon/{id}")
    public CouponDTO updateCoupon(@PathVariable Long id, @RequestBody CouponDTO dto) {
        return couponService.update(id, dto);
    }

    @DeleteMapping("/coupon/{id}")
    public void deleteCoupon(@PathVariable Long id) {
        couponService.delete(id);
    }

    
    @GetMapping("/promotions/stats")
    public java.util.List<PromotionDTO> getAllPromotionsForStats() {
        
        return promotionService.getAll(0, Integer.MAX_VALUE, null).getContent();
    }
    @GetMapping("/promotions/coupons")
    public java.util.List<CouponDTO> getAllCouponsForStats() {
        
        return couponService.getAll(0, Integer.MAX_VALUE, null).getContent();
    }
    
    /**
     * Lấy danh sách tất cả categories để chọn trong promotion
     */
    @GetMapping("/category")
    public List<CategoryDTO> getAllCategories() {
        return categoryService.getAllCategories();
    }
    
    /**
     * Lấy danh sách tất cả products để chọn trong promotion
     */
    @GetMapping("/product")
    public List<ProductDTO> getAllProducts() {
        return productService.findAll2();
    }
    
    /**
     * Lấy danh sách tất cả product variants để chọn trong promotion
     */
    @GetMapping("/product-variant")
    public List<ProductVariantDTO> getAllProductVariants() {
        // Lấy tất cả products và extract variants
        List<ProductDTO> products = productService.findAll2();
        return products.stream()
            .flatMap(product -> product.getVariants().stream())
            .collect(java.util.stream.Collectors.toList());
    }
}
