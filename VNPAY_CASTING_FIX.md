# VNPay Payment Casting Fix

## Vấn đề
Lỗi `class java.lang.Integer cannot be cast to class java.lang.Long` xảy ra khi tạo đơn hàng sau khi thanh toán VNPay thành công.

## Nguyên nhân
- JavaScript gửi các số dưới dạng `Integer` 
- Java DTO yêu cầu kiểu `Long` cho các ID
- Casting trực tiếp `(Long)` gây ra lỗi khi gặp `Integer`

## Giải pháp

### 1. Sửa casting trong PaymentController.java

#### Trước:
```java
orderDTO.setCustomerId((Long) orderData.get("customerId"));
orderDTO.setEmployeeId((Long) orderData.get("employeeId"));
orderDTO.setCouponId((Long) orderData.get("couponId"));
```

#### Sau:
```java
Object customerIdObj = orderData.get("customerId");
Object employeeIdObj = orderData.get("employeeId");
Object couponIdObj = orderData.get("couponId");

orderDTO.setCustomerId(customerIdObj != null ? Long.valueOf(customerIdObj.toString()) : null);
orderDTO.setEmployeeId(employeeIdObj != null ? Long.valueOf(employeeIdObj.toString()) : null);
orderDTO.setCouponId(couponIdObj != null ? Long.valueOf(couponIdObj.toString()) : null);
```

### 2. Sửa casting cho OrderItemDTO

#### Trước:
```java
itemDTO.setProductVariantId((Long) itemData.get("productVariantId"));
itemDTO.setQuantity((Integer) itemData.get("quantity"));
```

#### Sau:
```java
Object productVariantIdObj = itemData.get("productVariantId");
Object quantityObj = itemData.get("quantity");

itemDTO.setProductVariantId(productVariantIdObj != null ? Long.valueOf(productVariantIdObj.toString()) : null);
itemDTO.setQuantity(quantityObj != null ? Integer.parseInt(quantityObj.toString()) : 0);
```

### 3. Thêm logging để debug

```java
System.out.println("=== Creating order after VNPay payment ===");
System.out.println("Request: " + request);
System.out.println("CustomerIdObj: " + customerIdObj + " (type: " + (customerIdObj != null ? customerIdObj.getClass().getName() : "null") + ")");
System.out.println("ProductVariantIdObj: " + productVariantIdObj + " (type: " + (productVariantIdObj != null ? productVariantIdObj.getClass().getName() : "null") + ")");
```

## Lợi ích

1. **An toàn**: Sử dụng `Long.valueOf()` và `Integer.parseInt()` thay vì casting trực tiếp
2. **Linh hoạt**: Xử lý được cả `Integer` và `Long` từ JavaScript
3. **Debug**: Thêm logging để dễ dàng debug khi có lỗi
4. **Null-safe**: Kiểm tra null trước khi convert

## Testing

Để test fix này:

1. Tạo đơn hàng với VNPay
2. Thanh toán thành công
3. Kiểm tra console log để xem thông tin casting
4. Xác nhận đơn hàng được tạo thành công

## Files đã thay đổi

- `teeshirt/src/main/java/com/datn/teeshirt/Controller/Client/PaymentController.java`
  - Sửa casting trong method `createOrderAfterVNPay()`
  - Thêm logging để debug 