package com.datn.teeshirt.Repository;

import com.datn.teeshirt.Entity.Coupon;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface CouponRepository extends JpaRepository<Coupon, Long> {
    Optional<Coupon> findByCode(String code);
    List<Coupon> findByCodeContainingIgnoreCase(String code);
    
    /**
     * Tìm coupon đang active và đã hết hạn
     */
    List<Coupon> findByIsActiveTrueAndEndDateBefore(java.time.LocalDateTime now);
    
    /**
     * Đếm coupon đang active
     */
    long countByIsActiveTrue();
    
    /**
     * Đếm coupon đang active và sắp hết hạn trong khoảng thời gian
     */
    long countByIsActiveTrueAndEndDateBetween(java.time.LocalDateTime startDate, java.time.LocalDateTime endDate);
} 