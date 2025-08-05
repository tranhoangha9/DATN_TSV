package com.datn.teeshirt.Repository;

import com.datn.teeshirt.Entity.Order;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface OrderRepository extends JpaRepository<Order, Long> {
    
    @Query("SELECT o FROM Order o WHERE o.customer.customerId = :customerId ORDER BY o.createdAt DESC")
    List<Order> findByCustomerCustomerId(@Param("customerId") Long customerId);
    
    Page<Order> findByStatus(String status, Pageable pageable);
    
    @Query("SELECT o FROM Order o " +
           "WHERE (:orderId IS NOT NULL AND o.orderId = :orderId) OR " +
           "(o.shippingAddress IS NOT NULL AND o.shippingAddress.name LIKE %:keyword%) OR " +
           "o.status LIKE %:keyword% " +
           "ORDER BY o.createdAt DESC")
    Page<Order> searchOrders(@Param("keyword") String keyword, @Param("orderId") Long orderId, Pageable pageable);
    
    @Query("SELECT o FROM Order o ORDER BY o.createdAt DESC")
    Page<Order> findAllOrderByCreatedAtDesc(Pageable pageable);
    
    @Query("SELECT o FROM Order o WHERE o.status = :status ORDER BY o.createdAt DESC")
    Page<Order> findByStatusOrderByCreatedAtDesc(@Param("status") String status, Pageable pageable);
    
    @Query("SELECT COUNT(o) FROM Order o WHERE o.status = :status")
    Long countByStatus(@Param("status") String status);
    
    @Query("SELECT o FROM Order o WHERE o.orderType = :orderType ORDER BY o.createdAt DESC")
    Page<Order> findByOrderTypeOrderByCreatedAtDesc(@Param("orderType") String orderType, Pageable pageable);
    
    @Query("SELECT o FROM Order o WHERE CAST(o.createdAt AS date) = :createdDate ORDER BY o.createdAt DESC")
    Page<Order> findByCreatedDateOrderByCreatedAtDesc(@Param("createdDate") LocalDate createdDate, Pageable pageable);
    
    // Method để đếm số đơn hàng của customer với coupon
    @Query("SELECT COUNT(o) FROM Order o WHERE o.customer.customerId = :customerId AND o.coupon.couponId = :couponId")
    Long countByCustomerCustomerIdAndCouponCouponId(@Param("customerId") Long customerId, @Param("couponId") Long couponId);
    
    // Dashboard methods
    @Query("SELECT COALESCE(SUM(o.finalAmount), 0) FROM Order o WHERE o.createdAt BETWEEN :startDate AND :endDate")
    BigDecimal calculateTotalRevenue(@Param("startDate") LocalDateTime startDate, @Param("endDate") LocalDateTime endDate);
    
    @Query("SELECT COALESCE(SUM(o.finalAmount), 0) FROM Order o WHERE o.orderType = :orderType AND o.createdAt BETWEEN :startDate AND :endDate")
    BigDecimal calculateRevenueByType(@Param("orderType") String orderType, @Param("startDate") LocalDateTime startDate, @Param("endDate") LocalDateTime endDate);
    
    @Query("SELECT COUNT(o) FROM Order o WHERE o.createdAt BETWEEN :startDate AND :endDate")
    Long countByDateRange(@Param("startDate") LocalDateTime startDate, @Param("endDate") LocalDateTime endDate);
    
    @Query("SELECT COUNT(o) FROM Order o WHERE o.orderType = :orderType AND o.createdAt BETWEEN :startDate AND :endDate")
    Long countByTypeAndDateRange(@Param("orderType") String orderType, @Param("startDate") LocalDateTime startDate, @Param("endDate") LocalDateTime endDate);
    
    @Query("SELECT COUNT(o) FROM Order o WHERE o.status = :status AND o.createdAt BETWEEN :startDate AND :endDate")
    Long countByStatusAndDateRange(@Param("status") String status, @Param("startDate") LocalDateTime startDate, @Param("endDate") LocalDateTime endDate);
    
    @Query("SELECT o FROM Order o ORDER BY o.createdAt DESC")
    List<Order> findRecentOrders(@Param("limit") int limit);
}
