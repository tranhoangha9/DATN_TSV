package com.datn.teeshirt.Repository;

import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.datn.teeshirt.Entity.Color;
import com.datn.teeshirt.Entity.Product;
import com.datn.teeshirt.Entity.ProductVariant;
import com.datn.teeshirt.Entity.Size;

@Repository
public interface ProductVariantRepository extends JpaRepository<ProductVariant, Long> {

    @Query("SELECT pv FROM ProductVariant pv WHERE pv.product.productId = :productId AND pv.isActive = true AND pv.deletedAt IS NULL")
    List<ProductVariant> findActiveByProductId(@Param("productId") Long productId);

    @Query("SELECT pv FROM ProductVariant pv WHERE pv.quantityInStock > 0 AND pv.isActive = true AND pv.deletedAt IS NULL")
    List<ProductVariant> findInStock();

    List<ProductVariant> findByProduct_ProductIdAndDeletedAtIsNull(Long productId);

    List<ProductVariant> findByProduct_ProductId(Long productId);

    
    List<ProductVariant> findByProduct_ProductIdAndColor_ColorIdAndDeletedAtIsNull(Long productId, Long colorId);

    
    List<ProductVariant> findByProduct_ProductIdAndSize_SizeIdAndDeletedAtIsNull(Long productId, Long sizeId);

    
    boolean existsByProductAndColorAndSizeAndDeletedAtIsNull(Product product, Color color, Size size);

    
    Optional<ProductVariant> findByProductAndColorAndSizeAndDeletedAtIsNull(Product product, Color color, Size size);

    boolean existsByProduct_ProductIdAndColor_ColorIdAndSize_SizeIdAndDeletedAtIsNull(Long productId, Long colorId, Long sizeId);

    boolean existsByBarcodeAndDeletedAtIsNull(String barcode);

    Optional<ProductVariant> findByBarcodeAndDeletedAtIsNull(String barcode);

    boolean existsBySkuAndDeletedAtIsNull(String sku);
    
    // Performance optimization: Get variant IDs by category IDs in single query
    @Query("SELECT DISTINCT pv.variantId FROM ProductVariant pv " +
           "JOIN pv.product p " +
           "JOIN p.productCategories pc " +
           "WHERE pc.category.categoryId IN :categoryIds " +
           "AND pv.deletedAt IS NULL " +
           "AND pv.isActive = true")
    List<Long> findVariantIdsByCategoryIds(@Param("categoryIds") List<Long> categoryIds);
    
    
    boolean existsByBarcode(String barcode);
    
    
    @Query("SELECT COUNT(pv) FROM ProductVariant pv WHERE pv.quantityInStock <= 10 AND pv.quantityInStock > 0 AND pv.isActive = true AND pv.deletedAt IS NULL")
    Long countLowStockProducts();
    
    @Query("SELECT COUNT(pv) FROM ProductVariant pv WHERE pv.quantityInStock = 0 AND pv.isActive = true AND pv.deletedAt IS NULL")
    Long countOutOfStockProducts();
    
    @Query("SELECT p.productId as productId, p.name as productName, c.name as colorName, s.name as sizeName, pv.quantityInStock as stock " +
           "FROM ProductVariant pv " +
           "JOIN pv.product p " +
           "JOIN pv.color c " +
           "JOIN pv.size s " +
           "WHERE pv.quantityInStock <= 10 AND pv.quantityInStock > 0 AND pv.isActive = true AND pv.deletedAt IS NULL " +
           "ORDER BY pv.quantityInStock ASC " +
           "LIMIT :limit")
    List<Map<String, Object>> findLowStockProducts(@Param("limit") int limit);
    
    
    @Query("SELECT pv FROM ProductVariant pv WHERE pv.quantityInStock > 0 AND pv.isActive = true AND pv.deletedAt IS NULL")
    List<ProductVariant> findByQuantityInStockGreaterThanAndIsActiveTrueAndDeletedAtIsNull(Integer quantity);

    @Query(value = "SELECT * FROM Product_Variants WHERE variant_id = :variantId", nativeQuery = true)
    Optional<ProductVariant> findByIdIncludingDeleted(@Param("variantId") Long variantId);
    
    @Query(value = "SELECT * FROM Product_Variants", nativeQuery = true)
    List<ProductVariant> findAllIncludingDeleted();
    
    @Query(value = "SELECT * FROM Product_Variants WHERE product_id = :productId", nativeQuery = true)
    List<ProductVariant> findByProductIdIncludingDeleted(@Param("productId") Long productId);
    
    @Query(value = "SELECT * FROM Product_Variants WHERE barcode = :barcode", nativeQuery = true)
    Optional<ProductVariant> findByBarcodeIncludingDeleted(@Param("barcode") String barcode);
    
    @Query(value = "SELECT * FROM Product_Variants WHERE sku = :sku", nativeQuery = true)
    Optional<ProductVariant> findBySkuIncludingDeleted(@Param("sku") String sku);
    
    @Query(value = "SELECT pv.* FROM Product_Variants pv " +
                   "JOIN Products p ON pv.product_id = p.product_id " +
                   "JOIN Colors c ON pv.color_id = c.color_id " +
                   "JOIN Sizes s ON pv.size_id = s.size_id " +
                   "WHERE p.product_id = :productId AND c.color_id = :colorId AND s.size_id = :sizeId", 
           nativeQuery = true)
    Optional<ProductVariant> findByProductAndColorAndSizeIncludingDeleted(
        @Param("productId") Long productId, 
        @Param("colorId") Long colorId, 
        @Param("sizeId") Long sizeId);
    
    // Tìm tất cả variants sử dụng một màu sắc cụ thể
    @Query("SELECT pv FROM ProductVariant pv WHERE pv.color.colorId = :colorId AND pv.deletedAt IS NULL")
    List<ProductVariant> findByColorId(@Param("colorId") Long colorId);
    
    // Tìm tất cả variants sử dụng một kích cỡ cụ thể
    @Query("SELECT pv FROM ProductVariant pv WHERE pv.size.sizeId = :sizeId AND pv.deletedAt IS NULL")
    List<ProductVariant> findBySizeId(@Param("sizeId") Long sizeId);
}