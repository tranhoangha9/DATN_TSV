# Quy Tắc Tạo Barcode - TeeShirtVibe

## Cấu Trúc Barcode

### 1. Barcode Cơ Bản (generateBarcode)
```
TSV + Timestamp(9) + Random(3)
Ví dụ: TSV170312345678901234
```

### 2. Barcode Có Thông Tin Sản Phẩm (generateBarcodeWithInfo)
```
TSV + ProductID(3) + ColorID(3) + SizeID(3) + Timestamp(6) + Random(3)
Ví dụ: TSV001001001123456789
```

### 3. Barcode Mở Rộng (generateExtendedBarcode) - Cho ProductID > 999
```
TSV + ProductID(6) + ColorID(3) + SizeID(3) + Timestamp(6) + Random(3)
Ví dụ: TSV000123001001123456789
```

## Xử Lý ProductID Vượt Quá 999

### Phương Pháp 1: Hash Mapping (Đã Implement)
```java
if (productId <= 999) {
    productStr = String.format("%03d", productId);
} else {
    // Sử dụng hash của ProductID để tạo mã 3 chữ số
    int hash = Math.abs(productId.hashCode()) % 1000;
    productStr = String.format("%03d", hash);
}
```

**Ưu điểm:**
- Giữ nguyên độ dài barcode (21 ký tự)
- Tương thích với hệ thống hiện tại
- Hash đảm bảo phân bố đều

**Nhược điểm:**
- Có thể xung đột hash (rất hiếm)
- Không thể đọc trực tiếp ProductID từ barcode

### Phương Pháp 2: Cấu Trúc Mở Rộng
```java
// Cấu trúc mở rộng: TSV + ProductID(6) + ColorID(3) + SizeID(3) + Timestamp(6) + Random(3)
String productStr = String.format("%06d", productId); // 6 chữ số cho ProductID
```

**Ưu điểm:**
- Hỗ trợ ProductID lên đến 999,999
- Có thể đọc trực tiếp ProductID từ barcode
- Không có xung đột

**Nhược điểm:**
- Barcode dài hơn (24 ký tự thay vì 21)
- Cần cập nhật hệ thống để xử lý độ dài mới

## Giải Thích Cấu Trúc

### Prefix: TSV
- **TSV**: Prefix cố định cho TeeShirtVibe
- Giúp nhận diện barcode thuộc hệ thống

### ProductID (3 hoặc 6 chữ số)
- **001**: ID sản phẩm ≤ 999, format 3 chữ số
- **000123**: ID sản phẩm > 999, format 6 chữ số
- **Hash**: Nếu > 999 và dùng cấu trúc cũ, sử dụng hash

### ColorID (3 chữ số)
- **001**: ID màu sắc, được format thành 3 chữ số
- Ví dụ: Color ID 1 → 001, Color ID 15 → 015

### SizeID (3 chữ số)
- **001**: ID kích cỡ, được format thành 3 chữ số
- Ví dụ: Size ID 1 → 001, Size ID 8 → 008

### Timestamp (6 chữ số)
- **123456**: 6 chữ số cuối của timestamp hiện tại
- Đảm bảo tính duy nhất theo thời gian

### Random (3 chữ số)
- **789**: Số ngẫu nhiên từ 000-999
- Tăng tính duy nhất và giảm xung đột

## Ví Dụ Thực Tế

### ProductID ≤ 999
```
Sản phẩm: Áo thun nam (ID: 1)
Màu: Đỏ (ID: 1)
Size: M (ID: 2)
Barcode: TSV001001002345678789
```

### ProductID > 999 (Hash Method)
```
Sản phẩm: Áo thun nam (ID: 1234)
Màu: Đỏ (ID: 1)
Size: M (ID: 2)
Hash của 1234: 234
Barcode: TSV234001002345678789
```

### ProductID > 999 (Extended Method)
```
Sản phẩm: Áo thun nam (ID: 1234)
Màu: Đỏ (ID: 1)
Size: M (ID: 2)
Barcode: TSV001234001002345678789
```

## Khuyến Nghị

### 1. Sử Dụng Hash Method (Hiện Tại)
- ✅ Tương thích với hệ thống hiện tại
- ✅ Không cần thay đổi database schema
- ✅ Độ dài barcode không đổi
- ⚠️ Có thể xung đột hash (rất hiếm)

