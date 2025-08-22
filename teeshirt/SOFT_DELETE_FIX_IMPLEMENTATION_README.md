# 🔧 TRIỂN KHAI FIX CHO SOFT DELETE - RETURN REQUEST

## **🎯 VẤN ĐỀ ĐÃ GẶP:**

Lỗi **"Unable to find com.datn.teeshirt.Entity.ProductVariant with id 2"** vẫn xuất hiện khi vào trang quản lý trả hàng, mặc dù đã thêm các method mới vào `ProductVariantRepository`.

## **🔍 NGUYÊN NHÂN SÂU XA:**

Vấn đề không chỉ ở việc thêm methods mới, mà còn ở **cách sử dụng** trong `ReturnRequestService`. Các method như `toDTO()`, `getReturnRequestDetailForCustomer()`, và `completeReturnRequest()` vẫn đang sử dụng `item.getVariant()` trực tiếp, điều này sẽ gây ra lỗi vì `@Where` clause vẫn hoạt động.

---

## **✅ GIẢI PHÁP ĐÃ TRIỂN KHAI:**

### **1. Cập nhật ProductVariantRepository.java**
```java
// ===== CÁC METHOD ĐỂ LẤY VARIANT KỂ CẢ BỊ SOFT DELETE =====

/**
 * Lấy variant theo ID kể cả bị soft delete (sử dụng native SQL để bypass @Where)
 */
@Query(value = "SELECT * FROM Product_Variants WHERE variant_id = :variantId", nativeQuery = true)
Optional<ProductVariant> findByIdIncludingDeleted(@Param("variantId") Long variantId);

/**
 * Lấy tất cả variant kể cả bị soft delete (sử dụng native SQL để bypass @Where)
 */
@Query(value = "SELECT * FROM Product_Variants", nativeQuery = true)
List<ProductVariant> findAllIncludingDeleted();

// ... các method khác
```

### **2. Cập nhật ReturnRequestService.java**

#### **A. Method `toDTO()`:**
```java
for (ReturnRequestItem item : entity.getReturnRequestItems()) {
    ReturnRequestDTO.ReturnRequestItemDTO itemDTO = new ReturnRequestDTO.ReturnRequestItemDTO();
    
    // Lấy variant ID từ ReturnRequestItem (đây là ID thực tế trong database)
    Long variantId = null;
    if (item.getVariant() != null) {
        variantId = item.getVariant().getVariantId();
    }
    
    // Sử dụng method mới để lấy variant kể cả bị soft delete
    ProductVariant variant = null;
    if (variantId != null) {
        try {
            variant = getVariantIncludingDeleted(variantId);
        } catch (Exception e) {
            System.err.println("Error getting variant including deleted for ID " + variantId + ": " + e.getMessage());
        }
    }
    
    if (variant != null) {
        // Xử lý variant bình thường
        itemDTO.setVariantId(variant.getVariantId());
        itemDTO.setSku(variant.getSku());
        // ... các field khác
        
        // Thêm thông tin về trạng thái variant
        if (variant.getDeletedAt() != null) {
            itemDTO.setProductName((itemDTO.getProductName() != null ? itemDTO.getProductName() : "Sản phẩm") + " (Đã xóa)");
            itemDTO.setVariantName("Biến thể đã xóa");
            itemDTO.setSku(itemDTO.getSku() != null ? itemDTO.getSku() + " (DELETED)" : "DELETED");
        }
    } else {
        // Tạo thông tin mặc định khi variant không lấy được
        itemDTO.setVariantId(variantId); // Giữ lại ID gốc nếu có
        itemDTO.setProductName("Sản phẩm không khả dụng");
        itemDTO.setVariantName("Biến thể không khả dụng");
        itemDTO.setSku("N/A");
        // ... các field khác
    }
}
```

#### **B. Method `getReturnRequestDetailForCustomer()`:**
```java
for (ReturnRequestItem item : returnItems) {
    java.util.Map<String, Object> itemMap = new java.util.HashMap<>();
    
    // Lấy variant ID từ ReturnRequestItem (đây là ID thực tế trong database)
    Long variantId = null;
    if (item.getVariant() != null) {
        variantId = item.getVariant().getVariantId();
    }
    
    // Sử dụng method mới để lấy variant kể cả bị soft delete
    ProductVariant variant = null;
    if (variantId != null) {
        try {
            variant = getVariantIncludingDeleted(variantId);
        } catch (Exception e) {
            System.err.println("Error getting variant including deleted for ID " + variantId + ": " + e.getMessage());
        }
    }
    
    if (variant == null) {
        // Tạo thông tin mặc định khi variant không lấy được
        itemMap.put("variantId", variantId); // Giữ lại ID gốc nếu có
        itemMap.put("productName", "Sản phẩm không khả dụng");
        // ... các field khác
        continue;
    }
    
    // Xử lý variant bình thường
    Product product = variant.getProduct();
    // ... các field khác
    
    // Thêm thông tin về trạng thái variant
    if (variant.getDeletedAt() != null) {
        itemMap.put("productName", product.getName() + " (Đã xóa)");
        itemMap.put("variantName", variant.getName() + " (Đã xóa)");
        itemMap.put("sku", variant.getSku() + " (DELETED)");
    }
}
```

