package com.datn.teeshirt.Controller.Admin;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;

@Controller
@RequestMapping("/admin/qrcode")
public class QRCodeManagementController {
    
    /**
     * Trang quản lý QR code
     */
    @GetMapping("/management")
    public String qrCodeManagement() {
        return "admin/product/qr-code-management";
    }
    
    /**
     * Trang demo QR code
     */
    @GetMapping("/demo")
    public String qrCodeDemo() {
        return "admin/product/qr-code-demo";
    }

    /**
     * Trang test QR code scanning
     */
    @GetMapping("/scan-test")
    public String qrCodeScanTest() {
        return "admin/order/qr-scan-test";
    }
} 