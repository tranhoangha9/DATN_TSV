package com.datn.teeshirt.DTO;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@AllArgsConstructor
@NoArgsConstructor
@Data
@Builder
public class ProductDTO {
    private Long productId;
    private String name;
    private String description;
    private String shortDescription;
    private Long categoryId;
    private String categoryName;
    private BigDecimal basePrice;
    private BigDecimal finalPrice;
    private Boolean status;
    private String sku; // Thêm trường SKU
    private List<CategoryDTO> categories;
    private List<ProductVariantDTO> variants;
    private List<ProductImageDTO> images;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private Long materialId;
    private String materialName;
    private Double averageRating;
}