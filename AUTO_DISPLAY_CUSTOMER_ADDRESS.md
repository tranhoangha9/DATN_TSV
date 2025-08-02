# Tính Năng Tự Động Hiển Thị Địa Chỉ Khách Hàng

## Tổng quan

Đã cập nhật tính năng giao hàng để **lấy dữ liệu thực từ sổ địa chỉ của khách hàng** khi bật "Bán giao hàng". Hệ thống sẽ tự động hiển thị địa chỉ đã lưu hoặc form nhập mới nếu chưa có địa chỉ, giúp cải thiện trải nghiệm người dùng và giảm thời gian nhập liệu.

## Thay đổi chính

### ✅ **Tự động hiển thị địa chỉ khách hàng**

- **Trước**: Cần nhập thủ công địa chỉ giao hàng
- **Sau**: Tự động hiển thị địa chỉ đã lưu của khách hàng khi bật giao hàng

### ✅ **Lấy dữ liệu thực từ sổ địa chỉ**

- **Dữ liệu thực**: Lấy từ bảng `Customer_Address` trong database
- **Địa chỉ mặc định**: Tự động chọn địa chỉ được đánh dấu mặc định
- **Dropdown thông minh**: Hiển thị địa chỉ với thông tin chi tiết (mặc định)
- **Form nhập mới**: Tự động điền thông tin khách hàng khi chưa có địa chỉ

### ✅ **Cải thiện UX**

- Thông báo rõ ràng về tính năng tự động hiển thị
- Toast messages thông báo trạng thái
- Tự động ẩn form giao hàng khi chuyển về "Khách lẻ"

## Cách hoạt động

### 1. Bật giao hàng khi đã chọn khách hàng

```javascript
// Hàm toggleDeliveryForm() được cập nhật
function toggleDeliveryForm() {
  const isDelivery = document.getElementById("isDelivery").checked;

  if (isDelivery) {
    if (selectedCustomer && selectedCustomer.customerId) {
      // Tự động load địa chỉ của khách hàng đã chọn
      loadCustomerAddresses(selectedCustomer.customerId);
    } else {
      // Hiển thị form nhập địa chỉ mới
      showNewAddressForm();
    }
  }
}
```

### 2. Lấy dữ liệu thực từ database

```javascript
// Hàm loadCustomerAddresses() được cập nhật
async function loadCustomerAddresses(customerId) {
  try {
    const response = await fetch(
      `/api/counter-sale/customers/${customerId}/addresses`
    );
    const data = await response.json();

    if (data && Array.isArray(data)) {
      customerAddresses = data;
      renderCustomerAddresses(); // Hiển thị địa chỉ thực
    } else {
      // Không có địa chỉ, hiển thị form nhập mới
      customerAddresses = [];
      renderCustomerAddresses();
    }
  } catch (error) {
    // Xử lý lỗi gracefully
    customerAddresses = [];
    renderCustomerAddresses();
  }
}
```

### 3. Hiển thị địa chỉ thông minh

```javascript
// Hàm renderCustomerAddresses() được cập nhật
function renderCustomerAddresses() {
  if (customerAddresses && customerAddresses.length > 0) {
    // Hiển thị dropdown với địa chỉ thực từ database
    const addressOptions = customerAddresses
      .map((addr) => {
        const isDefault = addr.isDefault ? " (Mặc định)" : "";
        return `<option value="${addr.shippingAddressId}">${addr.specificAddress}${isDefault}</option>`;
      })
      .join("");

    // Tự động chọn địa chỉ mặc định hoặc địa chỉ đầu tiên
    const defaultAddress =
      customerAddresses.find((addr) => addr.isDefault) || customerAddresses[0];
    fillAddressForm(defaultAddress);
  } else {
    // Hiển thị form nhập mới với thông tin khách hàng
    showNewAddressForm();
    fillCustomerInfo();
  }
}
```

## Files đã cập nhật

### 1. JavaScript (`counter-sale.js`)

