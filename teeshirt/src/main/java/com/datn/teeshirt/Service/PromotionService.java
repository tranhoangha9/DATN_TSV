package com.datn.teeshirt.Service;

import com.datn.teeshirt.DTO.PromotionDTO;
import com.datn.teeshirt.Entity.Promotion;
import com.datn.teeshirt.Entity.PromotionProduct;
import com.datn.teeshirt.Entity.ProductVariant;
import com.datn.teeshirt.Entity.Category;
import com.datn.teeshirt.Repository.PromotionRepository;
import com.datn.teeshirt.Repository.PromotionProductRepository;
import com.datn.teeshirt.Repository.ProductRepository;
import com.datn.teeshirt.Repository.ProductVariantRepository;
import com.datn.teeshirt.Repository.CategoryRepository;
import com.datn.teeshirt.Exception.BusinessException;
import com.datn.teeshirt.Exception.ValidationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;

import java.util.List;
import java.util.Map;
import java.util.HashMap;
import java.util.stream.Collectors;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Service
public class PromotionService {
    private final PromotionRepository promotionRepository;
    private final PromotionProductRepository promotionProductRepository;
    private final ProductRepository productRepository;
    private final ProductVariantRepository productVariantRepository;
    private final CategoryRepository categoryRepository;

    public PromotionService(PromotionRepository promotionRepository, 
                           PromotionProductRepository promotionProductRepository, 
                           ProductRepository productRepository, 
                           ProductVariantRepository productVariantRepository,
                           CategoryRepository categoryRepository) {
        this.promotionRepository = promotionRepository;
        this.promotionProductRepository = promotionProductRepository;
        this.productRepository = productRepository;
        this.productVariantRepository = productVariantRepository;
        this.categoryRepository = categoryRepository;
    }

    
    public Page<PromotionDTO> getAll(int page, int size, String name) {
        Pageable pageable = PageRequest.of(page, size);
        if (name != null && !name.trim().isEmpty()) {
            return promotionRepository.findByNameContainingIgnoreCase(name, pageable).map(this::toDTO);
        }
        return promotionRepository.findAll(pageable).map(this::toDTO);
    }

    
    public PromotionDTO getById(Long id) {
        return promotionRepository.findById(id).map(this::toDTO).orElse(null);
    }

    
    @Transactional
    public PromotionDTO create(PromotionDTO dto) {
        
        validatePromotionData(dto);
        
        Promotion promotion = toEntity(dto);
        promotion.setIsActive(dto.getIsActive() != null ? dto.getIsActive() : true);
        
        
        if ((dto.getVariantIds() == null || dto.getVariantIds().isEmpty()) && 
            (dto.getCategoryIds() == null || dto.getCategoryIds().isEmpty())) {
            throw new ValidationException("applyTarget", "Chương trình giảm giá phải được áp dụng cho sản phẩm cụ thể hoặc danh mục sản phẩm!");
        }
        
        
        validateBusinessRules(promotion, dto);
        
        
        if (dto.getVariantIds() != null && !dto.getVariantIds().isEmpty()) {
            checkPromotionConflict(promotion, dto.getVariantIds());
        } else if (dto.getCategoryIds() != null && !dto.getCategoryIds().isEmpty()) {
            java.util.List<Long> catVariantIds = getVariantIdsByCategoryIds(dto.getCategoryIds());
            checkPromotionConflict(promotion, catVariantIds);
        }
        
        Promotion saved = promotionRepository.save(promotion);
        
        
        if (dto.getVariantIds() != null && !dto.getVariantIds().isEmpty()) {
            
            for (Long variantId : dto.getVariantIds()) {
                ProductVariant variant = productVariantRepository.findById(variantId).orElse(null);
                if (variant != null) {
                    PromotionProduct pp = PromotionProduct.builder()
                        .id(new PromotionProduct.PromotionProductId(saved.getPromotionId(), variant.getProduct().getProductId(), variantId))
                        .promotion(saved)
                        .product(variant.getProduct())
                        .variant(variant)
                        .build();
                    promotionProductRepository.save(pp);
                    resetTemporaryPriceForVariant(variant);
                }
            }
        } else if (dto.getCategoryIds() != null && !dto.getCategoryIds().isEmpty()) {
            
            productRepository.findAll().forEach(product -> {
                if (product.getProductCategories() != null && product.getProductCategories().stream().anyMatch(pc -> dto.getCategoryIds().contains(pc.getCategory().getCategoryId()))) {
                    productVariantRepository.findByProduct_ProductId(product.getProductId()).forEach(variant -> {
                        PromotionProduct pp = PromotionProduct.builder()
                            .id(new PromotionProduct.PromotionProductId(saved.getPromotionId(), product.getProductId(), variant.getVariantId()))
                            .promotion(saved)
                            .product(product)
                            .variant(variant)
                            .build();
                        promotionProductRepository.save(pp);
                        resetTemporaryPriceForVariant(variant);
                    });
                }
            });
        }
        return toDTO(promotionRepository.save(saved));
    }

    
    private void validatePromotionData(PromotionDTO dto) {
        Map<String, String> errors = new HashMap<>();
        
        
        if (dto.getName() == null || dto.getName().trim().isEmpty()) {
            errors.put("name", "Tên chương trình không được để trống");
        } else if (dto.getName().trim().length() < 3) {
            errors.put("name", "Tên chương trình phải có ít nhất 3 ký tự");
        } else if (dto.getName().trim().length() > 100) {
            errors.put("name", "Tên chương trình không được vượt quá 100 ký tự");
        } else {
            
            if (promotionRepository.existsByNameIgnoreCaseAndIsActiveTrue(dto.getName().trim())) {
                errors.put("name", "Tên chương trình đã tồn tại");
            }
        }
        
        
        if (dto.getDescription() != null && dto.getDescription().length() > 500) {
            errors.put("description", "Mô tả không được vượt quá 500 ký tự");
        }
        
        
        if (dto.getDiscountValue() == null) {
            errors.put("discountValue", "Giá trị giảm giá không được để trống");
        } else if (dto.getDiscountValue().compareTo(BigDecimal.ONE) < 0) {
            errors.put("discountValue", "Giá trị giảm giá phải từ 1%");
        } else if (dto.getDiscountValue().compareTo(new BigDecimal("99")) > 0) {
            errors.put("discountValue", "Giá trị giảm giá không được vượt quá 99%");
        }
        
        
        LocalDateTime now = LocalDateTime.now();
        if (dto.getStartDate() == null) {
            errors.put("startDate", "Ngày bắt đầu không được để trống");
        } else if (dto.getStartDate().isBefore(now.toLocalDate().atStartOfDay())) {
            errors.put("startDate", "Ngày bắt đầu phải từ hôm nay trở đi");
        }
        
        if (dto.getEndDate() == null) {
            errors.put("endDate", "Ngày kết thúc không được để trống");
        } else if (dto.getEndDate().isBefore(now.toLocalDate().atStartOfDay())) {
            errors.put("endDate", "Ngày kết thúc phải trong tương lai");
        }
        
        if (dto.getStartDate() != null && dto.getEndDate() != null && 
            !dto.getEndDate().isAfter(dto.getStartDate())) {
            errors.put("endDate", "Ngày kết thúc phải sau ngày bắt đầu");
        }
        
        
        if (dto.getStartDate() != null && dto.getStartDate().isAfter(now.plusYears(1))) {
            errors.put("startDate", "Ngày bắt đầu không được quá 1 năm trong tương lai");
        }
        
        if (!errors.isEmpty()) {
            throw new ValidationException("Dữ liệu không hợp lệ", errors);
        }
    }
    
    
    private void validateBusinessRules(Promotion promotion, PromotionDTO dto) {
        
        long activePromotionCount = promotionRepository.countByIsActiveTrue();
        if (activePromotionCount >= 10) {
            throw new BusinessException("PROMOTION_LIMIT_EXCEEDED", 
                "Đã đạt giới hạn tối đa 10 chương trình khuyến mãi active");
        }
        
        
        if (dto.getVariantIds() != null && !dto.getVariantIds().isEmpty()) {
            for (Long variantId : dto.getVariantIds()) {
                if (!productVariantRepository.existsById(variantId)) {
                    throw new ValidationException("variantIds", 
                        "Biến thể sản phẩm với ID " + variantId + " không tồn tại");
                }
            }
            
            
            validateProductPriceAndDiscount(promotion, dto.getVariantIds());
            checkPromotionConflict(promotion, dto.getVariantIds());
        }
        
        if (dto.getCategoryIds() != null && !dto.getCategoryIds().isEmpty()) {
            for (Long categoryId : dto.getCategoryIds()) {
                if (!categoryRepository.existsById(categoryId)) {
                    throw new ValidationException("categoryIds", 
                        "Danh mục với ID " + categoryId + " không tồn tại");
                }
            }
            
            
            validateCategoryHierarchy(dto.getCategoryIds());
            validateCategoryProductCount(dto.getCategoryIds());
        }
    }
    

    

    
    
