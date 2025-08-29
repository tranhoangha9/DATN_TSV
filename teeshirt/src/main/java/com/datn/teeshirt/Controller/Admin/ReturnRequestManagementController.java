package com.datn.teeshirt.Controller.Admin;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;

import com.datn.teeshirt.Utils.SecurityUtils;

@Controller
@RequestMapping("/admin")
public class ReturnRequestManagementController {

    @GetMapping("/return-request-management")
    public String returnRequestManagementPage() {
        // Chỉ admin mới có thể truy cập trang này
        if (!SecurityUtils.isAdmin()) {
            return "redirect:/admin/order/counter-sale";
        }
        return "admin/return-request-management";
    }
}