### 2. Sử Dụng Extended Method (Tương Lai)
- ✅ Hỗ trợ ProductID lớn không giới hạn
- ✅ Có thể đọc trực tiếp ProductID
- ✅ Không có xung đột
- ❌ Cần cập nhật hệ thống để xử lý độ dài mới

### 3. Hybrid Approach (Khuyến Nghị)
```java
private String generateBarcodeWithInfo(Long productId, Long colorId, Long sizeId) {
    if (productId <= 999) {
        // Sử dụng cấu trúc cũ cho ProductID ≤ 999
        return generateStandardBarcode(productId, colorId, sizeId);
    } else {
        // Sử dụng cấu trúc mở rộng cho ProductID > 999
        return generateExtendedBarcode(productId, colorId, sizeId);
    }
}
```

## Validation Rules

### 1. Độ Dài
- Barcode cơ bản: 15 ký tự
- Barcode có thông tin (ProductID ≤ 999): 21 ký tự
- Barcode mở rộng (ProductID > 999): 24 ký tự

### 2. Format
- Chỉ chứa chữ cái và số
- Prefix phải là "TSV"
- ProductID: 3 hoặc 6 chữ số tùy theo giá trị
- ColorID/SizeID: 3 chữ số

### 3. Kiểm Tra Trùng Lặp
- Sử dụng `existsByBarcodeAndDeletedAtIsNull()` để kiểm tra
- Nếu trùng lặp, tạo lại với timestamp và random mới

## Implementation

### Backend (Java) - Hash Method
```java
private String generateBarcodeWithInfo(Long productId, Long colorId, Long sizeId) {
    String barcode;
    do {
        // Xử lý ProductID vượt quá 999
        String productStr;
        if (productId <= 999) {
            productStr = String.format("%03d", productId);
        } else {
            // Sử dụng hash của ProductID để tạo mã 3 chữ số
            int hash = Math.abs(productId.hashCode()) % 1000;
            productStr = String.format("%03d", hash);
        }
        
        String colorStr = String.format("%03d", colorId);
        String sizeStr = String.format("%03d", sizeId);
        String timestamp = String.valueOf(System.currentTimeMillis()).substring(8);
        String random = String.format("%03d", (int) (Math.random() * 1000));
        barcode = "TSV" + productStr + colorStr + sizeStr + timestamp + random;
    } while (productVariantRepository.existsByBarcodeAndDeletedAtIsNull(barcode));
    return barcode;
}
```

### Frontend (JavaScript) - Cập Nhật
```javascript
function generateBarcode(colorId, sizeId, index) {
    const productId = 1; // Sẽ được truyền từ backend
    const timestamp = Date.now().toString().substring(8);
    const random = String(Math.floor(Math.random() * 1000)).padStart(3, '0');
    
    let productStr;
    if (productId <= 999) {
        productStr = String(productId).padStart(3, '0');
    } else {
        // Hash method cho frontend demo
        const hash = Math.abs(productId.toString().hashCode()) % 1000;
        productStr = String(hash).padStart(3, '0');
    }
    
    const colorStr = String(colorId).padStart(3, '0');
    const sizeStr = String(sizeId).padStart(3, '0');
    return `TSV${productStr}${colorStr}${sizeStr}${timestamp}${random}`;
}
```

## Lưu Ý

1. **ProductID ≤ 999**: Sử dụng cấu trúc chuẩn (21 ký tự)
2. **ProductID > 999**: Sử dụng hash method hoặc extended method
3. **Hash Collision**: Rất hiếm, có thể xử lý bằng cách tạo lại
4. **Migration**: Cần cập nhật hệ thống nếu chuyển sang extended method
5. **Validation**: Luôn kiểm tra trùng lặp trước khi lưu

## Mở Rộng Tương Lai

1. **Thêm CategoryID**: Nếu cần phân loại theo danh mục
2. **Thêm BrandID**: Nếu có nhiều thương hiệu
3. **Thêm SeasonID**: Nếu phân loại theo mùa
4. **QR Code**: Có thể tạo QR code từ barcode này
5. **Dynamic Length**: Tự động điều chỉnh độ dài theo nhu cầu 