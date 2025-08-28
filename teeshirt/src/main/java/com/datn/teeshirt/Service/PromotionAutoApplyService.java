package com.datn.teeshirt.Service;

import com.datn.teeshirt.Entity.*;
import com.datn.teeshirt.Repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.beans.factory.annotation.Autowired;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;
import java.math.BigDecimal;

@Service
public class PromotionAutoApplyService {
    
    @Autowired
    private PromotionRepository promotionRepository;
    
    @Autowired
    private PromotionProductRepository promotionProductRepository;
    
    @Autowired
    private PromotionCategoryRepository promotionCategoryRepository;
    
    @Autowired
    private ProductVariantRepository productVariantRepository;
    
    @Autowired
    private ProductRepository productRepository;
    
    @Autowired
    private CategoryRepository categoryRepository;
    
    /**
     * Tự động áp dụng promotion cho biến thể mới khi tạo
     */
    @Transactional
    public void autoApplyPromotionForNewVariant(ProductVariant variant) {
        // Lấy tất cả promotion đang hoạt động
        List<Promotion> allPromotions = promotionRepository.findAll();
        List<Promotion> activePromotions = allPromotions.stream()
            .filter(p -> Boolean.TRUE.equals(p.getIsActive()))
            .filter(p -> LocalDateTime.now().isAfter(p.getStartDate()) && LocalDateTime.now().isBefore(p.getEndDate()))
            .collect(Collectors.toList());
        
        if (activePromotions.isEmpty()) {
            return;
        }
        
        // Sắp xếp promotion theo thứ tự ưu tiên (ngày tạo sớm nhất trước)
        activePromotions.sort((p1, p2) -> p1.getCreatedAt().compareTo(p2.getCreatedAt()));
        
        // Kiểm tra promotion áp dụng cho sản phẩm cụ thể
        for (Promotion promotion : activePromotions) {
            if (shouldApplyPromotionToVariant(promotion, variant)) {
                applyPromotionToVariant(promotion, variant);
                break; // Chỉ áp dụng promotion đầu tiên phù hợp
            }
        }
    }
    
        /**
     * Tự động áp dụng promotion cho sản phẩm mới khi tạo
     */
    @Transactional
    public void autoApplyPromotionForNewProduct(Product product) {
        // Lấy tất cả promotion đang hoạt động
        List<Promotion> allPromotions = promotionRepository.findAll();
        List<Promotion> activePromotions = allPromotions.stream()
            .filter(p -> Boolean.TRUE.equals(p.getIsActive()))
            .filter(p -> LocalDateTime.now().isAfter(p.getStartDate()) && LocalDateTime.now().isBefore(p.getEndDate()))
            .collect(Collectors.toList());
        
        if (activePromotions.isEmpty()) {
            return;
        }
        
        // Sắp xếp promotion theo thứ tự ưu tiên (ngày tạo sớm nhất trước)
        activePromotions.sort((p1, p2) -> p1.getCreatedAt().compareTo(p2.getCreatedAt()));
        
        // Kiểm tra promotion áp dụng cho danh mục
        for (Promotion promotion : activePromotions) {
            if (shouldApplyPromotionToProduct(promotion, product)) {
                applyPromotionToProduct(promotion, product);
                break; // Chỉ áp dụng promotion đầu tiên phù hợp
            }
        }
    }

    /**
     * Tự động áp dụng promotion khi cập nhật danh mục sản phẩm
     */
    @Transactional
    public void autoApplyPromotionForUpdatedProductCategories(Product product, List<Long> newCategoryIds) {
        // Xóa tất cả promotion cũ của sản phẩm này
        List<ProductVariant> variants = productVariantRepository.findByProduct_ProductIdAndDeletedAtIsNull(product.getProductId());
        for (ProductVariant variant : variants) {
            promotionProductRepository.deleteByVariantId(variant.getVariantId());
        }
        
        // Lấy tất cả promotion đang hoạt động
        List<Promotion> allPromotions = promotionRepository.findAll();
        List<Promotion> activePromotions = allPromotions.stream()
            .filter(p -> Boolean.TRUE.equals(p.getIsActive()))
            .filter(p -> LocalDateTime.now().isAfter(p.getStartDate()) && LocalDateTime.now().isBefore(p.getEndDate()))
            .collect(Collectors.toList());
        
        if (activePromotions.isEmpty()) {
            return;
        }
        
        // Sắp xếp promotion theo thứ tự ưu tiên (ngày tạo sớm nhất trước)
        activePromotions.sort((p1, p2) -> p1.getCreatedAt().compareTo(p2.getCreatedAt()));
        
        // Kiểm tra promotion áp dụng cho danh mục mới
        for (Promotion promotion : activePromotions) {
            if (shouldApplyPromotionToProductByCategories(promotion, newCategoryIds)) {
                applyPromotionToProduct(promotion, product);
                break; // Chỉ áp dụng promotion đầu tiên phù hợp
            }
        }
    }
    
