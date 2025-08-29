function getOrderStatusVN(status) {
    const map = {
        'pending': 'Chờ xác nhận',
        'confirmed': 'Đã xác nhận',
        'preparing': 'Đang chuẩn bị hàng',
        'shipping': 'Đang giao hàng',
        'delivered': 'Đã giao hàng',
        'delivery_failed': 'Giao hàng thất bại',
        'return_requested': 'Yêu cầu hoàn trả',
        'returned': 'Đã hoàn trả',
        'cancelled': 'Đã huỷ',
        
        'PREPARING': 'Đang chuẩn bị hàng',
        'CONFIRMED': 'Đã xác nhận',
        'PENDING': 'Chờ xác nhận',
        'SHIPPING': 'Đang giao hàng',
        'DELIVERED': 'Đã giao hàng',
        'CANCELLED': 'Đã huỷ'
    };
    return map[status] || status;
}


function getStatusColor(status) {
    switch (status) {
        case 'pending': return 'warning';
        case 'confirmed': return 'info';
        case 'preparing': return 'primary';
        case 'shipping': return 'primary';
        case 'delivered': return 'success';
        case 'delivery_failed': return 'danger';
        case 'return_requested': return 'warning';
        case 'returned': return 'secondary';
        case 'cancelled': return 'danger';
        default: return 'secondary';
    }
}


function formatCurrency(amount) {
    return new Intl.NumberFormat('vi-VN').format(amount);
}

/**
 * Tính giá hoàn trả có tính đến giảm giá của đơn hàng
 * @param {Object} order - Đơn hàng
 * @param {Object} item - Item trong đơn hàng
 * @returns {number} Giá hoàn trả đã tính giảm giá
 */
function calculateRefundPriceWithDiscount(order, item) {
    // Nếu không có thông tin đơn hàng hoặc không có giảm giá, trả về giá gốc
    if (!order || !order.discountAmount || order.discountAmount <= 0) {
        return item.priceAtPurchase || 0;
    }
    
    // Nếu tổng tiền gốc = 0, trả về 0
    if (!order.totalAmount || order.totalAmount <= 0) {
        return 0;
    }
    
    try {
        // Logic chuẩn theo nguyên tắc phân bổ giảm giá tỷ lệ
        const itemOriginalPrice = item.priceAtPurchase || 0;
        
        // Debug log
        console.log('=== DEBUG TÍNH TOÁN GIÁ HOÀN TRẢ ===');
        console.log('Item giá gốc:', itemOriginalPrice);
        console.log('Tổng tiền đơn hàng:', order.totalAmount);
        console.log('Giảm giá đơn hàng:', order.discountAmount);
        
        // Công thức chuẩn: Phân bổ giảm giá tỷ lệ theo giá trị sản phẩm
        // Giảm giá của sản phẩm = Giá gốc của sản phẩm × (Tổng giảm giá / Tổng giá trị sản phẩm)
        // Sử dụng subtotalAmount (không bao gồm phí ship) thay vì totalAmount
        const subtotalAmount = order.subtotalAmount || (order.totalAmount - (order.shippingFee || 0));
        const itemContributionRatio = itemOriginalPrice / subtotalAmount;
        const itemDiscountAmount = order.discountAmount * itemContributionRatio;
        const itemDiscountedPrice = itemOriginalPrice - itemDiscountAmount;
        
        console.log('Tổng tiền sản phẩm (subtotal):', subtotalAmount);
        console.log('Tỷ lệ đóng góp của item:', itemContributionRatio.toFixed(4));
        console.log('Giảm giá được áp dụng cho item:', itemDiscountAmount.toFixed(2));
        console.log('Giá sau giảm giá:', itemDiscountedPrice.toFixed(2));
        
        // Làm tròn đến 2 chữ số thập phân
        const result = Math.max(0, Math.round(itemDiscountedPrice * 100) / 100);
        console.log('Kết quả cuối cùng:', result);
        
        // Kiểm tra logic
        console.log('=== KIỂM TRA LOGIC ===');
        console.log('Tổng giảm giá các item:', (itemDiscountAmount).toFixed(2));
        console.log('Tổng giảm giá đơn hàng:', order.discountAmount);
        console.log('Tỷ lệ giảm giá item:', ((itemDiscountAmount / itemOriginalPrice) * 100).toFixed(2) + '%');
        console.log('Tỷ lệ giảm giá đơn hàng:', ((order.discountAmount / subtotalAmount) * 100).toFixed(2) + '%');
        
        return result;
        
    } catch (error) {
        console.error('Lỗi tính toán giá hoàn trả:', error);
        // Fallback về giá gốc nếu có lỗi
        return item.priceAtPurchase || 0;
    }
}

function updateReturnTotal(containerId) {
    let total = 0;
    let hasDiscount = false;
    let originalTotal = 0;
    
    // Kiểm tra xem đơn hàng có giảm giá không (dựa trên thông tin đơn hàng)
    if (window.currentReturnOrder) {
        const order = window.currentReturnOrder.data?.order;
        if (order && order.discountAmount && order.discountAmount > 0) {
            hasDiscount = true;
            console.log('Đơn hàng có giảm giá:', order.discountAmount);
        }
    }
    
    document.querySelectorAll('#returnModal .product-return-item').forEach(itemDiv => {
        const checkbox = itemDiv.querySelector('.return-product-checkbox');
        if (checkbox && checkbox.checked) {
            const price = parseFloat(itemDiv.getAttribute('data-price')) || 0;
            const originalPrice = parseFloat(itemDiv.getAttribute('data-original-price')) || 0;
            const qtyInput = itemDiv.querySelector('.return-quantity-input');
            const qty = qtyInput ? parseInt(qtyInput.value) : 1;
            
            total += price * qty;
            originalTotal += originalPrice * qty;
            
            // Kiểm tra xem có giảm giá không (dựa trên giá từng item)
            if (price < originalPrice) {
                hasDiscount = true;
            }
        }
    });
    
    const totalRefundEl = document.getElementById(containerId);
    if (totalRefundEl) {
        let displayText = formatCurrency(total) + 'đ';
        
        // Hiển thị thông tin giảm giá nếu có
        if (hasDiscount && total < originalTotal) {
            const savedAmount = originalTotal - total;
            displayText += ` <small class="text-success">(Tiết kiệm: ${formatCurrency(savedAmount)}đ)</small>`;
        }
        
        totalRefundEl.innerHTML = displayText;
    }
    
    // Cập nhật thông tin tổng quan
    updateReturnSummary(total, originalTotal, hasDiscount);
    
    // Log thông tin tính toán để debug
    console.log('=== DEBUG THÔNG TIN HOÀN TRẢ ===');
    console.log('hasDiscount:', hasDiscount);
    console.log('total:', total);
    console.log('originalTotal:', originalTotal);
    console.log('total < originalTotal:', total < originalTotal);
    console.log('Đơn hàng hiện tại:', window.currentReturnOrder);
    
    if (window.currentReturnOrder && hasDiscount) {
        const order = window.currentReturnOrder.data?.order;
        console.log('=== THÔNG TIN TÍNH TOÁN HOÀN TRẢ ===');
        console.log('Đơn hàng ID:', order?.orderId || order?.id);
        console.log('Tổng tiền gốc:', formatCurrency(originalTotal) + 'đ');
        console.log('Tổng tiền hoàn trả:', formatCurrency(total) + 'đ');
        console.log('Số tiền tiết kiệm:', formatCurrency(originalTotal - total) + 'đ');
        console.log('Tỷ lệ giảm giá:', Math.round(((originalTotal - total) / originalTotal) * 100) + '%');
    }
}

/**
 * Tìm kiếm thông tin giảm giá trong object
 * @param {Object} obj - Object cần tìm kiếm
 * @param {string} path - Đường dẫn hiện tại
 */
function findDiscountInfo(obj, path = '') {
    if (!obj || typeof obj !== 'object') return;
    
    for (const key in obj) {
        const currentPath = path ? `${path}.${key}` : key;
        const value = obj[key];
        
        if (key.toLowerCase().includes('discount') || key.toLowerCase().includes('total') || key.toLowerCase().includes('final')) {
            console.log(`Tìm thấy ${currentPath}:`, value);
        }
        
        if (typeof value === 'object' && value !== null) {
            findDiscountInfo(value, currentPath);
        }
    }
}

/**
 * Hiển thị thông tin giảm giá ban đầu khi modal mở
 * @param {Object} order - Thông tin đơn hàng
 */
function showInitialDiscountInfo(orderData) {
    const summaryContainer = document.getElementById('returnSummary');
    if (!summaryContainer) return;
    
    console.log('=== SHOW INITIAL DISCOUNT INFO ===');
    console.log('Order Data:', orderData);
    console.log('Order Object:', orderData.data?.order);
    
    // Truy cập thông tin từ data.order
    const order = orderData.data?.order;
    console.log('Discount Amount:', order?.discountAmount);
    console.log('Total Amount:', order?.totalAmount);
    console.log('Final Amount:', order?.finalAmount);
    
    if (order && order.discountAmount && order.discountAmount > 0) {
        const discountPercentage = Math.round((order.discountAmount / order.totalAmount) * 100);
        summaryContainer.innerHTML = `
            <div class="alert alert-info border-0">
                <div class="d-flex align-items-center mb-2">
                    <i class="fas fa-info-circle me-2 text-primary"></i>
                    <strong>Đơn hàng có giảm giá ${discountPercentage}%</strong>
                </div>
                <div class="row text-center">
                    <div class="col-4">
                        <div class="text-muted small">Tổng tiền gốc</div>
                        <div class="fw-bold text-decoration-line-through">${formatCurrency(order.totalAmount)}đ</div>
                    </div>
                    <div class="col-4">
                        <div class="text-muted small">Giảm giá</div>
                        <div class="fw-bold text-success">-${formatCurrency(order.discountAmount)}đ</div>
                    </div>
                    <div class="col-4">
                        <div class="text-muted small">Tiền thực tế</div>
                        <div class="fw-bold text-primary">${formatCurrency(order.finalAmount)}đ</div>
                    </div>
                </div>
                <div class="text-center mt-2">
                    <small class="text-muted">Vui lòng chọn sản phẩm cần hoàn trả để xem chi tiết tiền hoàn trả</small>
                </div>
            </div>
        `;
    } else {
        // Kiểm tra xem có phải do không tìm thấy dữ liệu không
        if (!order) {
            summaryContainer.innerHTML = `
                <div class="alert alert-warning border-0">
                    <div class="d-flex align-items-center">
                        <i class="fas fa-exclamation-triangle me-2 text-warning"></i>
                        <span class="text-warning">Không thể tìm thấy thông tin đơn hàng để kiểm tra giảm giá</span>
                    </div>
                </div>
            `;
        } else {
            summaryContainer.innerHTML = `
                <div class="alert alert-light border-0">
                    <div class="d-flex align-items-center">
                        <i class="fas fa-info-circle me-2 text-muted"></i>
                        <span class="text-muted">Đơn hàng này không có giảm giá</span>
                    </div>
                </div>
            `;
        }
    }
}

/**
 * Cập nhật thông tin tổng quan về hoàn trả
 * @param {number} total - Tổng tiền hoàn trả (đã tính giảm giá)
 * @param {number} originalTotal - Tổng tiền gốc
 * @param {boolean} hasDiscount - Có giảm giá hay không
 */
function updateReturnSummary(total, originalTotal, hasDiscount) {
    const summaryContainer = document.getElementById('returnSummary');
    if (!summaryContainer) return;
    
    // Debug log
    console.log('=== DEBUG updateReturnSummary ===');
    console.log('total:', total);
    console.log('originalTotal:', originalTotal);
    console.log('hasDiscount:', hasDiscount);
    console.log('total < originalTotal:', total < originalTotal);
    console.log('Điều kiện:', hasDiscount && total < originalTotal);
    
    if (hasDiscount) {
        // Nếu có giảm giá nhưng chưa chọn sản phẩm nào
        if (total === 0 && originalTotal === 0) {
            // Không thay đổi nội dung, giữ nguyên thông tin ban đầu
            return;
        } else if (total < originalTotal) {
            // Có sản phẩm được chọn và có giảm giá
            const discountAmount = originalTotal - total;
            const discountPercentage = Math.round((discountAmount / originalTotal) * 100);
            
            summaryContainer.innerHTML = `
                <div class="alert alert-info border-0">
                    <div class="d-flex align-items-center mb-2">
                        <i class="fas fa-info-circle me-2 text-primary"></i>
                        <strong>Thông tin hoàn trả có giảm giá</strong>
                    </div>
                    <div class="row text-center">
                        <div class="col-4">
                            <div class="text-muted small">Giá gốc</div>
                            <div class="fw-bold text-decoration-line-through">${formatCurrency(originalTotal)}đ</div>
                        </div>
                        <div class="col-4">
                            <div class="text-muted small">Giảm giá</div>
                            <div class="fw-bold text-success">-${formatCurrency(discountAmount)}đ (${discountPercentage}%)</div>
                        </div>
                        <div class="col-4">
                            <div class="text-muted small">Tiền hoàn trả</div>
                            <div class="fw-bold text-danger">${formatCurrency(total)}đ</div>
                        </div>
                    </div>
                </div>
            `;
        } else {
            // Có giảm giá nhưng giá hoàn trả = giá gốc (có thể do lỗi tính toán)
            summaryContainer.innerHTML = `
                <div class="alert alert-warning border-0">
                    <div class="d-flex align-items-center">
                        <i class="fas fa-exclamation-triangle me-2 text-warning"></i>
                        <span class="text-warning">Đơn hàng có giảm giá nhưng cần kiểm tra lại tính toán.</span>
                    </div>
                </div>
            `;
        }
    } else {
        summaryContainer.innerHTML = `
            <div class="alert alert-light border-0">
                <div class="d-flex align-items-center">
                    <i class="fas fa-info-circle me-2 text-muted"></i>
                    <span class="text-muted">Đơn hàng này không có giảm giá</span>
                </div>
            </div>
        `;
    }
}


