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
import java.util.stream.Collectors;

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
     * Lấy thông tin biến thể
     */
    @GetMapping("/{variantId}")
    public ResponseEntity<ResponseObject> getVariant(@PathVariable Long variantId) {
        try {
            ProductVariantDTO variant = productService.getVariantById(variantId);
            List<ProductImageDTO> images = productService.getImagesByVariantId(variantId);
            
            Map<String, Object> response = Map.of(
                "variant", variant,
                "images", images
            );
            
            if (variant == null) {
                return ResponseEntity.ok(new ResponseObject(
                    "error", 
                    "Không tìm thấy biến thể", 
                    null
                ));
            }
            
            return ResponseEntity.ok(new ResponseObject(
                "ok",
                "Lấy thông tin biến thể thành công",
                response
            ));
            
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new ResponseObject(
                "error",
                "Lỗi khi lấy thông tin biến thể: " + e.getMessage(),
                null
            ));
        }
    }

    /**
     * Lấy ảnh của biến thể
     */
    @GetMapping("/{variantId}/variant-images")
    public ResponseEntity<ResponseObject> getVariantImages(@PathVariable Long variantId) {
        try {
            List<ProductImageDTO> images = productService.getImagesByVariantId(variantId);
            
            return ResponseEntity.ok(new ResponseObject(
                "ok",
                "Lấy ảnh biến thể thành công",
                images
            ));
            
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new ResponseObject(
                "error",
                "Lỗi khi lấy ảnh biến thể: " + e.getMessage(),
                null
            ));
        }
    }

    /**
     * Upload ảnh cho biến thể
     */
    @PostMapping("/{variantId}/variant-images")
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
     * Test endpoint để kiểm tra routing
     */
    @GetMapping("/test")
    public ResponseEntity<ResponseObject> testEndpoint() {
        return ResponseEntity.ok(new ResponseObject(
            "ok",
            "Test endpoint hoạt động",
            "AdminAPI ProductVariantAPI is working"
        ));
    }

    /**
     * Xóa ảnh của biến thể
     */
    @DeleteMapping("/delete-variant-image/{imageId}")
    public ResponseEntity<ResponseObject> deleteVariantImage(@PathVariable Long imageId) {
        try {
            System.out.println("Deleting variant image with ID: " + imageId);
            productService.deleteImage(imageId);
            
            return ResponseEntity.ok(new ResponseObject(
                "ok",
                "Xóa ảnh thành công",
                null
            ));
            
        } catch (Exception e) {
            System.err.println("Error deleting variant image: " + e.getMessage());
            e.printStackTrace();
            return ResponseEntity.badRequest().body(new ResponseObject(
                "error",
                "Lỗi khi xóa ảnh: " + e.getMessage(),
                null
            ));
        }
    }

    /**
     * Cập nhật biến thể
     */
    @PutMapping("/{variantId}")
    public ResponseEntity<ResponseObject> updateVariant(@PathVariable Long variantId, @RequestBody ProductVariantDTO variantDTO) {
        try {
            System.out.println("=== UPDATE VARIANT ===");
            System.out.println("Variant ID: " + variantId);
            System.out.println("Received DTO: " + variantDTO);
            System.out.println("DTO fields:");
            System.out.println("  - name: " + variantDTO.getName());
            System.out.println("  - sku: " + variantDTO.getSku());
            System.out.println("  - barcode: " + variantDTO.getBarcode());
            System.out.println("  - price: " + variantDTO.getPrice());
            System.out.println("  - discountPrice: " + variantDTO.getDiscountPrice());
            System.out.println("  - discountPriceStartAt: " + variantDTO.getDiscountPriceStartAt());
            System.out.println("  - discountPriceEndAt: " + variantDTO.getDiscountPriceEndAt());
            System.out.println("  - quantityInStock: " + variantDTO.getQuantityInStock());
            System.out.println("  - isActive: " + variantDTO.getIsActive());
            System.out.println("  - colorId: " + variantDTO.getColorId());
            System.out.println("  - sizeId: " + variantDTO.getSizeId());
            
            variantDTO.setVariantId(variantId);
            ProductVariantDTO updatedVariant = productService.updateVariant(variantId, variantDTO);
            
            System.out.println("Update successful: " + updatedVariant);
            
            return ResponseEntity.ok(new ResponseObject(
                "ok",
                "Cập nhật biến thể thành công",
                updatedVariant
            ));
            
        } catch (Exception e) {
            System.err.println("=== UPDATE VARIANT ERROR ===");
            System.err.println("Error: " + e.getMessage());
            e.printStackTrace();
            
            return ResponseEntity.badRequest().body(new ResponseObject(
                "error",
                "Lỗi khi cập nhật biến thể: " + e.getMessage(),
                null
            ));
        }
    }

    /**
     * Xóa biến thể
     */
    @DeleteMapping("/{variantId}")
    public ResponseEntity<ResponseObject> deleteVariant(@PathVariable Long variantId) {
        try {
            productService.deleteVariant(variantId);
            
            return ResponseEntity.ok(new ResponseObject(
                "ok",
                "Xóa biến thể thành công",
                null
            ));
            
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new ResponseObject(
                "error",
                "Lỗi khi xóa biến thể: " + e.getMessage(),
                null
            ));
        }
    }

    /**
     * Cập nhật giá hàng loạt
     */
    @PutMapping("/bulk-update-price")
    public ResponseEntity<ResponseObject> bulkUpdatePrice(@RequestBody Map<String, Object> request) {
        try {
            @SuppressWarnings("unchecked")
            List<Long> variantIds = (List<Long>) request.get("variantIds");
            String priceStr = (String) request.get("price");

            Double price = priceStr != null && !priceStr.isEmpty() ? Double.parseDouble(priceStr) : null;

            productService.bulkUpdatePrice(variantIds, price);
            return ResponseEntity.ok(new ResponseObject("ok", "Cập nhật giá hàng loạt thành công", null));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new ResponseObject(
                "error", "Lỗi khi cập nhật giá hàng loạt: " + e.getMessage(), null));
        }
    }

    /**
     * Cập nhật số lượng hàng loạt
     */
    @PutMapping("/bulk-update-stock")
    public ResponseEntity<ResponseObject> bulkUpdateStock(@RequestBody Map<String, Object> request) {
        try {
            @SuppressWarnings("unchecked")
            List<Long> variantIds = (List<Long>) request.get("variantIds");
            String stockStr = (String) request.get("stock");

            Integer stock = stockStr != null && !stockStr.isEmpty() ? Integer.parseInt(stockStr) : null;

            productService.bulkUpdateStock(variantIds, stock);
            return ResponseEntity.ok(new ResponseObject("ok", "Cập nhật số lượng hàng loạt thành công", null));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new ResponseObject(
                "error", "Lỗi khi cập nhật số lượng hàng loạt: " + e.getMessage(), null));
        }
    }

    /**
     * Xóa biến thể hàng loạt
     */
    @DeleteMapping("/bulk-delete")
    public ResponseEntity<ResponseObject> bulkDeleteVariants(@RequestBody Map<String, Object> request) {
        try {
            List<Long> variantIds = ((List<?>) request.get("variantIds")).stream()
                    .map(id -> Long.valueOf(id.toString()))
                    .collect(Collectors.toList());

            productService.bulkDeleteVariants(variantIds);
            return ResponseEntity.ok(new ResponseObject("ok", "Xóa biến thể hàng loạt thành công", null));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new ResponseObject(
                "error", "Lỗi khi xóa biến thể hàng loạt: " + e.getMessage(), null));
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