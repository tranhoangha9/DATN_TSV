
let variants = [];
let basePrice = 299000;
let productId = 0;


document.addEventListener('DOMContentLoaded', function() {
    if (window.productData) {
        variants = window.productData.variants || [];
        basePrice = window.productData.basePrice || 299000;
        productId = window.productData.productId || 0;
    }
    
    
    
    
    
    
    
    if (variants.length > 0) {
        console.log('First variant details:', {
            price: variants[0].price,
            discountPrice: variants[0].discountPrice,
            hasDiscount: variants[0].discountPrice && variants[0].discountPrice > 0 && variants[0].discountPrice < variants[0].price
        });
    }
    
    
    initializeEventListeners();
    autoSelectFirstOptions();
    initializeWishlistState();
});

let selectedColorId = null;
let selectedSizeId = null;
let currentVariant = null;


function initializeEventListeners() {
    
    document.querySelectorAll('input[name="selectedColor"]').forEach(colorInput => {
        colorInput.addEventListener('change', function () {
            selectedColorId = this.value;
            
            document.querySelectorAll('.color-circle').forEach(circle => circle.classList.remove('active'));
            this.nextElementSibling.classList.add('active');
            updateProductInfo();
        });
    });

    
    document.querySelectorAll('.size-option').forEach(sizeDiv => {
        sizeDiv.addEventListener('click', function () {
            selectedSizeId = this.dataset.sizeId;
            
            document.querySelectorAll('.size-option').forEach(div => div.classList.remove('active'));
            this.classList.add('active');
            updateProductInfo();
        });
    });
}


function updateProductInfo() {
    
    
    
    

    const addToCartBtn = document.getElementById('add-to-cart-btn');
    if (selectedColorId && selectedSizeId) {
        currentVariant = variants.find(v => {
            
            return v.colorId == selectedColorId && v.sizeId == selectedSizeId;
        });

        

        if (currentVariant) {
            
            const priceContainer = document.querySelector('.product-price-container');
            const hasDiscount = currentVariant.discountPrice && currentVariant.discountPrice > 0 && currentVariant.discountPrice < currentVariant.price;
            
            if (hasDiscount) {
                
                priceContainer.innerHTML = `
                    <span class="product-price" id="current-price" style="color: red; font-weight: bold; font-size: 1.5rem;">
                        ${new Intl.NumberFormat('vi-VN').format(currentVariant.discountPrice)} VNĐ
                    </span>
                    <span class="product-original-price text-decoration-line-through ms-2" style="color: #888; font-size: 1.1rem;">
                        ${new Intl.NumberFormat('vi-VN').format(currentVariant.price)} VNĐ
                    </span>
                `;
            } else {
                
                priceContainer.innerHTML = `
                    <span class="product-price" id="current-price">
                        ${new Intl.NumberFormat('vi-VN').format(currentVariant.price || basePrice)} VNĐ
                    </span>
                `;
            }

            
            
            document.getElementById('stock-quantity').textContent = currentVariant.quantityInStock || 0;

            
            if (currentVariant.quantityInStock > 0) {
                addToCartBtn.innerHTML = '<i class="fas fa-shopping-cart"></i> Thêm vào giỏ hàng';
                addToCartBtn.disabled = false;
            } else {
                addToCartBtn.innerHTML = '<i class="fas fa-shopping-cart"></i> Hết hàng';
                addToCartBtn.disabled = true;
            }

            
            document.getElementById('quantity-input').max = currentVariant.quantityInStock;
        } else {
            
            document.getElementById('stock-quantity').textContent = 'Không có sẵn';
            addToCartBtn.innerHTML = '<i class="fas fa-shopping-cart"></i> Hết hàng';
            addToCartBtn.disabled = true;
        }
    } else {
        
        const firstVariant = variants.length > 0 ? variants[0] : null;
        const priceContainer = document.querySelector('.product-price-container');
        
        if (firstVariant && firstVariant.discountPrice && firstVariant.discountPrice > 0 && firstVariant.discountPrice < firstVariant.price) {
            
            priceContainer.innerHTML = `
                <span class="product-price" id="current-price" style="color: red; font-weight: bold; font-size: 1.5rem;">
                    ${new Intl.NumberFormat('vi-VN').format(firstVariant.discountPrice)} VNĐ
                </span>
                <span class="product-original-price text-decoration-line-through ms-2" style="color: #888; font-size: 1.1rem;">
                    ${new Intl.NumberFormat('vi-VN').format(firstVariant.price)} VNĐ
                </span>
            `;
        } else {
            
            priceContainer.innerHTML = `
                <span class="product-price" id="current-price">
                    ${new Intl.NumberFormat('vi-VN').format(basePrice)} VNĐ
                </span>
            `;
        }
        document.getElementById('stock-quantity').textContent = '--';
        addToCartBtn.innerHTML = '<i class="fas fa-shopping-cart"></i> Thêm vào giỏ hàng';
        addToCartBtn.disabled = true;
        
    }
}


