
let carts = [{}]; 
let activeOrder = 0;
let orderCount = 1;
const ORDER_LIMIT = 5;
let selectedCustomer = null;
let customerAddresses = [];

let currentEmployeeId = null;

let appliedCoupon = null;
let discountAmount = 0;

let html5QrcodeScanner = null;


let currentOrderData = null;

// Hàm format tiền tệ
function formatCurrency(amount) {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND'
  }).format(amount);
}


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


function resetCartAfterPayment() {
  
  carts[activeOrder] = {};
  carts[activeOrder]._initialized = true;

  
  document.getElementById("customerPayment").value = "";
  document.getElementById("couponCode").value = "";

  
  discountAmount = 0;
  appliedCoupon = null;
  selectedDiscount = null;

  
  selectedCustomer = null;

  
  document.getElementById("customerInfoBox").style.display = "none";
  document.getElementById("customerSearchBox").style.display = "none";
  document.getElementById("retailCustomer").checked = true;

  
  document.getElementById("cashPayment").checked = true;
  document.getElementById("cashPaymentFields").style.display = "block";

  
  const couponMessage = document.getElementById("couponMessage");
  if (couponMessage) {
    couponMessage.innerHTML = "";
  }
  
  // Reset phiếu giảm giá
  document.getElementById("couponDetails").style.display = "none";
  document.getElementById("selectedDiscount").style.display = "none";
  document.getElementById("couponCode").value = "";

  
  renderCart();
  calculateChange();

  
  setCreatedTime();

  }


async function checkStockBeforeOrder(cartItems) {
  
  for (const item of cartItems) {
    if (item.variantId) {
      try {
        const response = await fetch(
          `/api/counter-sale/orders/check-stock/${item.variantId}`
        );
        const result = await response.json();

        if (response.ok && result.data) {
          const stockInfo = result.data;
                                                          } else {
          console.error(
            `Lỗi khi kiểm tra tồn kho cho variant ${item.variantId}:`,
            result.message
          );
        }
      } catch (error) {
        console.error(
          `Lỗi khi kiểm tra tồn kho cho variant ${item.variantId}:`,
          error
        );
      }
    }
  }

  }


async function checkStockAfterOrder(items) {
  
  let stockUpdateSummary = [];

  for (const item of items) {
    if (item.productVariantId) {
      try {
        const response = await fetch(
          `/api/counter-sale/orders/check-stock/${item.productVariantId}`
        );
        const result = await response.json();

        if (response.ok && result.data) {
          const stockInfo = result.data;
                                                  
          
          const expectedStock = stockInfo.quantityInStock + item.quantity; 
          
          if (stockInfo.quantityInStock < expectedStock) {
                        stockUpdateSummary.push(
              `✅ ${stockInfo.productName} (SKU: ${stockInfo.sku}): -${item.quantity}`
            );
          } else {
                        stockUpdateSummary.push(
              `❌ ${stockInfo.productName} (SKU: ${stockInfo.sku}): Chưa trừ tồn kho`
            );
          }
        } else {
          console.error(
            `Lỗi khi kiểm tra tồn kho cho variant ${item.productVariantId}:`,
            result.message
          );
          stockUpdateSummary.push(
            `❌ Lỗi kiểm tra tồn kho cho variant ${item.productVariantId}`
          );
        }
      } catch (error) {
        console.error(
          `Lỗi khi kiểm tra tồn kho cho variant ${item.productVariantId}:`,
          error
        );
        stockUpdateSummary.push(
          `❌ Lỗi kiểm tra tồn kho cho variant ${item.productVariantId}`
        );
      }
    }
  }

  
  if (stockUpdateSummary.length > 0) {
    stockUpdateSummary.forEach((summary) => {
      console.log(summary);
    });
  }
  
  return stockUpdateSummary;
}


async function checkOrderItems(orderId) {
    
  try {
    const response = await fetch(`/api/counter-sale/orders/${orderId}/items`);
    const result = await response.json();

    if (response.ok && result.data) {
      const orderItems = result.data;
      
      for (const item of orderItems) {
        // Xử lý từng item nếu cần
        console.log('Order item:', item);
      }
    } else {
      console.error("Lỗi khi lấy OrderItems:", result.message);
    }
  } catch (error) {
    console.error("Lỗi khi kiểm tra OrderItems:", error);
  }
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


function checkProductStock(productId, size = null, color = null) {
  if (productVariants[productId]) {
    
    if (!size || !color) return 0;
    const variant = productVariants[productId].find(
      (v) => v.size === size && v.color === color
    );
    return variant ? variant.stock : 0;
  } else {
    
    return productStock[productId] || 0;
  }
}


function updateProductStock(productId, quantity, size = null, color = null) {
  if (productVariants[productId]) {
    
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
    
    if (productStock[productId] !== undefined) {
      productStock[productId] -= quantity;
      return true;
    }
    return false;
  }
}


function addToCart(item) {
  let cart = carts[activeOrder];
  if (!cart.items) cart.items = [];
  cart._initialized = true;

  
  let key = item.variantId
    ? `${item.productId}_${item.variantId}`
    : `${item.productId}`;

  
  let maxQty = item.quantityInStock || 99;
  
  if (maxQty <= 0) {
    showToast("Sản phẩm đã hết hàng!", "danger");
    return;
  }

  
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
      
      variantName:
        item.size && item.color
          ? item.size + " - " + item.color
          : item.variantName || "",
      
      sku: item.sku || "",
    });
  }
  renderCart();
}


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
    // Tìm biến thể để lấy SKU
    const variants = productVariants[productId];
    const selectedVariant = variants.find(v => v.size === size && v.color === color);
    const sku = selectedVariant ? selectedVariant.sku : "";
    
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
      sku: sku,
      productId: productId,
      variantId: selectedVariant ? selectedVariant.variantId : null
    });
  }
  renderCart();
  document.getElementById("variantModal").remove();
}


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


