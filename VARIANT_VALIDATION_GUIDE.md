# Validation Cho Biến Thể - Hướng Dẫn

## 🎯 **Tổng Quan Validation**

Hệ thống validation cho biến thể bao gồm:
- **Real-time validation**: Kiểm tra ngay khi người dùng thay đổi
- **Field-specific validation**: Mỗi trường có quy tắc riêng
- **Global validation**: Kiểm tra toàn bộ danh sách
- **Visual feedback**: Hiển thị lỗi rõ ràng

## 🔧 **Các Loại Validation**

### **1. Validation Trước Khi Tạo Biến Thể**

```javascript
// Kiểm tra khi nhấn "Sinh biến thể"
if (selectedColors.length === 0) {
    showModalError('Vui lòng chọn ít nhất một màu sắc');
    return;
}

if (selectedSizes.length === 0) {
    showModalError('Vui lòng chọn ít nhất một kích cỡ');
    return;
}

if (!defaultPrice || defaultPrice <= 0) {
    showModalError('Vui lòng nhập giá mặc định hợp lệ');
    return;
}

if (!defaultStock || defaultStock < 0) {
    showModalError('Vui lòng nhập số lượng mặc định hợp lệ');
    return;
}
```

### **2. Validation SKU**

```javascript
case 'sku':
    if (!value || value.trim() === '') {
        errorMessage = 'SKU không được để trống';
    } else if (value.length < 3) {
        errorMessage = 'SKU phải có ít nhất 3 ký tự';
    } else if (!/^[A-Z0-9\-]+$/.test(value)) {
        errorMessage = 'SKU chỉ được chứa chữ hoa, số và dấu gạch ngang';
    } else if (isDuplicateSKU(value, index)) {
        errorMessage = 'SKU đã tồn tại trong danh sách';
    }
    break;
```

**Quy tắc SKU:**
- ✅ Không được để trống
- ✅ Ít nhất 3 ký tự
- ✅ Chỉ chứa chữ hoa, số, dấu gạch ngang
- ✅ Không trùng lặp trong danh sách

### **3. Validation Barcode**

```javascript
case 'barcode':
    if (value && value.trim() !== '') {
        if (value.length < 10) {
            errorMessage = 'Barcode phải có ít nhất 10 ký tự';
        } else if (!/^[A-Z0-9]+$/.test(value)) {
            errorMessage = 'Barcode chỉ được chứa chữ hoa và số';
        } else if (isDuplicateBarcode(value, index)) {
            errorMessage = 'Barcode đã tồn tại trong danh sách';
        }
    }
    break;
```

**Quy tắc Barcode:**
- ✅ Có thể để trống (không bắt buộc)
- ✅ Nếu có thì ít nhất 10 ký tự
- ✅ Chỉ chứa chữ hoa và số
- ✅ Không trùng lặp trong danh sách

### **4. Validation Giá**

```javascript
case 'price':
    if (!value || value <= 0) {
        errorMessage = 'Giá phải lớn hơn 0';
    } else if (value > 10000000) {
        errorMessage = 'Giá không được vượt quá 10,000,000';
    }
    break;
```

**Quy tắc Giá:**
- ✅ Phải lớn hơn 0
- ✅ Không vượt quá 10,000,000 VND
- ✅ Phải là số hợp lệ

### **5. Validation Số Lượng**

```javascript
case 'stock':
    if (!value || value < 0) {
        errorMessage = 'Số lượng tồn kho không được âm';
    } else if (value > 10000) {
        errorMessage = 'Số lượng tồn kho không được vượt quá 10,000';
    }
    break;
```

**Quy tắc Số Lượng:**
- ✅ Không được âm
- ✅ Không vượt quá 10,000
- ✅ Phải là số nguyên

## 📊 **Kiểm Tra Trùng Lặp**

### **1. Kiểm Tra SKU Trùng Lặp**

```javascript
function isDuplicateSKU(sku, currentIndex) {
    return generatedVariants.some((variant, index) => 
        index !== currentIndex && variant.sku === sku
    );
}
```

