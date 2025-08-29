
const fetchCartItems = async () => {
    try {
        const res = await fetch('/api/cart', { method: 'GET' });

        if (res.status === 401) {
            console.warn("Người dùng chưa đăng nhập");
            showCartNotLoggedIn();
            return [];
        }

        if (!res.ok) {
            console.error('Cart API error:', res.status);
            return [];
        }

        const data = await res.json();
        return data.status === 'ok' ? data.data : [];
    } catch (error) {
        console.error('Error fetching cart items:', error);
        return [];
    }
}

async function updateCartBadge() {
    try {
        const cartItems = await fetchCartItems();
        localStorage.setItem("cart", JSON.stringify(cartItems));
        const cartItemQuantity = cartItems.length;
        const badge = document.getElementById('cart-badge');
        if (badge) {
            badge.textContent = cartItemQuantity;
            badge.style.display = cartItemQuantity > 0 ? '' : 'none';
        }
    } catch (error) {
        console.error('Error updating cart badge:', error);
    }
}

function showCartNotLoggedIn() {
    const body = document.getElementById('cart-offcanvas-body');
    const footer = document.getElementById('cart-offcanvas-footer');
    const countBadge = document.getElementById('cart-count-badge');
    
    if (body) {
        body.innerHTML = `
            <div class="text-center py-5">
                <div class="mb-3">
                    <i class="fas fa-user-lock text-muted" style="font-size: 3rem;"></i>
                </div>
                <h6 class="text-muted mb-3">Bạn chưa đăng nhập</h6>
                <p class="text-muted small mb-3">Đăng nhập để xem và quản lý giỏ hàng của bạn</p>
                <a href="/account/login" class="btn btn-primary">
                    <i class="fas fa-sign-in-alt me-2"></i>Đăng nhập ngay
                </a>
            </div>
        `;
    }
    
    if (footer) footer.style.display = 'none';
    if (countBadge) countBadge.textContent = '0';
}

document.addEventListener('DOMContentLoaded', async () => {
    updateCartBadge();
    renderCartOffcanvas();
});