function validateQuantityInput(input) {
    
    let value = input.value.replace(/[^0-9]/g, '');

    
    if (value === '') {
        value = '1';
    }

    
    let num = parseInt(value);

    
    if (num < 1) {
        num = 1;
    }

    
    const max = parseInt(input.max) || 999;
    if (num > max && max !== 999) {
        num = max;
        alert(`Chỉ còn ${max} sản phẩm trong kho`);
    }

    input.value = num;
}


function isValidQuantity(quantity) {
    
    if (!quantity || quantity.toString().trim() === '') {
        alert('Vui lòng nhập số lượng');
        return false;
    }

    
    const num = parseInt(quantity);

    
    if (isNaN(num)) {
        alert('Số lượng phải là số');
        return false;
    }

    
    if (num <= 0) {
        alert('Số lượng phải lớn hơn 0');
        return false;
    }

    
    if (quantity.toString().includes('.') || quantity.toString().includes(',')) {
        alert('Số lượng phải là số nguyên');
        return false;
    }

    return true;
}


function isStockAvailable(quantity) {
    if (!currentVariant) {
        return false;
    }

    const stock = currentVariant.quantityInStock || 0;
    const num = parseInt(quantity);

    if (stock <= 0) {
        alert('Sản phẩm hiện đã hết hàng');
        return false;
    }

    if (num > stock) {
        alert(`Chỉ còn ${stock} sản phẩm trong kho, không thể thêm ${num} sản phẩm`);
        return false;
    }

    return true;
}


function increaseQuantity() {
    const input = document.getElementById('quantity-input');
    const current = parseInt(input.value) || 1;
    const max = parseInt(input.max) || 999;

    if (current < max) {
        input.value = current + 1;
    } else if (max !== 999) {
        alert(`Chỉ còn ${max} sản phẩm trong kho`);
    }
}

function decreaseQuantity() {
    const input = document.getElementById('quantity-input');
    const current = parseInt(input.value) || 1;

    if (current > 1) {
        input.value = current - 1;
    }
    
}


async function addToWishlist() {
    if (!productId) {
        showToast('Không tìm thấy thông tin sản phẩm', 'error');
        return;
    }
    
    try {
        const wishlistBtn = document.getElementById('wishlist-btn');
        const wishlistText = document.getElementById('wishlist-text');
        
        
        const isInWishlist = wishlistBtn.classList.contains('btn-danger');
        const url = isInWishlist ? `/wishlist/remove/${productId}` : `/wishlist/add/${productId}`;
        
        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            }
        });
        
        const result = await response.text();
        
        if (result.startsWith('success:')) {
            if (isInWishlist) {
                
                wishlistBtn.classList.remove('btn-danger');
                wishlistBtn.classList.add('btn-success');
                wishlistText.textContent = 'Yêu thích';
            } else {
                
                wishlistBtn.classList.remove('btn-success');
                wishlistBtn.classList.add('btn-danger');
                wishlistText.textContent = 'Đã yêu thích';
            }
            
            if (typeof updateWishlistCount === 'function') {
                updateWishlistCount();
            }
        } else {
            showToast(result.replace('error:', ''), 'error');
        }
    } catch (error) {
        console.error('Error:', error);
        showToast('Có lỗi xảy ra', 'error');
    }
}