async function completeTransaction() {
  if (!carts[activeOrder].items || carts[activeOrder].items.length === 0) {
    showToast("Giỏ hàng trống!", "danger");
    return;
  }
  const cart = carts[activeOrder];
  
  
  const total = cart.items.reduce((sum, item) => {
    const itemPrice = parseFloat(item.price) || 0;
    const itemQuantity = parseInt(item.quantity) || 0;
    return sum + itemPrice * itemQuantity;
  }, 0);

  const discountAmountValue = parseFloat(discountAmount) || 0;
  const finalAmount = Math.max(0, total - discountAmountValue);

  
  if (finalAmount <= 0) {
    showToast("Tổng tiền phải lớn hơn 0!", "danger");
    return;
  }

  
  let paymentType = "COD"; 
  const paymentMethod = document.querySelector(
    'input[name="paymentMethod"]:checked'
  );
  if (paymentMethod) {
    if (paymentMethod.value === "bankTransfer") {
      paymentType = "VNPay"; 
    } else if (paymentMethod.value === "cash") {
      paymentType = "COD";
    }
  }

  
  let customerPayment = 0;
  let change = 0;

  if (paymentType === "COD") {
    
    customerPayment =
      parseFloat(document.getElementById("customerPayment").value) || 0;
    if (customerPayment < finalAmount) {
      showToast("Số tiền khách trả chưa đủ!", "danger");
      return;
    }
    change = customerPayment - finalAmount;
  } else {
    
    customerPayment = finalAmount;
    change = 0;
  }

  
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
    sku: item.sku || item.variantId || "", 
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
    couponId: selectedDiscount ? selectedDiscount.couponId : null,
    shippingFee: 0,
    note: "",
    orderType: "offline",
    customerPayment: customerPayment,
    change: change,
  };

  
  try {
    const res = await fetch("/api/counter-sale/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(orderData),
    });
    const result = await res.json();

    
    const orderResult = result.data || result;

    if (res.ok && orderResult && (orderResult.orderId || orderResult.id)) {
      
      await checkStockAfterOrder(items);

      
      if (orderResult.orderId) {
        await checkOrderItems(orderResult.orderId);
      }

      
      const customerInfo = selectedCustomer
        ? {
            customerId: selectedCustomer.customerId,
            name: selectedCustomer.name,
            phone: selectedCustomer.phoneNumber || selectedCustomer.phone,
            email: selectedCustomer.email,
          }
        : null;

      
      const createdBySelect = document.getElementById("createdBy");
      const selectedEmployeeId = createdBySelect.value;
      const selectedEmployeeName =
        createdBySelect.options[createdBySelect.selectedIndex]?.text || "---";

      
      resetCartAfterPayment();

      
      loadProducts("", null);

      
      const invoiceData = {
        ...orderData,
        ...orderResult,
        items,
        
        customer: customerInfo,
        
        employeeName: selectedEmployeeName,
        employeeId: selectedEmployeeId,
        payment: {
          ...orderData.payment,
          ...(orderResult.payment || {}),
          
          paymentType: orderData.payment.paymentType,
        },
      };

            showInvoice(invoiceData);
    } else {
      showToast(result.message || "Lỗi khi lưu hóa đơn!", "danger");
    }
  } catch (err) {
    console.error("Error creating order:", err);
    showToast("Lỗi khi gửi hóa đơn!", "danger");
  }
}