    /**
     * Kiểm tra xem có nên áp dụng promotion cho biến thể không
     */
    private boolean shouldApplyPromotionToVariant(Promotion promotion, ProductVariant variant) {
        // Kiểm tra xem biến thể đã có promotion nào chưa
        List<PromotionProduct> existingPromotions = promotionProductRepository.findByVariant_VariantId(variant.getVariantId());
        if (!existingPromotions.isEmpty()) {
            return false; // Đã có promotion, không áp dụng thêm
        }
        
        // Kiểm tra xem promotion có áp dụng cho sản phẩm cụ thể không
        // Sử dụng promotionProducts để kiểm tra
        if (promotion.getPromotionProducts() != null && !promotion.getPromotionProducts().isEmpty()) {
            return promotion.getPromotionProducts().stream()
                .anyMatch(pp -> pp.getVariant() != null && pp.getVariant().getVariantId() != null && 
                               pp.getVariant().getVariantId().equals(variant.getVariantId()));
        }
        
        return false;
    }
    
    /**
     * Kiểm tra xem có nên áp dụng promotion cho sản phẩm không
     */
    private boolean shouldApplyPromotionToProduct(Promotion promotion, Product product) {
        // Kiểm tra xem promotion có áp dụng cho danh mục không
        if (promotion.getPromotionCategories() != null && !promotion.getPromotionCategories().isEmpty()) {
            // Kiểm tra product.getProductCategories() có null không
            if (product.getProductCategories() == null || product.getProductCategories().isEmpty()) {
                return false; // Sản phẩm chưa có danh mục
            }
            
            List<Long> productCategoryIds = product.getProductCategories().stream()
                .map(pc -> pc.getCategory().getCategoryId())
                .collect(Collectors.toList());
            
            return promotion.getPromotionCategories().stream()
                .anyMatch(pc -> productCategoryIds.contains(pc.getCategory().getCategoryId()));
        }
        
        return false;
    }
    
    /**
     * Kiểm tra xem có nên áp dụng promotion cho sản phẩm dựa trên danh mục mới không
     */
    private boolean shouldApplyPromotionToProductByCategories(Promotion promotion, List<Long> categoryIds) {
        if (promotion.getPromotionCategories() != null && !promotion.getPromotionCategories().isEmpty() && 
            categoryIds != null && !categoryIds.isEmpty()) {
            return promotion.getPromotionCategories().stream()
                .anyMatch(pc -> pc.getCategory() != null && pc.getCategory().getCategoryId() != null && 
                               categoryIds.contains(pc.getCategory().getCategoryId()));
        }
        return false;
    }
    
    /**
     * Áp dụng promotion cho biến thể
     */
    private void applyPromotionToVariant(Promotion promotion, ProductVariant variant) {
        // Tạo PromotionProduct - chỉ liên kết, không cập nhật discountPrice
        PromotionProduct promotionProduct = new PromotionProduct();
        promotionProduct.setPromotion(promotion);
        promotionProduct.setVariant(variant);
        promotionProductRepository.save(promotionProduct);
        
        // Không cập nhật discountPrice của variant nữa
        // Giá khuyến mãi sẽ được tính toán động khi hiển thị
    }
    
    /**
     * Áp dụng promotion cho sản phẩm (tất cả biến thể)
     */
    private void applyPromotionToProduct(Promotion promotion, Product product) {
        List<ProductVariant> variants = productVariantRepository.findByProduct_ProductIdAndDeletedAtIsNull(product.getProductId());
        
        if (variants == null || variants.isEmpty()) {
            return; // Sản phẩm chưa có biến thể
        }
        
        for (ProductVariant variant : variants) {
            if (variant == null) continue; // Bỏ qua variant null
            
            // Kiểm tra xem variant đã có promotion nào chưa
            List<PromotionProduct> existingPromotions = promotionProductRepository.findByVariant_VariantId(variant.getVariantId());
            if (existingPromotions.isEmpty()) {
                // Tạo PromotionProduct - chỉ liên kết, không cập nhật discountPrice
                PromotionProduct promotionProduct = new PromotionProduct();
                promotionProduct.setPromotion(promotion);
                promotionProduct.setVariant(variant);
                promotionProductRepository.save(promotionProduct);
                
                // Không cập nhật discountPrice của variant nữa
                // Giá khuyến mãi sẽ được tính toán động khi hiển thị
            }
        }
    }
    
    /**
     * Cập nhật giá khuyến mãi cho variant
     * LƯU Ý: Không cập nhật discountPrice, discountPriceStartAt, discountPriceEndAt của variant
     * Chỉ tạo liên kết PromotionProduct để áp dụng promotion
     */
    private void updateVariantDiscountPrice(ProductVariant variant, Promotion promotion) {
        // Không cập nhật discountPrice của variant nữa
        // Chỉ tạo liên kết PromotionProduct
        // Giá khuyến mãi sẽ được tính toán động khi hiển thị
        return;
    }
}
