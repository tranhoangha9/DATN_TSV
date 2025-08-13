package com.datn.teeshirt.Controller.Client;

import java.io.UnsupportedEncodingException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Enumeration;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

import com.datn.teeshirt.Config.VNPAYConfig;
import com.datn.teeshirt.DTO.OrderCreateRequestDTO;
import com.datn.teeshirt.DTO.PaymentResultDTO;
import com.datn.teeshirt.Entity.Payment;
import com.datn.teeshirt.Repository.OrderRepository;
import com.datn.teeshirt.Repository.PaymentRepository;
import com.datn.teeshirt.Service.EmailService;
import com.datn.teeshirt.Service.OrderService;

import jakarta.servlet.http.HttpServletRequest;
import com.datn.teeshirt.Repository.CustomerRepository;

@Controller
public class PaymentController {

    private final PaymentRepository paymentRepository;
    private final OrderRepository orderRepository;
    private final EmailService emailService;
    private final CustomerRepository customerRepository;
    
    @Autowired
    private OrderService orderService;

    public PaymentController(PaymentRepository paymentRepository, OrderRepository orderRepository, EmailService emailService, CustomerRepository customerRepository) {
        this.paymentRepository = paymentRepository;
        this.orderRepository = orderRepository;
        this.emailService = emailService;
        this.customerRepository = customerRepository;
    }

    @GetMapping("/payment-result")
    public String viewPaymentResult(HttpServletRequest request, Model model) throws UnsupportedEncodingException {
        System.out.println("=== VNPay Callback Received ===");
        Map fields = new HashMap<>();
        for (Enumeration params = request.getParameterNames(); params.hasMoreElements();) {
            String fieldName = URLEncoder.encode((String) params.nextElement(), StandardCharsets.US_ASCII.toString());
            String fieldValue = URLEncoder.encode(request.getParameter(fieldName),
                    StandardCharsets.US_ASCII.toString());
            if ((fieldValue != null) && (fieldValue.length() > 0)) {
                fields.put(fieldName, fieldValue);
                System.out.println("VNPay Param: " + fieldName + " = " + fieldValue);
            }
        }

        String vnp_SecureHash = request.getParameter("vnp_SecureHash");
        if (fields.containsKey("vnp_SecureHashType")) {
            fields.remove("vnp_SecureHashType");
        }
        if (fields.containsKey("vnp_SecureHash")) {
            fields.remove("vnp_SecureHash");
        }
        String signValue = VNPAYConfig.hashAllFields(fields);
        System.out.println("VNPay SignValue: " + signValue);
        System.out.println("VNPay SecureHash: " + vnp_SecureHash);
        System.out.println("VNPay Sign Valid: " + signValue.equals(vnp_SecureHash));
        
        PaymentResultDTO paymentResultDto = new PaymentResultDTO();
        paymentResultDto.setTxnRef(fields.get("vnp_TxnRef").toString());
        paymentResultDto.setAmount(String.valueOf(Double.parseDouble(fields.get("vnp_Amount").toString()) / 100));
        paymentResultDto.setBankCode(fields.get("vnp_BankCode").toString());
        paymentResultDto.setDatePay(fields.get("vnp_PayDate").toString());
        paymentResultDto.setResponseCode(fields.get("vnp_ResponseCode").toString());
        paymentResultDto.setTransactionStatus(fields.get("vnp_TransactionStatus").toString());

        boolean isSuccess = false;
        if (signValue.equals(vnp_SecureHash)) {
            System.out.println("VNPay Transaction Status: " + request.getParameter("vnp_TransactionStatus"));
            if ("00".equals(request.getParameter("vnp_TransactionStatus"))) {
                isSuccess = true;
                // Tạo đơn hàng sau khi thanh toán thành công
                String txnRef = fields.get("vnp_TxnRef").toString();
                System.out.println("VNPay TxnRef: " + txnRef);
                
                // Lấy thông tin đơn hàng từ session hoặc cache
                // TODO: Implement session management để lưu thông tin đơn hàng tạm thời
                System.out.println("Payment successful, need to create order with TxnRef: " + txnRef);
                
                // Redirect về trang tạo đơn hàng với thông tin thanh toán
                return "redirect:/shopping-cart?payment=success&txnRef=" + txnRef + "&amount=" + paymentResultDto.getAmount();
            }
        }
        // Redirect về trang shopping-cart với query param báo thành công/thất bại
        System.out.println("VNPay Payment Result - Success: " + isSuccess);
        if (isSuccess) {
            System.out.println("Redirecting to: /shopping-cart?order=success");
            return "redirect:/shopping-cart?order=success";
        } else {
            System.out.println("Redirecting to: /shopping-cart?order=fail");
            return "redirect:/shopping-cart?order=fail";
        }
    }