### **2. Kiểm Tra Barcode Trùng Lặp**

```javascript
function isDuplicateBarcode(barcode, currentIndex) {
    return generatedVariants.some((variant, index) => 
        index !== currentIndex && variant.barcode === barcode
    );
}
```

## 🎨 **Hiển Thị Lỗi**

### **1. Lỗi Theo Trường**

```html
<td>
    <input type="text" class="form-control" value="${v.sku}" onchange="updateVariantField(${i}, 'sku', this.value)" />
    <div class="text-danger small" id="variant-error-${i}-sku" style="display: none;"></div>
</td>
```

### **2. Lỗi Tổng Hợp**

```html
<div id="modal-variant-error" class="alert alert-danger mt-2" style="display: none;">
    <!-- Lỗi sẽ được hiển thị ở đây -->
</div>
```

### **3. Cập Nhật Trạng Thái Nút**

```javascript
function updateSaveButtonState() {
    const saveBtn = document.getElementById('saveAllVariantsBtn');
    if (saveBtn) {
        const isValid = validateAllVariants();
        saveBtn.disabled = !isValid || generatedVariants.length === 0;
        
        if (saveBtn.disabled) {
            saveBtn.classList.add('btn-secondary');
            saveBtn.classList.remove('btn-primary');
        } else {
            saveBtn.classList.remove('btn-secondary');
            saveBtn.classList.add('btn-primary');
        }
    }
}
```

## 🔄 **Workflow Validation**

### **1. Khi Tạo Biến Thể**
1. Validate input (màu, size, giá, số lượng)
2. Hiển thị lỗi nếu có
3. Tạo biến thể nếu hợp lệ

### **2. Khi Chỉnh Sửa**
1. Validate real-time khi người dùng thay đổi
2. Hiển thị lỗi ngay lập tức
3. Cập nhật trạng thái nút lưu

### **3. Khi Lưu**
1. Validate toàn bộ danh sách
2. Hiển thị lỗi tổng hợp
3. Chỉ cho phép lưu khi không có lỗi

## 📋 **Ví Dụ Lỗi**

### **1. Lỗi SKU**
- ❌ "AB" → "SKU phải có ít nhất 3 ký tự"
- ❌ "abc-123" → "SKU chỉ được chứa chữ hoa, số và dấu gạch ngang"
- ❌ "TSV-001-RED-M" (trùng lặp) → "SKU đã tồn tại trong danh sách"

### **2. Lỗi Barcode**
- ❌ "123456789" → "Barcode phải có ít nhất 10 ký tự"
- ❌ "abc123def" → "Barcode chỉ được chứa chữ hoa và số"

### **3. Lỗi Giá**
- ❌ "0" → "Giá phải lớn hơn 0"
- ❌ "15000000" → "Giá không được vượt quá 10,000,000"

### **4. Lỗi Số Lượng**
- ❌ "-5" → "Số lượng tồn kho không được âm"
- ❌ "15000" → "Số lượng tồn kho không được vượt quá 10,000"

## ⚡ **Performance**

### **1. Real-time Validation**
- Chỉ validate khi có thay đổi
- Sử dụng debounce để tránh validate quá nhiều
- Cache kết quả validation

### **2. Efficient Checking**
- Sử dụng `some()` thay vì `filter()` cho trùng lặp
- Chỉ kiểm tra từng trường cần thiết
- Không validate toàn bộ khi chỉ thay đổi 1 trường

## 🚀 **Lợi Ích**

### **1. UX Tốt Hơn**
- ✅ Feedback ngay lập tức
- ✅ Hiển thị lỗi rõ ràng
- ✅ Hướng dẫn sửa lỗi

### **2. Data Integrity**
- ✅ Đảm bảo dữ liệu hợp lệ
- ✅ Tránh trùng lặp
- ✅ Format nhất quán

### **3. Developer Friendly**
- ✅ Code dễ maintain
- ✅ Dễ mở rộng validation rules
- ✅ Dễ test và debug

**Validation system này đảm bảo dữ liệu luôn sạch và chính xác!** 🎯 