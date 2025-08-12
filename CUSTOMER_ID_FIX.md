# Customer ID Fix for VNPay Payment Flow

## Vấn đề
Khi lưu thông tin đơn hàng vào localStorage cho VNPay payment, `customerId` bị null nên:
- Admin thấy đơn hàng như khách lẻ (guest)
- Khách hàng đã đăng nhập không thấy đơn hàng của mình trong tài khoản

## Nguyên nhân
- Frontend set `customerId: null` trong `orderData` 
- Backend không có cách để lấy thông tin customer hiện tại từ frontend
- Đơn hàng được tạo như khách lẻ thay vì khách hàng đã đăng nhập

## Giải pháp

### 1. Tạo API endpoint để lấy thông tin customer hiện tại

#### File: `CustomerController.java`
```java
@RestController
@RequestMapping("/api/customer")
public class CustomerController {
    
    @Autowired
    private CustomUserDetailsService customUserDetailsService;

    @GetMapping("/current")
    public ResponseEntity<ResponseObject> getCurrentCustomer(Authentication authentication) {
        try {
            Customer currentCustomer = customUserDetailsService.getCustomerInfo();
            if (currentCustomer == null) {
                return ResponseEntity.ok(new ResponseObject("false", "Không tìm thấy thông tin khách hàng", null));
            }
            
            Map<String, Object> customerResponse = new HashMap<>();
            customerResponse.put("customerId", currentCustomer.getCustomerId());
            customerResponse.put("name", currentCustomer.getName());
            customerResponse.put("email", currentCustomer.getEmail());
            customerResponse.put("phone", currentCustomer.getPhone());
            
            return ResponseEntity.ok(new ResponseObject("ok", "Lấy thông tin khách hàng thành công", customerResponse));
            
        } catch (Exception e) {
            return ResponseEntity.ok(new ResponseObject("false", "Có lỗi xảy ra: " + e.getMessage(), null));
        }
    }
}
```

### 2. Sửa frontend để lấy customerId trước khi tạo orderData

#### Trước:
```javascript
const orderData = {
  customerId: null, // Sẽ được set bởi backend
  // ... other fields
};
```

#### Sau:
```javascript
// Lấy thông tin customer hiện tại trước khi tạo orderData
let currentCustomerId = null;
try {
  const customerResponse = await fetch("/api/customer/current", {
    method: "GET",
    headers: { "Content-Type": "application/json" },
  });
  const customerData = await customerResponse.json();
  if (customerData.status === "ok" && customerData.data) {
    currentCustomerId = customerData.data.customerId;
    console.log("Current customer ID:", currentCustomerId);
  } else {
    console.log("Không lấy được thông tin customer, sẽ tạo đơn hàng như khách lẻ");
  }
} catch (error) {
  console.error("Lỗi khi lấy thông tin customer:", error);
}

const orderData = {
  customerId: currentCustomerId, // Sử dụng customerId thực tế nếu có
  // ... other fields
};
```

### 3. Áp dụng cho cả VNPay và COD

- **VNPay**: Lấy customerId trước khi lưu vào localStorage
- **COD**: Lấy customerId trước khi gọi API tạo đơn hàng

## Lợi ích

1. **Đúng khách hàng**: Đơn hàng được liên kết với customer đã đăng nhập
2. **Hiển thị đúng**: Khách hàng có thể thấy đơn hàng của mình trong tài khoản
3. **Admin dễ quản lý**: Phân biệt được đơn hàng của khách đăng nhập vs khách lẻ
4. **Backward compatible**: Vẫn hoạt động nếu không lấy được customerId (tạo như khách lẻ)

## Testing

Để test fix này:

1. **Đăng nhập** với tài khoản customer
2. **Tạo đơn hàng** với VNPay hoặc COD
3. **Kiểm tra console** để xem customerId có được lấy đúng không
4. **Xác nhận** đơn hàng xuất hiện trong tài khoản customer
5. **Kiểm tra admin** để thấy đơn hàng được liên kết với customer đúng

## Files đã thay đổi

- `teeshirt/src/main/java/com/datn/teeshirt/Controller/API/CustomerController.java` (New)
  - Tạo API endpoint `/api/customer/current` để lấy thông tin customer hiện tại

- `teeshirt/src/main/resources/templates/customer/account/shopping-cart.html`
  - Sửa logic tạo `orderData` cho cả VNPay và COD
  - Thêm API call để lấy `customerId` trước khi tạo đơn hàng

## API Endpoints

- `GET /api/customer/current` - Lấy thông tin customer hiện tại
  - Response: `{ "status": "ok", "data": { "customerId": 123, "name": "...", "email": "...", "phone": "..." } }` 