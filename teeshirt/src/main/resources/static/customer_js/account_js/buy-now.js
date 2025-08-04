// Biến toàn cục cho trang mua ngay
let buyNowProduct = null;
let customerAddresses = [];
let tempAddress = null;

// Lấy thông tin sản phẩm từ URL parameters
function getProductFromUrl() {
  const urlParams = new URLSearchParams(window.location.search);
  const variantId = urlParams.get('variantId');
  const quantity = parseInt(urlParams.get('quantity')) || 1;
  
  if (!variantId) {
    alert('Không tìm thấy thông tin sản phẩm!');
    return null;
  }
  return { variantId: parseInt(variantId), quantity: quantity };
}

// Load thông tin sản phẩm
async function loadProductInfo() {
  const productInfo = getProductFromUrl();
  if (!productInfo) return;

  try {
    const response = await fetch(`/api/product/variant/${productInfo.variantId}`);
    const data = await response.json();
    
    if (data.status === 'ok' && data.data) {
      const variant = data.data.variant;
      const product = data.data.product;
      
      buyNowProduct = {
        variantId: variant.id,
        productId: product.id,
        productName: product.name,
        sku: variant.sku,
        price: variant.price,
        quantity: Math.min(productInfo.quantity, variant.quantityInStock),
        quantityInStock: variant.quantityInStock,
        size: variant.size.name,
        color: variant.color.name,
        imageUrl: product.images && product.images.length > 0 ? product.images[0].imageUrl : '/images/product-03.jpg'
      };

      renderProductInfo();
      updateSummary();
    } else {
      alert('Không thể tải thông tin sản phẩm!');
    }
  } catch (error) {
    console.error('Error loading product:', error);
    alert('Có lỗi xảy ra khi tải thông tin sản phẩm!');
  }
}

// Render thông tin sản phẩm
function renderProductInfo() {
  if (!buyNowProduct) return;

  document.getElementById('productImage').src = buyNowProduct.imageUrl;
  document.getElementById('productName').textContent = buyNowProduct.productName;
  document.getElementById('productSku').textContent = buyNowProduct.sku;
  document.getElementById('productSize').textContent = buyNowProduct.size;
  document.getElementById('productColor').textContent = buyNowProduct.color;
  document.getElementById('productPrice').textContent = buyNowProduct.price.toLocaleString() + ' VND';
  document.getElementById('quantityInput').value = buyNowProduct.quantity;
  document.getElementById('stockQuantity').textContent = buyNowProduct.quantityInStock;
  updateTotalPrice();
}

// Cập nhật tổng tiền
function updateTotalPrice() {
  if (!buyNowProduct) return;
  const total = buyNowProduct.price * buyNowProduct.quantity;
  document.getElementById('totalPrice').textContent = total.toLocaleString() + ' VND';
}

// Thay đổi số lượng
function changeQuantity(delta) {
  if (!buyNowProduct) return;

  const newQuantity = buyNowProduct.quantity + delta;
  
  if (newQuantity > buyNowProduct.quantityInStock) {
    alert('Không thể vượt quá tồn kho!');
    return;
  }
  
  if (newQuantity < 1) {
    alert('Số lượng tối thiểu là 1!');
    return;
  }

  buyNowProduct.quantity = newQuantity;
  document.getElementById('quantityInput').value = newQuantity;
  updateTotalPrice();
  updateSummary();
}

// Cập nhật tổng kết
function updateSummary() {
  if (!buyNowProduct) return;

  const subtotal = buyNowProduct.price * buyNowProduct.quantity;
  const shippingFee = 30000;
  const finalAmount = subtotal + shippingFee;

  document.getElementById('subtotal').textContent = subtotal.toLocaleString() + ' VND';
  document.getElementById('finalAmount').textContent = finalAmount.toLocaleString() + ' VND';
}

// Bật/tắt nút đặt hàng
function toggleCheckoutButton() {
  const checkbox = document.getElementById('agreeTerms');
  const btn = document.getElementById('checkoutBtn');
  if (checkbox.checked) {
    btn.disabled = false;
    btn.style.backgroundColor = '#0d6efd';
    btn.style.color = 'white';
  } else {
    btn.disabled = true;
    btn.style.backgroundColor = 'grey';
    btn.style.color = 'white';
  }
}

