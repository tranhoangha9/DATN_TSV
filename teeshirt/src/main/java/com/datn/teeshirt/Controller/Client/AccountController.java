package com.datn.teeshirt.Controller.Client;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseBody;
import org.springframework.web.multipart.MultipartFile;

import com.datn.teeshirt.Controller.ResponseObject;
import com.datn.teeshirt.DTO.CustomerAddressDTO;
import com.datn.teeshirt.DTO.CustomerDTO;
import com.datn.teeshirt.DTO.OrderDetailDTO;
import com.datn.teeshirt.DTO.ReturnRequestDTO;
import com.datn.teeshirt.Entity.Customer;
import com.datn.teeshirt.Entity.CustomerAddress;
import com.datn.teeshirt.Entity.Order;
import com.datn.teeshirt.Entity.OrderStatus;
import com.datn.teeshirt.Security.CustomUserDetailsService;
import com.datn.teeshirt.Service.AddressService;
import com.datn.teeshirt.Service.CustomerAddressService;
import com.datn.teeshirt.Service.CustomerService;
import com.datn.teeshirt.Service.OrderService;
import com.datn.teeshirt.Service.ReturnRequestService;

@Controller
@RequestMapping("/account")
public class AccountController {

    @Autowired
    private CustomUserDetailsService customUserDetailsService;

    @Autowired
    private CustomerService customerService;

    @Autowired
    private CustomerAddressService customerAddressService;

    @Autowired
    OrderService orderService;

    @Autowired
    private ReturnRequestService returnRequestService;

    @Autowired
    private AddressService addressService;

    @GetMapping
    public String accountPage(Model model) {
        Customer currentCustomer = customUserDetailsService.getCustomerInfo();
        if (currentCustomer != null) {
            // Load customer addresses
            List<CustomerAddress> addresses = customerAddressService.findByCustomerId(currentCustomer.getCustomerId());
            
            // Populate full address for each address
            for (CustomerAddress address : addresses) {
                String fullAddress = addressService.buildFullAddress(
                    address.getSpecificAddress(),
                    address.getProvinceId(),
                    address.getWardId()
                );
                address.setFullAddress(fullAddress);
            }
            
            currentCustomer.setAddresses(addresses);

            model.addAttribute("customer", currentCustomer);
        }
        return "customer/account/account";
    }

    @PostMapping("/upload-avatar")
    @ResponseBody
    public ResponseEntity<Map<String, String>> uploadAvatar(@RequestParam("avatar") MultipartFile file) {
        Map<String, String> response = new HashMap<>();

        try {
            Customer currentCustomer = customUserDetailsService.getCustomerInfo();
            if (currentCustomer == null) {
                response.put("error", "Không tìm thấy thông tin khách hàng");
                return ResponseEntity.badRequest().body(response);
            }

            if (file.isEmpty()) {
                response.put("error", "Vui lòng chọn file ảnh");
                return ResponseEntity.badRequest().body(response);
            }

            // Tạo tên file unique
            String originalFileName = file.getOriginalFilename();
            String extension = originalFileName.substring(originalFileName.lastIndexOf("."));
            String fileName = UUID.randomUUID().toString() + extension;

            // Đường dẫn lưu file
            Path uploadPath = Paths.get("src/main/resources/static/images/avatars");
            if (!Files.exists(uploadPath)) {
                Files.createDirectories(uploadPath);
            }

            Path filePath = uploadPath.resolve(fileName);
            Files.copy(file.getInputStream(), filePath, StandardCopyOption.REPLACE_EXISTING);

            // Cập nhật database
            String avatarUrl = "/images/avatars/" + fileName;
            currentCustomer.setAvatarUrl(avatarUrl);
            customerService.save(currentCustomer);

            response.put("success", "Upload thành công");
            response.put("avatarUrl", avatarUrl);
            return ResponseEntity.ok(response);

        } catch (IOException e) {
            response.put("error", "Lỗi upload file: " + e.getMessage());
            return ResponseEntity.badRequest().body(response);
        }
    }