async function renderCartOffcanvas() {
    const body = document.getElementById('cart-offcanvas-body');
    const footer = document.getElementById('cart-offcanvas-footer');
    const countBadge = document.getElementById('cart-count-badge');
    
    if (!body) return;
    
    // Hiển thị loading state
    body.innerHTML = `
        <div class="cart-loading">
            <div class="spinner-border text-primary" role="status">
                <span class="visually-hidden">Đang tải...</span>
            </div>
        </div>
    `;
    
    const loggedIn = await isUserLoggedIn();
    if (!loggedIn) {
        body.innerHTML = `
            <div class="text-center py-5">
                <div class="mb-3">
                    <i class="fas fa-user-lock text-muted" style="font-size: 3rem;"></i>
                </div>
                <h6 class="text-muted mb-3">Vui lòng đăng nhập để xem giỏ hàng</h6>
                <a href="/account/login" class="btn btn-primary">
                    <i class="fas fa-sign-in-alt me-2"></i>Đăng nhập
                </a>
            </div>
        `;
        footer.style.display = 'none';
        if (countBadge) countBadge.textContent = '0';
        return;
    }

    const cart = await fetchCartItems();
    if (!cart.length) {
        body.innerHTML = `
            <div class="text-center py-5">
                <div class="mb-3">
                    <i class="fas fa-shopping-bag text-muted" style="font-size: 3rem;"></i>
                </div>
                <h6 class="text-muted mb-3">Giỏ hàng của bạn đang trống</h6>
                <p class="text-muted small mb-3">Hãy thêm một số sản phẩm tuyệt vời vào giỏ hàng!</p>
                <button type="button" class="btn btn-outline-primary" data-bs-dismiss="offcanvas">
                    <i class="fas fa-shopping-cart me-2"></i>Bắt đầu mua sắm
                </button>
            </div>
        `;
        footer.style.display = 'none';
        if (countBadge) countBadge.textContent = '0';
        return;
    }

    // Cập nhật số lượng sản phẩm
    if (countBadge) countBadge.textContent = cart.length;

    let html = '';
    cart.forEach((item, index) => {
        const itemTotal = item.price * item.quantity;
        html += `
            <div class="cart-item p-3 border-bottom" data-variant-id="${item.variantId}">
                <div class="d-flex align-items-start">
                    <div class="cart-item-image me-3">
                        <img src="${item.imageUrl || item.productImageUrl || '/images/product-03.jpg'}" 
                             alt="${item.productName || 'Product'}" 
                             class="rounded shadow-sm" 
                             style="width: 70px; height: 70px; object-fit: cover;">
                    </div>
                    <div class="cart-item-details flex-grow-1">
                        <h6 class="cart-item-title mb-1 fw-bold text-truncate" style="max-width: 200px;">
                            ${item.productName || 'Tên sản phẩm'}
                        </h6>
                        <div class="cart-item-variants mb-2">
                            <span class="badge bg-light text-dark me-1">
                                <i class="fas fa-tag me-1"></i>${item.sku || 'N/A'}
                            </span>
                            <span class="badge bg-info text-white me-1">
                                <i class="fas fa-palette me-1"></i>${item.color || item.colorId || 'N/A'}
                            </span>
                            <span class="badge bg-warning text-dark">
                                <i class="fas fa-ruler me-1"></i>${item.size || item.sizeId || 'N/A'}
                            </span>
                        </div>
                        <div class="cart-item-price-quantity d-flex justify-content-between align-items-center">
                            <div class="quantity-controls d-flex align-items-center">
                                <button class="btn btn-sm btn-outline-secondary quantity-btn" 
                                        onclick="changeCartItemQuantity(${item.variantId}, -1)" 
                                        ${item.quantity <= 1 ? 'disabled' : ''}>
                                    <i class="fas fa-minus"></i>
                                </button>
                                <span class="mx-2 fw-bold">${item.quantity}</span>
                                <button class="btn btn-sm btn-outline-secondary quantity-btn" 
                                        onclick="changeCartItemQuantity(${item.variantId}, 1)">
                                    <i class="fas fa-plus"></i>
                                </button>
                            </div>
                            <div class="price-info text-end">
                                <div class="text-muted small">${item.price.toLocaleString()}₫ x ${item.quantity}</div>
                                <div class="fw-bold text-primary fs-6">${itemTotal.toLocaleString()}₫</div>
                            </div>
                        </div>
                    </div>
                    <div class="cart-item-actions ms-2">
                        <button class="btn btn-sm btn-outline-danger remove-btn" 
                                type="button" 
                                onclick="removeCartItem(${item.variantId})"
                                title="Xóa sản phẩm">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
            </div>
        `;
    });

    body.innerHTML = html;
    
    // Hiển thị footer và cập nhật tổng tiền
    footer.style.display = 'block';
    const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
    document.getElementById('cart-total').textContent = total.toLocaleString() + '₫';
}


async function removeCartItem(variantId) {
    try {
        const res = await fetch(`/api/cart/remove/${variantId}`, { method: 'DELETE' });
        const data = await res.json();
        
        if (data.status === 'ok') {
            await renderCartOffcanvas();
            await updateCartBadge();
            
            // Hiệu ứng xóa mượt mà
            const cartItem = document.querySelector(`[data-variant-id="${variantId}"]`);
            if (cartItem) {
                cartItem.style.transition = 'all 0.3s ease';
                cartItem.style.transform = 'translateX(100%)';
                cartItem.style.opacity = '0';
                setTimeout(() => {
                    renderCartOffcanvas();
                }, 300);
            }
        }
    } catch (error) {
        console.error('Error removing cart item:', error);
    }
}

