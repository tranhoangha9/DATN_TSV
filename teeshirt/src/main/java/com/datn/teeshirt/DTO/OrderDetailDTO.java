package com.datn.teeshirt.DTO;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

public class OrderDetailDTO {
    private Long orderId;
    private String status;
    private String orderType;
    private BigDecimal totalAmount;
    private BigDecimal shippingFee;
    private BigDecimal discountAmount;
    private BigDecimal finalAmount;
    private String note;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    
    // Customer info
    private String customerName;
    private String customerEmail;
    private String customerPhone;
    
    // Shipping address
    private String shippingName;
    private String shippingPhone;
    private String shippingAddress;
    private String shippingProvinceId;
    private String shippingWardId;
    private String shippingProvinceName;
    private String shippingWardName;
    private String shippingFullAddress;
    private String shippingNote;
    
    // Order items
    private List<OrderItemDetailDTO> orderItems;
    
    // Payment info
    private String paymentType;
    private String paymentStatus;
    private BigDecimal paymentAmount;
    private LocalDateTime paymentDate;
    private String transactionId;
    private String paymentDetails;
    
    // Refund info sẽ được lưu trong paymentDetails
    
    // Additional fields for customer view (simplified)
    private List<Map<String, Object>> items;
    
    // Constructors
    public OrderDetailDTO() {}
    
    // Getters and Setters
    public Long getOrderId() { return orderId; }
    public void setOrderId(Long orderId) { this.orderId = orderId; }
    
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    
    public String getOrderType() { return orderType; }
    public void setOrderType(String orderType) { this.orderType = orderType; }
    
    public BigDecimal getTotalAmount() { return totalAmount; }
    public void setTotalAmount(BigDecimal totalAmount) { this.totalAmount = totalAmount; }
    
    public BigDecimal getShippingFee() { return shippingFee; }
    public void setShippingFee(BigDecimal shippingFee) { this.shippingFee = shippingFee; }
    
    public BigDecimal getDiscountAmount() { return discountAmount; }
    public void setDiscountAmount(BigDecimal discountAmount) { this.discountAmount = discountAmount; }
    
    public BigDecimal getFinalAmount() { return finalAmount; }
    public void setFinalAmount(BigDecimal finalAmount) { this.finalAmount = finalAmount; }
    
    public String getNote() { return note; }
    public void setNote(String note) { this.note = note; }
    
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    
    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
    
    public String getCustomerName() { return customerName; }
    public void setCustomerName(String customerName) { this.customerName = customerName; }
    
    public String getCustomerEmail() { return customerEmail; }
    public void setCustomerEmail(String customerEmail) { this.customerEmail = customerEmail; }
    
    public String getCustomerPhone() { return customerPhone; }
    public void setCustomerPhone(String customerPhone) { this.customerPhone = customerPhone; }
    
    public String getShippingName() { return shippingName; }
    public void setShippingName(String shippingName) { this.shippingName = shippingName; }
    
    public String getShippingPhone() { return shippingPhone; }
    public void setShippingPhone(String shippingPhone) { this.shippingPhone = shippingPhone; }
    
    public String getShippingAddress() { return shippingAddress; }
    public void setShippingAddress(String shippingAddress) { this.shippingAddress = shippingAddress; }
    
    public String getShippingProvinceId() { return shippingProvinceId; }
    public void setShippingProvinceId(String shippingProvinceId) { this.shippingProvinceId = shippingProvinceId; }
    
    public String getShippingWardId() { return shippingWardId; }
    public void setShippingWardId(String shippingWardId) { this.shippingWardId = shippingWardId; }
    
    public String getShippingProvinceName() { return shippingProvinceName; }
    public void setShippingProvinceName(String shippingProvinceName) { this.shippingProvinceName = shippingProvinceName; }
    
    public String getShippingWardName() { return shippingWardName; }
    public void setShippingWardName(String shippingWardName) { this.shippingWardName = shippingWardName; }
    
    public String getShippingFullAddress() { return shippingFullAddress; }
    public void setShippingFullAddress(String shippingFullAddress) { this.shippingFullAddress = shippingFullAddress; }
    
    public String getShippingNote() { return shippingNote; }
    public void setShippingNote(String shippingNote) { this.shippingNote = shippingNote; }
    
    public List<OrderItemDetailDTO> getOrderItems() { return orderItems; }
    public void setOrderItems(List<OrderItemDetailDTO> orderItems) { this.orderItems = orderItems; }
    
    public String getPaymentType() { return paymentType; }
    public void setPaymentType(String paymentType) { this.paymentType = paymentType; }
    
    public String getPaymentStatus() { return paymentStatus; }
    public void setPaymentStatus(String paymentStatus) { this.paymentStatus = paymentStatus; }
    
    public BigDecimal getPaymentAmount() { return paymentAmount; }
    public void setPaymentAmount(BigDecimal paymentAmount) { this.paymentAmount = paymentAmount; }
    
    public LocalDateTime getPaymentDate() { return paymentDate; }
    public void setPaymentDate(LocalDateTime paymentDate) { this.paymentDate = paymentDate; }
    
    public String getTransactionId() { return transactionId; }
    public void setTransactionId(String transactionId) { this.transactionId = transactionId; }
    
    public String getPaymentDetails() { return paymentDetails; }
    public void setPaymentDetails(String paymentDetails) { this.paymentDetails = paymentDetails; }
    
    // Refund info methods - sử dụng paymentDetails để lưu thông tin
    public BigDecimal getRefundAmount() { return null; } // Không sử dụng
    public void setRefundAmount(BigDecimal refundAmount) { } // Không sử dụng
    
    public String getRefundReason() { return null; } // Không sử dụng
    public void setRefundReason(String refundReason) { } // Không sử dụng
    
    public LocalDateTime getRefundDate() { return null; } // Không sử dụng
    public void setRefundDate(LocalDateTime refundDate) { } // Không sử dụng
    
    public String getRefundProcessedBy() { return null; } // Không sử dụng
    public void setRefundProcessedBy(String refundProcessedBy) { } // Không sử dụng
    
    public String getRefundDetails() { return null; } // Không sử dụng
    public void setRefundDetails(String refundDetails) { } // Không sử dụng
    

    
    public List<Map<String, Object>> getItems() { return items; }
    public void setItems(List<Map<String, Object>> items) { this.items = items; }
} 