package com.datn.teeshirt.Utils;

import java.math.BigDecimal;
import java.util.HashMap;
import java.util.Map;

/**
 * Utility class cho validation dữ liệu
 */
public class ValidationUtils {
    
    /**
     * Validate giá sản phẩm
     */
    public static void validatePrice(BigDecimal price, String fieldName, Map<String, String> errors) {
        if (price == null) {
            errors.put(fieldName, "Giá không được để trống");
        } else if (price.compareTo(BigDecimal.ZERO) <= 0) {
            errors.put(fieldName, "Giá phải lớn hơn 0");
        }
        // Bỏ giới hạn giá tối đa
    }
    
    /**
     * Validate số lượng tồn kho
     */
    public static void validateStock(Integer stock, String fieldName, Map<String, String> errors) {
        if (stock == null) {
            errors.put(fieldName, "Số lượng tồn kho không được để trống");
        } else if (stock < 0) {
            errors.put(fieldName, "Số lượng tồn kho không được âm");
        } else if (stock > 10000) {
            errors.put(fieldName, "Số lượng tồn kho không được vượt quá 10,000");
        }
    }
    
    /**
     * Validate tên sản phẩm
     */
    public static void validateProductName(String name, String fieldName, Map<String, String> errors) {
        if (name == null || name.trim().isEmpty()) {
            errors.put(fieldName, "Tên sản phẩm không được để trống");
        } else if (name.trim().length() < 3) {
            errors.put(fieldName, "Tên sản phẩm phải có ít nhất 3 ký tự");
        } else if (name.trim().length() > 100) {
            errors.put(fieldName, "Tên sản phẩm không được vượt quá 100 ký tự");
        }
    }
    
    /**
     * Validate SKU
     */
    public static void validateSKU(String sku, String fieldName, Map<String, String> errors) {
        if (sku == null || sku.trim().isEmpty()) {
            errors.put(fieldName, "SKU không được để trống");
        } else if (sku.trim().length() < 3) {
            errors.put(fieldName, "SKU phải có ít nhất 3 ký tự");
        } else if (sku.trim().length() > 50) {
            errors.put(fieldName, "SKU không được vượt quá 50 ký tự");
        } else if (!sku.trim().matches("^[A-Z0-9\\-]+$")) {
            errors.put(fieldName, "SKU chỉ được chứa chữ hoa, số và dấu gạch ngang");
        }
    }
    
    /**
     * Validate barcode
     */
    public static void validateBarcode(String barcode, String fieldName, Map<String, String> errors) {
        if (barcode != null && !barcode.trim().isEmpty()) {
            if (barcode.trim().length() < 10) {
                errors.put(fieldName, "Barcode phải có ít nhất 10 ký tự");
            } else if (barcode.trim().length() > 50) {
                errors.put(fieldName, "Barcode không được vượt quá 50 ký tự");
            } else if (!barcode.trim().matches("^[A-Z0-9]+$")) {
                errors.put(fieldName, "Barcode chỉ được chứa chữ hoa và số");
            }
        }
    }
    
    /**
     * Validate mô tả
     */
    public static void validateDescription(String description, String fieldName, int maxLength, Map<String, String> errors) {
        if (description != null && description.length() > maxLength) {
            errors.put(fieldName, "Mô tả không được vượt quá " + maxLength + " ký tự");
        }
    }
    
    /**
     * Kiểm tra xem có lỗi validation không
     */
    public static boolean hasErrors(Map<String, String> errors) {
        return errors != null && !errors.isEmpty();
    }
    
    /**
     * Tạo message lỗi từ Map errors
     */
    public static String createErrorMessage(Map<String, String> errors) {
        if (errors == null || errors.isEmpty()) {
            return "";
        }
        
        return errors.entrySet().stream()
                .map(entry -> entry.getKey() + ": " + entry.getValue())
                .reduce((a, b) -> a + "; " + b)
                .orElse("");
    }
    
    /**
     * Validate email
     */
    public static void validateEmail(String email, String fieldName, Map<String, String> errors) {
        if (email == null || email.trim().isEmpty()) {
            errors.put(fieldName, "Email không được để trống");
        } else if (!email.trim().matches("^[A-Za-z0-9+_.-]+@(.+)$")) {
            errors.put(fieldName, "Email không đúng định dạng");
        }
    }
    
    /**
     * Validate số điện thoại
     */
    public static void validatePhone(String phone, String fieldName, Map<String, String> errors) {
        if (phone == null || phone.trim().isEmpty()) {
            errors.put(fieldName, "Số điện thoại không được để trống");
        } else if (!phone.trim().matches("^[0-9]{10,11}$")) {
            errors.put(fieldName, "Số điện thoại không đúng định dạng (10-11 số)");
        }
    }
}
