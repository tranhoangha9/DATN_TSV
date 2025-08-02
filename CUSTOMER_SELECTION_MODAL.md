# Modal Chọn Khách Hàng - Trang Bán Hàng Tại Quầy

## Tổng quan

Đã thêm tính năng modal chọn khách hàng cho trang bán hàng tại quầy, cho phép nhân viên dễ dàng tìm kiếm và chọn khách hàng đã đăng ký.

## Tính năng mới

### 1. Modal Chọn Khách Hàng

- **Vị trí**: Trang bán hàng tại quầy (`/admin/order/counter-sale`)
- **Cách mở**: **Tự động mở** khi tick vào radio button "Chọn khách hàng"
- **Kích thước**: Modal lớn (800px) để hiển thị đầy đủ thông tin

### 2. Thông tin hiển thị

- **ID khách hàng**: Hiển thị mã số khách hàng
- **Họ tên**: Tên đầy đủ của khách hàng
- **Số điện thoại**: SĐT liên hệ
- **Email**: Địa chỉ email (nếu có)

### 3. Tính năng tìm kiếm

- **Tìm kiếm real-time**: Gõ tên, SĐT hoặc email để tìm kiếm
- **Tìm kiếm theo nhiều tiêu chí**: Hỗ trợ tìm theo tên, số điện thoại, email
- **Hiển thị tất cả**: Nút tìm kiếm để xem toàn bộ danh sách

### 4. Thêm khách hàng mới

- **Nút thêm mới**: Trong modal chọn khách hàng
- **Form đơn giản**: Chỉ cần nhập tên, SĐT, email
- **Tự động refresh**: Danh sách tự động cập nhật sau khi thêm

### 5. Tính năng tự động mở modal

- **Tự động mở**: Modal sẽ mở ngay khi tick vào "Chọn khách hàng"
- **Tự động mở lại**: Khi thêm khách hàng mới, modal sẽ mở lại để refresh danh sách
- **Tự động mở khi thay đổi**: Khi click "Thay đổi" khách hàng, modal sẽ mở lại

## Cấu trúc file đã thay đổi

### 1. HTML Template

- **File**: `teeshirt/src/main/resources/templates/admin/order/counter-sale.html`
- **Thay đổi**:
  - Thêm modal `selectCustomerModal`
  - Cập nhật phần chọn khách hàng với thông báo tự động mở modal
  - Thêm bảng hiển thị danh sách khách hàng

### 2. JavaScript

- **File**: `teeshirt/src/main/resources/static/admin_js/counter-sale.js`
- **Thêm các hàm mới**:
  - `openSelectCustomerModal()`: Mở modal (với kiểm tra trùng lặp)
  - `loadAllCustomers()`: Tải tất cả khách hàng
  - `renderCustomerTable()`: Render bảng khách hàng
  - `searchCustomersInModal()`: Tìm kiếm trong modal
  - `selectCustomerFromModal()`: Chọn khách hàng từ modal
  - `loadCustomerAddresses()`: Tải địa chỉ khách hàng
- **Cập nhật các hàm**:
  - `toggleCustomerSelection()`: Tự động mở modal khi tick "Chọn khách hàng"
  - `changeCustomer()`: Tự động mở modal khi thay đổi khách hàng
  - `selectCustomerUI()`: Cập nhật format hiển thị thông tin khách hàng

### 3. CSS

- **File**: `teeshirt/src/main/resources/static/admin_css/style_counter-sale.css`
- **Thêm styles**:
  - Style cho modal chọn khách hàng
  - Responsive design cho mobile
  - Hover effects cho bảng
  - Style cho thông tin khách hàng đã chọn

### 4. Backend API

