# Workflow Tạo SKU/Barcode Hybrid: Frontend Preview + Backend Final

## 🎯 **Workflow Mới**

### **1. Frontend Tạo Preview (Tạm Thời)**
```javascript
// Tạo SKU/barcode tạm thời để người dùng xem và chỉnh sửa
function generateTempSKU(colorId, sizeId, index) {
    const productId = 1;
    const colorName = colors.find(c => c.colorId === colorId)?.name?.substring(0, 3).toUpperCase();
    const sizeName = sizes.find(s => s.sizeId === sizeId)?.name?.toUpperCase();
    
    return `TSV-${String(productId).padStart(3, '0')}-${colorName}-${sizeName}`;
}

function generateTempBarcode(colorId, sizeId, index) {
    const productId = 1;
    const timestamp = Date.now().toString().substring(8);
    const random = String(Math.floor(Math.random() * 1000)).padStart(3, '0');
    const productStr = String(productId).padStart(3, '0');
    const colorStr = String(colorId).padStart(3, '0');
    const sizeStr = String(sizeId).padStart(3, '0');
    
    return `TSV${productStr}${colorStr}${sizeStr}${timestamp}${random}`;
}
```

### **2. Người Dùng Chỉnh Sửa**
```javascript
// Người dùng có thể chỉnh sửa SKU/barcode trước khi lưu
generatedVariants.push({
    colorId,
    colorName: colors.find(c => c.colorId === colorId).name,
    sizeId,
    sizeName: sizes.find(s => s.sizeId === sizeId).name,
    price: defaultPrice,
    stock: defaultStock,
    image: null,
    sku: generateTempSKU(colorId, sizeId, idx), // Có thể chỉnh sửa
    barcode: generateTempBarcode(colorId, sizeId, idx) // Có thể chỉnh sửa
});
```

### **3. Backend Kiểm Tra và Tạo Chính Thức**
```java
// Backend nhận SKU/barcode từ frontend và kiểm tra
if (combination.get("sku") != null && !combination.get("sku").toString().isEmpty()) {
    // Nếu frontend đã tạo SKU, kiểm tra trùng lặp
    String frontendSku = combination.get("sku").toString();
    if (productVariantRepository.existsBySkuAndDeletedAtIsNull(frontendSku)) {
        // Nếu trùng lặp, tạo SKU mới
        variant.setSku(generateSKU(product, color, size));
    } else {
        // Nếu không trùng lặp, sử dụng SKU từ frontend
        variant.setSku(frontendSku);
    }
} else {
    // Tự động tạo SKU
    variant.setSku(generateSKU(product, color, size));
}
```

## 📊 **Ưu Điểm Của Workflow Mới**

### **✅ Frontend Preview**
1. **Người dùng thấy ngay**: SKU/barcode được tạo tức thì
2. **Có thể chỉnh sửa**: Người dùng có thể thay đổi trước khi lưu
3. **UX tốt hơn**: Không cần đợi backend để xem kết quả

### **✅ Backend Validation**
1. **Kiểm tra trùng lặp**: Đảm bảo SKU/barcode unique
2. **Bảo mật**: Logic chính thức vẫn ở backend
3. **Tính nhất quán**: Đảm bảo format đúng

### **✅ Hybrid Approach**
1. **Linh hoạt**: Có thể dùng cả frontend và backend
2. **Tối ưu**: Frontend preview, backend final
3. **An toàn**: Backend vẫn kiểm tra và validate

## 🔧 **Implementation Chi Tiết**

### **1. Frontend (JavaScript)**
```javascript
// Tạo biến thể với SKU/barcode tạm thời
function generateVariants() {
    const selectedColors = getCheckedValues('colorCheckboxGroup');
    const selectedSizes = getCheckedValues('sizeCheckboxGroup');
    const defaultPrice = +document.getElementById('defaultPrice').value;
    const defaultStock = +document.getElementById('defaultStock').value;

    generatedVariants = [];
    let idx = 0;
    selectedColors.forEach(colorId => {
        selectedSizes.forEach(sizeId => {
            generatedVariants.push({
                colorId,
                colorName: colors.find(c => c.colorId === colorId).name,
                sizeId,
                sizeName: sizes.find(s => s.sizeId === sizeId).name,
                price: defaultPrice,
                stock: defaultStock,
                image: null,
                sku: generateTempSKU(colorId, sizeId, idx), // Preview
                barcode: generateTempBarcode(colorId, sizeId, idx) // Preview
            });
            idx++;
        });
    });
    renderVariantTable();
}

// Render bảng với input có thể chỉnh sửa
function renderVariantTable() {
    const tbody = document.getElementById('variantTableBody');
    tbody.innerHTML = generatedVariants.map((v, i) => `
        <tr>
            <td>${v.colorName}</td>
            <td>${v.sizeName}</td>
            <td><input type="number" class="form-control" value="${v.price}" onchange="updateVariantField(${i}, 'price', this.value)" /></td>
            <td><input type="number" class="form-control" value="${v.stock}" onchange="updateVariantField(${i}, 'stock', this.value)" /></td>
            <td>
                <input type="file" accept="image/*" onchange="uploadVariantImage(event, ${i})" />
            </td>
            <td><input type="text" class="form-control" value="${v.sku}" onchange="updateVariantField(${i}, 'sku', this.value)" /></td>
            <td><input type="text" class="form-control" value="${v.barcode}" onchange="updateVariantField(${i}, 'barcode', this.value)" /></td>
            <td><button class="btn btn-danger btn-sm" onclick="removeVariant(${i})">&times;</button></td>
        </tr>
    `).join('');
}
```

