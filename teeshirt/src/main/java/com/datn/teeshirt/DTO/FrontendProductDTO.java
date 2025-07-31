package com.datn.teeshirt.DTO;

import java.math.BigDecimal;
import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class FrontendProductDTO {
    private Long id;
    private String name;
    private String slug;
    private BigDecimal price;
    private BigDecimal originalPrice;
    private Double discountPercentage;
    private List<String> images;
    private List<String> badges;
    private Boolean inStock;
    private String category;
    
    // Helper method để tạo slug từ name
    public void generateSlug() {
        if (this.name != null && !this.name.trim().isEmpty()) {
            this.slug = this.name.toLowerCase()
                    .replaceAll("[^a-z0-9\\s-]", "")
                    .replaceAll("\\s+", "-")
                    .replaceAll("-+", "-")
                    .trim();
        } else {
            this.slug = "product-" + this.id;
        }
    }
    
    // Helper method để tính discount percentage
    public void calculateDiscountPercentage() {
        if (this.originalPrice != null && this.price != null && this.originalPrice.compareTo(BigDecimal.ZERO) > 0) {
            if (this.price.compareTo(this.originalPrice) < 0) {
                // Có giảm giá
                BigDecimal discount = this.originalPrice.subtract(this.price);
                this.discountPercentage = discount.divide(this.originalPrice, 2, BigDecimal.ROUND_HALF_UP)
                        .multiply(new BigDecimal("100")).doubleValue();
            } else {
                this.discountPercentage = 0.0;
            }
        } else {
            this.discountPercentage = 0.0;
        }
    }
} 