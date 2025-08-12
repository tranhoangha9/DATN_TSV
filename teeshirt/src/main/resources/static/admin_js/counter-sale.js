// --- BIẾN TOÀN CỤC ---
let carts = [{}]; // Mỗi hóa đơn là 1 cart
let activeOrder = 0;
let orderCount = 1;
const ORDER_LIMIT = 5;
let selectedCustomer = null;
let customerAddresses = [];
// Thêm biến toàn cục lưu employeeId hiện tại
let currentEmployeeId = null;
// Thêm biến toàn cục cho coupon
let appliedCoupon = null;
let discountAmount = 0;
// Thêm biến toàn cục cho QR scanner
let html5QrcodeScanner = null;

// Biến để lưu trữ dữ liệu order hiện tại
let currentOrderData = null;

// Function để lấy SKU từ backend nếu cần
async function getSkuForVariant(variantId) {
  try {
    const response = await fetch(`/api/counter-sale/variants/${variantId}/sku`);
    if (response.ok) {
      const data = await response.json();
      return data.sku;
    }
  } catch (error) {
    console.warn("Không thể lấy SKU từ backend:", error);
  }
  return null;
}

// Function reset giỏ hàng sau khi thanh toán thành công
function resetCartAfterPayment() {
  // Reset giỏ hàng hiện tại
  carts[activeOrder] = {};
  carts[activeOrder]._initialized = true;
  
  // Reset các trường nhập liệu
  document.getElementById("customerPayment").value = "";
  document.getElementById("couponCode").value = "";
  
  // Reset giảm giá
  discountAmount = 0;
  appliedCoupon = null;
  
  // Reset khách hàng
  selectedCustomer = null;
  
  // Reset UI
  document.getElementById("customerInfoBox").style.display = "none";
  document.getElementById("customerSearchBox").style.display = "none";
  document.getElementById("retailCustomer").checked = true;
  
  // Reset payment method về mặc định
  document.getElementById("cashPayment").checked = true;
  document.getElementById("cashPaymentFields").style.display = "block";
  
  // Reset coupon message
  const couponMessage = document.getElementById("couponMessage");
  if (couponMessage) {
    couponMessage.innerHTML = "";
  }
  
  // Cập nhật giao diện
  renderCart();
  calculateChange();
  
  // Cập nhật thời gian tạo
  setCreatedTime();
  
  // Hiển thị thông tin reset
  showResetInfo();
  
  // Tự động tạo hóa đơn mới nếu chưa đạt giới hạn
  if (orderCount < ORDER_LIMIT) {
    setTimeout(() => {
      createNewOrderAfterPayment();
    }, 1000); // Đợi 1 giây để người dùng thấy thông báo thành công
  }
  
  console.log("Đã reset giỏ hàng sau khi thanh toán thành công");
}

// Function tạo hóa đơn mới sau khi thanh toán
function createNewOrderAfterPayment() {
  if (orderCount < ORDER_LIMIT) {
    createOrder();
    showToast("Đã tạo hóa đơn mới", "info");
  } else {
    showToast("Đã đạt giới hạn hóa đơn. Vui lòng hoàn thành hóa đơn hiện tại.", "warning");
  }
}

// Function hiển thị thông tin reset
function showResetInfo() {
  const resetInfo = `
    <div class="alert alert-success">
      <h6><i class="fas fa-check-circle me-2"></i>Đã reset thành công:</h6>
      <ul class="mb-0">
        <li>Giỏ hàng đã được làm trống</li>
        <li>Giảm giá đã được reset</li>
        <li>Khách hàng đã được reset</li>
        <li>Phương thức thanh toán đã về mặc định</li>
        <li>Thời gian tạo đã được cập nhật</li>
      </ul>
    </div>
  `;
  
  // Hiển thị thông tin trong một modal hoặc toast
  showToast("Đã reset toàn bộ thông tin hóa đơn", "success");
}

// Function kiểm tra tồn kho trước khi tạo đơn hàng
async function checkStockBeforeOrder(cartItems) {
  console.log("=== KIỂM TRA TỒN KHO TRƯỚC KHI TẠO ĐƠN HÀNG ===");
  
  for (const item of cartItems) {
    if (item.variantId) {
      try {
        const response = await fetch(`/api/counter-sale/orders/check-stock/${item.variantId}`);
        const result = await response.json();
        
        if (response.ok && result.data) {
          const stockInfo = result.data;
          console.log(`Sản phẩm: ${stockInfo.productName}`);
          console.log(`SKU: ${stockInfo.sku}`);
          console.log(`Variant ID: ${stockInfo.variantId}`);
          console.log(`Tồn kho trước khi bán: ${stockInfo.quantityInStock}`);
          console.log(`Số lượng sẽ bán: ${item.quantity}`);
        } else {
          console.error(`Lỗi khi kiểm tra tồn kho cho variant ${item.variantId}:`, result.message);
        }
      } catch (error) {
        console.error(`Lỗi khi kiểm tra tồn kho cho variant ${item.variantId}:`, error);
      }
    }
  }
  
  console.log("=== KẾT THÚC KIỂM TRA TỒN KHO TRƯỚC KHI BÁN ===");
}

// Function kiểm tra tồn kho sau khi tạo đơn hàng
async function checkStockAfterOrder(items) {
  console.log("=== KIỂM TRA TỒN KHO SAU KHI TẠO ĐƠN HÀNG ===");
  
  let stockUpdateSummary = [];
  
  for (const item of items) {
    if (item.productVariantId) {
      try {
        const response = await fetch(`/api/counter-sale/orders/check-stock/${item.productVariantId}`);
        const result = await response.json();
        
        if (response.ok && result.data) {
          const stockInfo = result.data;
          console.log(`Sản phẩm: ${stockInfo.productName}`);
          console.log(`SKU: ${stockInfo.sku}`);
          console.log(`Variant ID: ${stockInfo.variantId}`);
          console.log(`Tồn kho hiện tại: ${stockInfo.quantityInStock}`);
          console.log(`Số lượng đã bán: ${item.quantity}`);
          
          // Kiểm tra xem tồn kho có giảm đúng không
          const expectedStock = stockInfo.quantityInStock + item.quantity; // Tồn kho hiện tại + số lượng đã bán = tồn kho trước khi bán
          console.log(`Tồn kho dự kiến trước khi bán: ${expectedStock}`);
          
          if (stockInfo.quantityInStock < expectedStock) {
            console.log("✅ TỒN KHO ĐÃ ĐƯỢC TRỪ THÀNH CÔNG!");
            stockUpdateSummary.push(`✅ ${stockInfo.productName} (SKU: ${stockInfo.sku}): -${item.quantity}`);
          } else {
            console.log("❌ TỒN KHO CHƯA ĐƯỢC TRỪ!");
            stockUpdateSummary.push(`❌ ${stockInfo.productName} (SKU: ${stockInfo.sku}): Chưa trừ tồn kho`);
          }
        } else {
          console.error(`Lỗi khi kiểm tra tồn kho cho variant ${item.productVariantId}:`, result.message);
          stockUpdateSummary.push(`❌ Lỗi kiểm tra tồn kho cho variant ${item.productVariantId}`);
        }
      } catch (error) {
        console.error(`Lỗi khi kiểm tra tồn kho cho variant ${item.productVariantId}:`, error);
        stockUpdateSummary.push(`❌ Lỗi kiểm tra tồn kho cho variant ${item.productVariantId}`);
      }
    }
  }
  
  // Hiển thị tóm tắt trừ tồn kho
  if (stockUpdateSummary.length > 0) {
    console.log("=== TÓM TẮT TRỪ TỒN KHO ===");
    stockUpdateSummary.forEach(summary => console.log(summary));
    
    // Hiển thị thông báo cho người dùng
    const successCount = stockUpdateSummary.filter(s => s.includes('✅')).length;
    const totalCount = stockUpdateSummary.length;
    
    if (successCount === totalCount) {
      showToast(`Đã trừ tồn kho thành công cho ${successCount} sản phẩm`, "success");
    } else {
      showToast(`Đã trừ tồn kho cho ${successCount}/${totalCount} sản phẩm. Vui lòng kiểm tra lại!`, "warning");
    }
  }
  
  console.log("=== KẾT THÚC KIỂM TRA TỒN KHO ===");
}

// Function kiểm tra OrderItems của đơn hàng
async function checkOrderItems(orderId) {
  console.log("=== KIỂM TRA ORDER ITEMS CỦA ĐƠN HÀNG ===");
  console.log("Order ID: " + orderId);
  
  try {
    const response = await fetch(`/api/counter-sale/orders/${orderId}/items`);
    const result = await response.json();
    
    if (response.ok && result.data) {
      const orderItems = result.data;
      console.log("OrderItems count: " + orderItems.length);
      
      for (const item of orderItems) {
        console.log("--- OrderItem ---");
        console.log("OrderItem ID: " + item.orderItemId);
        console.log("Quantity: " + item.quantity);
        console.log("Price: " + item.price);
        console.log("Variant ID: " + item.variantId);
        console.log("SKU: " + item.sku);
        console.log("Product Name: " + item.productName);
      }
    } else {
      console.error("Lỗi khi lấy OrderItems:", result.message);
    }
  } catch (error) {
    console.error("Lỗi khi kiểm tra OrderItems:", error);
  }
  
  console.log("=== KẾT THÚC KIỂM TRA ORDER ITEMS ===");
}

function createOrder() {
  if (orderCount >= ORDER_LIMIT) {
    showToast("Chỉ có thể tạo tối đa 5 hóa đơn 1 lúc", "danger");
    return;
  }
  carts.push({});
  orderCount++;
  activeOrder = carts.length - 1;
  updateOrderTabs();
  renderCart();
  updateOrderLimitMsg();
}
function updateOrderTabs() {
  const orderTabs = document.getElementById("orderTabs");
  orderTabs.innerHTML = "";
  for (let i = 0; i < carts.length; i++) {
    orderTabs.innerHTML += `<li class="nav-item">
      <button class="nav-link${
        i === activeOrder ? " active" : ""
      }" onclick="switchOrder(${i})">Hóa đơn ${
      i + 1
    } <span class='text-danger' style='cursor:pointer;' onclick='closeOrder(event,${i})'>&times;</span></button>
  </li>`;
  }
}
function switchOrder(idx) {
  activeOrder = idx;
  updateOrderTabs();
  renderCart();
  // Nếu hóa đơn này là mới (chưa từng nhập gì), reset các trường nhập liệu
  let cart = carts[activeOrder];
  if (!cart._initialized) {
    document.getElementById("customerPayment").value = "";
    document.getElementById("changeAmount").textContent = "0đ";
    document.getElementById("retailCustomer").checked = true;
    document.getElementById("customerList").value = "";
    document.getElementById("paymentMethod").selectedIndex = 0;
    toggleCustomerSelection();
    cart._initialized = true;
  }
}
function closeOrder(e, idx) {
  e.stopPropagation();
  if (carts.length === 1) return;
  carts.splice(idx, 1);
  if (activeOrder >= carts.length) activeOrder = carts.length - 1;
  orderCount--;
  updateOrderTabs();
  renderCart();
  updateOrderLimitMsg();
}
function updateOrderLimitMsg() {
  const msg = document.getElementById("orderLimitMsg");
  if (orderCount >= ORDER_LIMIT) {
    msg.textContent = "Đã đạt giới hạn 5 hóa đơn.";
    document.getElementById("createOrderBtn").disabled = true;
  } else {
    msg.textContent = `Đã tạo ${orderCount}/5 hóa đơn.`;
    document.getElementById("createOrderBtn").disabled = false;
  }
}

