package com.datn.teeshirt.Controller.Client;

import java.io.UnsupportedEncodingException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.Enumeration;
import java.util.HashMap;
import java.util.Map;

import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;

import com.datn.teeshirt.Config.VNPAYConfig;
import com.datn.teeshirt.DTO.PaymentResultDTO;
import com.datn.teeshirt.Entity.Payment;
import com.datn.teeshirt.Repository.OrderRepository;
import com.datn.teeshirt.Repository.PaymentRepository;
import com.datn.teeshirt.Service.EmailService;

import jakarta.servlet.http.HttpServletRequest;

@Controller
public class PaymentController {

    private final PaymentRepository paymentRepository;
    private final OrderRepository orderRepository;
    private final EmailService emailService;

    public PaymentController(PaymentRepository paymentRepository, OrderRepository orderRepository, EmailService emailService) {
        this.paymentRepository = paymentRepository;
        this.orderRepository = orderRepository;
        this.emailService = emailService;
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
                // Cập nhật trạng thái payment và order
                String txnRef = fields.get("vnp_TxnRef").toString();
                System.out.println("VNPay TxnRef (OrderId): " + txnRef);
                // Tìm payment bằng orderId (txnRef chính là orderId)
                java.util.List<Payment> payments = paymentRepository.findByOrder_OrderId(Long.parseLong(txnRef));
                System.out.println("Found payments: " + (payments != null ? payments.size() : 0));
                if (payments != null && !payments.isEmpty()) {
                    Payment payment = payments.get(0);
                    System.out.println("Updating payment for order: " + payment.getOrder().getOrderId());
                    payment.setPaymentStatus("completed");
                    payment.setPaymentDate(LocalDateTime.now());
                    payment.setTransactionId(txnRef); // Lưu transactionId từ VNPay
                    paymentRepository.save(payment);
                    // Cập nhật trạng thái đơn hàng
                    if (payment.getOrder() != null) {
                        payment.getOrder().setStatus("pending");
                        orderRepository.save(payment.getOrder());
                        System.out.println("Order status updated to confirmed");
                        // Gửi email xác nhận đơn hàng khi thanh toán thành công
                        if (payment.getOrder().getCustomer() != null && payment.getOrder().getCustomer().getEmail() != null) {
                            String email = payment.getOrder().getCustomer().getEmail();
                            String subject = "Xác nhận đơn hàng #" + payment.getOrder().getOrderId();
                            StringBuilder body = new StringBuilder();
                            body.append("Cảm ơn bạn đã thanh toán thành công đơn hàng tại TeeShirtVibe!\nMã đơn hàng: ")
                                .append(payment.getOrder().getOrderId());
                            // Có thể bổ sung thêm thông tin đơn hàng nếu muốn
                            emailService.sendSimpleEmail(email, subject, body.toString());
                        }
                    }
                } else {
                    System.out.println("No payment found for orderId: " + txnRef);
                }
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
}

