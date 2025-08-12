# Thêm Global Loading Cho VNPay Callback

## Vấn Đề

Khi khách hàng thanh toán qua VNPay và callback về trang shopping-cart, trang web không hiển thị loading indicator, khiến người dùng không biết hệ thống đang xử lý gì.

## Giải Pháp

### 1. Hiển Thị Global Loading Ngay Khi Phát Hiện Callback

```javascript
// Khi callback về /shopping-cart?order=success, chỉ xóa các sản phẩm đã đặt
window.addEventListener("DOMContentLoaded", async function () {
  const urlParams = new URLSearchParams(window.location.search);
  const orderStatus = urlParams.get("order");
  const paymentStatus = urlParams.get("payment");
  const txnRef = urlParams.get("txnRef");
  const amount = urlParams.get("amount");
  
  // Hiển thị global loading ngay khi có callback từ VNPay
  if (paymentStatus === "success" && txnRef && amount) {
    showGlobalLoading();
    console.log("VNPay callback detected, showing global loading...");
  }
  
  // ... xử lý logic khác
});
```

### 2. Cập Nhật Hàm handleVNPaySuccess

```javascript
// Hàm xử lý khi VNPay thanh toán thành công
async function handleVNPaySuccess(txnRef, amount) {
  try {
    console.log("Processing VNPay success callback...");
    
    // Lấy thông tin đơn hàng từ localStorage
    const pendingOrderData = JSON.parse(localStorage.getItem("pendingOrderData") || "{}");
    if (!pendingOrderData.items || pendingOrderData.items.length === 0) {
      hideGlobalLoading();
      showCustomModal("Không tìm thấy thông tin đơn hàng. Vui lòng thử lại.");
      return;
    }
    
    console.log("Creating order after VNPay payment...");
    
    // Gọi API tạo đơn hàng sau khi thanh toán thành công
    const response = await fetch("/api/payment/create-order-after-vnpay", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        txnRef: txnRef,
        amount: amount,
        orderData: pendingOrderData
      }),
    });
    
    const result = await response.json();
    
    if (result.status === "success") {
      console.log("Order created successfully:", result.orderId);
      
      // Xóa thông tin đơn hàng tạm thời
      localStorage.removeItem("pendingOrderData");
      localStorage.removeItem("vnpayTxnRef");
      
      // Xóa sản phẩm khỏi giỏ hàng
      const orderedVariantIds = JSON.parse(
        localStorage.getItem("orderedVariantIds") || "[]"
      );
      if (orderedVariantIds.length > 0) {
        console.log("Removing ordered items from cart...");
        await fetch("/api/cart/remove-multiple", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(orderedVariantIds),
        });
        cart = cart.filter(
          (item) => !orderedVariantIds.includes(item.variantId)
        );
        localStorage.setItem("cart", JSON.stringify(cart));
        localStorage.removeItem("orderedVariantIds");
      }
      
      renderCart();
      updateCartBadge();
      
      // Ẩn loading và hiển thị thông báo thành công
      hideGlobalLoading();
      showCustomModal("Thanh toán thành công! Đơn hàng #" + result.orderId + " đã được tạo.");
      
      // Xóa query parameters để tránh xử lý lại
      const url = new URL(window.location);
      url.searchParams.delete("payment");
      url.searchParams.delete("txnRef");
      url.searchParams.delete("amount");
      window.history.replaceState({}, document.title, url.pathname);
      
    } else {
      hideGlobalLoading();
      showCustomModal("Tạo đơn hàng thất bại: " + result.message);
    }
  } catch (error) {
    console.error("Lỗi khi tạo đơn hàng:", error);
    hideGlobalLoading();
    showCustomModal("Có lỗi xảy ra khi tạo đơn hàng. Vui lòng liên hệ hỗ trợ.");
  }
}
```

### 3. Cập Nhật Xử Lý Order Status

```javascript
if (orderStatus === "success") {
  // ... xử lý logic
  renderCart();
  updateCartBadge();
  hideGlobalLoading(); // Ẩn loading sau khi hoàn tất
  showCustomModal("Đặt hàng thành công! Cảm ơn bạn đã thanh toán.");
} else if (orderStatus === "fail") {
  hideGlobalLoading(); // Ẩn loading nếu thất bại
  showCustomModal(
    "Thanh toán thất bại hoặc bị hủy. Đơn hàng chưa được ghi nhận."
  );
}
```

## Global Loading Overlay

### HTML Structure

```html
<!-- Overlay loading toàn màn hình -->
<div
  id="globalLoadingOverlay"
  style="
    position: fixed;
    z-index: 9999;
    top: 0;
    left: 0;
    width: 100vw;
    height: 100vh;
    background: rgba(0, 0, 0, 0.3);
    display: none;
    align-items: center;
    justify-content: center;
  "
>
  <div class="text-center">
    <div
      class="spinner-border text-warning"
      style="width: 3rem; height: 3rem; margin: 0 auto"
      role="status"
    ></div>
    <div
      style="
        color: white;
        text-align: center;
        margin-top: 16px;
        font-size: 1.2rem;
      "
    >
      Đang xử lý, vui lòng chờ...
    </div>
  </div>
</div>
```