// Hàm kiểm tra tồn kho sản phẩm
function checkProductStock(productId, size = null, color = null) {
  if (productVariants[productId]) {
    // Nếu là sản phẩm có biến thể
    if (!size || !color) return 0;
    const variant = productVariants[productId].find(
      (v) => v.size === size && v.color === color
    );
    return variant ? variant.stock : 0;
  } else {
    // Nếu là sản phẩm thường
    return productStock[productId] || 0;
  }
}

// Hàm cập nhật tồn kho sản phẩm
function updateProductStock(productId, quantity, size = null, color = null) {
  if (productVariants[productId]) {
    // Nếu là sản phẩm có biến thể
    if (!size || !color) return false;
    const variant = productVariants[productId].find(
      (v) => v.size === size && v.color === color
    );
    if (variant) {
      variant.stock -= quantity;
      return true;
    }
    return false;
  } else {
    // Nếu là sản phẩm thường
    if (productStock[productId] !== undefined) {
      productStock[productId] -= quantity;
      return true;
    }
    return false;
  }
}

// Cập nhật hàm addToCart
function addToCart(item) {
  let cart = carts[activeOrder];
  if (!cart.items) cart.items = [];
  cart._initialized = true;

  // Xác định key duy nhất cho sản phẩm hoặc biến thể
  let key = item.variantId
    ? `${item.productId}_${item.variantId}`
    : `${item.productId}`;

  // Kiểm tra tồn kho
  let maxQty = item.quantityInStock || 99;
  // Kiểm tra tồn kho cho cả sản phẩm thường và biến thể
  if (maxQty <= 0) {
    showToast("Sản phẩm đã hết hàng!", "danger");
    return;
  }

  // Tìm sản phẩm/biến thể đã có trong giỏ
  let existingItem = cart.items.find(
    (i) =>
      (i.variantId ? `${i.productId}_${i.variantId}` : `${i.productId}`) === key
  );

  if (existingItem) {
    if (existingItem.quantity + 1 > maxQty) {
      showToast("Số lượng vượt quá tồn kho!", "danger");
      return;
    }
    existingItem.quantity++;
  } else {
    cart.items.push({
      productId: item.productId,
      variantId: item.variantId,
      name: item.name || "",
      size: item.size || "",
      color: item.color || "",
      price: item.price,
      quantity: 1,
      imageUrl: item.imageUrl,
      quantityInStock: maxQty,
      // Lưu thêm mô tả biến thể nếu có
      variantName:
        item.size && item.color
          ? item.size + " - " + item.color
          : item.variantName || "",
      // Lưu SKU
      sku: item.sku || "",
    });
  }
  renderCart();
}

// Cập nhật hàm confirmVariant
function confirmVariant(productId, name, price, category, image) {
  const size = document.getElementById("variantSize").value;
  const color = document.getElementById("variantColor").value;
  const currentStock = checkProductStock(productId, size, color);

  if (currentStock <= 0) {
    showToast("Biến thể này đã hết hàng!", "danger");
    return;
  }

  let cart = carts[activeOrder];
  if (!cart.items) cart.items = [];
  cart._initialized = true;

  const key = `${productId}_${size}_${color}`;
  const existingItem = cart.items.find((item) => item.id === key);

  if (existingItem) {
    if (existingItem.quantity < currentStock) {
      existingItem.quantity++;
    } else {
      showToast("Số lượng vượt quá tồn kho biến thể!", "danger");
      return;
    }
  } else {
    cart.items.push({
      id: key,
      name: name + ` (${size}, ${color})`,
      price,
      quantity: 1,
      stock: currentStock,
      category,
      image,
      size,
      color,
      sku: "", // Thêm SKU (sẽ được cập nhật sau)
    });
  }
  renderCart();
  document.getElementById("variantModal").remove();
}

// Cập nhật hàm updateVariantStock
function updateVariantStock() {
  const size = document.getElementById("variantSize").value;
  const color = document.getElementById("variantColor").value;
  const modal = document.getElementById("variantModal");
  if (!modal) return;

  const productId = Object.keys(variants).find((vid) =>
    variants[vid].some((v) => v.size === size && v.color === color)
  );

  if (productId) {
    const currentStock = checkProductStock(productId, size, color);
    document.getElementById(
      "variantStockInfo"
    ).textContent = `Tồn kho: ${currentStock}`;
  } else {
    document.getElementById("variantStockInfo").textContent =
      "Không có tồn kho";
  }
}

// Sửa completeTransaction để gửi dữ liệu về backend
async function completeTransaction() {
  if (!carts[activeOrder].items || carts[activeOrder].items.length === 0) {
    showToast("Giỏ hàng trống!", "danger");
    return;
  }
  const cart = carts[activeOrder];
  console.log(cart);

  // Tính lại finalAmount với validation
  const total = cart.items.reduce((sum, item) => {
    const itemPrice = parseFloat(item.price) || 0;
    const itemQuantity = parseInt(item.quantity) || 0;
    return sum + itemPrice * itemQuantity;
  }, 0);

  const discountAmountValue = parseFloat(discountAmount) || 0;
  const finalAmount = Math.max(0, total - discountAmountValue);

  // Validation
  if (finalAmount <= 0) {
    showToast("Tổng tiền phải lớn hơn 0!", "danger");
    return;
  }

  // Xác định payment type dựa trên phương thức thanh toán
  let paymentType = "COD"; // Mặc định là tiền mặt
  const paymentMethod = document.querySelector(
    'input[name="paymentMethod"]:checked'
  );
  if (paymentMethod) {
    if (paymentMethod.value === "bankTransfer") {
      paymentType = "VNPAY"; // VietQR - sử dụng VNPAY thay vì BANK_TRANSFER để tránh constraint
    } else if (paymentMethod.value === "cash") {
      paymentType = "COD";
    }
  }

  // Xử lý số tiền khách trả và tiền thối
  let customerPayment = 0;
  let change = 0;

  if (paymentType === "COD") {
    // Thanh toán tiền mặt - cần nhập số tiền khách trả
    customerPayment =
      parseFloat(document.getElementById("customerPayment").value) || 0;
    if (customerPayment < finalAmount) {
      showToast("Số tiền khách trả chưa đủ!", "danger");
      return;
    }
    change = customerPayment - finalAmount;
  } else {
    // Thanh toán VietQR - không cần nhập số tiền khách trả
    customerPayment = finalAmount;
    change = 0;
  }

  // Kiểm tra tồn kho trước khi tạo đơn hàng
  await checkStockBeforeOrder(cart.items);

  const items = cart.items.map((item) => ({
    productVariantId: item.variantId,
    quantity: parseInt(item.quantity) || 0,
    price: parseFloat(item.price) || 0,
    productName: item.productName || item.name || "",
    size: item.size || "",
    color: item.color || "",
    variantName: item.variantName || "",
    imageUrl: item.imageUrl || "",
    sku: item.sku || item.variantId || "", // Thêm SKU vào items, fallback là variantId
  }));

  const payment = {
    paymentType: paymentType,
    amount: finalAmount,
    paymentStatus: "completed",
  };

  const orderData = {
    customerId: selectedCustomer ? selectedCustomer.customerId : null,
    employeeId: currentEmployeeId,
    items,
    payment,
    finalAmount: finalAmount,
    discountAmount: discountAmountValue,
    couponId: appliedCoupon,
    shippingFee: 0,
    note: "",
    orderType: "offline",
    customerPayment: customerPayment,
    change: change,
  };

  console.log("Order data being sent:", orderData);

  try {
    const res = await fetch("/api/counter-sale/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(orderData),
    });
    const result = await res.json();

    // Lấy dữ liệu order từ response (có thể ở result.data hoặc result trực tiếp)
    const orderResult = result.data || result;

    if (res.ok && orderResult && (orderResult.orderId || orderResult.id)) {
      showToast("Thanh toán thành công! Đã trừ tồn kho, reset giỏ hàng và tạo hóa đơn mới.");
      
      // Kiểm tra tồn kho sau khi tạo đơn hàng
      await checkStockAfterOrder(items);
      
      // Kiểm tra OrderItems của đơn hàng vừa tạo
      if (orderResult.orderId) {
        await checkOrderItems(orderResult.orderId);
      }
      
      // Reset giỏ hàng và các trường liên quan
      resetCartAfterPayment();
      
      // Render lại danh sách sản phẩm để cập nhật tồn kho
      loadProducts("", null);

      // Đảm bảo payment type được giữ nguyên từ frontend và thêm thông tin khách hàng
      const invoiceData = {
        ...orderData,
        ...orderResult,
        items,
        // Thêm thông tin khách hàng nếu có
        customer: selectedCustomer
          ? {
              customerId: selectedCustomer.customerId,
              name: selectedCustomer.name,
              phone: selectedCustomer.phoneNumber || selectedCustomer.phone,
              email: selectedCustomer.email,
            }
          : null,
        payment: {
          ...orderData.payment,
          ...(orderResult.payment || {}),
          // Ưu tiên payment type từ frontend
          paymentType: orderData.payment.paymentType,
        },
      };

      console.log("Invoice data:", invoiceData);
      showInvoice(invoiceData);
    } else {
      showToast(result.message || "Lỗi khi lưu hóa đơn!", "danger");
    }
  } catch (err) {
    console.error("Error creating order:", err);
    showToast("Lỗi khi gửi hóa đơn!", "danger");
  }
}

