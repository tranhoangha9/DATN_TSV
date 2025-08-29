# 🔧 SỬA LỖI 400 BAD REQUEST KHI UPDATE VARIANT

## **📋 Vấn đề đã phát hiện:**

### **1. Lỗi chính:**
- ❌ **PUT** `http://localhost:8080/api/admin/variants/1` **400 (Bad Request)**
- ❌ Lỗi xảy ra trong `saveVariant()` của `modal-handlers.js`

### **2. Nguyên nhân gốc rễ:**

#### **A. Field names không khớp:**
- ❌ **JavaScript gửi**: `discountStartDate`, `discountEndDate`
- ❌ **DTO cần**: `discountPriceStartAt`, `discountPriceEndAt`

#### **B. Logic xử lý response sai:**
- ❌ Gọi `response.json()` mà không kiểm tra `response.ok` trước
- ❌ Không xử lý error response đúng cách

#### **C. Backend thiếu xử lý discount fields:**
- ❌ `updateVariant()` không xử lý `discountPrice`, `discountPriceStartAt`, `discountPriceEndAt`

## **✅ Giải pháp đã thực hiện:**

### **1. Sửa field names trong JavaScript:**
```javascript
// Trước (SAI)
discountStartDate: document.getElementById('variantDiscountStart')?.value || null,
discountEndDate: document.getElementById('variantDiscountEnd')?.value || null,

// Sau (ĐÚNG)
discountPriceStartAt: formatDate(document.getElementById('variantDiscountStart')?.value),
discountPriceEndAt: formatDate(document.getElementById('variantDiscountEnd')?.value),
```

### **2. Cải thiện data validation:**
```javascript
// Xử lý date format
const formatDate = (dateString) => {
    if (!dateString) return null;
    try {
        const date = new Date(dateString);
        if (isNaN(date.getTime())) return null;
        return date.toISOString();
    } catch (e) {
        console.warn('Invalid date format:', dateString);
        return null;
    }
};

// Xử lý number fields
const parseNumber = (value, defaultValue = 0) => {
    const num = parseFloat(value);
    return isNaN(num) ? defaultValue : num;
};
```

### **3. Sửa logic xử lý response:**
```javascript
// Trước (SAI)
const result = await response.json();
if (result.status === 'ok') { ... }

// Sau (ĐÚNG)
if (response.ok) {
    const result = await response.json();
    if (result.status === 'ok') { ... }
} else {
    const errorResult = await response.json().catch(() => ({}));
    showError(errorResult.message || `Lỗi ${response.status}: Cập nhật thất bại`);
}
```

### **4. Cập nhật backend `updateVariant()`:**
```java
// Thêm xử lý discount price và thời gian
if (variantDTO.getDiscountPrice() != null && variantDTO.getDiscountPrice().compareTo(BigDecimal.ZERO) > 0) {
    variant.setDiscountPrice(variantDTO.getDiscountPrice());
    variant.setDiscountPriceStartAt(variantDTO.getDiscountPriceStartAt());
    variant.setDiscountPriceEndAt(variantDTO.getDiscountPriceEndAt());
} else {
    variant.setDiscountPrice(null);
    variant.setDiscountPriceStartAt(null);
    variant.setDiscountPriceEndAt(null);
}
```

### **5. Thêm logging chi tiết:**
```java
// Backend logging
System.out.println("=== UPDATE VARIANT ===");
System.out.println("Variant ID: " + variantId);
System.out.println("Received DTO: " + variantDTO);
// ... chi tiết từng field

// Frontend logging
console.log('Sending variant data:', formData);
console.log('Current variant ID:', this.currentVariantId);
console.log('Form data JSON:', JSON.stringify(formData, null, 2));
```

## **🎯 Kết quả mong đợi:**

### **1. Trước khi sửa:**
- ❌ 400 Bad Request
- ❌ Không biết lỗi gì
- ❌ Field names sai
- ❌ Response handling sai

### **2. Sau khi sửa:**
- ✅ API call thành công
- ✅ Field names đúng
- ✅ Response handling đúng
- ✅ Logging chi tiết để debug
- ✅ Xử lý discount price đầy đủ

## **🔧 Test sau khi sửa:**

1. **Mở modal biến thể**
2. **Thay đổi thông tin**
3. **Nhấn Save**
4. **Kiểm tra console logs:**
   - Frontend: Form data được gửi
   - Backend: DTO fields được nhận
5. **Kiểm tra response:**
   - Success: 200 OK
   - Error: 400 với message rõ ràng

## **📝 Lưu ý quan trọng:**

1. **Đảm bảo date format đúng** (YYYY-MM-DD)
2. **Kiểm tra console logs** để debug
3. **Backend logs** sẽ hiển thị chi tiết DTO fields
4. **Nếu vẫn lỗi**, kiểm tra validation trong `validateVariantData()`

## **🚀 Kết luận:**

- ✅ **Field names**: Đã sửa đúng
- ✅ **Response handling**: Đã cải thiện
- ✅ **Backend logic**: Đã bổ sung
- ✅ **Logging**: Đã thêm chi tiết
- ✅ **Data validation**: Đã cải thiện

**Bây giờ hãy test lại để xem lỗi 400 đã được sửa chưa! 🎯**