function canReturnOrder(order) {
    if (order.status !== 'delivered') {
        return false;
    }
    
    
    
    const deliveredDate = new Date(order.createdAt);
    const currentDate = new Date();
    
    
    const timeDifference = currentDate.getTime() - deliveredDate.getTime();
    const daysDifference = Math.floor(timeDifference / (1000 * 3600 * 24));
    return daysDifference <= 7;
}



// Hàm format số điện thoại
function formatPhoneNumber(input) {
    let value = input.value.replace(/\D/g, ''); // Chỉ giữ lại số
    
    // Giới hạn độ dài tối đa 11 số
    if (value.length > 11) {
        value = value.substring(0, 11);
    }
    
    // Format: 0xx xxx xxxx hoặc 0xx xxxx xxxx
    if (value.length >= 4) {
        if (value.length >= 7) {
            value = value.replace(/(\d{3})(\d{3})(\d{4})/, '$1 $2 $3');
        } else {
            value = value.replace(/(\d{3})(\d{3})/, '$1 $2');
        }
    }
    
    input.value = value;
}

// Hàm validation số điện thoại
function validatePhone(phone) {
    if (!phone || phone.trim() === "") {
        return { isValid: false, message: "Số điện thoại không được để trống" };
    }
    
    // Loại bỏ khoảng trắng và ký tự đặc biệt
    const cleanPhone = phone.replace(/\s+/g, '');
    
    // Kiểm tra độ dài
    if (cleanPhone.length < 10 || cleanPhone.length > 11) {
        return { isValid: false, message: "Số điện thoại phải có 10-11 số và bắt đầu bằng số 0" };
    }
    
    // Kiểm tra định dạng: bắt đầu bằng 0 và chỉ chứa số
    const phoneRegex = /^0[0-9]{9,10}$/;
    if (!phoneRegex.test(cleanPhone)) {
        return { isValid: false, message: "Số điện thoại phải bắt đầu bằng số 0 và chỉ chứa số" };
    }
    
    // Kiểm tra các đầu số phổ biến ở Việt Nam
    const validPrefixes = ['03', '05', '07', '08', '09'];
    const prefix = cleanPhone.substring(0, 2);
    if (!validPrefixes.includes(prefix)) {
        return { isValid: false, message: "Số điện thoại không hợp lệ. Các đầu số hợp lệ: 03, 05, 07, 08, 09" };
    }
    
    return { isValid: true, message: "" };
}

function validateAddressData(data) {
    const errors = [];
    
    
    if (!data.name || data.name.trim().length === 0) {
        errors.push('Vui lòng nhập tên người nhận');
    } else if (data.name.trim().length < 2) {
        errors.push('Tên người nhận phải có ít nhất 2 ký tự');
    } else if (data.name.trim().length > 50) {
        errors.push('Tên người nhận không được vượt quá 50 ký tự');
    }
    
    
    if (!data.phone || data.phone.trim().length === 0) {
        errors.push('Vui lòng nhập số điện thoại');
    } else {
        const phoneValidation = validatePhone(data.phone);
        if (!phoneValidation.isValid) {
            errors.push(phoneValidation.message);
        }
    }
    
    
    if (!data.provinceId || data.provinceId === '') {
        errors.push('Vui lòng chọn tỉnh/thành phố');
    }
    
    
    if (!data.districtId || data.districtId === '') {
        errors.push('Vui lòng chọn quận/huyện');
    }
    
    
    if (!data.wardId || data.wardId === '') {
        errors.push('Vui lòng chọn phường/xã');
    }
    
    
    if (!data.specificAddress || data.specificAddress.trim().length === 0) {
        errors.push('Vui lòng nhập địa chỉ cụ thể');
    } else if (data.specificAddress.trim().length < 10) {
        errors.push('Địa chỉ cụ thể phải có ít nhất 10 ký tự');
    } else if (data.specificAddress.trim().length > 200) {
        errors.push('Địa chỉ cụ thể không được vượt quá 200 ký tự');
    }
    
    return {
        isValid: errors.length === 0,
        errors: errors
    };
}


function showToast(message, type = 'success') {
    const toastContainer = document.getElementById('toastContainer') || createToastContainer();
    
    const toast = document.createElement('div');
    toast.className = `toast align-items-center text-white bg-${type} border-0`;
    toast.setAttribute('role', 'alert');
    toast.setAttribute('aria-live', 'assertive');
    toast.setAttribute('aria-atomic', 'true');
    
    toast.innerHTML = `
        <div class="d-flex">
            <div class="toast-body">
                ${message}
            </div>
            <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button>
        </div>
    `;
    
    toastContainer.appendChild(toast);
    
    const bsToast = new bootstrap.Toast(toast);
    bsToast.show();
    
    
    toast.addEventListener('hidden.bs.toast', () => {
        toast.remove();
    });
}


function createToastContainer() {
    const container = document.createElement('div');
    container.id = 'toastContainer';
    container.className = 'toast-container position-fixed top-0 end-0 p-3';
    container.style.zIndex = '9999';
    document.body.appendChild(container);
    return container;
}


function handleAddressFormSubmission(url, method, formData, successMessage) {
    
    const submitBtn = document.querySelector('button[type="submit"]');
    const originalText = submitBtn ? submitBtn.innerHTML : '';
    if (submitBtn) {
        submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin me-2"></i>Đang xử lý...';
        submitBtn.disabled = true;
    }
    
    return fetch(url, {
        method: method,
        body: formData
    })
    .then(response => {
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        return response.json();
    })
    .then(data => {
        if (data.status === 'ok') {
            showToast(data.message || successMessage, 'success');
            localStorage.setItem('activeTab', 'address-book');
            
            
            const modal = document.querySelector('.modal.show');
            if (modal) {
                const bsModal = bootstrap.Modal.getInstance(modal);
                if (bsModal) bsModal.hide();
            }
            
            
            setTimeout(() => {
                location.reload();
            }, 1000);
        } else {
            throw new Error(data.error || data.message || 'Có lỗi xảy ra');
        }
    })
    .catch(error => {
        showToast(error.message || 'Có lỗi xảy ra. Vui lòng thử lại.', 'danger');
    })
    .finally(() => {
        
        if (submitBtn) {
            submitBtn.innerHTML = originalText;
            submitBtn.disabled = false;
        }
    });
}

    function loadProvinces(selectElement) {
        
        
        if (Object.keys(provincesData).length === 0) {
            
            setTimeout(() => loadProvinces(selectElement), 100);
            return;
        }

        
        populateProvinceSelect(selectElement);
    }

    function loadWards(provinceCode, selectElement) {
        
        
        if (Object.keys(wardsData).length === 0) {
            
            setTimeout(() => loadWards(provinceCode, selectElement), 100);
            return;
        }

        
        populateWardSelect(selectElement, provinceCode);
    }