// Sửa showInvoice để hiển thị hóa đơn chi tiết, rõ ràng địa chỉ giao hàng
function showInvoice(order) {
  console.log("Order data for invoice:", order);
  console.log("Payment data:", order.payment);
  console.log(
    "Payment type:",
    order.payment ? order.payment.paymentType : "No payment data"
  );
  console.log("Items with SKU:", order.items?.map(item => ({
    productName: item.productName,
    sku: item.sku,
    variantName: item.variantName
  })));

  const now = new Date(order.createdAt || Date.now());
  const padDate = (n) => n.toString().padStart(2, "0");
  const dateStr = `${padDate(now.getDate())}/${padDate(
    now.getMonth() + 1
  )}/${now.getFullYear()} ${padDate(now.getHours())}:${padDate(
    now.getMinutes()
  )}`;

  // Xử lý thông tin khách hàng
  let shippingInfo = "";

  // Ưu tiên hiển thị thông tin khách hàng đã chọn
  if (order.customer) {
    shippingInfo = `
  <div><strong>Khách hàng:</strong> ${order.customer.name}</div>
`;
  } else if (order.shippingAddressId || order.shippingAddress) {
    if (order.shippingAddress) {
      // Tạo địa chỉ đầy đủ
      let fullAddress = order.shippingAddress.specificAddress || "";
      if (order.shippingAddress.wardName) {
        fullAddress += fullAddress
          ? ", " + order.shippingAddress.wardName
          : order.shippingAddress.wardName;
      }

      if (order.shippingAddress.provinceName) {
        fullAddress += fullAddress
          ? ", " + order.shippingAddress.provinceName
          : order.shippingAddress.provinceName;
      }

      shippingInfo = `
  <div><strong>Người nhận:</strong> ${
    order.shippingAddress.name || "Khách lẻ"
  }</div>
  <div><strong>SĐT:</strong> ${order.shippingAddress.phone || "---"}</div>
  <div><strong>Địa chỉ:</strong> ${fullAddress || "---"}</div>
`;
    } else {
      shippingInfo = "<div><strong>Khách lẻ (Nhận tại quầy)</strong></div>";
    }
  } else {
    shippingInfo = "<div><strong>Khách lẻ</strong></div>";
  }

  // Xử lý danh sách sản phẩm
  const items = order.items || [];
  const itemRows =
    items.length > 0
      ? items
          .map(
            (item) => {
              // Đảm bảo có SKU, nếu không có thì hiển thị placeholder
              const sku = item.sku || item.productVariantId || 'N/A';
              return `
  <tr>
    <td>
      <div>
        <div class="fw-semibold">${item.productName || "Sản phẩm không xác định"}</div>
      ${
        item.variantName
            ? `<small class="text-muted">${item.variantName}</small>`
          : ""
      }
      </div>
    </td>
    <td class="text-center">
      <span class="badge bg-secondary">${sku}</span>
    </td>
    <td class="text-end">${item.quantity || 0}</td>
    <td class="text-end">${
      item.price ? item.price.toLocaleString("vi-VN") : "0"
    }đ</td>
    <td class="text-end">${
      item.price && item.quantity
        ? (item.price * item.quantity).toLocaleString("vi-VN")
        : "0"
    }đ</td>
  </tr>
`;
            }
          )
          .join("")
      : '<tr><td colspan="5" class="text-center">Không có sản phẩm</td></tr>';

  // Tính toán giá trị mặc định nếu thiếu
  const subtotal =
    order.subtotal ||
    items.reduce(
      (sum, item) => sum + (item.price || 0) * (item.quantity || 0),
      0
    );
  const finalAmount =
    order.finalAmount || subtotal - (order.discountAmount || 0);
  const customerPayment = order.customerPayment || 0;
  const change = customerPayment - finalAmount;

  let invoiceHTML = `
<div class="p-4">
<div class="invoice-header">
  <h3>TeeShirtVibe</h3>
</div>
<div class="invoice-info">
  <p>HÓA ĐƠN BÁN HÀNG</p>
  <p>Mã hóa đơn: ${
    order.orderCode || "HD" + (order.orderId || Date.now().toString().slice(-6))
  }</p>
  <p>Ngày: ${dateStr}</p>
  <p>Nhân viên: ${
    order.employeeName || document.getElementById("createdBy").value || "---"
  }</p>
</div>
<div class="invoice-info">
  <h6>Thông tin khách hàng:</h6>
  ${shippingInfo}
</div>
<div class="table-responsive invoice-table">
  <table class="table table-bordered">
    <thead>
      <tr>
        <th>Sản phẩm</th>
        <th class="text-center">SKU</th>
        <th class="text-end">SL</th>
        <th class="text-end">Đơn giá</th>
        <th class="text-end">Thành tiền</th>
      </tr>
    </thead>
    <tbody>
      ${itemRows}
    </tbody>
  </table>
</div>
<div class="invoice-total">
  <p><span>Tạm tính:</span><span>${subtotal.toLocaleString("vi-VN")}đ</span></p>
  <p><span>Giảm giá:</span><span>-${(order.discountAmount || 0).toLocaleString(
    "vi-VN"
  )}đ</span></p>
  <p class="total-amount"><span>Tổng cộng:</span><span>${finalAmount.toLocaleString(
    "vi-VN"
  )}đ</span></p>
</div>
<div class="invoice-info">
  <h6>Thông tin thanh toán:</h6>
  <p>Phương thức: ${getPaymentMethodDisplay(order)}</p>
  <p>Khách trả: ${customerPayment.toLocaleString("vi-VN")}đ</p>
  <p>Tiền thối: ${change >= 0 ? change.toLocaleString("vi-VN") : "0"}đ</p>
</div>
<div class="invoice-footer">
  <p class="thank-you">Cảm ơn quý khách đã mua hàng!</p>
  <p>Hẹn gặp lại quý khách</p>
</div>
</div>
`;

  document.getElementById("invoiceModalContent").innerHTML = invoiceHTML;
  
  // Lưu trữ dữ liệu order để sử dụng cho xuất PDF
  currentOrderData = order;
  
  const modal = new bootstrap.Modal(document.getElementById("invoiceModal"));
  modal.show();
}

// Hàm helper để hiển thị phương thức thanh toán
function getPaymentMethodDisplay(order) {
  // Kiểm tra payment type từ payment object
  if (order.payment && order.payment.paymentType) {
    const result =
      order.payment.paymentType.toUpperCase() === "VNPAY"
        ? "Chuyển khoản"
        : "Tiền mặt";
    console.log("Returning:", result);
    return result;
  }

  // Fallback: kiểm tra payment type trực tiếp từ order
  if (order.paymentType) {
    return order.paymentType.toUpperCase() === "VNPAY"
      ? "Chuyển khoản"
      : "Tiền mặt";
  }

  // Fallback: kiểm tra từ payment method được chọn
  const paymentMethod = document.getElementById("paymentMethod");
  if (paymentMethod) {
    return paymentMethod.value === "cash" ? "Tiền mặt" : "Chuyển khoản";
  }

  console.log("Using default fallback");
  return "Tiền mặt"; // Default fallback
}

function exportToPDF() {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();

  // Sử dụng font mặc định để tránh lỗi
  const defaultFont = 'helvetica';

  // Thêm tiêu đề
  doc.setFontSize(16);
  doc.setFont(defaultFont, 'bold');
  doc.text("TeeShirtVibe", 105, 15, { align: "center" });

  // Thông tin hóa đơn
  doc.setFontSize(10);
  doc.setFont(defaultFont, 'normal');
  let y = 25;
  doc.text("HOA DON BAN HANG", 14, y);
  y += 7;
  doc.text(`Ma hoa don: HD${Date.now().toString().slice(-6)}`, 14, y);
  y += 7;
  const now = new Date();
  const padPDF = (n) => n.toString().padStart(2, "0");
  const dateStr = `${padPDF(now.getDate())}/${padPDF(
    now.getMonth() + 1
  )}/${now.getFullYear()} ${padPDF(now.getHours())}:${padPDF(
    now.getMinutes()
  )}`;
  doc.text(`Ngay: ${dateStr}`, 14, y);
  y += 7;
  doc.text(`Nhan vien: ${document.getElementById("createdBy").value}`, 14, y);

  // Thông tin khách hàng
  y += 10;
  doc.setFontSize(11);
  doc.setFont(defaultFont, 'bold');
  doc.text("Thong tin khach hang:", 14, y);
  y += 7;
  doc.setFontSize(10);
  doc.setFont(defaultFont, 'normal');
  const shippingInfo = document.querySelectorAll(".invoice-info")[1];
  if (shippingInfo) {
    const shippingText = Array.from(
      shippingInfo.querySelectorAll("div, p")
    ).map((p) => p.textContent.trim());
    shippingText.forEach(text => {
      // Xử lý text để tránh lỗi ký tự đặc biệt
      const cleanText = text.replace(/[^\w\s\-\.\:]/g, '');
      if (cleanText.trim()) {
        doc.text(cleanText, 14, y);
        y += 7;
      }
    });
  }

  // Bảng sản phẩm với SKU
  const invoiceTable = document.querySelector(".invoice-table table");
  if (invoiceTable) {
    const rows = Array.from(invoiceTable.querySelectorAll("tr")).map((tr) =>
      Array.from(tr.querySelectorAll("th,td")).map((td) => {
        // Xử lý text để tránh lỗi ký tự đặc biệt
        let text = td.textContent.trim();
        // Loại bỏ các ký tự đặc biệt có thể gây lỗi, giữ lại số và chữ cái
        text = text.replace(/[^\w\s\-\.\d]/g, '');
        return text;
      })
    );
    if (rows.length > 1) {
      doc.autoTable({
        startY: y + 5,
        head: [rows[0]],
        body: rows.slice(1),
        theme: "grid",
        styles: {
          fontSize: 8,
          cellPadding: 3,
          font: defaultFont,
          fontStyle: 'normal'
        },
        headStyles: {
          fillColor: [0, 0, 0],
          textColor: 255,
          fontStyle: "bold",
          font: defaultFont
        },
        columnStyles: {
          0: { cellWidth: 60 }, // Sản phẩm
          1: { cellWidth: 25 }, // SKU
          2: { cellWidth: 15 }, // SL
          3: { cellWidth: 30 }, // Đơn giá
          4: { cellWidth: 30 }  // Thành tiền
        }
      });
      y = doc.lastAutoTable.finalY;
    }
  }

  // Thông tin thanh toán
  const invoiceInfos = document.querySelectorAll(".invoice-info");
  if (invoiceInfos.length > 2) {
    const paymentInfo = invoiceInfos[invoiceInfos.length - 1];
    const paymentText = Array.from(paymentInfo.querySelectorAll("p")).map((p) =>
      p.textContent.trim().replace(/[^\w\s\-\.\:]/g, '')
    );
    y += 10;
    paymentText.forEach(text => {
      if (text.trim()) {
        doc.text(text, 14, y);
        y += 7;
      }
    });
  }

  // Lời cảm ơn
  const thankYou = document.querySelector(".invoice-footer");
  if (thankYou) {
    doc.setFontSize(11);
    doc.setFont(defaultFont, 'bold');
    const thankText = Array.from(thankYou.querySelectorAll("p")).map((p) =>
      p.textContent.trim().replace(/[^\w\s\-\.]/g, '')
    );
    thankText.forEach(text => {
      if (text.trim()) {
        doc.text(text, 105, y + 30, { align: "center" });
        y += 7;
      }
    });
  }

  // Xuất file
  doc.save(`hoadon_${Date.now()}.pdf`);
}

