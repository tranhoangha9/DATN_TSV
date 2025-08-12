# Sửa Lỗi Lưu Thông Tin Khách Hàng Cho VNPay

## Vấn Đề

Khi khách hàng thanh toán qua VNPay, thông tin khách hàng không được lưu đúng cách vào đơn hàng. Điều này dẫn đến:

1. **Đơn hàng xuất hiện như khách lẻ** trong admin panel
2. **Khách hàng không thấy đơn hàng** trong lịch sử đặt hàng
3. **Không thể theo dõi** đơn hàng của khách hàng đã đăng nhập

## Nguyên Nhân

Trong hàm `createOrderAfterVNPay` của `PaymentController.java`, khi tạo đơn hàng sau khi thanh toán VNPay thành công:

```java
// Code cũ - SAI
var order = orderService.createOrderFromDTO(orderDTO, null);
```

Thay vì truyền `null` cho customer, cần phải lấy customer thực tế từ `customerId` trong `orderData`.

## Giải Pháp

### 1. Thêm CustomerRepository

```java
@Controller
public class PaymentController {
    private final PaymentRepository paymentRepository;
    private final OrderRepository orderRepository;
    private final EmailService emailService;
    private final CustomerRepository customerRepository; // Thêm dòng này
    
    public PaymentController(PaymentRepository paymentRepository, 
                           OrderRepository orderRepository, 
                           EmailService emailService,
                           CustomerRepository customerRepository) { // Thêm parameter
        this.paymentRepository = paymentRepository;
        this.orderRepository = orderRepository;
        this.emailService = emailService;
        this.customerRepository = customerRepository; // Thêm dòng này
    }
}
```

### 2. Sửa Logic Tạo Đơn Hàng

```java
// Lấy customer từ customerId nếu có
com.datn.teeshirt.Entity.Customer customer = null;
if (orderDTO.getCustomerId() != null) {
    try {
        customer = customerRepository.findById(orderDTO.getCustomerId()).orElse(null);
        System.out.println("Found customer: " + (customer != null ? customer.getName() : "null"));
    } catch (Exception e) {
        System.out.println("Error finding customer: " + e.getMessage());
    }
}

// Tạo đơn hàng với customer thực tế
var order = orderService.createOrderFromDTO(orderDTO, customer);
```

### 3. Thêm Import

```java
import com.datn.teeshirt.Repository.CustomerRepository;
```

## Luồng Xử Lý Hoàn Chỉnh

### 1. Khách Hàng Chọn VNPay

```javascript
// Trong shopping-cart.html
if (bankRadio.checked) {
    // Lấy thông tin customer hiện tại
    let currentCustomerId = null;
    try {
        const customerResponse = await fetch("/api/customer/current", {
            method: "GET",
            headers: { "Content-Type": "application/json" },
        });
        const customerData = await customerResponse.json();
        if (customerData.status === "ok" && customerData.data) {
            currentCustomerId = customerData.data.customerId;
        }
    } catch (error) {
        console.error("Lỗi khi lấy thông tin customer:", error);
    }
    
    // Lưu orderData với customerId thực tế
    const orderData = {
        customerId: currentCustomerId, // Sử dụng customerId thực tế
        // ... các thông tin khác
    };
    
    localStorage.setItem("pendingOrderData", JSON.stringify(orderData));
}
```

### 2. VNPay Callback

```java
// Trong PaymentController.java
@GetMapping("/payment-result")
public String viewPaymentResult(HttpServletRequest request, Model model) {
    if ("00".equals(request.getParameter("vnp_TransactionStatus"))) {
        String txnRef = fields.get("vnp_TxnRef").toString();
        return "redirect:/shopping-cart?payment=success&txnRef=" + txnRef + "&amount=" + amount;
    }
}
```

### 3. Tạo Đơn Hàng Sau Thanh Toán

```java
// Trong PaymentController.java
@PostMapping("/api/payment/create-order-after-vnpay")
public ResponseEntity<Map<String, Object>> createOrderAfterVNPay(@RequestBody Map<String, Object> request) {
    // Lấy customer từ customerId
    com.datn.teeshirt.Entity.Customer customer = null;
    if (orderDTO.getCustomerId() != null) {
        customer = customerRepository.findById(orderDTO.getCustomerId()).orElse(null);
    }
    
    // Tạo đơn hàng với customer thực tế
    var order = orderService.createOrderFromDTO(orderDTO, customer);
}
```

