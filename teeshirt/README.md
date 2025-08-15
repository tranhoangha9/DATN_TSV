# 🎯 TEE SHIRT VIBE - HƯỚNG DẪN CHẠY DỰ ÁN

## **📋 Mô tả dự án**

**TeeShirtVibe2** là một hệ thống quản lý cửa hàng áo thun trực tuyến được xây dựng bằng **Spring Boot** với kiến trúc **MVC** và giao diện **Thymeleaf**. Dự án hỗ trợ cả **Admin/Staff** và **Customer** với các chức năng quản lý sản phẩm, đơn hàng, khuyến mãi và thanh toán.

## **🛠️ Công nghệ sử dụng**

### **Backend**
- **Java 17+** - Ngôn ngữ lập trình chính
- **Spring Boot 3.x** - Framework chính
- **Spring Security** - Bảo mật và xác thực
- **Spring Data JPA** - Truy cập dữ liệu
- **Hibernate** - ORM framework
- **Maven** - Quản lý dependencies

### **Frontend**
- **Thymeleaf** - Template engine
- **HTML5, CSS3, JavaScript (ES6+)** - Giao diện người dùng
- **Bootstrap 5** - Framework CSS
- **jQuery** - Thư viện JavaScript

### **Database**
- **SQL Server** - Hệ quản trị cơ sở dữ liệu chính

### **External Services**
- **Cloudinary** - Lưu trữ hình ảnh
- **VNPAY** - Cổng thanh toán
- **SMTP Gmail** - Gửi email

## **📁 Cấu trúc dự án**

```
DATN_TeeShirtVibe2/
├── teeshirt/                          # Thư mục chính của dự án
│   ├── src/
│   │   ├── main/
│   │   │   ├── java/com/datn/teeshirt/
│   │   │   │   ├── Config/            # Cấu hình Spring Security, Cloudinary, VNPAY
│   │   │   │   ├── Controller/        # Controllers cho Admin, API, Client
│   │   │   │   ├── DTO/               # Data Transfer Objects
│   │   │   │   ├── Entity/            # JPA Entities
│   │   │   │   ├── Repository/        # Data Access Layer
│   │   │   │   ├── Service/           # Business Logic Layer
│   │   │   │   ├── Security/          # UserDetailsService
│   │   │   │   └── Utils/             # Tiện ích
│   │   │   ├── resources/
│   │   │   │   ├── static/            # CSS, JS, Images
│   │   │   │   ├── templates/         # Thymeleaf templates
│   │   │   │   └── application.properties
│   │   │   └── webapp/
│   │   └── test/                      # Unit tests
│   ├── pom.xml                        # Maven dependencies
│   └── mvnw                           # Maven wrapper
├── src/                               # Frontend assets
└── .git/                              # Git repository
```

## **🚀 Hướng dẫn cài đặt và chạy dự án**

### **1. Yêu cầu hệ thống**

#### **Phần mềm cần thiết**
- **Java Development Kit (JDK) 17+**
- **Maven 3.6+**
- **SQL Server 2019+** hoặc **Azure SQL Database**
- **IDE**: **IntelliJ IDEA**, **Eclipse**, hoặc **VS Code**

#### **Kiểm tra Java và Maven**
```bash
# Kiểm tra Java version
java -version

# Kiểm tra Maven version
mvn -version
```

### **2. Clone và cài đặt dự án**

#### **Clone repository**
```bash
git clone https://github.com/ngochtpt00025/DATN_Tee-Shirt-Vibe.git (branch ngoc)
cd DATN_TeeShirtVibe2
```

### **3. Cấu hình cơ sở dữ liệu**

#### **Tạo database SQL Server**
```sql
-- Tạo database mới
CREATE DATABASE TeeShirtVibe3.0;
GO

-- Sử dụng database
USE TeeShirtVibe3.0;
GO
```

#### **Cấu hình application.properties (đã có sẵn)** 
Chỉnh sửa file `teeshirt/src/main/resources/application.properties`:

```properties
# Database Configuration
spring.datasource.url=jdbc:sqlserver://localhost:1433;databaseName=TeeShirtVibe2;encrypt=true;trustServerCertificate=true
spring.datasource.username=your_username
spring.datasource.password=your_password
spring.datasource.driver-class-name=com.microsoft.sqlserver.jdbc.SQLServerDriver

# JPA/Hibernate Configuration
spring.jpa.hibernate.ddl-auto=update
spring.jpa.show-sql=true
spring.jpa.properties.hibernate.format_sql=true
spring.jpa.properties.hibernate.dialect=org.hibernate.dialect.SQLServerDialect

# Cloudinary Configuration
cloudinary.cloud-name=your_cloud_name
cloudinary.api-key=your_api_key
cloudinary.api-secret=your_api_secret

# VNPAY Configuration
vnpay.tmn-code=your_tmn_code
vnpay.hash-secret=your_hash_secret
vnpay.pay-url=https://sandbox.vnpayment.vn/paymentv2/vpcpay.html
vnpay.return-url=http://localhost:8080/payment/vnpay-return

# Email Configuration (Gmail SMTP)
spring.mail.host=smtp.gmail.com
spring.mail.port=587
spring.mail.username=your_email@gmail.com
spring.mail.password=your_app_password
spring.mail.properties.mail.smtp.auth=true
spring.mail.properties.mail.smtp.starttls.enable=true

# Server Configuration
server.port=8080
spring.application.name=TeeShirtVibe2
```

### **4. Chạy dự án**