// Function xuất PDF an toàn với error handling
function exportToPDFSafe() {
  try {
    // Thử xuất PDF từ DOM trước
    exportToPDF();
  } catch (error) {
    console.warn("Lỗi xuất PDF từ DOM, thử phương pháp khác:", error);
    
    // Nếu lỗi, thử xuất từ dữ liệu đã lưu
    try {
      if (currentOrderData) {
        exportToPDFFromData(currentOrderData);
      } else {
        // Fallback: parse từ DOM
        const modalContent = document.getElementById("invoiceModalContent");
        if (modalContent) {
          // Tạo object dữ liệu từ thông tin hiển thị
          const orderData = {
            orderCode: 'HD' + Date.now().toString().slice(-6),
            employeeName: document.getElementById("createdBy").value || '---',
            customer: null,
            items: [],
            payment: { paymentType: 'cash' },
            finalAmount: 0
          };
          
          // Parse thông tin khách hàng
          const customerInfo = modalContent.querySelector('.invoice-info:nth-child(2)');
          if (customerInfo) {
            const customerText = customerInfo.textContent;
            if (customerText.includes('Khách hàng:')) {
              const customerName = customerText.match(/Khách hàng:\s*([^\n]+)/);
              if (customerName) {
                orderData.customer = { name: customerName[1].trim() };
              }
            }
          }
          
          // Parse sản phẩm từ bảng
          const table = modalContent.querySelector('.invoice-table table');
          if (table) {
            const rows = Array.from(table.querySelectorAll('tbody tr'));
            rows.forEach(row => {
              const cells = Array.from(row.querySelectorAll('td'));
              if (cells.length >= 5) {
                const item = {
                  productName: cells[0].textContent.trim(),
                  sku: cells[1].textContent.trim(),
                  quantity: parseInt(cells[2].textContent.trim()) || 0,
                  price: parseFloat(cells[3].textContent.replace(/[^\d]/g, '')) || 0
                };
                orderData.items.push(item);
              }
            });
          }
          
          // Parse thông tin thanh toán
          const paymentInfo = modalContent.querySelector('.invoice-info:last-child');
          if (paymentInfo) {
            const paymentText = paymentInfo.textContent;
            if (paymentText.includes('Chuyển khoản')) {
              orderData.payment.paymentType = 'VNPAY';
            }
            
            const amountMatch = paymentText.match(/Khách trả:\s*([^\n]+)/);
            if (amountMatch) {
              orderData.finalAmount = parseFloat(amountMatch[1].replace(/[^\d]/g, '')) || 0;
            }
          }
          
          exportToPDFFromData(orderData);
        } else {
          showToast("Không thể xuất PDF. Vui lòng thử lại.", "danger");
        }
      }
    } catch (backupError) {
      console.error("Lỗi xuất PDF backup:", backupError);
      showToast("Không thể xuất PDF. Vui lòng thử lại sau.", "danger");
    }
  }
}

// Function tạo PDF từ dữ liệu trực tiếp (backup method)
function exportToPDFFromData(orderData) {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();
  
  const defaultFont = 'helvetica';
  
  // Tiêu đề
  doc.setFontSize(16);
  doc.setFont(defaultFont, 'bold');
  doc.text("TeeShirtVibe", 105, 15, { align: "center" });
  
  // Thông tin hóa đơn
  doc.setFontSize(10);
  doc.setFont(defaultFont, 'normal');
  let y = 25;
  doc.text("HOA DON BAN HANG", 14, y);
  y += 7;
  doc.text(`Ma hoa don: ${orderData.orderCode || 'HD' + Date.now().toString().slice(-6)}`, 14, y);
  y += 7;
  
  const now = new Date();
  const padPDF = (n) => n.toString().padStart(2, "0");
  const dateStr = `${padPDF(now.getDate())}/${padPDF(now.getMonth() + 1)}/${now.getFullYear()} ${padPDF(now.getHours())}:${padPDF(now.getMinutes())}`;
  doc.text(`Ngay: ${dateStr}`, 14, y);
  y += 7;
  doc.text(`Nhan vien: ${orderData.employeeName || '---'}`, 14, y);
  
  // Thông tin khách hàng
  y += 10;
  doc.setFontSize(11);
  doc.setFont(defaultFont, 'bold');
  doc.text("Thong tin khach hang:", 14, y);
  y += 7;
  doc.setFontSize(10);
  doc.setFont(defaultFont, 'normal');
  
  if (orderData.customer) {
    doc.text(`Khach hang: ${orderData.customer.name}`, 14, y);
    y += 7;
    doc.text(`SDT: ${orderData.customer.phoneNumber || '---'}`, 14, y);
    y += 7;
  } else {
    doc.text("Khach le", 14, y);
    y += 7;
  }
  
  // Bảng sản phẩm
  if (orderData.items && orderData.items.length > 0) {
    const tableData = [
      ['San pham', 'SKU', 'SL', 'Don gia', 'Thanh tien']
    ];
    
    orderData.items.forEach(item => {
      const productName = item.productName || item.name || 'San pham';
      const sku = item.sku || item.productVariantId || 'N/A';
      const quantity = item.quantity || 0;
      const price = item.price || 0;
      const subtotal = quantity * price;
      
      tableData.push([
        productName,
        sku,
        quantity.toString(),
        price.toLocaleString('vi-VN'),
        subtotal.toLocaleString('vi-VN')
      ]);
    });
    
    doc.autoTable({
      startY: y + 5,
      head: [tableData[0]],
      body: tableData.slice(1),
      theme: "grid",
      styles: {
        fontSize: 8,
        cellPadding: 3,
        font: defaultFont,
        fontStyle: 'normal'
      },
      headStyles: {
        fillColor: [0, 0, 0],
        textColor: 255,
        fontStyle: "bold",
        font: defaultFont
      },
      columnStyles: {
        0: { cellWidth: 60 },
        1: { cellWidth: 25 },
        2: { cellWidth: 15 },
        3: { cellWidth: 30 },
        4: { cellWidth: 30 }
      }
    });
    y = doc.lastAutoTable.finalY;
  }
  
  // Thông tin thanh toán
  y += 10;
  doc.setFontSize(11);
  doc.setFont(defaultFont, 'bold');
  doc.text("Thong tin thanh toan:", 14, y);
  y += 7;
  doc.setFontSize(10);
  doc.setFont(defaultFont, 'normal');
  
  const paymentMethod = orderData.payment && orderData.payment.paymentType === 'VNPAY' ? 'Chuyen khoan' : 'Tien mat';
  doc.text(`Phuong thuc: ${paymentMethod}`, 14, y);
  y += 7;
  doc.text(`Khach tra: ${(orderData.finalAmount || 0).toLocaleString('vi-VN')}`, 14, y);
  y += 7;
  doc.text(`Tien thoi: 0`, 14, y);
  
  // Lời cảm ơn
  y += 15;
  doc.setFontSize(11);
  doc.setFont(defaultFont, 'bold');
  doc.text("Cam on quy khach da mua hang!", 105, y, { align: "center" });
  y += 7;
  doc.text("Hen gap lai quy khach", 105, y, { align: "center" });

  // Xuất file
  doc.save(`hoadon_${Date.now()}.pdf`);
}

// Hiển thị toast thông báo
function showToast(message, type = "success") {
  let toast = document.getElementById("customToast");
  toast.innerHTML = `<div class="toast-content" style="padding:16px 24px 18px 20px; border-radius:10px; background:${
    type === "danger" ? "#dc3545" : "#28a745"
  }; color:#fff; display:flex; align-items:center; gap:12px; position:relative; min-width:220px; max-width:340px;">
  <i class='fa ${
    type === "danger" ? "fa-times-circle" : "fa-check-circle"
  }' style='font-size:1.4rem;'></i>
  <span style='flex:1;'>${message}</span>
  <span class='toast-close' style='position:absolute;top:10px;right:12px;cursor:pointer;font-size:1.2rem;opacity:0.7;'>&times;</span>
  <div class='toast-progress' style='position:absolute;left:0;bottom:0;height:4px;width:100%;background:rgba(255,255,255,0.25);overflow:hidden;border-radius:0 0 10px 10px;'>
      <div class='toast-bar' style='height:100%;width:100%;background:#fff;opacity:0.7;transform:scaleX(1);transform-origin:left;transition:transform 5s linear;'></div>
  </div>
</div>`;
  toast.style.opacity = "1";
  toast.style.pointerEvents = "auto";
  setTimeout(() => {
    const bar = toast.querySelector(".toast-bar");
    if (bar) bar.style.transform = "scaleX(0)";
  }, 30);
  const closeBtn = toast.querySelector(".toast-close");
  if (closeBtn) {
    closeBtn.onclick = function () {
      toast.style.opacity = "0";
    };
  }
  if (toast._timeout) clearTimeout(toast._timeout);
  toast._timeout = setTimeout(() => {
    toast.style.opacity = "0";
  }, 5000);
}
// Hiển thị alert góc trái
function showAlert(message) {
  let alertDiv = document.getElementById("customLeftAlert");
  if (!alertDiv) {
    alertDiv = document.createElement("div");
    alertDiv.id = "customLeftAlert";
    alertDiv.style.position = "fixed";
    alertDiv.style.top = "24px";
    alertDiv.style.left = "24px";
    alertDiv.style.zIndex = "9999";
    alertDiv.style.minWidth = "220px";
    alertDiv.style.maxWidth = "340px";
    document.body.appendChild(alertDiv);
  }
  alertDiv.innerHTML = `<div style="padding:14px 22px 14px 18px; border-radius:10px; background:#dc3545; color:#fff; font-weight:500; box-shadow:0 2px 8px rgba(0,0,0,0.08); display:flex; align-items:center; gap:10px;">
  <i class='fa fa-exclamation-circle' style='font-size:1.3rem;'></i>
  <span style='flex:1;'>${message}</span>
</div>`;
  alertDiv.style.opacity = "1";
  alertDiv.style.pointerEvents = "auto";
  if (alertDiv._timeout) clearTimeout(alertDiv._timeout);
  alertDiv._timeout = setTimeout(() => {
    alertDiv.style.opacity = "0";
  }, 3000);
}
// Hiển thị thời gian tạo hóa đơn và nhân viên tạo
function setCreatedTime() {
  const now = new Date();
  const padTime = (n) => n.toString().padStart(2, "0");
  const str = `${padTime(now.getDate())}/${padTime(
    now.getMonth() + 1
  )}/${now.getFullYear()} ${padTime(now.getHours())}:${padTime(
    now.getMinutes()
  )}`;
  document.getElementById("createdTime").textContent = str;
}
window.onload = function () {
  updateOrderTabs();
  renderCart();
  updateOrderLimitMsg();
  setCreatedTime();
};