    // API: Lấy thông tin khách hàng hiện tại (DTO)
    @GetMapping("/info")
    @ResponseBody
    public ResponseEntity<?> getCurrentCustomerInfo() {
        Customer currentCustomer = customUserDetailsService.getCustomerInfo();
        if (currentCustomer == null) {
            return ResponseEntity.badRequest().body("Không tìm thấy thông tin khách hàng");
        }
        CustomerDTO dto = customerService.toDTO(currentCustomer);
        return ResponseEntity.ok(dto);
    }

    // API: Lấy danh sách địa chỉ của khách hàng hiện tại (DTO)
    @GetMapping("/address/list")
    @ResponseBody
    public ResponseEntity<ResponseObject> getCurrentCustomerAddresses() {
        Customer currentCustomer = customUserDetailsService.getCustomerInfo();
        if (currentCustomer == null) {
            return ResponseEntity.ok(new ResponseObject("false", "Không tìm thấy khách hàng", null));
        }
        List<CustomerAddressDTO> dtos = customerAddressService
                .getAddressDTOsByCustomerId(currentCustomer.getCustomerId());
        return ResponseEntity.ok(new ResponseObject("ok", "Tìm thấy thông tin khách hàng", dtos));
    }

    // API: Lấy danh sách địa chỉ của customer theo customerId (DTO)
    @GetMapping("/address/list/{customerId}")
    @ResponseBody
    public ResponseEntity<?> getCustomerAddressesById(@PathVariable("customerId") Long customerId) {
        List<CustomerAddressDTO> dtos = customerAddressService.getAddressDTOsByCustomerId(customerId);
        return ResponseEntity.ok(dtos);
    }

    // API: Thêm địa chỉ mới (dùng DTO)
    @PostMapping("/address/add")
    @ResponseBody
    public ResponseEntity<ResponseObject> addAddressDTO(@ModelAttribute CustomerAddressDTO dto) {
        try {
            Customer currentCustomer = customUserDetailsService.getCustomerInfo();
            CustomerAddress address = customerAddressService.toEntity(dto, currentCustomer);
            customerAddressService.save(address);
            return ResponseEntity.ok(new ResponseObject("ok", "Thêm địa chỉ thành công", null));
        } catch (Exception e) {
            return ResponseEntity.ok(new ResponseObject("false", "Lỗi", e.getMessage()));
        }

    }

    // API: Sửa địa chỉ (dùng DTO)
    @PutMapping("/address/update-dto/{id}")
    @ResponseBody
    public ResponseEntity<?> updateAddressDTO(@PathVariable("id") Long addressId,
            @ModelAttribute CustomerAddressDTO dto) {
        CustomerAddress address = customerAddressService.findById(addressId);
        if (address == null) {
            return ResponseEntity.ok(new ResponseObject("false", "Không tìm thấy địa chỉ", null));
        }
        // Cập nhật các trường từ DTO
        address.setName(dto.getName());
        address.setPhone(dto.getPhone());
        address.setProvinceId(dto.getProvinceId());
        address.setWardId(dto.getWardId());
        address.setSpecificAddress(dto.getSpecificAddress());
        customerAddressService.save(address);
        return ResponseEntity.ok(new ResponseObject("ok", "Cập nhật địa chỉ thành công", null));
    }

    // API: Xóa địa chỉ (giữ nguyên)
    @DeleteMapping("/address/{id}")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> deleteAddress(@PathVariable("id") Long addressId) {
        Map<String, Object> response = new HashMap<>();

        try {
            customerAddressService.deleteAddress(addressId);
            response.put("success", true);
            response.put("message", "Xóa địa chỉ thành công");
            return ResponseEntity.ok(response);

        } catch (Exception e) {
            response.put("success", false);
            response.put("error", "Lỗi xóa địa chỉ: " + e.getMessage());
            return ResponseEntity.badRequest().body(response);
        }
    }

    @GetMapping("/login")
    public String loginPage() {
        return "customer/account/login-register";
    }

    @GetMapping("/forgot-password")
    public String forgotPasswordPage() {
        return "customer/account/forgot-password";
    }

