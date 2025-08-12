# Thay Đổi Logic Thanh Toán VNPay

## Tổng Quan

Đã thay đổi logic thanh toán VNPay từ "tạo đơn hàng trước → thanh toán → cập nhật payment" thành "tạo link thanh toán → thanh toán → tạo đơn hàng và payment".

## Vấn Đề Trước Đây

### Logic Cũ
1. Khách hàng đặt hàng
2. Tạo đơn hàng với trạng thái "pending"
3. Tạo payment với trạng thái "pending"
4. Redirect đến VNPay
5. Thanh toán thành công → cập nhật payment thành "completed"

### Vấn Đề
- Nếu khách hàng quay lại trang cũ sau khi tạo đơn hàng nhưng chưa thanh toán, sẽ có đơn hàng "pending" không hợp lệ
- Có thể tạo ra nhiều đơn hàng cho cùng một giao dịch
- Khó xử lý khi thanh toán thất bại

## Logic Mới

### Quy Trình Mới
1. Khách hàng đặt hàng
2. Lưu thông tin đơn hàng vào localStorage
3. Tạo link VNPay với TxnRef là timestamp
4. Redirect đến VNPay
5. Thanh toán thành công → callback về trang shopping-cart
6. Tạo đơn hàng và payment với trạng thái "completed"

### Ưu Điểm
- Không có đơn hàng "pending" không hợp lệ
- Chỉ tạo đơn hàng khi thanh toán thực sự thành công
- Dễ xử lý khi thanh toán thất bại
- Tránh duplicate orders

## Thay Đổi Backend

### 1. PaymentRestController.java
- Thêm endpoint `/api/payment/vnpay-url` để tạo link VNPay không cần orderId
- Sử dụng timestamp làm TxnRef thay vì orderId

### 2. PaymentController.java
- Cập nhật callback handler để redirect về shopping-cart với thông tin thanh toán
- Thêm endpoint `/api/payment/create-order-after-vnpay` để tạo đơn hàng sau khi thanh toán thành công

### 3. OrderService.java
- Logic trừ tồn kho vẫn giữ nguyên (chỉ trừ khi admin xác nhận)

## Thay Đổi Frontend

### 1. shopping-cart.html
- Thay đổi logic VNPay: không tạo đơn hàng trước
- Lưu thông tin đơn hàng vào localStorage
- Thêm hàm `handleVNPaySuccess()` để xử lý callback từ VNPay

### 2. Quy Trình Frontend
```javascript
// 1. Lưu thông tin đơn hàng
localStorage.setItem("pendingOrderData", JSON.stringify(orderData));

// 2. Tạo link VNPay
const response = await fetch("/api/payment/vnpay-url", {
  method: "POST",
  body: JSON.stringify({
    amount: finalAmount,
    orderInfo: "Đặt hàng TeeShirtVibe"
  })
});

// 3. Redirect đến VNPay
window.location.href = data.paymentDetails;

// 4. Callback từ VNPay
if (paymentStatus === "success") {
  await handleVNPaySuccess(txnRef, amount);
}
```

## API Endpoints

### 1. Tạo Link VNPay
```
POST /api/payment/vnpay-url
Body: {
  "amount": 100000,
  "orderInfo": "Đặt hàng TeeShirtVibe"
}
Response: {
  "paymentStatus": "OK",
  "transactionId": "1234567890",
  "paymentDetails": "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html?..."
}
```

### 2. Tạo Đơn Hàng Sau Thanh Toán
```
POST /api/payment/create-order-after-vnpay
Body: {
  "txnRef": "1234567890",
  "amount": "100000",
  "orderData": {
    "customerId": null,
    "shippingAddress": {...},
    "items": [...],
    "payment": {...}
  }
}
Response: {
  "status": "success",
  "orderId": 123,
  "message": "Tạo đơn hàng thành công"
}
```

## Xử Lý Lỗi

### 1. Thanh Toán Thất Bại
- Không tạo đơn hàng
- Giữ nguyên giỏ hàng
- Hiển thị thông báo lỗi

### 2. Callback Không Hợp Lệ
- Kiểm tra signature từ VNPay
- Không tạo đơn hàng nếu signature không đúng

### 3. Mất Thông Tin Đơn Hàng
- Kiểm tra localStorage có thông tin đơn hàng không
- Hiển thị thông báo lỗi nếu không tìm thấy

## Testing

### 1. Test Case: Thanh Toán Thành Công
1. Đặt hàng với VNPay
2. Thanh toán thành công
3. Kiểm tra đơn hàng được tạo với payment "completed"
4. Kiểm tra sản phẩm bị xóa khỏi giỏ hàng

### 2. Test Case: Thanh Toán Thất Bại
1. Đặt hàng với VNPay
2. Thanh toán thất bại hoặc hủy
3. Kiểm tra không có đơn hàng nào được tạo
4. Kiểm tra giỏ hàng vẫn nguyên

### 3. Test Case: Quay Lại Trang Cũ
1. Đặt hàng với VNPay
2. Quay lại trang shopping-cart
3. Kiểm tra không có đơn hàng nào được tạo
4. Kiểm tra giỏ hàng vẫn nguyên

## Lưu Ý

### 1. Session Management
- Hiện tại sử dụng localStorage để lưu thông tin đơn hàng
- Có thể cải thiện bằng cách sử dụng Redis hoặc database để lưu tạm thời

### 2. Security
- Kiểm tra signature từ VNPay để đảm bảo tính toàn vẹn
- Validate dữ liệu đầu vào trước khi tạo đơn hàng

### 3. Performance
- Tạo đơn hàng sau khi thanh toán có thể chậm hơn một chút
- Có thể thêm loading indicator trong quá trình tạo đơn hàng

## Tương Thích Ngược

- Logic COD vẫn giữ nguyên
- Logic trừ tồn kho vẫn giữ nguyên
- Các API khác không bị ảnh hưởng

## Kết Luận

Thay đổi này giúp tránh các vấn đề về đơn hàng không hợp lệ và đảm bảo chỉ tạo đơn hàng khi thanh toán thực sự thành công. Logic mới an toàn hơn và dễ quản lý hơn. 