document.addEventListener('DOMContentLoaded', function () {
    
    
    
    
    

    
    const orderHistoryTabs = document.getElementById('orderHistoryTabs');
    if (orderHistoryTabs) {
        
        loadOrdersByStatus('all');
        
        
        updateStatusCountBadges();

        
        orderHistoryTabs.addEventListener('click', function (e) {
            if (e.target.classList.contains('nav-link')) {
                const status = e.target.getAttribute('data-status');
                if (status) {
                    loadOrdersByStatus(status);
                }
            }
        });
    }

    
    const activeTab = localStorage.getItem('activeTab');
    if (activeTab === 'address-book') {
        const addressBookTab = document.getElementById('v-pills-address-tab');
        if (addressBookTab) {
            const tabInstance = new bootstrap.Tab(addressBookTab);
            tabInstance.show();
        }
        localStorage.removeItem('activeTab');
    }

    
    function updateDefaultDisplay() {
        
        document.querySelectorAll('.default-badge').forEach(badge => badge.style.display = 'none');
        document.querySelectorAll('.default-address-radio').forEach(radio => {
            
            if (radio.checked) {
                const badge = radio.closest('.address-item')?.querySelector('.default-badge');
                if (badge) badge.style.display = 'inline-block';
            }
        });
    }

    document.querySelectorAll('.default-address-radio').forEach(radio => {
        radio.addEventListener('change', function () {
            if (this.checked) {
                const addressId = this.getAttribute('data-address-id');
                fetch(`/account/address/set-default/${addressId}`, { method: 'PUT' })
                    .then(res => res.text())
                    .then(() => {
                        
                        document.querySelectorAll('.default-address-radio').forEach(r => r.checked = false);
                        this.checked = true;
                        document.querySelectorAll('.default-badge').forEach(badge => badge.style.display = 'none');
                        const badge = this.closest('.address-item')?.querySelector('.default-badge');
                        if (badge) badge.style.display = 'inline-block';
                    });
            }
        });
    });

    updateDefaultDisplay();
    
    // Setup phone validation và auto-format
    setupPhoneValidation();
})
    
    const addAddressModal = document.getElementById('addAddressModal');
    const editAddressModal = document.getElementById('editAddressModal');

    if (addAddressModal) {
        addAddressModal.addEventListener('show.bs.modal', function () {
            loadProvinces(document.getElementById('addProvinceSelect'));
        });
    }

    if (editAddressModal) {
        editAddressModal.addEventListener('show.bs.modal', function () {
            loadProvinces(document.getElementById('editProvinceSelect'));
        });
    }

    
    ['add', 'edit'].forEach(prefix => {
        const provinceSelect = document.getElementById(`${prefix}ProvinceSelect`);
        const wardSelect = document.getElementById(`${prefix}WardSelect`);

        if (provinceSelect) {
            provinceSelect.addEventListener('change', function () {
                loadWards(this.value, wardSelect);
            });
        }
    });

    
    function handleFormSubmission(url, method, formData, successMessage) {
        return fetch(url, {
            method: method,
            body: formData
        })
            .then(response => response.json())
            .then(data => {
                if (data.status === 'ok') {
                    alert(data.message || successMessage);
                    localStorage.setItem('activeTab', 'address-book');
                    location.reload();
                } else {
                    alert('Lỗi: ' + (data.error || 'Có lỗi xảy ra'));
                }
            });
    }

    const addAddressForm = document.getElementById('addAddressForm');
    if (addAddressForm) {
        addAddressForm.addEventListener('submit', function (e) {
            e.preventDefault();
            const formData = new FormData(this);
            
            // Làm sạch số điện thoại trước khi gửi
            const phoneInput = this.querySelector('input[name="phone"]');
            if (phoneInput && phoneInput.value) {
                const cleanPhone = phoneInput.value.replace(/\s+/g, '');
                formData.set('phone', cleanPhone);
            }

            handleFormSubmission('/account/address/add', 'POST', formData, 'Thêm địa chỉ thành công!')
                .catch(error => {
                    alert('Có lỗi xảy ra khi thêm địa chỉ. Vui lòng thử lại.');
                });
        });
    }

    const editAddressForm = document.getElementById('editAddressForm');
    if (editAddressForm) {
        editAddressForm.addEventListener('submit', function (e) {
            e.preventDefault();
            const formData = new FormData(this);
            
            // Làm sạch số điện thoại trước khi gửi
            const phoneInput = this.querySelector('input[name="phone"]');
            if (phoneInput && phoneInput.value) {
                const cleanPhone = phoneInput.value.replace(/\s+/g, '');
                formData.set('phone', cleanPhone);
            }
            
            const addressId = document.getElementById('editAddressId').value;
            fetch(`/account/address/update-dto/${addressId}`, {
                method: 'PUT',
                body: formData
            })
                .then(response => response.json())
                .then(data => {
                    if (data.status === 'ok') {
                        alert(data.message || 'Cập nhật địa chỉ thành công!');
                        localStorage.setItem('activeTab', 'address-book');
                        location.reload();
                    } else {
                        alert('Lỗi: ' + (data.error || data.message || 'Có lỗi xảy ra khi cập nhật địa chỉ.'));
                    }
                })
                .catch(error => {
                    alert('Có lỗi xảy ra khi cập nhật địa chỉ. Vui lòng thử lại.');
                });
        });
    }

    
    document.addEventListener('click', function (e) {
        
        if (e.target.classList.contains('edit-address-btn')) {
            const button = e.target;
            const addressId = button.getAttribute('data-id');
            const name = button.getAttribute('data-name') || '';
            const phone = button.getAttribute('data-phone') || '';
            const provinceId = button.getAttribute('data-province') || '';
            const wardId = button.getAttribute('data-ward') || '';
            const specificAddress = button.getAttribute('data-specific') || '';

            document.getElementById('editAddressId').value = addressId;
            document.getElementById('editInputName').value = name;
            document.getElementById('editInputPhone').value = phone;
            document.getElementById('editInputSpecificAddress').value = specificAddress;

            
            setTimeout(() => {
                if (provinceId) {
                    document.getElementById('editProvinceSelect').value = provinceId;
                    loadWards(provinceId, document.getElementById('editWardSelect'));

                    setTimeout(() => {
                        if (wardId) {
                            document.getElementById('editWardSelect').value = wardId;
                        }
                    }, 500);
                }
            }, 500);
        }

        
        if (e.target.classList.contains('delete-address-btn')) {
            const button = e.target;
            const addressId = button.getAttribute('data-id');

            if (confirm('Bạn có chắc chắn muốn xóa địa chỉ này?')) {
                fetch(`/account/address/${addressId}`, {
                    method: 'DELETE',
                    headers: {
                        'Content-Type': 'application/json'
                    }
                })
                    .then(response => response.json())
                    .then(data => {
                        if (data.success) {
                            alert(data.message || 'Xóa địa chỉ thành công!');
                            localStorage.setItem('activeTab', 'address-book');
                            location.reload();
                        } else {
                            alert('Lỗi: ' + (data.error || 'Không thể xóa địa chỉ'));
                        }
                    })
                    .catch(error => {
                        alert('Có lỗi xảy ra khi xóa địa chỉ. Vui lòng thử lại.');
                    });
            }
        }
    });

  // Phần xử lý avatar đã được loại bỏ

  
  
  
  document.getElementById('orderSearchInput')?.addEventListener('input', function() {
      const activeTab = document.querySelector('#orderHistoryTabs .nav-link.active');
      if (activeTab) {
          const status = activeTab.getAttribute('data-status');
          loadOrdersByStatus(status);
      }
  });

  function loadOrdersByStatus(status) {
      const statusMapping = {
          'shipped': 'shippedOrders',
          'returned': 'returnedOrders',
          'shipping': 'shippedOrders'
      };
      const orderListId = statusMapping[status] || (status + 'Orders');
      const orderList = document.getElementById(orderListId);
      if (!orderList) {
          return;
      }
      const apiEndpoint = status === 'all' ? '/account/orders' : `/account/orders/${status}`;
      orderList.innerHTML = `
          <div class="text-center py-5">
              <div class="spinner-border" role="status">
                  <span class="visually-hidden">Loading...</span>
              </div>
              <p class="mt-3">Đang tải đơn hàng...</p>
          </div>
      `;
      
             fetch(apiEndpoint)
           .then(response => {
               return response.json();
           })
           .then(data => {
               console.log('API response:', data);
               if (data.status === 'ok' && data.data && data.data.length > 0) {
                   console.log('Orders data:', data.data);
                   // Debug: kiểm tra cấu trúc của order đầu tiên
                   if (data.data[0]) {
                       console.log('First order structure:', data.data[0]);
                       console.log('First order items:', data.data[0].items);
                       console.log('First order orderItems:', data.data[0].orderItems);
                   }
                   displayOrders(data.data, orderList, status);
               } else {
                   displayEmptyOrders(orderList, status);
               }
           })
                     .catch(error => {
               // Ẩn thông báo lỗi chi tiết, chỉ hiển thị thông báo chung
               orderList.innerHTML = `
                   <div class="text-center py-5 text-muted">
                       <i class="fa-solid fa-exclamation-triangle fs-1 mb-3"></i>
                       <p>Có lỗi xảy ra khi tải đơn hàng</p>
                   </div>
               `;
           });
  }

  function displayOrders(orders, container, status) {
      
      
      let filteredOrders = orders;
      
      
      const searchInput = document.getElementById('orderSearchInput');
      const searchTerm = searchInput ? searchInput.value.trim().toLowerCase() : '';
      
      
      if (searchTerm) {
          filteredOrders = orders.filter(order => 
              order.orderId.toString().toLowerCase().includes(searchTerm)
          );
      }
      
      
      if (status === 'cancelled') {
          filteredOrders = filteredOrders.filter(order => {
              const s = (order.status || '').toLowerCase();
              return s === 'cancelled' || s === 'đã huỷ' || s === 'da huy' || s === 'da hủy';
          });
      }
      
      
      
      
              if (filteredOrders.length === 0) {
            container.innerHTML = `
              <div class="text-center py-5 text-muted">
                  <i class="fa-solid fa-search fs-1 mb-3"></i>
                  <p>Không tìm thấy đơn hàng nào${searchTerm ? ' phù hợp với tìm kiếm' : ''}</p>
              </div>
          `;
      } else {
  
                     try {
               const orderCards = filteredOrders.map(order => createOrderCard(order, status)).join('');
               container.innerHTML = `<div class="row gy-4">${orderCards}</div>`;
           } catch (error) {
               // Ẩn thông báo lỗi chi tiết, chỉ hiển thị thông báo chung
               container.innerHTML = `
                   <div class="text-center py-5 text-danger">
                       <i class="fa-solid fa-exclamation-triangle fs-1 mb-3"></i>
                       <p>Có lỗi xảy ra khi hiển thị đơn hàng</p>
                   </div>
               `;
           }
      }
      
      
      updateStatusCountBadges();
  }

  function displayEmptyOrders(container, status) {
      const messages = {
          'all': { icon: 'list', text: 'Chưa có đơn hàng nào' },
          'pending': { icon: 'clock', text: 'Chưa có đơn hàng nào đang chờ xác nhận' },
          'processing': { icon: 'gear', text: 'Chưa có đơn hàng nào đang xử lý' },
          'shipping': { icon: 'truck', text: 'Chưa có đơn hàng nào đang giao' },
          'delivered': { icon: 'check-circle', text: 'Chưa có đơn hàng nào đã giao' },
          'cancelled': { icon: 'times-circle', text: 'Chưa có đơn hàng nào bị hủy' },
          'returned': { icon: 'undo', text: 'Chưa có đơn hàng nào trả hàng' }
      };

      const message = messages[status] || { icon: 'box', text: 'Không có đơn hàng' };

      container.innerHTML = `
          <div class="text-center py-5 text-muted">
              <i class="fa-solid fa-${message.icon} fs-1 mb-3"></i>
              <p>${message.text}</p>
          </div>
      `;
      
      
      updateStatusCountBadges();
  }
  async function updateStatusCountBadges() {
      try {
          
          const response = await fetch('/account/orders');
          const data = await response.json();
          
          if (data.status === 'ok' && data.data) {
              const orders = data.data;
              
              
              const counts = {
                  'all': orders.length,
                  'pending': orders.filter(o => o.status === 'pending').length,
                  'confirmed': orders.filter(o => o.status === 'confirmed').length,
                  'preparing': orders.filter(o => o.status === 'preparing').length,
                  'shipping': orders.filter(o => o.status === 'shipping').length,
                  'delivered': orders.filter(o => o.status === 'delivered').length,
                  'cancelled': orders.filter(o => o.status === 'cancelled').length,
                  'returned': orders.filter(o => o.status === 'returned').length
              };
              
              
              Object.keys(counts).forEach(status => {
                  const badgeElement = document.getElementById(`count-${status}`);
                  if (badgeElement) {
                      badgeElement.textContent = counts[status];
                  }
              });
          }
      } catch (error) {
      }
  }

  function createOrderCard(order, status) {
      const statusColors = {
          'pending': 'warning',
          'confirmed': 'info', 
          'preparing': 'primary',
          'shipping': 'warning',
          'delivered': 'success',
          'cancelled': 'danger',
          'delivery_failed': 'danger',
          'return_requested': 'warning',
          'returned': 'secondary'
      };
      const statusLabels = {
          'pending': 'Chờ xác nhận',
          'confirmed': 'Đã xác nhận',
          'preparing': 'Đang chuẩn bị',
          'shipping': 'Đang giao hàng',
          'delivered': 'Đã giao',
          'cancelled': 'Đã hủy',
          'delivery_failed': 'Giao hàng thất bại',
          'return_requested': 'Yêu cầu trả hàng',
          'returned': 'Đã trả hàng'
      };
      
      
      let statusKey = (order.status || '').toLowerCase();
      const color = statusColors[statusKey] || 'secondary';
      const label = statusLabels[statusKey] || order.status;
      
      
      let actionButtons = [];
      
      
      if (statusKey === 'pending') {
          actionButtons.push(`
              <button class="btn btn-outline-danger btn-sm me-2" onclick="showCancelOrderModal(${order.orderId})">
                  <i class="fas fa-times me-1"></i>Hủy đơn hàng
              </button>
          `);
      }
      
      
      if (statusKey === 'delivered') {
          const hasReturnRequest = order.hasReturnRequest === true || order.hasReturnRequest === 'true';
          if (hasReturnRequest) {
              const returnStatus = order.returnRequestStatus || 'pending';
              let statusText, statusClass, statusIcon;
              
              switch(returnStatus.toLowerCase()) {
                  case 'pending':
                      statusText = 'Đã yêu cầu hoàn trả';
                      statusClass = 'warning';
                      statusIcon = 'fas fa-undo';
                      break;
                  case 'approved':
                      statusText = 'Đã duyệt';
                      statusClass = 'success';
                      statusIcon = 'fas fa-check-circle';
                      break;
                  case 'rejected':
                      statusText = 'Đã từ chối';
                      statusClass = 'danger';
                      statusIcon = 'fas fa-times-circle';
                      break;
                  case 'completed':
                      statusText = 'Hoàn tất';
                      statusClass = 'info';
                      statusIcon = 'fas fa-check-double';
                      break;
                  case 'cancelled':
                      statusText = 'Đã hủy';
                      statusClass = 'secondary';
                      statusIcon = 'fas fa-ban';
                      break;
                  default:
                      statusText = 'Đã yêu cầu hoàn trả';
                      statusClass = 'warning';  
                      statusIcon = 'fas fa-undo';
              }
              
              actionButtons.push(`
                  <button class="btn btn-outline-${statusClass} btn-sm me-2 btn-return-status" onclick="viewReturnRequest(${order.orderId})" title="Xem chi tiết yêu cầu trả hàng">
                      <i class="${statusIcon} me-1"></i>${statusText}
                  </button>
              `);
          } else {
              
              actionButtons.push(`
                  <button class="btn btn-outline-warning btn-sm me-2" onclick="showReturnRequestModal(${order.orderId})" id="returnBtn-${order.orderId}">
                      <i class="fas fa-undo me-1"></i>Yêu cầu trả hàng
                  </button>
              `);
          }
      }
      
      
      if (statusKey === 'return_requested') {
          actionButtons.push(`
              <span class="badge bg-warning text-dark">
                  <i class="fas fa-clock me-1"></i>Chờ admin xử lý
              </span>
          `);
      }
      
      if (statusKey === 'returned') {
          actionButtons.push(`
              <span class="badge bg-secondary d-flex justify-content-center align-items-center">
                  <i class="fas fa-check me-1"></i>Đã trả hàng
              </span>
            `);
      }
      
      
      actionButtons.push(`
          <button class="btn btn-outline-primary btn-sm" onclick="loadOrderDetail(${order.orderId})">
              <i class="fas fa-eye me-1"></i>Xem chi tiết
          </button>
      `);
      
      
      let trackingInfo = '';
      if (statusKey === 'delivered' && order.trackingInfo) {
          trackingInfo = `<div class="text-muted small mt-1">${order.trackingInfo}</div>`;
      }
      
      
      let returnStatusInfo = '';
      if (statusKey === 'delivered' && order.hasReturnRequest) {
          const returnStatus = order.returnRequestStatus || 'pending';
          let statusText, statusClass, statusIcon;
          
          switch(returnStatus.toLowerCase()) {
              case 'pending':
                  statusText = 'Chờ xử lý yêu cầu hoàn trả';
                  statusClass = 'warning';
                  statusIcon = 'fas fa-clock';
                  break;
              case 'approved':
                  statusText = 'Yêu cầu hoàn trả đã được duyệt';
                  statusClass = 'success';
                  statusIcon = 'fas fa-check-circle';
                  break;
              case 'rejected':
                  statusText = 'Yêu cầu hoàn trả bị từ chối';
                  statusClass = 'danger';
                  statusIcon = 'fas fa-times-circle';
                  break;
              case 'completed':
                  statusText = 'Hoàn trả đã hoàn tất';
                  statusClass = 'info';
                  statusIcon = 'fas fa-check-double';
                  break;
                              case 'cancelled':
                    statusText = 'Đã hủy';
                    statusClass = 'secondary';
                    statusIcon = 'fas fa-ban';
                    break;
              default:
                  statusText = 'Đã yêu cầu hoàn trả';
                  statusClass = 'warning';
                  statusIcon = 'fas fa-undo';
          }
          
          returnStatusInfo = `<div class="mt-2"><span class="badge bg-${statusClass} text-white return-status-badge"><i class="${statusIcon} me-1"></i>${statusText}</span></div>`;
      }
    
            // Tính tổng số lượng sản phẩm thực tế - xử lý an toàn
      const orderItems = getOrderItems(order);
      
      const html = `
          <div class="col-12">
              <div class="card rounded-3 border-0 shadow-sm mb-3 position-relative order-card">
                  <div class="card-header bg-${color} text-white d-flex justify-content-between align-items-center">
                      <div>
                          <div class="fw-bold">#${order.orderId}</div>
                          <div class="small opacity-75">
                              <i class="fas fa-calendar-alt me-1"></i>Ngày đặt: ${formatDate(order.createdAt)} 
                          </div>
                          ${trackingInfo}
                          ${returnStatusInfo}
                      </div>
                      <span class="badge bg-white text-${color} fw-semibold px-3 py-2 status-badge">${label}</span>
                  </div>
                  <div class="card-footer bg-light d-flex justify-content-between align-items-center">
                      <div class="d-flex gap-2 flex-wrap">
                          ${actionButtons.join('')}
                      </div>
                      <div class="fw-bold text-danger">${formatCurrency(order.finalAmount)}đ</div>
                  </div>
              </div>
          </div>
      `;
      return html;
  }

  function createOrderItems(items) {
      // Sử dụng helper function để xử lý items
      const processedItems = getOrderItems({ items: items });
      
      if (!processedItems || processedItems.length === 0) {
          return '<div class="text-muted">Không có sản phẩm</div>';
      }
      
      // Tính tổng số lượng sản phẩm - xử lý an toàn
      const totalQuantity = processedItems.reduce((sum, item) => {
          const quantity = item && typeof item === 'object' ? (item.quantity || 1) : 1;
          return sum + quantity;
      }, 0);
      
      // Thêm header tổng quan
      let itemsHtml = `
          <div class="d-flex justify-content-between align-items-center mb-3 p-2 bg-light rounded">
              <div class="fw-semibold text-primary">
                  <i class="fas fa-boxes me-2"></i>Tổng cộng: ${processedItems.length} loại sản phẩm
              </div>
              <div class="fw-bold text-success">
                  <i class="fas fa-shopping-cart me-2"></i>Tổng số lượng: ${totalQuantity}
              </div>
          </div>
      `;

      // Hiển thị từng sản phẩm
      itemsHtml += processedItems.map(item => {
          const variant = item.variant || {};
          const images = variant.images || [];
          const imageUrl = images.length > 0 ? images[0].imageUrl : 
                          (item.productImages && item.productImages.length > 0 ? item.productImages[0].imageUrl : '/images/no-image.png');
          const productName = variant.name || 'Sản phẩm';
          const colorName = variant.colorName || '';
          const sizeName = variant.sizeName || '';
          const attributes = [colorName, sizeName].filter(attr => attr).join(' / ');

          return `
              <div class="d-flex align-items-center gap-4 mb-3 p-3 border rounded">
                  <img src="${imageUrl}" 
                       alt="product" class="rounded-3 border" width="110" height="110">
                  <div class="flex-grow-1">
                      <div class="fw-semibold text-primary mb-1">${productName}</div>
                      <div class="text-secondary small mb-1">
                          <i class="fas fa-tags me-1"></i>${attributes || 'Không có thuộc tính'}
                      </div>
                      <div class="text-secondary small mb-1">
                          <i class="fas fa-hashtag me-1"></i>Số lượng: <span class="fw-bold text-primary">x${item.quantity}</span>
                      </div>
                      <div class="fw-bold mt-2 text-danger">
                          <i class="fas fa-tag me-1"></i>${formatCurrency(item.priceAtPurchase)}đ
                      </div>
                  </div>
              </div>
          `;
      }).join('');

      return itemsHtml;
  }

  function formatDate(dateString) {
      const date = new Date(dateString);
      return date.toLocaleDateString('vi-VN');
  }
  
  // Helper function để lấy items từ order một cách nhất quán
  function getOrderItems(order) {
      if (!order) return [];
      
      // Kiểm tra các trường có thể chứa items
      if (order.items && Array.isArray(order.items)) {
          return order.items;
      } else if (order.items && typeof order.items === 'object') {
          return Object.values(order.items);
      } else if (order.orderItems && Array.isArray(order.orderItems)) {
          return order.orderItems;
      } else if (order.orderItems && typeof order.orderItems === 'object') {
          return Object.values(order.orderItems);
      }
      
      return [];
  }

  
  window.loadOrderDetail = function (orderId) {
      
      fetch(`/account/orders/${orderId}/detail`)
          .then(response => response.json())
          .then(data => {
              
              if (data.status === 'ok' && data.data) {
                  
                  
                  
                  populateOrderDetailModal(data.data.order, data.data.canCancel, data.data.canReturn);
                  
                  const modal = new bootstrap.Modal(document.getElementById('orderDetailModal'));
                  modal.show();
              } else {
                  alert('Không thể tải chi tiết đơn hàng: ' + (data.message || 'Lỗi không xác định'));
              }
          })
          .catch(error => {
              alert('Có lỗi xảy ra khi tải chi tiết đơn hàng');
          });
  };

  function populateOrderDetailModal(order, canCancel = false, canReturn = false) {
      
      
      
      if (!order || !order.orderId) {
          alert('Dữ liệu đơn hàng không hợp lệ');
          return;
      }

      document.getElementById('orderDetailModalLabel').textContent = `Chi tiết đơn hàng #${order.orderId}`;
      
      
      let customerName = order.shippingName || order.customerName || 'Không có thông tin';
      let customerPhone = order.shippingPhone || order.customerPhone || 'Không có thông tin';
      let customerEmail = order.customerEmail || 'Không có thông tin';
      
      
      let customerAddress = order.shippingFullAddress || order.shippingAddress || 'Không có thông tin';
      
      
      let paymentType = 'Không có thông tin';
      let paymentStatus = '';

      
      if (order.paymentType) {
          
          const paymentTypeLower = order.paymentType.toLowerCase();
          if (paymentTypeLower === 'vnpay') {
              paymentType = 'Chuyển khoản ngân hàng (VNPay)';
              if (order.paymentStatus === 'completed') {
                  paymentStatus = '<span class="badge bg-success ms-2">ĐÃ THANH TOÁN</span>';
              } else if (order.paymentStatus === 'refunded') {
                  paymentStatus = '<span class="badge bg-info ms-2">ĐÃ HOÀN TIỀN</span>';
              } else if (order.paymentStatus === 'pending') {
                  paymentStatus = '<span class="badge bg-warning ms-2">CHỜ THANH TOÁN</span>';
              } else {
                  paymentStatus = '<span class="badge bg-secondary ms-2">' + (order.paymentStatus || 'KHÔNG XÁC ĐỊNH') + '</span>';
              }
          } else if (paymentTypeLower === 'cod') {
              paymentType = 'Thanh toán khi nhận hàng (COD)';
              if (order.paymentStatus === 'completed') {
                  paymentStatus = '<span class="badge bg-success ms-2">ĐÃ THANH TOÁN</span>';
              } else {
                  paymentStatus = '<span class="badge bg-secondary ms-2">THANH TOÁN KHI NHẬN HÀNG</span>';
              }
          } else {
              
              paymentType = order.paymentType;
              if (order.paymentStatus === 'completed') {
                  paymentStatus = '<span class="badge bg-success ms-2">ĐÃ THANH TOÁN</span>';
              } else if (order.paymentStatus === 'refunded') {
                  paymentStatus = '<span class="badge bg-info ms-2">ĐÃ HOÀN TIỀN</span>';
              } else if (order.paymentStatus === 'pending') {
                  paymentStatus = '<span class="badge bg-warning ms-2">CHỜ THANH TOÁN</span>';
              } else {
                  paymentStatus = '<span class="badge bg-secondary ms-2">' + (order.paymentStatus || 'KHÔNG XÁC ĐỊNH') + '</span>';
              }
          }
      }
      const modalBody = document.getElementById('orderDetailModalBody');
      modalBody.innerHTML = `
          <!-- Order Header with Status -->
          <div class="d-flex justify-content-between align-items-center mb-4 p-3 bg-light rounded-4">
              <div>
                  <h6 class="mb-1 text-muted">Trạng thái đơn hàng</h6>
                  <span class="badge bg-${getStatusColor(order.status)} fs-6 px-3 py-2">${getOrderStatusVN(order.status)}</span>
              </div>
              <div class="text-end">
                  <h6 class="mb-1 text-muted">Ngày đặt hàng</h6>
                  <span class="fw-bold">${formatDate(order.createdAt)}</span>
              </div>
          </div>

          <!-- Customer & Shipping Info -->
          <div class="row mb-4">
              <div class="col-md-6">
                  <div class="card border-0 shadow-sm h-100">
                      <div class="card-header bg-primary bg-opacity-10 border-0">
                          <h6 class="mb-0 text-primary"><i class="fas fa-user me-2"></i>Thông tin người nhận</h6>
                      </div>
                      <div class="card-body">
                          <div class="mb-2">
                              <small class="text-muted">Tên người nhận:</small>
                              <div class="fw-semibold">${customerName}</div>
                          </div>
                          <div class="mb-2">
                              <small class="text-muted">Số điện thoại:</small>
                              <div class="fw-semibold">${customerPhone}</div>
                          </div>
                          <div class="mb-0">
                              <small class="text-muted">Email:</small>
                              <div class="fw-semibold">${customerEmail}</div>
                          </div>
                      </div>
                  </div>
              </div>
              <div class="col-md-6">
                  <div class="card border-0 shadow-sm h-100">
                      <div class="card-header bg-success bg-opacity-10 border-0">
                          <h6 class="mb-0 text-success"><i class="fas fa-shipping-fast me-2"></i>Thông tin giao hàng</h6>
                      </div>
                      <div class="card-body">
                          <div class="mb-2">
                              <small class="text-muted">Địa chỉ giao hàng:</small>
                              <div class="fw-semibold">${customerAddress}</div>
                          </div>
                          <div class="mb-2">
                              <small class="text-muted">Ghi chú giao hàng:</small>
                              <div class="fw-semibold">${order.shippingNote || 'Không có ghi chú'}</div>
                          </div>
                          <div class="mb-0">
                              <small class="text-muted">Ghi chú đơn hàng:</small>
                              <div class="fw-semibold">${order.note || 'Không có ghi chú'}</div>
                          </div>
                      </div>
                  </div>
              </div>
          </div>

          <!-- Payment Information -->
          <div class="mb-4">
              <h5 class="fw-bold mb-3 text-primary"><i class="fas fa-credit-card me-2"></i>Thông tin thanh toán</h5>
              <div class="card border-0 shadow-sm">
                  <div class="card-body">
                      <div class="row">
                          <div class="col-md-6">
                              <div class="mb-3">
                                  <small class="text-muted">Phương thức thanh toán:</small>
                                  <div class="fw-semibold">${paymentType}</div>
                              </div>
                              <div class="mb-3">
                                  <small class="text-muted">Trạng thái thanh toán:</small>
                                  <div>${paymentStatus}</div>
                              </div>
                              ${order.transactionId ? `
                              <div class="mb-3">
                                  <small class="text-muted">Mã giao dịch:</small>
                                  <div class="fw-semibold text-monospace">${order.transactionId}</div>
                              </div>
                              ` : ''}
                          </div>
                          <div class="col-md-6">
                              <div class="mb-3">
                                  <small class="text-muted">Số tiền thanh toán:</small>
                                  <div class="fw-bold text-success fs-5">${formatCurrency(order.paymentAmount || order.finalAmount)}đ</div>
                              </div>
                              ${order.paymentDate ? `
                              <div class="mb-3">
                                  <small class="text-muted">Ngày thanh toán:</small>
                                  <div class="fw-semibold">${formatDateTime(order.paymentDate)}</div>
                              </div>
                              ` : ''}
                              ${order.refundAmount ? `
                              <div class="mb-3">
                                  <small class="text-muted">Số tiền hoàn:</small>
                                  <div class="fw-bold text-info">${formatCurrency(order.refundAmount)}đ</div>
                              </div>
                              ` : ''}
                          </div>
                      </div>
                      ${order.paymentDetails ? `
                      <div class="mt-3 p-3 bg-light rounded">
                          <small class="text-muted">Chi tiết thanh toán:</small>
                          <div class="fw-semibold mt-1">${order.paymentDetails.replace(/\n/g, '<br>')}</div>
                      </div>
                      ` : ''}
                  </div>
              </div>
          </div>

          <!-- Order Status Timeline -->
          <div class="mb-4">
              <h5 class="fw-bold mb-3 text-primary"><i class="fas fa-history me-2"></i>Lịch sử đơn hàng</h5>
              <div id="orderStatusHistory" class="mb-3"></div>
          </div>

          <!-- Order Items -->
          <div class="mb-4">
              <h5 class="fw-bold mb-3 text-primary"><i class="fas fa-shopping-bag me-2"></i>Sản phẩm đã đặt</h5>
              <div class="table-responsive">
                  <table class="table align-middle bg-white rounded-4 overflow-hidden shadow-sm">
                      <thead style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white;">
                          <tr>
                              <th class="border-0">Sản phẩm</th>
                              <th class="border-0">SKU</th>
                              <th class="border-0">Thuộc tính</th>
                              <th class="border-0 text-center">Số lượng</th>
                              <th class="border-0 text-end">Thành tiền</th>
                          </tr>
                      </thead>
                      <tbody>
                          ${createOrderDetailItems(order.orderItems || [])}
                      </tbody>
                  </table>
              </div>
          </div>

          <!-- Order Summary -->
          <div class="card border-0 shadow-sm">
              <div class="card-header bg-warning bg-opacity-10 border-0">
                  <h6 class="mb-0 text-warning"><i class="fas fa-calculator me-2"></i>Tổng kết đơn hàng</h6>
              </div>
              <div class="card-body">
                  <div class="row">
                      <div class="col-md-8">
                          <div class="d-flex justify-content-between py-2">
                              <span>Tạm tính:</span>
                              <span class="fw-semibold">${formatCurrency(order.totalAmount)}đ</span>
                          </div>
                          <div class="d-flex justify-content-between py-2">
                              <span>Phí vận chuyển:</span>
                              <span class="fw-semibold">${formatCurrency(order.shippingFee || 0)}đ</span>
                          </div>
                          ${order.discountAmount > 0 ? `
                          <div class="d-flex justify-content-between py-2 text-success">
                              <span>Giảm giá:</span>
                              <span class="fw-semibold">-${formatCurrency(order.discountAmount)}đ</span>
                          </div>
                          ` : ''}
                      </div>
                      <div class="col-md-4 text-end">
                          <div class="fs-4 fw-bold text-primary">
                              ${formatCurrency(order.finalAmount)}đ
                          </div>
                          <small class="text-muted">Tổng thanh toán</small>
                      </div>
                  </div>
              </div>
          </div>
      `;
      
      
      const modalFooter = document.getElementById('orderDetailModalFooter');
      let actionButtons = [];
      
      
      if (canCancel) {
          actionButtons.push(`
              <button class="btn btn-danger rounded-pill px-4 fw-bold me-2" onclick="showCancelOrderModal(${order.orderId})">
                  <i class="fas fa-times me-2"></i>Hủy đơn hàng
              </button>
          `);
      }
      
      
      if (canReturn) {
          actionButtons.push(`
              <button class="btn btn-warning rounded-pill px-4 fw-bold me-2" onclick="showReturnRequestModal(${order.orderId})">
                  <i class="fas fa-undo me-2"></i>Yêu cầu hoàn trả
              </button>
          `);
      } else if (order.status === 'delivered') {
          actionButtons.push(`
              <button class="btn btn-outline-secondary rounded-pill px-4 fw-bold me-2" disabled>
                  <i class="fas fa-clock me-2"></i>Hết thời gian hoàn trả
              </button>
          `);
      }
      
      modalFooter.innerHTML = `
          <div class="d-flex justify-content-between align-items-center w-100">
              <div>
                  ${actionButtons.join('')}
              </div>
              <button type="button" class="btn btn-secondary rounded-pill px-4" data-bs-dismiss="modal">
                  <i class="fas fa-times me-2"></i>Đóng
              </button>
          </div>
      `;
      
      loadOrderStatusTimeline(order.orderId);
  }

  
  function loadOrderStatusTimeline(orderId) {
      
      
      if (!orderId || orderId === 'undefined') {
  
          const container = document.getElementById('orderStatusHistory');
          if (container) {
              container.innerHTML = '<p class="text-danger text-center"><i class="fas fa-exclamation-triangle me-2"></i>Không thể tải lịch sử trạng thái</p>';
          }
          return;
      }

      fetch(`/account/orders/${orderId}/status-history`)
          .then(res => res.json())
          .then(data => {
              
              
              if (data.status === 'ok' && data.data) {
                  const statusTimeline = data.data;
                  const container = document.getElementById('orderStatusHistory');
                  if (statusTimeline.length === 0) {
                      container.innerHTML = '<p class="text-muted text-center">Chưa có lịch sử trạng thái</p>';
                      return;
                  }
                  
                  statusTimeline.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
                  
                  
                  
                  statusTimeline.forEach((status, index) => {
                      
                  });
                  
                  let historyHtml = '<div class="timeline">';
                  statusTimeline.forEach((status, index) => {
                      
                      const isActive = index === statusTimeline.length - 1;
                      const statusClass = isActive ? 'active' : 'completed';
                      const statusLabel = getOrderStatusVN(status.statusName);
                      
                      
                      
                      
                      
                      let displayLabel = statusLabel;
                      if (status.statusName === 'cancelled' && status.note && status.note.trim() !== '') {
                          displayLabel = `${statusLabel} (${status.note})`;
                      }
                      
                      historyHtml += `
                          <div class="timeline-item ${statusClass}">
                              <div class="timeline-content">
                                  <h6 class="mb-1">${displayLabel}</h6>
                                  <p class="text-muted small mb-0">${formatDateTime(status.createdAt)}</p>
                              </div>
                          </div>
                      `;
                  });
                  historyHtml += '</div>';
                  container.innerHTML = historyHtml;
              } else {
                  document.getElementById('orderStatusHistory').innerHTML = '<p class="text-muted text-center">Không thể tải lịch sử trạng thái</p>';
              }
          })
          .catch(() => {
              document.getElementById('orderStatusHistory').innerHTML = '<p class="text-muted text-center">Lỗi khi tải lịch sử trạng thái</p>';
          });
  }

  
  function getStatusIcon(statusName) {
      const icons = {
          'pending': 'fas fa-clock text-warning',
          'processing': 'fas fa-cog text-primary',
          'shipping': 'fas fa-truck text-info',
          'delivered': 'fas fa-check-circle text-success',
          'cancelled': 'fas fa-times-circle text-danger'
      };
      return icons[statusName] || 'fas fa-circle text-secondary';
  }

  function getReturnStatusIcon(returnStatus) {
      const icons = {
          'PENDING': 'fas fa-clock text-warning',
          'APPROVED': 'fas fa-check-circle text-success',
          'REJECTED': 'fas fa-times-circle text-danger',
          'COMPLETED': 'fas fa-check-double text-success',
          'CANCELLED': 'fas fa-ban text-secondary'
      };
      return icons[returnStatus] || 'fas fa-undo text-info';
  }

  function getReturnStatusLabel(returnStatus) {
      const labels = {
          'PENDING': 'Đã yêu cầu hoàn trả',
          'APPROVED': 'Đã duyệt hoàn trả',
          'REJECTED': 'Từ chối hoàn trả',
          'COMPLETED': 'Hoàn trả hoàn tất',
                      'CANCELLED': 'Đã hủy'
      };
      return labels[returnStatus] || 'Yêu cầu hoàn trả';
  }

  function createOrderDetailItems(items) {
      // Sử dụng helper function để xử lý items
      const processedItems = getOrderItems({ items: items });
      
      if (!processedItems || processedItems.length === 0) {
          return `
              <tr>
                  <td colspan="5" class="text-center py-4 text-muted">
                      <i class="fas fa-box-open fs-1 mb-3 d-block"></i>
                      Không có sản phẩm nào trong đơn hàng
                  </td>
              </tr>
          `;
      }

      // Tính tổng số lượng sản phẩm - xử lý an toàn
      const totalQuantity = processedItems.reduce((sum, item) => {
          const quantity = item && typeof item === 'object' ? (item.quantity || 1) : 1;
          return sum + quantity;
      }, 0);
      
      // Thêm header tổng quan
      let itemsHtml = `
          <tr class="table-info">
              <td colspan="5" class="py-3">
                  <div class="d-flex justify-content-between align-items-center">
                      <div class="fw-semibold text-primary">
                          <i class="fas fa-boxes me-2"></i>Tổng cộng: ${processedItems.length} loại sản phẩm
                      </div>
                      <div class="fw-bold text-success">
                          <i class="fas fa-shopping-cart me-2"></i>Tổng số lượng: ${totalQuantity}
                      </div>
                  </div>
              </td>
          </tr>
      `;

      // Hiển thị từng sản phẩm
      itemsHtml += processedItems.map((item, index) => {
          // Debug: Kiểm tra dữ liệu hình ảnh
          console.log('DEBUG - Item ' + index + ':', item);
          console.log('DEBUG - Item ' + index + ' - imageUrl:', item.imageUrl);
          console.log('DEBUG - Item ' + index + ' - productImageUrl:', item.productImageUrl);
          
          // Sử dụng logic fallback giống như off-canvas và shopping-cart
          const imageUrl = item.imageUrl || item.productImageUrl || '/images/no-image.png'; 
          const productName = item.productName || 'Sản phẩm';
          const colorName = item.colorName || '';
          const sizeName = item.sizeName || '';
          const attributes = [colorName, sizeName].filter(attr => attr).join(' / ');
          const unitPrice = item.priceAtPurchase || item.price || 0;
          const totalPrice = unitPrice * item.quantity;
          const sku = item.sku || 'N/A';

          return `
              <tr class="border-bottom border-light">
                  <td class="py-3">
                      <div class="d-flex align-items-center gap-3">
                          <div class="position-relative">
                              <img src="${imageUrl}" 
                                   alt="${productName}" 
                                   class="rounded-3 shadow-sm" 
                                   width="80" height="80"
                                   style="object-fit: cover; border: 2px solid #f8f9fa;">
                              <span class="position-absolute top-0 start-0 bg-primary text-white rounded-circle d-flex align-items-center justify-content-center" 
                                    style="width: 20px; height: 20px; font-size: 12px; margin: -8px;">${index + 1}</span>
                          </div>
                          <div>
                              <h6 class="mb-1 fw-bold text-dark">${productName}</h6>
                              <small class="text-muted">Đơn giá: ${formatCurrency(unitPrice)}đ</small>
                          </div>
                      </div>
                  </td>
                  <td class="py-3">
                      <span class="badge bg-secondary text-white px-3 py-2 fw-semibold">${sku}</span>
                  </td>
                  <td class="py-3">
                      ${attributes ? 
                          `<span class="badge bg-light text-dark border">${attributes}</span>` : 
                          '<span class="text-muted">Không có thuộc tính</span>'
                      }
                  </td>
                  <td class="text-center py-3">
                      <span class="badge bg-primary rounded-pill px-3 py-2 fs-6">
                          <i class="fas fa-hashtag me-1"></i>${item.quantity}
                      </span>
                  </td>
                  <td class="text-end py-3">
                      <div class="fw-bold text-success fs-5">${formatCurrency(totalPrice)}đ</div>
                  </td>
              </tr>
          `;
      }).join('');

      return itemsHtml;
  }



  function formatDateTime(dateString) {
      const date = new Date(dateString);
      return `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')} ${date.toLocaleDateString('vi-VN')}`;
  }

  
  window.cancelOrder = function (orderId) {
      if (confirm('Bạn có chắc chắn muốn hủy đơn hàng này?')) {
          fetch(`/account/orders/${orderId}/cancel`, {
              method: 'POST',
              headers: {
                  'Content-Type': 'application/json'
              }
          })
              .then(response => response.json())
              .then(data => {
                  if (data.status === 'ok') {
                      alert('Hủy đơn hàng thành công!');
                      
                      const activeTab = document.querySelector('#orderHistoryTabs .nav-link.active');
                      if (activeTab) {
                          const status = activeTab.getAttribute('data-status');
                          loadOrdersByStatus(status);
                      }
                      
                      updateStatusCountBadges();
                  } else {
                      alert('Lỗi: ' + (data.message || 'Không thể hủy đơn hàng'));
                  }
              })
              .catch(error => {
                  alert('Có lỗi xảy ra khi hủy đơn hàng');
              });
      }
  }

  
  
  
  window._returnImagesFiles = [];
  
  
  window.openReturnModal = function (orderId) {
    
    
    
    resetReturnForm();
    
    
    fetch(`/account/orders/${orderId}/detail`)
        .then(res => res.json())
        .then(orderData => {
            if (orderData.status === 'ok' && orderData.data) {
                const order = orderData.data;
                
                
                
                setOrderIdInForm(orderId);
                
                
                
                
                
                
                
                const orderItems = order.order?.items || order.items || [];
                
                
                
                if (orderItems.length === 0) {
            
                }
                
                // Lưu thông tin đơn hàng để sử dụng trong tính toán
                window.currentReturnOrder = orderData;
                
                renderReturnProductList(orderItems, orderData);
                
                // Hiển thị thông tin giảm giá ngay khi modal mở
                showInitialDiscountInfo(orderData);
                
                // Debug: Hiển thị cấu trúc dữ liệu
                console.log('=== CẤU TRÚC DỮ LIỆU ĐƠN HÀNG ===');
                console.log('orderData:', orderData);
                console.log('orderData.data:', orderData.data);
                console.log('orderData.data.order:', orderData.data?.order);
                console.log('orderData.data.order.discountAmount:', orderData.data?.order?.discountAmount);
                console.log('orderData.data.order.totalAmount:', orderData.data?.order?.totalAmount);
                console.log('orderData.data.order.finalAmount:', orderData.data?.order?.finalAmount);
                
                // Tìm kiếm thông tin giảm giá trong toàn bộ object
                findDiscountInfo(orderData);
                
                attachReturnProductEvents();
                
                
                updateReturnTotal('returnTotal');
                
                
                showSubmitReturnButton();
                
                
                setTimeout(() => {
                    const modal = new bootstrap.Modal(document.getElementById('returnModal'));
                    modal.show();
                }, 100);
                
            } else {
                alert('Không thể tải thông tin đơn hàng để hoàn trả!');
            }
        })
        .catch(error => {
    
            alert('Có lỗi xảy ra khi tải thông tin đơn hàng!');
        });
  };
  
     
   function resetReturnForm() {
       const returnForm = document.getElementById('returnForm');
       if (returnForm) {
           if (typeof returnForm.reset === 'function') {
               returnForm.reset();
           }
           Array.from(returnForm.elements).forEach(el => el.disabled = false);
       }
    
    // Reset thông tin giảm giá
    const summaryContainer = document.getElementById('returnSummary');
    if (summaryContainer) {
        summaryContainer.innerHTML = '';
    }
    
    // Reset biến global
    window.currentReturnOrder = null;
       
       
       const imagePreviewContainer = document.getElementById('imagePreviewContainer');
       if (imagePreviewContainer) imagePreviewContainer.innerHTML = '';
       window._returnImagesFiles = [];
       
       
       const reasonSelect = document.getElementById('returnReason');
       if (reasonSelect) reasonSelect.value = '';
       
       const descTextarea = document.getElementById('returnDescription');
       if (descTextarea) descTextarea.value = '';
       
       
       const statusNotification = document.getElementById('returnStatusNotification');
       if (statusNotification) {
           statusNotification.style.display = 'none';
       }
       
       
       const footer = document.querySelector('#returnModal .modal-footer');
       if (footer) {
           
       }
   }
  
  
  function setOrderIdInForm(orderId) {
    const returnForm = document.getElementById('returnForm');
    if (returnForm) {
        returnForm.setAttribute('data-order-id', orderId);
        
        const orderIdInput = returnForm.querySelector('input[name="orderId"]');
        if (orderIdInput) orderIdInput.value = orderId;
        
        const hiddenOrderIdInput = document.getElementById('returnOrderId');
        if (hiddenOrderIdInput) hiddenOrderIdInput.value = orderId;
    }
  }
  
  
  function renderReturnProductList(orderItems, orderData) {
    const productListContainer = document.querySelector('#returnModal .product-selection .row.g-3');
    if (!productListContainer) {

        return;
    }
    
    if (!orderItems || orderItems.length === 0) {
        productListContainer.innerHTML = '<div class="col-12 text-center text-muted">Không có sản phẩm nào trong đơn hàng</div>';
        return;
    }
    
    // Lấy thông tin đơn hàng từ orderData
    const order = orderData.data?.order;
    
    productListContainer.innerHTML = orderItems.map((item, idx) => {
        const variant = item.variant || {};
        const images = variant.images || [];
        const imageUrl = images.length > 0 ? images[0].imageUrl : '/images/no-image.png';
        const productName = variant.name || 'Sản phẩm';
        const colorName = variant.colorName || '';
        const sizeName = variant.sizeName || '';
        const attributes = [colorName, sizeName].filter(attr => attr).join(' / ');
        const maxQty = item.quantity || 1;
        const sku = variant.sku || item.sku || 'N/A';
        // Tính giá hoàn trả có tính đến giảm giá
        const itemPrice = calculateRefundPriceWithDiscount(order, item);
        
        return `
            <div class="col-12">
                <div class="d-flex align-items-center gap-3 py-3 px-3 mb-2 product-return-item" 
                     style="border-bottom:1px solid #eee; position:relative;" 
                     data-index="${idx}" 
                     data-price="${itemPrice}" 
                     data-original-price="${item.priceAtPurchase || 0}"
                     data-variant-id="${variant.variantId || ''}"
                     data-item-id="${item.id || ''}">
                     <input type="checkbox" class="form-check-input return-product-checkbox">
                     <img src="${imageUrl}" alt="product" class="rounded-3 border" width="60" height="60">
                     <div class="flex-grow-1 d-flex flex-column">
                         <label class="fw-semibold text-primary mb-0">${productName}</label>
                         <span class="text-secondary small">${attributes || 'Không có thuộc tính'}</span>
                         <span class="text-secondary small mt-1">Số lượng:${maxQty}</span>
                         <span class="text-secondary small mt-1">SKU: ${sku}</span>
                         
                         <!-- Hiển thị giá hoàn trả -->
                         <div class="mt-2">
                             ${itemPrice < (item.priceAtPurchase || 0) ? 
                                 `<span class="text-decoration-line-through text-muted small">Giá gốc: ${formatCurrency(item.priceAtPurchase || 0)}đ</span><br>` : 
                                 ''
                             }
                             <span class="fw-bold text-danger">Giá hoàn trả: ${formatCurrency(itemPrice)}đ</span>
                             ${itemPrice < (item.priceAtPurchase || 0) ? 
                                 `<br><span class="text-success small">Tiết kiệm: ${formatCurrency((item.priceAtPurchase || 0) - itemPrice)}đ</span>` : 
                                 ''
                             }
                         </div>
                     </div>
                     <div class="return-extra-inputs d-flex flex-column align-items-end ms-auto" style="min-width:150px;">
                         <div class="mb-2">
                             <label class="form-label small fw-semibold mb-1">Số lượng hoàn trả:</label>
                             <input type="number" class="form-control form-control-sm rounded-pill return-quantity-input" min="1" max="${maxQty}" value="1">
                             <small class="text-muted">Tối đa: ${maxQty}</small>
                         </div>
                         <div>
                             <label class="form-label small fw-semibold mb-1">Tình trạng sản phẩm:</label>
                             <select class="form-select form-select-sm rounded-pill return-condition-select">
                                 <option value="NEW">Mới</option>
                                 <option value="USED">Đã qua sử dụng</option>
                                 <option value="DAMAGED">Hư hỏng</option>
                             </select>
                         </div>
                     </div>
                 </div>
             </div>
         `;
    }).join('');
  }
  
  
  function attachReturnProductEvents() {
    
    document.querySelectorAll('#returnModal .product-return-item .return-product-checkbox, #returnModal .product-return-item .return-quantity-input')
        .forEach(el => {
            el.addEventListener('change', function () {
                updateReturnTotal('returnTotal');
            });
        });
    
    
    document.querySelectorAll('#returnModal .product-return-item .return-quantity-input')
        .forEach(input => {
            input.addEventListener('input', function() {
                validateReturnQuantity(this);
            });
        });
  }
  
     
   function validateReturnQuantity(input) {
     const maxQty = parseInt(input.getAttribute('max'));
     const inputValue = parseInt(input.value);
     
     if (inputValue > maxQty) {
         input.value = maxQty;
         input.classList.add('is-invalid');
         showReturnQuantityError(input, `Số lượng hoàn trả không thể vượt quá ${maxQty}`);
     } else if (inputValue < 1) {
         input.value = 1;
         input.classList.add('is-invalid');
         showReturnQuantityError(input, 'Số lượng hoàn trả phải từ 1 trở lên');
     } else {
         input.classList.remove('is-invalid');
         hideReturnQuantityError(input);
     }
     
     
     updateReturnTotal('returnTotal');
   }
  
  
  function showReturnQuantityError(input, message) {
    let errorDiv = input.parentNode.querySelector('.invalid-feedback');
    if (!errorDiv) {
        errorDiv = document.createElement('div');
        errorDiv.className = 'invalid-feedback';
        input.parentNode.appendChild(errorDiv);
    }
    errorDiv.textContent = message;
    errorDiv.style.display = 'block';
  }
  
  
  function hideReturnQuantityError(input) {
    const errorDiv = input.parentNode.querySelector('.invalid-feedback');
    if (errorDiv) {
        errorDiv.style.display = 'none';
    }
  }
  
  
  function showSubmitReturnButton() {
    const submitReturnBtn = document.getElementById('submitReturnBtn');
    if (submitReturnBtn) {
        submitReturnBtn.style.display = '';
        submitReturnBtn.disabled = false;
    }
  }
  

   
   
   function canReturnOrder(order) {
       if (!order || !order.status) return false;
       
       
       if (order.status !== 'delivered') {
           return { canReturn: false, reason: 'Chỉ có thể hoàn trả đơn hàng đã giao thành công' };
       }
       if (order.createdAt) {
           const createdDate = new Date(order.createdAt);
           const currentDate = new Date();
           const timeDifference = currentDate.getTime() - createdDate.getTime();
           const daysDifference = Math.floor(timeDifference / (1000 * 3600 * 24));
           
           if (daysDifference > 7) {
               return { canReturn: false, reason: 'Đơn hàng đã quá thời hạn hoàn trả' };
           }
       }
       
       return { canReturn: true, reason: '' };
   }
   
   
   function showReturnError(message) {
       const errorContainer = document.getElementById('returnErrorContainer');
       if (errorContainer) {
           errorContainer.innerHTML = `
               <div class="alert alert-danger alert-dismissible fade show" role="alert">
                   <i class="fas fa-exclamation-triangle me-2"></i>
                   ${message}
                   <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
               </div>
           `;
           errorContainer.style.display = 'block';
       }
   }
   
   
   function hideReturnError() {
       const errorContainer = document.getElementById('returnErrorContainer');
       if (errorContainer) {
           errorContainer.style.display = 'none';
       }
   }
   
   
   function updateSubmitButtonState() {
       const submitBtn = document.getElementById('submitReturnBtn');
       if (!submitBtn) return;
       
       const selectedProducts = getSelectedReturnProducts();
       const hasValidForm = validateReturnForm().isValid;
       
       if (selectedProducts.length > 0 && hasValidForm) {
           submitBtn.disabled = false;
           submitBtn.classList.remove('btn-secondary');
           submitBtn.classList.add('btn-danger');
           submitBtn.innerHTML = `Gửi yêu cầu hoàn trả (${selectedProducts.length} sản phẩm)`;
       } else {
           submitBtn.disabled = true;
           submitBtn.classList.remove('btn-danger');
           submitBtn.classList.add('btn-secondary');
           submitBtn.innerHTML = 'Gửi yêu cầu hoàn trả';
       }
   }
   
   
   function setupRealTimeValidation() {
       
       const reasonSelect = document.getElementById('returnReason');
       if (reasonSelect) {
           reasonSelect.addEventListener('change', updateSubmitButtonState);
       }
       
       
       const descTextarea = document.getElementById('returnDescription');
       if (descTextarea) {
           descTextarea.addEventListener('input', updateSubmitButtonState);
       }
       
       
       document.addEventListener('change', function(e) {
           if (e.target.matches('.return-product-checkbox, .return-quantity-input, .return-condition-select')) {
               updateSubmitButtonState();
           }
       });
   }


   
   function submitReturnRequest() {
       
       
       
       const orderId = document.getElementById('returnOrderId').value;
       
       if (!orderId || orderId === 'undefined') {
           alert('Không thể xác định ID đơn hàng!');
           return;
       }
       
       
       const selectedProducts = getSelectedReturnProducts();
       if (selectedProducts.length === 0) {
           alert('Vui lòng chọn ít nhất 1 sản phẩm để hoàn trả!');
           return;
       }
       
       
       const validation = validateReturnForm();
       if (!validation.isValid) {
           alert(validation.message);
           return;
       }
       
       
       const confirmMessage = `Bạn có chắc chắn muốn gửi yêu cầu hoàn trả ${selectedProducts.length} sản phẩm?`;
       if (!confirm(confirmMessage)) {
           return;
       }
       
       
       const formData = createReturnFormData(orderId, selectedProducts);
       
       
       sendReturnRequest(formData);
   }
   
   
   function getSelectedReturnProducts() {
       const selectedProducts = [];
       document.querySelectorAll('#returnModal .product-return-item').forEach(itemDiv => {
           const checkbox = itemDiv.querySelector('.return-product-checkbox');
           if (checkbox && checkbox.checked) {
               const itemId = itemDiv.getAttribute('data-item-id');
               const variantId = itemDiv.getAttribute('data-variant-id');
               const qtyInput = itemDiv.querySelector('.return-quantity-input');
               const qty = qtyInput ? parseInt(qtyInput.value) : 1;
               const conditionSelect = itemDiv.querySelector('.return-condition-select');
               const condition = conditionSelect ? conditionSelect.value : '';
               const price = parseFloat(itemDiv.getAttribute('data-price')) || 0;
               
               selectedProducts.push({
                   variantId: parseInt(variantId),
                   returnQuantity: qty,
                   productCondition: condition,
                   itemReturnReason: document.getElementById('returnReason').value || 'Lỗi sản phẩm'
               });
           }
       });
       return selectedProducts;
   }
   
   
   function validateReturnForm() {
       const reason = document.getElementById('returnReason').value;
       const description = document.getElementById('returnDescription').value;
       
       if (!reason || reason.trim() === '') {
           return { isValid: false, message: 'Vui lòng chọn lý do hoàn trả!' };
       }
       
       if (!description || description.trim() === '') {
           return { isValid: false, message: 'Vui lòng nhập mô tả chi tiết!' };
       }
       
       
       const selectedProducts = getSelectedReturnProducts();
       if (selectedProducts.length === 0) {
           return { isValid: false, message: 'Vui lòng chọn ít nhất 1 sản phẩm để hoàn trả!' };
       }
       
       
       for (let product of selectedProducts) {
           if (product.returnQuantity <= 0) {
               return { isValid: false, message: 'Số lượng hoàn trả phải lớn hơn 0!' };
           }
       }
       
       return { isValid: true, message: '' };
   }
   
   
   function createReturnFormData(orderId, selectedProducts) {
       const formData = new FormData();
       formData.append('orderId', orderId);
       formData.append('reason', document.getElementById('returnReason').value);
       formData.append('description', document.getElementById('returnDescription').value);
       formData.append('returnType', 'refund'); 
       formData.append('products', JSON.stringify(selectedProducts));
       
       const images = window._returnImagesFiles ? window._returnImagesFiles.slice(0, 5) : [];
       images.forEach((file, idx) => {
           formData.append('images', file);
       });
       
       return formData;
   }
   
   function sendReturnRequest(formData) {
       
       const submitBtn = document.getElementById('submitReturnBtn');
       if (submitBtn) {
           submitBtn.disabled = true;
           submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Đang gửi...';
       }
       
       fetch('/account/return-request', {
           method: 'POST',
           body: formData
       })
       .then(res => res.json())
       .then(data => {
           if (data.status === 'ok') {
               handleReturnRequestSuccess();
           } else {
               handleReturnRequestError(data.message);
           }
       })
       .catch((error) => {
   
           handleReturnRequestError('Có lỗi xảy ra khi gửi yêu cầu hoàn trả!');
       })
       .finally(() => {
           
           if (submitBtn) {
               submitBtn.disabled = false;
               const selectedProducts = getSelectedReturnProducts();
               submitBtn.innerHTML = selectedProducts.length > 0 
                   ? `Gửi yêu cầu hoàn trả (${selectedProducts.length} sản phẩm)`
                   : 'Gửi yêu cầu hoàn trả';
           }
       });
   }
   
   
   function handleReturnRequestSuccess() {
       const selectedProducts = getSelectedReturnProducts();
       const message = selectedProducts.length === 1 
           ? 'Gửi yêu cầu hoàn trả thành công!' 
           : `Gửi yêu cầu hoàn trả ${selectedProducts.length} sản phẩm thành công!`;
       
       alert(message);
       
       
       const modal = bootstrap.Modal.getInstance(document.getElementById('returnModal'));
       if (modal) modal.hide();
       
       
       resetReturnForm();
       resetReturnProductSelection();
       
       
       reloadOrdersAndUpdateUI();
   }
   
   
   function handleReturnRequestError(message) {
       alert('Lỗi: ' + (message || 'Không gửi được yêu cầu hoàn trả'));
   }
   
   
   function resetReturnProductSelection() {
       
       document.querySelectorAll('.return-product-checkbox').forEach(checkbox => {
           checkbox.checked = false;
       });
       
       
       document.querySelectorAll('.return-quantity-input').forEach(input => {
           input.value = 1;
       });
       
       
       document.querySelectorAll('.return-condition-select').forEach(select => {
           select.value = 'NEW';
       });
       
       
       updateReturnTotal('returnTotal');
   }
   
   
   function reloadOrdersAndUpdateUI() {
       
       const activeTab = document.querySelector('#orderHistoryTabs .nav-link.active');
       if (activeTab) {
           const status = activeTab.getAttribute('data-status');
           if (status) {
               loadOrdersByStatus(status);
           }
       }
       
       
       updateStatusCountBadges();
   }
   
   
   const submitReturnBtn = document.getElementById('submitReturnBtn');
   if (submitReturnBtn) {
       submitReturnBtn.onclick = submitReturnRequest;
   }

   
   
   
   function setupImageHandling() {
       const addImageBtn = document.getElementById('addImageBtn');
       const returnImagesInput = document.getElementById('returnImages');
       const imagePreviewContainer = document.getElementById('imagePreviewContainer');
       
       if (!addImageBtn || !returnImagesInput || !imagePreviewContainer) {
   
           return;
       }
       
       
       addImageBtn.onclick = function () {
           returnImagesInput.click();
       };
       
       
       returnImagesInput.onchange = function (e) {
           handleImageSelection(e.target.files, imagePreviewContainer);
       };
   }
   
   
   function handleImageSelection(files, container) {
       if (!files || files.length === 0) return;
       
       const newFiles = Array.from(files);
       const totalFiles = window._returnImagesFiles.length + newFiles.length;
       
       
       if (totalFiles > 5) {
           alert('Chỉ được chọn tối đa 5 ảnh!');
           return;
       }
       
       
       window._returnImagesFiles = window._returnImagesFiles.concat(newFiles);
       
       
       renderImagePreviews(container);
       
       
       const returnImagesInput = document.getElementById('returnImages');
       if (returnImagesInput) returnImagesInput.value = '';
   }
   
   
   function renderImagePreviews(container) {
       if (!container) return;
       
       container.innerHTML = '';
       window._returnImagesFiles.forEach((file, index) => {
           const reader = new FileReader();
           reader.onload = function (ev) {
               const imgContainer = document.createElement('div');
               imgContainer.className = 'position-relative d-inline-block me-2 mb-2';
               imgContainer.innerHTML = `
                   <img src="${ev.target.result}" 
                        alt="Ảnh hoàn trả" 
                        class="rounded-3 border" 
                        width="70" height="70" 
                        style="object-fit: cover;">
                   <button type="button" 
                           class="btn btn-sm btn-danger position-absolute top-0 end-0" 
                           style="width: 20px; height: 20px; padding: 0; font-size: 10px;"
                           onclick="removeReturnImage(${index})">
                       ×
                   </button>
               `;
               container.appendChild(imgContainer);
           };
           reader.readAsDataURL(file);
       });
   }
   
   
   window.removeReturnImage = function(index) {
       if (window._returnImagesFiles && window._returnImagesFiles[index]) {
           window._returnImagesFiles.splice(index, 1);
           
           
           const container = document.getElementById('imagePreviewContainer');
           if (container) {
               renderImagePreviews(container);
           }
       }
   }
   
   
   
   
   function setupReturnModalEvents() {
       const returnModal = document.getElementById('returnModal');
       if (!returnModal) return;
       
       
       returnModal.addEventListener('hidden.bs.modal', function() {
           
           
           
           resetReturnForm();
           resetReturnProductSelection();
           
           
           const submitReturnBtn = document.getElementById('submitReturnBtn');
           if (submitReturnBtn) {
               submitReturnBtn.style.display = '';
               submitReturnBtn.disabled = false;
               submitReturnBtn.innerHTML = 'Gửi yêu cầu hoàn trả';
           }
       });
       
       
       returnModal.addEventListener('show.bs.modal', function() {
           
           
           
           window._returnImagesFiles = [];
           
           
           const imagePreviewContainer = document.getElementById('imagePreviewContainer');
           if (imagePreviewContainer) {
               imagePreviewContainer.innerHTML = '';
           }
       });
   }
   
   
   
   
   function initializeReturnSystem() {
       
       
       
       setupImageHandling();
       
       
       setupReturnModalEvents();
       
       
       setupRealTimeValidation();
       
       
       const submitReturnBtn = document.getElementById('submitReturnBtn');
       if (submitReturnBtn) {
           submitReturnBtn.onclick = submitReturnRequest;
       }
       
       
       updateSubmitButtonState();
       
       
   }
   
   
   if (document.readyState === 'loading') {
       document.addEventListener('DOMContentLoaded', initializeReturnSystem);
   } else {
       initializeReturnSystem();
   }

  
  
  document.querySelectorAll('.editable-field').forEach(field => {
      const fieldText = field.querySelector('.field-text');
      const fieldEdit = field.querySelector('.field-edit');
      const input = fieldEdit.querySelector('input');

      
      fieldText.addEventListener('click', function () {
          fieldText.style.display = 'none';
          fieldEdit.style.display = 'block';
          input.focus();
      });
  });

  
  const updateProfileBtn = document.getElementById('updateProfileBtn');

  /**
   * Hàm kiểm tra các trường thông tin cá nhân
   * @param {string} name - Họ tên người dùng
   * @param {string} phone - Số điện thoại người dùng
   * @return {Object} Kết quả kiểm tra với các thuộc tính isValid và message
   */
  function validateProfileData(name, phone) {
      
      if (!name || name.trim().length === 0) {
          return {
              isValid: false,
              message: 'Vui lòng nhập họ và tên của bạn'
          };
      }

      
      if (name.trim().length < 2) {
          return {
              isValid: false,
              message: 'Họ tên phải có ít nhất 2 ký tự'
          };
      }

      if (name.trim().length > 50) {
          return {
              isValid: false,
              message: 'Họ tên không được vượt quá 50 ký tự'
          };
      }

      
      if (phone && phone.trim().length > 0) {
          const phoneValidation = validatePhone(phone);
          if (!phoneValidation.isValid) {
              return {
                  isValid: false,
                  message: phoneValidation.message
              };
          }
      }

      
      return {
          isValid: true,
          message: ''
      };
  }

  if (updateProfileBtn) {
      updateProfileBtn.addEventListener('click', function () {
          
          const nameInput = document.getElementById('customerName');
          const phoneInput = document.getElementById('customerPhone');

          const name = nameInput ? nameInput.value.trim() : '';
          const phone = phoneInput ? phoneInput.value.trim() : '';

          
          const validationResult = validateProfileData(name, phone);
          if (!validationResult.isValid) {
              alert(validationResult.message);
              return;
          }

          
          const originalBtnText = updateProfileBtn.innerHTML;
          updateProfileBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin me-2"></i>Đang cập nhật...';
          updateProfileBtn.disabled = true;

          
          const data = {
              name: name,
              phone: phone ? phone.replace(/\s+/g, '') : phone
          };

          
          fetch('/account/update-profile', {
              method: 'POST',
              headers: {
                  'Content-Type': 'application/json'
              },
              body: JSON.stringify(data)
          })
              .then(response => response.json())
              .then(result => {
                  if (result.status === 'ok') {
                      
                      document.querySelectorAll('.editable-field').forEach(field => {
                          const fieldName = field.getAttribute('data-field');
                          const fieldText = field.querySelector('.field-text');
                          const input = field.querySelector('input');

                          if (fieldName === 'name' && name) {
                              fieldText.textContent = name;
                          } else if (fieldName === 'phone') {
                              
                              fieldText.textContent = phone || 'Chưa cập nhật';
                          }

                          
                          fieldText.style.display = '';
                          field.querySelector('.field-edit').style.display = 'none';
                      });

                      
                      alert('Thành công', 'Cập nhật thông tin thành công!');
                  } else {
                      
                      const errorMessage = result.message || 'Có lỗi xảy ra khi cập nhật thông tin';
                      alert('Lỗi', errorMessage);
                  }

                  
                  updateProfileBtn.innerHTML = originalBtnText;
                  updateProfileBtn.disabled = false;
              })
              .catch(error => {
                  alert('Có lỗi xảy ra khi cập nhật thông tin');

                  
                  updateProfileBtn.innerHTML = originalBtnText;
                  updateProfileBtn.disabled = false;
              });
      });
  }

  
  document.querySelectorAll('#orderHistoryTabs button[data-bs-toggle="tab"]').forEach(tab => {
      tab.addEventListener('shown.bs.tab', function (e) {
          const status = this.getAttribute('data-status');
          if (status) {
              loadOrdersByStatus(status);
          }
      });
  });

  
  const orderHistoryTab = document.getElementById('v-pills-order-history-tab');
  if (orderHistoryTab) {
      orderHistoryTab.addEventListener('shown.bs.tab', function () {
          
          loadOrdersByStatus('pending');
      });
  }

  







