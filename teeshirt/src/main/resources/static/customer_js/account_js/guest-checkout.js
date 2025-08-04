// Guest checkout functionality
let cartItems = [];
let provinces = [];
let districts = [];
let wards = [];

// Khởi tạo trang
document.addEventListener('DOMContentLoaded', function() {
    loadCartItems();
    loadProvinces();
    updateOrderSummary();
});

// Load cart items từ localStorage
function loadCartItems() {
    try {
        cartItems = JSON.parse(localStorage.getItem('cart') || '[]');
        renderCartItems();
    } catch (error) {
        console.error('Error loading cart items:', error);
        cartItems = [];
    }
}

// Render cart items
function renderCartItems() {
    const cartItemsList = document.getElementById('cartItemsList');
    if (!cartItemsList) return;

    if (cartItems.length === 0) {
        cartItemsList.innerHTML = '<p class="text-muted">Giỏ hàng trống</p>';
        return;
    }

    let html = '';
    cartItems.forEach((item, index) => {
        html += `
            <div class="cart-item">
                <div class="row align-items-center">
                    <div class="col-md-2">
                        <img src="${item.imageUrl || '/images/product-03.jpg'}" alt="${item.productName}" class="product-image">
                    </div>
                    <div class="col-md-4">
                        <h6 class="mb-1">${item.productName}</h6>
                        <small class="text-muted">
                            Màu: ${item.color} | Size: ${item.size}
                        </small>
                        <br>
                        <small class="text-muted">SKU: ${item.sku}</small>
                    </div>
                    <div class="col-md-2">
                        <span class="fw-bold">${item.price.toLocaleString()}₫</span>
                    </div>
                    <div class="col-md-2">
                        <div class="quantity-control">
                            <button class="quantity-btn" onclick="changeQuantity(${index}, -1)">-</button>
                            <input type="number" class="quantity-input" value="${item.quantity}" 
                                   onchange="updateQuantity(${index}, this.value)" min="1">
                            <button class="quantity-btn" onclick="changeQuantity(${index}, 1)">+</button>
                        </div>
                    </div>
                    <div class="col-md-1">
                        <span class="fw-bold">${(item.price * item.quantity).toLocaleString()}₫</span>
                    </div>
                    <div class="col-md-1">
                        <button class="btn btn-sm btn-danger" onclick="removeItem(${index})">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
            </div>
        `;
    });

    cartItemsList.innerHTML = html;
}

// Thay đổi số lượng
function changeQuantity(index, delta) {
    const newQuantity = cartItems[index].quantity + delta;
    if (newQuantity >= 1) {
        cartItems[index].quantity = newQuantity;
        updateCart();
        updateOrderSummary();
    }
}

// Cập nhật số lượng
function updateQuantity(index, newQuantity) {
    if (newQuantity >= 1) {
        cartItems[index].quantity = parseInt(newQuantity);
        updateCart();
        updateOrderSummary();
    }
}

// Xóa item
function removeItem(index) {
    cartItems.splice(index, 1);
    updateCart();
    renderCartItems();
    updateOrderSummary();
}

// Cập nhật cart trong localStorage
function updateCart() {
    localStorage.setItem('cart', JSON.stringify(cartItems));
}

// Cập nhật tóm tắt đơn hàng
function updateOrderSummary() {
    const orderSummary = document.getElementById('orderSummary');
    if (!orderSummary) return;

    const subtotal = cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const shippingFee = subtotal >= 500000 ? 0 : 30000; // Miễn phí ship cho đơn từ 500k
    const total = subtotal + shippingFee;

    orderSummary.innerHTML = `
        <div class="d-flex justify-content-between mb-2">
            <span>Tạm tính:</span>
            <span>${subtotal.toLocaleString()}₫</span>
        </div>
        <div class="d-flex justify-content-between mb-2">
            <span>Phí vận chuyển:</span>
            <span>${shippingFee.toLocaleString()}₫</span>
        </div>
        <hr>
        <div class="d-flex justify-content-between fw-bold">
            <span>Tổng cộng:</span>
            <span class="text-danger">${total.toLocaleString()}₫</span>
        </div>
    `;
}

// Load provinces
async function loadProvinces() {
    try {
        const response = await fetch('https://provinces.open-api.vn/api/p');
        provinces = await response.json();
        
        const provinceSelect = document.getElementById('province');
        provinceSelect.innerHTML = '<option value="">Chọn tỉnh/thành phố</option>';
        
        provinces.forEach(province => {
            provinceSelect.innerHTML += `<option value="${province.code}">${province.name}</option>`;
        });
    } catch (error) {
        console.error('Error loading provinces:', error);
    }
}

