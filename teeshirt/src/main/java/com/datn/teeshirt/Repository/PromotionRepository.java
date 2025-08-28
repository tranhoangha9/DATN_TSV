package com.datn.teeshirt.Repository;

import java.util.List;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import com.datn.teeshirt.Entity.Promotion;

public interface PromotionRepository extends JpaRepository<Promotion, Long> {
    @Override
    @EntityGraph(attributePaths = "promotionProducts")
    List<Promotion> findAll();

    @EntityGraph(attributePaths = "promotionProducts")
    List<Promotion> findByNameContainingIgnoreCase(String name);

    @EntityGraph(attributePaths = "promotionProducts")
    org.springframework.data.domain.Page<Promotion> findByNameContainingIgnoreCase(String name, org.springframework.data.domain.Pageable pageable);
    
    
    boolean existsByNameIgnoreCaseAndIsActiveTrue(String name);
    
    
    boolean existsByNameIgnoreCaseAndIsActiveTrueAndPromotionIdNot(String name, Long promotionId);
    
    
    long countByIsActiveTrue();
    
    /**
     * Tìm promotion đang active và đã hết hạn
     */
    List<Promotion> findByIsActiveTrueAndEndDateBefore(java.time.LocalDateTime now);
    
    /**
     * Đếm promotion đang active và sắp hết hạn trong khoảng thời gian
     */
    long countByIsActiveTrueAndEndDateBetween(java.time.LocalDateTime startDate, java.time.LocalDateTime endDate);
    
    /**
     * Xóa promotion bằng native query để tránh vấn đề Hibernate
     */
    @org.springframework.data.jpa.repository.Modifying
    @org.springframework.transaction.annotation.Transactional
    @org.springframework.data.jpa.repository.Query(value = "DELETE FROM promotions WHERE promotion_id = :promotionId", nativeQuery = true)
    void deletePromotionById(@org.springframework.data.repository.query.Param("promotionId") Long promotionId);
} 
