package com.datn.teeshirt.Controller.Admin;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.datn.teeshirt.Controller.ResponseObject;
import com.datn.teeshirt.DTO.AuthRequestDTO;
import com.datn.teeshirt.DTO.EmployeeDTO;
import com.datn.teeshirt.Service.AdminAuthService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/admin/api/auth")
public class AdminAuthController {

    @Autowired
    private AdminAuthService adminAuthService;

    @PostMapping("/login")
    public ResponseEntity<EmployeeDTO> login(@Valid @RequestBody AuthRequestDTO authRequestDTO) {
        EmployeeDTO employeeDTO = adminAuthService.login(authRequestDTO);
        return ResponseEntity.ok(employeeDTO);
    }

    @GetMapping("/me")
    public ResponseEntity<?> getCurrentAdmin() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || auth.getPrincipal().equals("anonymousUser")) {
            return ResponseEntity.ok(new AdminLoginStatusResponse(false, null, null));
        }
        // Trả về trạng thái đăng nhập và thông tin admin
        return ResponseEntity.ok(new AdminLoginStatusResponse(true, auth.getName(), auth.getAuthorities()));
    }

    // Inner class trả về trạng thái đăng nhập và thông tin admin
    public static class AdminLoginStatusResponse {
        public boolean isLoggedIn;
        public String username;
        public Object roles;

        public AdminLoginStatusResponse(boolean isLoggedIn, String username, Object roles) {
            this.isLoggedIn = isLoggedIn;
            this.username = username;
            this.roles = roles;
        }
    }
} 