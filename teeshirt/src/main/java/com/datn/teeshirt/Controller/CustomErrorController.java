package com.datn.teeshirt.Controller;

import org.springframework.boot.web.servlet.error.ErrorController;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.RequestMapping;

import jakarta.servlet.http.HttpServletRequest;

@Controller
public class CustomErrorController implements ErrorController {

    @RequestMapping("/error")
    public String handleError(HttpServletRequest request, Model model) {
        // Kiểm tra tham số từ URL trước
        String errorCode = request.getParameter("code");
        String errorMessage = request.getParameter("message");
        
        if (errorCode != null && errorMessage != null) {
            // Xử lý lỗi từ tham số URL (ví dụ: từ accessDeniedHandler)
            int statusCode = Integer.parseInt(errorCode);
            model.addAttribute("errorCode", statusCode);
            model.addAttribute("errorTitle", getErrorTitle(statusCode));
            model.addAttribute("errorMessage", errorMessage);
            model.addAttribute("isAdminError", isAdminRequest(request));
            return "error";
        }
        
        // Xử lý lỗi từ Spring Boot
        Object status = request.getAttribute("javax.servlet.error.status_code");
        Object message = request.getAttribute("javax.servlet.error.message");
        Object exception = request.getAttribute("javax.servlet.error.exception");
        
        if (status != null) {
            int statusCode = Integer.parseInt(status.toString());
            model.addAttribute("errorCode", statusCode);
            model.addAttribute("errorTitle", getErrorTitle(statusCode));
            model.addAttribute("errorMessage", getErrorMessage(statusCode));
            model.addAttribute("isAdminError", isAdminRequest(request));
        } else {
            model.addAttribute("errorCode", 500);
            model.addAttribute("errorTitle", "Lỗi");
            model.addAttribute("errorMessage", "Đã xảy ra lỗi không xác định.");
            model.addAttribute("isAdminError", isAdminRequest(request));
        }
        
        if (exception != null) {
            System.err.println("Error occurred: " + exception.toString());
        }
        
        return "error";
    }
    
    private String getErrorTitle(int statusCode) {
        switch (statusCode) {
            case 404:
                return "Không tìm thấy trang";
            case 403:
                return "Truy cập bị từ chối";
            case 401:
                return "Chưa đăng nhập";
            case 500:
                return "Lỗi máy chủ";
            default:
                return "Lỗi";
        }
    }
    
    private String getErrorMessage(int statusCode) {
        switch (statusCode) {
            case 404:
                return "Trang bạn đang tìm kiếm không tồn tại.";
            case 403:
                return "Bạn không có quyền truy cập trang này.";
            case 401:
                return "Vui lòng đăng nhập để truy cập trang này.";
            case 500:
                return "Đã xảy ra lỗi trong quá trình xử lý yêu cầu.";
            default:
                return "Đã xảy ra lỗi không xác định.";
        }
    }
    
    private boolean isAdminRequest(HttpServletRequest request) {
        String requestURI = request.getRequestURI();
        return requestURI.startsWith("/admin");
    }
}