    private void validateCategoryHierarchy(List<Long> categoryIds) {
        for (Long categoryId : categoryIds) {
            Category category = categoryRepository.findById(categoryId)
                .orElseThrow(() -> new ValidationException("categoryIds", "Danh mục không tồn tại"));
            
            
            if (category.getChildren() != null && !category.getChildren().isEmpty()) {
                for (Category child : category.getChildren()) {
                    if (categoryIds.contains(child.getCategoryId())) {
                        throw new BusinessException("CATEGORY_HIERARCHY_CONFLICT", 
                            String.format("Không thể chọn cả danh mục cha '%s' và danh mục con '%s' cùng lúc", 
                                category.getName(), child.getName()));
                    }
                }
            }
            
            
            if (category.getParent() != null && categoryIds.contains(category.getParent().getCategoryId())) {
                throw new BusinessException("CATEGORY_HIERARCHY_CONFLICT", 
                    String.format("Không thể chọn cả danh mục cha '%s' và danh mục con '%s' cùng lúc", 
                        category.getParent().getName(), category.getName()));
            }
        }
    }
    
    
    private void validateCategoryProductCount(List<Long> categoryIds) {
        for (Long categoryId : categoryIds) {
            Category category = categoryRepository.findById(categoryId)
                .orElseThrow(() -> new ValidationException("categoryIds", "Danh mục không tồn tại"));
            
            
            long productCount = productRepository.countByCategoryId(categoryId);
            
            if (productCount == 0) {
                throw new BusinessException("EMPTY_CATEGORY", 
                    String.format("Danh mục '%s' không có sản phẩm nào", category.getName()));
            }
            
            if (productCount > 100) {
                throw new BusinessException("LARGE_CATEGORY", 
                    String.format("Danh mục '%s' có quá nhiều sản phẩm (%d sản phẩm). Vui lòng chọn danh mục con cụ thể hơn", 
                        category.getName(), productCount));
            }
        }
    }
    
    
    private void validatePromotionDataForUpdate(PromotionDTO dto, Long promotionId) {
        Map<String, String> errors = new HashMap<>();
        
        
        if (dto.getName() == null || dto.getName().trim().isEmpty()) {
            errors.put("name", "Tên chương trình không được để trống");
        } else if (dto.getName().trim().length() < 3) {
            errors.put("name", "Tên chương trình phải có ít nhất 3 ký tự");
        } else if (dto.getName().trim().length() > 100) {
            errors.put("name", "Tên chương trình không được vượt quá 100 ký tự");
        } else {
            
            if (promotionRepository.existsByNameIgnoreCaseAndIsActiveTrueAndPromotionIdNot(dto.getName().trim(), promotionId)) {
                errors.put("name", "Tên chương trình đã tồn tại");
            }
        }
        
        
        if (dto.getDescription() != null && dto.getDescription().length() > 500) {
            errors.put("description", "Mô tả không được vượt quá 500 ký tự");
        }
        
        
        if (dto.getDiscountValue() == null) {
            errors.put("discountValue", "Giá trị giảm giá không được để trống");
        } else if (dto.getDiscountValue().compareTo(BigDecimal.ONE) < 0) {
            errors.put("discountValue", "Giá trị giảm giá phải từ 1%");
        } else if (dto.getDiscountValue().compareTo(new BigDecimal("99")) > 0) {
            errors.put("discountValue", "Giá trị giảm giá không được vượt quá 99%");
        }
        
        
        LocalDateTime now = LocalDateTime.now();
        if (dto.getStartDate() == null) {
            errors.put("startDate", "Ngày bắt đầu không được để trống");
        } else if (dto.getStartDate().isBefore(now.toLocalDate().atStartOfDay())) {
            errors.put("startDate", "Ngày bắt đầu phải từ hôm nay trở đi");
        }
        
        if (dto.getEndDate() == null) {
            errors.put("endDate", "Ngày kết thúc không được để trống");
        } else if (dto.getEndDate().isBefore(now.toLocalDate().atStartOfDay())) {
            errors.put("endDate", "Ngày kết thúc phải trong tương lai");
        }
        
        if (dto.getStartDate() != null && dto.getEndDate() != null && 
            !dto.getEndDate().isAfter(dto.getStartDate())) {
            errors.put("endDate", "Ngày kết thúc phải sau ngày bắt đầu");
        }
        
        
        if (dto.getStartDate() != null && dto.getStartDate().isAfter(now.plusYears(1))) {
            errors.put("startDate", "Ngày bắt đầu không được quá 1 năm trong tương lai");
        }
        
        if (!errors.isEmpty()) {
            throw new ValidationException("Dữ liệu không hợp lệ", errors);
        }
    }
    
    
    private void validateBusinessRulesForUpdate(Promotion promotion, PromotionDTO dto) {
        
        if (dto.getVariantIds() != null && !dto.getVariantIds().isEmpty()) {
            for (Long variantId : dto.getVariantIds()) {
                if (!productVariantRepository.existsById(variantId)) {
                    throw new ValidationException("variantIds", 
                        "Biến thể sản phẩm với ID " + variantId + " không tồn tại");
                }
            }
            
            
            validateProductPriceAndDiscount(promotion, dto.getVariantIds());
            checkPromotionConflict(promotion, dto.getVariantIds());
        }
        
        if (dto.getCategoryIds() != null && !dto.getCategoryIds().isEmpty()) {
            for (Long categoryId : dto.getCategoryIds()) {
                if (!categoryRepository.existsById(categoryId)) {
                    throw new ValidationException("categoryIds", 
                        "Danh mục với ID " + categoryId + " không tồn tại");
                }
            }
            
            
            validateCategoryHierarchy(dto.getCategoryIds());
            validateCategoryProductCount(dto.getCategoryIds());
        }
    }
    
    
    private void setTemporaryPriceForVariant(ProductVariant variant, Promotion promotion) {
        if (promotion.getIsActive() != null && promotion.getIsActive()) {
            BigDecimal discountPrice = null;
            if (promotion.getType() == Promotion.PromotionType.PERCENTAGE) {
                discountPrice = variant.getPrice().multiply(
                    java.math.BigDecimal.valueOf(1 - promotion.getDiscountValue().doubleValue() / 100)
                ).setScale(2, java.math.RoundingMode.HALF_UP);
            } else {
                discountPrice = variant.getPrice().subtract(promotion.getDiscountValue());
                if (discountPrice.compareTo(BigDecimal.ZERO) < 0) discountPrice = BigDecimal.ZERO;
                discountPrice = discountPrice.setScale(2, java.math.RoundingMode.HALF_UP);
            }
            
            if (discountPrice.compareTo(variant.getPrice()) >= 0) {
                discountPrice = null;
            }
            variant.setDiscountPrice(discountPrice);
            variant.setDiscountPriceStartAt(promotion.getStartDate());
            variant.setDiscountPriceEndAt(promotion.getEndDate());
            productVariantRepository.save(variant);
        }
    }

    
    private void resetTemporaryPriceForVariant(ProductVariant variant) {
        
        java.util.List<PromotionProduct> activePromos = promotionProductRepository.findByVariant_VariantId(variant.getVariantId());
        java.time.LocalDateTime now = java.time.LocalDateTime.now();
        
        java.util.List<Promotion> validPromos = activePromos.stream()
            .map(PromotionProduct::getPromotion)
            .filter(promo -> promo != null && promo.getIsActive() != null && promo.getIsActive()
                && !now.isBefore(promo.getStartDate()) && !now.isAfter(promo.getEndDate()))
            .toList();
        if (validPromos.isEmpty()) {
            variant.setDiscountPrice(null);
            variant.setDiscountPriceStartAt(null);
            variant.setDiscountPriceEndAt(null);
            productVariantRepository.save(variant);
        } else {
            
            Promotion bestPromo = validPromos.stream()
                .max(java.util.Comparator.comparing(Promotion::getDiscountValue))
                .orElse(null);
            if (bestPromo != null) {
                BigDecimal discountPrice = null;
                if (bestPromo.getType() == Promotion.PromotionType.PERCENTAGE) {
                    discountPrice = variant.getPrice().multiply(
                        java.math.BigDecimal.valueOf(1 - bestPromo.getDiscountValue().doubleValue() / 100)
                    ).setScale(2, java.math.RoundingMode.HALF_UP);
                } else {
                    discountPrice = variant.getPrice().subtract(bestPromo.getDiscountValue());
                    if (discountPrice.compareTo(BigDecimal.ZERO) < 0) discountPrice = BigDecimal.ZERO;
                    discountPrice = discountPrice.setScale(2, java.math.RoundingMode.HALF_UP);
                }
                
                if (discountPrice.compareTo(variant.getPrice()) >= 0) {
                    discountPrice = null;
                }
                variant.setDiscountPrice(discountPrice);
                variant.setDiscountPriceStartAt(bestPromo.getStartDate());
                variant.setDiscountPriceEndAt(bestPromo.getEndDate());
                productVariantRepository.save(variant);
            }
        }
    }

    
    @Transactional
    public PromotionDTO update(Long id, PromotionDTO dto) {
        Promotion promotion = promotionRepository.findById(id)
            .orElseThrow(() -> new BusinessException("PROMOTION_NOT_FOUND", "Không tìm thấy chương trình khuyến mãi với ID: " + id));
        
        
        validatePromotionDataForUpdate(dto, id);
        
        promotion.setName(dto.getName());
        promotion.setDescription(dto.getDescription());
        promotion.setDiscountValue(dto.getDiscountValue());
        promotion.setType(Promotion.PromotionType.valueOf(dto.getType().toUpperCase()));
        promotion.setStartDate(dto.getStartDate());
        promotion.setEndDate(dto.getEndDate());
        promotion.setIsActive(dto.getIsActive());
        
        
        if ((dto.getVariantIds() == null || dto.getVariantIds().isEmpty()) && 
            (dto.getCategoryIds() == null || dto.getCategoryIds().isEmpty())) {
            throw new ValidationException("applyTarget", "Chương trình giảm giá phải được áp dụng cho sản phẩm cụ thể hoặc danh mục sản phẩm!");
        }
        
        
        validateBusinessRulesForUpdate(promotion, dto);
        
        
        if (dto.getVariantIds() != null && !dto.getVariantIds().isEmpty()) {
            checkPromotionConflict(promotion, dto.getVariantIds());
        } else if (dto.getCategoryIds() != null && !dto.getCategoryIds().isEmpty()) {
            java.util.List<Long> catVariantIds = getVariantIdsByCategoryIds(dto.getCategoryIds());
            checkPromotionConflict(promotion, catVariantIds);
        }
        
        
        java.util.List<PromotionProduct> oldPPs = promotionProductRepository.findAll().stream().filter(pp -> pp.getPromotion().getPromotionId().equals(promotion.getPromotionId())).collect(java.util.stream.Collectors.toList());
        for (PromotionProduct pp : oldPPs) {
            resetTemporaryPriceForVariant(pp.getVariant());
        }
        promotionProductRepository.deleteByPromotionId(promotion.getPromotionId());
        
        
        java.util.Set<Long> newVariantIds = new java.util.HashSet<>();
        if (dto.getVariantIds() != null && !dto.getVariantIds().isEmpty()) {
            
            for (Long variantId : dto.getVariantIds()) {
                ProductVariant variant = productVariantRepository.findById(variantId).orElse(null);
                if (variant != null) {
                    PromotionProduct pp = PromotionProduct.builder()
                        .id(new PromotionProduct.PromotionProductId(promotion.getPromotionId(), variant.getProduct().getProductId(), variantId))
                        .promotion(promotion)
                        .product(variant.getProduct())
                        .variant(variant)
                        .build();
                    promotionProductRepository.save(pp);
                    setTemporaryPriceForVariant(variant, promotion);
                    newVariantIds.add(variantId);
                }
            }
        } else if (dto.getCategoryIds() != null && !dto.getCategoryIds().isEmpty()) {
            
            productRepository.findAll().forEach(product -> {
                if (product.getProductCategories() != null && product.getProductCategories().stream().anyMatch(pc -> dto.getCategoryIds().contains(pc.getCategory().getCategoryId()))) {
                    productVariantRepository.findByProduct_ProductId(product.getProductId()).forEach(variant -> {
                        PromotionProduct pp = PromotionProduct.builder()
                            .id(new PromotionProduct.PromotionProductId(promotion.getPromotionId(), product.getProductId(), variant.getVariantId()))
                            .promotion(promotion)
                            .product(product)
                            .variant(variant)
                            .build();
                        promotionProductRepository.save(pp);
                        setTemporaryPriceForVariant(variant, promotion);
                        newVariantIds.add(variant.getVariantId());
                    });
                }
            });
        }
        
        
        java.util.List<ProductVariant> allVariants = productVariantRepository.findAll();
        for (ProductVariant variant : allVariants) {
            if (!newVariantIds.contains(variant.getVariantId())) {
                resetTemporaryPriceForVariant(variant);
            }
        }
        return toDTO(promotionRepository.save(promotion));
    }

    


    
    @Transactional
    public PromotionDTO setActive(Long id, boolean active) {
        Promotion promotion = promotionRepository.findById(id).orElseThrow();
        promotion.setIsActive(active);
        return toDTO(promotionRepository.save(promotion));
    }

    
    private PromotionDTO toDTO(Promotion promotion) {
        PromotionDTO dto = new PromotionDTO();
        dto.setPromotionId(promotion.getPromotionId());
        dto.setName(promotion.getName());
        dto.setDescription(promotion.getDescription());
        dto.setDiscountValue(promotion.getDiscountValue());
        dto.setType(promotion.getType().name());
        dto.setStartDate(promotion.getStartDate());
        dto.setEndDate(promotion.getEndDate());
        dto.setIsActive(promotion.getIsActive());
        
        if (promotion.getPromotionProducts() != null && !promotion.getPromotionProducts().isEmpty()) {
            List<Long> variantIds = promotion.getPromotionProducts().stream()
                .map(pp -> pp.getVariant().getVariantId())
                .collect(Collectors.toList());
            List<Long> productIds = promotion.getPromotionProducts().stream()
                .map(pp -> pp.getProduct().getProductId())
                .distinct()
                .collect(Collectors.toList());
            
            
            List<Long> categoryIds = productRepository.findAll().stream()
                .filter(product -> productIds.contains(product.getProductId()))
                .flatMap(product -> (product.getProductCategories() != null ? product.getProductCategories().stream() : java.util.stream.Stream.empty()))
                .map(pc -> pc.getCategory().getCategoryId())
                .distinct()
                .collect(Collectors.toList());
            
            List<Long> catVariantIds = productRepository.findAll().stream()
                .filter(product -> product.getProductCategories() != null && product.getProductCategories().stream().anyMatch(pc -> categoryIds.contains(pc.getCategory().getCategoryId())))
                .flatMap(product -> productVariantRepository.findByProduct_ProductId(product.getProductId()).stream())
                .map(v -> v.getVariantId()).collect(Collectors.toList());
            
            if (variantIds.size() == catVariantIds.size() && catVariantIds.containsAll(variantIds)) {
                
                dto.setCategoryIds(categoryIds);
                dto.setVariantIds(variantIds);
                dto.setProductIds(productIds);
            } else {
                
                dto.setVariantIds(variantIds);
                dto.setCategoryIds(null);
                dto.setProductIds(productIds);
            }
        } else {
            dto.setVariantIds(null);
            dto.setCategoryIds(null);
            dto.setProductIds(null);
        }
        return dto;
    }

    
    private Promotion toEntity(PromotionDTO dto) {
        return Promotion.builder()
                .promotionId(dto.getPromotionId())
                .name(dto.getName())
                .description(dto.getDescription())
                .discountValue(dto.getDiscountValue())
                .type(Promotion.PromotionType.valueOf(dto.getType().toUpperCase()))
                .startDate(dto.getStartDate())
                .endDate(dto.getEndDate())
                .isActive(dto.getIsActive())
                .build();
    }
    