function showInvoice(order) {
      console.log(
    "Payment type:",
    order.payment ? order.payment.paymentType : "No payment data"
  );
  console.log(
    "Items with SKU:",
    order.items?.map((item) => ({
      productName: item.productName,
      sku: item.sku,
      variantName: item.variantName,
    }))
  );

  const now = new Date(order.createdAt || Date.now());
  const padDate = (n) => n.toString().padStart(2, "0");
  const dateStr = `${padDate(now.getDate())}/${padDate(
    now.getMonth() + 1
  )}/${now.getFullYear()} ${padDate(now.getHours())}:${padDate(
    now.getMinutes()
  )}`;

  
  let shippingInfo = "";

  
  if (order.customer) {
    shippingInfo = `
  <div><strong>Khách hàng:</strong> ${order.customer.name}</div>
`;
  } else if (order.shippingAddressId || order.shippingAddress) {
    if (order.shippingAddress) {
      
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

  
  const items = order.items || [];
  const itemRows =
    items.length > 0
      ? items
          .map((item) => {
            
            const sku = item.sku || item.productVariantId || "N/A";
            return `
  <tr>
    <td>
      <div>
        <div class="fw-semibold">${
          item.productName || "Sản phẩm không xác định"
        }</div>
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
          })
          .join("")
      : '<tr><td colspan="5" class="text-center">Không có sản phẩm</td></tr>';

  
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
    order.orderCode || (order.orderId || Date.now().toString().slice(-6))
  }</p>
  <p>Ngày: ${dateStr}</p>
  <p>Nhân viên: ${
    order.employeeName ||
    (() => {
      const employeeSelect = document.getElementById("createdBy");
      return (
        employeeSelect.options[employeeSelect.selectedIndex]?.text || "---"
      );
    })()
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

  
  currentOrderData = order;

  const modal = new bootstrap.Modal(document.getElementById("invoiceModal"));
  modal.show();
}


function getPaymentMethodDisplay(order) {
  
  if (order.payment && order.payment.paymentType) {
    const result =
      order.payment.paymentType.toUpperCase() === "VNPAY"
        ? "Chuyển khoản"
        : "Tiền mặt";
        return result;
  }

  
  if (order.paymentType) {
    return order.paymentType.toUpperCase() === "VNPAY"
      ? "Chuyển khoản"
      : "Tiền mặt";
  }

  
  const paymentMethod = document.getElementById("paymentMethod");
  if (paymentMethod) {
    return paymentMethod.value === "cash" ? "Tiền mặt" : "Chuyển khoản";
  }

    return "Tiền mặt"; 
}


function encodeVietnameseText(text) {
  if (!text) return "";

  
  
  return text
    .replace(/[\u0000-\u001F\u007F-\u009F]/g, "") 
    .replace(/\r\n/g, "\n") 
    .replace(/\r/g, "\n")
    .trim();
}


async function loadVietnameseFont() {
  try {
    
    return "times";
  } catch (error) {
    console.warn("Không thể load font Times, sử dụng helvetica:", error);
    return "helvetica";
  }
}


async function exportToPDFSafe() {
  try {
    
    const vietnameseFont = await loadVietnameseFont();

    
    exportToPDFWithFont(vietnameseFont);
  } catch (error) {
    console.warn("Lỗi xuất PDF từ DOM, thử phương pháp khác:", error);

    
    try {
      if (currentOrderData) {
        exportToPDFFromDataWithFont(currentOrderData, "times");
      } else {
        
        const modalContent = document.getElementById("invoiceModalContent");
        if (modalContent) {
          
          
          const employeeSelect = document.getElementById("createdBy");
          const employeeName =
            employeeSelect.options[employeeSelect.selectedIndex]?.text || "---";

          const orderData = {
          orderCode: Date.now().toString().slice(-6), 
            employeeName: employeeName,
            customer: null,
            items: [],
            payment: { paymentType: "cash" },
            finalAmount: 0,
          };

          
          const invoiceInfos = modalContent.querySelectorAll(".invoice-info");
          if (invoiceInfos.length > 0) {
            const generalInfo = invoiceInfos[0];
            const generalText = generalInfo.textContent;

            
            const orderCodeMatch = generalText.match(
              /Mã hóa đơn:\s*([^\n\r]+)/
            );
            if (orderCodeMatch) {
              orderData.orderCode = orderCodeMatch[1].trim();
              console.log(
                "Parsed order code in fallback:",
                orderData.orderCode
              );
            }

            
            const employeeMatch = generalText.match(/Nhân viên:\s*([^\n]+)/);
            if (employeeMatch) {
              orderData.employeeName = employeeMatch[1].trim();
            }

            
            if (invoiceInfos.length > 1) {
              const customerInfo = invoiceInfos[1];
              const customerText = customerInfo.textContent;
              if (customerText.includes("Khách hàng:")) {
                const customerName = customerText.match(
                  /Khách hàng:\s*([^\n]+)/
                );
                if (customerName) {
                  orderData.customer = { name: customerName[1].trim() };
                }
              }
            }
          }

          
          const table = modalContent.querySelector(".invoice-table table");
          if (table) {
            const rows = Array.from(table.querySelectorAll("tbody tr"));
            rows.forEach((row) => {
              const cells = Array.from(row.querySelectorAll("td"));
              if (cells.length >= 5) {
                const item = {
                  productName: cells[0].textContent.trim(),
                  sku: cells[1].textContent.trim(),
                  quantity: parseInt(cells[2].textContent.trim()) || 0,
                  price:
                    parseFloat(cells[3].textContent.replace(/[^\d]/g, "")) || 0,
                };
                orderData.items.push(item);
              }
            });
          }

          
          const paymentInfo = modalContent.querySelector(
            ".invoice-info:last-child"
          );
          if (paymentInfo) {
            const paymentText = paymentInfo.textContent;
            if (paymentText.includes("Chuyển khoản")) {
              orderData.payment.paymentType = "VNPAY";
            }

            const amountMatch = paymentText.match(/Khách trả:\s*([^\n]+)/);
            if (amountMatch) {
              orderData.finalAmount =
                parseFloat(amountMatch[1].replace(/[^\d]/g, "")) || 0;
            }
          }

          exportToPDFFromDataWithFont(orderData, "times");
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


function exportToPDFWithFont(fontName = "times") {
  try {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4",
      putOnlyUsedFonts: true,
      floatPrecision: 16,
    });
    const defaultFont = fontName;
    let y = 18;
    
    doc.setFontSize(22);
    doc.setFont(defaultFont, "bold");
    doc.text("TeeShirtVibe", 105, y, { align: "center" });
    y += 8;
    
    doc.setLineWidth(0.6);
    doc.line(15, y, 195, y);
    y += 6;
    
    doc.setFontSize(11);
    doc.setFont(defaultFont, "normal");
    doc.text("HOA DON BAN HANG", 15, y);
    y += 7;
    
    let orderCode = Date.now().toString().slice(-6);
    const modalContent = document.getElementById("invoiceModalContent");
    if (modalContent) {
      const generalInfo = modalContent.querySelector(".invoice-info");
      if (generalInfo) {
        const generalText = generalInfo.textContent;
        const orderCodeMatch = generalText.match(/Mã hóa đơn:\s*([^\n\r]+)/);
        if (orderCodeMatch) {
          orderCode = orderCodeMatch[1].trim();
        }
      }
    }
    doc.text(`Ma hoa don: ${convertVietnameseToASCII(orderCode)}`, 15, y);
    y += 7;
    
    const now = new Date();
    const padPDF = (n) => n.toString().padStart(2, "0");
    const dateStr = `${padPDF(now.getDate())}/${padPDF(now.getMonth() + 1)}/${now.getFullYear()} ${padPDF(now.getHours())}:${padPDF(now.getMinutes())}`;
    doc.text(`Ngay: ${dateStr}`, 15, y);
    y += 7;
    
    const employeeSelect = document.getElementById("createdBy");
    const selectedEmployeeName = employeeSelect?.options[employeeSelect.selectedIndex]?.text || "---";
    doc.text(`Nhan vien: ${convertVietnameseToASCII(selectedEmployeeName)}`, 15, y);
    y += 7;
    
    doc.setFont(defaultFont, "bold");
    doc.text("Thong tin khach hang:", 15, y);
    doc.setFont(defaultFont, "normal");
    y += 6;
    const shippingInfo = document.querySelectorAll(".invoice-info")[1];
    if (shippingInfo) {
      const shippingText = Array.from(shippingInfo.querySelectorAll("div, p")).map((p) => p.textContent.trim());
      shippingText.forEach((text) => {
        if (text.trim()) {
          const asciiText = convertVietnameseToASCII(text);
          doc.text(asciiText, 15, y);
          y += 6;
        }
      });
    }
    
    const invoiceTable = document.querySelector(".invoice-table table");
    if (invoiceTable) {
      const rows = Array.from(invoiceTable.querySelectorAll("tr")).map((tr) =>
        Array.from(tr.querySelectorAll("th,td")).map((td) => convertVietnameseToASCII(td.textContent.trim()))
      );
      if (rows.length > 1) {
        doc.autoTable({
          startY: y + 2,
          head: [rows[0]],
          body: rows.slice(1),
          theme: "grid",
          styles: {
            fontSize: 10,
            cellPadding: 2.5,
            font: defaultFont,
            fontStyle: "normal",
            valign: 'middle',
          },
          headStyles: {
            fillColor: [240, 240, 240],
            textColor: 20,
            fontStyle: "bold",
            font: defaultFont,
          },
          columnStyles: {
            0: { cellWidth: 60 },
            1: { cellWidth: 35 },
            2: { cellWidth: 15 },
            3: { cellWidth: 30 },
            4: { cellWidth: 30 },
          },
          tableLineColor: [220, 220, 220],
          tableLineWidth: 0.3,
        });
        y = doc.lastAutoTable.finalY + 2;
      }
    }
    
    const invoiceInfos = document.querySelectorAll(".invoice-info");
    if (invoiceInfos.length > 2) {
      const paymentInfo = invoiceInfos[invoiceInfos.length - 1];
      const paymentText = Array.from(paymentInfo.querySelectorAll("p")).map((p) => p.textContent.trim());
      paymentText.forEach((text) => {
        if (text.trim()) {
          let asciiText = convertVietnameseToASCII(text);
          
          if (asciiText.toLowerCase().includes("tong cong")) {
            doc.setFont(defaultFont, "bold");
            doc.text(asciiText, 160, y, { align: "right" });
            doc.setFont(defaultFont, "normal");
          } else {
            doc.text(asciiText, 160, y, { align: "right" });
          }
          y += 6;
        }
      });
    }
    
    y += 4;
    doc.setLineWidth(0.4);
    doc.line(15, y, 195, y);
    y += 8;
    
    const thankYou = document.querySelector(".invoice-footer");
    if (thankYou) {
      doc.setFontSize(12);
      doc.setFont(defaultFont, "bold");
      const thankText = Array.from(thankYou.querySelectorAll("p")).map((p) => p.textContent.trim());
      thankText.forEach((text, idx) => {
        if (text.trim()) {
          const asciiText = convertVietnameseToASCII(text);
          doc.text(asciiText, 105, y + idx * 7, { align: "center" });
        }
      });
    }
    
    doc.save(`hoadon_${Date.now()}.pdf`);
  } catch (error) {
    console.error("Loi xuat PDF:", error);
    showToast("Loi xuat PDF. Vui long thu lai.", "danger");
  }
}


function convertVietnameseToASCII(text) {
  if (!text) return "";

  const vietnameseMap = {
    à: "a",
    á: "a",
    ả: "a",
    ã: "a",
    ạ: "a",
    ă: "a",
    ằ: "a",
    ắ: "a",
    ẳ: "a",
    ẵ: "a",
    ặ: "a",
    â: "a",
    ầ: "a",
    ấ: "a",
    ẩ: "a",
    ẫ: "a",
    ậ: "a",
    è: "e",
    é: "e",
    ẻ: "e",
    ẽ: "e",
    ẹ: "e",
    ê: "e",
    ề: "e",
    ế: "e",
    ể: "e",
    ễ: "e",
    ệ: "e",
    ì: "i",
    í: "i",
    ỉ: "i",
    ĩ: "i",
    ị: "i",
    ò: "o",
    ó: "o",
    ỏ: "o",
    õ: "o",
    ọ: "o",
    ô: "o",
    ồ: "o",
    ố: "o",
    ổ: "o",
    ỗ: "o",
    ộ: "o",
    ơ: "o",
    ờ: "o",
    ớ: "o",
    ở: "o",
    ỡ: "o",
    ợ: "o",
    ù: "u",
    ú: "u",
    ủ: "u",
    ũ: "u",
    ụ: "u",
    ư: "u",
    ừ: "u",
    ứ: "u",
    ử: "u",
    ữ: "u",
    ự: "u",
    ỳ: "y",
    ý: "y",
    ỷ: "y",
    ỹ: "y",
    ỵ: "y",
    đ: "d",
    À: "A",
    Á: "A",
    Ả: "A",
    Ã: "A",
    Ạ: "A",
    Ă: "A",
    Ằ: "A",
    Ắ: "A",
    Ẳ: "A",
    Ẵ: "A",
    Ặ: "A",
    Â: "A",
    Ầ: "A",
    Ấ: "A",
    Ẩ: "A",
    Ẫ: "A",
    Ậ: "A",
    È: "E",
    É: "E",
    Ẻ: "E",
    Ẽ: "E",
    Ẹ: "E",
    Ê: "E",
    Ề: "E",
    Ế: "E",
    Ể: "E",
    Ễ: "E",
    Ệ: "E",
    Ì: "I",
    Í: "I",
    Ỉ: "I",
    Ĩ: "I",
    Ị: "I",
    Ò: "O",
    Ó: "O",
    Ỏ: "O",
    Õ: "O",
    Ọ: "O",
    Ô: "O",
    Ồ: "O",
    Ố: "O",
    Ổ: "O",
    Ỗ: "O",
    Ộ: "O",
    Ơ: "O",
    Ờ: "O",
    Ớ: "O",
    Ở: "O",
    Ỡ: "O",
    Ợ: "O",
    Ù: "U",
    Ú: "U",
    Ủ: "U",
    Ũ: "U",
    Ụ: "U",
    Ư: "U",
    Ừ: "U",
    Ứ: "U",
    Ử: "U",
    Ữ: "U",
    Ự: "U",
    Ỳ: "Y",
    Ý: "Y",
    Ỷ: "Y",
    Ỹ: "Y",
    Ỵ: "Y",
    Đ: "D",
  };

  return text.replace(
    /[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđÀÁẢÃẠĂẰẮẲẴẶÂẦẤẨẪẬÈÉẺẼẸÊỀẾỂỄỆÌÍỈĨỊÒÓỎÕỌÔỒỐỔỖỘƠỜỚỞỠỢÙÚỦŨỤƯỪỨỬỮỰỲÝỶỸỴĐ]/g,
    function (match) {
      return vietnameseMap[match] || match;
    }
  );
}


function exportToPDFFromDataWithFont(orderData, fontName = "times") {
  try {
    const { jsPDF } = window.jspdf;

    
    const doc = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4",
      putOnlyUsedFonts: true,
      floatPrecision: 16,
    });

    const defaultFont = fontName;

    
    doc.setFontSize(16);
    doc.setFont(defaultFont, "bold");
    doc.text("TeeShirtVibe", 105, 15, { align: "center" });

    
    doc.setFontSize(10);
    doc.setFont(defaultFont, "normal");
    let y = 25;
    doc.text("HOA DON BAN HANG", 14, y);
    y += 7;
    const finalOrderCode =
      orderData.orderCode || Date.now().toString().slice(-6);
    console.log(
      "Using order code in exportToPDFFromDataWithFont:",
      finalOrderCode
    );
    doc.text(`Ma hoa don: ${convertVietnameseToASCII(finalOrderCode)}`, 14, y);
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
    
    const employeeName = convertVietnameseToASCII(
      orderData.employeeName || "---"
    );
    doc.text(`Nhan vien: ${employeeName}`, 14, y);

    
    y += 10;
    doc.setFontSize(11);
    doc.setFont(defaultFont, "bold");
    doc.text("Thong tin khach hang:", 14, y);
    y += 7;
    doc.setFontSize(10);
    doc.setFont(defaultFont, "normal");

    if (orderData.customer) {
      const customerName = convertVietnameseToASCII(orderData.customer.name);
      doc.text(`Khach hang: ${customerName}`, 14, y);
      y += 7;
      doc.text(`SDT: ${orderData.customer.phoneNumber || "---"}`, 14, y);
      y += 7;
    } else {
      doc.text("Khach le", 14, y);
      y += 7;
    }

    
    if (orderData.items && orderData.items.length > 0) {
      const tableData = [["San pham", "SKU", "SL", "Don gia", "Thanh tien"]];

      orderData.items.forEach((item) => {
        const productName = convertVietnameseToASCII(
          item.productName || item.name || "San pham"
        );
        const sku = item.sku || item.productVariantId || "N/A";
        const quantity = item.quantity || 0;
        const price = item.price || 0;
        const subtotal = quantity * price;

        tableData.push([
          productName,
          sku,
          quantity.toString(),
          price.toLocaleString("vi-VN"),
          subtotal.toLocaleString("vi-VN"),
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
          fontStyle: "normal",
        },
        headStyles: {
          fillColor: [0, 0, 0],
          textColor: 255,
          fontStyle: "bold",
          font: defaultFont,
        },
        columnStyles: {
          0: { cellWidth: 60 },
          1: { cellWidth: 25 },
          2: { cellWidth: 15 },
          3: { cellWidth: 30 },
          4: { cellWidth: 30 },
        },
      });
      y = doc.lastAutoTable.finalY;
    }

    
    y += 10;
    doc.setFontSize(11);
    doc.setFont(defaultFont, "bold");
    doc.text("Thong tin thanh toan:", 14, y);
    y += 7;
    doc.setFontSize(10);
    doc.setFont(defaultFont, "normal");

    const paymentMethod =
      orderData.payment && orderData.payment.paymentType === "VNPAY"
        ? "Chuyen khoan"
        : "Tien mat";
    doc.text(`Phuong thuc: ${paymentMethod}`, 14, y);
    y += 7;
    doc.text(
      `Khach tra: ${(orderData.finalAmount || 0).toLocaleString("vi-VN")}`,
      14,
      y
    );
    y += 7;
    doc.text("Tien thoi: 0", 14, y);

    
    y += 15;
    doc.setFontSize(11);
    doc.setFont(defaultFont, "bold");
    doc.text("Cam on quy khach da mua hang!", 105, y, {
      align: "center",
    });
    y += 7;
    doc.text("Hen gap lai quy khach", 105, y, {
      align: "center",
    });

    
    doc.save(`hoadon_${Date.now()}.pdf`);
  } catch (error) {
    console.error("Lỗi xuất PDF từ dữ liệu:", error);
    showToast("Lỗi xuất PDF. Vui lòng thử lại.", "danger");
  }
}


function exportToPDFFromData(orderData) {
  
  exportToPDFFromDataWithFont(orderData, "times");
}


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


function showVariantModal(productId, name, price, category, image) {
  let modal = document.getElementById("variantModal");
  if (modal) modal.remove();
  modal = document.createElement("div");
  modal.id = "variantModal";
  const variants = productVariants[productId];
  
  const sizes = [...new Set(variants.map((v) => v.size))];
  const colors = [...new Set(variants.map((v) => v.color))];
  modal.innerHTML = `
  <div style="position:fixed;top:0;left:0;width:100vw;height:100vh;background:rgba(0,0,0,0.3);z-index:20000;display:flex;align-items:center;justify-content:center;">
      <div style="background:#fff;padding:28px 24px 20px 24px;border-radius:14px;min-width:320px;box-shadow:0 4px 24px rgba(0,0,0,0.12);position:relative;max-width:95vw;">
          <div style="position:absolute;top:10px;right:16px;cursor:pointer;font-size:1.5rem;opacity:0.7;" onclick="document.getElementById('variantModal').remove()">&times;</div>
          <h5 class="mb-3 text-center">Chọn size, màu cho sản phẩm</h5>
          <div class="mb-2"><strong>${name}</strong></div>
          <div class="mb-2 text-muted small">SKU: ${variants[0]?.sku || "N/A"}</div>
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

    
    const itemKey = item.variantId
      ? `${item.productId}_${item.variantId}`
      : `${item.productId}`;

    cartItems.innerHTML += `
          <tr>
              <td>
                  <div class="d-flex align-items-center">
                  <img src="${
                    item.imageUrl || item.productImageUrl || "https://via.placeholder.com/40"
                  }" alt="img" style="width:40px;height:40px;object-fit:cover;border-radius:6px;margin-right:8px;">
                      <div>
                          <div class="fw-semibold">${item.name}</div>
                          ${
                            item.variantName
                              ? `<small class="text-muted">${item.variantName}</small>`
                              : ""
                          }
                      </div>
                  </div>
              </td>
              <td>
                  <span class="badge bg-secondary">${
                    item.sku || item.variantId || "N/A"
                  }</span>
              </td>
              <td>
                  <div class="d-flex align-items-center justify-content-center">
                  <button class="btn btn-sm btn-outline-secondary" onclick='updateQuantity("${itemKey}", -1)'>-</button>
                      <span class="mx-2 fw-bold">${item.quantity}</span>
                  <button class="btn btn-sm btn-outline-secondary" onclick='updateQuantity("${itemKey}", 1)'>+</button>
                  </div>
              </td>
              <td class="text-end fw-semibold">${item.price.toLocaleString(
                "vi-VN"
              )}đ</td>
              <td class="text-end fw-bold text-primary">${subtotal.toLocaleString(
                "vi-VN"
              )}đ</td>
              <td class="text-center">
                  <button class="btn btn-sm btn-outline-danger" onclick="removeFromCart('${itemKey}')" title="Xóa sản phẩm">
                      <i class="fas fa-trash"></i>
                  </button>
              </td>
          </tr>
      `;
  });
  
  // Cập nhật tổng tiền sử dụng hàm updateTotal
  updateTotal();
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
  
  const finalTotal =
    total - (typeof discountAmount === "number" ? discountAmount : 0);
  const change = customerPayment - finalTotal;
  document.getElementById("changeAmount").textContent =
    change >= 0 ? change.toLocaleString("vi-VN") + "đ" : "Chưa đủ tiền";
}


function clearCart() {
  if (confirm("Bạn có chắc chắn muốn xóa tất cả sản phẩm trong giỏ hàng?")) {
    
    resetCartAfterPayment();
  }
}
function openQRScanModal() {
  const modal = new bootstrap.Modal(document.getElementById("qrScanModal"));
  modal.show();

  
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
  
  try {
    
    try {
      const productData = JSON.parse(decodedText);
      if (productData.id && productData.name && productData.price) {
        
        if (productVariants[productData.id]) {
          showVariantModal(
            productData.id,
            productData.name,
            productData.price,
            productData.category,
            productData.image
          );
        } else {
          
          addToCart(productData);
        }
        
        bootstrap.Modal.getInstance(
          document.getElementById("qrScanModal")
        ).hide();
        return;
      }
    } catch (jsonError) {
      
    }

    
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


async function processQRCodeText(qrText) {
  try {
    
    const lines = qrText.split("\n");
    const qrData = {};

    lines.forEach((line) => {
      const [key, value] = line.split(":");
      if (key && value) {
        qrData[key.trim()] = value.trim();
      }
    });

    
    if (qrData.TVS_VARIANT && qrData.SKU && qrData.BARCODE) {
      const variantId = qrData.TVS_VARIANT;

      
      const variant = await findVariantById(variantId);

      if (variant) {
        
        if (variant.quantityInStock <= 0) {
          showToast(
            `Sản phẩm ${variant.productName} (${variant.sku}) đã hết hàng!`,
            "warning"
          );
          return;
        }

        
        addVariantToCart(variant);

        
        bootstrap.Modal.getInstance(
          document.getElementById("qrScanModal")
        ).hide();
      } else {
        showToast("Không tìm thấy biến thể sản phẩm!", "danger");
      }
    } else {
      showToast("Mã QR không hợp lệ!", "danger");
    }
  } catch (error) {
    console.error("Lỗi xử lý QR code text:", error);
  }
}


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


function addVariantToCart(variant) {
  const cart = carts[activeOrder];
  if (!cart.items) cart.items = [];

  
  const existingItem = cart.items.find(
    (item) => item.variantId === variant.variantId
  );

  if (existingItem) {
    
    existingItem.quantity += 1;
  } else {
    
    cart.items.push({
      productId: variant.variantId, 
      variantId: variant.variantId,
      name: `${variant.productName} (${variant.colorName} - ${variant.sizeName})`,
      price: variant.price,
      quantity: 1,
      sku: variant.sku,
      barcode: variant.barcode,
      color: variant.colorName,
      size: variant.sizeName,
      quantityInStock: variant.quantityInStock,
      imageUrl: variant.images && variant.images.length > 0 ? variant.images[0].imageUrl : 
                (variant.productImages && variant.productImages.length > 0 ? variant.productImages[0].imageUrl : "https://via.placeholder.com/40"),
      type: "variant",
    });
  }

  renderCart();
}
function onScanFailure(error) {
  
  console.warn(`Lỗi quét QR: ${error}`);
}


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


async function loadCategories() {
  const res = await fetch("/api/counter-sale/products/categories");
  const categories = await res.json();
  const select = document.getElementById("filterCategory");
  select.innerHTML = '<option value="">Tất cả danh mục</option>';
  categories.forEach((cat) => {
    select.innerHTML += `<option value="${cat.categoryId}">${cat.name}</option>`;
  });
}


window.addEventListener("DOMContentLoaded", async () => {
  updateOrderTabs();
  renderCart();
  updateOrderLimitMsg();
  setCreatedTime();
  loadProducts("", null);
  loadCategories(); 
  loadEmployees(); 
  loadCurrentEmployee(); 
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


let productVariants = {};

function renderProductList(products) {
  const productList = document.getElementById("productList");
  productList.innerHTML = "";
  
  productVariants = {};

  
  let outOfStockCount = 0;

  products.forEach((product) => {
    if (product.variants && Array.isArray(product.variants)) {
      productVariants[product.productId] = product.variants;
    }
    let productQuantity = 0;
    let minDiscountPrice = null;
    let hasDiscount = false;
    let minPrice = product.basePrice;
    let maxPrice = product.basePrice;

    if (product.variants && Array.isArray(product.variants)) {
      product.variants.forEach((variant) => {
        productQuantity += variant.quantityInStock;
        
        // Tìm giá thấp nhất và cao nhất
        if (variant.price < minPrice) {
          minPrice = variant.price;
        }
        if (variant.price > maxPrice) {
          maxPrice = variant.price;
        }
        
        // Kiểm tra giá khuyến mãi
        if (variant.discountPrice && variant.discountPrice < variant.price) {
          hasDiscount = true;
          if (
            minDiscountPrice === null ||
            variant.discountPrice < minDiscountPrice
          ) {
            minDiscountPrice = variant.discountPrice;
          }
        }
      });
    }

    
    const isOutOfStock = productQuantity <= 0;
    if (isOutOfStock) {
      outOfStockCount++;
    }

    
    const productHtml = `
      <div class="product-row ${isOutOfStock ? "out-of-stock-product" : ""}" 
           onclick="${
             isOutOfStock
               ? "return false;"
               : `onProductClick('${product.productId}')`
           }"
           style="${isOutOfStock ? "opacity: 0.6; cursor: not-allowed;" : ""}">
        <img src="${
          (product.images && product.images[0] && product.images[0].imageUrl) ||
          "/images/product-03.jpg"
        }" 
             class="product-image" alt="${product.name}" />
        <div class="product-info">
          <h6 class="product-name">${product.name}</h6>
          <div class="product-price">
            ${
              hasDiscount
                ? `<div class="price-container">
                     <div class="price-main">
                       <span class="discount-price">Từ ${formatCurrency(minDiscountPrice)}</span>
                       <span class="discount-badge">Giảm giá</span>
                     </div>
                     <div class="price-original">
                       <span class="original-price">Giá gốc: ${formatCurrency(minPrice)} - ${formatCurrency(maxPrice)}</span>
                     </div>
                   </div>`
                : minPrice !== maxPrice
                ? `<div class="price-container">
                     <span class="price-range">${formatCurrency(minPrice)} - ${formatCurrency(maxPrice)}</span>
                   </div>`
                : `<div class="price-container">
                     <span class="regular-price">${formatCurrency(minPrice)}</span>
                   </div>`
            }
          </div>
          <div class="product-stock ${
            isOutOfStock ? "text-danger fw-bold" : ""
          }">
            <div class="stock-info">
              <span class="stock-quantity">Tổng tồn kho: ${productQuantity || 0}</span>
              ${
                product.variants && product.variants.length > 1
                  ? `<span class="variant-count">(${product.variants.length} biến thể)</span>`
                  : ""
              }
            </div>
            ${
              isOutOfStock ? "<span class='out-of-stock-text'>(Hết hàng)</span>" : ""
            }
          </div>
        </div>
        <div class="product-actions">
          <button class="add-to-cart-btn ${isOutOfStock ? "disabled" : ""}" 
                  onclick="event.stopPropagation(); ${
                    isOutOfStock
                      ? 'showToast("Sản phẩm đã hết hàng!", "warning");'
                      : `onProductClick('${product.productId}')`
                  }"
                  ${isOutOfStock ? "disabled" : ""}>
            <i class="fas fa-plus me-1"></i>${
              isOutOfStock ? "Hết hàng" : "Thêm vào giỏ"
            }
          </button>
  </div>
</div>
`;

    productList.innerHTML += productHtml;
  });

  
  if (products.length > 0 && outOfStockCount === products.length) {
    productList.innerHTML += `
      <div class="alert alert-warning text-center mt-3">
        <i class="fas fa-exclamation-triangle me-2"></i>
        Tất cả sản phẩm trong danh sách này đều đã hết hàng!
      </div>
    `;
  }
}


async function onProductClick(productId) {
  const res = await fetch(`/api/counter-sale/products/${productId}`);
  const product = await res.json();

  if (product.variants && product.variants.length > 0) {
    
    const hasAvailableStock = product.variants.some(
      (variant) => variant.quantityInStock > 0
    );

    if (!hasAvailableStock) {
      return;
    }

    showVariantModal(product);
  } else {
    
    if (product.quantityInStock <= 0) {
      return;
    }

    
    addToCart({
      productId: product.productId,
      name: product.name,
      price: product.basePrice,
      quantityInStock: product.quantityInStock || 99,
      imageUrl:
        (product.images && product.images[0] && product.images[0].imageUrl) ||
        "",
      sku: product.sku || "",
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
                .map((variant) => {
                  const isOutOfStock = variant.quantityInStock <= 0;
                  return `
                <div class="col-md-6 mb-3">
                  <input type="radio" class="variant-radio" name="variantRadio" id="variant${
                    variant.variantId
                  }" value="${variant.variantId}" ${
                    isOutOfStock ? "disabled" : ""
                  }>
                  <label class="variant-option border ${
                    isOutOfStock ? "out-of-stock" : ""
                  }" for="variant${variant.variantId}" ${
                    isOutOfStock
                      ? 'style="opacity: 0.6; cursor: not-allowed;"'
                      : ""
                  }>
                    <div class="checkmark">✓</div>
                    <img src="${
                      variant.images.length > 0
                        ? variant.images[0].imageUrl
                        : (product.images && product.images.length > 0 ? product.images[0].imageUrl : '/images/no-image.png')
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
                      <div class="text-${
                        isOutOfStock ? "danger" : "secondary"
                      } fw-bold">
                        Tồn kho: ${variant.quantityInStock} ${
                    isOutOfStock ? "(Hết hàng)" : ""
                  }
                      </div>
                    </div>
                  </label>
                </div>
              `;
                })
                .join("")}
            </div>
          </div>
        </div>
        <div class='modal-footer'>
          <button type='button' class='btn btn-secondary' data-bs-dismiss='modal'>Hủy</button>
          <button type='button' class='btn btn-primary' onclick='confirmVariantAddToCart(${JSON.stringify(
            product
          )}, "${modalId}")'>Thêm vào giỏ</button>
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

function confirmVariantAddToCart(product, modalId) {
  const checked = document.querySelector('input[name="variantRadio"]:checked');
  if (!checked) {
    alert("Vui lòng chọn biến thể!");
    return;
  }
  const variantId = checked.value;
  const variant = product.variants.find((v) => v.variantId == variantId);

  
  if (variant.quantityInStock <= 0) {
    showToast("Biến thể này đã hết hàng!", "danger");
    return;
  }

  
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
    document.getElementById(modalId)
  );
  
  modal.hide();
}


async function autoCompleteCustomer() {
  const keyword = document.getElementById("customerSearchInput").value.trim();
  const listBox = document.getElementById("customerAutoCompleteList");
  if (!keyword) {
    listBox.innerHTML = "";
    return;
  }
  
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
  
  document.getElementById("selectCustomer").checked = true;

  selectedCustomer = cus;
  
  document.getElementById("customerSearchBox").style.display = "none";
  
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

  
  if (isSelect) {
    openSelectCustomerModal();
  } else {
    
  }
}


function showAddCustomerModal() {
  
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


function showRegisterCustomerModal() {
  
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
      bootstrap.Modal.getInstance(
        document.getElementById("registerCustomerModal")
      ).hide();
      form.reset();

      
      selectCustomerUI(result.data);

      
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
      bootstrap.Modal.getInstance(
        document.getElementById("addCustomerModal")
      ).hide();
      form.reset();

      
      selectCustomerUI(result.data);

      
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
    
    showVietQRModal();
  } else {
    
    if (confirm("Bạn có chắc chắn muốn thanh toán hóa đơn này không?")) {
      completeTransaction();
    }
  }
}


async function showVietQRModal() {
  const modal = new bootstrap.Modal(document.getElementById("vietqrModal"));
  modal.show();

  
  const currentCart = carts[activeOrder];
  if (!currentCart || !currentCart.items || currentCart.items.length === 0) {
    showToast("Giỏ hàng trống!", "warning");
    modal.hide();
    return;
  }

  // Tính tổng tiền cuối cùng sau khi áp dụng mã giảm giá
  const subtotal = currentCart.items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
  const finalAmount = Math.max(0, subtotal - discountAmount);
  const orderInfo = `Thanh toan don hang #${activeOrder}`;

  try {
    
    const response = await fetch("/api/vietqr/generate-qr", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: finalAmount, // Sử dụng tổng tiền cuối cùng thay vì tạm tính
        orderInfo: orderInfo,
      }),
    });

    const data = await response.json();

    if (data.qrCodeUrl) {
      
      document.getElementById("vietqrContent").innerHTML = `
        <div class="mb-3">
          <img src="${data.qrCodeUrl}" alt="VietQR Code" style="max-width: 300px; width: 100%;" />
        </div>
        <p class="text-muted small">Quét mã QR bằng ứng dụng ngân hàng để thanh toán</p>
      `;

      
      document.getElementById("accountNo").textContent = data.accountNo;
      document.getElementById("accountName").textContent = data.accountName;
      document.getElementById("bankName").textContent =
        data.bankName || "MB Bank";
      // Hiển thị số tiền cuối cùng sau khi áp dụng mã giảm giá
      document.getElementById("qrAmount").textContent =
        finalAmount.toLocaleString() + " VNĐ";


      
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
    
    bootstrap.Modal.getInstance(document.getElementById("vietqrModal")).hide();

    
    completeTransaction();
  }
}


function togglePaymentFields() {
  const cashPayment = document.getElementById("cashPayment");
  const cashPaymentFields = document.getElementById("cashPaymentFields");

  if (cashPayment.checked) {
    
    cashPaymentFields.style.display = "block";
  } else {
    
    cashPaymentFields.style.display = "none";
  }
}


async function applyCoupon() {
  const code = document.getElementById("couponCode").value.trim();
  if (!code) return;
  
  let cart = carts[activeOrder];
  if (!cart.items) cart.items = [];
  const total = cart.items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
  
  const res = await fetch(
    `/api/coupons/validate?code=${encodeURIComponent(code)}&total=${total}`
  );
  const data = await res.json();
  if (data && data.valid) {
    appliedCoupon = data.couponId;
    discountAmount = data.discountAmount || 0;
    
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
    renderCart(); 
  } else {
    appliedCoupon = null;
    discountAmount = 0;
    document.getElementById("couponMessage").textContent =
      data && data.message ? data.message : "Mã giảm giá không hợp lệ!";
  }
}




function openSelectCustomerModal() {
  const modalElement = document.getElementById("selectCustomerModal");

  
  if (modalElement.classList.contains("show")) {
    return; 
  }

  const modal = new bootstrap.Modal(modalElement);
  modal.show();
  loadAllCustomers();
}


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
    showNoCustomerMessage();
  } finally {
    loadingDiv.style.display = "none";
  }
}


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


function showNoCustomerMessage() {
  const tableBody = document.getElementById("customerListTable");
  const noDataDiv = document.getElementById("noCustomerMessage");

  tableBody.style.display = "none";
  noDataDiv.style.display = "block";
}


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
    showNoCustomerMessage();
  } finally {
    loadingDiv.style.display = "none";
  }
}


