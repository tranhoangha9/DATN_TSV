package com.datn.teeshirt.DTO;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ReturnRequestDTO {
    private Long returnId;
    private Long orderId;
    private Long customerId;
    private String returnReason;
    private String returnStatus;
    private String returnType;
    private java.math.BigDecimal refundAmount;
    private String refundStatus;
    private Integer returnQuantity;
    private String requestDate;
    private String returnNote;
    private String returnImages;
    private java.util.List<ReturnRequestItemDTO> returnItems;
    
    
    private String customerName;
    private String customerPhone;
    private String customerEmail;
    
    
    private String orderDate;
    private String orderStatus;
    private String orderType;
    private java.math.BigDecimal orderTotal;
    private java.math.BigDecimal orderFinalAmount;
    
    
    private String adminNote;
    private String rejectionReason;
    private String approvedDate;
    private String rejectedDate;
    private String completedDate;
    
    
    private Integer productCount;
    private java.math.BigDecimal totalAmount;

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ReturnRequestItemDTO {
        private Long variantId;
        private Integer returnQuantity;
        private String itemReturnReason;
        private String productCondition; 
        
        
        private String productName;
        private String variantName;
        private String sku;
        private String color;
        private String size;
        private java.math.BigDecimal price;
        private java.util.List<String> images;
    }
}