    // API: Lấy tất cả đơn hàng
    @GetMapping("/orders")
    @ResponseBody
    public ResponseEntity<ResponseObject> getAllOrders() {
        Customer currentCustomer = customUserDetailsService.getCustomerInfo();
        if (currentCustomer == null) {
            return ResponseEntity.ok(new ResponseObject("false", "Không tìm thấy thông tin khách hàng", null));
        }

        List<Order> orders = orderService.getOrdersByCustomerId(currentCustomer.getCustomerId());
        // Convert to DTO to avoid circular reference
        List<Map<String, Object>> orderResponses = orders.stream()
                .map(order -> {
                    Map<String, Object> orderResponse = new HashMap<>();
                    orderResponse.put("orderId", order.getOrderId());
                    orderResponse.put("status", order.getStatus());
                    orderResponse.put("finalAmount", order.getFinalAmount());
                    orderResponse.put("createdAt", order.getCreatedAt());
                    return orderResponse;
                })
                .collect(java.util.stream.Collectors.toList());
        return ResponseEntity.ok(new ResponseObject("ok", "Lấy danh sách đơn hàng thành công", orderResponses));
    }

    // API: Lấy đơn hàng theo trạng thái
    @GetMapping("/orders/{status}")
    @ResponseBody
    public ResponseEntity<ResponseObject> getOrdersByStatus(@PathVariable("status") String status) {
        Customer currentCustomer = customUserDetailsService.getCustomerInfo();
        if (currentCustomer == null) {
            return ResponseEntity.ok(new ResponseObject("false", "Không tìm thấy thông tin khách hàng", null));
        }
        // Lọc orders theo status
        List<Order> allOrders = orderService.getOrdersByCustomerId(currentCustomer.getCustomerId());
        List<Order> filteredOrders = allOrders.stream()
                .filter(order -> status.equals(order.getStatus()))
                .collect(java.util.stream.Collectors.toList());
        // Convert to DTO to avoid circular reference
        List<Map<String, Object>> orderResponses = filteredOrders.stream()
                .map(order -> {
                    Map<String, Object> orderResponse = new HashMap<>();
                    orderResponse.put("orderId", order.getOrderId());
                    orderResponse.put("status", order.getStatus());
                    orderResponse.put("finalAmount", order.getFinalAmount());
                    orderResponse.put("createdAt", order.getCreatedAt());
                    return orderResponse;
                })
                .collect(java.util.stream.Collectors.toList());
        return ResponseEntity.ok(new ResponseObject("ok", "Lấy đơn hàng thành công", orderResponses));
    }

    // API: Hủy đơn hàng
    @PostMapping("/orders/{orderId}/cancel")
    @ResponseBody
    public ResponseEntity<ResponseObject> cancelOrder(@PathVariable("orderId") Long orderId) {
        Customer currentCustomer = customUserDetailsService.getCustomerInfo();
        if (currentCustomer == null) {
            return ResponseEntity.ok(new ResponseObject("false", "Không tìm thấy thông tin khách hàng", null));
        }

        try {
            Order order = orderService.getOrderById(orderId)
                    .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy đơn hàng"));
            
            // Kiểm tra xem đơn hàng có thuộc về customer này không
            if (!order.getCustomer().getCustomerId().equals(currentCustomer.getCustomerId())) {
                return ResponseEntity.ok(new ResponseObject("false", "Bạn không có quyền hủy đơn hàng này", null));
            }
            
            // Hủy đơn hàng
            orderService.cancelOrder(orderId, "Hủy bởi khách hàng");
            return ResponseEntity.ok(new ResponseObject("ok", "Hủy đơn hàng thành công", null));
        } catch (Exception e) {
            return ResponseEntity.ok(new ResponseObject("false", "Không thể hủy đơn hàng này: " + e.getMessage(), null));
        }
    }