function selectCustomerFromModal(
  customerId,
  customerName,
  customerPhone,
  customerEmail
) {
  
  const modal = bootstrap.Modal.getInstance(
    document.getElementById("selectCustomerModal")
  );
  modal.hide();

  
  document.getElementById("selectCustomer").checked = true;

  
  selectedCustomer = {
    customerId: customerId,
    name: customerName,
    phoneNumber: customerPhone,
    email: customerEmail,
  };

  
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

  
  document.getElementById("customerSearchBox").style.display = "none";
}


async function loadEmployees() {
  try {
    const response = await fetch("/api/employees?page=0&size=100");
    const data = await response.json();
    const employees = data.content || [];

    const selectElement = document.getElementById("createdBy");
    selectElement.innerHTML = "";

    employees.forEach((employee) => {
      const option = document.createElement("option");
      option.value = employee.employeeId;
      option.textContent = employee.fullName;
      selectElement.appendChild(option);
    });

    
    await loadCurrentEmployee();
  } catch (error) {
    console.error("Lỗi khi load danh sách nhân viên:", error);
  }
}


async function loadCurrentEmployee() {
  try {
    const response = await fetch("/api/employees/me");
    const currentEmployee = await response.json();

    if (currentEmployee && currentEmployee.employeeId) {
      const selectElement = document.getElementById("createdBy");
      selectElement.value = currentEmployee.employeeId;
      currentEmployeeId = currentEmployee.employeeId;
    }
  } catch (error) {
    console.error("Lỗi khi load thông tin nhân viên hiện tại:", error);
  }
}


