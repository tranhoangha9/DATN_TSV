# Khắc phục lỗi finalAmount NULL khi tạo đơn hàng

## Vấn đề
- Lỗi: `Cannot insert the value NULL into column 'final_amount'`
- Nguyên nhân: `finalAmount` bị null khi tạo đơn hàng
- Database constraint: `final_amount DECIMAL(10,2) NOT NULL`

## Giải pháp đã triển khai

### 1. Sửa OrderService.createOrderFromDTO()
- **Tính toán finalAmount nếu null**: Tự động tính từ totalAmount, shippingFee, discountAmount
- **Validation**: Kiểm tra các thành phần trước khi tính toán
- **Fallback values**: Sử dụng BigDecimal.ZERO cho các giá trị null

### 2. Sửa OrderService.createOrder()
- **Auto-calculation**: Tự động tính finalAmount nếu null
- **Validation**: Đảm bảo finalAmount không bao giờ null

### 3. Sửa AdminAPI OrderController.convertToOrder()
- **Complete implementation**: Implement đầy đủ method convertToOrder
- **Builder pattern**: Sử dụng Order.builder() để tạo entity
- **Null safety**: Kiểm tra và set default values

### 4. Logic tính toán finalAmount
```java
public BigDecimal calculateFinalAmount(BigDecimal totalAmount, BigDecimal shippingFee, BigDecimal discountAmount) {
    return totalAmount.add(shippingFee).subtract(discountAmount);
}
```

## Các trường hợp xử lý

### Trường hợp 1: finalAmount được cung cấp
- Sử dụng giá trị được cung cấp
- Validation để đảm bảo hợp lệ

### Trường hợp 2: finalAmount null
- Tính toán từ các thành phần:
  - totalAmount: Tổng từ items
  - shippingFee: Phí vận chuyển
  - discountAmount: Giảm giá
- Công thức: `finalAmount = totalAmount + shippingFee - discountAmount`

### Trường hợp 3: Các thành phần null
- Sử dụng BigDecimal.ZERO làm default
- Đảm bảo tính toán không bị lỗi

## Files đã sửa đổi
- `teeshirt/src/main/java/com/datn/teeshirt/Service/OrderService.java`
- `teeshirt/src/main/java/com/datn/teeshirt/Controller/API/AdminAPI/OrderController.java`

## Test Cases
- ✅ Tạo đơn hàng với finalAmount được cung cấp
- ✅ Tạo đơn hàng với finalAmount null (tự động tính)
- ✅ Tạo đơn hàng với các thành phần null (sử dụng default)
- ✅ Tạo đơn hàng từ counter-sale (admin)
- ✅ Tạo đơn hàng từ customer checkout

## Lợi ích
- **Không còn lỗi NULL constraint**: finalAmount luôn có giá trị
- **Flexible**: Hỗ trợ cả trường hợp có và không có finalAmount
- **Robust**: Xử lý tất cả trường hợp null
- **Consistent**: Logic tính toán thống nhất

## Cách sử dụng
1. **Customer checkout**: Gửi finalAmount hoặc để null (tự động tính)
2. **Admin counter-sale**: Gửi finalAmount hoặc để null (tự động tính)
3. **API calls**: Đảm bảo finalAmount không null trước khi gửi

## Validation Rules
- finalAmount >= 0 (database constraint)
- totalAmount >= 0
- shippingFee >= 0  
- discountAmount >= 0
- finalAmount = totalAmount + shippingFee - discountAmount 