// Hiển thị modal chọn biến thể
function showVariantModal(productId, name, price, category, image) {
  let modal = document.getElementById("variantModal");
  if (modal) modal.remove();
  modal = document.createElement("div");
  modal.id = "variantModal";
  const variants = productVariants[productId];
  // Lấy danh sách size, màu duy nhất
  const sizes = [...new Set(variants.map((v) => v.size))];
  const colors = [...new Set(variants.map((v) => v.color))];
  modal.innerHTML = `
  <div style="position:fixed;top:0;left:0;width:100vw;height:100vh;background:rgba(0,0,0,0.3);z-index:20000;display:flex;align-items:center;justify-content:center;">
      <div style="background:#fff;padding:28px 24px 20px 24px;border-radius:14px;min-width:320px;box-shadow:0 4px 24px rgba(0,0,0,0.12);position:relative;max-width:95vw;">
          <div style="position:absolute;top:10px;right:16px;cursor:pointer;font-size:1.5rem;opacity:0.7;" onclick="document.getElementById('variantModal').remove()">&times;</div>
          <h5 class="mb-3 text-center">Chọn size, màu cho sản phẩm</h5>
          <div class="mb-2"><strong>${name}</strong></div>
          <div class="mb-2">
              <label class="form-label">Size:</label>
              <select class="form-select" id="variantSize" onchange="updateVariantStock()">
                  ${sizes
                    .map((s) => `<option value='${s}'>${s}</option>`)
                    .join("")}
              </select>
          </div>
          <div class="mb-2">
              <label class="form-label">Màu:</label>
              <select class="form-select" id="variantColor" onchange="updateVariantStock()">
                  ${colors
                    .map((c) => `<option value='${c}'>${c}</option>`)
                    .join("")}
              </select>
          </div>
          <div class="mb-2">
              <span id="variantStockInfo" class="text-muted small"></span>
          </div>
          <div class="text-end">
              <button class="btn btn-primary" onclick="confirmVariant('${productId}','${name}',${price},'${category}','${image}')">Thêm vào giỏ</button>
          </div>
      </div>
  </div>
`;
  document.body.appendChild(modal);
  setTimeout(updateVariantStock, 10);
}
function toggleCustomerSelection() {
  const searchBox = document.getElementById("customerSearchBox");
  if (document.getElementById("selectCustomer").checked) {
    searchBox.style.display = "block";
    renderCustomerList(demoCustomers);
  } else {
    searchBox.style.display = "none";
    selectedCustomerId = "";
  }
}
function renderCustomerList(list) {
  const ul = document.getElementById("customerListBox");
  ul.innerHTML = "";
  if (list.length === 0) {
    ul.innerHTML =
      '<li class="list-group-item text-muted">Không tìm thấy khách hàng</li>';
    return;
  }
  list.forEach((cus) => {
    ul.innerHTML += `
      <li class="list-group-item list-group-item-action" style="cursor:pointer;" onclick="selectCustomer('${cus.id}')">
          <div class="d-flex justify-content-between align-items-center">
              <div>
                  <strong>${cus.name}</strong>
                  <div class="small text-muted">${cus.phone}</div>
              </div>
              <i class="fas fa-chevron-right text-muted"></i>
          </div>
      </li>
  `;
  });
}
function filterCustomerList() {
  const keyword = document
    .getElementById("customerSearchInput")
    .value.trim()
    .toLowerCase();
  const filtered = demoCustomers.filter(
    (cus) =>
      cus.name.toLowerCase().includes(keyword) || cus.phone.includes(keyword)
  );
  renderCustomerList(filtered);
}
function selectCustomer(id) {
  selectedCustomerId = id;
  const cus = demoCustomers.find((c) => c.id === id);
  document.getElementById(
    "customerSearchInput"
  ).value = `${cus.name} - ${cus.phoneNumber}`;
  // Ẩn danh sách sau khi chọn
  document.getElementById("customerListBox").innerHTML = `
      <li class="list-group-item text-success">
          <div class="d-flex justify-content-between align-items-center">
              <div>
                  <strong>${cus.name}</strong>
                  <div class="small">${cus.phone}</div>
              </div>
              <i class="fas fa-check-circle"></i>
          </div>
      </li>
  `;
}

function renderCart() {
  let cart = carts[activeOrder];
  if (!cart.items) cart.items = [];
  const cartItems = document.getElementById("cartItems");
  cartItems.innerHTML = "";
  let total = 0;
  cart.items.forEach((item) => {
    const subtotal = item.price * item.quantity;
    total += subtotal;
    
    // Tạo key cho item
    const itemKey = item.variantId
      ? `${item.productId}_${item.variantId}`
      : `${item.productId}`;
    
    cartItems.innerHTML += `
          <tr>
              <td>
                  <div class="d-flex align-items-center">
                  <img src="${
                    item.imageUrl || "https://via.placeholder.com/40"
                      }" alt="img" style="width:40px;height:40px;object-fit:cover;border-radius:6px;margin-right:8px;">
                      <div>
                          <div class="fw-semibold">${item.name}</div>
                          ${item.variantName ? `<small class="text-muted">${item.variantName}</small>` : ''}
                      </div>
                  </div>
              </td>
              <td>
                  <span class="badge bg-secondary">${item.sku || item.variantId || 'N/A'}</span>
              </td>
              <td>
                  <div class="d-flex align-items-center justify-content-center">
                  <button class="btn btn-sm btn-outline-secondary" onclick='updateQuantity("${itemKey}", -1)'>-</button>
                      <span class="mx-2 fw-bold">${item.quantity}</span>
                  <button class="btn btn-sm btn-outline-secondary" onclick='updateQuantity("${itemKey}", 1)'>+</button>
                  </div>
              </td>
              <td class="text-end fw-semibold">${item.price.toLocaleString("vi-VN")}đ</td>
              <td class="text-end fw-bold text-primary">${subtotal.toLocaleString("vi-VN")}đ</td>
              <td class="text-center">
                  <button class="btn btn-sm btn-outline-danger" onclick="removeFromCart('${itemKey}')" title="Xóa sản phẩm">
                      <i class="fas fa-trash"></i>
                  </button>
              </td>
          </tr>
      `;
  });
  // Hiển thị tổng tiền và giảm giá
  const finalTotal = total - discountAmount;
  let totalHtml = `
    <div class="d-flex justify-content-between align-items-center">
      <span class="fw-semibold">Tổng tiền:</span>
      <span class="fw-bold fs-5 text-primary">${finalTotal.toLocaleString("vi-VN")}đ</span>
    </div>
  `;
  
  if (discountAmount > 0) {
    totalHtml += `
      <div class="d-flex justify-content-between align-items-center mt-1">
        <span class="text-muted">Giảm giá:</span>
        <span class="text-success fw-semibold">-${discountAmount.toLocaleString("vi-VN")}đ</span>
      </div>
    `;
  }
  
  document.getElementById("cartTotal").innerHTML = totalHtml;
  calculateChange();
}
function updateQuantity(key, change) {
  let cart = carts[activeOrder];
  if (!cart.items) return;
  const item = cart.items.find(
    (i) =>
      (i.variantId ? `${i.productId}_${i.variantId}` : `${i.productId}`) === key
  );
  if (item) {
    const newQuantity = item.quantity + change;
    if (newQuantity <= 0) {
      removeFromCart(key);
    } else if (newQuantity > (item.quantityInStock || 99)) {
      showToast("Số lượng vượt quá tồn kho!", "danger");
    } else {
      item.quantity = newQuantity;
      renderCart();
    }
  }
}
function removeFromCart(key) {
  let cart = carts[activeOrder];
  if (!cart.items) return;
  cart.items = cart.items.filter(
    (i) =>
      (i.variantId ? `${i.productId}_${i.variantId}` : `${i.productId}`) !== key
  );
  renderCart();
}
function calculateChange() {
  let cart = carts[activeOrder];
  if (!cart.items) cart.items = [];
  const total = cart.items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
  const customerPayment =
    parseFloat(document.getElementById("customerPayment").value) || 0;
  // Sửa: trừ discountAmount khi tính tiền phải trả
  const finalTotal =
    total - (typeof discountAmount === "number" ? discountAmount : 0);
  const change = customerPayment - finalTotal;
  document.getElementById("changeAmount").textContent =
    change >= 0 ? change.toLocaleString("vi-VN") + "đ" : "Chưa đủ tiền";
}

// Function để xóa giỏ hàng
function clearCart() {
  if (confirm("Bạn có chắc chắn muốn xóa tất cả sản phẩm trong giỏ hàng?")) {
    // Sử dụng logic reset tương tự như sau khi thanh toán
    resetCartAfterPayment();
    showToast("Đã xóa giỏ hàng", "info");
  }
}
function openQRScanModal() {
  const modal = new bootstrap.Modal(document.getElementById("qrScanModal"));
  modal.show();

  // Khởi tạo scanner khi modal hiển thị
  document
    .getElementById("qrScanModal")
    .addEventListener("shown.bs.modal", function () {
      if (!html5QrcodeScanner) {
        html5QrcodeScanner = new Html5Qrcode("qr-reader");
        const config = { fps: 10, qrbox: { width: 250, height: 250 } };

        html5QrcodeScanner.start(
          { facingMode: "environment" },
          config,
          onScanSuccess,
          onScanFailure
        );
      }
    });

  // Dừng scanner khi đóng modal
  document
    .getElementById("qrScanModal")
    .addEventListener("hidden.bs.modal", function () {
      if (html5QrcodeScanner) {
        html5QrcodeScanner.stop().then(() => {
          html5QrcodeScanner = null;
        });
      }
    });
}
function onScanSuccess(decodedText, decodedResult) {
  // Xử lý kết quả quét QR
  try {
    // Thử parse JSON trước (cho backward compatibility)
    try {
      const productData = JSON.parse(decodedText);
      if (productData.id && productData.name && productData.price) {
        // Nếu là sản phẩm có biến thể
        if (productVariants[productData.id]) {
          showVariantModal(
            productData.id,
            productData.name,
            productData.price,
            productData.category,
            productData.image
          );
        } else {
          // Nếu là sản phẩm thường
          addToCart(productData);
        }
        // Đóng modal sau khi quét thành công
        bootstrap.Modal.getInstance(
          document.getElementById("qrScanModal")
        ).hide();
        showToast("Quét mã thành công!");
        return;
      }
    } catch (jsonError) {
      // Nếu không phải JSON, xử lý như QR code text
    }

    // Xử lý QR code text format (TVS_VARIANT format)
    if (decodedText.includes("TVS_VARIANT:")) {
      processQRCodeText(decodedText);
    } else {
      showToast("Mã QR không hợp lệ!", "danger");
    }
  } catch (error) {
    console.error("Lỗi xử lý QR code:", error);
    showToast("Mã QR không hợp lệ!", "danger");
  }
}