// Load districts khi chọn province
async function loadDistricts(provinceCode) {
    try {
        const response = await fetch(`https://provinces.open-api.vn/api/p/${provinceCode}?depth=2`);
        const province = await response.json();
        districts = province.districts;
        
        const districtSelect = document.getElementById('district');
        districtSelect.innerHTML = '<option value="">Chọn quận/huyện</option>';
        
        districts.forEach(district => {
            districtSelect.innerHTML += `<option value="${district.code}">${district.name}</option>`;
        });
        
        // Reset ward
        document.getElementById('ward').innerHTML = '<option value="">Chọn phường/xã</option>';
    } catch (error) {
        console.error('Error loading districts:', error);
    }
}

// Load wards khi chọn district
async function loadWards(districtCode) {
    try {
        const response = await fetch(`https://provinces.open-api.vn/api/d/${districtCode}?depth=2`);
        const district = await response.json();
        wards = district.wards;
        
        const wardSelect = document.getElementById('ward');
        wardSelect.innerHTML = '<option value="">Chọn phường/xã</option>';
        
        wards.forEach(ward => {
            wardSelect.innerHTML += `<option value="${ward.code}">${ward.name}</option>`;
        });
    } catch (error) {
        console.error('Error loading wards:', error);
    }
}

// Event listeners cho address selects
document.addEventListener('DOMContentLoaded', function() {
    document.getElementById('province').addEventListener('change', function() {
        if (this.value) {
            loadDistricts(this.value);
        }
    });
    
    document.getElementById('district').addEventListener('change', function() {
        if (this.value) {
            loadWards(this.value);
        }
    });
});

// Validate form
function validateForm() {
    const requiredFields = ['fullName', 'phone', 'province', 'district', 'ward', 'specificAddress'];
    
    for (const fieldId of requiredFields) {
        const field = document.getElementById(fieldId);
        if (!field.value.trim()) {
            showAlert('Vui lòng điền đầy đủ thông tin bắt buộc', 'error');
            field.focus();
            return false;
        }
    }
    
    if (cartItems.length === 0) {
        showAlert('Giỏ hàng trống', 'error');
        return false;
    }
    
    return true;
}

// Place order
async function placeOrder() {
    if (!validateForm()) return;
    
    showLoading();
    
    try {
        // Chuẩn bị dữ liệu đơn hàng
        const orderData = {
            items: cartItems.map(item => ({
                productVariantId: item.variantId,
                quantity: item.quantity,
                price: item.price
            })),
            shippingAddress: {
                name: document.getElementById('fullName').value,
                phone: document.getElementById('phone').value,
                provinceId: document.getElementById('province').value,
                districtId: document.getElementById('district').value,
                wardId: document.getElementById('ward').value,
                specificAddress: document.getElementById('specificAddress').value
            },
            payment: {
                paymentType: document.querySelector('input[name="paymentMethod"]:checked').value
            },
            orderType: 'online',
            note: document.getElementById('orderNote').value,
            shippingFee: 30000, // Phí ship cố định
            discountAmount: 0,
            finalAmount: calculateTotal()
        };
        
        // Gọi API tạo đơn hàng
        const response = await fetch('/api/guest/orders', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(orderData)
        });
        
        const result = await response.json();
        
        if (result.status === 'ok') {
            // Xóa giỏ hàng
            localStorage.removeItem('cart');
            
            // Hiển thị thông báo thành công
            showAlert(`Đặt hàng thành công! Mã đơn hàng: ${result.data.orderId}`, 'success');
            
            // Chuyển hướng sau 2 giây
            setTimeout(() => {
                window.location.href = '/';
            }, 2000);
        } else {
            showAlert(result.message || 'Có lỗi xảy ra khi đặt hàng', 'error');
        }
    } catch (error) {
        console.error('Error placing order:', error);
        showAlert('Có lỗi xảy ra khi đặt hàng', 'error');
    } finally {
        hideLoading();
    }
}

// Tính tổng tiền
function calculateTotal() {
    const subtotal = cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const shippingFee = subtotal >= 500000 ? 0 : 30000;
    return subtotal + shippingFee;
}

// Hiển thị loading
function showLoading() {
    document.getElementById('loadingOverlay').style.display = 'flex';
}

// Ẩn loading
function hideLoading() {
    document.getElementById('loadingOverlay').style.display = 'none';
}

// Hiển thị alert
function showAlert(message, type = 'info') {
    const modal = new bootstrap.Modal(document.getElementById('alertModal'));
    const title = document.getElementById('alertModalTitle');
    const body = document.getElementById('alertModalBody');
    
    title.textContent = type === 'error' ? 'Lỗi' : type === 'success' ? 'Thành công' : 'Thông báo';
    body.textContent = message;
    
    // Thay đổi màu sắc theo type
    const modalContent = document.querySelector('#alertModal .modal-content');
    modalContent.className = 'modal-content';
    if (type === 'error') {
        modalContent.classList.add('border-danger');
    } else if (type === 'success') {
        modalContent.classList.add('border-success');
    }
    
    modal.show();
} 