## Kiểm Tra Kết Quả

### 1. Kiểm Tra Database

```sql
-- Kiểm tra đơn hàng có customer_id không null
SELECT o.order_id, o.customer_id, c.name as customer_name 
FROM orders o 
LEFT JOIN customers c ON o.customer_id = c.customer_id 
WHERE o.order_id = [ORDER_ID];
```

### 2. Kiểm Tra Admin Panel

- Đơn hàng sẽ hiển thị tên khách hàng thay vì "Khách lẻ"
- Có thể tìm kiếm theo tên khách hàng

### 3. Kiểm Tra Customer Panel

- Khách hàng sẽ thấy đơn hàng trong lịch sử đặt hàng
- Có thể theo dõi trạng thái đơn hàng

## Logging và Debug

### 1. Console Logs

```java
System.out.println("CustomerIdObj: " + customerIdObj + " (type: " + 
    (customerIdObj != null ? customerIdObj.getClass().getName() : "null") + ")");
System.out.println("Found customer: " + (customer != null ? customer.getName() : "null"));
```

### 2. Frontend Logs

```javascript
console.log("Current customer ID:", currentCustomerId);
console.log("OrderData with customerId:", orderData);
```

## Test Cases

### 1. Test Khách Hàng Đã Đăng Nhập

1. Đăng nhập với tài khoản khách hàng
2. Thêm sản phẩm vào giỏ hàng
3. Chọn thanh toán VNPay
4. Hoàn tất thanh toán
5. Kiểm tra đơn hàng trong admin panel
6. Kiểm tra đơn hàng trong customer panel

### 2. Test Khách Lẻ

1. Không đăng nhập
2. Thêm sản phẩm vào giỏ hàng
3. Chọn thanh toán VNPay
4. Hoàn tất thanh toán
5. Kiểm tra đơn hàng hiển thị "Khách lẻ"

## Lưu Ý Quan Trọng

### 1. Xử Lý Lỗi

```java
try {
    customer = customerRepository.findById(orderDTO.getCustomerId()).orElse(null);
} catch (Exception e) {
    System.out.println("Error finding customer: " + e.getMessage());
    // Vẫn tạo đơn hàng như khách lẻ nếu có lỗi
}
```

### 2. Fallback

Nếu không tìm thấy customer hoặc có lỗi:
- Vẫn tạo đơn hàng thành công
- Đơn hàng sẽ hiển thị như khách lẻ
- Không làm gián đoạn quá trình thanh toán

### 3. Performance

- Chỉ query database khi cần thiết
- Sử dụng try-catch để tránh crash
- Log đầy đủ để debug

## Kết Quả Mong Đợi

Sau khi áp dụng fix này:

1. ✅ **Khách hàng đã đăng nhập**: Đơn hàng sẽ được liên kết với tài khoản
2. ✅ **Admin panel**: Hiển thị tên khách hàng thay vì "Khách lẻ"
3. ✅ **Customer panel**: Khách hàng thấy đơn hàng trong lịch sử
4. ✅ **Tracking**: Có thể theo dõi đơn hàng theo khách hàng
5. ✅ **Email**: Gửi email xác nhận đến đúng khách hàng

## Rollback Plan

Nếu có vấn đề, có thể rollback bằng cách:

1. Comment out phần lấy customer
2. Truyền `null` cho customer như code cũ
3. Test lại để đảm bảo không ảnh hưởng đến chức năng thanh toán

## Monitoring

### 1. Logs Cần Theo Dõi

```
Found customer: [Customer Name]
Error finding customer: [Error Message]
Creating order after VNPay payment
```

### 2. Metrics Cần Kiểm Tra

- Tỷ lệ đơn hàng VNPay có customer_id
- Số lượng lỗi khi tìm customer
- Thời gian xử lý tạo đơn hàng

## Kết Luận

Fix này đảm bảo rằng thông tin khách hàng được lưu đúng cách khi thanh toán qua VNPay, cải thiện trải nghiệm người dùng và khả năng quản lý đơn hàng của admin. 