    private void updatePaymentStatus(Payment payment) {
        payment.setPaymentStatus("completed");
        payment.setPaymentDate(LocalDateTime.now());
        paymentRepository.save(payment);
    }
    
    /**
     * API để tạo đơn hàng sau khi thanh toán VNPay thành công
     */
    @PostMapping("/api/payment/create-order-after-vnpay")
    public ResponseEntity<Map<String, Object>> createOrderAfterVNPay(@RequestBody Map<String, Object> request) {
        try {
            System.out.println("=== Creating order after VNPay payment ===");
            System.out.println("Request: " + request);
            
            String txnRef = (String) request.get("txnRef");
            String amount = (String) request.get("amount");
            Map<String, Object> orderData = (Map<String, Object>) request.get("orderData");
            
            System.out.println("TxnRef: " + txnRef);
            System.out.println("Amount: " + amount);
            System.out.println("OrderData: " + orderData);
            
            if (txnRef == null || amount == null || orderData == null) {
                return ResponseEntity.badRequest().body(Map.of("status", "error", "message", "Thiếu thông tin cần thiết"));
            }
            
            // Tạo OrderCreateRequestDTO từ orderData
            OrderCreateRequestDTO orderDTO = new OrderCreateRequestDTO();
            
            // Map dữ liệu từ orderData - xử lý casting an toàn
            Object customerIdObj = orderData.get("customerId");
            Object employeeIdObj = orderData.get("employeeId");
            Object couponIdObj = orderData.get("couponId");
            
            System.out.println("CustomerIdObj: " + customerIdObj + " (type: " + (customerIdObj != null ? customerIdObj.getClass().getName() : "null") + ")");
            System.out.println("EmployeeIdObj: " + employeeIdObj + " (type: " + (employeeIdObj != null ? employeeIdObj.getClass().getName() : "null") + ")");
            System.out.println("CouponIdObj: " + couponIdObj + " (type: " + (couponIdObj != null ? couponIdObj.getClass().getName() : "null") + ")");
            
            orderDTO.setCustomerId(customerIdObj != null ? Long.valueOf(customerIdObj.toString()) : null);
            orderDTO.setEmployeeId(employeeIdObj != null ? Long.valueOf(employeeIdObj.toString()) : null);
            orderDTO.setCouponId(couponIdObj != null ? Long.valueOf(couponIdObj.toString()) : null);
            orderDTO.setShippingFee(new java.math.BigDecimal(orderData.get("shippingFee").toString()));
            orderDTO.setDiscountAmount(new java.math.BigDecimal(orderData.get("discountAmount").toString()));
            orderDTO.setFinalAmount(new java.math.BigDecimal(orderData.get("finalAmount").toString()));
            orderDTO.setOrderType((String) orderData.get("orderType"));
            orderDTO.setNote((String) orderData.get("note"));
            
            // Map shipping address
            Map<String, Object> shippingAddressData = (Map<String, Object>) orderData.get("shippingAddress");
            if (shippingAddressData != null) {
                com.datn.teeshirt.DTO.ShippingAddressDTO shippingAddressDTO = new com.datn.teeshirt.DTO.ShippingAddressDTO();
                shippingAddressDTO.setProvinceId((String) shippingAddressData.get("provinceId"));
                shippingAddressDTO.setWardId((String) shippingAddressData.get("wardId"));
                shippingAddressDTO.setSpecificAddress((String) shippingAddressData.get("specificAddress"));
                shippingAddressDTO.setPhone((String) shippingAddressData.get("phone"));
                shippingAddressDTO.setName((String) shippingAddressData.get("name"));
                shippingAddressDTO.setNote((String) shippingAddressData.get("note"));
                orderDTO.setShippingAddress(shippingAddressDTO);
            }
            
            // Map items
            List<Map<String, Object>> itemsData = (List<Map<String, Object>>) orderData.get("items");
            if (itemsData != null) {
                List<com.datn.teeshirt.DTO.OrderItemDTO> items = new ArrayList<>();
                for (Map<String, Object> itemData : itemsData) {
                    com.datn.teeshirt.DTO.OrderItemDTO itemDTO = new com.datn.teeshirt.DTO.OrderItemDTO();
                    
                    // Xử lý casting an toàn cho productVariantId
                    Object productVariantIdObj = itemData.get("productVariantId");
                    Object quantityObj = itemData.get("quantity");
                    
                    System.out.println("ItemData: " + itemData);
                    System.out.println("ProductVariantIdObj: " + productVariantIdObj + " (type: " + (productVariantIdObj != null ? productVariantIdObj.getClass().getName() : "null") + ")");
                    System.out.println("QuantityObj: " + quantityObj + " (type: " + (quantityObj != null ? quantityObj.getClass().getName() : "null") + ")");
                    
                    itemDTO.setProductVariantId(productVariantIdObj != null ? Long.valueOf(productVariantIdObj.toString()) : null);
                    itemDTO.setQuantity(quantityObj != null ? Integer.parseInt(quantityObj.toString()) : 0);
                    itemDTO.setPrice(new java.math.BigDecimal(itemData.get("price").toString()));
                    items.add(itemDTO);
                }
                orderDTO.setItems(items);
            }
            
            // Map payment
            Map<String, Object> paymentData = (Map<String, Object>) orderData.get("payment");
            if (paymentData != null) {
                com.datn.teeshirt.DTO.PaymentDTO paymentDTO = new com.datn.teeshirt.DTO.PaymentDTO();
                paymentDTO.setPaymentType(com.datn.teeshirt.Entity.Payment.PaymentType.valueOf((String) paymentData.get("paymentType")));
                paymentDTO.setAmount(new java.math.BigDecimal(paymentData.get("amount").toString()));
                paymentDTO.setPaymentStatus((String) paymentData.get("paymentStatus"));
                paymentDTO.setPaymentDetails((String) paymentData.get("paymentDetails"));
                orderDTO.setPayment(paymentDTO);
            }
            
            // Lấy customer từ customerId nếu có
            com.datn.teeshirt.Entity.Customer customer = null;
            if (orderDTO.getCustomerId() != null) {
                try {
                    customer = customerRepository.findById(orderDTO.getCustomerId()).orElse(null);
                    System.out.println("Found customer: " + (customer != null ? customer.getName() : "null"));
                } catch (Exception e) {
                    System.out.println("Error finding customer: " + e.getMessage());
                }
            }
            
            // Tạo đơn hàng với customer thực tế
            var order = orderService.createOrderFromDTO(orderDTO, customer);
            
            // Cập nhật payment thay vì tạo mới - tìm payment pending và cập nhật thành completed
            System.out.println("=== UPDATING PAYMENT FOR ORDER " + order.getOrderId() + " ===");
            List<Payment> existingPayments = paymentRepository.findByOrder_OrderId(order.getOrderId());
            System.out.println("Found " + existingPayments.size() + " existing payments");
            
            if (!existingPayments.isEmpty()) {
                Payment existingPayment = existingPayments.get(0);
                System.out.println("Payment ID: " + existingPayment.getPaymentId());
                System.out.println("Old status: " + existingPayment.getPaymentStatus());
                System.out.println("Old details: " + existingPayment.getPaymentDetails());
                System.out.println("Old transaction ID: " + existingPayment.getTransactionId());
                
                // Cập nhật payment status và thông tin
                existingPayment.setPaymentStatus("completed");
                existingPayment.setPaymentDate(LocalDateTime.now());
                existingPayment.setTransactionId(txnRef);
                existingPayment.setPaymentDetails("Thanh toán VNPay thành công");
                paymentRepository.save(existingPayment);
                
                System.out.println("Payment updated successfully to completed");
                System.out.println("New status: " + existingPayment.getPaymentStatus());
                System.out.println("New details: " + existingPayment.getPaymentDetails());
                System.out.println("New transaction ID: " + existingPayment.getTransactionId());
            } else {
                System.out.println("WARNING: No existing payment found for order " + order.getOrderId());
                // Fallback: tạo payment mới nếu không tìm thấy
                Payment payment = Payment.builder()
                        .order(order)
                        .paymentType(Payment.PaymentType.VNPAY)
                        .amount(new java.math.BigDecimal(amount))
                        .paymentStatus("completed")
                        .paymentDate(LocalDateTime.now())
                        .transactionId(txnRef)
                        .paymentDetails("Thanh toán VNPay thành công")
                        .build();
                paymentRepository.save(payment);
                System.out.println("Created new payment as fallback");
            }
            
            // Gửi email xác nhận
            if (order.getCustomer() != null && order.getCustomer().getEmail() != null) {
                String email = order.getCustomer().getEmail();
                String subject = "Xác nhận đơn hàng #" + order.getOrderId();
                StringBuilder body = new StringBuilder();
                body.append("Cảm ơn bạn đã thanh toán thành công đơn hàng tại TeeShirtVibe!\nMã đơn hàng: ")
                    .append(order.getOrderId());
                emailService.sendSimpleEmail(email, subject, body.toString());
            }
            
            return ResponseEntity.ok(Map.of(
                "status", "success",
                "orderId", order.getOrderId(),
                "message", "Tạo đơn hàng thành công"
            ));
            
        } catch (Exception e) {
            System.err.println("Error creating order after VNPay: " + e.getMessage());
            e.printStackTrace();
            return ResponseEntity.badRequest().body(Map.of("status", "error", "message", e.getMessage()));
        }
    }
}

