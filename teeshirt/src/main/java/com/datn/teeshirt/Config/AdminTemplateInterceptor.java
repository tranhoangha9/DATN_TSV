package com.datn.teeshirt.Config;

import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;
import org.springframework.web.servlet.ModelAndView;

import com.datn.teeshirt.Utils.SecurityUtils;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

@Component
public class AdminTemplateInterceptor implements HandlerInterceptor {

    @Override
    public void postHandle(HttpServletRequest request, HttpServletResponse response, Object handler, ModelAndView modelAndView) throws Exception {
        // Chỉ xử lý cho các request admin và có view
        if (modelAndView != null && request.getRequestURI().startsWith("/admin")) {
            // Thêm thông tin user vào model
            modelAndView.addObject("isAdmin", SecurityUtils.isAdmin());
            modelAndView.addObject("isStaff", SecurityUtils.isStaff());
        }
    }
}
