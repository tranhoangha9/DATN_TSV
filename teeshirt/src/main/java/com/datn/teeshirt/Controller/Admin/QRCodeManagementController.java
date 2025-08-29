package com.datn.teeshirt.Controller.Admin;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;

import com.datn.teeshirt.Utils.SecurityUtils;

@Controller
@RequestMapping("/admin/qrcode")
public class QRCodeManagementController {
    
    /**
     * Trang quản lý QR code
     */
    @GetMapping("/management")
    public String qrCodeManagement() {
        // Chỉ admin mới có thể truy cập trang này
        if (!SecurityUtils.isAdmin()) {
            return "redirect:/admin/order/counter-sale";
        }
        return "admin/product/qr-code-management";
    }
    
    /**
     * Trang demo QR code
     */
    @GetMapping("/demo")
    public String qrCodeDemo() {
        // Chỉ admin mới có thể truy cập trang này
        if (!SecurityUtils.isAdmin()) {
            return "redirect:/admin/order/counter-sale";
        }
        return "admin/product/qr-code-demo";
    }

    /**
     * Trang test QR code scanning
     */
    @GetMapping("/scan-test")
    public String qrCodeScanTest() {
        // Chỉ admin mới có thể truy cập trang này
        if (!SecurityUtils.isAdmin()) {
            return "redirect:/admin/order/counter-sale";
        }
        return "admin/order/qr-scan-test";
    }
} 