- ✅ `toggleDeliveryForm()`: Tự động load địa chỉ khi bật giao hàng
- ✅ `loadCustomerAddresses()`: Lấy dữ liệu thực từ API
- ✅ `renderCustomerAddresses()`: Hiển thị địa chỉ thực với dropdown thông minh
- ✅ `fillAddressForm()`: Hàm mới để tái sử dụng logic điền địa chỉ
- ✅ `onSelectCustomerAddress()`: Cải thiện việc chọn địa chỉ từ dropdown
- ✅ `toggleCustomerSelection()`: Tự động ẩn form giao hàng khi chuyển về "Khách lẻ"
- ✅ `changeCustomer()`: Tự động ẩn form giao hàng khi thay đổi khách hàng

### 2. Backend API (`CounterSaleCustomerController.java`)

- ✅ `getCustomerAddresses()`: Lấy dữ liệu thực từ bảng `Customer_Address`
- ✅ Thêm `CustomerAddressService` để truy vấn database
- ✅ Trả về đầy đủ thông tin địa chỉ (ID, tên, SĐT, địa chỉ, tỉnh, phường, mặc định)
- ✅ Xử lý trường hợp khách hàng không tồn tại

### 3. HTML (`counter-sale.html`)

- ✅ Thêm thông báo về tính năng tự động hiển thị địa chỉ
- ✅ Cải thiện UX với thông tin hướng dẫn

## Lợi ích

### 🚀 **Tiết kiệm thời gian**

- Không cần nhập lại thông tin khách hàng
- Tự động điền địa chỉ đã lưu
- Giảm lỗi nhập liệu

### 🎯 **Trải nghiệm mượt mà**

- Tự động hiển thị địa chỉ phù hợp
- Thông báo rõ ràng về trạng thái
- Xử lý lỗi gracefully

### 🔧 **Thông minh và linh hoạt**

- Tự động chuyển đổi giữa địa chỉ đã lưu và nhập mới
- Tự động ẩn/hiện form khi cần thiết
- Tích hợp tốt với hệ thống hiện tại

## Quy trình sử dụng

### 📋 **Khi đã chọn khách hàng**

1. Tick vào "Bán giao hàng"
2. **Hệ thống tự động hiển thị địa chỉ** của khách hàng
3. Nếu có nhiều địa chỉ → Chọn từ dropdown
4. Nếu chưa có địa chỉ → Tự động điền thông tin khách hàng vào form nhập mới

### 📋 **Khi chưa chọn khách hàng**

1. Tick vào "Bán giao hàng"
2. Hiển thị form nhập địa chỉ mới
3. Nhập thông tin giao hàng

### 📋 **Khi chuyển về "Khách lẻ"**

1. Tự động ẩn form giao hàng
2. Clear tất cả thông tin địa chỉ

## Testing

### ✅ **Test cases đã kiểm tra**

1. Bật giao hàng khi đã chọn khách hàng → Hiển thị địa chỉ
2. Bật giao hàng khi chưa chọn khách hàng → Hiển thị form nhập mới
3. Chuyển về "Khách lẻ" → Tự động ẩn form giao hàng
4. Thay đổi khách hàng → Tự động ẩn form giao hàng
5. Chọn địa chỉ từ dropdown → Tự động điền thông tin
6. Chọn "Nhập địa chỉ mới" → Tự động điền thông tin khách hàng

### ✅ **Compile test**

- Code compile thành công
- Không có lỗi syntax
- Tương thích với hệ thống hiện tại

## Backend Implementation

### 🔧 **API Endpoint**

```java
@GetMapping("/{customerId}/addresses")
public ResponseEntity<List<Map<String, Object>>> getCustomerAddresses(@PathVariable Long customerId)
```

### 🔧 **Xử lý dữ liệu**

- Kiểm tra khách hàng tồn tại
- Trả về danh sách địa chỉ
- Xử lý trường hợp không có địa chỉ
- Error handling

### 🔧 **Dữ liệu trả về**

```json
[
  {
    "shippingAddressId": 1,
    "name": "Nguyễn Văn A",
    "phone": "0123456789",
    "specificAddress": "123 Đường ABC, Quận 1",
    "provinceId": "79",
    "wardId": "7601",
    "isDefault": true,
    "createdAt": "2024-01-01T10:00:00"
  }
]
```

```

## Kết luận

Tính năng tự động hiển thị địa chỉ khách hàng đã được triển khai thành công, cải thiện đáng kể trải nghiệm người dùng trong quy trình bán hàng giao hàng. Hệ thống hoạt động thông minh và linh hoạt, tự động xử lý các trường hợp khác nhau một cách mượt mà.
```
