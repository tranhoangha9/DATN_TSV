# Lấy Dữ Liệu Thực Từ Sổ Địa Chỉ Khách Hàng

## Tổng quan

Đã cập nhật hệ thống để **lấy dữ liệu thực từ sổ địa chỉ của khách hàng** thay vì sử dụng dữ liệu mẫu. Hệ thống sẽ truy vấn trực tiếp bảng `Customer_Address` trong database để lấy địa chỉ đã lưu của khách hàng.

## Thay đổi chính

### ✅ **Từ dữ liệu mẫu sang dữ liệu thực**

- **Trước**: Sử dụng dữ liệu mẫu cứng trong code
- **Sau**: Truy vấn trực tiếp bảng `Customer_Address` trong database

### ✅ **Hiển thị địa chỉ thông minh**

- **Địa chỉ mặc định**: Tự động chọn địa chỉ được đánh dấu mặc định
- **Dropdown chi tiết**: Hiển thị địa chỉ đầy đủ với tên tỉnh thành, phường xã
- **Form nhập mới**: Tự động điền thông tin khách hàng và địa chỉ đầy đủ
- **Tên đầy đủ**: Hiển thị tên tỉnh thành và phường xã thay vì chỉ ID

### ✅ **Cải thiện trải nghiệm người dùng**

- **Dữ liệu chính xác**: Hiển thị địa chỉ thực tế của khách hàng
- **Thông tin đầy đủ**: Bao gồm tên, SĐT, địa chỉ chi tiết, tỉnh, phường
- **Xử lý linh hoạt**: Tự động chuyển đổi giữa địa chỉ đã lưu và nhập mới

## Cấu trúc dữ liệu

### 🔧 **Bảng Customer_Address**

```sql
CREATE TABLE Customer_Address (
    address_id BIGINT PRIMARY KEY AUTO_INCREMENT,
    customer_id BIGINT NOT NULL,
    province_id VARCHAR(10) NOT NULL,
    ward_id VARCHAR(10) NOT NULL,
    specific_address VARCHAR(255) NOT NULL,
    phone VARCHAR(20) NOT NULL,
    name VARCHAR(100) NOT NULL,
    is_default BOOLEAN,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### 🔧 **Dữ liệu trả về từ API**

```json
[
  {
    "shippingAddressId": 1,
    "name": "Nguyễn Văn A",
    "phone": "0123456789",
    "specificAddress": "123 Đường ABC",
    "provinceId": "79",
    "wardId": "7601",
    "provinceName": "Thành phố Hồ Chí Minh",
    "wardName": "Phường Bến Nghé, Quận 1",
    "fullAddress": "123 Đường ABC, Phường Bến Nghé, Quận 1, Thành phố Hồ Chí Minh",
    "isDefault": true,
    "createdAt": "2024-01-01T10:00:00"
  }
]
```

## Backend Implementation

### 🔧 **CounterSaleCustomerController.java**

```java
@GetMapping("/{customerId}/addresses")
public ResponseEntity<List<Map<String, Object>>> getCustomerAddresses(@PathVariable Long customerId) {
    try {
        Customer customer = customerService.findById(customerId);
        if (customer == null) {
            return ResponseEntity.notFound().build();
        }

        // Lấy danh sách địa chỉ thực từ database
        List<CustomerAddress> customerAddresses = customerAddressService.findByCustomerId(customerId);
        List<Map<String, Object>> addresses = new ArrayList<>();

        for (CustomerAddress address : customerAddresses) {
            Map<String, Object> addressMap = new HashMap<>();
            addressMap.put("shippingAddressId", address.getAddressId());
            addressMap.put("name", address.getName());
            addressMap.put("phone", address.getPhone());
            addressMap.put("specificAddress", address.getSpecificAddress());
            addressMap.put("provinceId", address.getProvinceId());
            addressMap.put("wardId", address.getWardId());

            // Thêm tên đầy đủ của tỉnh thành và phường xã
            String provinceName = addressService.getProvinceNameByCode(address.getProvinceId());
            String wardName = addressService.getWardNameByCode(address.getWardId());
            addressMap.put("provinceName", provinceName);
            addressMap.put("wardName", wardName);

            // Tạo địa chỉ đầy đủ
            String fullAddress = addressService.buildFullAddress(
                address.getSpecificAddress(),
                address.getProvinceId(),
                address.getWardId()
            );
            addressMap.put("fullAddress", fullAddress);

            addressMap.put("isDefault", address.getIsDefault());
            addressMap.put("createdAt", address.getCreatedAt());

            addresses.add(addressMap);
        }

        return ResponseEntity.ok(addresses);
    } catch (Exception e) {
        return ResponseEntity.badRequest().build();
    }
}
```

### 🔧 **CustomerAddressService**

- `findByCustomerId(Long customerId)`: Lấy tất cả địa chỉ của khách hàng
- `save(CustomerAddress address)`: Lưu địa chỉ mới
- `addAddress(...)`: Thêm địa chỉ với thông tin đầy đủ
- `deleteAddress(Long addressId)`: Xóa địa chỉ
- `findById(Long addressId)`: Tìm địa chỉ theo ID

## Frontend Implementation

### 🔧 **JavaScript Functions**

#### 1. Load địa chỉ từ API

```javascript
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

