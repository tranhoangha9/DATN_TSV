package com.datn.teeshirt.Config;

import java.io.IOException;

import org.springframework.security.core.AuthenticationException;
import org.springframework.security.web.authentication.AuthenticationFailureHandler;
import org.springframework.stereotype.Component;

import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

@Component
public class CustomAuthenticationFailureHandler implements AuthenticationFailureHandler {

    @Override
    public void onAuthenticationFailure(HttpServletRequest request, HttpServletResponse response,
            AuthenticationException exception) throws IOException, ServletException {
        
        String errorMessage = "Email hoặc mật khẩu không đúng";
        
        // Đơn giản hóa thông báo lỗi để tránh vấn đề
        if (exception.getMessage() != null) {
            if (exception.getMessage().contains("Tài khoản đã bị khóa")) {
                errorMessage = "Tài khoản đã bị khóa hoặc không hoạt động. Vui lòng liên hệ quản trị viên.";
            } else if (exception.getMessage().contains("Tài khoản không tồn tại")) {
                errorMessage = "Tài khoản không tồn tại";
            }
        }
        
        // Sử dụng session để tránh redirect loop
        request.getSession().setAttribute("loginError", errorMessage);
        response.sendRedirect("/admin/login?error=true");
    }
}
