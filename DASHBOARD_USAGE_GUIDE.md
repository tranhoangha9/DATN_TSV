# Hướng Dẫn Sử Dụng Dashboard

## 1. Tổng Quan

Dashboard là trang chính để quản lý và theo dõi hoạt động của hệ thống thương mại điện tử. Dashboard cung cấp các thông tin quan trọng về doanh thu, đơn hàng, sản phẩm và khách hàng.

## 2. Các Thành Phần Chính

### 2.1 KPI Cards (Thẻ Thống Kê)

Dashboard hiển thị 8 thẻ thống kê chính:

1. **Tổng doanh thu**: Tổng doanh thu trong kỳ được chọn
2. **Số đơn hàng**: Tổng số đơn hàng trong kỳ
3. **Sản phẩm đã bán**: Số lượng sản phẩm đã bán
4. **Khách hàng mới**: Số khách hàng đăng ký mới
5. **Đơn tại quầy**: Số đơn hàng bán tại quầy
6. **Đơn online**: Số đơn hàng bán online
7. **Sản phẩm tồn kho thấp**: Cảnh báo sản phẩm sắp hết
8. **Giá trị đơn trung bình (AOV)**: Chỉ số hiệu quả bán hàng

### 2.2 Biểu Đồ Doanh Thu

- **Biểu đồ đường**: Hiển thị doanh thu theo thời gian
- **So sánh kênh**: Phân biệt doanh thu online vs tại quầy
- **Thời gian**: Có thể chọn 7 ngày, 30 ngày, hoặc tùy chỉnh

### 2.3 Biểu Đồ Trạng Thái Đơn Hàng

- **Pie chart**: Phân bố trạng thái đơn hàng
- **Màu sắc**: Mỗi trạng thái có màu riêng
- **Tỷ lệ**: Hiển thị phần trăm của từng trạng thái

### 2.4 Bảng Sản Phẩm Bán Chạy

- **Top 5 sản phẩm**: Theo số lượng bán
- **Link chi tiết**: Click vào tên sản phẩm để xem chi tiết
- **Thông tin**: Tên sản phẩm, số lượng bán, doanh thu

### 2.5 Bảng Sản Phẩm Tồn Kho Thấp

- **Cảnh báo**: Sản phẩm có tồn kho ≤ 10
- **Link chi tiết**: Click vào tên sản phẩm để xem chi tiết
- **Thông tin**: Tên sản phẩm, biến thể, số lượng tồn

### 2.6 Bảng Đơn Hàng Gần Đây

- **Top 10 đơn hàng**: Mới nhất theo thời gian
- **Link chi tiết**: Click vào mã đơn hàng để xem chi tiết
- **Thông tin**: Mã đơn, khách hàng, tổng tiền, trạng thái, thời gian

## 3. Tính Năng Tương Tác

### 3.1 Bộ Lọc Thời Gian

Có 4 tùy chọn:
- **Hôm nay**: Dữ liệu trong ngày hiện tại
- **7 ngày qua**: Dữ liệu 7 ngày gần đây
- **Tháng này**: Dữ liệu tháng hiện tại
- **Năm nay**: Dữ liệu năm hiện tại

### 3.2 Tạo Dữ Liệu Test

- **Nút "Tạo dữ liệu test"**: Tạo dữ liệu mẫu để test
- **Tự động reload**: Dashboard tự động cập nhật sau khi tạo
- **Thông báo**: Hiển thị kết quả tạo dữ liệu

### 3.3 Link Chi Tiết

- **Sản phẩm**: Click vào tên sản phẩm → trang chi tiết sản phẩm
- **Đơn hàng**: Click vào mã đơn hàng → trang chi tiết đơn hàng
- **Hover effect**: Hiệu ứng khi di chuột qua các dòng

## 4. Cách Sử Dụng

### 4.1 Xem Thống Kê Tổng Quan

1. Truy cập dashboard
2. Xem các KPI cards ở đầu trang
3. Chọn bộ lọc thời gian phù hợp
4. Quan sát xu hướng doanh thu