- **File mới**: `teeshirt/src/main/java/com/datn/teeshirt/Controller/API/CounterSaleCustomerController.java`
- **Endpoints**:
  - `GET /api/counter-sale/customers/all`: Lấy tất cả khách hàng
  - `GET /api/counter-sale/customers/search?query=...`: Tìm kiếm khách hàng
  - `POST /api/counter-sale/customers`: Tạo khách hàng mới
  - `GET /api/counter-sale/customers/{id}/addresses`: Lấy địa chỉ khách hàng

### 5. Service Layer

- **File**: `teeshirt/src/main/java/com/datn/teeshirt/Service/CustomerService.java`
- **Cập nhật**:
  - Hàm `searchCustomers()`: Tìm kiếm theo tên, SĐT, email
  - Hàm `createCustomer()`: Tạo khách hàng mới với SĐT

### 6. DTO

- **File**: `teeshirt/src/main/java/com/datn/teeshirt/DTO/CustomerDTO.java`
- **Cập nhật**: Sử dụng nhất quán field `phone` và `phoneNumber`

## Cách sử dụng

### 1. Chọn khách hàng

1. Vào trang bán hàng tại quầy
2. Tick vào radio button "Chọn khách hàng"
3. **Modal sẽ tự động mở** với danh sách khách hàng
4. Tìm kiếm hoặc chọn trực tiếp từ danh sách
5. Click "Chọn" để xác nhận

### 2. Tìm kiếm khách hàng

1. Trong modal, gõ vào ô tìm kiếm
2. Hệ thống sẽ tìm theo tên, SĐT, email
3. Kết quả hiển thị real-time
4. Click "Tìm kiếm" để xem tất cả

### 3. Thêm khách hàng mới

1. Trong modal chọn khách hàng, click "Thêm khách hàng mới"
2. Điền thông tin: tên, SĐT, email
3. Click "Thêm"
4. Khách hàng mới sẽ xuất hiện trong danh sách

## Lưu ý kỹ thuật

### 1. Bảo mật

- API endpoints được bảo vệ bởi Spring Security
- Validation dữ liệu đầu vào
- Xử lý lỗi gracefully

### 2. Performance

- Tìm kiếm được thực hiện ở backend
- Pagination cho danh sách lớn (có thể implement sau)
- Caching có thể được thêm vào

### 3. UX/UI

- Responsive design cho mobile
- Loading states
- Error handling với toast messages
- Smooth animations

### 4. Tương thích

- Hoạt động với hệ thống hiện tại
- Không ảnh hưởng đến các tính năng khác
- Backward compatible

## Cải tiến có thể thực hiện

### 1. Tính năng nâng cao

- Phân trang cho danh sách khách hàng
- Sắp xếp theo các tiêu chí
- Lọc theo ngày đăng ký, địa chỉ
- Import/export danh sách khách hàng

### 2. Performance

- Caching danh sách khách hàng
- Lazy loading cho danh sách lớn
- Debounce cho tìm kiếm

### 3. UX

- Keyboard shortcuts
- Auto-complete nâng cao
- Drag & drop để sắp xếp
- Bulk actions

## Testing

### 1. Unit Tests

- Test các hàm service
- Test API endpoints
- Test validation logic

### 2. Integration Tests

- Test flow hoàn chỉnh
- Test với database thực
- Test error scenarios

### 3. UI Tests

- Test responsive design
- Test user interactions
- Test accessibility

## Deployment

### 1. Build

```bash
mvn clean compile
```

### 2. Test

```bash
mvn test
```

### 3. Deploy

- Copy các file đã thay đổi
- Restart application
- Kiểm tra logs

## Troubleshooting

### 1. Modal không mở

- Kiểm tra console errors
- Kiểm tra Bootstrap JS
- Kiểm tra CSS conflicts
- Kiểm tra radio button "Chọn khách hàng" có được tick không

### 2. API không hoạt động

- Kiểm tra endpoint mapping
- Kiểm tra database connection
- Kiểm tra logs

### 3. Tìm kiếm không hoạt động

- Kiểm tra query parameter
- Kiểm tra database data
- Kiểm tra service logic
