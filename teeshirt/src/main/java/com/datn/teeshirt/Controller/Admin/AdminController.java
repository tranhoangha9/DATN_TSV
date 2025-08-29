package com.datn.teeshirt.Controller.Admin;

import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;

import com.datn.teeshirt.Utils.SecurityUtils;

@Controller
@RequestMapping("/admin")
public class AdminController {

    @GetMapping
    public String adminPage(Model model) {
        
        if (SecurityUtils.isAdmin()) {
            return "admin/index";
        } else if (SecurityUtils.isStaff()) {
            // Nhân viên chỉ có thể truy cập trang counter-sale
            return "redirect:/admin/order/counter-sale";
        } else {
            return "redirect:/admin/login";
        }
    }

    @GetMapping("/login")
    public String adminLoginPage(Model model, jakarta.servlet.http.HttpSession session) {
        // Xóa thông báo lỗi từ session sau khi hiển thị
        String loginError = (String) session.getAttribute("loginError");
        if (loginError != null) {
            model.addAttribute("loginError", loginError);
            session.removeAttribute("loginError");
        }
        
        return "admin/account/danhNhap";
    }
    
    @GetMapping("/employees")
    public String employeesPage() {
        
        if (!SecurityUtils.isAdmin()) {
            return "redirect:/admin/order/counter-sale";
        }
        return "admin/account/employee-management";
    }

    @GetMapping("/promotion")
    public String promotionManagementPage() {
        
        if (!SecurityUtils.isAdmin()) {
            return "redirect:/admin/order/counter-sale";
        }
        return "admin/product/promotion-management";
    }

    @GetMapping("/refund-management")
    public String refundManagementPage() {
        
        if (!SecurityUtils.isAdmin()) {
            return "redirect:/admin/order/counter-sale";
        }
        return "admin/product/refund-management";
    }
}