function showReturnRequestDetailModal(content, cancelButton = '') {
    
    let modal = document.getElementById('returnRequestDetailModal');
    if (!modal) {
        modal = document.createElement('div');
        modal.className = 'modal fade';
        modal.id = 'returnRequestDetailModal';
        modal.setAttribute('tabindex', '-1');
        modal.setAttribute('aria-hidden', 'true');
        
        modal.innerHTML = `
            <div class="modal-dialog modal-lg modal-dialog-centered return-request-detail-modal">
                <div class="modal-content rounded-4">
                    <div class="modal-header bg-primary text-white">
                        <h5 class="modal-title">
                            <i class="fas fa-undo me-2"></i>Chi tiết yêu cầu hoàn trả
                        </h5>
                        <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
                    </div>
                    <div class="modal-body" id="returnRequestDetailContent">
                        ${content}
                    </div>
                    <div class="modal-footer">
                        <div id="returnRequestCancelButton"></div>
                        <button type="button" class="btn btn-secondary rounded-pill px-4" data-bs-dismiss="modal">
                            <i class="fas fa-times me-2"></i>Đóng
                        </button>
                    </div>
                </div>
            </div>
        `;
        
        document.body.appendChild(modal);
    } else {
        
        const contentDiv = modal.querySelector('#returnRequestDetailContent');
        const cancelButtonDiv = modal.querySelector('#returnRequestCancelButton');
        if (contentDiv) {
            contentDiv.innerHTML = content;
        }
        if (cancelButtonDiv) {
            cancelButtonDiv.innerHTML = cancelButton;
        }
    }
    
    const bsModal = new bootstrap.Modal(modal);
    modal.addEventListener('shown.bs.modal', function() {
        const cancelButtonDiv = modal.querySelector('#returnRequestCancelButton');
        if (cancelButtonDiv && cancelButton) {
            cancelButtonDiv.innerHTML = cancelButton;
        }
    });
    
    bsModal.show();
}


