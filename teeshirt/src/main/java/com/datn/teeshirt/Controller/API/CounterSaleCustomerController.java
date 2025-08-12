package com.datn.teeshirt.Controller.API;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.datn.teeshirt.Controller.ResponseObject;
import com.datn.teeshirt.DTO.CustomerDTO;
import com.datn.teeshirt.Entity.Customer;
import com.datn.teeshirt.Entity.CustomerAddress;
import com.datn.teeshirt.Service.AddressService;
import com.datn.teeshirt.Service.CustomerAddressService;
import com.datn.teeshirt.Service.CustomerService;

@RestController
@RequestMapping("/api/counter-sale/customers")
public class CounterSaleCustomerController {

    @Autowired
    private CustomerService customerService;
    
    @Autowired
    private CustomerAddressService customerAddressService;
    
    @Autowired
    private AddressService addressService;

    // Lấy tất cả khách hàng
    @GetMapping("/all")
    public ResponseEntity<List<CustomerDTO>> getAllCustomers() {
        try {
            List<CustomerDTO> customers = customerService.findAll();
            return ResponseEntity.ok(customers);
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }

    // Tìm kiếm khách hàng
    @GetMapping("/search")
    public ResponseEntity<List<CustomerDTO>> searchCustomers(@RequestParam String query) {
        try {
            List<CustomerDTO> customers = customerService.searchCustomers(query);
            return ResponseEntity.ok(customers);
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }

    // Tạo khách hàng mới
    @PostMapping
    public ResponseEntity<ResponseObject> createCustomer(@RequestBody Map<String, String> customerData) {
        try {
            CustomerDTO customerDTO = new CustomerDTO();
            customerDTO.setName(customerData.get("name"));
            customerDTO.setPhoneNumber(customerData.get("phoneNumber"));
            customerDTO.setEmail(customerData.get("email"));
            
            CustomerDTO createdCustomer = customerService.createCustomer(customerDTO);
            return ResponseEntity.ok(new ResponseObject("ok", "Tạo khách hàng thành công", createdCustomer));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new ResponseObject("error", "Lỗi khi tạo khách hàng: " + e.getMessage(), null));
        }
    }
    
    // Khách hàng tự đăng ký bằng số điện thoại và email
    @PostMapping("/register")
    public ResponseEntity<ResponseObject> registerCustomer(@RequestBody Map<String, String> customerData) {
        try {
            String phone = customerData.get("phone");
            String email = customerData.get("email");
            String name = customerData.get("name");
            
            // Kiểm tra số điện thoại và email đã tồn tại chưa
            if (phone != null && !phone.trim().isEmpty()) {
                List<CustomerDTO> existingByPhone = customerService.searchCustomers(phone);
                if (!existingByPhone.isEmpty()) {
                    return ResponseEntity.ok(new ResponseObject("error", "Số điện thoại đã được sử dụng", null));
                }
            }
            
            if (email != null && !email.trim().isEmpty()) {
                if (customerService.findByEmail(email).isPresent()) {
                    return ResponseEntity.ok(new ResponseObject("error", "Email đã được sử dụng", null));
                }
            }
            
            // Tạo khách hàng mới
            CustomerDTO customerDTO = new CustomerDTO();
            customerDTO.setName(name);
            customerDTO.setPhoneNumber(phone);
            customerDTO.setEmail(email);
            
            CustomerDTO createdCustomer = customerService.createCustomer(customerDTO);
            return ResponseEntity.ok(new ResponseObject("ok", "Đăng ký thành công! Mật khẩu mặc định: 123456", createdCustomer));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new ResponseObject("error", "Lỗi khi đăng ký: " + e.getMessage(), null));
        }
    }

    // Lấy địa chỉ của khách hàng
    @GetMapping("/{customerId}/addresses")
    public ResponseEntity<List<Map<String, Object>>> getCustomerAddresses(@PathVariable Long customerId) {
        try {
            Customer customer = customerService.findById(customerId);
            if (customer == null) {
                return ResponseEntity.notFound().build();
            }
            
            // Lấy danh sách địa chỉ thực từ database
            List<CustomerAddress> customerAddresses = customerAddressService.findByCustomerId(customerId);
            List<Map<String, Object>> addresses = new ArrayList<>();
            
            for (CustomerAddress address : customerAddresses) {
                Map<String, Object> addressMap = new HashMap<>();
                addressMap.put("shippingAddressId", address.getAddressId());
                addressMap.put("name", address.getName());
                addressMap.put("phone", address.getPhone());
                addressMap.put("specificAddress", address.getSpecificAddress());
                addressMap.put("provinceId", address.getProvinceId());
                addressMap.put("wardId", address.getWardId());
                
                // Thêm tên đầy đủ của tỉnh thành và phường xã
                String provinceName = addressService.getProvinceNameByCode(address.getProvinceId());
                String wardName = addressService.getWardNameByCode(address.getWardId());
                addressMap.put("provinceName", provinceName);
                addressMap.put("wardName", wardName);
                
                // Tạo địa chỉ đầy đủ
                String fullAddress = addressService.buildFullAddress(
                    address.getSpecificAddress(), 
                    address.getProvinceId(), 
                    address.getWardId()
                );
                addressMap.put("fullAddress", fullAddress);
                
                addressMap.put("isDefault", address.getIsDefault());
                addressMap.put("createdAt", address.getCreatedAt());
                
                addresses.add(addressMap);
            }
            
            return ResponseEntity.ok(addresses);
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }
} 