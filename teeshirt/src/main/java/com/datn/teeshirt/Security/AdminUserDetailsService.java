package com.datn.teeshirt.Security;

import java.util.Collections;
import java.util.Optional;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

import com.datn.teeshirt.Entity.Employee;
import com.datn.teeshirt.Repository.EmployeeRepository;

@Service("adminUserDetailsService")
public class AdminUserDetailsService implements UserDetailsService {

    @Autowired
    private EmployeeRepository employeeRepository;

    @Override
    public UserDetails loadUserByUsername(String email) throws UsernameNotFoundException {
        try {
            // Sử dụng repository trực tiếp thay vì service để tránh circular dependency
            Optional<Employee> employeeOpt = employeeRepository.findByEmailAndStatusActive(email);
            if (employeeOpt.isPresent()) {
                Employee employee = employeeOpt.get();
                String role = employee.getRole() ? "ROLE_ADMIN" : "ROLE_STAFF";
                return new User(
                        employee.getEmail(),
                        employee.getPassword(),
                        Collections.singletonList(new org.springframework.security.core.authority.SimpleGrantedAuthority(role)));
            }
            throw new UsernameNotFoundException("Tài khoản không tồn tại: " + email);
        } catch (Exception e) {
            if (e instanceof UsernameNotFoundException) {
                throw e;
            }
            throw new UsernameNotFoundException("Tài khoản không tồn tại hoặc đã bị khóa: " + email);
        }
    }
} 