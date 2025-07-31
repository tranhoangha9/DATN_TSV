# Xử Lý Tiếng Việt Trong SKU Generation

## 🎯 **Vấn Đề**

Khi tạo SKU từ tên màu tiếng Việt, có thể gặp các vấn đề:
- Ký tự đặc biệt không tương thích với hệ thống
- Khó đọc và nhớ
- Có thể gây lỗi trong database

## 🔧 **Giải Pháp**

### **1. Frontend (JavaScript)**

```javascript
// Hàm chuyển đổi tiếng Việt sang Latin
function convertVietnameseToLatin(text) {
    if (!text) return '';
    
    const vietnameseMap = {
        'à': 'a', 'á': 'a', 'ả': 'a', 'ã': 'a', 'ạ': 'a',
        'ă': 'a', 'ằ': 'a', 'ắ': 'a', 'ẳ': 'a', 'ẵ': 'a', 'ặ': 'a',
        'â': 'a', 'ầ': 'a', 'ấ': 'a', 'ẩ': 'a', 'ẫ': 'a', 'ậ': 'a',
        'è': 'e', 'é': 'e', 'ẻ': 'e', 'ẽ': 'e', 'ẹ': 'e',
        'ê': 'e', 'ề': 'e', 'ế': 'e', 'ể': 'e', 'ễ': 'e', 'ệ': 'e',
        'ì': 'i', 'í': 'i', 'ỉ': 'i', 'ĩ': 'i', 'ị': 'i',
        'ò': 'o', 'ó': 'o', 'ỏ': 'o', 'õ': 'o', 'ọ': 'o',
        'ô': 'o', 'ồ': 'o', 'ố': 'o', 'ổ': 'o', 'ỗ': 'o', 'ộ': 'o',
        'ơ': 'o', 'ờ': 'o', 'ớ': 'o', 'ở': 'o', 'ỡ': 'o', 'ợ': 'o',
        'ù': 'u', 'ú': 'u', 'ủ': 'u', 'ũ': 'u', 'ụ': 'u',
        'ư': 'u', 'ừ': 'u', 'ứ': 'u', 'ử': 'u', 'ữ': 'u', 'ự': 'u',
        'ỳ': 'y', 'ý': 'y', 'ỷ': 'y', 'ỹ': 'y', 'ỵ': 'y',
        'đ': 'd',
        // Chữ hoa
        'À': 'A', 'Á': 'A', 'Ả': 'A', 'Ã': 'A', 'Ạ': 'A',
        'Ă': 'A', 'Ằ': 'A', 'Ắ': 'A', 'Ẳ': 'A', 'Ẵ': 'A', 'Ặ': 'A',
        'Â': 'A', 'Ầ': 'A', 'Ấ': 'A', 'Ẩ': 'A', 'Ẫ': 'A', 'Ậ': 'A',
        'È': 'E', 'É': 'E', 'Ẻ': 'E', 'Ẽ': 'E', 'Ẹ': 'E',
        'Ê': 'E', 'Ề': 'E', 'Ế': 'E', 'Ể': 'E', 'Ễ': 'E', 'Ệ': 'E',
        'Ì': 'I', 'Í': 'I', 'Ỉ': 'I', 'Ĩ': 'I', 'Ị': 'I',
        'Ò': 'O', 'Ó': 'O', 'Ỏ': 'O', 'Õ': 'O', 'Ọ': 'O',
        'Ô': 'O', 'Ồ': 'O', 'Ố': 'O', 'Ổ': 'O', 'Ỗ': 'O', 'Ộ': 'O',
        'Ơ': 'O', 'Ờ': 'O', 'Ớ': 'O', 'Ở': 'O', 'Ỡ': 'O', 'Ợ': 'O',
        'Ù': 'U', 'Ú': 'U', 'Ủ': 'U', 'Ũ': 'U', 'Ụ': 'U',
        'Ư': 'U', 'Ừ': 'U', 'Ứ': 'U', 'Ử': 'U', 'Ữ': 'U', 'Ự': 'U',
        'Ỳ': 'Y', 'Ý': 'Y', 'Ỷ': 'Y', 'Ỹ': 'Y', 'Ỵ': 'Y',
        'Đ': 'D'
    };
    
    // Chuyển đổi từng ký tự
    let result = '';
    for (let i = 0; i < text.length; i++) {
        const char = text[i];
        result += vietnameseMap[char] || char;
    }
    
    return result.substring(0, 3).toUpperCase();
}

// Sử dụng trong generateTempSKU
function generateTempSKU(colorId, sizeId, index) {
    const productId = 1;
    const colorName = convertVietnameseToLatin(variantColors.find(c => c.colorId === colorId)?.name || '');
    const sizeName = variantSizes.find(s => s.sizeId === sizeId)?.name?.toUpperCase() || sizeId;
    
    return `TSV-${String(productId).padStart(3, '0')}-${colorName}-${sizeName}`;
}
```

