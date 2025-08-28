package com.datn.teeshirt.Repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.datn.teeshirt.Entity.PromotionCategory;

import jakarta.transaction.Transactional;

@Repository
public interface PromotionCategoryRepository extends JpaRepository<PromotionCategory, Long> {
    
    // Tìm tất cả promotion categories theo promotion ID
    List<PromotionCategory> findByPromotion_PromotionId(Long promotionId);
    
    // Tìm tất cả promotion categories theo category ID
    List<PromotionCategory> findByCategory_CategoryId(Long categoryId);
    
    // Xóa tất cả promotion categories theo promotion ID
    @Modifying
    @Transactional
    @Query("DELETE FROM PromotionCategory pc WHERE pc.promotion.promotionId = :promotionId")
    void deleteByPromotionId(@Param("promotionId") Long promotionId);
    
    // Xóa tất cả promotion categories theo category ID
    @Modifying
    @Transactional
    @Query("DELETE FROM PromotionCategory pc WHERE pc.category.categoryId = :categoryId")
    void deleteByCategoryId(@Param("categoryId") Long categoryId);
    
    // Kiểm tra xem có promotion nào đang áp dụng cho category này không
    boolean existsByCategory_CategoryId(Long categoryId);
    
    // Tìm tất cả promotion categories theo danh sách category IDs
    List<PromotionCategory> findByCategory_CategoryIdIn(List<Long> categoryIds);
}