    // ================= OPTIMIZED HELPER METHODS =================
    
    /**
     * Tối ưu performance: Lấy variant IDs từ category IDs bằng single query
     */
    private java.util.List<Long> getVariantIdsByCategoryIds(java.util.List<Long> categoryIds) {
        return productVariantRepository.findVariantIdsByCategoryIds(categoryIds);
    }
    
    /**
     * Fixed method signature for checkPromotionConflict
     */
    private void checkPromotionConflict(Promotion promotion, java.util.List<Long> variantIds) {
        if (variantIds == null || variantIds.isEmpty()) return;
        
        for (Long variantId : variantIds) {
            java.util.List<PromotionProduct> activePromos = promotionProductRepository.findByVariant_VariantId(variantId);
            for (PromotionProduct pp : activePromos) {
                Promotion other = pp.getPromotion();
                if (other.getPromotionId() != null && !other.getPromotionId().equals(promotion.getPromotionId())
                        && Boolean.TRUE.equals(other.getIsActive())) {
                    
                    boolean overlap = !(promotion.getEndDate().isBefore(other.getStartDate()) || 
                                      promotion.getStartDate().isAfter(other.getEndDate()));
                    if (overlap) {
                        ProductVariant variant = productVariantRepository.findById(variantId).orElse(null);
                        String productName = variant != null && variant.getProduct() != null ? 
                                           variant.getProduct().getName() : "Sản phẩm ID: " + variantId;
                        
                        String message = String.format(
                            "Sản phẩm '%s' đã có chương trình khuyến mãi '%s' (từ %s đến %s) trong thời gian này!",
                            productName,
                            other.getName(),
                            other.getStartDate().format(java.time.format.DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm")),
                            other.getEndDate().format(java.time.format.DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm"))
                        );
                        throw new BusinessException("PROMOTION_CONFLICT", message);
                    }
                }
            }
        }
    }
    
    /**
     * Enhanced validation with detailed messages
     */
    private void validateProductPriceAndDiscount(Promotion promotion, java.util.List<Long> variantIds) {
        if (variantIds == null || variantIds.isEmpty()) return;
        
        for (Long variantId : variantIds) {
            ProductVariant variant = productVariantRepository.findById(variantId)
                .orElseThrow(() -> new ValidationException("variantIds", "Biến thể sản phẩm không tồn tại với ID: " + variantId));
            
            BigDecimal productPrice = variant.getPrice() != null ? variant.getPrice() : variant.getProduct().getBasePrice();
            String productName = variant.getProduct().getName();
            String variantName = variant.getName();
            
            if (productPrice == null || productPrice.compareTo(BigDecimal.ZERO) <= 0) {
                throw new BusinessException("INVALID_PRODUCT_PRICE", 
                    String.format("Sản phẩm '%s - %s' chưa có giá hợp lệ!", productName, variantName));
            }
            
            // Validate discount percentage limits
            if (promotion.getType() == Promotion.PromotionType.PERCENTAGE) {
                BigDecimal discountPercent = promotion.getDiscountValue();
                
                // Rule 1: Products under 100,000 VND cannot have > 50% discount
                if (productPrice.compareTo(new BigDecimal("100000")) < 0 && 
                    discountPercent.compareTo(new BigDecimal("50")) > 0) {
                    throw new BusinessException("DISCOUNT_LIMIT_EXCEEDED", 
                        String.format("Sản phẩm '%s - %s' có giá %,.0f VNĐ không thể giảm quá 50%%!", 
                                    productName, variantName, productPrice));
                }
                
                // Rule 2: No product can have > 80% discount
                if (discountPercent.compareTo(new BigDecimal("80")) > 0) {
                    throw new BusinessException("DISCOUNT_LIMIT_EXCEEDED", 
                        String.format("Sản phẩm '%s - %s' không thể giảm quá 80%%!", productName, variantName));
                }
                
                // Rule 3: Minimum discount is 1%
                if (discountPercent.compareTo(new BigDecimal("1")) < 0) {
                    throw new BusinessException("DISCOUNT_TOO_LOW", 
                        String.format("Sản phẩm '%s - %s' phải có mức giảm ít nhất 1%%!", productName, variantName));
                }
                
                // Rule 4: Final price must be > 0
                BigDecimal discountAmount = productPrice.multiply(discountPercent).divide(new BigDecimal("100"));
                BigDecimal finalPrice = productPrice.subtract(discountAmount);
                if (finalPrice.compareTo(new BigDecimal("1000")) < 0) {
                    throw new BusinessException("FINAL_PRICE_TOO_LOW", 
                        String.format("Giá sau giảm của '%s - %s' phải ít nhất 1,000 VNĐ! (Hiện tại: %,.0f VNĐ)", 
                                    productName, variantName, finalPrice));
                }
            }
        }
    }
    
    /**
     * Enhanced delete with proper cleanup
     */
    @Transactional
    public void delete(Long id) {
        Promotion promotion = promotionRepository.findById(id)
            .orElseThrow(() -> new BusinessException("PROMOTION_NOT_FOUND", "Không tìm thấy chương trình khuyến mãi với ID: " + id));
        
        // Check if promotion is currently active and has orders
        if (Boolean.TRUE.equals(promotion.getIsActive())) {
            LocalDateTime now = LocalDateTime.now();
            if (now.isAfter(promotion.getStartDate()) && now.isBefore(promotion.getEndDate())) {
                // Check if there are orders using this promotion
                boolean hasActiveOrders = checkPromotionHasActiveOrders(id);
                if (hasActiveOrders) {
                    throw new BusinessException("PROMOTION_HAS_ACTIVE_ORDERS", 
                        "Không thể xóa chương trình khuyến mãi đang có đơn hàng sử dụng!");
                }
            }
        }
        
        // Reset discount prices for affected variants
        java.util.List<PromotionProduct> promotionProducts = promotionProductRepository.findByPromotion_PromotionId(id);
        for (PromotionProduct pp : promotionProducts) {
            resetDiscountPriceForVariant(pp.getVariant());
        }
        
        // Delete promotion products first (foreign key constraint)
        promotionProductRepository.deleteByPromotionId(id);
        
        // Delete promotion
        promotionRepository.deleteById(id);
    }
    
    /**
     * Check if promotion has active orders
     */
    private boolean checkPromotionHasActiveOrders(Long promotionId) {
        // This would require checking order items for products with this promotion
        // For now, return false - implement based on your order structure
        return false;
    }
    
    /**
     * Reset discount price for a single variant
     */
    private void resetDiscountPriceForVariant(ProductVariant variant) {
        // Check if variant has other active promotions
        java.util.List<PromotionProduct> otherActivePromos = promotionProductRepository.findByVariant_VariantId(variant.getVariantId())
            .stream()
            .filter(pp -> Boolean.TRUE.equals(pp.getPromotion().getIsActive()) &&
                         LocalDateTime.now().isBefore(pp.getPromotion().getEndDate()) &&
                         LocalDateTime.now().isAfter(pp.getPromotion().getStartDate()))
            .collect(java.util.stream.Collectors.toList());
        
        if (otherActivePromos.isEmpty()) {
            variant.setDiscountPrice(null);
            variant.setDiscountPriceStartAt(null);
            variant.setDiscountPriceEndAt(null);
        } else {
            // Apply the best remaining promotion
            PromotionProduct bestPromo = otherActivePromos.stream()
                .max(java.util.Comparator.comparing(pp -> pp.getPromotion().getDiscountValue()))
                .orElse(null);
            
            if (bestPromo != null) {
                setTemporaryPriceForVariant(variant, bestPromo.getPromotion());
            }
        }
        
        productVariantRepository.save(variant);
    }
} 
