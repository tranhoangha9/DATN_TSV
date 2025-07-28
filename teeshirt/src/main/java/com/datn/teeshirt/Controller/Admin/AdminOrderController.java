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
            var order = orderService.getOrderById(orderId);
            if (order.isPresent()) {
                // Convert to DTO to avoid circular reference
                var orderData = order.get();
                var orderDetailDTO = orderService.convertToOrderDetailDTO(orderData);
                model.addAttribute("order", orderDetailDTO);
                model.addAttribute("orderId", orderId);
            } else {
                model.addAttribute("error", "Không tìm thấy đơn hàng");
            }
        } catch (Exception e) {
            model.addAttribute("error", "Lỗi khi tải đơn hàng: " + e.getMessage());
        }
        return "admin/order/order-detail";
    }

    @GetMapping("/counter-sale")
    public String counterSalePage() {
        return "admin/order/counter-sale";
    }
}
