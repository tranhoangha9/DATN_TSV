package com.datn.teeshirt.Controller.API;

import java.util.HashMap;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/vietqr")
public class VietQRController {
    
    
    private static final String ACCOUNT_NO = "0353389199"; 
    private static final String ACCOUNT_NAME = "NGUYEN QUANG TUNG"; 
    private static final String BANK_CODE = "MB"; 
    private static final String TEMPLATE = "compact2"; 

    @PostMapping("/generate-qr")
    public ResponseEntity<?> generateQRCode(@RequestBody Map<String, Object> request) {
        try {
            Long amount = Long.parseLong(request.get("amount").toString());
            String orderInfo = request.get("orderInfo") != null ? request.get("orderInfo").toString() : "Thanh toan don hang";
            
            
            String vietqrUrl = String.format(
                "https://img.vietqr.io/image/%s-%s-%s.png?amount=%d&addInfo=%s",
                BANK_CODE,
                ACCOUNT_NO,
                TEMPLATE,
                amount,
                orderInfo
            );
            
            
            Map<String, Object> response = new HashMap<>();
            response.put("qrCodeUrl", vietqrUrl);
            response.put("accountNo", ACCOUNT_NO);
            response.put("accountName", ACCOUNT_NAME);
            response.put("bankCode", BANK_CODE);
            response.put("amount", amount);
            response.put("orderInfo", orderInfo);
            
            return ResponseEntity.ok(response);
            
        } catch (Exception e) {
            Map<String, String> error = new HashMap<>();
            error.put("error", "Không thể tạo mã QR: " + e.getMessage());
            return ResponseEntity.badRequest().body(error);
        }
    }

    @GetMapping("/account-info")
    public ResponseEntity<?> getAccountInfo() {
        Map<String, Object> accountInfo = new HashMap<>();
        accountInfo.put("accountNo", ACCOUNT_NO);
        accountInfo.put("accountName", ACCOUNT_NAME);
        accountInfo.put("bankCode", BANK_CODE);
        accountInfo.put("bankName", "MB Bank");
        
        return ResponseEntity.ok(accountInfo);
    }
} 