### **2. Backend (Java)**

```java
// Hàm chuyển đổi tiếng Việt sang Latin
private String convertVietnameseToLatin(String text) {
    if (text == null || text.isEmpty()) return "";
    
    // Map các ký tự tiếng Việt sang Latin
    text = text.replaceAll("[àáảãạăằắẳẵặâầấẩẫậ]", "a");
    text = text.replaceAll("[èéẻẽẹêềếểễệ]", "e");
    text = text.replaceAll("[ìíỉĩị]", "i");
    text = text.replaceAll("[òóỏõọôồốổỗộơờớởỡợ]", "o");
    text = text.replaceAll("[ùúủũụưừứửữự]", "u");
    text = text.replaceAll("[ỳýỷỹỵ]", "y");
    text = text.replaceAll("[đ]", "d");
    
    // Chữ hoa
    text = text.replaceAll("[ÀÁẢÃẠĂẰẮẲẴẶÂẦẤẨẪẬ]", "A");
    text = text.replaceAll("[ÈÉẺẼẸÊỀẾỂỄỆ]", "E");
    text = text.replaceAll("[ÌÍỈĨỊ]", "I");
    text = text.replaceAll("[ÒÓỎÕỌÔỒỐỔỖỘƠỜỚỞỠỢ]", "O");
    text = text.replaceAll("[ÙÚỦŨỤƯỪỨỬỮỰ]", "U");
    text = text.replaceAll("[ỲÝỶỸỴ]", "Y");
    text = text.replaceAll("[Đ]", "D");
    
    return text;
}

// Sử dụng trong generateReadableSKU
private String generateReadableSKU(Product product, Color color, Size size) {
    String colorName = convertVietnameseToLatin(color.getName()).substring(0, Math.min(3, color.getName().length())).toUpperCase();
    String sizeName = size.getName().toUpperCase();
    
    String baseSKU = String.format("TSV-%03d-%s-%s", 
            product.getProductId(),
            colorName,
            sizeName);
    
    // Kiểm tra trùng lặp và thêm suffix nếu cần
    String sku = baseSKU;
    int counter = 1;
    while (productVariantRepository.existsBySkuAndDeletedAtIsNull(sku)) {
        sku = baseSKU + "-" + counter;
        counter++;
    }
    return sku;
}
```

## 📊 **Ví Dụ Chuyển Đổi**

| Tên Màu Tiếng Việt | SKU Tạo Ra | Giải Thích |
|-------------------|-------------|------------|
| "Đỏ" | TSV-001-DO-M | Đỏ → DO |
| "Xanh lá" | TSV-001-XAN-M | Xanh lá → XAN |
| "Vàng" | TSV-001-VAN-M | Vàng → VAN |
| "Tím" | TSV-001-TIM-M | Tím → TIM |
| "Cam" | TSV-001-CAM-M | Cam → CAM |

## 🎯 **Lợi Ích**

### **1. Tương Thích**
- ✅ Chỉ sử dụng ký tự Latin
- ✅ Tương thích với mọi hệ thống
- ✅ Không gây lỗi database

### **2. Dễ Đọc**
- ✅ SKU ngắn gọn, dễ nhớ
- ✅ Vẫn giữ được ý nghĩa của màu
- ✅ Format nhất quán

### **3. Unique**
- ✅ Đảm bảo không trùng lặp
- ✅ Có thể thêm suffix nếu cần
- ✅ Dễ dàng mở rộng

## ⚠️ **Lưu Ý**

### **1. Mapping**
- Cần cập nhật mapping khi có màu mới
- Đảm bảo mapping chính xác
- Test với nhiều trường hợp

### **2. Performance**
- Frontend: Sử dụng object lookup (O(1))
- Backend: Sử dụng regex replace
- Cả hai đều hiệu quả

### **3. Maintenance**
- Code dễ maintain
- Có thể tách thành utility function
- Dễ test và debug

**Giải pháp này đảm bảo SKU luôn sạch và tương thích!** 🚀 