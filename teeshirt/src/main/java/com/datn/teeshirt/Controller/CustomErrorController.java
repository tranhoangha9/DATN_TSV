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
        Object status = request.getAttribute("javax.servlet.error.status_code");
        Object message = request.getAttribute("javax.servlet.error.message");
        Object exception = request.getAttribute("javax.servlet.error.exception");
        
        if (status != null) {
            int statusCode = Integer.parseInt(status.toString());
            
            switch (statusCode) {
                case 404:
                    model.addAttribute("errorTitle", "Không tìm thấy trang");
                    model.addAttribute("errorMessage", "Trang bạn đang tìm kiếm không tồn tại.");
                    break;
                case 403:
                    model.addAttribute("errorTitle", "Truy cập bị từ chối");
                    model.addAttribute("errorMessage", "Bạn không có quyền truy cập trang này.");
                    break;
                case 500:
                    model.addAttribute("errorTitle", "Lỗi máy chủ");
                    model.addAttribute("errorMessage", "Đã xảy ra lỗi trong quá trình xử lý yêu cầu.");
                    break;
                default:
                    model.addAttribute("errorTitle", "Lỗi");
                    model.addAttribute("errorMessage", "Đã xảy ra lỗi không xác định.");
                    break;
            }
        } else {
            model.addAttribute("errorTitle", "Lỗi");
            model.addAttribute("errorMessage", "Đã xảy ra lỗi không xác định.");
        }
        
        
        if (exception != null) {
            System.err.println("Error occurred: " + exception.toString());
        }
        
        return "error";
    }
}
