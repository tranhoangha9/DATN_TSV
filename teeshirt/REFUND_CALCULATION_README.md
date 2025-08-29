# 🔄 Hệ thống tính tiền hoàn trả có tính đến giảm giá

## 📋 **Mô tả vấn đề**

### **Vấn đề cũ:**
- Khi đơn hàng có áp dụng giảm giá, việc tính tiền hoàn trả chỉ dựa trên giá gốc (`priceAtPurchase`)
- Dẫn đến việc admin phải hoàn tiền nhiều hơn số tiền khách hàng thực tế đã trả
- Không công bằng và có thể gây thua lỗ cho doanh nghiệp

### **Ví dụ cụ thể:**
```
Đơn hàng gốc: 1,000,000 VNĐ
Giảm giá: 15% (150,000 VNĐ)
Tiền thực tế khách trả: 850,000 VNĐ

VẤN ĐỀ: Khi hoàn trả, hệ thống tính theo giá gốc 1,000,000 VNĐ
GIẢI PHÁP: Tính theo giá đã giảm 850,000 VNĐ
```

## 🛠️ **Giải pháp đã triển khai**

### **1. Tạo RefundCalculationService**
- **File**: `teeshirt/src/main/java/com/datn/teeshirt/Service/RefundCalculationService.java`
- **Chức năng**: Tính toán tiền hoàn trả có tính đến giảm giá

### **2. Hai phương pháp tính toán:**

#### **Phương pháp 1: Tỷ lệ giảm giá cho từng item (Khuyến nghị)**
```java
// Tính tỷ lệ giảm giá của đơn hàng
BigDecimal discountRatio = order.getDiscountAmount() / order.getTotalAmount();

// Tính giá đã giảm cho item
BigDecimal itemDiscountedPrice = itemOriginalPrice × (1 - discountRatio);

// Tính tiền hoàn trả
BigDecimal refundAmount = itemDiscountedPrice × returnQuantity;
```

#### **Phương pháp 2: Phân bổ giảm giá theo tỷ lệ từng item**
```java
// Tính tỷ lệ đóng góp của item vào tổng đơn hàng
BigDecimal itemContributionRatio = itemPrice / totalAmount;

// Tính phần giảm giá được áp dụng cho item
BigDecimal itemDiscountAmount = totalDiscount × itemContributionRatio;

// Tính giá đã giảm cho item
BigDecimal itemDiscountedPrice = itemOriginalPrice - itemDiscountAmount;
```

## 📊 **Ví dụ tính toán**

### **Tình huống:**
- **Item A**: Giá gốc 500,000 VNĐ, Số lượng 1
- **Item B**: Giá gốc 300,000 VNĐ, Số lượng 1  
- **Item C**: Giá gốc 200,000 VNĐ, Số lượng 1
- **Tổng tiền gốc**: 1,000,000 VNĐ
- **Giảm giá**: 15% (150,000 VNĐ)
- **Tiền thực tế**: 850,000 VNĐ

### **Tính toán hoàn trả Item A:**
```
Tỷ lệ giảm giá = 150,000 / 1,000,000 = 0.15 (15%)
Giá Item A sau giảm = 500,000 × (1 - 0.15) = 500,000 × 0.85 = 425,000 VNĐ
Tiền hoàn trả Item A = 425,000 × 1 = 425,000 VNĐ
```

### **Tính toán hoàn trả Item B:**
```
Giá Item B sau giảm = 300,000 × (1 - 0.15) = 300,000 × 0.85 = 255,000 VNĐ
Tiền hoàn trả Item B = 255,000 × 1 = 255,000 VNĐ
```

### **Tính toán hoàn trả Item C:**
```
Giá Item C sau giảm = 200,000 × (1 - 0.15) = 200,000 × 0.85 = 170,000 VNĐ
Tiền hoàn trả Item C = 170,000 × 1 = 170,000 VNĐ
```

### **Tổng tiền hoàn trả:**
```
Tổng hoàn trả = 425,000 + 255,000 + 170,000 = 850,000 VNĐ
```

**✅ Kết quả**: Tổng tiền hoàn trả = Tiền thực tế khách đã trả

## 🔧 **Cách sử dụng**

