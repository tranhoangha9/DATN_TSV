# Hiển Thị Form Địa Chỉ Có Điều Kiện

## Tổng quan

Đã cập nhật logic hiển thị form địa chỉ để **chỉ hiển thị form phù hợp** với tình trạng địa chỉ của khách hàng. Hệ thống sẽ thông minh chuyển đổi giữa dropdown chọn địa chỉ và form nhập địa chỉ mới.

## Thay đổi chính

### ✅ **Logic hiển thị thông minh**

- **Có địa chỉ đã lưu**: Chỉ hiển thị dropdown chọn địa chỉ, ẩn form nhập địa chỉ
- **Chưa có địa chỉ**: Hiển thị form nhập địa chỉ đầy đủ (như trong sổ địa chỉ)
- **Chọn "Nhập địa chỉ mới"**: Chuyển sang hiển thị form nhập địa chỉ đầy đủ

### ✅ **Trải nghiệm người dùng tốt hơn**

- **Giao diện sạch sẽ**: Không hiển thị form không cần thiết
- **Chuyển đổi mượt mà**: Tự động chuyển đổi giữa các chế độ hiển thị
- **Thông báo rõ ràng**: Toast messages hướng dẫn người dùng

### ✅ **Tối ưu hóa không gian**

- **Tiết kiệm không gian**: Chỉ hiển thị form cần thiết
- **Giảm nhầm lẫn**: Người dùng không bị rối bởi nhiều form cùng lúc
- **Tập trung**: Tập trung vào tác vụ hiện tại

## Logic hoạt động

### 📋 **Khi có địa chỉ đã lưu**

```javascript
if (customerAddresses && customerAddresses.length > 0) {
  // Có địa chỉ đã lưu: Chỉ hiển thị dropdown chọn địa chỉ
  addressSelectBox.style.display = "block";
  provinceWardBox.style.display = "none"; // Ẩn form nhập địa chỉ

  // Tự động chọn địa chỉ mặc định
  const defaultAddress =
    customerAddresses.find((addr) => addr.isDefault) || customerAddresses[0];
  fillAddressForm(defaultAddress);
}
```

**Kết quả:**

- ✅ Hiển thị dropdown với danh sách địa chỉ đã lưu
- ✅ Tự động chọn địa chỉ mặc định
- ✅ Ẩn form nhập địa chỉ (tiết kiệm không gian)
- ✅ Thông tin địa chỉ được điền vào form ẩn (để lưu trữ)

### 📋 **Khi chưa có địa chỉ**

```javascript
else {
  // Không có địa chỉ đã lưu: Hiển thị form nhập địa chỉ đầy đủ
  addressSelectBox.style.display = "none";
  provinceWardBox.style.display = "block";

  // Điền thông tin khách hàng vào form
  if (selectedCustomer) {
    document.getElementById("shippingName").value = selectedCustomer.name || "";
    document.getElementById("shippingPhone").value = selectedCustomer.phoneNumber || "";
  }

  // Load tỉnh thành
  fetchProvinces();
}
```

**Kết quả:**

- ✅ Ẩn dropdown chọn địa chỉ (không có gì để chọn)
- ✅ Hiển thị form nhập địa chỉ đầy đủ
- ✅ Tự động điền tên và SĐT của khách hàng
- ✅ Load danh sách tỉnh thành

### 📋 **Khi chọn "Nhập địa chỉ mới"**

```javascript
function onSelectCustomerAddress() {
  const val = document.getElementById("customerAddressSelect").value;

  if (val) {
    // Chọn địa chỉ đã lưu
    fillAddressForm(addr);
    provinceWardBox.style.display = "none"; // Ẩn form nhập địa chỉ
  } else {
    // Nhập địa chỉ mới
    clearAddressForm();
    provinceWardBox.style.display = "block"; // Hiển thị form nhập địa chỉ
    fetchProvinces();
  }
}
```

**Kết quả:**

- ✅ Chuyển đổi mượt mà giữa chế độ chọn và nhập
- ✅ Clear form khi chuyển sang nhập mới
- ✅ Load lại danh sách tỉnh thành

## Frontend Implementation

### 🔧 **Hàm renderCustomerAddresses()**

```javascript
function renderCustomerAddresses() {
  const addressSelectBox = document.getElementById("addressSelectBox");
  const addressSelect = document.getElementById("customerAddressSelect");
  const provinceWardBox = document.getElementById("provinceWardBox");

  if (customerAddresses && customerAddresses.length > 0) {
    // Có địa chỉ đã lưu: Chỉ hiển thị dropdown chọn địa chỉ
    addressSelectBox.style.display = "block";
    provinceWardBox.style.display = "none"; // Ẩn form nhập địa chỉ

    // Tạo dropdown với địa chỉ đầy đủ
    const addressOptions = customerAddresses
      .map((addr) => {
        const isDefault = addr.isDefault ? " (Mặc định)" : "";
        const displayAddress = addr.fullAddress || addr.specificAddress;
        return `<option value="${addr.shippingAddressId}">${displayAddress}${isDefault}</option>`;
      })
      .join("");

    addressSelect.innerHTML =
      addressOptions + '<option value="">Nhập địa chỉ mới</option>';

    // Tự động chọn địa chỉ mặc định
    const defaultAddress =
      customerAddresses.find((addr) => addr.isDefault) || customerAddresses[0];
    fillAddressForm(defaultAddress);
  } else {
    // Không có địa chỉ đã lưu: Hiển thị form nhập địa chỉ đầy đủ
    addressSelectBox.style.display = "none";
    provinceWardBox.style.display = "block";

    // Điền thông tin khách hàng
    if (selectedCustomer) {
      document.getElementById("shippingName").value =
        selectedCustomer.name || "";
      document.getElementById("shippingPhone").value =
        selectedCustomer.phoneNumber || "";
    }

    fetchProvinces();
  }
}
```

