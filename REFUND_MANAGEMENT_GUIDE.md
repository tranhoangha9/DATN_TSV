# HƯỚNG DẪN QUẢN LÝ TRẢ HÀNG - ADMIN DASHBOARD

## 1. TỔNG QUAN HỆ THỐNG

### 1.1. Quy trình xử lý trả hàng
```
1. Khách hàng tạo yêu cầu trả hàng → PENDING
2. Admin xem và đánh giá yêu cầu
3. Admin duyệt → APPROVED + Trả lại tồn kho
4. Admin thực hiện hoàn tiền/đổi hàng
5. Admin hoàn tất → COMPLETED
```

### 1.2. Các trạng thái yêu cầu trả hàng
- **PENDING**: Chờ xử lý
- **APPROVED**: Đã duyệt
- **REJECTED**: Từ chối
- **COMPLETED**: Hoàn tất
- **CANCELLED**: Đã hủy

### 1.3. Các loại yêu cầu trả hàng
- **REFUND**: Hoàn tiền
- **EXCHANGE**: Đổi hàng

## 2. CHỨC NĂNG CHÍNH

### 2.1. Xem danh sách yêu cầu trả hàng
- **URL**: `/admin/product/refund-management`
- **Chức năng**: 
  - Xem tất cả yêu cầu trả hàng
  - Lọc theo trạng thái
  - Tìm kiếm theo mã đơn hàng, tên khách hàng
  - Phân trang

### 2.2. Xem chi tiết yêu cầu trả hàng
- **Nút**: 👁️ (Xem chi tiết)
- **Thông tin hiển thị**:
  - Thông tin đơn hàng gốc
  - Thông tin khách hàng
  - Danh sách sản phẩm trả hàng
  - Hình ảnh đính kèm
  - Lý do trả hàng
  - Lịch sử xử lý

### 2.3. Duyệt yêu cầu trả hàng
- **Nút**: ✅ (Duyệt)
- **Điều kiện**: Chỉ khi trạng thái là PENDING
- **Hành động**:
  - Cập nhật trạng thái từ PENDING → APPROVED
  - Tự động trả lại tồn kho cho các sản phẩm
  - Ghi log admin note
  - Nếu là hoàn tiền: Cập nhật refundStatus = pending

### 2.4. Từ chối yêu cầu trả hàng
- **Nút**: ❌ (Từ chối)
- **Điều kiện**: Chỉ khi trạng thái là PENDING
- **Hành động**:
  - Cập nhật trạng thái từ PENDING → REJECTED
  - Ghi lý do từ chối
  - Ghi log admin note

### 2.5. Xử lý hoàn tiền thủ công
- **Nút**: 💰 (Xử lý hoàn tiền)
- **Điều kiện**: Trạng thái APPROVED và loại REFUND
- **Chức năng**:
  - Chọn phương thức hoàn tiền (chuyển khoản, tiền mặt, VNPay)
  - Nhập mã giao dịch (nếu có)
  - Ghi chú về việc hoàn tiền
  - Cập nhật refundStatus = completed

### 2.6. Xử lý đổi hàng thủ công
- **Nút**: 🔄 (Xử lý đổi hàng)
- **Điều kiện**: Trạng thái APPROVED và loại EXCHANGE
- **Chức năng**:
  - Chọn sản phẩm mới từ dropdown
  - Nhập số lượng đổi
  - Tự động trừ tồn kho sản phẩm mới
  - Ghi chú về việc đổi hàng

### 2.7. Hoàn tất yêu cầu trả hàng
- **Nút**: ✅✅ (Hoàn tất)
- **Điều kiện**: Trạng thái APPROVED
- **Hành động**:
  - Cập nhật trạng thái từ APPROVED → COMPLETED
  - Ghi log hoàn tất
  - Cập nhật thời gian hoàn tất

## 3. LOGIC XỬ LÝ TỒN KHO