### 4.2 Phân Tích Sản Phẩm

1. Xem bảng "Sản phẩm bán chạy"
2. Click vào tên sản phẩm để xem chi tiết
3. Xem bảng "Sản phẩm tồn kho thấp"
4. Xử lý các sản phẩm cần nhập thêm

### 4.3 Quản Lý Đơn Hàng

1. Xem bảng "Đơn hàng gần đây"
2. Click vào mã đơn hàng để xem chi tiết
3. Xem phân bố trạng thái đơn hàng
4. Xử lý các đơn hàng chờ xử lý

### 4.4 Theo Dõi Khách Hàng

1. Xem số khách hàng mới
2. Xem số khách hàng hoạt động
3. Phân tích xu hướng tăng trưởng

## 5. Troubleshooting

### 5.1 Không Hiển Thị Dữ Liệu

**Nguyên nhân**: Chưa có dữ liệu trong hệ thống
**Giải pháp**: 
1. Click nút "Tạo dữ liệu test"
2. Đợi thông báo thành công
3. Dashboard sẽ tự động cập nhật

### 5.2 Biểu Đồ Không Hiển Thị

**Nguyên nhân**: Lỗi JavaScript hoặc dữ liệu
**Giải pháp**:
1. Refresh trang
2. Kiểm tra console browser
3. Đảm bảo có dữ liệu trong database

### 5.3 Link Không Hoạt Động

**Nguyên nhân**: URL không đúng hoặc trang chưa tồn tại
**Giải pháp**:
1. Kiểm tra URL trong browser
2. Đảm bảo trang chi tiết đã được tạo
3. Kiểm tra quyền truy cập

## 6. Best Practices

### 6.1 Sử Dụng Dashboard Hiệu Quả

1. **Kiểm tra hàng ngày**: Xem dashboard mỗi ngày
2. **Theo dõi xu hướng**: Quan sát biểu đồ doanh thu
3. **Xử lý cảnh báo**: Chú ý sản phẩm tồn kho thấp
4. **Phân tích định kỳ**: Xem báo cáo hàng tuần/tháng

### 6.2 Tối Ưu Hiệu Suất

1. **Bộ lọc thời gian**: Chọn khoảng thời gian phù hợp
2. **Cập nhật dữ liệu**: Đảm bảo dữ liệu luôn mới
3. **Kiểm tra định kỳ**: Xem xét các chỉ số quan trọng

### 6.3 Bảo Mật

1. **Đăng xuất**: Luôn đăng xuất khi không sử dụng
2. **Quyền truy cập**: Chỉ admin mới có quyền xem dashboard
3. **Bảo vệ dữ liệu**: Không chia sẻ thông tin nhạy cảm

## 7. Tính Năng Nâng Cao

### 7.1 Export Dữ Liệu

- **PDF Report**: Xuất báo cáo PDF
- **Excel Export**: Xuất dữ liệu Excel
- **Scheduled Reports**: Báo cáo tự động

### 7.2 Real-time Updates

- **WebSocket**: Cập nhật real-time
- **Auto-refresh**: Tự động làm mới
- **Push notifications**: Thông báo đẩy

### 7.3 Customization

- **Widgets**: Tùy chỉnh các widget
- **Layout**: Sắp xếp lại giao diện
- **Themes**: Thay đổi màu sắc

## 8. Hỗ Trợ

Nếu gặp vấn đề khi sử dụng dashboard:

1. **Kiểm tra console**: Xem lỗi JavaScript
2. **Refresh trang**: Làm mới trang web
3. **Liên hệ admin**: Báo cáo vấn đề cho quản trị viên
4. **Xem logs**: Kiểm tra log hệ thống

Dashboard là công cụ quan trọng để quản lý hiệu quả hoạt động thương mại điện tử. Sử dụng đúng cách sẽ giúp tăng hiệu quả kinh doanh và ra quyết định thông minh. 