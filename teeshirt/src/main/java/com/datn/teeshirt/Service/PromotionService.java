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

    // Lấy tất cả promotion (có phân trang, tìm kiếm)
    public Page<PromotionDTO> getAll(int page, int size, String name) {
        Pageable pageable = PageRequest.of(page, size);
        if (name != null && !name.trim().isEmpty()) {
            return promotionRepository.findByNameContainingIgnoreCase(name, pageable).map(this::toDTO);
        }
        return promotionRepository.findAll(pageable).map(this::toDTO);
    }

    // Lấy promotion theo ID
    public PromotionDTO getById(Long id) {
        return promotionRepository.findById(id).map(this::toDTO).orElse(null);
    }

    // Tạo mới promotion
    @Transactional
    public PromotionDTO create(PromotionDTO dto) {
        // Validate input data
        validatePromotionData(dto);
        
        Promotion promotion = toEntity(dto);
        promotion.setIsActive(dto.getIsActive() != null ? dto.getIsActive() : true);
        
        // Validate that promotion must be applied to either specific products or categories
        if ((dto.getVariantIds() == null || dto.getVariantIds().isEmpty()) && 
            (dto.getCategoryIds() == null || dto.getCategoryIds().isEmpty())) {
            throw new ValidationException("applyTarget", "Chương trình giảm giá phải được áp dụng cho sản phẩm cụ thể hoặc danh mục sản phẩm!");
        }
        
        // Validate business rules
        validateBusinessRules(promotion, dto);
        
        // Kiểm tra trùng promotion trước khi lưu
        if (dto.getVariantIds() != null && !dto.getVariantIds().isEmpty()) {
            checkPromotionConflict(promotion, dto.getVariantIds());
        } else if (dto.getCategoryIds() != null && !dto.getCategoryIds().isEmpty()) {
            java.util.List<Long> catVariantIds = productRepository.findAll().stream()
                .filter(product -> product.getProductCategories() != null && product.getProductCategories().stream().anyMatch(pc -> dto.getCategoryIds().contains(pc.getCategory().getCategoryId())))
                .flatMap(product -> productVariantRepository.findByProduct_ProductId(product.getProductId()).stream())
                .map(v -> v.getVariantId()).toList();
            checkPromotionConflict(promotion, catVariantIds);
        }
        
        Promotion saved = promotionRepository.save(promotion);
        
        // Xử lý logic applyType
        if (dto.getVariantIds() != null && !dto.getVariantIds().isEmpty()) {
            // Áp dụng cho sản phẩm cụ thể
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
            // Áp dụng cho danh mục sản phẩm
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

    // Validate input data
    private void validatePromotionData(PromotionDTO dto) {
        Map<String, String> errors = new HashMap<>();
        
        // Validate name
        if (dto.getName() == null || dto.getName().trim().isEmpty()) {
            errors.put("name", "Tên chương trình không được để trống");
        } else if (dto.getName().trim().length() < 3) {
            errors.put("name", "Tên chương trình phải có ít nhất 3 ký tự");
        } else if (dto.getName().trim().length() > 100) {
            errors.put("name", "Tên chương trình không được vượt quá 100 ký tự");
        } else {
            // Check duplicate name for active promotions
            if (promotionRepository.existsByNameIgnoreCaseAndIsActiveTrue(dto.getName().trim())) {
                errors.put("name", "Tên chương trình đã tồn tại");
            }
        }
        
        // Validate description
        if (dto.getDescription() != null && dto.getDescription().length() > 500) {
            errors.put("description", "Mô tả không được vượt quá 500 ký tự");
        }
        
        // Validate discount value
        if (dto.getDiscountValue() == null) {
            errors.put("discountValue", "Giá trị giảm giá không được để trống");
        } else if (dto.getDiscountValue().compareTo(BigDecimal.ONE) < 0) {
            errors.put("discountValue", "Giá trị giảm giá phải từ 1%");
        } else if (dto.getDiscountValue().compareTo(new BigDecimal("99")) > 0) {
            errors.put("discountValue", "Giá trị giảm giá không được vượt quá 99%");
        }
        
        // Validate dates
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
        
        // Validate future date limit (max 1 year)
        if (dto.getStartDate() != null && dto.getStartDate().isAfter(now.plusYears(1))) {
            errors.put("startDate", "Ngày bắt đầu không được quá 1 năm trong tương lai");
        }
        
        if (!errors.isEmpty()) {
            throw new ValidationException("Dữ liệu không hợp lệ", errors);
        }
    }
    
    // Validate business rules
    private void validateBusinessRules(Promotion promotion, PromotionDTO dto) {
        // Check active promotion limit
        long activePromotionCount = promotionRepository.countByIsActiveTrue();
        if (activePromotionCount >= 10) {
            throw new BusinessException("PROMOTION_LIMIT_EXCEEDED", 
                "Đã đạt giới hạn tối đa 10 chương trình khuyến mãi active");
        }
        
        // Validate products/categories exist and apply business rules
        if (dto.getVariantIds() != null && !dto.getVariantIds().isEmpty()) {
            for (Long variantId : dto.getVariantIds()) {
                if (!productVariantRepository.existsById(variantId)) {
                    throw new ValidationException("variantIds", 
                        "Biến thể sản phẩm với ID " + variantId + " không tồn tại");
                }
            }
            
            // Apply enhanced business rules for products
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
            
            // Apply enhanced business rules for categories
            validateCategoryHierarchy(dto.getCategoryIds());
            validateCategoryProductCount(dto.getCategoryIds());
        }
    }
    
    // Helper: Kiểm tra trùng promotion active trên cùng variant và giao thời gian
    private void checkPromotionConflict(Promotion promotion, List<Long> variantIds) {
        for (Long variantId : variantIds) {
            java.util.List<PromotionProduct> activePromos = promotionProductRepository.findByVariant_VariantId(variantId);
            for (PromotionProduct pp : activePromos) {
                Promotion other = pp.getPromotion();
                if (other.getPromotionId() != null && !other.getPromotionId().equals(promotion.getPromotionId())
                        && Boolean.TRUE.equals(other.getIsActive())) {
                    // Kiểm tra giao thời gian
                    boolean overlap = !(promotion.getEndDate().isBefore(other.getStartDate()) || promotion.getStartDate().isAfter(other.getEndDate()));
                    if (overlap) {
                        String message = String.format(
                            "Thời gian này đã có chương trình khuyến mãi khác: '%s' (Từ %s đến %s) áp dụng cho sản phẩm này!",
                            other.getName(),
                            other.getStartDate().toString(),
                            other.getEndDate().toString()
                        );
                        throw new BusinessException("PROMOTION_CONFLICT", message);
                    }
                }
            }
        }
    }
    
    // Helper: Kiểm tra giá sản phẩm và giới hạn giảm giá
    private void validateProductPriceAndDiscount(Promotion promotion, List<Long> variantIds) {
        for (Long variantId : variantIds) {
            ProductVariant variant = productVariantRepository.findById(variantId)
                .orElseThrow(() -> new ValidationException("variantIds", "Biến thể sản phẩm không tồn tại"));
            
            BigDecimal productPrice = variant.getPrice() != null ? variant.getPrice() : variant.getProduct().getBasePrice();
            BigDecimal discountAmount = productPrice.multiply(promotion.getDiscountValue()).divide(new BigDecimal("100"));
            
            // Kiểm tra giảm giá không quá 50% cho sản phẩm dưới 100k
            if (productPrice.compareTo(new BigDecimal("100000")) < 0 && 
                promotion.getDiscountValue().compareTo(new BigDecimal("50")) > 0) {
                throw new BusinessException("DISCOUNT_LIMIT_EXCEEDED", 
                    String.format("Không thể giảm quá 50%% cho sản phẩm có giá dưới 100,000đ (Giá hiện tại: %,.0fđ)", productPrice));
            }
            
            // Kiểm tra giảm giá không quá 80% cho tất cả sản phẩm
            if (promotion.getDiscountValue().compareTo(new BigDecimal("80")) > 0) {
                throw new BusinessException("DISCOUNT_LIMIT_EXCEEDED", 
                    "Không thể giảm quá 80% cho bất kỳ sản phẩm nào");
            }
            
            // Kiểm tra giá sau giảm không âm
            if (discountAmount.compareTo(productPrice) >= 0) {
                throw new BusinessException("INVALID_DISCOUNT", 
                    String.format("Giá trị giảm giá không được vượt quá giá gốc sản phẩm (Giá gốc: %,.0fđ)", productPrice));
            }
        }
    }
    
    // Helper: Kiểm tra cấu trúc danh mục hierarchy
    private void validateCategoryHierarchy(List<Long> categoryIds) {
        for (Long categoryId : categoryIds) {
            Category category = categoryRepository.findById(categoryId)
                .orElseThrow(() -> new ValidationException("categoryIds", "Danh mục không tồn tại"));
            
            // Kiểm tra nếu chọn danh mục cha thì không chọn danh mục con
            if (category.getChildren() != null && !category.getChildren().isEmpty()) {
                for (Category child : category.getChildren()) {
                    if (categoryIds.contains(child.getCategoryId())) {
                        throw new BusinessException("CATEGORY_HIERARCHY_CONFLICT", 
                            String.format("Không thể chọn cả danh mục cha '%s' và danh mục con '%s' cùng lúc", 
                                category.getName(), child.getName()));
                    }
                }
            }
            
            // Kiểm tra nếu chọn danh mục con thì không chọn danh mục cha
            if (category.getParent() != null && categoryIds.contains(category.getParent().getCategoryId())) {
                throw new BusinessException("CATEGORY_HIERARCHY_CONFLICT", 
                    String.format("Không thể chọn cả danh mục cha '%s' và danh mục con '%s' cùng lúc", 
                        category.getParent().getName(), category.getName()));
            }
        }
    }
    
    // Helper: Kiểm tra số lượng sản phẩm trong danh mục
    private void validateCategoryProductCount(List<Long> categoryIds) {
        for (Long categoryId : categoryIds) {
            Category category = categoryRepository.findById(categoryId)
                .orElseThrow(() -> new ValidationException("categoryIds", "Danh mục không tồn tại"));
            
            // Đếm số sản phẩm trong danh mục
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
    
    // Validate input data for update
    private void validatePromotionDataForUpdate(PromotionDTO dto, Long promotionId) {
        Map<String, String> errors = new HashMap<>();
        
        // Validate name
        if (dto.getName() == null || dto.getName().trim().isEmpty()) {
            errors.put("name", "Tên chương trình không được để trống");
        } else if (dto.getName().trim().length() < 3) {
            errors.put("name", "Tên chương trình phải có ít nhất 3 ký tự");
        } else if (dto.getName().trim().length() > 100) {
            errors.put("name", "Tên chương trình không được vượt quá 100 ký tự");
        } else {
            // Check duplicate name for active promotions (excluding current promotion)
            if (promotionRepository.existsByNameIgnoreCaseAndIsActiveTrueAndPromotionIdNot(dto.getName().trim(), promotionId)) {
                errors.put("name", "Tên chương trình đã tồn tại");
            }
        }
        
        // Validate description
        if (dto.getDescription() != null && dto.getDescription().length() > 500) {
            errors.put("description", "Mô tả không được vượt quá 500 ký tự");
        }
        
        // Validate discount value
        if (dto.getDiscountValue() == null) {
            errors.put("discountValue", "Giá trị giảm giá không được để trống");
        } else if (dto.getDiscountValue().compareTo(BigDecimal.ONE) < 0) {
            errors.put("discountValue", "Giá trị giảm giá phải từ 1%");
        } else if (dto.getDiscountValue().compareTo(new BigDecimal("99")) > 0) {
            errors.put("discountValue", "Giá trị giảm giá không được vượt quá 99%");
        }
        
        // Validate dates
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
        
        // Validate future date limit (max 1 year)
        if (dto.getStartDate() != null && dto.getStartDate().isAfter(now.plusYears(1))) {
            errors.put("startDate", "Ngày bắt đầu không được quá 1 năm trong tương lai");
        }
        
        if (!errors.isEmpty()) {
            throw new ValidationException("Dữ liệu không hợp lệ", errors);
        }
    }
    
    // Validate business rules for update
    private void validateBusinessRulesForUpdate(Promotion promotion, PromotionDTO dto) {
        // Validate products/categories exist and apply business rules
        if (dto.getVariantIds() != null && !dto.getVariantIds().isEmpty()) {
            for (Long variantId : dto.getVariantIds()) {
                if (!productVariantRepository.existsById(variantId)) {
                    throw new ValidationException("variantIds", 
                        "Biến thể sản phẩm với ID " + variantId + " không tồn tại");
                }
            }
            
            // Apply enhanced business rules for products (excluding current promotion from conflict check)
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
            
            // Apply enhanced business rules for categories
            validateCategoryHierarchy(dto.getCategoryIds());
            validateCategoryProductCount(dto.getCategoryIds());
        }
    }
    
    // Helper: Set temporary price for variant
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
            // Nếu discountPrice >= price thì không set discount (tránh lỗi hiển thị)
            if (discountPrice.compareTo(variant.getPrice()) >= 0) {
                discountPrice = null;
            }
            variant.setDiscountPrice(discountPrice);
            variant.setDiscountPriceStartAt(promotion.getStartDate());
            variant.setDiscountPriceEndAt(promotion.getEndDate());
            productVariantRepository.save(variant);
        }
    }

    // Helper: Reset temporary price for variant if no active promotion
    private void resetTemporaryPriceForVariant(ProductVariant variant) {
        // Lấy tất cả promotion còn active cho variant này
        java.util.List<PromotionProduct> activePromos = promotionProductRepository.findByVariant_VariantId(variant.getVariantId());
        java.time.LocalDateTime now = java.time.LocalDateTime.now();
        // Lọc ra các promotion còn hiệu lực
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
            // Lấy promotion có discount lớn nhất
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
                // Nếu discountPrice >= price thì không set discount (tránh lỗi hiển thị)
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

    // Cập nhật promotion
    @Transactional
    public PromotionDTO update(Long id, PromotionDTO dto) {
        Promotion promotion = promotionRepository.findById(id)
            .orElseThrow(() -> new BusinessException("PROMOTION_NOT_FOUND", "Không tìm thấy chương trình khuyến mãi với ID: " + id));
        
        // Validate input data
        validatePromotionDataForUpdate(dto, id);
        
        promotion.setName(dto.getName());
        promotion.setDescription(dto.getDescription());
        promotion.setDiscountValue(dto.getDiscountValue());
        promotion.setType(Promotion.PromotionType.valueOf(dto.getType().toUpperCase()));
        promotion.setStartDate(dto.getStartDate());
        promotion.setEndDate(dto.getEndDate());
        promotion.setIsActive(dto.getIsActive());
        
        // Validate that promotion must be applied to either specific products or categories
        if ((dto.getVariantIds() == null || dto.getVariantIds().isEmpty()) && 
            (dto.getCategoryIds() == null || dto.getCategoryIds().isEmpty())) {
            throw new ValidationException("applyTarget", "Chương trình giảm giá phải được áp dụng cho sản phẩm cụ thể hoặc danh mục sản phẩm!");
        }
        
        // Validate business rules
        validateBusinessRulesForUpdate(promotion, dto);
        
        // Kiểm tra trùng promotion trước khi cập nhật
        if (dto.getVariantIds() != null && !dto.getVariantIds().isEmpty()) {
            checkPromotionConflict(promotion, dto.getVariantIds());
        } else if (dto.getCategoryIds() != null && !dto.getCategoryIds().isEmpty()) {
            java.util.List<Long> catVariantIds = productRepository.findAll().stream()
                .filter(product -> product.getProductCategories() != null && product.getProductCategories().stream().anyMatch(pc -> dto.getCategoryIds().contains(pc.getCategory().getCategoryId())))
                .flatMap(product -> productVariantRepository.findByProduct_ProductId(product.getProductId()).stream())
                .map(v -> v.getVariantId()).toList();
            checkPromotionConflict(promotion, catVariantIds);
        }
        
        // Xóa hết PromotionProduct cũ
        java.util.List<PromotionProduct> oldPPs = promotionProductRepository.findAll().stream().filter(pp -> pp.getPromotion().getPromotionId().equals(promotion.getPromotionId())).collect(java.util.stream.Collectors.toList());
        for (PromotionProduct pp : oldPPs) {
            resetTemporaryPriceForVariant(pp.getVariant());
        }
        promotionProductRepository.deleteByPromotionId(promotion.getPromotionId());
        
        // Xử lý lại theo applyType mới
        java.util.Set<Long> newVariantIds = new java.util.HashSet<>();
        if (dto.getVariantIds() != null && !dto.getVariantIds().isEmpty()) {
            // Áp dụng cho sản phẩm cụ thể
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
            // Áp dụng cho danh mục sản phẩm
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
        
        // Sau khi cập nhật, reset lại discount cho các variant KHÔNG còn thuộc chương trình này
        java.util.List<ProductVariant> allVariants = productVariantRepository.findAll();
        for (ProductVariant variant : allVariants) {
            if (!newVariantIds.contains(variant.getVariantId())) {
                resetTemporaryPriceForVariant(variant);
            }
        }
        return toDTO(promotionRepository.save(promotion));
    }

    // Xóa promotion
    @Transactional
    public void delete(Long id) {
        // Xóa hết PromotionProduct liên quan trước khi xóa promotion
        java.util.List<PromotionProduct> pps = promotionProductRepository.findAll().stream().filter(pp -> pp.getPromotion().getPromotionId().equals(id)).collect(java.util.stream.Collectors.toList());
        for (PromotionProduct pp : pps) {
            resetTemporaryPriceForVariant(pp.getVariant());
        }
        promotionProductRepository.deleteByPromotionId(id);
        promotionRepository.deleteById(id);
        // Nếu không còn promotion nào, reset toàn bộ discount_price về null
        if (promotionRepository.count() == 0) {
            java.util.List<ProductVariant> allVariants = productVariantRepository.findAll();
            for (ProductVariant variant : allVariants) {
                variant.setDiscountPrice(null);
                variant.setDiscountPriceStartAt(null);
                variant.setDiscountPriceEndAt(null);
                productVariantRepository.save(variant);
            }
        }
    }

    // Đổi trạng thái active/inactive
    @Transactional
    public PromotionDTO setActive(Long id, boolean active) {
        Promotion promotion = promotionRepository.findById(id).orElseThrow();
        promotion.setIsActive(active);
        return toDTO(promotionRepository.save(promotion));
    }

    // Chuyển đổi Entity -> DTO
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
        // Xác định variantIds và categoryIds
        if (promotion.getPromotionProducts() != null && !promotion.getPromotionProducts().isEmpty()) {
            List<Long> variantIds = promotion.getPromotionProducts().stream()
                .map(pp -> pp.getVariant().getVariantId())
                .collect(Collectors.toList());
            List<Long> productIds = promotion.getPromotionProducts().stream()
                .map(pp -> pp.getProduct().getProductId())
                .distinct()
                .collect(Collectors.toList());
            
            // Xác định categoryIds nếu có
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
                // Áp dụng cho danh mục
                dto.setCategoryIds(categoryIds);
                dto.setVariantIds(variantIds);
                dto.setProductIds(productIds);
            } else {
                // Áp dụng cho sản phẩm cụ thể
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

    // Chuyển đổi DTO -> Entity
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
} 