### 3.1. Khi duyệt yêu cầu trả hàng
```java
// Trả lại số lượng hàng cho từng sản phẩm
for (var returnItem : req.getReturnRequestItems()) {
    ProductVariant variant = returnItem.getVariant();
    variant.setQuantityInStock(variant.getQuantityInStock() + returnItem.getReturnQuantity());
    productVariantRepository.save(variant);
}
```

### 3.2. Khi xử lý đổi hàng
```java
// Trừ tồn kho của sản phẩm mới
newVariant.setQuantityInStock(newVariant.getQuantityInStock() - quantity);
productVariantRepository.save(newVariant);
```

## 4. API ENDPOINTS

### 4.1. Quản lý yêu cầu trả hàng
- `GET /api/return-request/list` - Lấy danh sách
- `GET /api/return-request/{id}` - Chi tiết yêu cầu
- `GET /api/return-request/{id}/full` - Chi tiết đầy đủ
- `POST /api/return-request/{id}/approve` - Duyệt yêu cầu
- `POST /api/return-request/{id}/reject` - Từ chối yêu cầu
- `POST /api/return-request/{id}/complete` - Hoàn tất yêu cầu

### 4.2. Xử lý hoàn tiền/đổi hàng
- `POST /api/return-request/{id}/process-refund` - Xử lý hoàn tiền thủ công
- `POST /api/return-request/{id}/process-exchange` - Xử lý đổi hàng thủ công
- `GET /api/return-request/{id}/available-products` - Danh sách sản phẩm có thể đổi

### 4.3. Thống kê
- `GET /api/return-request/stats` - Thống kê theo trạng thái
- `GET /api/return-request/search` - Tìm kiếm và phân trang

## 5. HƯỚNG DẪN SỬ DỤNG

### 5.1. Quy trình xử lý chuẩn
1. **Kiểm tra yêu cầu**: Xem chi tiết yêu cầu trả hàng
2. **Đánh giá**: Kiểm tra hình ảnh, lý do, thời gian
3. **Quyết định**: Duyệt hoặc từ chối
4. **Xử lý**: Thực hiện hoàn tiền/đổi hàng
5. **Hoàn tất**: Đánh dấu hoàn tất

### 5.2. Lưu ý quan trọng
- **Tồn kho**: Hệ thống tự động trả lại tồn kho khi duyệt
- **Hoàn tiền**: Cần xử lý thủ công, ghi log đầy đủ
- **Đổi hàng**: Kiểm tra tồn kho sản phẩm mới trước khi đổi
- **Ghi chú**: Luôn ghi chú chi tiết cho mọi thao tác

### 5.3. Xử lý lỗi
- **Lỗi hoàn tiền**: Ghi log lỗi, xử lý thủ công
- **Hết tồn kho**: Thông báo cho khách hàng
- **Lỗi hệ thống**: Liên hệ IT support

## 6. BÁO CÁO VÀ THỐNG KÊ

### 6.1. Dashboard thống kê
- Số lượng yêu cầu theo trạng thái
- Tỷ lệ duyệt/từ chối
- Thời gian xử lý trung bình
- Số tiền hoàn trả theo tháng

### 6.2. Báo cáo định kỳ
- Báo cáo hàng tháng
- Báo cáo quý
- Báo cáo năm

## 7. TÍNH NĂNG NÂNG CAO (TƯƠNG LAI)

### 7.1. Tích hợp hoàn tiền tự động
- Tích hợp VNPay API
- Hoàn tiền qua ngân hàng
- Gửi email xác nhận

### 7.2. Thông báo tự động
- Email thông báo cho khách hàng
- SMS thông báo
- Push notification

### 7.3. AI hỗ trợ
- Tự động phân loại yêu cầu
- Đề xuất xử lý
- Phát hiện gian lận

## 8. TROUBLESHOOTING

### 8.1. Lỗi thường gặp
- **Không thể duyệt**: Kiểm tra trạng thái hiện tại
- **Lỗi tồn kho**: Kiểm tra số lượng tồn kho
- **Lỗi API**: Kiểm tra log server

### 8.2. Liên hệ hỗ trợ
- **Email**: support@teeshirt.com
- **Hotline**: 1900-xxxx
- **Zalo**: zalo.me/teeshirt-support 