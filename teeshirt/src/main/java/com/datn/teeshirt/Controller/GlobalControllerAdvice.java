package com.datn.teeshirt.Controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.ControllerAdvice;
import org.springframework.web.bind.annotation.ModelAttribute;

import com.datn.teeshirt.Security.CustomUserDetailsService;

@ControllerAdvice
public class GlobalControllerAdvice {
    @Autowired
    CustomUserDetailsService userDetailsService;

    @ModelAttribute
    public void addUserInfoToModel(Model model) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        
        if (auth == null || !auth.isAuthenticated() || auth.getPrincipal().equals("anonymousUser")) {
            return;
        }

        
        boolean isCustomer = auth.getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                .anyMatch(role -> role.equals("ROLE_CUSTOMER"));
        if (!isCustomer) {
            
            boolean isAdmin = auth.getAuthorities().stream()
                    .map(GrantedAuthority::getAuthority)
                    .anyMatch(role -> role.equals("ROLE_ADMIN"));
            
            model.addAttribute("userName", userDetailsService.getEmployeeInfo().getFullName());
            model.addAttribute("userRole", isAdmin ? "Quản Lý" : "Nhân Viên");
            model.addAttribute("isAdmin", isAdmin);
            model.addAttribute("isStaff", !isAdmin);
        }
    }
}