window.openImageModal = function(imagePath) {
    const modal = document.createElement('div');
    modal.className = 'modal fade';
    modal.innerHTML = `
        <div class="modal-dialog modal-lg modal-dialog-centered">
            <div class="modal-content">
                <div class="modal-header">
                    <h5 class="modal-title">Xem hình ảnh</h5>
                    <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                </div>
                <div class="modal-body text-center">
                    <img src="${imagePath}" alt="Hình ảnh sản phẩm lỗi" class="img-fluid" style="max-height: 70vh;">
                </div>
            </div>
        </div>
    `;
    document.body.appendChild(modal);
    const bsModal = new bootstrap.Modal(modal);
    bsModal.show();
    modal.addEventListener('hidden.bs.modal', function() {
        document.body.removeChild(modal);
    });
};

window.viewReturnRequest = function(orderId) {
    
    
    fetch(`/account/return-request/${orderId}`)
    .then(response => response.json())
    .then(data => {
        if (data.status === 'ok' && data.data) {
            const returnRequest = data.data;
            
            
            let statusText = '';
            let statusClass = '';
            let statusIcon = '';
            
            const returnStatus = (returnRequest.returnStatus || '').toLowerCase();
            switch(returnStatus) {
                case 'pending':
                    statusText = 'Chờ xử lý';
                    statusClass = 'warning';
                    statusIcon = 'fas fa-clock';
                    break;
                case 'approved':
                    statusText = 'Đã duyệt';
                    statusClass = 'success';
                    statusIcon = 'fas fa-check-circle';
                    break;
                case 'rejected':
                    statusText = 'Đã từ chối';
                    statusClass = 'danger';
                    statusIcon = 'fas fa-times-circle';
                    break;
                case 'completed':
                    statusText = 'Hoàn tất';
                    statusClass = 'info';
                    statusIcon = 'fas fa-check-double';
                    break;
                case 'cancelled':
                    statusText = 'Đã hủy';
                    statusClass = 'secondary';
                    statusIcon = 'fas fa-ban';
                    break;
                default:
                    statusText = 'Không xác định';
                    statusClass = 'secondary';
                    statusIcon = 'fas fa-question-circle';
            }
            
            
            let productsList = '';
            if (returnRequest.returnItems && returnRequest.returnItems.length > 0) {
                productsList = `
                    <div class="mb-3">
                        <strong><i class="fas fa-box me-1"></i>Sản phẩm hoàn trả:</strong>
                        <div class="ms-3">
                            ${returnRequest.returnItems.map((item, index) => `
                                <div class="return-product-item border rounded p-3 mb-2 bg-light">
                                    <div class="d-flex align-items-center gap-3">
                                        <img src="${item.images && item.images.length > 0 ? item.images[0] : (item.productImages && item.productImages.length > 0 ? item.productImages[0] : '/images/no-image.png')}" 
                                             alt="${item.productName}" class="product-image rounded" width="80" height="80" style="object-fit: cover; border-radius: 8px; border: 1px solid #dee2e6; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
                                        <div class="flex-grow-1">
                                            <div class="fw-bold text-primary mb-1">${item.productName}</div>
                                            <div class="small text-muted mb-2">
                                                <span class="sku-badge badge bg-dark">Mã sản phẩm: ${item.sku || 'N/A'}</span>
                                                ${item.color ? `<span class="badge bg-light text-dark ms-1">Màu: ${item.color}</span>` : ''}
                                                ${item.size ? `<span class="badge bg-light text-dark ms-1">Size: ${item.size}</span>` : ''}
                                            </div>
                                            <div class="d-flex gap-2 mb-2">
                                                <span class="badge bg-primary">Số lượng: ${item.returnQuantity}</span>
                                                <span class="badge bg-info">Tình trạng: ${item.productCondition || 'N/A'}</span>
                                            </div>
                                            ${item.priceAtPurchase ? `
                                            <div class="small text-success fw-bold mt-1">
                                                <i class="fas fa-tag me-1"></i>Giá: ${formatCurrency(item.priceAtPurchase)}đ
                                            </div>
                                            ` : ''}
                                        </div>
                                    </div>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                `;
            }
            
            
            let cancelButton = '';
            
            const message = `
                <div class="text-center">
                    <div class="alert alert-${statusClass} mb-3">
                        <i class="${statusIcon} me-2"></i><strong>Trạng thái:</strong> ${statusText}
                    </div>
                    <div class="text-start">
                        <div class="mb-2">
                            <strong><i class="fas fa-exclamation-triangle me-1"></i>Lý do trả hàng:</strong>
                            <div class="ms-3">${returnRequest.returnReason || 'Không có'}</div>
                        </div>
                        <div class="mb-2">
                            <strong><i class="fas fa-sticky-note me-1"></i>Ghi chú:</strong>
                            <div class="ms-3">${returnRequest.returnNote || 'Không có'}</div>
                        </div>
                        <div class="mb-2">
                            <strong><i class="fas fa-calendar me-1"></i>Ngày yêu cầu:</strong>
                            <div class="ms-3">${returnRequest.requestDate || 'Không có'}</div>
                        </div>
                        ${returnRequest.refundAmount ? `
                        <div class="mb-2">
                            <strong><i class="fas fa-money-bill-wave me-1"></i>Số tiền hoàn trả:</strong>
                            <div class="ms-3 text-success fw-bold">${formatCurrency(returnRequest.refundAmount)}đ</div>
                        </div>
                        ` : ''}
                        ${returnRequest.adminNote ? `
                        <div class="mb-2">
                            <strong><i class="fas fa-comment-dots me-1"></i>Ghi chú từ admin:</strong>
                            <div class="ms-3 text-info">${returnRequest.adminNote}</div>
                        </div>
                        ` : ''}
                        ${returnRequest.returnImages ? `
                        <div class="mb-3">
                            <strong><i class="fas fa-images me-1"></i>Hình ảnh sản phẩm lỗi:</strong>
                            <div class="ms-3 mt-2">
                                <div class="d-flex gap-2 flex-wrap">
                                    ${returnRequest.returnImages.split(',').map(imagePath => `
                                        <div class="return-image-container">
                                            <img src="${imagePath.trim()}" 
                                                 alt="Hình ảnh sản phẩm lỗi" 
                                                 class="return-image rounded border" 
                                                 style="width: 100px; height: 100px; object-fit: cover; cursor: pointer;"
                                                 onclick="openImageModal('${imagePath.trim()}')"
                                                 title="Click để xem ảnh lớn">
                                        </div>
                                    `).join('')}
                                </div>
                            </div>
                        </div>
                        ` : ''}
                        ${productsList}
                    </div>
                </div>
            `;
            
            
            showReturnRequestDetailModal(message, cancelButton);
        } else {
            alert('Không thể tải thông tin yêu cầu trả hàng');
        }
    })
    .catch(error => {

        alert('Có lỗi xảy ra khi tải thông tin yêu cầu trả hàng');
    });
};





window.openCancelOrderModal = function (orderId) {
  const cancelReasonTextarea = document.getElementById('cancelReason');
  if (cancelReasonTextarea) {
      cancelReasonTextarea.value = '';
  }
  window.currentCancelOrderId = orderId;
  const modal = new bootstrap.Modal(document.getElementById('cancelOrderModal'));
  modal.show();
}
window.confirmCancelOrder = function () {
  const orderId = window.currentCancelOrderId;
  if (!orderId) {
      alert('Không tìm thấy ID đơn hàng!');
      return;
  }
  const cancelReason = document.getElementById('cancelReason').value.trim();
  if (!cancelReason) {
      alert('Vui lòng nhập lý do hủy đơn hàng!');
      return;
  }
  fetch(`/account/orders/${orderId}/cancel`, {
      method: 'POST',
      headers: {
          'Content-Type': 'application/json'
      },
      body: JSON.stringify({
          reason: cancelReason
      })
  })
  .then(response => response.json())
  .then(data => {
      if (data.status === 'ok') {
          alert('Hủy đơn hàng thành công!');
          const modal = bootstrap.Modal.getInstance(document.getElementById('cancelOrderModal'));
          if (modal) {
              modal.hide();
          }
          
          
          const activeTab = document.querySelector('#orderHistoryTabs .nav-link.active');
          if (activeTab) {
              const status = activeTab.getAttribute('data-status');
              if (status) {
                  loadOrdersByStatus(status);
              }
          }
          
          
          const orderDetailModal = document.getElementById('orderDetailModal');
          if (orderDetailModal && orderDetailModal.classList.contains('show')) {
              
              fetch(`/account/orders/${orderId}/detail`)
                  .then(response => response.json())
                  .then(data => {
                      if (data.status === 'ok' && data.data) {
                          populateOrderDetailModal(data.data);
                      }
                  })
                  .catch(error => {
              
                  });
          }
      } else {
          alert('Lỗi: ' + (data.message || 'Không thể hủy đơn hàng'));
      }
  })
  .catch(error => {
      alert('Có lỗi xảy ra khi hủy đơn hàng');
  });
}




let currentOrderForAction = null;


function showCancelOrderModal(orderId) {
    
    fetch(`/account/orders/${orderId}/permissions`)
    .then(response => response.json())
    .then(data => {
        if (data.status === 'ok' && data.data.canCancel) {
            currentOrderForAction = orderId;
            
            
            fetch(`/account/orders/${orderId}/detail`)
            .then(response => response.json())
            .then(orderData => {
                if (orderData.status === 'ok') {
                    const order = orderData.data.order;
                    document.getElementById('cancelOrderId').textContent = '#' + order.orderId;
                    document.getElementById('cancelOrderAmount').textContent = formatCurrency(order.finalAmount) + 'đ';
                    
                    const statusBadge = document.getElementById('cancelOrderStatus');
                    statusBadge.textContent = getOrderStatusVN(order.status);
                    statusBadge.className = `badge bg-${getStatusColor(order.status)}`;
                    
                    
                    const modal = new bootstrap.Modal(document.getElementById('cancelOrderModal'));
                    modal.show();
                }
            });
        } else {
            alert('Không thể hủy đơn hàng này. Chỉ có thể hủy đơn hàng ở trạng thái "Chờ xác nhận".');
        }
    })
    .catch(error => {
        alert('Có lỗi xảy ra khi kiểm tra quyền hủy đơn hàng');
    });
}


window.showReturnRequestModal = function(orderId) {
    
    
    
    fetch(`/account/orders/${orderId}/detail`)
    .then(response => response.json())
    .then(data => {
        
        
        if (data.status === 'ok' && data.data) {
            const orderData = data.data;
            
            
            

            
            
            if (orderData.canReturn === true && orderData.daysLeftForReturn > 0) {
                
                
                
                
                
                window.openReturnModal(orderId);
                
            } else {
                
                
                
                let errorMessage = 'Không thể yêu cầu trả hàng cho đơn hàng này!';
                
                if (orderData.daysLeftForReturn === 0) {
                    errorMessage = 'Đã hết thời gian yêu cầu trả hàng (7 ngày kể từ khi nhận hàng)';
                } else if (orderData.trackingInfo && orderData.trackingInfo.trim() !== '') {
                    errorMessage = `Không thể yêu cầu trả hàng: ${orderData.trackingInfo}`;
                } else if (orderData.canReturn === false) {
                    errorMessage = 'Đơn hàng này không đủ điều kiện để yêu cầu trả hàng';
                }
                
                
                alert(errorMessage);
            }
            
        } else {

            alert('Không thể tải thông tin đơn hàng để kiểm tra quyền hoàn trả!');
        }
    })
    .catch(error => {

        alert('Có lỗi xảy ra khi kiểm tra quyền trả hàng');
    });
};





document.addEventListener('DOMContentLoaded', function() {
    
    const confirmCancelBtn = document.getElementById('confirmCancelBtn');
    if (confirmCancelBtn) {
        confirmCancelBtn.addEventListener('click', function() {
            if (currentOrderForAction) {
                const reason = document.getElementById('cancelReason').value;
                const customReason = document.getElementById('customCancelReason').value;
                
                let finalReason = '';
                if (reason === 'Khác') {
                    finalReason = customReason || 'Khác';
                } else {
                    finalReason = reason || 'Khách hàng hủy đơn hàng';
                }
                
                
                const formData = new FormData();
                formData.append('reason', finalReason);
                
                fetch(`/account/orders/${currentOrderForAction}/cancel`, {
                    method: 'POST',
                    body: formData
                })
                .then(response => response.json())
                .then(data => {
                    if (data.status === 'ok') {
                        alert('Đã hủy đơn hàng thành công!');
                        
                        
                        const modal = bootstrap.Modal.getInstance(document.getElementById('cancelOrderModal'));
                        if (modal) {
                            modal.hide();
                        }
                        
                        
                        const activeTab = document.querySelector('#orderHistoryTabs .nav-link.active');
                        if (activeTab) {
                            loadOrdersByStatus(activeTab.getAttribute('data-status'));
                        }
                        
                        
                        updateStatusCountBadges();
                        
                        
                        document.getElementById('cancelReason').value = '';
                        document.getElementById('customCancelReason').value = '';
                        document.getElementById('customCancelReasonGroup').style.display = 'none';
                        currentOrderForAction = null;
                    } else {
                        alert('Lỗi: ' + data.message);
                    }
                })
                .catch(error => {
                    alert('Có lỗi xảy ra khi hủy đơn hàng');
                });
            }
        });
    }
    
    
    const cancelReason = document.getElementById('cancelReason');
    if (cancelReason) {
        cancelReason.addEventListener('change', function() {
            const customGroup = document.getElementById('customCancelReasonGroup');
            if (this.value === 'Khác') {
                customGroup.style.display = 'block';
            } else {
                customGroup.style.display = 'none';
            }
        });
    }
    
    
    setupSearchAndFilter();
    
    
    updateStatusCountBadges();
    
    
    loadOrdersByStatus('all');
    
    
    document.querySelectorAll('#orderHistoryTabs .nav-link').forEach(tab => {
        tab.addEventListener('click', function(e) {
            e.preventDefault();
            
            
            document.querySelectorAll('#orderHistoryTabs .nav-link').forEach(t => t.classList.remove('active'));
            document.querySelectorAll('#orderHistoryContent .tab-pane').forEach(p => p.classList.remove('active', 'show'));
            
            
            this.classList.add('active');
            const targetId = this.getAttribute('href');
            const targetPane = document.querySelector(targetId);
            if (targetPane) {
                targetPane.classList.add('active', 'show');
            }
            
            
            const status = this.getAttribute('data-status');
            if (status) {
                loadOrdersByStatus(status);
            }
        });
    });
});


let searchTimeout;
function setupSearchAndFilter() {
    const searchInput = document.getElementById('orderSearchInput');
    const dateFromFilter = document.getElementById('dateFromFilter');
    const dateToFilter = document.getElementById('dateToFilter');
    
    if (searchInput) {
        searchInput.addEventListener('input', function() {
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(() => {
                applyFilters();
            }, 300);
        });
    }
    
    if (dateFromFilter) {
        dateFromFilter.addEventListener('change', applyFilters);
    }
    
    if (dateToFilter) {
        dateToFilter.addEventListener('change', applyFilters);
    }
}

function applyFilters() {
    const activeTab = document.querySelector('#orderHistoryTabs .nav-link.active');
    if (activeTab) {
        loadOrdersByStatus(activeTab.getAttribute('data-status'));
        
        updateStatusCountBadges();
    }
}

function getFilterParams() {
    const search = document.getElementById('orderSearchInput')?.value || '';
    const dateFrom = document.getElementById('dateFromFilter')?.value || '';
    const dateTo = document.getElementById('dateToFilter')?.value || '';
    
    const params = new URLSearchParams();
    if (search) params.append('search', search);
    if (dateFrom) params.append('dateFrom', dateFrom);
    if (dateTo) params.append('dateTo', dateTo);
    return params.toString();
}

// Hàm setup phone validation và auto-format
function setupPhoneValidation() {
    // Setup cho trường số điện thoại trong profile
    const customerPhoneInput = document.getElementById('customerPhone');
    if (customerPhoneInput) {
        customerPhoneInput.addEventListener('input', function() {
            formatPhoneNumber(this);
        });
        
        customerPhoneInput.addEventListener('blur', function() {
            if (this.value.trim()) {
                const validation = validatePhone(this.value);
                if (!validation.isValid) {
                    this.classList.add('is-invalid');
                    // Tạo hoặc cập nhật error message
                    let errorDiv = this.parentNode.querySelector('.invalid-feedback');
                    if (!errorDiv) {
                        errorDiv = document.createElement('div');
                        errorDiv.className = 'invalid-feedback';
                        this.parentNode.appendChild(errorDiv);
                    }
                    errorDiv.textContent = validation.message;
                } else {
                    this.classList.remove('is-invalid');
                    const errorDiv = this.parentNode.querySelector('.invalid-feedback');
                    if (errorDiv) errorDiv.remove();
                }
            }
        });
    }
    
    // Setup cho trường số điện thoại trong form thêm địa chỉ
    const addAddressPhoneInput = document.querySelector('#addAddressModal input[name="phone"]');
    if (addAddressPhoneInput) {
        addAddressPhoneInput.addEventListener('input', function() {
            formatPhoneNumber(this);
        });
        
        addAddressPhoneInput.addEventListener('blur', function() {
            if (this.value.trim()) {
                const validation = validatePhone(this.value);
                if (!validation.isValid) {
                    this.classList.add('is-invalid');
                } else {
                    this.classList.remove('is-invalid');
                }
            }
        });
    }
    
    // Setup cho trường số điện thoại trong form sửa địa chỉ
    const editAddressPhoneInput = document.getElementById('editInputPhone');
    if (editAddressPhoneInput) {
        editAddressPhoneInput.addEventListener('input', function() {
            formatPhoneNumber(this);
        });
        
        editAddressPhoneInput.addEventListener('blur', function() {
            if (this.value.trim()) {
                const validation = validatePhone(this.value);
                if (!validation.isValid) {
                    this.classList.add('is-invalid');
                } else {
                    this.classList.remove('is-invalid');
                }
            }
        });
    }
}