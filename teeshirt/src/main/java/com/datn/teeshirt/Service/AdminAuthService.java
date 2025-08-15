package com.datn.teeshirt.Service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.datn.teeshirt.DTO.AuthRequestDTO;
import com.datn.teeshirt.DTO.EmployeeDTO;
import com.datn.teeshirt.Entity.Employee;
import com.datn.teeshirt.Repository.EmployeeRepository;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.core.userdetails.UsernameNotFoundException;

@Service
public class AdminAuthService {

    @Autowired
    private EmployeeRepository employeeRepository;
    
    // Không cần EmployeeService nữa để tránh circular dependency

    public EmployeeDTO login(AuthRequestDTO authRequestDTO) {
        Employee employee = employeeRepository.findByEmail(authRequestDTO.getEmail())
                .orElseThrow(() -> new UsernameNotFoundException("Tài khoản không tồn tại"));
        
        // Kiểm tra mật khẩu
        if (!employee.getPassword().equals(authRequestDTO.getPassword())) {
            throw new BadCredentialsException("Email hoặc mật khẩu không đúng");
        }
        
        // Kiểm tra trạng thái tài khoản trực tiếp từ entity
        if (!"active".equals(employee.getStatus())) {
            throw new RuntimeException("Tài khoản đã bị khóa hoặc không hoạt động. Vui lòng liên hệ quản trị viên.");
        }
        
        return EmployeeDTO.builder()
                .employeeId(employee.getEmployeeId())
                .fullName(employee.getFullName())
                .email(employee.getEmail())
                .phoneNumber(employee.getPhoneNumber())
                .role(employee.getRole())
                .status(employee.getStatus())
                .build();
    }
} 