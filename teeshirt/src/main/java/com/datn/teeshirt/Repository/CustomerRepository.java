package com.datn.teeshirt.Repository;

import com.datn.teeshirt.Entity.Customer;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.Optional;

public interface CustomerRepository extends JpaRepository<Customer, Long> {
    boolean existsByEmail(String email);
    boolean existsByPhone(String phone);

    Optional<Customer> findByEmail(String email);
    
    
    @Query("SELECT COUNT(c) FROM Customer c WHERE c.createdAt BETWEEN :startDate AND :endDate")
    Long countNewCustomers(@Param("startDate") LocalDateTime startDate, @Param("endDate") LocalDateTime endDate);
    
    @Query("SELECT COUNT(DISTINCT c.customerId) FROM Customer c " +
           "JOIN c.orders o " +
           "WHERE o.createdAt BETWEEN :startDate AND :endDate " +
           "AND o.status IN ('confirmed', 'processing', 'shipping', 'completed') " +
           "AND o.status NOT IN ('cancelled', 'refunded')")
    Long countActiveCustomers(@Param("startDate") LocalDateTime startDate, @Param("endDate") LocalDateTime endDate);
}