    // API: Lấy chi tiết đơn hàng
    @GetMapping("/orders/{orderId}/detail")
    @ResponseBody
    public ResponseEntity<ResponseObject> getOrderDetail(@PathVariable("orderId") Long orderId) {
        Customer currentCustomer = customUserDetailsService.getCustomerInfo();
        if (currentCustomer == null) {
            return ResponseEntity.ok(new ResponseObject("false", "Không tìm thấy thông tin khách hàng", null));
        }
        try {
            Order order = orderService.getOrderById(orderId)
                    .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy đơn hàng"));
            if (!order.getCustomer().getCustomerId().equals(currentCustomer.getCustomerId())) {
                return ResponseEntity.ok(new ResponseObject("false", "Bạn không có quyền xem đơn hàng này", null));
            }
            // Convert to DTO to avoid circular reference
            OrderDetailDTO dto = orderService.convertToOrderDetailDTO(order);
            return ResponseEntity.ok(new ResponseObject("ok", "Lấy chi tiết đơn hàng thành công", dto));
        } catch (Exception e) {
            return ResponseEntity.ok(new ResponseObject("false", "Không tìm thấy đơn hàng: " + e.getMessage(), null));
        }
    }

    // API: Tạo yêu cầu hoàn trả
    @PostMapping("/return-request")
    @ResponseBody
    public ResponseEntity<ResponseObject> createReturnRequest(
            @RequestParam("orderId") Long orderId,
            @RequestParam("reason") String reason,
            @RequestParam("description") String description,
            @RequestParam("products") String productsJson,
            @RequestParam(value = "images", required = false) List<MultipartFile> images,
            @RequestParam("returnType") String returnType) {
        Customer currentCustomer = customUserDetailsService.getCustomerInfo();
        if (currentCustomer == null) {
            return ResponseEntity.ok(new ResponseObject("false", "Không tìm thấy thông tin khách hàng", null));
        }
        String success = returnRequestService.createReturnRequest(orderId, reason, description, productsJson, images,
                currentCustomer.getCustomerId(), returnType);
        if (success.equals("ok")) {
            return ResponseEntity.ok(new ResponseObject("ok", "Tạo yêu cầu hoàn trả thành công", null));
        } else {
            return ResponseEntity.ok(new ResponseObject("false", "Không thể tạo yêu cầu hoàn trả", null));
        }
    }

    // API: Lấy danh sách yêu cầu hoàn trả của khách hàng
    @GetMapping("/return-requests")
    @ResponseBody
    public ResponseEntity<ResponseObject> getReturnRequests() {
        Customer currentCustomer = customUserDetailsService.getCustomerInfo();
        if (currentCustomer == null) {
            return ResponseEntity.ok(new ResponseObject("false", "Không tìm thấy thông tin khách hàng", null));
        }
        // Lấy danh sách return request (dùng DTO)
        List<ReturnRequestDTO> returnRequests = returnRequestService
                .getReturnRequestDTOsByCustomer(currentCustomer.getCustomerId());
        return ResponseEntity.ok(new ResponseObject("ok", "Lấy danh sách yêu cầu hoàn trả thành công", returnRequests));
    }

    // API: Lấy return request theo orderId
    @GetMapping("/return-request/{orderId}")
    @ResponseBody
    public ResponseEntity<ResponseObject> getReturnRequestByOrderId(@PathVariable("orderId") Long orderId) {
        Customer currentCustomer = customUserDetailsService.getCustomerInfo();
        if (currentCustomer == null) {
            return ResponseEntity.ok(new ResponseObject("false", "Không tìm thấy thông tin khách hàng", null));
        }

        ReturnRequestDTO returnRequest = returnRequestService.getReturnRequestDTODetail(orderId);
        if (returnRequest != null) {
            return ResponseEntity.ok(new ResponseObject("ok", "Lấy yêu cầu hoàn trả thành công", returnRequest));
        } else {
            return ResponseEntity.ok(new ResponseObject("false", "Không tìm thấy yêu cầu hoàn trả", null));
        }
    }

