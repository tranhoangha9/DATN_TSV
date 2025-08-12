package com.datn.teeshirt.Controller.API;

import com.datn.teeshirt.Controller.ResponseObject;
import com.datn.teeshirt.Entity.Customer;
import com.datn.teeshirt.Security.CustomUserDetailsService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/customer")
public class CustomerController {
    
    @Autowired
    private CustomUserDetailsService customUserDetailsService;

    // Lấy thông tin customer hiện tại
    @GetMapping("/current")
    public ResponseEntity<ResponseObject> getCurrentCustomer(Authentication authentication) {
        try {
            Customer currentCustomer = customUserDetailsService.getCustomerInfo();
            if (currentCustomer == null) {
                return ResponseEntity.ok(new ResponseObject("false", "Không tìm thấy thông tin khách hàng", null));
            }
            
            // Tạo response DTO để tránh circular reference
            Map<String, Object> customerResponse = new HashMap<>();
            customerResponse.put("customerId", currentCustomer.getCustomerId());
            customerResponse.put("name", currentCustomer.getName());
            customerResponse.put("email", currentCustomer.getEmail());
            customerResponse.put("phone", currentCustomer.getPhone());
            
            return ResponseEntity.ok(new ResponseObject("ok", "Lấy thông tin khách hàng thành công", customerResponse));
            
        } catch (Exception e) {
            return ResponseEntity.ok(new ResponseObject("false", "Có lỗi xảy ra: " + e.getMessage(), null));
        }
    }
} 