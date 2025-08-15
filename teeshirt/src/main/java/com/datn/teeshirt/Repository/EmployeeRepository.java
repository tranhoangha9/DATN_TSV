package com.datn.teeshirt.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.datn.teeshirt.Entity.Employee;

public interface EmployeeRepository extends JpaRepository<Employee, Long>, JpaSpecificationExecutor<Employee> {
    Optional<Employee> findByEmail(String email);

    
    @Query("SELECT e FROM Employee e")
    List<Employee> findAllEmployees();

    
    Employee findByCitizenId(String citizenId);

    
    @Query("SELECT e FROM Employee e WHERE " +
            "LOWER(e.fullName) LIKE LOWER(CONCAT('%', :searchTerm, '%')) OR " +
            "e.phoneNumber LIKE CONCAT('%', :searchTerm, '%') OR " +
            "e.citizenId LIKE CONCAT('%', :searchTerm, '%')")
    List<Employee> searchEmployees(@Param("searchTerm") String searchTerm);

    
    List<Employee> findByStatus(String status);

    
    @Query("SELECT e FROM Employee e WHERE e.birthday BETWEEN :startDate AND :endDate")
    List<Employee> findByBirthdayBetween(@Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate);

    Employee findByPhoneNumber(String phoneNumber);
    
    /**
     * Tìm employee theo email và chỉ trả về nếu status = 'active'
     */
    @Query("SELECT e FROM Employee e WHERE e.email = :email AND e.status = 'active'")
    Optional<Employee> findByEmailAndStatusActive(@Param("email") String email);
}