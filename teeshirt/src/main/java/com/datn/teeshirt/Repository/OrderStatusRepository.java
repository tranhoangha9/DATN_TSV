package com.datn.teeshirt.Repository;

import com.datn.teeshirt.Entity.OrderStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface OrderStatusRepository extends JpaRepository<OrderStatus, Long> {
    
    List<OrderStatus> findByOrderOrderIdOrderByCreatedAtDesc(Long orderId);
    
    @Query("SELECT os FROM OrderStatus os WHERE os.order.orderId = :orderId ORDER BY os.createdAt DESC")
    List<OrderStatus> findStatusHistoryByOrderId(@Param("orderId") Long orderId);
    
    @Query("SELECT os FROM OrderStatus os WHERE os.order.orderId = :orderId AND os.statusName = :statusName ORDER BY os.createdAt DESC")
    List<OrderStatus> findByOrderIdAndStatusName(@Param("orderId") Long orderId, @Param("statusName") String statusName);
    
    @Query("SELECT os FROM OrderStatus os WHERE os.order.orderId = :orderId ORDER BY os.createdAt ASC")
    List<OrderStatus> findStatusHistoryByOrderIdAsc(@Param("orderId") Long orderId);
    
    @Query("SELECT os FROM OrderStatus os WHERE os.updatedBy = :updatedBy ORDER BY os.createdAt DESC")
    List<OrderStatus> findByUpdatedByOrderByCreatedAtDesc(@Param("updatedBy") String updatedBy);
    
    @Query("SELECT os FROM OrderStatus os WHERE os.isAutomatic = :isAutomatic ORDER BY os.createdAt DESC")
    List<OrderStatus> findByIsAutomaticOrderByCreatedAtDesc(@Param("isAutomatic") Boolean isAutomatic);
} 