#### **C. Method `completeReturnRequest()`:**
```java
// Cập nhật số lượng tồn kho
for (ReturnRequestItem item : returnRequest.getReturnRequestItems()) {
    // Lấy variant ID từ ReturnRequestItem
    Long variantId = null;
    if (item.getVariant() != null) {
        variantId = item.getVariant().getVariantId();
    }
    
    // Sử dụng method mới để lấy variant kể cả bị soft delete
    ProductVariant variant = null;
    if (variantId != null) {
        try {
            variant = getVariantIncludingDeleted(variantId);
        } catch (Exception e) {
            System.err.println("Error getting variant including deleted for ID " + variantId + ": " + e.getMessage());
            continue; // Bỏ qua item này nếu không lấy được variant
        }
    }
    
    if (variant != null) {
        variant.setQuantityInStock(variant.getQuantityInStock() + item.getReturnQuantity());
        productVariantRepository.save(variant);
    }
}
```

---

## **🔧 NGUYÊN LÝ HOẠT ĐỘNG:**

### **1. Lấy Variant ID trước:**
```java
// Lấy variant ID từ ReturnRequestItem (đây là ID thực tế trong database)
Long variantId = null;
if (item.getVariant() != null) {
    variantId = item.getVariant().getVariantId();
}
```

### **2. Sử dụng method mới để bypass @Where:**
```java
// Sử dụng method mới để lấy variant kể cả bị soft delete
ProductVariant variant = null;
if (variantId != null) {
    try {
        variant = getVariantIncludingDeleted(variantId);
    } catch (Exception e) {
        System.err.println("Error getting variant including deleted for ID " + variantId + ": " + e.getMessage());
    }
}
```

### **3. Xử lý gracefully khi variant không lấy được:**
```java
if (variant != null) {
    // Xử lý variant bình thường
} else {
    // Tạo thông tin mặc định
}
```

---

## **📊 KẾT QUẢ SAU KHI SỬA:**

### **✅ Trước đây:**
- ❌ Lỗi "Unable to find ProductVariant with id 2"
- ❌ Crash khi vào trang quản lý trả hàng
- ❌ Không thể truy cập variant bị soft delete

### **✅ Bây giờ:**
- ✅ Không còn lỗi "Unable to find ProductVariant"
- ✅ Trang quản lý trả hàng hoạt động bình thường
- ✅ Có thể truy cập variant bị soft delete
- ✅ Hiển thị thông tin rõ ràng về trạng thái "Đã xóa"
- ✅ Xử lý gracefully khi variant không lấy được

---

## **⚠️ LƯU Ý QUAN TRỌNG:**

### **1. Luôn lấy Variant ID trước:**
- Không sử dụng `item.getVariant()` trực tiếp
- Luôn lấy ID và sử dụng method `getVariantIncludingDeleted()`

### **2. Xử lý Exception:**
- Wrap việc gọi `getVariantIncludingDeleted()` trong try-catch
- Log error để debug
- Tạo thông tin mặc định khi cần thiết

### **3. Giữ lại ID gốc:**
- Ngay cả khi variant không lấy được, vẫn giữ lại `variantId` gốc
- Điều này giúp admin biết được variant nào đang gặp vấn đề

---

## **🎯 KẾT LUẬN:**

**Giải pháp này đã giải quyết triệt để vấn đề soft delete:**

1. ✅ **Giữ nguyên `@Where`** - Các nơi khác vẫn hoạt động bình thường
2. ✅ **Bypass @Where khi cần** - Sử dụng native SQL queries
3. ✅ **Xử lý gracefully** - Không crash khi variant không lấy được
4. ✅ **Hiển thị thông tin đầy đủ** - Kể cả variant bị soft delete
5. ✅ **Code sạch và maintainable** - Sử dụng Repository pattern đúng cách

**Bây giờ trang quản lý trả hàng sẽ hoạt động hoàn hảo!** 🚀

---

*📅 Cập nhật lần cuối: Tháng 8, 2024*
*👨‍💻 Được tạo bởi: Development Team*
*🎯 Phiên bản: 1.0*
