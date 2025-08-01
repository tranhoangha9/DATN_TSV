package com.datn.teeshirt.Controller.API;

import java.util.HashMap;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.client.RestTemplate;

@RestController
@RequestMapping("/api/vietqr")
public class VietQRController {

    private final RestTemplate restTemplate = new RestTemplate();
    
    // Thông tin tài khoản ngân hàng (có thể lưu trong config)
    private static final String ACCOUNT_NO = "0353389199"; // Số tài khoản
    private static final String ACCOUNT_NAME = "NGUYEN QUANG TUNG"; // Tên chủ tài khoản
    private static final String BANK_CODE = "MB"; // Mã ngân hàng (MB Bank)
    private static final String TEMPLATE = "compact2"; // Template mã QR

    @PostMapping("/generate-qr")
    public ResponseEntity<?> generateQRCode(@RequestBody Map<String, Object> request) {
        try {
            Long amount = Long.parseLong(request.get("amount").toString());
            String orderInfo = request.get("orderInfo") != null ? request.get("orderInfo").toString() : "Thanh toan don hang";
            
            // Tạo URL VietQR
            String vietqrUrl = String.format(
                "https://img.vietqr.io/image/%s-%s-%s.png?amount=%d&addInfo=%s",
                BANK_CODE,
                ACCOUNT_NO,
                TEMPLATE,
                amount,
                orderInfo
            );
            
            // Tạo response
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