### **2. Backend (Java)**
```java
@Transactional
public List<ProductVariantDTO> generateVariantsFromCombinations(Long productId, List<Map<String, Object>> combinations) {
    Product product = productRepository.findById(productId).orElseThrow();
    List<ProductVariantDTO> generatedVariants = new ArrayList<>();
    
    for (Map<String, Object> combination : combinations) {
        try {
            Long colorId = Long.valueOf(combination.get("colorId").toString());
            Long sizeId = Long.valueOf(combination.get("sizeId").toString());
            
            Color color = colorRepository.findById(colorId).orElse(null);
            Size size = sizeRepository.findById(sizeId).orElse(null);
            
            if (color != null && size != null) {
                boolean exists = productVariantRepository.existsByProduct_ProductIdAndColor_ColorIdAndSize_SizeIdAndDeletedAtIsNull(
                    productId, colorId, sizeId);
                
                if (!exists) {
                    ProductVariant variant = new ProductVariant();
                    variant.setProduct(product);
                    variant.setName(product.getName() + " - " + color.getName() + " - " + size.getName());
                    
                    // Xử lý SKU từ frontend
                    if (combination.get("sku") != null && !combination.get("sku").toString().isEmpty()) {
                        String frontendSku = combination.get("sku").toString();
                        if (productVariantRepository.existsBySkuAndDeletedAtIsNull(frontendSku)) {
                            variant.setSku(generateSKU(product, color, size));
                        } else {
                            variant.setSku(frontendSku);
                        }
                    } else {
                        variant.setSku(generateSKU(product, color, size));
                    }
                    
                    // Xử lý barcode từ frontend
                    if (combination.get("barcode") != null && !combination.get("barcode").toString().isEmpty()) {
                        String frontendBarcode = combination.get("barcode").toString();
                        if (productVariantRepository.existsByBarcodeAndDeletedAtIsNull(frontendBarcode)) {
                            variant.setBarcode(generateBarcodeWithInfo(product.getProductId(), color.getColorId(), size.getSizeId()));
                        } else {
                            variant.setBarcode(frontendBarcode);
                        }
                    } else {
                        variant.setBarcode(generateBarcodeWithInfo(product.getProductId(), color.getColorId(), size.getSizeId()));
                    }
                    
                    // Các trường khác
                    variant.setPrice(new BigDecimal(combination.get("price").toString()));
                    variant.setQuantityInStock(Integer.valueOf(combination.get("stock").toString()));
                    variant.setIsActive(true);
                    variant.setColor(color);
                    variant.setSize(size);
                    
                    ProductVariant saved = productVariantRepository.save(variant);
                    generatedVariants.add(toProductVariantDTO(saved));
                }
            }
        } catch (Exception e) {
            System.err.println("Lỗi khi tạo biến thể cho combination: " + combination + " - " + e.getMessage());
        }
    }
    return generatedVariants;
}
```

## 🚀 **Workflow Hoàn Chỉnh**

### **Bước 1: Frontend Tạo Preview**
1. Người dùng chọn màu/size
2. Frontend tạo SKU/barcode tạm thời
3. Hiển thị trong bảng cho người dùng xem

### **Bước 2: Người Dùng Chỉnh Sửa**
1. Người dùng có thể chỉnh sửa SKU/barcode
2. Có thể thay đổi giá, số lượng, ảnh
3. Preview real-time

### **Bước 3: Gửi Lên Backend**
1. Frontend gửi tất cả thông tin lên backend
2. Bao gồm SKU/barcode đã chỉnh sửa

### **Bước 4: Backend Validate và Lưu**
1. Backend kiểm tra trùng lặp
2. Nếu trùng lặp → tạo mới
3. Nếu không trùng lặp → sử dụng từ frontend
4. Lưu vào database

## 📋 **Lợi Ích**

### **1. UX Tốt Hơn**
- Người dùng thấy kết quả ngay lập tức
- Có thể chỉnh sửa trước khi lưu
- Không cần đợi backend

### **2. Bảo Mật**
- Logic chính thức vẫn ở backend
- Kiểm tra trùng lặp thực tế
- Validate đầy đủ

### **3. Linh Hoạt**
- Có thể dùng cả frontend và backend
- Tùy chọn cho người dùng
- Dễ maintain

## ⚠️ **Lưu Ý**

### **1. Frontend Preview**
- SKU/barcode chỉ là preview
- Có thể trùng lặp với dữ liệu hiện có
- Backend sẽ kiểm tra và tạo mới nếu cần

### **2. Backend Validation**
- Luôn kiểm tra trùng lặp
- Đảm bảo format đúng
- Tạo mới nếu cần thiết

### **3. User Experience**
- Hiển thị rõ ràng đây là preview
- Cho phép chỉnh sửa dễ dàng
- Thông báo khi có thay đổi

**Workflow này kết hợp tốt nhất của cả frontend và backend!** 🎯 