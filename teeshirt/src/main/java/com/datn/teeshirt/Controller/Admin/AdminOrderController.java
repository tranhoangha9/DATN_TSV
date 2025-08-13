package com.datn.teeshirt.Controller.Admin;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import com.datn.teeshirt.Service.OrderService;


@Controller
@RequestMapping("/admin/order")
public class AdminOrderController {

    @Autowired
    OrderService orderService;
    @GetMapping
    public String adminOrderPage() {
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
                
                // Debug log để kiểm tra
                System.out.println("AdminOrderController Debug - Order ID: " + orderId);
                System.out.println("Payment Type: " + orderDetailDTO.getPaymentType());
                System.out.println("Payment Status: " + orderDetailDTO.getPaymentStatus());
                System.out.println("Payment Amount: " + orderDetailDTO.getPaymentAmount());
                
                // Gọi method debug trực tiếp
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
}