async function initializeWishlistState() {
    if (!productId) return;
    
    try {
        
        const response = await fetch(`/wishlist/check/${productId}`);
        
        if (response.ok) {
            const isInWishlist = await response.text() === 'true';
            
            
            const wishlistBtn = document.getElementById('wishlist-btn');
            const wishlistText = document.getElementById('wishlist-text');
            
            if (isInWishlist) {
                wishlistBtn.classList.remove('btn-success');
                wishlistBtn.classList.add('btn-danger');
                wishlistText.textContent = 'Đã yêu thích';
            } else {
                wishlistBtn.classList.remove('btn-danger');
                wishlistBtn.classList.add('btn-success');
                wishlistText.textContent = 'Yêu thích';
            }
        }
    } catch (error) {
        
    }
}


function autoSelectFirstOptions() {
    const firstColor = document.querySelector('input[name="selectedColor"]');
    const firstSize = document.querySelector('.size-option');

    if (firstColor && firstSize) {
        
        firstColor.checked = true;
        selectedColorId = firstColor.value;
        selectedSizeId = firstSize.dataset.sizeId;

        
        firstColor.dispatchEvent(new Event('change'));
        firstSize.click();

        
        updateProductInfo();
    } else {
        
        document.getElementById('stock-quantity').textContent = 'Liên hệ';
        document.getElementById('add-to-cart-btn').innerHTML = '<i class="fas fa-shopping-cart"></i> Liên hệ để đặt hàng';
    }
}

document.getElementById('add-to-cart-btn').addEventListener('click', function () {
    if (!currentVariant) {
        showToast('Vui lòng chọn đầy đủ màu sắc và kích thước!', 'error');
        return;
    }
    if (currentVariant.quantityInStock <= 0) {
        showToast('Sản phẩm đã hết hàng!', 'error');
        return;
    }
    const quantity = parseInt(document.getElementById('quantity-input').value) || 1;
    if (!isValidQuantity(quantity) || !isStockAvailable(quantity)) return;
    addToCart(currentVariant.variantId, quantity);
});
async function isUserLoggedIn() {
    try {
        const res = await fetch('/api/auth/me', { method: 'GET' })
        if (!res.ok) {
            return false;
        }
        const data = await res.json()
        return data.isLoggedIn;
        
        
    } catch (error) {
        
        return false;
    }
}



function showToast(message, type = 'success') {
    let toast = document.getElementById('custom-toast');
    if (!toast) {
        toast = document.createElement('div');
        toast.id = 'custom-toast';
        toast.style.position = 'fixed';
        toast.style.top = '20px';
        toast.style.right = '20px';
        toast.style.zIndex = '9999';
        toast.style.minWidth = '200px';
        toast.style.padding = '12px 24px';
        toast.style.borderRadius = '8px';
        toast.style.color = '#fff';
        toast.style.fontSize = '16px';
        toast.style.boxShadow = '0 2px 8px rgba(0,0,0,0.15)';
        document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.style.background = type === 'success' ? '#28a745' : type === 'error' ? '#dc3545' : '#17a2b8';
    toast.style.display = 'block';
    setTimeout(() => {
        toast.style.display = 'none';
    }, 1800);
}

async function addToCart(variantId, quantity) {
    const loggedIn = await isUserLoggedIn();
    

    if (loggedIn && loggedIn.isLoggedIn === true) {
        
        const res = await fetch('/api/cart/add', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                variantId: variantId,
                quantity: quantity
            })
        });
        
        
        
        const response = await fetch('/api/cart', {
            method: 'GET',
            headers: { 'Content-Type': 'application/json' }
        });
        const dbCart = await response.json();
        
        localStorage.setItem('cart', JSON.stringify(dbCart.data || []));
    } else {
        showToast('Vui lòng đăng nhập để thêm vào giỏ hàng!', 'error');
        return;
    }
    updateCartBadge();
    renderCartOffcanvas();
}


