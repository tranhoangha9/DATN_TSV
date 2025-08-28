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
import java.util.Optional;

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

    @Query("SELECT o FROM Order o " +
           "WHERE (:orderId IS NOT NULL AND o.orderId = :orderId) OR " +
           "(o.shippingAddress IS NOT NULL AND o.shippingAddress.name LIKE %:keyword%) OR " +
           "o.status LIKE %:keyword% " +
           "AND (:status IS NULL OR :status = '' OR o.status = :status) " +
           "AND (:orderType IS NULL OR :orderType = '' OR o.orderType = :orderType) " +
           "AND (:createdDate IS NULL OR CAST(o.createdAt AS date) = :createdDate) " +
           "ORDER BY o.createdAt DESC")
    Page<Order> searchOrdersWithFilters(@Param("keyword") String keyword, @Param("orderId") Long orderId, 
                                       @Param("status") String status, @Param("orderType") String orderType, 
                                       @Param("createdDate") LocalDate createdDate, Pageable pageable);

    @Query("SELECT o FROM Order o " +
           "WHERE (:status IS NULL OR :status = '' OR o.status = :status) " +
           "AND (:orderType IS NULL OR :orderType = '' OR o.orderType = :orderType) " +
           "AND (:createdDate IS NULL OR CAST(o.createdAt AS date) = :createdDate) " +
           "ORDER BY o.createdAt DESC")
    Page<Order> findOrdersWithFilters(@Param("status") String status, @Param("orderType") String orderType, 
                                     @Param("createdDate") LocalDate createdDate, Pageable pageable);
    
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
    
    
    @Query("SELECT COUNT(o) FROM Order o WHERE o.customer.customerId = :customerId AND o.coupon.couponId = :couponId")
    Long countByCustomerCustomerIdAndCouponCouponId(@Param("customerId") Long customerId, @Param("couponId") Long couponId);
    
    
    @Query("SELECT COALESCE(SUM(o.finalAmount), 0) FROM Order o " +
           "WHERE o.createdAt BETWEEN :startDate AND :endDate " +
           "AND o.status = 'delivered' " +
           "AND o.status NOT IN ('cancelled', 'returned')")
    BigDecimal calculateTotalRevenue(@Param("startDate") LocalDateTime startDate, @Param("endDate") LocalDateTime endDate);
    
    @Query("SELECT COALESCE(SUM(o.finalAmount), 0) FROM Order o " +
           "WHERE o.orderType = :orderType " +
           "AND o.createdAt BETWEEN :startDate AND :endDate " +
           "AND o.status = 'delivered' " +
           "AND o.status NOT IN ('cancelled', 'returned')")
    BigDecimal calculateRevenueByType(@Param("orderType") String orderType, @Param("startDate") LocalDateTime startDate, @Param("endDate") LocalDateTime endDate);
    
    @Query("SELECT COUNT(o) FROM Order o WHERE o.createdAt BETWEEN :startDate AND :endDate " +
           "AND o.status = 'delivered' " +
           "AND o.status NOT IN ('cancelled', 'returned')")
    Long countByDateRange(@Param("startDate") LocalDateTime startDate, @Param("endDate") LocalDateTime endDate);
    
    @Query("SELECT COUNT(o) FROM Order o WHERE o.orderType = :orderType AND o.createdAt BETWEEN :startDate AND :endDate " +
           "AND o.status = 'delivered' " +
           "AND o.status NOT IN ('cancelled', 'returned')")
    Long countByTypeAndDateRange(@Param("orderType") String orderType, @Param("startDate") LocalDateTime startDate, @Param("endDate") LocalDateTime endDate);
    
    @Query("SELECT COUNT(o) FROM Order o WHERE o.status = :status AND o.createdAt BETWEEN :startDate AND :endDate")
    Long countByStatusAndDateRange(@Param("status") String status, @Param("startDate") LocalDateTime startDate, @Param("endDate") LocalDateTime endDate);
    
    @Query("SELECT o FROM Order o ORDER BY o.createdAt DESC")
    List<Order> findRecentOrders(@Param("limit") int limit);
    
    
    @Query("SELECT o.status as status, COUNT(o) as count FROM Order o " +
           "WHERE o.createdAt BETWEEN :startDate AND :endDate " +
           "GROUP BY o.status")
    List<Object[]> getOrderStatusDistribution(@Param("startDate") LocalDateTime startDate, @Param("endDate") LocalDateTime endDate);
    
    
    @Query("SELECT o.status as status, COALESCE(SUM(o.finalAmount), 0) as revenue FROM Order o " +
           "WHERE o.createdAt BETWEEN :startDate AND :endDate " +
           "AND o.status = 'delivered' " +
           "AND o.status NOT IN ('cancelled', 'returned') " +
           "GROUP BY o.status")
    List<Object[]> getRevenueByStatus(@Param("startDate") LocalDateTime startDate, @Param("endDate") LocalDateTime endDate);
    
    
    
    
    @Query("SELECT o FROM Order o WHERE o.status = 'pending' AND o.createdAt < :cutoff")
    List<Order> findPendingOrdersOlderThan(@Param("cutoff") LocalDateTime cutoff);
    
    
    @Query("SELECT o FROM Order o WHERE o.status = 'delivered' AND o.note LIKE '%RETURN_DEADLINE:%' AND o.note NOT LIKE '%CAN_RETURN:false%'")
    List<Order> findOrdersWithActiveReturnWindow();
    
    
    @Query("SELECT o FROM Order o WHERE o.status = 'delivery_failed' AND o.updatedAt > :since")
    List<Order> findRecentDeliveryFailures(@Param("since") LocalDateTime since);
    
    
    @Query("SELECT o FROM Order o LEFT JOIN FETCH o.payments WHERE o.orderId = :orderId")
    Optional<Order> findByIdWithPayments(@Param("orderId") Long orderId);
    
    
    @Query("SELECT o FROM Order o WHERE " +
           "(o.status = 'pending' AND o.createdAt < :pendingCutoff) OR " +
           "o.status = 'delivery_failed' OR " +
           "o.status = 'return_requested'")
    List<Order> findOrdersRequiringAttention(@Param("pendingCutoff") LocalDateTime pendingCutoff);
    
    
    @Query("SELECT o FROM Order o WHERE o.customer.customerId = :customerId " +
           "AND (:status IS NULL OR o.status = :status) " +
           "AND (:search IS NULL OR CAST(o.orderId AS string) LIKE %:search%) " +
           "AND (:dateFrom IS NULL OR o.createdAt >= :dateFrom) " +
           "AND (:dateTo IS NULL OR o.createdAt <= :dateTo) " +
           "ORDER BY o.createdAt DESC")
    Page<Order> findByCustomerIdWithFilters(
        @Param("customerId") Long customerId,
        @Param("status") String status,
        @Param("search") String search,
        @Param("dateFrom") LocalDateTime dateFrom,
        @Param("dateTo") LocalDateTime dateTo,
        Pageable pageable
    );
    
}
