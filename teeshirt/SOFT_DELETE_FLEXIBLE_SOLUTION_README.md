# 🔧 GIẢI PHÁP LINH HOẠT CHO SOFT DELETE

## **🎯 VẤN ĐỀ GẶP PHẢI:**

### **Khi có `@Where(clause = "deleted_at IS NULL")`:**
- ✅ Các nơi khác hiển thị đúng (chỉ hiển thị variant còn hoạt động)
- ❌ Quản lý trả hàng không chạy được (không thể truy cập variant bị soft delete)

### **Khi xóa `@Where(clause = "deleted_at IS NULL")`:**
- ✅ Quản lý trả hàng chạy được (có thể truy cập variant bị soft delete)
- ❌ Các nơi khác hiển thị cả variant đã xóa (không mong muốn)

---

## **💡 GIẢI PHÁP TỐI ƯU:**

Thay vì xóa hoàn toàn `@Where`, chúng ta sử dụng **cách tiếp cận linh hoạt**:

### **1. Giữ nguyên `@Where` trong Entity**
```java
@Entity
@Table(name = "Product_Variants")
@Where(clause = "deleted_at IS NULL")  // ← GIỮ NGUYÊN
public class ProductVariant {
    // ... các field khác
}
```

### **2. Thêm custom query methods trong Repository**
```java
@Repository
public interface ProductVariantRepository extends JpaRepository<ProductVariant, Long> {
    
    // ===== CÁC METHOD MẶC ĐỊNH (TUÂN THỦ @Where) =====
    List<ProductVariant> findByProduct_ProductId(Long productId);  // Chỉ lấy active
    
    // ===== CÁC METHOD ĐỂ LẤY KỂ CẢ BỊ SOFT DELETE =====
    @Query(value = "SELECT * FROM Product_Variants WHERE variant_id = :variantId", nativeQuery = true)
    Optional<ProductVariant> findByIdIncludingDeleted(@Param("variantId") Long variantId);
    
    @Query(value = "SELECT * FROM Product_Variants", nativeQuery = true)
    List<ProductVariant> findAllIncludingDeleted();
    
    @Query(value = "SELECT * FROM Product_Variants WHERE product_id = :productId", nativeQuery = true)
    List<ProductVariant> findByProductIdIncludingDeleted(@Param("productId") Long productId);
}
```

### **3. Sử dụng method phù hợp trong Service**
```java
@Service
public class ReturnRequestService {
    
    // Khi cần lấy variant bình thường (chỉ active)
    public List<ProductVariant> getActiveVariants(Long productId) {
        return productVariantRepository.findByProduct_ProductId(productId);
    }
    
    // Khi cần lấy variant kể cả bị soft delete
    public ProductVariant getVariantIncludingDeleted(Long variantId) {
        Optional<ProductVariant> variantOpt = productVariantRepository.findByIdIncludingDeleted(variantId);
        return variantOpt.orElse(null);
    }
}
```

---

## **🔧 CÁCH THỰC HIỆN:**

### **Bước 1: Giữ nguyên `@Where` trong ProductVariant.java**
```java
@Entity
@Table(name = "Product_Variants")
@Where(clause = "deleted_at IS NULL")  // ← KHÔNG XÓA
public class ProductVariant {
    // ... code giữ nguyên
}
```

### **Bước 2: Thêm methods mới vào ProductVariantRepository.java**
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

/**
 * Lấy variant theo product ID kể cả bị soft delete
 */
@Query(value = "SELECT * FROM Product_Variants WHERE product_id = :productId", nativeQuery = true)
List<ProductVariant> findByProductIdIncludingDeleted(@Param("productId") Long productId);

/**
 * Lấy variant theo barcode kể cả bị soft delete
 */
@Query(value = "SELECT * FROM Product_Variants WHERE barcode = :barcode", nativeQuery = true)
Optional<ProductVariant> findByBarcodeIncludingDeleted(@Param("barcode") String barcode);

/**
 * Lấy variant theo SKU kể cả bị soft delete
 */
@Query(value = "SELECT * FROM Product_Variants WHERE sku = :sku", nativeQuery = true)
Optional<ProductVariant> findBySkuIncludingDeleted(@Param("sku") String sku);

/**
 * Lấy variant theo product, color, size kể cả bị soft delete
 */
@Query(value = "SELECT pv.* FROM Product_Variants pv " +
               "JOIN Products p ON pv.product_id = p.product_id " +
               "JOIN Colors c ON pv.color_id = c.color_id " +
               "JOIN Sizes s ON pv.size_id = s.size_id " +
               "WHERE p.product_id = :productId AND c.color_id = :colorId AND s.size_id = :sizeId", 
       nativeQuery = true)
Optional<ProductVariant> findByProductAndColorAndSizeIncludingDeleted(
    @Param("productId") Long productId, 
    @Param("colorId") Long colorId, 
    @Param("sizeId") Long sizeId);