    // API: Lấy lịch sử trạng thái đơn hàng
    @GetMapping("/orders/{orderId}/status-history")
    @ResponseBody
    public ResponseEntity<ResponseObject> getOrderStatusHistory(@PathVariable("orderId") Long orderId) {
        Customer currentCustomer = customUserDetailsService.getCustomerInfo();
        if (currentCustomer == null) {
            return ResponseEntity.ok(new ResponseObject("false", "Không tìm thấy thông tin khách hàng", null));
        }
        
        try {
            Order order = orderService.getOrderById(orderId)
                    .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy đơn hàng"));
            
            // Kiểm tra xem đơn hàng có thuộc về customer này không
            if (!order.getCustomer().getCustomerId().equals(currentCustomer.getCustomerId())) {
                return ResponseEntity.ok(new ResponseObject("false", "Bạn không có quyền xem đơn hàng này", null));
            }
            
            List<OrderStatus> statusHistory = orderService.getOrderStatusHistory(orderId);
            // Convert to DTO to avoid circular reference
            List<Map<String, Object>> statusHistoryDTOs = statusHistory.stream()
                    .map(status -> {
                        Map<String, Object> statusDTO = new HashMap<>();
                        statusDTO.put("orderStatusId", status.getOrderStatusId());
                        statusDTO.put("statusName", status.getStatusName());
                        statusDTO.put("previousStatus", status.getPreviousStatus());
                        statusDTO.put("note", status.getNote());
                        statusDTO.put("updatedBy", status.getUpdatedBy());
                        statusDTO.put("isAutomatic", status.getIsAutomatic());
                        statusDTO.put("createdAt", status.getCreatedAt());
                        return statusDTO;
                    })
                    .collect(java.util.stream.Collectors.toList());
            return ResponseEntity.ok(new ResponseObject("ok", "Lấy lịch sử trạng thái đơn hàng thành công", statusHistoryDTOs));
        } catch (Exception e) {
            return ResponseEntity.ok(new ResponseObject("false", "Lỗi khi lấy lịch sử trạng thái: " + e.getMessage(), null));
        }
    }

    // API: Hủy return request
    @PostMapping("/return-request/{orderId}/cancel")
    @ResponseBody
    public ResponseEntity<ResponseObject> cancelReturnRequest(@PathVariable("orderId") Long orderId) {
        Customer currentCustomer = customUserDetailsService.getCustomerInfo();
        if (currentCustomer == null) {
            return ResponseEntity.ok(new ResponseObject("false", "Không tìm thấy thông tin khách hàng", null));
        }

        boolean success = returnRequestService.cancelReturnRequest(orderId, "Khách hàng hủy yêu cầu");
        if (success) {
            return ResponseEntity.ok(new ResponseObject("ok", "Hủy yêu cầu hoàn trả thành công", null));
        } else {
            return ResponseEntity.ok(new ResponseObject("false", "Không thể hủy yêu cầu hoàn trả", null));
        }
    }

    /**
     * API cập nhật thông tin tài khoản
     * Mọi việc validate dữ liệu được thực hiện ở phía client
     */
    @PostMapping("/update-profile")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> updateProfile(@RequestBody Map<String, String> requestBody) {
        Map<String, Object> response = new HashMap<>();

        try {
            // Lấy dữ liệu từ request
            String name = requestBody.get("name");
            String phone = requestBody.get("phone");

            // Lấy thông tin khách hàng đang đăng nhập
            Customer currentCustomer = customUserDetailsService.getCustomerInfo();
            if (currentCustomer == null) {
                response.put("status", "error");
                response.put("message", "Không tìm thấy thông tin khách hàng");
                return ResponseEntity.status(HttpStatus.NOT_FOUND).body(response);
            }

            // Cập nhật thông tin
            if (name != null && !name.isEmpty()) {
                currentCustomer.setName(name);
            }

            if (phone != null) {
                currentCustomer.setPhone(phone);
            }

            // Lưu vào database (sử dụng customerService cho nhất quán)
            customerService.save(currentCustomer);

            response.put("status", "ok");
            response.put("message", "Cập nhật thông tin thành công");
            return ResponseEntity.ok(response);

        } catch (Exception e) {
            response.put("status", "error");
            response.put("message", "Lỗi: " + e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }

    @PutMapping("/address/set-default/{id}")
    @ResponseBody
    public ResponseEntity<?> setDefaultAddress(@PathVariable("id") Long addressId) {
        Customer currentCustomer = customUserDetailsService.getCustomerInfo();
        if (currentCustomer == null) {
            return ResponseEntity.badRequest().body("Không tìm thấy thông tin khách hàng");
        }
        customerAddressService.setDefaultAddress(currentCustomer.getCustomerId(), addressId);
        return ResponseEntity.ok("Cập nhật địa chỉ mặc định thành công");
    }
}
