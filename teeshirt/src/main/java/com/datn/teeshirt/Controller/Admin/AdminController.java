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
        // Kiểm tra quyền và redirect tương ứng
        if (SecurityUtils.isAdmin()) {
            return "admin/index";
        } else if (SecurityUtils.isStaff()) {
            return "admin/staff-dashboard";
        } else {
            return "redirect:/admin/login";
        }
    }

    @GetMapping("/login")
    public String adminLoginPage() {
        return "admin/account/danhNhap";
    }
    
    @GetMapping("/employees")
    public String employeesPage() {
        // Kiểm tra quyền admin
        if (!SecurityUtils.isAdmin()) {
            return "redirect:/admin/order/counter-sale";
        }
        return "admin/account/employee-management";
    }

    @GetMapping("/promotion")
    public String promotionManagementPage() {
        // Kiểm tra quyền admin
        if (!SecurityUtils.isAdmin()) {
            return "redirect:/admin/order/counter-sale";
        }
        return "admin/product/promotion-management";
    }

    @GetMapping("/refund-management")
    public String refundManagementPage() {
        // Kiểm tra quyền admin
        if (!SecurityUtils.isAdmin()) {
            return "redirect:/admin/order/counter-sale";
        }
        return "admin/product/refund-management";
    }
}
