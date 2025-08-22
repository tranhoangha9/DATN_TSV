package com.datn.teeshirt.Repository;

import com.datn.teeshirt.Entity.OrderItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Repository
public interface OrderItemRepository extends JpaRepository<OrderItem, Long> {
    List<OrderItem> findByOrder_OrderId(Long orderId);
    List<OrderItem> findByVariant_VariantId(Long variantId);
    Optional<OrderItem> findByOrder_OrderIdAndVariant_VariantId(Long orderId, Long variantId);
    
    
    @Query("SELECT COALESCE(SUM(oi.quantity), 0) FROM OrderItem oi " +
           "WHERE oi.order.createdAt BETWEEN :startDate AND :endDate " +
           "AND oi.order.status IN ('confirmed', 'preparing', 'shipping', 'delivered') " +
           "AND oi.order.status NOT IN ('cancelled', 'returned')")
    Long countProductsSold(@Param("startDate") LocalDateTime startDate, @Param("endDate") LocalDateTime endDate);
    
    @Query("SELECT COALESCE(SUM(oi.quantity), 0) FROM OrderItem oi " +
           "WHERE oi.order.createdAt BETWEEN :startDate AND :endDate " +
           "AND oi.order.status IN ('confirmed', 'preparing', 'shipping', 'delivered') " +
           "AND oi.order.status NOT IN ('cancelled', 'returned')")
    Long countProductsSoldByDateRange(@Param("startDate") LocalDateTime startDate, @Param("endDate") LocalDateTime endDate);
    
    @Query("SELECT p.productId as productId, p.name as productName, SUM(oi.quantity) as totalSold, SUM(oi.quantity * oi.price) as totalRevenue " +
           "FROM OrderItem oi " +
           "JOIN oi.variant v " +
           "JOIN v.product p " +
           "WHERE oi.order.createdAt BETWEEN :startDate AND :endDate " +
           "AND oi.order.status IN ('confirmed', 'preparing', 'shipping', 'delivered') " +
           "AND oi.order.status NOT IN ('cancelled', 'returned') " +
           "GROUP BY p.productId, p.name " +
           "ORDER BY totalSold DESC " +
           "LIMIT :limit")
    List<Map<String, Object>> findTopProducts(@Param("startDate") LocalDateTime startDate, @Param("endDate") LocalDateTime endDate, @Param("limit") int limit);
    
    // Lấy variantId từ OrderItem bằng native query để tránh lỗi khi variant bị soft-deleted
    @Query(value = "SELECT variant_id FROM Order_Items WHERE order_item_id = :orderItemId", nativeQuery = true)
    Long findVariantIdByOrderItemId(@Param("orderItemId") Long orderItemId);
} 