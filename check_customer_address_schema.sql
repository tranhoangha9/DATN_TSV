-- Kiểm tra cấu trúc bảng Customer_Address
USE DATN_TeeShirtVibe3;
GO

-- Kiểm tra xem bảng Customer_Address có tồn tại không
IF OBJECT_ID('Customer_Address', 'U') IS NOT NULL
BEGIN
    PRINT 'Bảng Customer_Address tồn tại';
    
    -- Kiểm tra các cột trong bảng
    SELECT 
        COLUMN_NAME,
        DATA_TYPE,
        IS_NULLABLE,
        COLUMN_DEFAULT
    FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_NAME = 'Customer_Address'
    ORDER BY ORDINAL_POSITION;
    
    -- Kiểm tra xem có cột is_default không
    IF EXISTS (
        SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS 
        WHERE TABLE_NAME = 'Customer_Address' AND COLUMN_NAME = 'is_default'
    )
    BEGIN
        PRINT 'Cột is_default tồn tại';
        
        -- Hiển thị dữ liệu mẫu
        SELECT TOP 5 
            address_id,
            customer_id,
            name,
            phone,
            specific_address,
            is_default,
            created_at
        FROM Customer_Address;
    END
    ELSE
    BEGIN
        PRINT 'Cột is_default KHÔNG tồn tại - Cần thêm cột này';
        
        -- Thêm cột is_default nếu chưa có
        ALTER TABLE Customer_Address ADD is_default BIT DEFAULT 0;
        PRINT 'Đã thêm cột is_default';
    END
END
ELSE
BEGIN
    PRINT 'Bảng Customer_Address KHÔNG tồn tại';
END
GO 