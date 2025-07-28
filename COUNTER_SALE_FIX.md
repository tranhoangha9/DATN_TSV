# Khắc phục lỗi finalAmount NULL trong Counter-Sale

## Vấn đề
- Lỗi: `Cannot insert the value NULL into column 'final_amount'` khi thanh toán bán hàng tại quầy
- Nguyên nhân: `finalAmount` bị null hoặc undefined trong function `completeTransaction()`
- Ảnh hưởng: Không thể tạo đơn hàng từ trang counter-sale

## Giải pháp đã triển khai

### 1. Cải tiến tính toán finalAmount
```javascript
// Tính lại finalAmount với validation
const total = cart.items.reduce((sum, item) => {
  const itemPrice = parseFloat(item.price) || 0;
  const itemQuantity = parseInt(item.quantity) || 0;
  return sum + (itemPrice * itemQuantity);
}, 0);

const discountAmountValue = parseFloat(discountAmount) || 0;
const finalAmount = Math.max(0, total - discountAmountValue);
```

### 2. Validation đầy đủ
- **Kiểm tra finalAmount > 0**: Đảm bảo tổng tiền hợp lệ
- **Kiểm tra customerPayment >= finalAmount**: Đảm bảo khách trả đủ tiền
- **Parse số liệu an toàn**: Sử dụng `parseFloat()` và `parseInt()` với fallback

### 3. Cải tiến dữ liệu items
```javascript
const items = cart.items.map(item => ({
  productVariantId: item.variantId,
  quantity: parseInt(item.quantity) || 0,
  price: parseFloat(item.price) || 0,
  productName: item.productName || item.name || '',
  size: item.size || '',
  color: item.color || '',
  variantName: item.variantName || '',
  imageUrl: item.imageUrl || ''
}));
```

### 4. Debug logging
- Thêm `console.log('Order data being sent:', orderData)` để debug
- Thêm `console.error('Error creating order:', err)` để log lỗi

## Các cải tiến chi tiết

### Validation Logic
1. **Kiểm tra giỏ hàng**: Đảm bảo có items
2. **Parse số liệu**: Chuyển đổi string sang number an toàn
3. **Tính toán total**: Tổng từ tất cả items
4. **Tính finalAmount**: `total - discountAmount`
5. **Validation**: Đảm bảo `finalAmount > 0`
6. **Kiểm tra payment**: Đảm bảo khách trả đủ tiền

### Error Handling
- **Try-catch**: Bắt lỗi khi gọi API
- **Console logging**: Log chi tiết để debug
- **User feedback**: Hiển thị thông báo lỗi rõ ràng

### Data Sanitization
- **Parse numbers**: `parseFloat()` và `parseInt()` với fallback
- **Default values**: Sử dụng `|| 0` và `|| ''` cho các trường
- **Type safety**: Đảm bảo kiểu dữ liệu đúng

## Test Cases
- ✅ Giỏ hàng trống
- ✅ Items có giá trị null/undefined
- ✅ discountAmount null/undefined
- ✅ customerPayment không đủ
- ✅ finalAmount <= 0
- ✅ Tạo đơn hàng thành công

## Files đã sửa đổi
- `teeshirt/src/main/resources/static/admin_js/counter-sale.js`

## Lợi ích
- **Không còn lỗi NULL**: finalAmount luôn có giá trị hợp lệ
- **Robust**: Xử lý tất cả trường hợp null/undefined
- **User-friendly**: Thông báo lỗi rõ ràng
- **Debug-friendly**: Log chi tiết để troubleshoot

## Cách test
1. Vào trang counter-sale: `http://localhost:8080/admin/order/counter-sale`
2. Thêm sản phẩm vào giỏ hàng
3. Nhập số tiền khách trả
4. Click "Thanh toán"
5. Kiểm tra console log để debug nếu có lỗi

## Validation Rules
- finalAmount > 0
- customerPayment >= finalAmount
- items.length > 0
- Tất cả số liệu phải là number hợp lệ 