### **1. Inject service vào class cần sử dụng:**
```java
@Autowired
private RefundCalculationService refundCalculationService;
```

### **2. Tính tiền hoàn trả cho một item:**
```java
BigDecimal refundAmount = refundCalculationService
    .calculateRefundAmountWithDiscount(order, orderItem, returnQuantity);
```

### **3. Tính tổng tiền hoàn trả cho đơn hàng:**
```java
BigDecimal totalRefundAmount = refundCalculationService
    .calculateTotalRefundAmount(order, returnItems);
```

### **4. Lấy thông tin chi tiết cách tính:**
```java
String calculationDetails = refundCalculationService
    .getRefundCalculationDetails(order, orderItem, returnQuantity);
System.out.println(calculationDetails);
```

## 🧪 **Test cases**

### **File test**: `teeshirt/src/test/java/com/datn/teeshirt/Service/RefundCalculationServiceTest.java`

### **Các test case đã bao gồm:**
- ✅ Tính tiền hoàn trả khi không có giảm giá
- ✅ Tính tiền hoàn trả khi có giảm giá 15%
- ✅ Tính tiền hoàn trả với số lượng > 1
- ✅ Tính tiền hoàn trả với giảm giá 50%
- ✅ Tính tiền hoàn trả với giảm giá 100%
- ✅ Xử lý dữ liệu null
- ✅ Xử lý số lượng không hợp lệ
- ✅ So sánh hai phương pháp tính
- ✅ Kiểm tra làm tròn số thập phân

## 📈 **Lợi ích của giải pháp**

### **1. Công bằng cho doanh nghiệp:**
- Không phải hoàn tiền nhiều hơn số tiền khách đã trả
- Bảo vệ lợi nhuận từ các chương trình giảm giá

### **2. Chính xác về mặt tài chính:**
- Tiền hoàn trả tương ứng với giá thực tế khách đã trả
- Tính toán minh bạch, dễ kiểm tra

### **3. Linh hoạt trong xử lý:**
- Hỗ trợ hoàn trả một phần hoặc toàn bộ đơn hàng
- Tự động tính toán cho từng item riêng biệt

### **4. Dễ bảo trì và mở rộng:**
- Logic tính toán tập trung trong một service
- Có thể dễ dàng thay đổi phương pháp tính toán
- Test cases đầy đủ để đảm bảo chất lượng

## 🚀 **Triển khai**

### **1. Đã cập nhật ReturnRequestService:**
- Sử dụng `RefundCalculationService` thay vì logic cũ
- Log chi tiết cách tính để dễ debug

### **2. Cần compile và test:**
```bash
cd teeshirt
mvn clean compile
mvn test -Dtest=RefundCalculationServiceTest
```

### **3. Kiểm tra trong production:**
- Tạo yêu cầu hoàn trả cho đơn hàng có giảm giá
- Kiểm tra số tiền hoàn trả có đúng không
- Xem log để kiểm tra cách tính

## ⚠️ **Lưu ý quan trọng**

### **1. Làm tròn số:**
- Tỷ lệ giảm giá được làm tròn đến 4 chữ số thập phân
- Tiền hoàn trả được làm tròn đến 2 chữ số thập phân (đơn vị tiền)

### **2. Xử lý lỗi:**
- Nếu có lỗi tính toán, hệ thống sẽ fallback về logic cũ
- Log lỗi để dễ debug

### **3. Performance:**
- Service được thiết kế để xử lý nhanh
- Không có database query phức tạp

## 🔮 **Hướng phát triển tương lai**

### **1. Cache tỷ lệ giảm giá:**
- Lưu cache tỷ lệ giảm giá để tăng performance
- Áp dụng cho các đơn hàng có cùng mức giảm giá

### **2. Hỗ trợ nhiều loại giảm giá:**
- Giảm giá theo phần trăm
- Giảm giá theo số tiền cố định
- Giảm giá theo từng item

### **3. Dashboard quản lý:**
- Hiển thị thống kê tiền hoàn trả
- So sánh tiền hoàn trả trước và sau khi áp dụng logic mới

---

**📞 Hỗ trợ**: Nếu có vấn đề gì, vui lòng liên hệ team development để được hỗ trợ.
