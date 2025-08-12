package com.datn.teeshirt.Service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.datn.teeshirt.DTO.AuthRequestDTO;
import com.datn.teeshirt.DTO.EmployeeDTO;
import com.datn.teeshirt.Entity.Employee;
import com.datn.teeshirt.Repository.EmployeeRepository;

@Service
public class AdminAuthService {

    @Autowired
    private EmployeeRepository employeeRepository;

    public EmployeeDTO login(AuthRequestDTO authRequestDTO) {
        Employee employee = employeeRepository.findByEmail(authRequestDTO.getEmail())
                .orElseThrow(() -> new RuntimeException("Email hoặc mật khẩu không đúng"));
        
        // Kiểm tra mật khẩu
        if (!employee.getPassword().equals(authRequestDTO.getPassword())) {
            throw new RuntimeException("Email hoặc mật khẩu không đúng");
        }
        
        return EmployeeDTO.builder()
                .employeeId(employee.getEmployeeId())
                .fullName(employee.getFullName())
                .email(employee.getEmail())
                .phoneNumber(employee.getPhoneNumber())
                .role(employee.getRole())
                .build();
    }
} 