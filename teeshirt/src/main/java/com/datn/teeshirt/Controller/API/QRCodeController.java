package com.datn.teeshirt.Controller.API;

import com.datn.teeshirt.Service.QRCodeService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/qrcode")
public class QRCodeController {
    
    @Autowired
    private QRCodeService qrCodeService;
    
    /**
     * Tạo QR code cho một biến thể
     */
    @GetMapping("/variant/{variantId}")
    public ResponseEntity<byte[]> generateQRCodeForVariant(@PathVariable Long variantId) {
        try {
            byte[] qrCodeImage = qrCodeService.generateQRCodeForVariant(variantId);
            return ResponseEntity.ok()
                .contentType(MediaType.IMAGE_PNG)
                .body(qrCodeImage);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }
    
    /**
     * Tạo QR codes cho nhiều biến thể
     */
    @PostMapping("/variants/batch")
    public ResponseEntity<List<QRCodeData>> generateQRCodesForVariants(
            @RequestBody List<Long> variantIds) {
        try {
            List<QRCodeData> qrCodes = qrCodeService.generateQRCodesForVariants(variantIds);
            return ResponseEntity.ok(qrCodes);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }
    
    /**
     * Lấy danh sách biến thể của sản phẩm
     */
    @GetMapping("/product/{productId}/variants")
    public ResponseEntity<List<ProductVariantDTO>> getProductVariants(@PathVariable Long productId) {
        try {
            List<ProductVariantDTO> variants = qrCodeService.getProductVariants(productId);
            return ResponseEntity.ok(variants);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    /**
     * Lấy thông tin biến thể theo ID (cho counter-sale)
     */
    @GetMapping("/variant/{variantId}/info")
    public ResponseEntity<VariantInfoDTO> getVariantInfo(@PathVariable Long variantId) {
        try {
            VariantInfoDTO variantInfo = qrCodeService.getVariantInfo(variantId);
            if (variantInfo != null) {
                return ResponseEntity.ok(variantInfo);
            } else {
                return ResponseEntity.notFound().build();
            }
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }
    
    /**
     * DTO cho QR code data
     */
    public static class QRCodeData {
        private Long variantId;
        private String qrCodeUrl;
        private String sku;
        private String barcode;
        
        public QRCodeData(Long variantId, String qrCodeUrl, String sku, String barcode) {
            this.variantId = variantId;
            this.qrCodeUrl = qrCodeUrl;
            this.sku = sku;
            this.barcode = barcode;
        }
        
        // Getters and setters
        public Long getVariantId() { return variantId; }
        public void setVariantId(Long variantId) { this.variantId = variantId; }
        
        public String getQrCodeUrl() { return qrCodeUrl; }
        public void setQrCodeUrl(String qrCodeUrl) { this.qrCodeUrl = qrCodeUrl; }
        
        public String getSku() { return sku; }
        public void setSku(String sku) { this.sku = sku; }
        
        public String getBarcode() { return barcode; }
        public void setBarcode(String barcode) { this.barcode = barcode; }
    }
    
    /**
     * DTO cho Product Variant
     */
    public static class ProductVariantDTO {
        private Long variantId;
        private String sku;
        private String barcode;
        private String colorName;
        private String sizeName;
        private Double price;
        private Integer quantityInStock;
        
        public ProductVariantDTO(Long variantId, String sku, String barcode, 
                               String colorName, String sizeName, Double price, Integer quantityInStock) {
            this.variantId = variantId;
            this.sku = sku;
            this.barcode = barcode;
            this.colorName = colorName;
            this.sizeName = sizeName;
            this.price = price;
            this.quantityInStock = quantityInStock;
        }
        
        // Getters and setters
        public Long getVariantId() { return variantId; }
        public void setVariantId(Long variantId) { this.variantId = variantId; }
        
        public String getSku() { return sku; }
        public void setSku(String sku) { this.sku = sku; }
        
        public String getBarcode() { return barcode; }
        public void setBarcode(String barcode) { this.barcode = barcode; }
        
        public String getColorName() { return colorName; }
        public void setColorName(String colorName) { this.colorName = colorName; }
        
        public String getSizeName() { return sizeName; }
        public void setSizeName(String sizeName) { this.sizeName = sizeName; }
        
        public Double getPrice() { return price; }
        public void setPrice(Double price) { this.price = price; }
        
        public Integer getQuantityInStock() { return quantityInStock; }
        public void setQuantityInStock(Integer quantityInStock) { this.quantityInStock = quantityInStock; }
    }

    /**
     * DTO cho Variant Info (cho counter-sale)
     */
    public static class VariantInfoDTO {
        private Long variantId;
        private String sku;
        private String barcode;
        private String productName;
        private String colorName;
        private String sizeName;
        private Double price;
        private Integer quantityInStock;
        
        public VariantInfoDTO(Long variantId, String sku, String barcode, String productName,
                             String colorName, String sizeName, Double price, Integer quantityInStock) {
            this.variantId = variantId;
            this.sku = sku;
            this.barcode = barcode;
            this.productName = productName;
            this.colorName = colorName;
            this.sizeName = sizeName;
            this.price = price;
            this.quantityInStock = quantityInStock;
        }
        
        // Getters and setters
        public Long getVariantId() { return variantId; }
        public void setVariantId(Long variantId) { this.variantId = variantId; }
        
        public String getSku() { return sku; }
        public void setSku(String sku) { this.sku = sku; }
        
        public String getBarcode() { return barcode; }
        public void setBarcode(String barcode) { this.barcode = barcode; }
        
        public String getProductName() { return productName; }
        public void setProductName(String productName) { this.productName = productName; }
        
        public String getColorName() { return colorName; }
        public void setColorName(String colorName) { this.colorName = colorName; }
        
        public String getSizeName() { return sizeName; }
        public void setSizeName(String sizeName) { this.sizeName = sizeName; }
        
        public Double getPrice() { return price; }
        public void setPrice(Double price) { this.price = price; }
        
        public Integer getQuantityInStock() { return quantityInStock; }
        public void setQuantityInStock(Integer quantityInStock) { this.quantityInStock = quantityInStock; }
    }
} 