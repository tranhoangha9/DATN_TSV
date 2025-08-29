package com.datn.teeshirt.Controller.Admin;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseBody;

import com.datn.teeshirt.Controller.ResponseObject;
import com.datn.teeshirt.Service.OrderService;
import com.datn.teeshirt.Service.CustomerService;

import java.util.HashMap;
import java.util.Map;

@Controller
@RequestMapping("/admin/order")
public class AdminOrderController {

    @Autowired
    OrderService orderService;
    
    @Autowired
    CustomerService customerService;
    
    @GetMapping
    public String adminOrderPage() {
        // Cả admin và staff đều có thể truy cập quản lý đơn hàng
        return "admin/order/order-management";
    }
    
    @GetMapping("/{orderId}")
    public String adminOrdersPage(@PathVariable Long orderId, Model model) {
        try {
            var order = orderService.getOrderByIdWithPayments(orderId);
            if (order.isPresent()) {
                var orderData = order.get();
                var orderDetailDTO = orderService.convertToOrderDetailDTO(orderData);
                model.addAttribute("order", orderDetailDTO);
                model.addAttribute("orderId", orderId);
                
                
                System.out.println("AdminOrderController Debug - Order ID: " + orderId);
                System.out.println("Payment Type: " + orderDetailDTO.getPaymentType());
                System.out.println("Payment Status: " + orderDetailDTO.getPaymentStatus());
                System.out.println("Payment Amount: " + orderDetailDTO.getPaymentAmount());
                
                
                orderService.debugPaymentForOrder(orderId);
            } else {
                model.addAttribute("error", "Không tìm thấy đơn hàng");
            }
        } catch (Exception e) {
            model.addAttribute("error", "Lỗi khi tải đơn hàng: " + e.getMessage());
            e.printStackTrace();
        }
        return "admin/order/order-detail";
    }

    @GetMapping("/counter-sale")
    public String counterSalePage() {
        return "admin/order/counter-sale";
    }
    
    // API endpoint để lấy thống kê đơn hàng của khách hàng
    @GetMapping("/api/customer/{customerId}/stats")
    @ResponseBody
    public ResponseEntity<ResponseObject> getCustomerOrderStats(@PathVariable Long customerId) {
        try {
            Map<String, Object> stats = customerService.getCustomerOrderStats(customerId);
            return ResponseEntity.ok(new ResponseObject("ok", "Lấy thống kê thành công", stats));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new ResponseObject("error", "Lỗi khi lấy thống kê: " + e.getMessage(), null));
        }
    }
}
