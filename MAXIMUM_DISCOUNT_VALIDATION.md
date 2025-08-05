# Cải tiến Validation Giảm Giá Tối Đa

## Tổng quan
Đã thêm validation chi tiết cho giảm giá tối đa khi áp dụng mã giảm giá cho đơn hàng, bao gồm cả backend và frontend.

## Các cải tiến Backend

### 1. CouponService.java
- **File**: `teeshirt/src/main/java/com/datn/teeshirt/Service/CouponService.java`
- **Thay đổi**: Cải thiện method `validateAndCalculateDiscount()`

#### Các cải tiến:
- Thêm biến `isMaxDiscountApplied` để theo dõi việc áp dụng giảm giá tối đa
- Thêm thông tin chi tiết trong response:
  - `calculatedDiscount`: Giảm giá được tính toán theo phần trăm
  - `isMaxDiscountApplied`: Boolean cho biết có áp dụng giảm tối đa không
  - `code`: Mã coupon
  - `description`: Mô tả coupon
- Cải thiện message thông báo với thông tin chi tiết hơn

#### Logic validation:
```java
// Tính toán giảm giá theo phần trăm
BigDecimal calculatedDiscount = totalAmount.multiply(percent).divide(new BigDecimal("100"));

// Áp dụng giảm giá tối đa nếu vượt quá
boolean isMaxDiscountApplied = false;
if (coupon.getMaxDiscountAmount() != null && calculatedDiscount.compareTo(coupon.getMaxDiscountAmount()) > 0) {
    discount = coupon.getMaxDiscountAmount();
    isMaxDiscountApplied = true;
} else {
    discount = calculatedDiscount;
}
```

## Các cải tiến Frontend

### 1. Shopping-cart.html
- **File**: `teeshirt/src/main/resources/templates/customer/account/shopping-cart.html`

#### Các cải tiến:

##### a) Hiển thị thông tin chi tiết trong modal
- Thêm div `couponDetails` để hiển thị thông tin validation
- Hiển thị thông tin real-time khi người dùng nhập mã giảm giá

##### b) Preview real-time
- Thêm event listener cho input coupon với debounce 500ms
- Hiển thị thông tin validation ngay khi nhập từ 3 ký tự trở lên
- Thông tin hiển thị bao gồm:
  - ✅ Mã giảm giá hợp lệ
  - 📋 Mô tả coupon
  - 💰 Phần trăm giảm giá
  - 🎯 Giảm giá tối đa
  - 📊 Giảm giá tính toán
  - ⚠️ Thông báo đã áp dụng giảm tối đa
  - 💡 Thông báo chưa đạt giảm tối đa
  - 💸 Tiết kiệm thực tế

##### c) Cải thiện hiển thị trong summary
- Thêm thông tin validation vào phần hiển thị mã giảm giá đã chọn
- Lưu thông tin validation vào `window.lastCouponValidation`
- Hiển thị thông tin giảm tối đa trong summary

##### d) Debounce function
- Thêm function debounce để tránh gọi API quá nhiều
- Chỉ gọi API sau khi người dùng ngừng nhập 500ms

## Các tính năng mới

### 1. Validation Real-time
- Người dùng có thể thấy thông tin validation ngay khi nhập mã
- Hiển thị chi tiết về giảm giá tối đa và trạng thái áp dụng

### 2. Thông tin chi tiết
- Hiển thị rõ ràng khi nào áp dụng giảm giá tối đa
- Thông báo khi chưa đạt giảm giá tối đa
- Hiển thị số tiền tiết kiệm thực tế

### 3. UX cải thiện
- Thông tin validation được hiển thị với emoji và màu sắc
- Debounce để tránh spam API
- Thông tin được lưu trữ để hiển thị trong summary

## Cách hoạt động

1. **Khi người dùng nhập mã giảm giá**:
   - Sau 500ms không nhập, hệ thống sẽ gọi API validation
   - Hiển thị thông tin chi tiết về coupon nếu hợp lệ
   - Hiển thị lỗi nếu không hợp lệ

2. **Khi áp dụng mã giảm giá**:
   - Gọi API validation một lần nữa
   - Lưu thông tin validation vào `window.lastCouponValidation`
   - Cập nhật summary với thông tin chi tiết

3. **Trong summary**:
   - Hiển thị mã giảm giá đã chọn
   - Thêm thông tin về giảm tối đa nếu có
   - Hiển thị trạng thái đã đạt/chưa đạt giảm tối đa

## Lợi ích

1. **Minh bạch**: Người dùng biết rõ cách tính toán giảm giá
2. **Tránh nhầm lẫn**: Hiển thị rõ ràng khi nào áp dụng giảm tối đa
3. **UX tốt hơn**: Thông tin real-time và chi tiết
4. **Validation chặt chẽ**: Backend đảm bảo không vượt quá giảm tối đa

## Files đã thay đổi

1. `teeshirt/src/main/java/com/datn/teeshirt/Service/CouponService.java`
2. `teeshirt/src/main/resources/templates/customer/account/shopping-cart.html`

## Testing

Để test tính năng này:
1. Tạo một coupon với `maxDiscountAmount` = 50,000 VNĐ
2. Thêm sản phẩm vào giỏ hàng với tổng tiền > 500,000 VNĐ
3. Nhập mã coupon và quan sát thông tin validation
4. Kiểm tra hiển thị trong summary 