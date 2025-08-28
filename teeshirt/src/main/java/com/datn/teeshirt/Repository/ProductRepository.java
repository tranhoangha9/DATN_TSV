package com.datn.teeshirt.Repository;

import java.math.BigDecimal;
import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.datn.teeshirt.Entity.Product;

@Repository
public interface ProductRepository extends JpaRepository<Product, Long> {
        
        @Query("SELECT p FROM Product p WHERE p.status = true")
        Page<Product> findAllActive(Pageable pageable);

        
        @Query("SELECT p FROM Product p WHERE p.status = true AND (LOWER(p.name) LIKE LOWER(CONCAT('%', :keyword, '%')) OR LOWER(p.description) LIKE LOWER(CONCAT('%', :keyword, '%')))")
        List<Product> search(@Param("keyword") String keyword);

        
        @Query("SELECT p FROM Product p WHERE p.status = true AND (LOWER(p.name) LIKE LOWER(CONCAT('%', :keyword, '%')) OR LOWER(p.description) LIKE LOWER(CONCAT('%', :keyword, '%')))")
        Page<Product> search2(@Param("keyword") String keyword, Pageable pageable);

        
        @Query("SELECT DISTINCT p FROM Product p " +
               "LEFT JOIN p.productCategories pc " +
               "WHERE (:categoryId IS NULL OR pc.category.categoryId = :categoryId) " +
               "AND (:status IS NULL OR p.status = :status) " +
               "AND (:minPrice IS NULL OR p.basePrice >= :minPrice) " +
               "AND (:maxPrice IS NULL OR p.basePrice <= :maxPrice)")
        Page<Product> filter(@Param("categoryId") Long categoryId, @Param("status") Boolean status,
                        @Param("minPrice") BigDecimal minPrice, @Param("maxPrice") BigDecimal maxPrice,
                        Pageable pageable);

        
        @Query("SELECT p FROM Product p WHERE p.status = true ORDER BY p.createdAt DESC")
        List<Product> findLatestProducts(Pageable pageable);

        
        @Query("SELECT DISTINCT p FROM Product p " +
               "JOIN p.variants v " +
               "LEFT JOIN PromotionProduct pp ON pp.variant = v " +
               "WHERE (pp.promotion IS NOT NULL AND pp.promotion.isActive = true " +
               "       AND CURRENT_TIMESTAMP BETWEEN pp.promotion.startDate AND pp.promotion.endDate) " +
               "   OR (v.discountPrice IS NOT NULL AND v.discountPrice < v.price " +
               "       AND v.discountPriceStartAt IS NOT NULL AND v.discountPriceEndAt IS NOT NULL " +
               "       AND CURRENT_TIMESTAMP BETWEEN v.discountPriceStartAt AND v.discountPriceEndAt) " +
               "AND p.status = true")
        List<Product> findDiscountedProducts(Pageable pageable);

        @Query("SELECT DISTINCT p FROM Product p " +
                        "JOIN p.productCategories pc " +
                        "JOIN p.variants v " +
                        "WHERE (:categoryId IS NULL OR pc.category.categoryId = :categoryId) " +
                        "AND (:colorId IS NULL OR v.color.colorId = :colorId) " +
                        "AND (:sizeId IS NULL OR v.size.sizeId = :sizeId) " +
                        "AND (:status IS NULL OR p.status = :status) " +
                        "AND (:minPrice IS NULL OR v.price >= :minPrice) " +
                        "AND (:maxPrice IS NULL OR v.price <= :maxPrice)")
        Page<Product> filterWithColorAndSize(
                        @Param("categoryId") Long categoryId,
                        @Param("colorId") Long colorId,
                        @Param("sizeId") Long sizeId,
                        @Param("status") Boolean status,
                        @Param("minPrice") BigDecimal minPrice,
                        @Param("maxPrice") BigDecimal maxPrice,
                        Pageable pageable);

        @Query("SELECT DISTINCT p FROM Product p " +
                        "JOIN p.productCategories pc " +
                        "JOIN p.variants v " +
                        "WHERE (:status IS NULL OR p.status = :status) " +
                        "AND (LOWER(p.name) LIKE LOWER(CONCAT('%', :keyword, '%')) " +
                        "     OR LOWER(p.description) LIKE LOWER(CONCAT('%', :keyword, '%'))) " +
                        "AND (:categoryId IS NULL OR pc.category.categoryId = :categoryId) " +
                        "AND (:colorId IS NULL OR v.color.colorId = :colorId) " +
                        "AND (:sizeId IS NULL OR v.size.sizeId = :sizeId) " +
                        "AND (:minPrice IS NULL OR v.price >= :minPrice) " +
                        "AND (:maxPrice IS NULL OR v.price <= :maxPrice)")
        Page<Product> searchWithFilters(
                        @Param("keyword") String keyword,
                        @Param("categoryId") Long categoryId,
                        @Param("colorId") Long colorId,
                        @Param("sizeId") Long sizeId,
                        @Param("status") Boolean status,
                        @Param("minPrice") BigDecimal minPrice,
                        @Param("maxPrice") BigDecimal maxPrice,
                        Pageable pageable);

        
        @Query("SELECT DISTINCT p FROM Product p " +
                        "JOIN p.productCategories pc " +
                        "WHERE pc.category.categoryId = :categoryId " +
                        "AND p.productId != :currentProductId " +
                        "AND p.status = true")
        List<Product> findByCategoryIdExcludingCurrent(
                        @Param("categoryId") Long categoryId,
                        @Param("currentProductId") Long currentProductId);

        
        
        @Query("SELECT p FROM Product p WHERE p.status = true AND p.productId != :currentProductId")
        List<Product> findAllActiveExcludingCurrent(@Param("currentProductId") Long currentProductId);

        
        
        
        @Query("SELECT p FROM Product p WHERE p.status = true ORDER BY p.createdAt DESC")
        List<Product> findTopByOrderByCreatedAtDesc(Pageable pageable);
        
        
        @Query("SELECT DISTINCT p FROM Product p " +
               "JOIN p.productCategories pc " +
               "WHERE pc.category.categoryId = :categoryId " +
               "AND p.status = true")
        List<Product> findByCategoryId(@Param("categoryId") Long categoryId, Pageable pageable);
        
        
        @Query("SELECT COUNT(DISTINCT p) FROM Product p " +
               "JOIN p.productCategories pc " +
               "WHERE pc.category.categoryId = :categoryId " +
               "AND p.status = true")
        long countByCategoryId(@Param("categoryId") Long categoryId);
        
        // Tìm tất cả sản phẩm sử dụng một chất liệu cụ thể
        List<Product> findByMaterial_MaterialId(Long materialId);
}