### JavaScript Functions

```javascript
function showGlobalLoading() {
  document.getElementById("globalLoadingOverlay").style.display = "flex";
}

function hideGlobalLoading() {
  document.getElementById("globalLoadingOverlay").style.display = "none";
}
```

## Luồng Xử Lý Hoàn Chỉnh

### 1. Khách Hàng Thanh Toán VNPay
1. Chọn sản phẩm và thanh toán VNPay
2. Chuyển đến trang thanh toán VNPay
3. Hoàn tất thanh toán

### 2. VNPay Callback
1. VNPay redirect về `/shopping-cart?payment=success&txnRef=xxx&amount=xxx`
2. **Hiển thị global loading ngay lập tức**
3. Phát hiện callback parameters
4. Gọi `handleVNPaySuccess()`

### 3. Xử Lý Đơn Hàng
1. Lấy thông tin đơn hàng từ localStorage
2. Gọi API tạo đơn hàng
3. Xóa sản phẩm khỏi giỏ hàng
4. Cập nhật giao diện
5. **Ẩn global loading**
6. Hiển thị thông báo thành công

### 4. Cleanup
1. Xóa query parameters để tránh xử lý lại
2. Xóa dữ liệu tạm thời trong localStorage

## Logging và Debug

### Console Logs

```javascript
console.log("VNPay callback detected, showing global loading...");
console.log("Processing VNPay success callback...");
console.log("Creating order after VNPay payment...");
console.log("Order created successfully:", result.orderId);
console.log("Removing ordered items from cart...");
```

### Error Handling

```javascript
try {
  // Xử lý logic
} catch (error) {
  console.error("Lỗi khi tạo đơn hàng:", error);
  hideGlobalLoading();
  showCustomModal("Có lỗi xảy ra khi tạo đơn hàng. Vui lòng liên hệ hỗ trợ.");
}
```

## Test Cases

### 1. Test Thanh Toán Thành Công
1. Đăng nhập và thêm sản phẩm vào giỏ hàng
2. Chọn thanh toán VNPay
3. Hoàn tất thanh toán
4. Kiểm tra global loading hiển thị
5. Kiểm tra thông báo thành công
6. Kiểm tra sản phẩm đã được xóa khỏi giỏ hàng

### 2. Test Thanh Toán Thất Bại
1. Thực hiện thanh toán VNPay
2. Hủy thanh toán hoặc thanh toán thất bại
3. Kiểm tra global loading không hiển thị
4. Kiểm tra thông báo thất bại

### 3. Test Lỗi Network
1. Giả lập lỗi network khi gọi API
2. Kiểm tra global loading được ẩn
3. Kiểm tra thông báo lỗi hiển thị

## Lưu Ý Quan Trọng

### 1. Timing
- Hiển thị loading ngay khi phát hiện callback
- Ẩn loading sau khi hoàn tất tất cả xử lý
- Đảm bảo loading được ẩn trong mọi trường hợp (success/fail/error)

### 2. User Experience
- Loading message rõ ràng: "Đang xử lý, vui lòng chờ..."
- Spinner animation để người dùng biết hệ thống đang hoạt động
- Thông báo kết quả rõ ràng sau khi hoàn tất

### 3. Error Handling
- Luôn ẩn loading khi có lỗi
- Hiển thị thông báo lỗi cụ thể
- Không để loading hiển thị vô thời hạn

### 4. Performance
- Xử lý nhanh chóng để giảm thời gian loading
- Log đầy đủ để debug nếu có vấn đề
- Cleanup dữ liệu tạm thời sau khi hoàn tất

## Kết Quả Mong Đợi

Sau khi áp dụng fix này:

1. ✅ **Global loading hiển thị ngay** khi callback từ VNPay
2. ✅ **User experience tốt hơn** - người dùng biết hệ thống đang xử lý
3. ✅ **Loading được ẩn đúng lúc** sau khi hoàn tất xử lý
4. ✅ **Error handling đầy đủ** - loading không bị treo
5. ✅ **Cleanup hoàn chỉnh** - không có dữ liệu thừa

## Monitoring

### 1. Console Logs Cần Theo Dõi

```
VNPay callback detected, showing global loading...
Processing VNPay success callback...
Creating order after VNPay payment...
Order created successfully: [ORDER_ID]
Removing ordered items from cart...
```

### 2. Metrics Cần Kiểm Tra

- Thời gian hiển thị loading
- Tỷ lệ thành công/thất bại của VNPay callback
- Số lượng lỗi khi xử lý callback

## Kết Luận

Fix này cải thiện đáng kể trải nghiệm người dùng khi thanh toán qua VNPay bằng cách:

1. **Hiển thị loading ngay lập tức** khi callback
2. **Xử lý đầy đủ các trường hợp** (success/fail/error)
3. **Cleanup hoàn chỉnh** sau khi xử lý
4. **Logging chi tiết** để debug và monitor

Người dùng sẽ có trải nghiệm mượt mà và chuyên nghiệp hơn khi thanh toán qua VNPay. 