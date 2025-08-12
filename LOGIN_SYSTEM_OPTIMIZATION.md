# Tối ưu hóa hệ thống đăng nhập - Tee Shirt Vibe

## Tổng quan
Đã tối ưu hóa hệ thống đăng nhập để tách biệt hoàn toàn giữa customer và admin, giải quyết vấn đề xung đột khi có cùng email.

## Vấn đề trước đây

### 1. Xung đột xác thực
- Customer và admin sử dụng cùng một `CustomUserDetailsService`
- Khi có cùng email, hệ thống không biết truy vấn ở bảng nào
- Gây ra lỗi xác thực và trải nghiệm người dùng kém

### 2. Thiếu phân biệt rõ ràng
- Không có thông báo rõ ràng về loại tài khoản
- Người dùng không biết mình đang đăng nhập vào hệ thống nào
- Khó khăn trong việc debug và bảo trì

## Giải pháp đã thực hiện

### 1. Tách biệt UserDetailsService

#### CustomerUserDetailsService
```java
@Service("customerUserDetailsService")
public class CustomerUserDetailsService implements UserDetailsService {
    // Chỉ xử lý xác thực cho Customer
    // Trả về ROLE_CUSTOMER
}
```

#### AdminUserDetailsService
```java
@Service("adminUserDetailsService")
public class AdminUserDetailsService implements UserDetailsService {
    // Chỉ xử lý xác thực cho Employee/Admin
    // Trả về ROLE_ADMIN hoặc ROLE_STAFF
}
```

### 2. Tách biệt AuthService

#### CustomerAuthService
- Xử lý đăng ký và đăng nhập cho customer
- Tạo cart và wishlist tự động
- Gửi email chào mừng

#### AdminAuthService
- Xử lý đăng nhập cho admin/employee
- Kiểm tra quyền truy cập
- Trả về thông tin employee

### 3. Cập nhật SecurityConfig

#### AuthenticationProvider riêng biệt
```java
@Bean
public DaoAuthenticationProvider customerAuthenticationProvider() {
    // Sử dụng CustomerUserDetailsService
}

@Bean
public DaoAuthenticationProvider adminAuthenticationProvider() {
    // Sử dụng AdminUserDetailsService
}
```

#### Filter Chain riêng biệt
- **Admin Filter Chain**: Xử lý `/admin/**` với `adminAuthenticationProvider`
- **Client Filter Chain**: Xử lý `/**` với `customerAuthenticationProvider`

### 4. Tách biệt Controller

#### AuthController (Customer)
```java
@RestController
@RequestMapping("/api/auth")
public class AuthController {
    // Xử lý đăng nhập/đăng ký customer
}
```

#### AdminAuthController (Admin)
```java
@RestController
@RequestMapping("/admin/api/auth")
public class AdminAuthController {
    // Xử lý đăng nhập admin
}
```

### 5. Cải thiện giao diện

#### Trang đăng nhập Customer
- Tiêu đề rõ ràng: "Đăng Nhập Khách Hàng"
- Thông báo lỗi chi tiết với icon
- Link chuyển hướng đến trang admin
- Button rõ ràng: "Đăng Nhập Khách Hàng"

#### Trang đăng nhập Admin
- Tiêu đề rõ ràng: "Đăng nhập Admin"
- Thông báo lỗi chi tiết với icon
- Link chuyển hướng đến trang customer
- Button rõ ràng: "Đăng nhập Admin"
- CSS hiện đại với gradient background

## Các file đã cập nhật

### Backend
1. **CustomerUserDetailsService.java** (mới)
   - UserDetailsService riêng cho customer
   - Chỉ xử lý Customer entity

2. **AdminUserDetailsService.java** (mới)
   - UserDetailsService riêng cho admin
   - Chỉ xử lý Employee entity

3. **CustomerAuthService.java** (mới)
   - AuthService riêng cho customer
   - Xử lý đăng ký và đăng nhập

4. **AdminAuthService.java** (mới)
   - AuthService riêng cho admin
   - Xử lý đăng nhập admin

5. **SecurityConfig.java**
   - Cập nhật để sử dụng 2 AuthenticationProvider riêng biệt
   - Cấu hình Filter Chain riêng cho admin và client

6. **AuthController.java**
   - Cập nhật để sử dụng CustomerAuthService

7. **AdminAuthController.java** (mới)
   - Controller riêng cho admin authentication

### Frontend
1. **login-register.html**
   - Cập nhật tiêu đề và thông báo
   - Thêm link chuyển hướng
   - Cải thiện UX

2. **danhNhap.html**
   - Cập nhật tiêu đề và thông báo
   - Thêm link chuyển hướng
   - Cải thiện giao diện

3. **dangNhap.css**
   - Thiết kế hiện đại với gradient
   - Responsive design
   - Hiệu ứng hover và transition

## Lợi ích

### 1. Giải quyết xung đột
- Customer và admin hoàn toàn tách biệt
- Không còn lỗi khi có cùng email
- Xác thực chính xác và nhanh chóng

### 2. Bảo mật tốt hơn
- Phân quyền rõ ràng
- Mỗi loại user có role riêng
- Dễ dàng kiểm soát quyền truy cập

### 3. Dễ bảo trì
- Code được tổ chức tốt
- Tách biệt logic xử lý
- Dễ debug và mở rộng

### 4. Trải nghiệm người dùng tốt hơn
- Giao diện rõ ràng
- Thông báo lỗi chi tiết
- Dễ dàng chuyển đổi giữa 2 hệ thống

## Cách hoạt động

### 1. Đăng nhập Customer
1. User truy cập `/account/login`
2. Form submit đến `/perform-login`
3. Client Filter Chain xử lý với `customerAuthenticationProvider`
4. `CustomerUserDetailsService` tìm kiếm trong bảng Customer
5. Nếu thành công, chuyển hướng đến `/`

### 2. Đăng nhập Admin
1. User truy cập `/admin/login`
2. Form submit đến `/admin/perform-admin-login`
3. Admin Filter Chain xử lý với `adminAuthenticationProvider`
4. `AdminUserDetailsService` tìm kiếm trong bảng Employee
5. Nếu thành công, chuyển hướng đến `/admin`

### 3. Xử lý lỗi
- Mỗi hệ thống có thông báo lỗi riêng
- Không ảnh hưởng lẫn nhau
- Dễ dàng debug và sửa lỗi

## Lưu ý kỹ thuật

### 1. Database
- Customer và Employee có thể có cùng email
- Không cần thay đổi cấu trúc database
- Mỗi bảng có logic xử lý riêng

### 2. Security
- Mỗi loại user có role riêng
- Phân quyền rõ ràng
- Bảo mật tốt hơn

### 3. Performance
- Xác thực nhanh hơn
- Không cần tìm kiếm ở nhiều bảng
- Cache hiệu quả hơn

## Kết luận
Hệ thống đăng nhập đã được tối ưu hóa hoàn toàn, giải quyết vấn đề xung đột và cải thiện đáng kể trải nghiệm người dùng. Việc tách biệt rõ ràng giữa customer và admin giúp hệ thống ổn định và dễ bảo trì hơn. 