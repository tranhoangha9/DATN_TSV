package com.datn.teeshirt.Service;

import com.datn.teeshirt.DTO.PromotionDTO;
import com.datn.teeshirt.Entity.Promotion;
import com.datn.teeshirt.Entity.PromotionProduct;
import com.datn.teeshirt.Entity.PromotionCategory;
import com.datn.teeshirt.Entity.ProductVariant;
import com.datn.teeshirt.Entity.Category;
import com.datn.teeshirt.Repository.PromotionRepository;
import com.datn.teeshirt.Repository.PromotionProductRepository;
import com.datn.teeshirt.Repository.PromotionCategoryRepository;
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
    private final PromotionCategoryRepository promotionCategoryRepository;
    private final ProductRepository productRepository;
    private final ProductVariantRepository productVariantRepository;
    private final CategoryRepository categoryRepository;

    public PromotionService(PromotionRepository promotionRepository, 
                           PromotionProductRepository promotionProductRepository,
                           PromotionCategoryRepository promotionCategoryRepository,
                           ProductRepository productRepository, 
                           ProductVariantRepository productVariantRepository,
                           CategoryRepository categoryRepository) {
        this.promotionRepository = promotionRepository;
        this.promotionProductRepository = promotionProductRepository;
        this.promotionCategoryRepository = promotionCategoryRepository;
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
    public Object create(PromotionDTO dto) {
        System.out.println("=== DEBUG: Creating promotion ===");
        System.out.println("DTO: " + dto);
        System.out.println("VariantIds: " + dto.getVariantIds());
        System.out.println("CategoryIds: " + dto.getCategoryIds());
        
        validatePromotionData(dto);
        
        Promotion promotion = toEntity(dto);
        promotion.setIsActive(dto.getIsActive() != null ? dto.getIsActive() : true);
        
        
        if ((dto.getVariantIds() == null || dto.getVariantIds().isEmpty()) && 
            (dto.getCategoryIds() == null || dto.getCategoryIds().isEmpty())) {
            System.out.println("=== DEBUG: Throwing ValidationException ===");
            throw new ValidationException("applyTarget", "Chương trình giảm giá phải được áp dụng cho sản phẩm cụ thể hoặc danh mục sản phẩm!");
        }
        
        
        validateBusinessRules(promotion, dto);
        
        java.util.List<ConflictInfo> conflicts = new java.util.ArrayList<>();
        if (dto.getVariantIds() != null && !dto.getVariantIds().isEmpty()) {
            conflicts.addAll(checkPromotionConflict(promotion, dto.getVariantIds()));
        } else if (dto.getCategoryIds() != null && !dto.getCategoryIds().isEmpty()) {
            java.util.List<Long> catVariantIds = getVariantIdsByCategoryIds(dto.getCategoryIds());
            conflicts.addAll(checkPromotionConflict(promotion, catVariantIds));
        }
        
        // Xử lý conflicts dựa trên loại áp dụng
        String warningMessage = null;
        if (!conflicts.isEmpty()) {
            if (dto.getVariantIds() != null && !dto.getVariantIds().isEmpty()) {
                // Nếu ch2ọn sản phẩm cụ thể: BÁO LỖI và dừng
                java.util.List<String> conflictingProductNames = conflicts.stream()
                    .map(ConflictInfo::getProductName)
                    .collect(java.util.stream.Collectors.toList());
                
                String errorMessage = String.format(
                    "Không thể tạo chương trình khuyến mãi vì các sản phẩm sau đã có chương trình khác trong thời gian này: %s",
                    String.join(", ", conflictingProductNames)
                );
                
                throw new BusinessException("PROMOTION_CONFLICT", errorMessage);
                
            } else if (dto.getCategoryIds() != null && !dto.getCategoryIds().isEmpty()) {
                // Nếu áp dụng cho danh mục: BỎ QUA sản phẩm bị conflict
                java.util.List<Long> conflictingVariantIds = conflicts.stream()
                    .map(ConflictInfo::getVariantId)
                    .collect(java.util.stream.Collectors.toList());
                
                // Lọc ra các sản phẩm không bị conflict
                java.util.List<Long> catVariantIds = getVariantIdsByCategoryIds(dto.getCategoryIds());
                java.util.List<Long> nonConflictingVariantIds = catVariantIds.stream()
                    .filter(variantId -> !conflictingVariantIds.contains(variantId))
                    .collect(java.util.stream.Collectors.toList());
                
                // Chuyển đổi variant IDs thành category IDs để tạo promotion products
                dto.setVariantIds(nonConflictingVariantIds);
                
                // Tạo warning message về conflicts
                warningMessage = createConflictWarningMessage(conflicts);
                System.out.println("=== WARNING: Conflicts detected for category-based promotion ===");
                System.out.println(warningMessage);
            }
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
            // Lưu thông tin danh mục được áp dụng
            for (Long categoryId : dto.getCategoryIds()) {
                Category category = categoryRepository.findById(categoryId).orElse(null);
                if (category != null) {
                    PromotionCategory pc = PromotionCategory.builder()
                        .promotion(saved)
                        .category(category)
                        .build();
                    promotionCategoryRepository.save(pc);
                }
            }
            
            // Tạo promotion products cho tất cả variants trong danh mục, bỏ qua sản phẩm đã có promotion khác
            java.util.List<Long> appliedVariantIds = new java.util.ArrayList<>();
            java.util.List<Long> skippedVariantIds = new java.util.ArrayList<>();
            java.util.List<String> conflictPromotionNames = new java.util.ArrayList<>();
            
            productRepository.findAll().forEach(product -> {
                if (product.getProductCategories() != null && product.getProductCategories().stream().anyMatch(pc -> dto.getCategoryIds().contains(pc.getCategory().getCategoryId()))) {
                    productVariantRepository.findByProduct_ProductId(product.getProductId()).forEach(variant -> {
                        // Kiểm tra xem variant này đã có promotion khác active chưa
                        java.util.List<PromotionProduct> existingPromotions = promotionProductRepository.findByVariant_VariantId(variant.getVariantId());
                        boolean hasConflict = existingPromotions.stream()
                            .anyMatch(pp -> !pp.getPromotion().getPromotionId().equals(saved.getPromotionId()) && 
                                           Boolean.TRUE.equals(pp.getPromotion().getIsActive()) &&
                                           hasTimeOverlap(saved, pp.getPromotion()));
                        
                        if (hasConflict) {
                            // Bỏ qua variant này vì đã có promotion khác
                            skippedVariantIds.add(variant.getVariantId());
                            // Lấy tên promotion conflict để hiển thị
                            existingPromotions.stream()
                                .filter(pp -> !pp.getPromotion().getPromotionId().equals(saved.getPromotionId()) && 
                                             Boolean.TRUE.equals(pp.getPromotion().getIsActive()) &&
                                             hasTimeOverlap(saved, pp.getPromotion()))
                                .forEach(pp -> conflictPromotionNames.add(pp.getPromotion().getName()));
                        } else {
                            // Tạo promotion product cho variant này
                            PromotionProduct pp = PromotionProduct.builder()
                                .id(new PromotionProduct.PromotionProductId(saved.getPromotionId(), product.getProductId(), variant.getVariantId()))
                                .promotion(saved)
                                .product(product)
                                .variant(variant)
                                .build();
                            promotionProductRepository.save(pp);
                            setTemporaryPriceForVariant(variant, saved);
                            appliedVariantIds.add(variant.getVariantId());
                        }
                    });
                }
            });
            
            // Tạo thông báo về kết quả áp dụng
            if (!skippedVariantIds.isEmpty()) {
                String conflictNames = conflictPromotionNames.stream().distinct().collect(java.util.stream.Collectors.joining(", "));
                warningMessage = String.format(
                    "Chương trình đã được áp dụng cho %d biến thể sản phẩm. " +
                    "Bỏ qua %d biến thể vì đã có chương trình khác: %s",
                    appliedVariantIds.size(), skippedVariantIds.size(), conflictNames
                );
                
                // Tạo custom response object với thông tin chi tiết
                java.util.Map<String, Object> response = new java.util.HashMap<>();
                response.put("promotion", toDTO(saved));
                response.put("warningMessage", warningMessage);
                response.put("status", "success");
                
                // Thêm thông tin chi tiết về kết quả áp dụng
                response.put("appliedCount", appliedVariantIds.size());
                response.put("skippedCount", skippedVariantIds.size());
                response.put("totalProducts", appliedVariantIds.size() + skippedVariantIds.size());
                
                // Thêm danh sách sản phẩm bị bỏ qua
                java.util.List<java.util.Map<String, Object>> skippedProducts = new java.util.ArrayList<>();
                for (Long variantId : skippedVariantIds) {
                    ProductVariant variant = productVariantRepository.findById(variantId).orElse(null);
                    if (variant != null) {
                        java.util.Map<String, Object> productInfo = new java.util.HashMap<>();
                        productInfo.put("variantId", variantId);
                        productInfo.put("productName", variant.getProduct().getName());
                        productInfo.put("variantName", variant.getName());
                        productInfo.put("sku", variant.getSku());
                        skippedProducts.add(productInfo);
                    }
                }
                response.put("skippedProducts", skippedProducts);
                
                // Thêm thông tin về chương trình xung đột
                java.util.List<java.util.Map<String, Object>> conflictingPromotions = new java.util.ArrayList<>();
                for (String promoName : conflictPromotionNames) {
                    java.util.Map<String, Object> promoInfo = new java.util.HashMap<>();
                    promoInfo.put("promotionName", promoName);
                    conflictingPromotions.add(promoInfo);
                }
                response.put("conflictingPromotions", conflictingPromotions);
                
                return response;
            }
        }
        
        return toDTO(saved);
    }

    
    private void validatePromotionData(PromotionDTO dto) {
        Map<String, String> errors = new HashMap<>();
        
        
        if (dto.getName() == null || dto.getName().trim().isEmpty()) {
            errors.put("name", "Vui lòng nhập tên chương trình");
        } else if (dto.getName().trim().length() < 3) {
            errors.put("name", "Tên chương trình phải có ít nhất 3 ký tự");
        } else if (dto.getName().trim().length() > 100) {
            errors.put("name", "Tên chương trình quá dài, vui lòng rút gọn dưới 100 ký tự");
        } else {
            
            if (promotionRepository.existsByNameIgnoreCaseAndIsActiveTrue(dto.getName().trim())) {
                errors.put("name", "Tên chương trình này đã tồn tại, vui lòng chọn tên khác");
            }
        }
        
        
        if (dto.getDescription() != null && dto.getDescription().length() > 500) {
            errors.put("description", "Mô tả quá dài, vui lòng rút gọn dưới 500 ký tự");
        }
        
        
        if (dto.getDiscountValue() == null) {
            errors.put("discountValue", "Vui lòng nhập giá trị giảm giá");
        } else if (dto.getDiscountValue().compareTo(BigDecimal.ONE) < 0) {
            errors.put("discountValue", "Giá trị giảm giá phải từ 1% trở lên");
        } else if (dto.getDiscountValue().compareTo(new BigDecimal("99")) > 0) {
            errors.put("discountValue", "Giá trị giảm giá không được vượt quá 99%");
        }
        
        
        LocalDateTime now = LocalDateTime.now();
        if (dto.getStartDate() == null) {
            errors.put("startDate", "Vui lòng chọn ngày bắt đầu");
        } else if (dto.getStartDate().isBefore(now.toLocalDate().atStartOfDay())) {
            errors.put("startDate", "Ngày bắt đầu phải từ hôm nay trở đi");
        }
        
        if (dto.getEndDate() == null) {
            errors.put("endDate", "Vui lòng chọn ngày kết thúc");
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
        
        // Validation cho categoryIds và variantIds
        if (dto.getCategoryIds() != null && !dto.getCategoryIds().isEmpty()) {
            // Nếu có categoryIds thì OK
        } else if (dto.getVariantIds() != null && !dto.getVariantIds().isEmpty()) {
            // Nếu có variantIds thì OK
        } else {
            // Nếu không có cả categoryIds và variantIds thì báo lỗi
            errors.put("categories", "Vui lòng chọn ít nhất 1 danh mục hoặc biến thể sản phẩm để áp dụng giảm giá");
        }
        
        if (!errors.isEmpty()) {
            throw new ValidationException("Vui lòng kiểm tra lại thông tin nhập vào", errors);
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
            errors.put("name", "Vui lòng nhập tên chương trình");
        } else if (dto.getName().trim().length() < 3) {
            errors.put("name", "Tên chương trình phải có ít nhất 3 ký tự");
        } else if (dto.getName().trim().length() > 100) {
            errors.put("name", "Tên chương trình quá dài, vui lòng rút gọn dưới 100 ký tự");
        } else {
            
            if (promotionRepository.existsByNameIgnoreCaseAndIsActiveTrueAndPromotionIdNot(dto.getName().trim(), promotionId)) {
                errors.put("name", "Tên chương trình này đã tồn tại, vui lòng chọn tên khác");
            }
        }
        
        
        if (dto.getDescription() != null && dto.getDescription().length() > 500) {
            errors.put("description", "Mô tả quá dài, vui lòng rút gọn dưới 500 ký tự");
        }
        
        
        if (dto.getDiscountValue() == null) {
            errors.put("discountValue", "Vui lòng nhập giá trị giảm giá");
        } else if (dto.getDiscountValue().compareTo(BigDecimal.ONE) < 0) {
            errors.put("discountValue", "Giá trị giảm giá phải từ 1% trở lên");
        } else if (dto.getDiscountValue().compareTo(new BigDecimal("99")) > 0) {
            errors.put("discountValue", "Giá trị giảm giá không được vượt quá 99%");
        }
        
        
        LocalDateTime now = LocalDateTime.now();
        if (dto.getStartDate() == null) {
            errors.put("startDate", "Vui lòng chọn ngày bắt đầu");
        } else if (dto.getStartDate().isBefore(now.toLocalDate().atStartOfDay())) {
            errors.put("startDate", "Ngày bắt đầu phải từ hôm nay trở đi");
        }
        
        if (dto.getEndDate() == null) {
            errors.put("endDate", "Vui lòng chọn ngày kết thúc");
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
        
        // Validation cho categoryIds và variantIds
        if (dto.getCategoryIds() != null && !dto.getCategoryIds().isEmpty()) {
            // Nếu có categoryIds thì OK
        } else if (dto.getVariantIds() != null && !dto.getVariantIds().isEmpty()) {
            // Nếu có variantIds thì OK
        } else {
            // Nếu không có cả categoryIds và variantIds thì báo lỗi
            errors.put("categories", "Vui lòng chọn ít nhất 1 danh mục hoặc biến thể sản phẩm để áp dụng giảm giá");
        }
        
        if (!errors.isEmpty()) {
            throw new ValidationException("Vui lòng kiểm tra lại thông tin nhập vào", errors);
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
    public Object update(Long id, PromotionDTO dto) {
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
        
        
        java.util.List<ConflictInfo> conflicts = new java.util.ArrayList<>();
        if (dto.getVariantIds() != null && !dto.getVariantIds().isEmpty()) {
            conflicts.addAll(checkPromotionConflict(promotion, dto.getVariantIds()));
        } else if (dto.getCategoryIds() != null && !dto.getCategoryIds().isEmpty()) {
            java.util.List<Long> catVariantIds = getVariantIdsByCategoryIds(dto.getCategoryIds());
            conflicts.addAll(checkPromotionConflict(promotion, catVariantIds));
        }
        
        // Xử lý conflicts dựa trên loại áp dụng
        String warningMessage = null;
        if (!conflicts.isEmpty()) {
            if (dto.getVariantIds() != null && !dto.getVariantIds().isEmpty()) {
                // Nếu chọn sản phẩm cụ thể: BÁO LỖI và dừng
                java.util.List<String> conflictingProductNames = conflicts.stream()
                    .map(ConflictInfo::getProductName)
                    .collect(java.util.stream.Collectors.toList());
                
                String errorMessage = String.format(
                    "Không thể cập nhật chương trình khuyến mãi vì các sản phẩm sau đã có chương trình khác trong thời gian này: %s",
                    String.join(", ", conflictingProductNames)
                );
                
                throw new BusinessException("PROMOTION_CONFLICT", errorMessage);
                
            } else if (dto.getCategoryIds() != null && !dto.getCategoryIds().isEmpty()) {
                // Nếu áp dụng cho danh mục: BỎ QUA sản phẩm bị conflict
                java.util.List<Long> conflictingVariantIds = conflicts.stream()
                    .map(ConflictInfo::getVariantId)
                    .collect(java.util.stream.Collectors.toList());
                
                // Lọc ra các sản phẩm không bị conflict
                java.util.List<Long> catVariantIds = getVariantIdsByCategoryIds(dto.getCategoryIds());
                java.util.List<Long> nonConflictingVariantIds = catVariantIds.stream()
                    .filter(variantId -> !conflictingVariantIds.contains(variantId))
                    .collect(java.util.stream.Collectors.toList());
                
                // Chuyển đổi variant IDs thành category IDs để tạo promotion products
                dto.setVariantIds(nonConflictingVariantIds);
                
                // Tạo warning message về conflicts
                warningMessage = createConflictWarningMessage(conflicts);
                System.out.println("=== WARNING: Conflicts detected for category-based promotion update ===");
                System.out.println(warningMessage);
            }
        }
        
        
        java.util.List<PromotionProduct> oldPPs = promotionProductRepository.findAll().stream().filter(pp -> pp.getPromotion().getPromotionId().equals(promotion.getPromotionId())).collect(java.util.stream.Collectors.toList());
        for (PromotionProduct pp : oldPPs) {
            resetTemporaryPriceForVariant(pp.getVariant());
        }
        promotionProductRepository.deleteByPromotionId(promotion.getPromotionId());
        promotionCategoryRepository.deleteByPromotionId(promotion.getPromotionId());
        
        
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
            // Lưu thông tin danh mục được áp dụng
            for (Long categoryId : dto.getCategoryIds()) {
                Category category = categoryRepository.findById(categoryId).orElse(null);
                if (category != null) {
                    PromotionCategory pc = PromotionCategory.builder()
                        .promotion(promotion)
                        .category(category)
                        .build();
                    promotionCategoryRepository.save(pc);
                }
            }
            
            // Tạo promotion products cho tất cả variants trong danh mục, bỏ qua sản phẩm đã có promotion khác
            java.util.List<Long> appliedVariantIds = new java.util.ArrayList<>();
            java.util.List<Long> skippedVariantIds = new java.util.ArrayList<>();
            java.util.List<String> conflictPromotionNames = new java.util.ArrayList<>();
            
            productRepository.findAll().forEach(product -> {
                if (product.getProductCategories() != null && product.getProductCategories().stream().anyMatch(pc -> dto.getCategoryIds().contains(pc.getCategory().getCategoryId()))) {
                    productVariantRepository.findByProduct_ProductId(product.getProductId()).forEach(variant -> {
                        // Kiểm tra xem variant này đã có promotion khác active chưa
                        java.util.List<PromotionProduct> existingPromotions = promotionProductRepository.findByVariant_VariantId(variant.getVariantId());
                        boolean hasConflict = existingPromotions.stream()
                            .anyMatch(pp -> !pp.getPromotion().getPromotionId().equals(promotion.getPromotionId()) && 
                                           Boolean.TRUE.equals(pp.getPromotion().getIsActive()) &&
                                           hasTimeOverlap(promotion, pp.getPromotion()));
                        
                        if (hasConflict) {
                            // Bỏ qua variant này vì đã có promotion khác
                            skippedVariantIds.add(variant.getVariantId());
                            // Lấy tên promotion conflict để hiển thị
                            existingPromotions.stream()
                                .filter(pp -> !pp.getPromotion().getPromotionId().equals(promotion.getPromotionId()) && 
                                             Boolean.TRUE.equals(pp.getPromotion().getIsActive()) &&
                                             hasTimeOverlap(promotion, pp.getPromotion()))
                                .forEach(pp -> conflictPromotionNames.add(pp.getPromotion().getName()));
                        } else {
                            // Tạo promotion product cho variant này
                            PromotionProduct pp = PromotionProduct.builder()
                                .id(new PromotionProduct.PromotionProductId(promotion.getPromotionId(), product.getProductId(), variant.getVariantId()))
                                .promotion(promotion)
                                .product(product)
                                .variant(variant)
                                .build();
                            promotionProductRepository.save(pp);
                            setTemporaryPriceForVariant(variant, promotion);
                            newVariantIds.add(variant.getVariantId());
                            appliedVariantIds.add(variant.getVariantId());
                        }
                    });
                }
            });
            
            // Tạo thông báo về kết quả áp dụng
            if (!skippedVariantIds.isEmpty()) {
                String conflictNames = conflictPromotionNames.stream().distinct().collect(java.util.stream.Collectors.joining(", "));
                warningMessage = String.format(
                    "Chương trình đã được cập nhật và áp dụng cho %d biến thể sản phẩm. " +
                    "Bỏ qua %d biến thể vì đã có chương trình khác: %s",
                    appliedVariantIds.size(), skippedVariantIds.size(), conflictNames
                );
                
                // Tạo custom response object với thông tin chi tiết
                java.util.Map<String, Object> response = new java.util.HashMap<>();
                response.put("promotion", toDTO(promotion));
                response.put("warningMessage", warningMessage);
                response.put("status", "success");
                
                // Thêm thông tin chi tiết về kết quả áp dụng
                response.put("appliedCount", appliedVariantIds.size());
                response.put("skippedCount", skippedVariantIds.size());
                response.put("totalProducts", appliedVariantIds.size() + skippedVariantIds.size());
                
                // Thêm danh sách sản phẩm bị bỏ qua
                java.util.List<java.util.Map<String, Object>> skippedProducts = new java.util.ArrayList<>();
                for (Long variantId : skippedVariantIds) {
                    ProductVariant variant = productVariantRepository.findById(variantId).orElse(null);
                    if (variant != null) {
                        java.util.Map<String, Object> productInfo = new java.util.HashMap<>();
                        productInfo.put("variantId", variantId);
                        productInfo.put("productName", variant.getProduct().getName());
                        productInfo.put("variantName", variant.getName());
                        productInfo.put("sku", variant.getSku());
                        skippedProducts.add(productInfo);
                    }
                }
                response.put("skippedProducts", skippedProducts);
                
                // Thêm thông tin về chương trình xung đột
                java.util.List<java.util.Map<String, Object>> conflictingPromotions = new java.util.ArrayList<>();
                for (String promoName : conflictPromotionNames) {
                    java.util.Map<String, Object> promoInfo = new java.util.HashMap<>();
                    promoInfo.put("promotionName", promoName);
                    conflictingPromotions.add(promoInfo);
                }
                response.put("conflictingPromotions", conflictingPromotions);
                
                return response;
            }
        }
        
        
        java.util.List<ProductVariant> allVariants = productVariantRepository.findAll();
        for (ProductVariant variant : allVariants) {
            if (!newVariantIds.contains(variant.getVariantId())) {
                resetTemporaryPriceForVariant(variant);
            }
        }
        
        return toDTO(promotion);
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
        
        // Lấy thông tin variants và products
        if (promotion.getPromotionProducts() != null && !promotion.getPromotionProducts().isEmpty()) {
            List<Long> variantIds = promotion.getPromotionProducts().stream()
                .map(pp -> pp.getVariant().getVariantId())
                .collect(Collectors.toList());
            List<Long> productIds = promotion.getPromotionProducts().stream()
                .map(pp -> pp.getProduct().getProductId())
                .distinct()
                .collect(Collectors.toList());
            
            dto.setVariantIds(variantIds);
            dto.setProductIds(productIds);
        } else {
            dto.setVariantIds(null);
            dto.setProductIds(null);
        }
        
        // Lấy thông tin categories từ PromotionCategory
        if (promotion.getPromotionCategories() != null && !promotion.getPromotionCategories().isEmpty()) {
            List<Long> categoryIds = promotion.getPromotionCategories().stream()
                .map(pc -> pc.getCategory().getCategoryId())
                .collect(Collectors.toList());
            dto.setCategoryIds(categoryIds);
        } else {
            dto.setCategoryIds(null);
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
     * Kiểm tra xem hai promotion có thời gian trùng nhau không
     */
    private boolean hasTimeOverlap(Promotion promotion1, Promotion promotion2) {
        return !(promotion1.getEndDate().isBefore(promotion2.getStartDate()) || 
                 promotion1.getStartDate().isAfter(promotion2.getEndDate()));
    }

    /**
     * Enhanced method to check promotion conflicts and return conflict details
     */
    private java.util.List<ConflictInfo> checkPromotionConflict(Promotion promotion, java.util.List<Long> variantIds) {
        java.util.List<ConflictInfo> conflicts = new java.util.ArrayList<>();
        if (variantIds == null || variantIds.isEmpty()) return conflicts;
        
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
                        
                        conflicts.add(new ConflictInfo(
                            variantId,
                            productName,
                            other.getName(),
                            other.getStartDate(),
                            other.getEndDate()
                        ));
                    }
                }
            }
        }
        return conflicts;
    }
    
    /**
     * Inner class to hold conflict information
     */
    private static class ConflictInfo {
        private final Long variantId;
        private final String productName;
        private final String conflictingPromotionName;
        private final LocalDateTime conflictingStartDate;
        private final LocalDateTime conflictingEndDate;
        
        public ConflictInfo(Long variantId, String productName, String conflictingPromotionName, 
                          LocalDateTime conflictingStartDate, LocalDateTime conflictingEndDate) {
            this.variantId = variantId;
            this.productName = productName;
            this.conflictingPromotionName = conflictingPromotionName;
            this.conflictingStartDate = conflictingStartDate;
            this.conflictingEndDate = conflictingEndDate;
        }
        
        // Getters
        public Long getVariantId() { return variantId; }
        public String getProductName() { return productName; }
        public String getConflictingPromotionName() { return conflictingPromotionName; }
        public LocalDateTime getConflictingStartDate() { return conflictingStartDate; }
        public LocalDateTime getConflictingEndDate() { return conflictingEndDate; }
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
        try {
            System.out.println("=== Bắt đầu xóa promotion ID: " + id + " ===");
            
            // 1. Kiểm tra promotion có tồn tại không
            Promotion promotion = promotionRepository.findById(id)
                .orElseThrow(() -> new BusinessException("PROMOTION_NOT_FOUND", "Không tìm thấy chương trình khuyến mãi với ID: " + id));
            
            System.out.println("=== Tìm thấy promotion: " + promotion.getName() + " ===");
            
            // 2. Check if promotion is currently active and has orders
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
            
            // 3. Reset discount prices cho tất cả variant bị ảnh hưởng
            java.util.List<PromotionProduct> promotionProducts = promotionProductRepository.findByPromotion_PromotionId(id);
            System.out.println("=== Tìm thấy " + promotionProducts.size() + " promotion_product cần xóa ===");
            
            if (!promotionProducts.isEmpty()) {
                for (PromotionProduct pp : promotionProducts) {
                    // Reset discount price cho variant
                    resetDiscountPriceForVariant(pp.getVariant());
                    System.out.println("=== Đã reset giá khuyến mãi cho variant ID: " + pp.getVariant().getVariantId() + " ===");
                }
            }
            
            // 4. Sử dụng native query để xóa trực tiếp - đơn giản và hiệu quả
            deleteWithNativeQuery(id);
            
            System.out.println("=== Xóa promotion ID " + id + " thành công với native query ===");
            
        } catch (Exception e) {
            System.err.println("=== LỖI khi xóa promotion ID " + id + ": " + e.getMessage() + " ===");
            e.printStackTrace();
            throw e;
        }
    }
    

    
    /**
     * Alternative delete method sử dụng native query để tránh vấn đề Hibernate
     */
    @Transactional
    public void deleteWithNativeQuery(Long id) {
        System.out.println("=== Bắt đầu delete với native query cho promotion ID: " + id + " ===");
        
        try {
            // 1. Reset discount prices cho tất cả variant bị ảnh hưởng
            java.util.List<PromotionProduct> promotionProducts = promotionProductRepository.findByPromotion_PromotionId(id);
            for (PromotionProduct pp : promotionProducts) {
                resetDiscountPriceForVariant(pp.getVariant());
            }
            
            // 2. Sử dụng native query để xóa trực tiếp từ database
            // Xóa promotion_product trước
            promotionProductRepository.deleteByPromotionId(id);
            System.out.println("=== Đã xóa promotion_product với native query ===");
            
            // Xóa promotion_category
            promotionCategoryRepository.deleteByPromotionId(id);
            System.out.println("=== Đã xóa promotion_category với native query ===");
            
            // Xóa promotion bằng native query thực sự
            promotionRepository.deletePromotionById(id);
            System.out.println("=== Đã xóa promotion với native query ===");
            
            // 3. Verify
            boolean promotionStillExists = promotionRepository.existsById(id);
            if (promotionStillExists) {
                throw new RuntimeException("Promotion vẫn còn tồn tại sau native query delete!");
            }
            
            System.out.println("=== Native query delete hoàn tất thành công ===");
            
        } catch (Exception e) {
            System.err.println("=== Lỗi trong native query delete: " + e.getMessage() + " ===");
            throw e;
        }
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
     * Kiểm tra tất cả các liên kết của promotion trước khi xóa
     */
    private void checkPromotionLinks(Long promotionId) {
        // Kiểm tra promotion_product
        java.util.List<PromotionProduct> promotionProducts = promotionProductRepository.findByPromotion_PromotionId(promotionId);
        long productCount = promotionProducts.size();
        if (productCount > 0) {
            System.out.println("=== Promotion ID " + promotionId + " có " + productCount + " liên kết với sản phẩm ===");
        }
        
        // Kiểm tra promotion_category
        java.util.List<PromotionCategory> promotionCategories = promotionCategoryRepository.findByPromotion_PromotionId(promotionId);
        long categoryCount = promotionCategories.size();
        if (categoryCount > 0) {
            System.out.println("=== Promotion ID " + promotionId + " có " + categoryCount + " liên kết với danh mục ===");
        }
        
        System.out.println("=== Tổng cộng: " + (productCount + categoryCount) + " liên kết cần xóa ===");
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
    
    /**
     * Tạo warning message về conflicts
     */
    private String createConflictWarningMessage(java.util.List<ConflictInfo> conflicts) {
        if (conflicts.isEmpty()) return "";
        
        StringBuilder message = new StringBuilder();
        message.append("Đã bỏ qua ").append(conflicts.size()).append(" sản phẩm do xung đột với chương trình khuyến mãi khác:\n");
        
        for (ConflictInfo conflict : conflicts) {
            message.append("• ").append(conflict.getProductName())
                   .append(" - đang trong chương trình '")
                   .append(conflict.getConflictingPromotionName())
                   .append("' (từ ")
                   .append(conflict.getConflictingStartDate().format(java.time.format.DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm")))
                   .append(" đến ")
                   .append(conflict.getConflictingEndDate().format(java.time.format.DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm")))
                   .append(")\n");
        }
        
        return message.toString();
    }
    
    /**
     * Reset discount prices cho promotion đã hết hạn
     */
    @Transactional
    public void resetDiscountPricesForExpiredPromotion(Long promotionId) {
        try {
            // Lấy tất cả promotion products của promotion đã hết hạn
            java.util.List<PromotionProduct> promotionProducts = promotionProductRepository.findByPromotion_PromotionId(promotionId);
            
            for (PromotionProduct pp : promotionProducts) {
                ProductVariant variant = pp.getVariant();
                
                // Kiểm tra xem variant có còn promotion active khác không
                java.util.List<PromotionProduct> otherActivePromos = promotionProductRepository.findByVariant_VariantId(variant.getVariantId())
                    .stream()
                    .filter(p -> !p.getPromotion().getPromotionId().equals(promotionId)) // Loại trừ promotion hiện tại
                    .filter(p -> Boolean.TRUE.equals(p.getPromotion().getIsActive())) // Chỉ lấy promotion active
                    .filter(p -> LocalDateTime.now().isBefore(p.getPromotion().getEndDate()) && 
                                LocalDateTime.now().isAfter(p.getPromotion().getStartDate())) // Chỉ lấy promotion đang trong thời gian hiệu lực
                    .collect(java.util.stream.Collectors.toList());
                
                if (otherActivePromos.isEmpty()) {
                    // Nếu không còn promotion active nào, reset về giá gốc
                    variant.setDiscountPrice(null);
                    variant.setDiscountPriceStartAt(null);
                    variant.setDiscountPriceEndAt(null);
                } else {
                    // Nếu còn promotion active khác, áp dụng promotion tốt nhất
                    PromotionProduct bestPromo = otherActivePromos.stream()
                        .max(java.util.Comparator.comparing(p -> p.getPromotion().getDiscountValue()))
                        .orElse(null);
                    
                    if (bestPromo != null) {
                        setTemporaryPriceForVariant(variant, bestPromo.getPromotion());
                    }
                }
                
                productVariantRepository.save(variant);
            }
            
            System.out.println("=== Reset discount prices for expired promotion ID: " + promotionId + " ===");
            
        } catch (Exception e) {
            System.err.println("Error resetting discount prices for promotion " + promotionId + ": " + e.getMessage());
        }
    }
} 
