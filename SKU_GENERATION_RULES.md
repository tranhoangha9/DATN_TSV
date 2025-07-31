# Quy Tắc Tạo SKU Tự Động - TeeShirtVibe

## Cấu Trúc SKU

### 1. SKU Cơ Bản (generateSKU)
```
TSV-ProductID-ColorID-SizeID
Ví dụ: TSV-001-001-002 (Product 1, Color 1, Size 2)
```

### 2. SKU Dễ Đọc (generateReadableSKU)
```
TSV-ProductID-ColorName-SizeName
Ví dụ: TSV-001-RED-M (Product 1, Color Red, Size M)
```

### 3. SKU Unique Tuyệt Đối (generateUniqueSKU)
```
TSV-ProductID-ColorID-SizeID-Timestamp
Ví dụ: TSV-001-001-002-1703123456
```

## Giải Thích Cấu Trúc

### Prefix: TSV
- **TSV**: Prefix cố định cho TeeShirtVibe
- Giúp nhận diện SKU thuộc hệ thống

### ProductID (3 chữ số)
- **001**: ID sản phẩm, được format thành 3 chữ số
- Ví dụ: Product ID 1 → 001, Product ID 25 → 025

### ColorID/ColorName
- **001**: ID màu sắc (3 chữ số)
- **RED**: Tên màu sắc (3 ký tự đầu, viết hoa)
- Ví dụ: Color "Đỏ" → "DO", Color "Xanh" → "XAN"

### SizeID/SizeName
- **002**: ID kích cỡ (3 chữ số)
- **M**: Tên kích cỡ (viết hoa)
- Ví dụ: Size "M" → "M", Size "L" → "L"

### Timestamp (6 chữ số) - Chỉ cho Unique SKU
- **1703123456**: 6 chữ số cuối của timestamp
- Đảm bảo tính duy nhất theo thời gian

## Ưu Điểm Của Từng Loại SKU

### 1. SKU Cơ Bản
**Ưu điểm:**
- ✅ Ngắn gọn, dễ nhớ
- ✅ Có thông tin đầy đủ (ProductID, ColorID, SizeID)
- ✅ Dễ tìm kiếm và lọc

**Nhược điểm:**
- ❌ Khó đọc cho con người
- ❌ Không biết tên màu/size

### 2. SKU Dễ Đọc
**Ưu điểm:**
- ✅ Dễ đọc và hiểu
- ✅ Có tên màu/size rõ ràng
- ✅ Thân thiện với nhân viên

**Nhược điểm:**
- ❌ Dài hơn SKU cơ bản
- ❌ Có thể trùng lặp nếu tên màu/size giống nhau

### 3. SKU Unique Tuyệt Đối
**Ưu điểm:**
- ✅ Không bao giờ trùng lặp
- ✅ Có timestamp để trace
- ✅ An toàn cho hệ thống lớn

**Nhược điểm:**
- ❌ Dài và khó nhớ
- ❌ Khó đọc cho con người

## Ví Dụ Thực Tế

### SKU Cơ Bản
```
Sản phẩm: Áo thun nam (ID: 1)
Màu: Đỏ (ID: 1)
Size: M (ID: 2)
SKU: TSV-001-001-002
```

### SKU Dễ Đọc
```
Sản phẩm: Áo thun nam (ID: 1)
Màu: Đỏ (ID: 1)
Size: M (ID: 2)
SKU: TSV-001-DO-M
```

### SKU Unique
```
Sản phẩm: Áo thun nam (ID: 1)
Màu: Đỏ (ID: 1)
Size: M (ID: 2)
Timestamp: 1703123456
SKU: TSV-001-001-002-1703123456
```

## Xử Lý Trùng Lặp

### 1. Kiểm Tra Trùng Lặp
```java
while (productVariantRepository.existsBySkuAndDeletedAtIsNull(sku)) {
    sku = baseSKU + "-" + counter;
    counter++;
}
```

### 2. Thêm Suffix
```java
// Nếu SKU đã tồn tại, thêm số thứ tự
TSV-001-DO-M → TSV-001-DO-M-1 → TSV-001-DO-M-2
```

