-- Sửa lỗi CHECK constraint cho bảng Orders
USE DATN_TeeShirtVibe3;
GO

-- Xóa CHECK constraint cũ
ALTER TABLE Orders DROP CONSTRAINT CK__Orders__status__17036CC0;
GO

-- Thêm CHECK constraint mới KHÔNG bao gồm "pending_payment"
ALTER TABLE Orders ADD CONSTRAINT CK_Orders_status 
CHECK (status IN (
    'pending', 'confirmed', 'processing', 'shipping', 'delivered', 'cancelled', 'returned'
));
GO

-- Cập nhật CHECK constraint cho bảng Order_Status
ALTER TABLE Order_Status DROP CONSTRAINT CK__Order_Status__status_name__17036CC0;
GO

ALTER TABLE Order_Status ADD CONSTRAINT CK_Order_Status_status_name 
CHECK (status_name IN (
    'pending', 'confirmed', 'processing', 'shipping', 'delivered', 'cancelled', 'returned'
));
GO

-- Cập nhật dữ liệu cấu hình trạng thái
DELETE FROM Order_Status_Config;
GO

INSERT INTO Order_Status_Config (current_status, next_status, is_automatic, requires_note) VALUES
('pending', 'confirmed', 0, 0),
('confirmed', 'processing', 0, 0),
('processing', 'shipping', 0, 0),
('shipping', 'delivered', 0, 0),
('delivered', 'returned', 0, 1),
('cancelled', NULL, 0, 0),
('returned', NULL, 0, 0);
GO

PRINT 'Đã sửa CHECK constraint thành công!'; 