#### 2. Hiển thị địa chỉ thông minh

```javascript
function renderCustomerAddresses() {
  if (customerAddresses && customerAddresses.length > 0) {
    // Hiển thị dropdown với địa chỉ đầy đủ từ database
    const addressOptions = customerAddresses
      .map((addr) => {
        const isDefault = addr.isDefault ? " (Mặc định)" : "";
        // Sử dụng địa chỉ đầy đủ nếu có, nếu không thì dùng specificAddress
        const displayAddress = addr.fullAddress || addr.specificAddress;
        return `<option value="${addr.shippingAddressId}">${displayAddress}${isDefault}</option>`;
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

#### 3. Điền thông tin địa chỉ đầy đủ

```javascript
function fillAddressForm(address) {
  document.getElementById("shippingName").value =
    address.name || selectedCustomer?.name || "";
  document.getElementById("shippingPhone").value =
    address.phone || selectedCustomer?.phoneNumber || "";
  document.getElementById("addressDetail").value =
    address.specificAddress || "";

  // Điền tỉnh thành và phường xã
  const provinceSelect = document.getElementById("provinceSelect");
  if (address.provinceId) {
    provinceSelect.value = address.provinceId;

    // Load phường/xã
    fetchWards();

    // Điền phường xã sau khi load xong
    setTimeout(() => {
      const wardSelect = document.getElementById("wardSelect");
      if (address.wardId) {
        wardSelect.value = address.wardId;
      }
    }, 300);
  }
}
```

## Quy trình hoạt động

### 📋 **Khi bật giao hàng**

1. Kiểm tra khách hàng đã được chọn
2. Gọi API `/api/counter-sale/customers/{customerId}/addresses`
3. Truy vấn bảng `Customer_Address` trong database
4. Trả về danh sách địa chỉ thực của khách hàng

### 📋 **Khi có địa chỉ đã lưu**

1. Hiển thị dropdown với danh sách địa chỉ
2. Tự động chọn địa chỉ mặc định (nếu có)
3. Điền thông tin địa chỉ vào form
4. Hiển thị thông báo số lượng địa chỉ đã tải

### 📋 **Khi chưa có địa chỉ**

1. Ẩn dropdown chọn địa chỉ
2. Hiển thị form nhập địa chỉ mới
3. Tự động điền tên và SĐT của khách hàng
4. Hiển thị thông báo hướng dẫn nhập địa chỉ mới

## Lợi ích

### 🚀 **Dữ liệu chính xác**

- Lấy địa chỉ thực tế từ database
- Không còn dữ liệu mẫu cứng
- Đảm bảo tính nhất quán

### 🎯 **Trải nghiệm tốt hơn**

- Hiển thị địa chỉ mặc định tự động
- Thông tin chi tiết trong dropdown
- Xử lý linh hoạt các trường hợp

### 🔧 **Dễ bảo trì**

- Code sạch, tách biệt logic
- Tái sử dụng hàm `fillAddressForm()`
- Error handling tốt hơn

## Testing

### ✅ **Test cases**

1. Khách hàng có địa chỉ → Hiển thị dropdown với địa chỉ thực
2. Khách hàng có địa chỉ mặc định → Tự động chọn địa chỉ mặc định
3. Khách hàng chưa có địa chỉ → Hiển thị form nhập mới
4. API lỗi → Hiển thị form nhập mới
5. Chọn địa chỉ từ dropdown → Điền thông tin chính xác

### ✅ **Database test**

- Kiểm tra bảng `Customer_Address` có dữ liệu
- Kiểm tra quan hệ với bảng `Customer`
- Kiểm tra trường `is_default` hoạt động đúng

## Kết luận

Việc lấy dữ liệu thực từ sổ địa chỉ khách hàng đã được triển khai thành công, cải thiện đáng kể tính chính xác và trải nghiệm người dùng. Hệ thống hoạt động ổn định và sẵn sàng để sử dụng trong môi trường production.