```

### **Bước 3: Cập nhật ReturnRequestService.java**
```java
// Thay thế method cũ sử dụng EntityManager
public ProductVariant getVariantIncludingDeleted(Long variantId) {
    try {
        // Sử dụng method mới từ ProductVariantRepository để bypass @Where clause
        Optional<ProductVariant> variantOpt = productVariantRepository.findByIdIncludingDeleted(variantId);
        return variantOpt.orElse(null);
    } catch (Exception e) {
        System.err.println("Error getting variant including deleted: " + e.getMessage());
        return null;
    }
}

public List<ProductVariant> getAllVariantsIncludingDeleted() {
    try {
        // Sử dụng method mới từ ProductVariantRepository để bypass @Where clause
        return productVariantRepository.findAllIncludingDeleted();
    } catch (Exception e) {
        System.err.println("Error getting all variants including deleted: " + e.getMessage());
        return new ArrayList<>();
    }
}
```

---

## **📊 KẾT QUẢ SAU KHI ÁP DỤNG:**

### **✅ Quản lý trả hàng:**
- ✅ Có thể truy cập variant bị soft delete
- ✅ Hiển thị thông tin rõ ràng về trạng thái "Đã xóa"
- ✅ Không còn crash khi vào trang quản lý trả hàng

### **✅ Các nơi khác:**
- ✅ Chỉ hiển thị variant còn hoạt động
- ✅ Không hiển thị variant đã bị xóa
- ✅ Hoạt động bình thường như trước

### **✅ Code sạch hơn:**
- ✅ Không còn sử dụng EntityManager
- ✅ Sử dụng Repository pattern đúng cách
- ✅ Dễ maintain và mở rộng

---

## **🎯 NGUYÊN LÝ HOẠT ĐỘNG:**

### **1. @Where Clause:**
- **Mặc định**: Tất cả JPA queries đều tuân thủ `@Where(clause = "deleted_at IS NULL")`
- **Kết quả**: Chỉ lấy được variant còn hoạt động

### **2. Native SQL Queries:**
- **Bypass @Where**: Sử dụng `@Query(value = "...", nativeQuery = true)`
- **Kết quả**: Có thể lấy được cả variant bị soft delete

### **3. Lựa chọn method:**
- **Khi cần variant active**: Sử dụng method mặc định
- **Khi cần variant kể cả deleted**: Sử dụng method có `IncludingDeleted`

---

## **🔍 CÁCH SỬ DỤNG:**

### **Trong ReturnRequestService:**
```java
// Lấy variant bình thường (chỉ active)
ProductVariant activeVariant = productVariantRepository.findById(variantId).orElse(null);

// Lấy variant kể cả bị soft delete
ProductVariant anyVariant = productVariantRepository.findByIdIncludingDeleted(variantId).orElse(null);

// Kiểm tra trạng thái
if (anyVariant != null) {
    if (anyVariant.getDeletedAt() != null) {
        System.out.println("Variant đã bị soft delete: " + anyVariant.getName());
    } else {
        System.out.println("Variant còn hoạt động: " + anyVariant.getName());
    }
}
```

### **Trong các Service khác:**
```java
// Luôn sử dụng method mặc định để chỉ lấy variant active
List<ProductVariant> activeVariants = productVariantRepository.findByProduct_ProductId(productId);

// Chỉ sử dụng method IncludingDeleted khi thực sự cần thiết
List<ProductVariant> allVariants = productVariantRepository.findByProductIdIncludingDeleted(productId);
```

---

## **⚠️ LƯU Ý QUAN TRỌNG:**

### **1. Sử dụng đúng method:**
- **Mặc định**: Sử dụng method không có `IncludingDeleted`
- **Đặc biệt**: Chỉ sử dụng method có `IncludingDeleted` khi cần thiết

### **2. Kiểm tra trạng thái:**
- Luôn kiểm tra `variant.getDeletedAt() != null`
- Hiển thị thông tin phù hợp cho người dùng

### **3. Performance:**
- Native SQL có thể chậm hơn JPA query
- Chỉ sử dụng khi thực sự cần thiết

---

## **🎯 KẾT LUẬN:**

**Giải pháp này cho phép:**
1. ✅ **Giữ nguyên** `@Where` để các nơi khác hoạt động bình thường
2. ✅ **Truy cập được** variant bị soft delete khi cần thiết
3. ✅ **Code sạch** và dễ maintain
4. ✅ **Linh hoạt** trong việc lựa chọn method phù hợp

**Thay vì phải chọn giữa hai thái cực, giờ đây bạn có thể:**
- Sử dụng method mặc định để lấy variant active
- Sử dụng method `IncludingDeleted` khi cần truy cập variant bị soft delete

Đây là **giải pháp tối ưu** cho vấn đề soft delete! 🚀

---

*📅 Cập nhật lần cuối: Tháng 8, 2024*
*👨‍💻 Được tạo bởi: Development Team*
*🎯 Phiên bản: 1.0*