document.addEventListener("DOMContentLoaded", function () {
  
  loadEmployees();

  
  loadProducts();

  
  setCreatedTime();

  
  updateOrderTabs();
  updateOrderLimitMsg();
});


function testVietnamesePDF() {
  try {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4",
      putOnlyUsedFonts: true,
      floatPrecision: 16,
    });

    
    const testTexts = [
      "HOA DON BAN HANG",
      "Thong tin khach hang",
      "San pham",
      "Don gia",
      "Thanh tien",
      "Cam on quy khach da mua hang!",
    ];

    let y = 20;
    doc.setFontSize(12);
    doc.setFont("times", "normal");

    testTexts.forEach((text, index) => {
      doc.text(`${index + 1}. ${text}`, 20, y);
      y += 10;
    });

    
    doc.save("test_vietnamese_font.pdf");
        return true;
  } catch (error) {
    console.error("Lỗi test PDF:", error);
    return false;
  }
}

// ===== CHỨC NĂNG PHIẾU GIẢM GIÁ =====

let selectedDiscount = null;

// Debounce function để tránh gọi API quá nhiều
function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

// Kiểm tra phiếu giảm giá khi nhập
const debouncedPreviewCoupon = debounce(async function(code) {
  if (code.trim().length > 0) {
    await previewCouponValidation(code);
  } else {
    document.getElementById("couponDetails").style.display = "none";
    document.getElementById("couponMessage").textContent = "";
  }
}, 500);

