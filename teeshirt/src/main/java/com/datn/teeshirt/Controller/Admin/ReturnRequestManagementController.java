package com.datn.teeshirt.Controller.Admin;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;

@Controller
@RequestMapping("/admin")
public class ReturnRequestManagementController {

    @GetMapping("/return-request-management")
    public String returnRequestManagementPage() {
        return "admin/return-request-management";
    }
}