async function changeCartItemQuantity(variantId, delta) {
    try {
        // Lấy số lượng hiện tại
        const cartItem = document.querySelector(`[data-variant-id="${variantId}"]`);
        if (!cartItem) return;
        
        const quantitySpan = cartItem.querySelector('.quantity-controls span');
        const currentQuantity = parseInt(quantitySpan.textContent);
        const newQuantity = currentQuantity + delta;
        
        // Validation số lượng
        if (newQuantity < 1) {
            showCartMessage('Số lượng không thể nhỏ hơn 1', 'warning');
            return;
        }
        
        if (newQuantity > 99) {
            showCartMessage('Số lượng không thể lớn hơn 99', 'warning');
            return;
        }
        
        // Disable nút trong khi đang xử lý
        const minusBtn = cartItem.querySelector('.quantity-btn:first-child');
        const plusBtn = cartItem.querySelector('.quantity-btn:last-child');
        minusBtn.disabled = true;
        plusBtn.disabled = true;
        
        // Cập nhật số lượng trên server
        const res = await fetch('/api/cart/update', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ variantId, quantity: newQuantity })
        });
        
        if (res.ok) {
            const data = await res.json();
            if (data.status === 'ok') {
                // Cập nhật UI ngay lập tức
                quantitySpan.textContent = newQuantity;
                
                // Cập nhật nút minus disabled
                minusBtn.disabled = newQuantity <= 1;
                
                // Cập nhật tổng tiền
                await updateCartTotal();
                
                // Hiệu ứng cập nhật
                quantitySpan.style.transform = 'scale(1.2)';
                quantitySpan.style.transition = 'transform 0.2s ease';
                setTimeout(() => {
                    quantitySpan.style.transform = 'scale(1)';
                }, 200);
                
            } else {
                showCartMessage(data.message || 'Có lỗi xảy ra khi cập nhật', 'error');
                // Khôi phục số lượng cũ
                quantitySpan.textContent = currentQuantity;
            }
        } else {
            showCartMessage('Có lỗi xảy ra khi cập nhật số lượng', 'error');
            // Khôi phục số lượng cũ
            quantitySpan.textContent = currentQuantity;
        }
    } catch (error) {
        console.error('Error updating cart item quantity:', error);
        showCartMessage('Có lỗi xảy ra khi cập nhật số lượng', 'error');
        // Khôi phục số lượng cũ
        const cartItem = document.querySelector(`[data-variant-id="${variantId}"]`);
        if (cartItem) {
            const quantitySpan = cartItem.querySelector('.quantity-controls span');
            quantitySpan.textContent = currentQuantity;
        }
    } finally {
        // Re-enable nút
        const cartItem = document.querySelector(`[data-variant-id="${variantId}"]`);
        if (cartItem) {
            const minusBtn = cartItem.querySelector('.quantity-btn:first-child');
            const plusBtn = cartItem.querySelector('.quantity-btn:last-child');
            minusBtn.disabled = newQuantity <= 1;
            plusBtn.disabled = false;
        }
    }
}

// Hàm hiển thị thông báo trong giỏ hàng
function showCartMessage(message, type = 'info') {
    // Xóa thông báo cũ nếu có
    const existingMessage = document.querySelector('.cart-message');
    if (existingMessage) {
        existingMessage.remove();
    }
    
    const messageDiv = document.createElement('div');
    messageDiv.className = `alert alert-${type === 'error' ? 'danger' : type} alert-dismissible fade show cart-message`;
    messageDiv.style.cssText = 'position: fixed; top: 20px; right: 20px; z-index: 9999; min-width: 300px;';
    messageDiv.innerHTML = `
        ${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    `;
    
    document.body.appendChild(messageDiv);
    
    // Tự động ẩn sau 3 giây
    setTimeout(() => {
        if (messageDiv.parentNode) {
            messageDiv.remove();
        }
    }, 3000);
}

async function updateCartTotal() {
    try {
        const cart = await fetchCartItems();
        const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
        const totalElement = document.getElementById('cart-total');
        if (totalElement) {
            totalElement.textContent = total.toLocaleString() + '₫';
        }
    } catch (error) {
        console.error('Error updating cart total:', error);
    }
}

async function isUserLoggedIn() {
    try {
        const res = await fetch('/api/auth/me', { method: 'GET' })
        if (!res.ok) {
            return false;
        }
        const data = await res.json()
        return data;
    } catch (error) {
        
        return false;
    }
}


document.addEventListener('DOMContentLoaded', () => {
    const offcanvasCart = document.getElementById('offcanvasCart');
    if (offcanvasCart) {
        offcanvasCart.addEventListener('show.bs.offcanvas', renderCartOffcanvas);
    }
}); 