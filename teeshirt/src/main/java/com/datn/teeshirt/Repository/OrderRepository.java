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
    
    // Dashboard methods - Cập nhật để chỉ tính đơn hàng đã được xác nhận thanh toán
    @Query("SELECT COALESCE(SUM(o.finalAmount), 0) FROM Order o " +
           "WHERE o.createdAt BETWEEN :startDate AND :endDate " +
           "AND o.status IN ('confirmed', 'processing', 'shipping', 'completed') " +
           "AND o.status NOT IN ('cancelled', 'refunded')")
    BigDecimal calculateTotalRevenue(@Param("startDate") LocalDateTime startDate, @Param("endDate") LocalDateTime endDate);
    
    @Query("SELECT COALESCE(SUM(o.finalAmount), 0) FROM Order o " +
           "WHERE o.orderType = :orderType " +
           "AND o.createdAt BETWEEN :startDate AND :endDate " +
           "AND o.status IN ('confirmed', 'processing', 'shipping', 'completed') " +
           "AND o.status NOT IN ('cancelled', 'refunded')")
    BigDecimal calculateRevenueByType(@Param("orderType") String orderType, @Param("startDate") LocalDateTime startDate, @Param("endDate") LocalDateTime endDate);
    
    @Query("SELECT COUNT(o) FROM Order o WHERE o.createdAt BETWEEN :startDate AND :endDate")
    Long countByDateRange(@Param("startDate") LocalDateTime startDate, @Param("endDate") LocalDateTime endDate);
    
    @Query("SELECT COUNT(o) FROM Order o WHERE o.orderType = :orderType AND o.createdAt BETWEEN :startDate AND :endDate")
    Long countByTypeAndDateRange(@Param("orderType") String orderType, @Param("startDate") LocalDateTime startDate, @Param("endDate") LocalDateTime endDate);
    
    @Query("SELECT COUNT(o) FROM Order o WHERE o.status = :status AND o.createdAt BETWEEN :startDate AND :endDate")
    Long countByStatusAndDateRange(@Param("status") String status, @Param("startDate") LocalDateTime startDate, @Param("endDate") LocalDateTime endDate);
    
    @Query("SELECT o FROM Order o ORDER BY o.createdAt DESC")
    List<Order> findRecentOrders(@Param("limit") int limit);
    
    // Thêm method để lấy phân bố trạng thái đơn hàng
    @Query("SELECT o.status as status, COUNT(o) as count FROM Order o " +
           "WHERE o.createdAt BETWEEN :startDate AND :endDate " +
           "GROUP BY o.status")
    List<Object[]> getOrderStatusDistribution(@Param("startDate") LocalDateTime startDate, @Param("endDate") LocalDateTime endDate);
    
    // Thêm method để lấy doanh thu theo trạng thái
    @Query("SELECT o.status as status, COALESCE(SUM(o.finalAmount), 0) as revenue FROM Order o " +
           "WHERE o.createdAt BETWEEN :startDate AND :endDate " +
           "AND o.status IN ('confirmed', 'processing', 'shipping', 'completed') " +
           "GROUP BY o.status")
    List<Object[]> getRevenueByStatus(@Param("startDate") LocalDateTime startDate, @Param("endDate") LocalDateTime endDate);
    
    // === NEW WORKFLOW QUERIES ===
    
    // Đơn hàng pending quá lâu (để auto-cancel)
    @Query("SELECT o FROM Order o WHERE o.status = 'pending' AND o.createdAt < :cutoff")
    List<Order> findPendingOrdersOlderThan(@Param("cutoff") LocalDateTime cutoff);
    
    // Đơn hàng delivered có thể return
    @Query("SELECT o FROM Order o WHERE o.status = 'delivered' AND o.note LIKE '%RETURN_DEADLINE:%' AND o.note NOT LIKE '%CAN_RETURN:false%'")
    List<Order> findOrdersWithActiveReturnWindow();
    
    // Đơn hàng giao thất bại gần đây  
    @Query("SELECT o FROM Order o WHERE o.status = 'delivery_failed' AND o.updatedAt > :since")
    List<Order> findRecentDeliveryFailures(@Param("since") LocalDateTime since);
    
    // Method để lấy Order với Payments được fetch
    @Query("SELECT o FROM Order o LEFT JOIN FETCH o.payments WHERE o.orderId = :orderId")
    Optional<Order> findByIdWithPayments(@Param("orderId") Long orderId);
    
    // Đơn hàng cần attention (pending lâu, delivery failed, return requested)
    @Query("SELECT o FROM Order o WHERE " +
           "(o.status = 'pending' AND o.createdAt < :pendingCutoff) OR " +
           "o.status = 'delivery_failed' OR " +
           "o.status = 'return_requested'")
    List<Order> findOrdersRequiringAttention(@Param("pendingCutoff") LocalDateTime pendingCutoff);
    
    // Customer orders với filters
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