### 🔧 **Hàm onSelectCustomerAddress()**

```javascript
function onSelectCustomerAddress() {
  const val = document.getElementById("customerAddressSelect").value;
  const provinceWardBox = document.getElementById("provinceWardBox");

  if (val) {
    // Chọn địa chỉ đã lưu
    const addr = customerAddresses.find((a) => a.shippingAddressId == val);
    if (addr) {
      fillAddressForm(addr);
      const displayAddress = addr.fullAddress || addr.specificAddress;
      showToast(`Đã chọn địa chỉ: ${displayAddress}`, "success");
    }
    // Ẩn form nhập địa chỉ khi chọn địa chỉ đã lưu
    provinceWardBox.style.display = "none";
  } else {
    // Nhập địa chỉ mới
    clearAddressForm();
    // Hiển thị form nhập địa chỉ đầy đủ
    provinceWardBox.style.display = "block";
    fetchProvinces();
    showToast("Đã chuyển sang nhập địa chỉ mới", "info");
  }
}
```

## Quy trình sử dụng

### 📋 **Khi khách hàng có địa chỉ đã lưu**

1. **Bật giao hàng** → Hệ thống load địa chỉ từ database
2. **Hiển thị dropdown** → Chỉ hiển thị dropdown chọn địa chỉ
3. **Tự động chọn** → Chọn địa chỉ mặc định
4. **Thông tin ẩn** → Thông tin địa chỉ được điền vào form ẩn
5. **Người dùng chọn** → Có thể chọn địa chỉ khác hoặc "Nhập địa chỉ mới"

### 📋 **Khi khách hàng chưa có địa chỉ**

1. **Bật giao hàng** → Hệ thống kiểm tra không có địa chỉ
2. **Hiển thị form** → Hiển thị form nhập địa chỉ đầy đủ
3. **Tự động điền** → Điền tên và SĐT của khách hàng
4. **Load tỉnh thành** → Load danh sách tỉnh thành
5. **Người dùng nhập** → Nhập địa chỉ chi tiết, chọn tỉnh, phường

### 📋 **Khi chọn "Nhập địa chỉ mới"**

1. **Chọn option** → Chọn "Nhập địa chỉ mới" từ dropdown
2. **Chuyển đổi** → Tự động chuyển sang hiển thị form nhập địa chỉ
3. **Clear form** → Clear thông tin địa chỉ cũ
4. **Điền thông tin** → Điền tên và SĐT của khách hàng
5. **Load tỉnh thành** → Load lại danh sách tỉnh thành

## Lợi ích

### 🚀 **Trải nghiệm người dùng tốt hơn**

- **Giao diện sạch sẽ**: Không hiển thị form không cần thiết
- **Chuyển đổi mượt mà**: Tự động chuyển đổi giữa các chế độ
- **Tập trung**: Người dùng tập trung vào tác vụ hiện tại

### 🎯 **Tối ưu hóa không gian**

- **Tiết kiệm không gian**: Chỉ hiển thị form cần thiết
- **Giảm nhầm lẫn**: Không bị rối bởi nhiều form cùng lúc
- **Tăng hiệu quả**: Thao tác nhanh hơn, ít lỗi hơn

### 🔧 **Logic thông minh**

- **Tự động phát hiện**: Tự động phát hiện tình trạng địa chỉ
- **Xử lý linh hoạt**: Xử lý tất cả các trường hợp có thể
- **Dễ bảo trì**: Code rõ ràng, logic tách biệt

## Testing

### ✅ **Test cases**

1. **Khách hàng có địa chỉ** → Chỉ hiển thị dropdown, ẩn form nhập
2. **Khách hàng chưa có địa chỉ** → Hiển thị form nhập đầy đủ, ẩn dropdown
3. **Chọn địa chỉ từ dropdown** → Ẩn form nhập, hiển thị thông tin địa chỉ
4. **Chọn "Nhập địa chỉ mới"** → Hiển thị form nhập, clear thông tin cũ
5. **Chuyển đổi khách hàng** → Tự động cập nhật hiển thị phù hợp

### ✅ **UI/UX validation**

- Kiểm tra giao diện sạch sẽ, không bị rối
- Kiểm tra chuyển đổi mượt mà giữa các chế độ
- Kiểm tra thông báo rõ ràng cho người dùng

## Kết luận

Tính năng hiển thị form địa chỉ có điều kiện đã được triển khai thành công, cải thiện đáng kể trải nghiệm người dùng. Hệ thống hoạt động thông minh và tự động, giúp người dùng tập trung vào tác vụ hiện tại mà không bị phân tâm bởi các form không cần thiết.