// Hàm xử lý QR code text format
async function processQRCodeText(qrText) {
  try {
    // Parse QR code text format
    const lines = qrText.split('\n');
    const qrData = {};
    
    lines.forEach(line => {
      const [key, value] = line.split(':');
      if (key && value) {
        qrData[key.trim()] = value.trim();
      }
    });

    // Kiểm tra xem có phải QR code của biến thể sản phẩm không
    if (qrData.TVS_VARIANT && qrData.SKU && qrData.BARCODE) {
      const variantId = qrData.TVS_VARIANT;
      
      // Tìm biến thể sản phẩm theo variantId
      const variant = await findVariantById(variantId);
      
      if (variant) {
        // Kiểm tra tồn kho
        if (variant.quantityInStock <= 0) {
          showToast(`Sản phẩm ${variant.productName} (${variant.sku}) đã hết hàng!`, "warning");
          return;
        }
        
        // Thêm vào giỏ hàng
        addVariantToCart(variant);
        
        // Đóng modal sau khi quét thành công
        bootstrap.Modal.getInstance(
          document.getElementById("qrScanModal")
        ).hide();
        showToast(`Đã thêm ${variant.productName} (${variant.sku}) vào giỏ hàng!`);
      } else {
        showToast("Không tìm thấy biến thể sản phẩm!", "danger");
      }
    } else {
      showToast("Mã QR không hợp lệ!", "danger");
    }
  } catch (error) {
    console.error("Lỗi xử lý QR code text:", error);
    showToast("Lỗi xử lý mã QR!", "danger");
  }
}

// Hàm tìm biến thể sản phẩm theo ID
async function findVariantById(variantId) {
  try {
    const response = await fetch(`/api/qrcode/variant/${variantId}/info`);
    if (response.ok) {
      return await response.json();
    } else {
      return null;
    }
  } catch (error) {
    console.error("Lỗi tìm biến thể:", error);
    return null;
  }
}

// Hàm thêm biến thể vào giỏ hàng
function addVariantToCart(variant) {
  const cart = carts[activeOrder];
  if (!cart.items) cart.items = [];
  
  // Tìm xem đã có trong giỏ hàng chưa
  const existingItem = cart.items.find(item => 
    item.variantId === variant.variantId
  );
  
  if (existingItem) {
    // Nếu đã có trong giỏ hàng, tăng số lượng
    existingItem.quantity += 1;
  } else {
    // Thêm mới vào giỏ hàng
    cart.items.push({
      productId: variant.variantId, // Sử dụng variantId làm productId
      variantId: variant.variantId,
      name: `${variant.productName} (${variant.colorName} - ${variant.sizeName})`,
      price: variant.price,
      quantity: 1,
      sku: variant.sku,
      barcode: variant.barcode,
      color: variant.colorName,
      size: variant.sizeName,
      quantityInStock: variant.quantityInStock,
      imageUrl: "https://via.placeholder.com/40", // Placeholder image
      type: 'variant'
    });
  }
  
  renderCart();
}
function onScanFailure(error) {
  // Xử lý lỗi quét QR
  console.warn(`Lỗi quét QR: ${error}`);
}

// --- LOAD SẢN PHẨM TỪ API ---
async function loadProducts(
  keyword = "",
  categoryId = null,
  page = 0,
  size = 20
) {
  let url = `/api/counter-sale/products?keyword=${encodeURIComponent(keyword)}`;
  if (categoryId) url += `&categoryId=${categoryId}`;
  url += `&page=${page}&size=${size}`;
  const res = await fetch(url);
  const products = await res.json();
  renderProductList(products);
}

// --- LOAD DANH MỤC SẢN PHẨM ---
async function loadCategories() {
  const res = await fetch("/api/counter-sale/products/categories");
  const categories = await res.json();
  const select = document.getElementById("filterCategory");
  select.innerHTML = '<option value="">Tất cả danh mục</option>';
  categories.forEach((cat) => {
    select.innerHTML += `<option value="${cat.categoryId}">${cat.name}</option>`;
  });
}

// Khi load trang, lấy employeeId hiện tại
window.addEventListener("DOMContentLoaded", async () => {
  updateOrderTabs();
  renderCart();
  updateOrderLimitMsg();
  setCreatedTime();
  loadProducts("", null);
  loadCategories(); // Load danh mục sản phẩm
  loadEmployees(); // Load danh sách nhân viên
  loadCurrentEmployee(); // Load nhân viên hiện tại
  try {
    const res = await fetch("/api/employees/me");
    if (res.ok) {
      const me = await res.json();
      currentEmployeeId = me.employeeId;
    }
  } catch (e) {}
});

function filterProducts() {
  const keyword = document.getElementById("searchProduct").value;
  const categoryId = document.getElementById("filterCategory").value || null;
  loadProducts(keyword, categoryId);
}

// Khai báo biến productVariants ở đầu script
let productVariants = {};

function renderProductList(products) {
  const productList = document.getElementById("productList");
  productList.innerHTML = "";
  // Reset biến productVariants
  productVariants = {};
  
  // Đếm số sản phẩm hết hàng
  let outOfStockCount = 0;
  
  products.forEach((product) => {
    if (product.variants && Array.isArray(product.variants)) {
      productVariants[product.productId] = product.variants;
    }
    let productQuantity = 0;
    let minDiscountPrice = null;
    let hasDiscount = false;
    let minPrice = product.basePrice;
    
    if (product.variants && Array.isArray(product.variants)) {
      product.variants.forEach((variant) => {
        productQuantity += variant.quantityInStock;
        if (variant.discountPrice && variant.discountPrice < variant.price) {
          hasDiscount = true;
          if (minDiscountPrice === null || variant.discountPrice < minDiscountPrice) {
            minDiscountPrice = variant.discountPrice;
          }
        }
        if (variant.price < minPrice) {
          minPrice = variant.price;
        }
      });
    }
    
    // Kiểm tra xem sản phẩm có tồn kho không
    const isOutOfStock = productQuantity <= 0;
    if (isOutOfStock) {
      outOfStockCount++;
    }
    
    // Tạo HTML cho sản phẩm dạng ngang
    const productHtml = `
      <div class="product-row ${isOutOfStock ? 'out-of-stock-product' : ''}" 
           onclick="${isOutOfStock ? 'return false;' : `onProductClick('${product.productId}')`}"
           style="${isOutOfStock ? 'opacity: 0.6; cursor: not-allowed;' : ''}">
        <img src="${(product.images && product.images[0] && product.images[0].imageUrl) || '/images/product-03.jpg'}" 
             class="product-image" alt="${product.name}" />
        <div class="product-info">
          <div class="product-sku">SKU: ${product.sku || 'N/A'}</div>
          <h6 class="product-name">${product.name}</h6>
          <div class="product-price">
            ${hasDiscount 
              ? `<span class="original-price">${minPrice.toLocaleString()}đ</span>
                 <span class="discount-price">${minDiscountPrice.toLocaleString()}đ</span>`
              : `<span class="regular-price">${minPrice.toLocaleString()}đ</span>`
            }
    </div>
          <div class="product-stock ${isOutOfStock ? 'text-danger fw-bold' : ''}">
            Tổng tồn kho: ${productQuantity || 0} ${isOutOfStock ? '(Hết hàng)' : ''}
          </div>
        </div>
        <div class="product-actions">
          <button class="add-to-cart-btn ${isOutOfStock ? 'disabled' : ''}" 
                  onclick="event.stopPropagation(); ${isOutOfStock ? 'showToast(\"Sản phẩm đã hết hàng!\", \"warning\");' : `onProductClick('${product.productId}')`}"
                  ${isOutOfStock ? 'disabled' : ''}>
            <i class="fas fa-plus me-1"></i>${isOutOfStock ? 'Hết hàng' : 'Thêm vào giỏ'}
          </button>
  </div>
</div>
`;
    
    productList.innerHTML += productHtml;
  });
  
  // Thông báo nếu tất cả sản phẩm đều hết hàng
  if (products.length > 0 && outOfStockCount === products.length) {
    productList.innerHTML += `
      <div class="alert alert-warning text-center mt-3">
        <i class="fas fa-exclamation-triangle me-2"></i>
        Tất cả sản phẩm trong danh sách này đều đã hết hàng!
      </div>
    `;
  }
}

// --- CHỌN SẢN PHẨM, LẤY CHI TIẾT VÀ BIẾN THỂ ---
async function onProductClick(productId) {
  const res = await fetch(`/api/counter-sale/products/${productId}`);
  const product = await res.json();
  
  if (product.variants && product.variants.length > 0) {
    // Kiểm tra xem có variant nào còn tồn kho không
    const hasAvailableStock = product.variants.some(variant => variant.quantityInStock > 0);
    
    if (!hasAvailableStock) {
      showToast("Tất cả biến thể của sản phẩm này đã hết hàng!", "warning");
      return;
    }
    
    showVariantModal(product);
  } else {
    // Kiểm tra tồn kho cho sản phẩm không có biến thể
    if (product.quantityInStock <= 0) {
      showToast("Sản phẩm này đã hết hàng!", "warning");
      return;
    }
    
    // Nếu không có biến thể, thêm trực tiếp vào giỏ
    addToCart({
      productId: product.productId,
      name: product.name,
      price: product.basePrice,
      quantityInStock: product.quantityInStock || 99,
      imageUrl:
        (product.images && product.images[0] && product.images[0].imageUrl) ||
        "",
    });
  }
}

function showVariantModal(product) {
  const modalId = `variantModal-${Date.now()}`;

  const html = `
  <div class='modal fade' id='${modalId}' tabindex='-1'>
    <div class='modal-dialog modal-lg'>
      <div class='modal-content'>
        <div class='modal-header'>
          <h5 class='modal-title'>Chọn biến thể cho <strong>${
            product.name
          }</strong></h5>
          <button type='button' class='btn-close' data-bs-dismiss='modal' aria-label='Close'></button>
        </div>
        <div class='modal-body'>
          <div class="container-fluid">
            <div class="row">
              ${product.variants
                .map(
                  (variant) => {
                    const isOutOfStock = variant.quantityInStock <= 0;
                    return `
                <div class="col-md-6 mb-3">
                  <input type="radio" class="variant-radio" name="variantRadio" id="variant${
                    variant.variantId
                  }" value="${variant.variantId}" ${isOutOfStock ? 'disabled' : ''}>
                  <label class="variant-option border ${isOutOfStock ? 'out-of-stock' : ''}" for="variant${
                    variant.variantId
                  }" ${isOutOfStock ? 'style="opacity: 0.6; cursor: not-allowed;"' : ''}>
                    <div class="checkmark">✓</div>
                    <img src="${
                      variant.images.length > 0
                        ? variant.images[0].imageUrl
                        : ""
                    }" alt="Ảnh biến thể" style="width: 60px; height: 60px; object-fit: cover; border-radius: 6px;">
                    <div>
                      <div><strong>${variant.name || ""}</strong></div>
                      <div class="text-muted">Kích thước: ${
                        variant.sizeName || ""
                      }</div>
                      <div class="text-muted">Màu sắc: ${
                        variant.colorName || ""
                      }</div>
                      <div class="fw-bold text-primary">
                        Giá: 
                        ${
                          variant.discountPrice &&
                          variant.discountPrice < variant.price
                            ? `<span style='text-decoration:line-through;color:#888;font-size:90%'>${variant.price.toLocaleString()}đ</span> <span style='color:#d32f2f;font-weight:bold;'>${variant.discountPrice.toLocaleString()}đ</span>`
                            : `${variant.price.toLocaleString()}đ`
                        }
                      </div>
                      <div class="text-${isOutOfStock ? 'danger' : 'secondary'} fw-bold">
                        Tồn kho: ${variant.quantityInStock} ${isOutOfStock ? '(Hết hàng)' : ''}
                      </div>
                    </div>
                  </label>
                </div>
              `;
                  }
                )
                .join("")}
            </div>
          </div>
        </div>
        <div class='modal-footer'>
          <button type='button' class='btn btn-secondary' data-bs-dismiss='modal'>Hủy</button>
          <button type='button' class='btn btn-primary' onclick='confirmVariantAddToCart(${JSON.stringify(
            product
          )})'>Thêm vào giỏ</button>
        </div>
      </div>
    </div>
  </div>`;

  document.body.insertAdjacentHTML("beforeend", html);
  const modal = new bootstrap.Modal(document.getElementById(modalId));
  modal.show();

  document
    .getElementById(modalId)
    .addEventListener("hidden.bs.modal", function () {
      document.getElementById(modalId).remove();
    });
}