// Preview validation của phiếu giảm giá
async function previewCouponValidation(code) {
  try {
    const currentCart = carts[activeOrder];
    if (!currentCart || !currentCart.items || currentCart.items.length === 0) {
      return;
    }
    
    const subtotal = currentCart.items.reduce(
      (sum, item) => sum + (item.price * item.quantity),
      0
    );
    
    const response = await fetch(
      `/api/cart/coupons/validate?code=${code}&totalAmount=${subtotal}`,
      {
        method: "GET",
      }
    );
    const data = await response.json();
    
    if (data.status === "ok") {
      // Hiển thị chi tiết phiếu giảm giá
      let detailsText = `✅ Mã giảm giá hợp lệ!<br>`;
      detailsText += `📋 Mô tả: ${data.data.description || 'Không có mô tả'}<br>`;
      detailsText += `💰 Giảm giá: ${data.data.percentage}%<br>`;
      
      if (data.data.maxDiscountAmount) {
        const maxDiscount = data.data.maxDiscountAmount;
        const calculatedDiscount = data.data.calculatedDiscount;
        const isMaxApplied = data.data.isMaxDiscountApplied;
        
        detailsText += `🎯 Giảm tối đa: ${maxDiscount.toLocaleString()} VNĐ<br>`;
        detailsText += `📊 Giảm tính toán: ${calculatedDiscount.toLocaleString()} VNĐ<br>`;
        
        if (isMaxApplied) {
          detailsText += `⚠️ Đã áp dụng giảm giá tối đa!<br>`;
        } else {
          detailsText += `💡 Chưa đạt giảm giá tối đa<br>`;
        }
      }
      
      detailsText += `💸 Tiết kiệm thực tế: ${data.data.discountAmount.toLocaleString()} VNĐ`;
      
      document.getElementById("couponDetails").innerHTML = detailsText;
      document.getElementById("couponDetails").style.display = "block";
      document.getElementById("couponMessage").textContent = "";
    } else {
      document.getElementById("couponMessage").textContent =
        data.message || "Mã giảm giá không hợp lệ";
      document.getElementById("couponDetails").style.display = "none";
    }
  } catch (error) {
    console.error("Lỗi khi kiểm tra phiếu giảm giá:", error);
    document.getElementById("couponDetails").style.display = "none";
  }
}