#### **Cách 1: Sử dụng Maven**
```bash
cd teeshirt
mvn spring-boot:run
```

#### **Cách 2: Sử dụng IDE**
1. Mở dự án trong **IntelliJ IDEA** hoặc **Eclipse**
2. Tìm class `TeeshirtApplication.java`
3. Click chuột phải → **Run 'TeeshirtApplication'**

#### **Cách 3: Sử dụng JAR file**
```bash
cd teeshirt
mvn clean package
java -jar target/teeshirt-0.0.1-SNAPSHOT.jar
```

### **5. Kiểm tra ứng dụng**

#### **Truy cập ứng dụng**
- **URL chính**: http://localhost:8080
- **Admin Panel**: http://localhost:8080/admin
- **Customer**: http://localhost:8080

#### **Tài khoản mặc định**
- **Admin**: admin@gmail.com / admin123

## **🔐 Cấu hình bảo mật**

### **Spring Security Configuration**
Dự án sử dụng **Spring Security** với 2 filter chains:

1. **Admin Filter Chain** (`/admin/**`)
   - Yêu cầu role: `ADMIN`, `STAFF`
   - Endpoint: `/admin/login`

2. **Client Filter Chain** (`/**`)
   - Cho phép truy cập công khai
   - Endpoint: `/login`, `/register`

### **Authentication Providers**
- **Admin Authentication**: Sử dụng `Employee` entity
- **Customer Authentication**: Sử dụng `Customer` entity

## **📱 Các chức năng chính**

### **Admin/Staff Panel**
- **Dashboard**: Thống kê tổng quan
- **Quản lý sản phẩm**: CRUD sản phẩm, danh mục, thuộc tính
- **Quản lý đơn hàng**: Xử lý đơn hàng, trạng thái
- **Quản lý khuyến mãi**: Tạo và quản lý voucher, khuyến mãi
- **Quản lý nhân viên**: CRUD nhân viên, phân quyền
- **Quản lý khách hàng**: Xem thông tin khách hàng
- **Báo cáo**: Thống kê doanh thu, bán hàng

### **Customer Portal**
- **Trang chủ**: Hiển thị sản phẩm nổi bật
- **Danh sách sản phẩm**: Tìm kiếm, lọc, phân trang
- **Chi tiết sản phẩm**: Xem thông tin, đánh giá
- **Giỏ hàng**: Thêm, sửa, xóa sản phẩm
- **Thanh toán**: VNPAY, COD
- **Tài khoản**: Thông tin cá nhân, lịch sử đơn hàng

## **🧪 Testing**

### **Unit Tests**
```bash
cd teeshirt
mvn test
```

### **Integration Tests**
```bash
mvn verify
```

### **Manual Testing**
1. **Test Admin Login**: http://localhost:8080/admin/login
2. **Test Customer Login**: http://localhost:8080/login
3. **Test Product Management**: Tạo, sửa, xóa sản phẩm
4. **Test Order Processing**: Tạo đơn hàng, thanh toán

## **🔧 Troubleshooting**

### **Lỗi thường gặp**

#### **1. Database Connection Error**
```
Error: Cannot connect to SQL Server
```
**Giải pháp**:
- Kiểm tra SQL Server service đang chạy
- Kiểm tra username/password trong `application.properties`
- Kiểm tra firewall và port 1433

#### **2. Port Already in Use**
```
Error: Web server failed to start. Port 8080 was already in use.
```
**Giải pháp**:
```bash
# Tìm process sử dụng port 8080
netstat -ano | findstr :8080

# Kill process
taskkill /PID <process_id> /F
```

#### **3. Java Version Error**
```
Error: Unsupported major.minor version 52.0
```
**Giải pháp**:
- Cài đặt Java 17+
- Kiểm tra `JAVA_HOME` environment variable
- Restart IDE

#### **4. Maven Dependencies Error**
```
Error: Could not resolve dependencies
```
**Giải pháp**:
```bash
mvn clean
mvn dependency:purge-local-repository
mvn clean install
```

### **Debug Mode**
Thêm vào `application.properties`:
```properties
# Debug logging
logging.level.com.datn.teeshirt=DEBUG
logging.level.org.springframework.security=DEBUG
```

## **📚 Tài liệu tham khảo**

### **Spring Boot**
- [Spring Boot Reference Documentation](https://docs.spring.io/spring-boot/docs/current/reference/html/)
- [Spring Security Reference](https://docs.spring.io/spring-security/reference/)

### **Thymeleaf**
- [Thymeleaf Documentation](https://www.thymeleaf.org/documentation.html)

### **SQL Server**
- [SQL Server Documentation](https://docs.microsoft.com/en-us/sql/sql-server/)

### **Cloudinary**
- [Cloudinary Documentation](https://cloudinary.com/documentation)

### **VNPAY**
- [VNPAY Integration Guide](https://sandbox.vnpayment.vn/apis/docs/huong-dan-tich-hop)

## **🤝 Đóng góp**

### **Cách đóng góp**
1. Fork dự án
2. Tạo feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to branch (`git push origin feature/AmazingFeature`)
5. Tạo Pull Request

### **Coding Standards**
- Sử dụng **Java 17+** features
- Tuân thủ **Spring Boot** best practices
- Sử dụng **Lombok** để giảm boilerplate code
- Viết **Unit Tests** cho business logic
- Sử dụng **meaningful names** cho variables và methods

## **📞 Liên hệ**

- **Email**: [ngochtpt00025@gmail.com]
- **GitHub**: [ngochtpt00025]