// Xử lý đặt hàng
async function handleCheckout() {
  if (!buyNowProduct) {
    alert('Không có thông tin sản phẩm!');
    return;
  }

  // Kiểm tra đăng nhập
  const loggedIn = await isUserLoggedIn();
  if (!loggedIn || !loggedIn.isLoggedIn) {
    // Chưa đăng nhập: thêm vào localStorage và chuyển đến guest checkout
    try {
      // Tạo cart item cho guest user
      const cartItemRequest = {
        variantId: buyNowProduct.variantId,
        quantity: buyNowProduct.quantity
      };
      
      const res = await fetch('/api/guest/cart/create-item', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cartItemRequest)
      });
      
      if (res.ok) {
        const data = await res.json();
        if (data.status === 'ok') {
          // Lấy cart hiện tại từ localStorage
          let cart = JSON.parse(localStorage.getItem('cart') || '[]');
          
          // Kiểm tra xem sản phẩm đã có trong giỏ chưa
          const existingItemIndex = cart.findIndex(item => item.variantId === buyNowProduct.variantId);
          
          if (existingItemIndex !== -1) {
            // Cập nhật số lượng nếu đã có
            cart[existingItemIndex].quantity += buyNowProduct.quantity;
          } else {
            // Thêm mới nếu chưa có
            cart.push(data.data);
          }
          
          localStorage.setItem('cart', JSON.stringify(cart));
          
          // Chuyển hướng đến trang guest checkout
          window.location.href = '/account/guest-checkout';
        } else {
          alert(data.message || 'Có lỗi xảy ra!');
        }
      } else {
        alert('Có lỗi xảy ra!');
      }
    } catch (error) {
      console.error('Error adding to guest cart:', error);
      alert('Có lỗi xảy ra!');
    }
    return;
  }

  const addressSelect = document.getElementById('select-address-form-customer');
  const agree = document.getElementById('agreeTerms');

  if (!addressSelect.value) {
    alert('Vui lòng chọn địa chỉ giao hàng!');
    return;
  }

  if (!agree.checked) {
    alert('Vui lòng đồng ý với điều khoản!');
    return;
  }

  if (confirm('Xác nhận đặt hàng?')) {
    try {
      const subtotal = buyNowProduct.price * buyNowProduct.quantity;
      const shippingFee = 30000;
      const finalAmount = subtotal + shippingFee;

      // Lấy thông tin địa chỉ
      const selectedAddressId = addressSelect.value;
      let selectedAddress;
      if (selectedAddressId === 'temp') {
        selectedAddress = tempAddress;
      } else {
        selectedAddress = customerAddresses.find(addr => addr.addressId == selectedAddressId);
      }

      if (!selectedAddress) {
        alert('Không tìm thấy thông tin địa chỉ!');
        return;
      }

      const orderData = {
        customerId: null,
        employeeId: null,
        couponId: null,
        shippingFee: shippingFee,
        discountAmount: 0,
        finalAmount: finalAmount,
        orderType: 'online',
        note: '',
        shippingAddress: {
          provinceId: selectedAddress.provinceId,
          districtId: selectedAddress.districtId,
          wardId: selectedAddress.wardId,
          specificAddress: selectedAddress.specificAddress,
          phone: selectedAddress.phone,
          name: selectedAddress.name,
          note: ''
        },
        items: [{
          productVariantId: buyNowProduct.variantId,
          quantity: buyNowProduct.quantity,
          price: buyNowProduct.price
        }],
        payment: {
          paymentType: 'COD',
          amount: finalAmount,
          paymentStatus: 'pending',
          paymentDate: null,
          transactionId: null,
          paymentDetails: 'Thanh toán khi nhận hàng'
        }
      };

      const response = await fetch('/api/customer/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(orderData)
      });

      const result = await response.json();
      if (result.status === 'ok') {
        alert('Đặt hàng thành công! Mã đơn hàng: ' + result.data.orderId);
        window.location.href = '/';
      } else {
        alert('Đặt hàng thất bại: ' + result.data);
      }
    } catch (error) {
      console.error('Error:', error);
      alert('Có lỗi xảy ra khi đặt hàng!');
    }
  }
}