// Áp dụng phiếu giảm giá
async function applyCoupon() {
  const code = document.getElementById("couponCode").value.trim();
  if (!code) {
    showToast("Vui lòng nhập mã giảm giá", "danger");
    return;
  }
  
  const currentCart = carts[activeOrder];
  if (!currentCart || !currentCart.items || currentCart.items.length === 0) {
    showToast("Vui lòng thêm sản phẩm vào giỏ hàng trước khi áp dụng mã giảm giá", "danger");
    return;
  }
  
  try {
    const subtotal = currentCart.items.reduce(
      (sum, item) => sum + (item.price * item.quantity),
      0
    );
    
    const response = await fetch(
      `/api/cart/coupons/validate?code=${code}&totalAmount=${subtotal}`,
      {
        method: "GET",
      }
    );
    const data = await response.json();

    if (data.status === "ok") {
      selectedDiscount = {
        code: data.data.code,
        couponId: data.data.couponId,
        description: data.data.description,
      };
      discountAmount = data.data.discountAmount;
      
      // Hiển thị thông tin phiếu giảm giá đã chọn
      let discountText = `Đã chọn: ${selectedDiscount.code} (-${discountAmount.toLocaleString()} VNĐ)`;
      
      if (data.data.maxDiscountAmount) {
        const maxDiscount = data.data.maxDiscountAmount;
        const calculatedDiscount = data.data.calculatedDiscount;
        const isMaxApplied = data.data.isMaxDiscountApplied;
        
        if (isMaxApplied) {
          discountText += ` [Giảm tối đa: ${maxDiscount.toLocaleString()} VNĐ]`;
        } else {
          discountText += ` [Giảm tối đa: ${maxDiscount.toLocaleString()} VNĐ - Chưa đạt]`;
        }
      }
      
      document.getElementById("discountText").textContent = discountText;
      document.getElementById("selectedDiscount").style.display = "block";
      document.getElementById("couponMessage").textContent = "";
      document.getElementById("couponDetails").style.display = "none";
      
      // Xóa input
      document.getElementById("couponCode").value = "";
      
      // Cập nhật tổng tiền
      updateTotal();
      
      showToast("Áp dụng mã giảm giá thành công!", "success");
    } else {
      document.getElementById("couponMessage").textContent =
        data.message || "Mã giảm giá không hợp lệ";
      document.getElementById("couponDetails").style.display = "none";
      showToast("Mã giảm giá không hợp lệ", "danger");
    }
  } catch (error) {
    console.error("Lỗi khi áp dụng mã giảm giá:", error);
    showToast("Có lỗi xảy ra khi áp dụng mã giảm giá", "danger");
  }
}