### 3. Tránh Vòng Lặp Vô Hạn
```java
if (counter > 10) { // Tránh vòng lặp vô hạn
    sku = baseSKU + "-" + System.currentTimeMillis();
    break;
}
```

## Khuyến Nghị Sử Dụng

### 1. Cho Hệ Thống Nhỏ (< 1000 sản phẩm)
**Sử dụng: SKU Dễ Đọc**
```java
// TSV-001-DO-M, TSV-001-XAN-L
private String generateReadableSKU(Product product, Color color, Size size)
```

### 2. Cho Hệ Thống Trung Bình (1000-10000 sản phẩm)
**Sử dụng: SKU Cơ Bản**
```java
// TSV-001-001-002, TSV-001-002-003
private String generateSKU(Product product, Color color, Size size)
```

### 3. Cho Hệ Thống Lớn (> 10000 sản phẩm)
**Sử dụng: SKU Unique**
```java
// TSV-001-001-002-1703123456
private String generateUniqueSKU(Product product, Color color, Size size)
```

## Implementation

### Backend (Java)
```java
// SKU Cơ Bản
private String generateSKU(Product product, Color color, Size size) {
    String baseSKU = String.format("TSV-%03d-%03d-%03d", 
            product.getProductId(),
            color.getColorId(),
            size.getSizeId());
    
    String sku = baseSKU;
    int counter = 1;
    while (productVariantRepository.existsBySkuAndDeletedAtIsNull(sku)) {
        sku = baseSKU + "-" + counter;
        counter++;
    }
    return sku;
}

// SKU Dễ Đọc
private String generateReadableSKU(Product product, Color color, Size size) {
    String colorName = color.getName().substring(0, Math.min(3, color.getName().length())).toUpperCase();
    String sizeName = size.getName().toUpperCase();
    
    String baseSKU = String.format("TSV-%03d-%s-%s", 
            product.getProductId(),
            colorName,
            sizeName);
    
    String sku = baseSKU;
    int counter = 1;
    while (productVariantRepository.existsBySkuAndDeletedAtIsNull(sku)) {
        sku = baseSKU + "-" + counter;
        counter++;
    }
    return sku;
}
```

### Frontend (JavaScript)
```javascript
function generateSKU(colorId, sizeId, index) {
    const productId = 1; // Sẽ được truyền từ backend
    const colorName = colors.find(c => c.colorId === colorId)?.name?.substring(0, 3).toUpperCase() || colorId;
    const sizeName = sizes.find(s => s.sizeId === sizeId)?.name?.toUpperCase() || sizeId;
    
    // Cấu trúc: TSV-ProductID-ColorName-SizeName
    return `TSV-${String(productId).padStart(3, '0')}-${colorName}-${sizeName}`;
}
```

## Validation Rules

### 1. Độ Dài
- SKU cơ bản: 15 ký tự
- SKU dễ đọc: 12-15 ký tự
- SKU unique: 21 ký tự

### 2. Format
- Chỉ chứa chữ cái, số và dấu gạch ngang
- Prefix phải là "TSV"
- ProductID: 3 chữ số
- ColorID/SizeID: 3 chữ số
- ColorName: 3 ký tự viết hoa
- SizeName: 1-3 ký tự viết hoa

### 3. Kiểm Tra Trùng Lặp
- Sử dụng `existsBySkuAndDeletedAtIsNull()` để kiểm tra
- Nếu trùng lặp, thêm suffix số thứ tự
- Tránh vòng lặp vô hạn

## Lưu Ý

1. **ProductID**: Cần đảm bảo không vượt quá 999
2. **ColorName**: Lấy 3 ký tự đầu của tên màu
3. **SizeName**: Giữ nguyên tên size
4. **Trùng lặp**: Luôn kiểm tra trước khi lưu
5. **Performance**: Cache danh sách SKU đã tồn tại nếu cần

## Mở Rộng Tương Lai

1. **Thêm CategoryID**: Nếu cần phân loại theo danh mục
2. **Thêm BrandID**: Nếu có nhiều thương hiệu
3. **Thêm SeasonID**: Nếu phân loại theo mùa
4. **Dynamic Length**: Tự động điều chỉnh độ dài theo nhu cầu
5. **QR Code**: Có thể tạo QR code từ SKU 