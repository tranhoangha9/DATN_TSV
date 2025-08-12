package com.datn.teeshirt.Config;

import java.io.IOException;
import java.util.Collection;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.web.authentication.AuthenticationSuccessHandler;
import org.springframework.stereotype.Component;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

@Component
public class CustomAuthenticationSuccessHandler implements AuthenticationSuccessHandler {

    @Override
    public void onAuthenticationSuccess(HttpServletRequest request, HttpServletResponse response,
            Authentication authentication) throws IOException {
        Collection<? extends GrantedAuthority> authorities = authentication.getAuthorities();
        String redirectUrl = "error/error";

        for (GrantedAuthority authority : authorities) {
            String role = authority.getAuthority();
            if (role.equals("ROLE_CUSTOMER")) {
                redirectUrl = "/";
                break;
            } else if (role.equals("ROLE_ADMIN")) {
                // Admin chuyển đến trang admin dashboard
                redirectUrl = "/admin";
                break;
            } else if (role.equals("ROLE_STAFF")) {
                // Nhân viên chuyển đến trang counter-sale
                redirectUrl = "/admin/order/counter-sale";
                break;
            }
        }
        response.sendRedirect(redirectUrl);
    }
}