// Xóa phiếu giảm giá
function removeCoupon() {
  selectedDiscount = null;
  discountAmount = 0;
  document.getElementById("selectedDiscount").style.display = "none";
  document.getElementById("couponCode").value = "";
  document.getElementById("couponMessage").textContent = "";
  document.getElementById("couponDetails").style.display = "none";
  
  // Cập nhật tổng tiền
  updateTotal();
  
  showToast("Đã xóa mã giảm giá", "info");
}

// Cập nhật hàm updateTotal để tính cả phiếu giảm giá
function updateTotal() {
  const currentCart = carts[activeOrder];
  if (!currentCart || !currentCart.items) return;
  
  let subtotal = 0;
  currentCart.items.forEach(item => {
    subtotal += item.price * item.quantity;
  });
  
  // Áp dụng giảm giá nếu có
  const finalAmount = Math.max(0, subtotal - discountAmount);
  
  document.getElementById("subtotal").textContent = formatCurrency(subtotal);
  document.getElementById("total").textContent = formatCurrency(finalAmount);
  
  // Hiển thị thông tin giảm giá nếu có
  if (selectedDiscount) {
    document.getElementById("discountInfo").style.display = "block";
    document.getElementById("discountAmount").textContent = formatCurrency(discountAmount);
  } else {
    document.getElementById("discountInfo").style.display = "none";
  }
}
