package com.datn.teeshirt.Controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.web.bind.annotation.ControllerAdvice;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;

import com.datn.teeshirt.Exception.BusinessException;
import com.datn.teeshirt.Exception.ValidationException;
import com.datn.teeshirt.Controller.ResponseObject;

import jakarta.servlet.http.HttpServletRequest;

@ControllerAdvice
@org.springframework.web.bind.annotation.RestControllerAdvice
public class GlobalExceptionHandler {

    /**
     * Xử lý BadCredentialsException (sai mật khẩu)
     */
    @ExceptionHandler(BadCredentialsException.class)
    public String handleBadCredentialsException(BadCredentialsException e, 
                                             HttpServletRequest request, 
                                             RedirectAttributes redirectAttributes) {
        
        // Đơn giản hóa: luôn redirect về admin login
        request.getSession().setAttribute("loginError", "Email hoặc mật khẩu không đúng");
        return "redirect:/admin/login?error=true";
    }

    /**
     * Xử lý UsernameNotFoundException (tài khoản không tồn tại)
     */
    @ExceptionHandler(UsernameNotFoundException.class)
    public String handleUsernameNotFoundException(UsernameNotFoundException e, 
                                               HttpServletRequest request, 
                                               RedirectAttributes redirectAttributes) {
        
        // Đơn giản hóa: luôn redirect về admin login
        request.getSession().setAttribute("loginError", "Tài khoản không tồn tại");
        return "redirect:/admin/login?error=true";
    }

    /**
     * Xử lý RuntimeException chung
     */
    @ExceptionHandler(RuntimeException.class)
    public String handleRuntimeException(RuntimeException e, 
                                       HttpServletRequest request, 
                                       RedirectAttributes redirectAttributes) {
        
        // Đơn giản hóa: luôn redirect về admin login
        String errorMessage = "Có lỗi xảy ra. Vui lòng thử lại.";
        if (e.getMessage() != null && e.getMessage().contains("Tài khoản đã bị khóa")) {
            errorMessage = "Tài khoản đã bị khóa hoặc không hoạt động. Vui lòng liên hệ quản trị viên.";
        }
        
        request.getSession().setAttribute("loginError", errorMessage);
        return "redirect:/admin/login?error=true";
    }

    /**
     * Xử lý BusinessException cho API
     */
    @ExceptionHandler(BusinessException.class)
    public ResponseEntity<ResponseObject> handleBusinessException(BusinessException e) {
        ResponseObject response = ResponseObject.builder()
                .status("error")
                .message(e.getMessage())
                .data(null)
                .build();
        
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
    }

    /**
     * Xử lý ValidationException cho API
     */
    @ExceptionHandler(ValidationException.class)
    public ResponseEntity<ResponseObject> handleValidationException(ValidationException e) {
        ResponseObject response = ResponseObject.builder()
                .status("error")
                .message(e.getMessage())
                .data(e.getFieldErrors())
                .build();
        
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
    }

    /**
     * Xử lý Exception chung cho API
     */
    @ExceptionHandler(Exception.class)
    public ResponseEntity<ResponseObject> handleException(Exception e) {
        ResponseObject response = ResponseObject.builder()
                .status("error")
                .message("Có lỗi xảy ra: " + e.getMessage())
                .data(null)
                .build();
        
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
    }
}