// Load địa chỉ khách hàng
function loadCustomerAddresses() {
  fetch('/account/address/list')
    .then(res => res.json())
    .then(res => {
      if (res.status === 'ok' && Array.isArray(res.data)) {
        customerAddresses = res.data;
        const select = document.getElementById('select-address-form-customer');
        select.innerHTML = '<option value="">Chọn địa chỉ giao hàng</option>';
        
        res.data.forEach(addr => {
          const option = document.createElement('option');
          option.value = addr.addressId;
          option.textContent = `${addr.specificAddress} (${addr.name} - ${addr.phone})`;
          select.appendChild(option);
        });
      }
    })
    .catch(() => {
      const select = document.getElementById('select-address-form-customer');
      select.innerHTML = '<option value="">Không thể tải địa chỉ</option>';
    });
}

// Hiển thị form thêm địa chỉ
function showAddAddressForm() {
  document.getElementById('addAddressForm').style.display = '';
  fetchProvinces();
}

// Ẩn form thêm địa chỉ
function hideAddAddressForm() {
  document.getElementById('addAddressForm').style.display = 'none';
}

// Lấy danh sách tỉnh/thành
function fetchProvinces() {
  fetch('https://provinces.open-api.vn/api/p/')
    .then(res => res.json())
    .then(data => {
      const select = document.getElementById('provinceSelect');
      select.innerHTML = '<option value="">Chọn tỉnh/thành</option>' +
        data.map(p => `<option value="${p.code}">${p.name}</option>`).join('');
      document.getElementById('districtSelect').innerHTML = '<option value="">Chọn quận/huyện</option>';
      document.getElementById('wardSelect').innerHTML = '<option value="">Chọn phường/xã</option>';
    });
}

// Lấy danh sách quận/huyện
function fetchDistricts() {
  const provinceCode = document.getElementById('provinceSelect').value;
  if (!provinceCode) return;
  fetch(`https://provinces.open-api.vn/api/p/${provinceCode}?depth=2`)
    .then(res => res.json())
    .then(data => {
      const select = document.getElementById('districtSelect');
      select.innerHTML = '<option value="">Chọn quận/huyện</option>' +
        data.districts.map(d => `<option value="${d.code}">${d.name}</option>`).join('');
      document.getElementById('wardSelect').innerHTML = '<option value="">Chọn phường/xã</option>';
    });
}

// Lấy danh sách phường/xã
function fetchWards() {
  const districtCode = document.getElementById('districtSelect').value;
  if (!districtCode) return;
  fetch(`https://provinces.open-api.vn/api/d/${districtCode}?depth=2`)
    .then(res => res.json())
    .then(data => {
      const select = document.getElementById('wardSelect');
      select.innerHTML = '<option value="">Chọn phường/xã</option>' +
        data.wards.map(w => `<option value="${w.code}">${w.name}</option>`).join('');
    });
}

// Lưu địa chỉ tạm
function saveTempAddress() {
  const name = document.getElementById('addressName').value.trim();
  const phone = document.getElementById('addressPhone').value.trim();
  const specificAddress = document.getElementById('specificAddress').value.trim();
  const province = document.getElementById('provinceSelect');
  const district = document.getElementById('districtSelect');
  const ward = document.getElementById('wardSelect');

  if (!name || !phone || !specificAddress || !province.value || !district.value || !ward.value) {
    alert('Vui lòng nhập đầy đủ thông tin địa chỉ!');
    return;
  }

  const provinceText = province.options[province.selectedIndex].text;
  const districtText = district.options[district.selectedIndex].text;
  const wardText = ward.options[ward.selectedIndex].text;

  tempAddress = {
    name,
    phone,
    specificAddress,
    provinceId: province.value,
    districtId: district.value,
    wardId: ward.value,
    provinceName: provinceText,
    districtName: districtText,
    wardName: wardText
  };

  const select = document.getElementById('select-address-form-customer');
  let tempOption = select.querySelector('option[value="temp"]');
  if (!tempOption) {
    tempOption = document.createElement('option');
    tempOption.value = 'temp';
    select.appendChild(tempOption);
  }
  tempOption.textContent = `${specificAddress}, ${wardText}, ${districtText}, ${provinceText} (${name} - ${phone}) [Địa chỉ tạm]`;
  select.value = 'temp';
  hideAddAddressForm();
}

// Khởi tạo trang
document.addEventListener('DOMContentLoaded', async () => {
  await loadProductInfo();
  loadCustomerAddresses();
}); 