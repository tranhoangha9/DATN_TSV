package com.datn.teeshirt.Controller.API.AdminAPI;

import com.datn.teeshirt.DTO.ProductVariantDTO;
import com.datn.teeshirt.DTO.ProductImageDTO;
import com.datn.teeshirt.Service.ProductService;
import com.datn.teeshirt.Controller.ResponseObject;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/variants")
public class ProductVariantAPI {

    @Autowired
    private ProductService productService;

    /**
     * Tạo biến thể hàng loạt
     */
    @PostMapping("/bulk-create/{productId}")
    public ResponseEntity<ResponseObject> createBulkVariants(
            @PathVariable Long productId,
            @RequestBody List<Map<String, Object>> variants) {
        
        try {
            List<ProductVariantDTO> createdVariants = productService.generateVariantsFromCombinations(productId, variants);
            
            return ResponseEntity.ok(new ResponseObject(
                "ok",
                "Tạo biến thể thành công",
                createdVariants
            ));
            
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new ResponseObject(
                "error",
                "Lỗi khi tạo biến thể: " + e.getMessage(),
                null
            ));
        }
    }

    /**
     * Upload ảnh cho biến thể
     */
    @PostMapping("/{variantId}/images")
    public ResponseEntity<ResponseObject> uploadVariantImages(
            @PathVariable Long variantId,
            @RequestParam("images") MultipartFile[] images) {
        
        try {
            List<ProductImageDTO> uploadedImages = productService.uploadVariantImages(variantId, images);
            
            return ResponseEntity.ok(new ResponseObject(
                "ok",
                "Upload ảnh thành công",
                uploadedImages
            ));
            
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new ResponseObject(
                "error",
                "Lỗi khi upload ảnh: " + e.getMessage(),
                null
            ));
        }
    }

    /**
     * Kiểm tra SKU/Barcode trùng lặp
     */
    @PostMapping("/check-duplicates")
    public ResponseEntity<ResponseObject> checkDuplicates(@RequestBody Map<String, Object> request) {
        try {
            String sku = (String) request.get("sku");
            String barcode = (String) request.get("barcode");
            
            boolean skuExists = false;
            boolean barcodeExists = false;
            
            if (sku != null && !sku.trim().isEmpty()) {
                skuExists = productService.checkSkuExists(sku);
            }
            
            if (barcode != null && !barcode.trim().isEmpty()) {
                barcodeExists = productService.checkBarcodeExists(barcode);
            }
            
            Map<String, Boolean> result = Map.of(
                "skuExists", skuExists,
                "barcodeExists", barcodeExists
            );
            
            return ResponseEntity.ok(new ResponseObject(
                "ok",
                "Kiểm tra trùng lặp thành công",
                result
            ));
            
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new ResponseObject(
                "error",
                "Lỗi khi kiểm tra trùng lặp: " + e.getMessage(),
                null
            ));
        }
    }
    
    // Lấy danh sách biến thể của sản phẩm
    @GetMapping("/products/{productId}/variants")
    public ResponseEntity<ResponseObject> getProductVariants(@PathVariable Long productId) {
        try {
            List<ProductVariantDTO> variants = productService.getVariantsByProductId(productId);
            return ResponseEntity.ok(new ResponseObject("ok", "Lấy danh sách biến thể thành công", variants));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new ResponseObject("error", "Lỗi: " + e.getMessage(), null));
        }
    }
} 