function confirmVariantAddToCart(product) {
  const checked = document.querySelector('input[name="variantRadio"]:checked');
  if (!checked) {
    alert("Vui lòng chọn biến thể!");
    return;
  }
  const variantId = checked.value;
  const variant = product.variants.find((v) => v.variantId == variantId);
  
  // Kiểm tra tồn kho trước khi thêm vào giỏ hàng
  if (variant.quantityInStock <= 0) {
    showToast("Biến thể này đã hết hàng!", "danger");
    return;
  }
  
  // Sử dụng giá giảm nếu có, nếu không lấy giá gốc
  const price =
    variant.discountPrice && variant.discountPrice < variant.price
      ? variant.discountPrice
      : variant.price;
  addToCart({
    productId: product.productId,
    variantId: variant.variantId,
    name: variant.name,
    variantName:
      (variant.sizeName || "") +
      (variant.colorName ? " - " + variant.colorName : ""),
    size: variant.sizeName,
    color: variant.colorName,
    price: price,
    quantityInStock: variant.quantityInStock,
    imageUrl:
      (product.images && product.images[0] && product.images[0].imageUrl) || "",
    sku: variant.sku || "",
  });
  var modal = bootstrap.Modal.getInstance(
    document.getElementById("variantModal")
  );
  modal.hide();
}

// --- TỐI ƯU CHỌN KHÁCH HÀNG VÀ ĐỊA CHỈ ---
async function autoCompleteCustomer() {
  const keyword = document.getElementById("customerSearchInput").value.trim();
  const listBox = document.getElementById("customerAutoCompleteList");
  if (!keyword) {
    listBox.innerHTML = "";
    return;
  }
  // Gọi API tìm kiếm khách hàng
  const res = await fetch(
    `/api/counter-sale/customers/search?query=${encodeURIComponent(keyword)}`
  );
  const customers = await res.json();
  listBox.innerHTML = customers.length
    ? customers
        .map(
          (c) =>
            `<a href='#' class='list-group-item list-group-item-action' onclick='selectCustomerUI(${JSON.stringify(
              c
            )})'>${c.name} - ${c.phoneNumber} - ${c.email || "---"}</a>`
        )
        .join("")
    : "<div class='list-group-item text-muted'>Không tìm thấy khách hàng</div>";
}

function selectCustomerUI(cus) {
  // Đảm bảo radio button "Chọn khách hàng" được tick
  document.getElementById("selectCustomer").checked = true;

  selectedCustomer = cus;
  // Ẩn phần tìm kiếm
  document.getElementById("customerSearchBox").style.display = "none";
  // Hiển thị thông tin chi tiết
  document.getElementById("customerInfoBox").style.display = "block";
  document.getElementById("customerInfoBox").innerHTML = `
    <div class="alert alert-info">
      <div class="d-flex justify-content-between align-items-start">
        <div>
          <strong>Khách hàng đã chọn:</strong><br>
          <strong>ID:</strong> #${cus.customerId}<br>
          <strong>Tên:</strong> ${cus.name}<br>
          <strong>SĐT:</strong> ${cus.phoneNumber || "N/A"}<br>
          <strong>Email:</strong> ${cus.email || "N/A"}
        </div>
        <button class="btn btn-outline-secondary btn-sm" onclick="changeCustomer()">
          <i class="fas fa-edit me-1"></i>Thay đổi
        </button>
      </div>
    </div>
  `;

  showToast(`Đã chọn khách hàng: ${cus.name}`, "success");
}

function changeCustomer() {
  selectedCustomer = null;
  document.getElementById("customerInfoBox").style.display = "none";
  document.getElementById("customerSearchBox").style.display = "block";
  document.getElementById("addressSelectBox").style.display = "none";
  document.getElementById("shippingName").value = "";
  document.getElementById("shippingPhone").value = "";
  document.getElementById("addressDetail").value = "";
  document.getElementById("provinceSelect").value = "";
  document.getElementById("wardSelect").value = "";
  customerAddresses = [];

  // Tự động mở modal để chọn lại khách hàng
  openSelectCustomerModal();
}

function toggleCustomerSelection() {
  const isSelect = document.getElementById("selectCustomer").checked;
  document.getElementById("customerSearchBox").style.display = isSelect
    ? "block"
    : "none";
  document.getElementById("customerInfoBox").style.display = "none";
  document.getElementById("addressSelectBox").style.display = "none";
  document.getElementById("shippingName").value = "";
  document.getElementById("shippingPhone").value = "";
  document.getElementById("addressDetail").value = "";
  document.getElementById("provinceSelect").value = "";
  document.getElementById("wardSelect").value = "";
  selectedCustomer = null;
  customerAddresses = [];

  // Tự động mở modal khi chọn "Chọn khách hàng"
  if (isSelect) {
    openSelectCustomerModal();
  } else {
    // Khi chuyển về "Khách lẻ", ẩn form giao hàng nếu đang hiển thị
  }
}

// --- THÊM MỚI KHÁCH HÀNG ---
function showAddCustomerModal() {
  // Đóng modal chọn khách hàng nếu đang mở
  const selectCustomerModal = bootstrap.Modal.getInstance(
    document.getElementById("selectCustomerModal")
  );
  if (selectCustomerModal) {
    selectCustomerModal.hide();
  }

  const modal = new bootstrap.Modal(
    document.getElementById("addCustomerModal")
  );
  modal.show();
}

// --- ĐĂNG KÝ KHÁCH HÀNG TỰ ĐỘNG ---
function showRegisterCustomerModal() {
  // Đóng modal chọn khách hàng nếu đang mở
  const selectCustomerModal = bootstrap.Modal.getInstance(
    document.getElementById("selectCustomerModal")
  );
  if (selectCustomerModal) {
    selectCustomerModal.hide();
  }

  const modal = new bootstrap.Modal(
    document.getElementById("registerCustomerModal")
  );
  modal.show();
}

async function submitRegisterCustomer() {
  const form = document.getElementById("registerCustomerForm");
  const formData = new FormData(form);
  const customerData = Object.fromEntries(formData.entries());

  try {
    const res = await fetch("/api/counter-sale/customers/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(customerData),
    });
    const result = await res.json();
    if (result.status === "ok") {
      showToast("Đăng ký khách hàng thành công! Mật khẩu: 123456", "success");
      bootstrap.Modal.getInstance(
        document.getElementById("registerCustomerModal")
      ).hide();
      form.reset();

      // Tự động chọn khách hàng vừa đăng ký
      selectCustomerUI(result.data);

      // Mở lại modal chọn khách hàng để refresh danh sách
      setTimeout(() => {
        openSelectCustomerModal();
      }, 500);
    } else {
      showToast(result.message || "Lỗi khi đăng ký khách hàng!", "danger");
    }
  } catch (err) {
    showToast("Lỗi khi đăng ký khách hàng!", "danger");
  }
}

async function submitAddCustomer() {
  const form = document.getElementById("addCustomerForm");
  const formData = new FormData(form);
  const customerData = Object.fromEntries(formData.entries());

  try {
    const res = await fetch("/api/counter-sale/customers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(customerData),
    });
    const result = await res.json();
    if (result.status === "ok") {
      showToast("Thêm khách hàng thành công!");
      bootstrap.Modal.getInstance(
        document.getElementById("addCustomerModal")
      ).hide();
      form.reset();

      // Tự động chọn khách hàng vừa tạo
      selectCustomerUI(result.data);

      // Mở lại modal chọn khách hàng để refresh danh sách
      setTimeout(() => {
        openSelectCustomerModal();
      }, 500);
    } else {
      showToast(result.message || "Lỗi khi thêm khách hàng!", "danger");
    }
  } catch (err) {
    showToast("Lỗi khi thêm khách hàng!", "danger");
  }
}

function confirmPayment() {
  const paymentMethod = document.querySelector(
    'input[name="paymentMethod"]:checked'
  );
  if (!paymentMethod) {
    showToast("Vui lòng chọn phương thức thanh toán!", "warning");
    return;
  }

  if (paymentMethod.value === "bankTransfer") {
    // Hiển thị modal VietQR
    showVietQRModal();
  } else {
    // Thanh toán tiền mặt
    if (confirm("Bạn có chắc chắn muốn thanh toán hóa đơn này không?")) {
      completeTransaction();
    }
  }
}

// --- VIETQR PAYMENT FUNCTIONS ---
async function showVietQRModal() {
  const modal = new bootstrap.Modal(document.getElementById("vietqrModal"));
  modal.show();

  // Lấy thông tin đơn hàng hiện tại
  const currentCart = carts[activeOrder];
  if (!currentCart || !currentCart.items || currentCart.items.length === 0) {
    showToast("Giỏ hàng trống!", "warning");
    modal.hide();
    return;
  }

  const totalAmount = currentCart.items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
  const orderInfo = `Thanh toan don hang #${activeOrder}`;

  try {
    // Gọi API tạo mã QR
    const response = await fetch("/api/vietqr/generate-qr", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: totalAmount,
        orderInfo: orderInfo,
      }),
    });

    const data = await response.json();

    if (data.qrCodeUrl) {
      // Hiển thị mã QR
      document.getElementById("vietqrContent").innerHTML = `
        <div class="mb-3">
          <img src="${data.qrCodeUrl}" alt="VietQR Code" style="max-width: 300px; width: 100%;" />
        </div>
        <p class="text-muted small">Quét mã QR bằng ứng dụng ngân hàng để thanh toán</p>
      `;

      // Cập nhật thông tin tài khoản
      document.getElementById("accountNo").textContent = data.accountNo;
      document.getElementById("accountName").textContent = data.accountName;
      document.getElementById("bankName").textContent =
        data.bankName || "MB Bank";
      document.getElementById("qrAmount").textContent =
        data.amount.toLocaleString() + " VNĐ";

      // Lưu thông tin để xác nhận thanh toán
      window.currentVietQRData = data;
    } else {
      showToast("Không thể tạo mã QR!", "danger");
      modal.hide();
    }
  } catch (error) {
    console.error("Lỗi khi tạo mã QR:", error);
    showToast("Lỗi khi tạo mã QR!", "danger");
    modal.hide();
  }
}

