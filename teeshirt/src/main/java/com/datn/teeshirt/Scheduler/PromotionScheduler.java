package com.datn.teeshirt.Scheduler;

import com.datn.teeshirt.Entity.Promotion;
import com.datn.teeshirt.Entity.Coupon;
import com.datn.teeshirt.Repository.PromotionRepository;
import com.datn.teeshirt.Repository.CouponRepository;
import com.datn.teeshirt.Service.PromotionService;
import com.datn.teeshirt.Service.CouponService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.logging.Logger;

/**
 * Scheduled task để tự động tắt kích hoạt promotion và coupon hết hạn
 */
@Component
public class PromotionScheduler {
    
    private static final Logger logger = Logger.getLogger(PromotionScheduler.class.getName());
    
    @Autowired
    private PromotionRepository promotionRepository;
    
    @Autowired
    private CouponRepository couponRepository;
    
    @Autowired
    private PromotionService promotionService;
    
    @Autowired
    private CouponService couponService;
    
    /**
     * Chạy mỗi phút để kiểm tra và tắt kích hoạt promotion hết hạn
     */
    @Scheduled(fixedRate = 60000) // 60000ms = 1 phút
    @Transactional
    public void deactivateExpiredPromotions() {
        try {
            LocalDateTime now = LocalDateTime.now();
            
            // Tìm tất cả promotion đang active và đã hết hạn
            List<Promotion> expiredPromotions = promotionRepository.findByIsActiveTrueAndEndDateBefore(now);
            
            if (!expiredPromotions.isEmpty()) {
                logger.info("=== DEACTIVATING EXPIRED PROMOTIONS ===");
                logger.info("Found " + expiredPromotions.size() + " expired promotions");
                
                for (Promotion promotion : expiredPromotions) {
                    try {
                        // Tắt kích hoạt promotion
                        promotion.setIsActive(false);
                        promotionRepository.save(promotion);
                        
                        // Reset giá discount cho các variant
                        promotionService.resetDiscountPricesForExpiredPromotion(promotion.getPromotionId());
                        
                        logger.info("Deactivated promotion: " + promotion.getName() + " (ID: " + promotion.getPromotionId() + ")");
                        
                    } catch (Exception e) {
                        logger.severe("Error deactivating promotion " + promotion.getPromotionId() + ": " + e.getMessage());
                    }
                }
                
                logger.info("=== COMPLETED DEACTIVATING EXPIRED PROMOTIONS ===");
            }
            
        } catch (Exception e) {
            logger.severe("Error in deactivateExpiredPromotions: " + e.getMessage());
        }
    }
    
    /**
     * Chạy mỗi phút để kiểm tra và tắt kích hoạt coupon hết hạn
     */
    @Scheduled(fixedRate = 60000) // 60000ms = 1 phút
    @Transactional
    public void deactivateExpiredCoupons() {
        try {
            LocalDateTime now = LocalDateTime.now();
            
            // Tìm tất cả coupon đang active và đã hết hạn
            List<Coupon> expiredCoupons = couponRepository.findByIsActiveTrueAndEndDateBefore(now);
            
            if (!expiredCoupons.isEmpty()) {
                logger.info("=== DEACTIVATING EXPIRED COUPONS ===");
                logger.info("Found " + expiredCoupons.size() + " expired coupons");
                
                for (Coupon coupon : expiredCoupons) {
                    try {
                        // Tắt kích hoạt coupon
                        coupon.setIsActive(false);
                        couponRepository.save(coupon);
                        
                        logger.info("Deactivated coupon: " + coupon.getCode() + " (ID: " + coupon.getCouponId() + ")");
                        
                    } catch (Exception e) {
                        logger.severe("Error deactivating coupon " + coupon.getCouponId() + ": " + e.getMessage());
                    }
                }
                
                logger.info("=== COMPLETED DEACTIVATING EXPIRED COUPONS ===");
            }
            
        } catch (Exception e) {
            logger.severe("Error in deactivateExpiredCoupons: " + e.getMessage());
        }
    }
    
    /**
     * Chạy mỗi giờ để log thống kê promotion và coupon
     */
    @Scheduled(fixedRate = 3600000) // 3600000ms = 1 giờ
    public void logPromotionStatistics() {
        try {
            LocalDateTime now = LocalDateTime.now();
            
            // Đếm promotion active
            long activePromotions = promotionRepository.countByIsActiveTrue();
            long totalPromotions = promotionRepository.count();
            
            // Đếm coupon active
            long activeCoupons = couponRepository.countByIsActiveTrue();
            long totalCoupons = couponRepository.count();
            
            // Đếm promotion sắp hết hạn (trong vòng 24h)
            LocalDateTime tomorrow = now.plusDays(1);
            long expiringSoonPromotions = promotionRepository.countByIsActiveTrueAndEndDateBetween(now, tomorrow);
            
            // Đếm coupon sắp hết hạn (trong vòng 24h)
            long expiringSoonCoupons = couponRepository.countByIsActiveTrueAndEndDateBetween(now, tomorrow);
            
            logger.info("=== PROMOTION & COUPON STATISTICS ===");
            logger.info("Time: " + now.format(java.time.format.DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm:ss")));
            logger.info("Active Promotions: " + activePromotions + "/" + totalPromotions);
            logger.info("Active Coupons: " + activeCoupons + "/" + totalCoupons);
            logger.info("Promotions expiring in 24h: " + expiringSoonPromotions);
            logger.info("Coupons expiring in 24h: " + expiringSoonCoupons);
            logger.info("=====================================");
            
        } catch (Exception e) {
            logger.severe("Error in logPromotionStatistics: " + e.getMessage());
        }
    }
}