function confirmVietQRPayment() {
  if (confirm("Xác nhận khách hàng đã thanh toán thành công?")) {
    // Đóng modal VietQR
    bootstrap.Modal.getInstance(document.getElementById("vietqrModal")).hide();

    // Hoàn tất giao dịch
    completeTransaction();
  }
}

// Hàm ẩn/hiện trường nhập tiền dựa trên phương thức thanh toán
function togglePaymentFields() {
  const cashPayment = document.getElementById("cashPayment");
  const cashPaymentFields = document.getElementById("cashPaymentFields");

  if (cashPayment.checked) {
    // Thanh toán tiền mặt - hiện trường nhập tiền
    cashPaymentFields.style.display = "block";
  } else {
    // Thanh toán VietQR - ẩn trường nhập tiền
    cashPaymentFields.style.display = "none";
  }
}

// Thêm hàm xử lý mã giảm giá
async function applyCoupon() {
  const code = document.getElementById("couponCode").value.trim();
  if (!code) return;
  // Tính tổng tiền hiện tại của giỏ hàng
  let cart = carts[activeOrder];
  if (!cart.items) cart.items = [];
  const total = cart.items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
  // Gọi API kiểm tra mã giảm giá, truyền cả tổng tiền
  const res = await fetch(
    `/api/coupons/validate?code=${encodeURIComponent(code)}&total=${total}`
  );
  const data = await res.json();
  if (data && data.valid) {
    appliedCoupon = data.couponId;
    discountAmount = data.discountAmount || 0;
    // Validate không cho âm
    if (total - discountAmount < 0) {
      showToast("Mã giảm giá vượt quá tổng tiền!", "danger");
      appliedCoupon = null;
      discountAmount = 0;
      document.getElementById("couponMessage").textContent =
        "Mã giảm giá vượt quá tổng tiền!";
      renderCart();
      return;
    }
    document.getElementById(
      "couponMessage"
    ).textContent = `Áp dụng thành công: Giảm ${discountAmount.toLocaleString()}đ`;
    renderCart(); // Cập nhật lại tổng tiền
  } else {
    appliedCoupon = null;
    discountAmount = 0;
    document.getElementById("couponMessage").textContent =
      data && data.message ? data.message : "Mã giảm giá không hợp lệ!";
  }
}

// ===== CÁC HÀM XỬ LÝ MODAL CHỌN KHÁCH HÀNG =====

// Mở modal chọn khách hàng
function openSelectCustomerModal() {
  const modalElement = document.getElementById("selectCustomerModal");

  // Kiểm tra xem modal đã mở chưa
  if (modalElement.classList.contains("show")) {
    return; // Modal đã mở rồi, không mở nữa
  }

  const modal = new bootstrap.Modal(modalElement);
  modal.show();
  loadAllCustomers();
}

// Tải tất cả khách hàng
async function loadAllCustomers() {
  const loadingDiv = document.getElementById("customerLoading");
  const tableDiv = document.getElementById("customerListTable");
  const noDataDiv = document.getElementById("noCustomerMessage");

  try {
    loadingDiv.style.display = "block";
    tableDiv.style.display = "none";
    noDataDiv.style.display = "none";

    const response = await fetch("/api/counter-sale/customers/all");
    const data = await response.json();

    if (data && Array.isArray(data)) {
      renderCustomerTable(data);
    } else {
      showNoCustomerMessage();
    }
  } catch (error) {
    console.error("Lỗi khi tải danh sách khách hàng:", error);
    showToast("Lỗi khi tải danh sách khách hàng!", "danger");
    showNoCustomerMessage();
  } finally {
    loadingDiv.style.display = "none";
  }
}

// Render bảng khách hàng
function renderCustomerTable(customers) {
  const tableBody = document.getElementById("customerListTable");
  const noDataDiv = document.getElementById("noCustomerMessage");

  if (!customers || customers.length === 0) {
    showNoCustomerMessage();
    return;
  }

  tableBody.innerHTML = customers
    .map((customer) => {
      const escapedName = (customer.name || "").replace(/'/g, "\\'");
      const escapedPhone = (
        customer.phone ||
        customer.phoneNumber ||
        ""
      ).replace(/'/g, "\\'");
      const escapedEmail = (customer.email || "").replace(/'/g, "\\'");

      return `
      <tr>
        <td><strong>#${customer.customerId || customer.id}</strong></td>
        <td>${customer.name || "N/A"}</td>
        <td>${customer.phone || customer.phoneNumber || "N/A"}</td>
        <td>${customer.email || "N/A"}</td>
        <td>
          <button class="btn btn-primary btn-sm" onclick="selectCustomerFromModal(${
            customer.customerId || customer.id
          }, '${escapedName}', '${escapedPhone}', '${escapedEmail}')">
            <i class="fas fa-check me-1"></i>Chọn
          </button>
        </td>
      </tr>
    `;
    })
    .join("");

  tableBody.style.display = "table-row-group";
  noDataDiv.style.display = "none";
}

// Hiển thị thông báo không có dữ liệu
function showNoCustomerMessage() {
  const tableBody = document.getElementById("customerListTable");
  const noDataDiv = document.getElementById("noCustomerMessage");

  tableBody.style.display = "none";
  noDataDiv.style.display = "block";
}

// Tìm kiếm khách hàng trong modal
async function searchCustomersInModal() {
  const searchTerm = document
    .getElementById("customerSearchModal")
    .value.trim();

  if (!searchTerm) {
    loadAllCustomers();
    return;
  }

  const loadingDiv = document.getElementById("customerLoading");
  const tableDiv = document.getElementById("customerListTable");
  const noDataDiv = document.getElementById("noCustomerMessage");

  try {
    loadingDiv.style.display = "block";
    tableDiv.style.display = "none";
    noDataDiv.style.display = "none";

    const response = await fetch(
      `/api/counter-sale/customers/search?query=${encodeURIComponent(
        searchTerm
      )}`
    );
    const data = await response.json();

    if (data && Array.isArray(data)) {
      renderCustomerTable(data);
    } else {
      showNoCustomerMessage();
    }
  } catch (error) {
    console.error("Lỗi khi tìm kiếm khách hàng:", error);
    showToast("Lỗi khi tìm kiếm khách hàng!", "danger");
    showNoCustomerMessage();
  } finally {
    loadingDiv.style.display = "none";
  }
}

// Chọn khách hàng từ modal
function selectCustomerFromModal(
  customerId,
  customerName,
  customerPhone,
  customerEmail
) {
  // Đóng modal
  const modal = bootstrap.Modal.getInstance(
    document.getElementById("selectCustomerModal")
  );
  modal.hide();

  // Đảm bảo radio button "Chọn khách hàng" được tick
  document.getElementById("selectCustomer").checked = true;

  // Cập nhật thông tin khách hàng
  selectedCustomer = {
    customerId: customerId,
    name: customerName,
    phoneNumber: customerPhone,
    email: customerEmail,
  };

  // Hiển thị thông tin khách hàng đã chọn
  const customerInfoBox = document.getElementById("customerInfoBox");
  customerInfoBox.innerHTML = `
    <div class="alert alert-info border-0">
      <div class="d-flex justify-content-between align-items-center">
        <div class="flex-grow-1">
          <div class="d-flex align-items-center gap-2 mb-1">
            <i class="fas fa-user-check text-primary"></i>
            <strong class="text-primary">Khách hàng đã chọn</strong>
          </div>
          <div class="row g-2">
            <div class="col-md-6">
              <small class="text-muted">ID:</small>
              <div class="fw-semibold">#${customerId}</div>
            </div>
            <div class="col-md-6">
              <small class="text-muted">Tên:</small>
              <div class="fw-semibold">${customerName}</div>
            </div>
            <div class="col-md-6">
              <small class="text-muted">SĐT:</small>
              <div class="fw-semibold">${customerPhone || "N/A"}</div>
            </div>
            <div class="col-md-6">
              <small class="text-muted">Email:</small>
              <div class="fw-semibold">${customerEmail || "N/A"}</div>
            </div>
          </div>
        </div>
        <div class="ms-3">
          <button class="btn btn-outline-secondary btn-sm" onclick="changeCustomer()">
            <i class="fas fa-edit me-1"></i>Thay đổi
          </button>
        </div>
      </div>
    </div>
  `;
  customerInfoBox.style.display = "block";

  // Ẩn phần tìm kiếm
  document.getElementById("customerSearchBox").style.display = "none";

  showToast(`Đã chọn khách hàng: ${customerName}`, "success");
}

// Load danh sách nhân viên
async function loadEmployees() {
  try {
    const response = await fetch('/api/employees?page=0&size=100');
    const data = await response.json();
    const employees = data.content || [];
    
    const selectElement = document.getElementById('createdBy');
    selectElement.innerHTML = '';
    
    employees.forEach(employee => {
      const option = document.createElement('option');
      option.value = employee.employeeId;
      option.textContent = employee.fullName;
      selectElement.appendChild(option);
    });
    
    // Load thông tin nhân viên hiện tại và set làm mặc định
    await loadCurrentEmployee();
  } catch (error) {
    console.error('Lỗi khi load danh sách nhân viên:', error);
    showToast('Lỗi khi load danh sách nhân viên!', 'danger');
  }
}

// Load thông tin nhân viên hiện tại
async function loadCurrentEmployee() {
  try {
    const response = await fetch('/api/employees/me');
    const currentEmployee = await response.json();
    
    if (currentEmployee && currentEmployee.employeeId) {
      const selectElement = document.getElementById('createdBy');
      selectElement.value = currentEmployee.employeeId;
      currentEmployeeId = currentEmployee.employeeId;
    }
  } catch (error) {
    console.error('Lỗi khi load thông tin nhân viên hiện tại:', error);
  }
}



// Khởi tạo trang khi load
document.addEventListener('DOMContentLoaded', function() {
  // Load danh sách nhân viên
  loadEmployees();
  
  // Load sản phẩm ban đầu
  loadProducts();
  
  // Set thời gian tạo
  setCreatedTime();
  
  // Khởi tạo các tab
  updateOrderTabs();
  updateOrderLimitMsg();
});