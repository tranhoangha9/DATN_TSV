document.addEventListener('DOMContentLoaded', function() {
    function toDateTimeString(dateStr) {
        if (!dateStr) return null;
        if (dateStr.includes('T')) return dateStr;
        return dateStr + 'T00:00:00';
    }
    function showError(message) { alert('Lỗi: ' + message); }
    function showSuccess(message) { alert(message); }

    // --- STATUS LOGIC ---
    function getPromotionStatus(promotion) {
        const now = new Date();
        const startDate = new Date(promotion.startDate);
        const endDate = new Date(promotion.endDate);
        endDate.setHours(23, 59, 59, 999); // Set to end of day

        if (now < startDate) {
            return { text: 'Sắp diễn ra', className: 'status-scheduled' };
        } else if (now > endDate) {
            return { text: 'Đã kết thúc', className: 'status-ended' };
        } else {
            return { text: 'Đang hoạt động', className: 'status-active' };
        }
    }

    function getCouponStatus(coupon) {
        const now = new Date();
        if (coupon.endDate) {
            const endDate = new Date(coupon.endDate);
            endDate.setHours(23, 59, 59, 999);
            if (now > endDate) {
                return { text: 'Hết hạn', className: 'status-ended' };
            }
        }
        if (coupon.maxUsage && coupon.usageCount >= coupon.maxUsage) {
            return { text: 'Hết mã', className: 'status-ended' };
        }
        if (coupon.startDate) {
            const startDate = new Date(coupon.startDate);
            if (now < startDate) {
                return { text: 'Sắp diễn ra', className: 'status-scheduled' };
            }
        }
        return { text: 'Đang hoạt động', className: 'status-active' };
    }

    // --- CRUD PROMOTION ---
    let currentPromotionPage = 0;
    let currentPromotionKeyword = '';

    function loadPromotions(keyword = '', page = 0, size = 10) {
        currentPromotionPage = page;
        currentPromotionKeyword = keyword;
        let url = `/api/admin/promotion?page=${page}&size=${size}`;
        if (keyword) url += `&keyword=${encodeURIComponent(keyword)}`;
        fetch(url)
            .then(res => res.json())
            .then(data => {
                const tbody = document.querySelector('#programs .table tbody');
                tbody.innerHTML = '';
                (data.content || []).forEach((promotion, idx) => {
                    const status = getPromotionStatus(promotion);
                    tbody.innerHTML += `
                        <tr>
                            <td>#${promotion.promotionId}</td>
                            <td>${promotion.name}</td>
                            <td>Phần trăm</td>
                            <td>${promotion.discountValue}%</td>
                            <td>${promotion.startDate ? promotion.startDate.substring(0,10) : ''} - ${promotion.endDate ? promotion.endDate.substring(0,10) : ''}</td>
                            <td><span class="status-badge ${status.className}">${status.text}</span></td>
                            <td class="action-buttons">
                                <button class="btn btn-warning" data-idx="${idx}" title="Chỉnh sửa"><i class="fas fa-edit"></i></button>
                                <button class="btn btn-danger" data-idx="${idx}" title="Xóa"><i class="fas fa-trash"></i></button>
                            </td>
                        </tr>
                    `;
                });
                attachPromotionActions(data.content || []);
                renderPromotionPagination(data, keyword, size);
            });
    }

    // Thêm hàm render phân trang động cho promotion
    function renderPromotionPagination(data, keyword, size) {
        const pag = document.getElementById('promotion-pagination');
        if (!pag) return;
        pag.innerHTML = '';
        if (!data.totalPages || data.totalPages <= 1) return;
        // Previous button
        const prevLi = document.createElement('li');
        prevLi.className = 'page-item' + (data.first ? ' disabled' : '');
        const prevA = document.createElement('a');
        prevA.className = 'page-link';
        prevA.href = '#';
        prevA.innerHTML = '<i class="fas fa-chevron-left"></i>';
        prevA.onclick = function(e) {
            e.preventDefault();
            if (!data.first) loadPromotions(keyword, data.number - 1, size);
        };
        prevLi.appendChild(prevA);
        pag.appendChild(prevLi);
        // Page numbers
        for (let i = 0; i < data.totalPages; i++) {
            const li = document.createElement('li');
            li.className = 'page-item' + (i === data.number ? ' active' : '');
            const a = document.createElement('a');
            a.className = 'page-link';
            a.href = '#';
            a.textContent = (i + 1);
            a.onclick = function(e) {
                e.preventDefault();
                if (i !== data.number) loadPromotions(keyword, i, size);
            };
            li.appendChild(a);
            pag.appendChild(li);
        }
        // Next button
        const nextLi = document.createElement('li');
        nextLi.className = 'page-item' + (data.last ? ' disabled' : '');
        const nextA = document.createElement('a');
        nextA.className = 'page-link';
        nextA.href = '#';
        nextA.innerHTML = '<i class="fas fa-chevron-right"></i>';
        nextA.onclick = function(e) {
            e.preventDefault();
            if (!data.last) loadPromotions(keyword, data.number + 1, size);
        };
        nextLi.appendChild(nextA);
        pag.appendChild(nextLi);
    }
    function attachPromotionActions(data) {
        document.querySelectorAll('#programs .btn-warning').forEach(btn => {
            btn.onclick = function() {
                const idx = btn.getAttribute('data-idx');
                if (!data[idx] || !data[idx].promotionId) {
                    alert('Không tìm thấy dữ liệu chương trình giảm giá!');
                    console.error('Không tìm thấy promotionId cho idx', idx, data[idx]);
                    return;
                }
                const promotionId = data[idx].promotionId;
                fetch(`/api/admin/promotion/${promotionId}`)
                    .then(res => {
                        if (!res.ok) throw new Error('Không lấy được chi tiết chương trình!');
                        return res.json();
                    })
                    .then(fullData => {
                        openPromotionModal(true, fullData);
                    })
                    .catch(err => {
                        alert('Lỗi khi lấy chi tiết chương trình: ' + err.message);
                        console.error('Lỗi khi lấy chi tiết chương trình:', err);
                    });
            };
        });
        document.querySelectorAll('#programs .btn-danger').forEach(btn => {
            btn.onclick = function() {
                const idx = btn.getAttribute('data-idx');
                if (confirm('Bạn có chắc muốn xóa?')) {
                    fetch(`/api/admin/promotion/${data[idx].promotionId}`, { method: 'DELETE' })
                        .then(() => { showSuccess('Đã xóa!'); loadPromotions(currentPromotionKeyword, currentPromotionPage); })
                        .catch(() => showError('Lỗi khi xóa!'));
                }
            };
        });
    }
    function openPromotionModal(edit = false, data = null) {
        const modalEl = document.getElementById('addProgramModal');
        const modal = new bootstrap.Modal(modalEl);
        const form = document.getElementById('promotionForm');
        form.reset();
        form.dataset.edit = edit ? 'true' : 'false';
        if (edit && data) {
            form.promotionId.value = data.promotionId || '';
            form.name.value = data.name || '';
            form.type.value = data.type ? data.type.toLowerCase() : '';
            form.value.value = data.discountValue || '';
            form.startDate.value = data.startDate ? data.startDate.substring(0,10) : '';
            form.endDate.value = data.endDate ? data.endDate.substring(0,10) : '';
            form.description.value = data.description || '';
            // Xử lý applyType và variantIds/categoryIds
            if (data.applyType === 'single' && data.variantIds && data.variantIds.length > 0) {
                form.applyType.value = 'single';
                document.getElementById('variantIdsInput').value = data.variantIds.join(',');
                function fillBadges() {
                    let badges = [];
                    allProducts.forEach(product => {
                        (product.variants || []).forEach(variant => {
                            if (data.variantIds.includes(variant.variantId)) {
                                badges.push(`<span class='badge bg-primary me-1 mb-1'>${product.name} - ${variant.colorName || ''} / ${variant.sizeName || ''}</span>`);
                            }
                        });
                    });
                    document.getElementById('selectedProducts').innerHTML = badges.length > 0 ? badges.join(' ') : '<span class="text-muted">Chưa chọn biến thể nào</span>';
                }
                if (allProducts && allProducts.length > 0) {
                    fillBadges();
                } else {
                    fetch('/api/product/admin/products-with-variants')
                        .then(res => res.json())
                        .then(products => {
                            allProducts = products;
                            fillBadges();
                        });
                }
            } else if (data.applyType === 'category' && data.categoryIds && data.categoryIds.length > 0) {
                form.applyType.value = 'category';
                document.getElementById('categoryIdsInput').value = data.categoryIds.join(',');
                function fillCategoryBadges() {
                    let badges = [];
                    allCategories.forEach(category => {
                        if (data.categoryIds.includes(category.categoryId)) {
                            badges.push(`<span class='badge bg-success me-1 mb-1'>${category.name}</span>`);
                        }
                    });
                    document.getElementById('selectedCategories').innerHTML = badges.length > 0 ? badges.join(' ') : '<span class="text-muted">Chưa chọn danh mục nào</span>';
                }
                if (allCategories && allCategories.length > 0) {
                    fillCategoryBadges();
                } else {
                    fetch('/api/admin/category')
                        .then(res => res.json())
                        .then(categories => {
                            allCategories = categories;
                            fillCategoryBadges();
                        });
                }
            }
        } else {
            // Khi thêm mới, đảm bảo các trường đều rỗng/mặc định
            form.promotionId.value = '';
            form.name.value = '';
            form.type.value = 'PERCENTAGE';
            form.value.value = '';
            form.startDate.value = '';
            form.endDate.value = '';
            form.description.value = '';
            form.applyType.value = '';
            document.getElementById('variantIdsInput').value = '';
            document.getElementById('categoryIdsInput').value = '';
            document.getElementById('selectedProducts').innerHTML = '';
            document.getElementById('selectedCategories').innerHTML = '';
        }
        modal.show();
    }
    document.querySelector('[data-bs-target="#addProgramModal"]').onclick = function() {
        openPromotionModal(false);
    };

    // --- CHỌN SẢN PHẨM/DANH MỤC ---
    let allProducts = [];
    let allCategories = [];

    // Load products and categories on page load
    fetch('/api/product/admin/products-with-variants')
        .then(res => res.json())
        .then(products => { allProducts = products; })
        .catch(err => console.error('Lỗi load sản phẩm:', err));

    fetch('/api/admin/category')
        .then(res => res.json())
        .then(categories => { allCategories = categories; })
        .catch(err => console.error('Lỗi load danh mục:', err));

    // Product selection modal functions
    function openProductSelectModal(selectedVariantIds = []) {
        const modal = new bootstrap.Modal(document.getElementById('productSelectModal'));
        renderProductSelectTable(selectedVariantIds, '');
        modal.show();
    }

    function renderProductSelectTable(selectedVariantIds, filterText) {
        const tbody = document.getElementById('productSelectTableBody');
        tbody.innerHTML = '';
        
        const filteredProducts = allProducts.filter(product => 
            !filterText || product.name.toLowerCase().includes(filterText.toLowerCase())
        );

        filteredProducts.forEach(product => {
            (product.variants || []).forEach(variant => {
                const isSelected = selectedVariantIds.includes(variant.variantId);
                tbody.innerHTML += `
                    <tr>
                        <td><input type="checkbox" class="variant-checkbox" value="${variant.variantId}" ${isSelected ? 'checked' : ''}></td>
                        <td>${variant.variantId}</td>
                        <td>${product.name}</td>
                        <td>${variant.colorName || ''} / ${variant.sizeName || ''}</td>
                    </tr>
                `;
            });
        });
    }

    // Category selection modal functions
    function openCategorySelectModal(selectedCategoryIds = []) {
        const modal = new bootstrap.Modal(document.getElementById('categorySelectModal'));
        renderCategorySelectTable(selectedCategoryIds, '');
        modal.show();
    }

    function renderCategorySelectTable(selectedCategoryIds, filterText) {
        const tbody = document.getElementById('categorySelectTableBody');
        tbody.innerHTML = '';
        
        const filteredCategories = allCategories.filter(category => 
            !filterText || category.name.toLowerCase().includes(filterText.toLowerCase())
        );

        filteredCategories.forEach(category => {
            const isSelected = selectedCategoryIds.includes(category.categoryId);
            tbody.innerHTML += `
                <tr>
                    <td><input type="checkbox" class="category-checkbox" value="${category.categoryId}" ${isSelected ? 'checked' : ''}></td>
                    <td>${category.categoryId}</td>
                    <td>${category.name}</td>
                </tr>
            `;
        });
    }

    // --- CRUD COUPON ---
    // Thêm biến toàn cục lưu trạng thái filter
    let couponStatusFilter = '';
    let currentCouponPage = 0;
    let currentCouponKeyword = '';
    let currentCouponSize = 10;

    // Gắn sự kiện cho dropdown filter trạng thái
    const statusSelect = document.querySelector('#vouchers select.form-select');
    if (statusSelect) {
        statusSelect.addEventListener('change', function() {
            couponStatusFilter = this.value;
            loadCoupons(document.getElementById('voucherSearchInput').value);
        });
    }

    function loadCoupons(keyword = '', page = 0, size = 10) {
        currentCouponPage = page;
        currentCouponKeyword = keyword;
        currentCouponSize = size;
        let url = `/api/admin/coupon?page=${page}&size=${size}`;
        if (keyword) {
            url += `&keyword=${encodeURIComponent(keyword)}`;
        }
        fetch(url)
            .then(res => {
                if (!res.ok) {
                    throw new Error(`HTTP ${res.status}: ${res.statusText}`);
                }
                return res.json();
            })
            .then(data => {
                console.log('Raw coupon data received:', data);
                console.log('Data type:', typeof data);
                console.log('Is array:', Array.isArray(data));
                console.log('Has content property:', data && data.hasOwnProperty('content'));
                console.log('Content type:', typeof data.content);
                console.log('Content is array:', Array.isArray(data.content));
                
                const tbody = document.querySelector('#vouchers .table tbody');
                if (!tbody) {
                    console.error('Could not find voucher table tbody');
                    return;
                }
                tbody.innerHTML = '';
                
                // Ensure we have an array of coupons
                let coupons = [];
                if (data && data.content && Array.isArray(data.content)) {
                    coupons = data.content;
                    console.log('Using data.content, length:', coupons.length);
                } else if (Array.isArray(data)) {
                    coupons = data;
                    console.log('Using data directly, length:', coupons.length);
                } else if (data && data.content && !Array.isArray(data.content)) {
                    console.error('data.content exists but is not an array:', data.content);
                    showError('Dữ liệu phiếu giảm giá không hợp lệ');
                    return;
                } else {
                    console.log('No valid coupon data found, using empty array');
                    coupons = [];
                }
                
                console.log('Final coupons array:', coupons);
                
                // If no coupons, show message
                if (coupons.length === 0) {
                    tbody.innerHTML = `
                        <tr>
                            <td colspan="9" class="text-center text-muted">
                                <i class="fas fa-inbox me-2"></i>Chưa có phiếu giảm giá nào
                            </td>
                        </tr>
                    `;
                    return;
                }
                
                // Filter coupons based on status
                const filteredCoupons = coupons.filter(coupon => {
                    if (!couponStatusFilter || couponStatusFilter === '') return true;
                    const now = new Date();
                    const start = new Date(coupon.startDate);
                    const end = new Date(coupon.endDate); 
                    end.setHours(23,59,59,999);
                    
                    if (couponStatusFilter === 'active') {
                        return now >= start && now <= end && (!coupon.maxUsage || coupon.usageCount < coupon.maxUsage);
                    }
                    if (couponStatusFilter === 'used') {
                        return coupon.maxUsage && coupon.usageCount >= coupon.maxUsage;
                    }
                    if (couponStatusFilter === 'expired') {
                        return now > end;
                    }
                    return true;
                });
                
                console.log('Filtered coupons:', filteredCoupons);
                
                // If no coupons after filtering, show message
                if (filteredCoupons.length === 0) {
                    tbody.innerHTML = `
                        <tr>
                            <td colspan="9" class="text-center text-muted">
                                <i class="fas fa-filter me-2"></i>Không có phiếu giảm giá nào phù hợp với bộ lọc
                            </td>
                        </tr>
                    `;
                    return;
                }
                
                // Render filtered coupons
                filteredCoupons.forEach((coupon, idx) => {
                    console.log('Processing coupon:', coupon);
                    const status = getCouponStatus(coupon);
                    const usedInfo = coupon.maxUsage ? `<span class='${coupon.usageCount >= coupon.maxUsage ? "text-danger fw-bold" : ""}'>${coupon.usageCount || 0} / ${coupon.maxUsage}</span>` : '-';
                    const discountInfo = coupon.discountValue + '%' + (coupon.maxDiscountAmount ? ` (tối đa ${parseFloat(coupon.maxDiscountAmount).toLocaleString()}đ)` : '');
                    const conditionInfo = coupon.minOrderValue ? `Đơn hàng từ ${parseFloat(coupon.minOrderValue).toLocaleString()}đ` : 'Không có điều kiện';
                    tbody.innerHTML += `
                        <tr>
                            <td><strong>${coupon.code}</strong></td>
                            <td>Phần trăm</td>
                            <td>${discountInfo}</td>
                            <td>${usedInfo}</td>
                            <td>${conditionInfo}</td>
                            <td>${coupon.startDate ? coupon.startDate.substring(0,10) : ''}</td>
                            <td>${coupon.endDate ? coupon.endDate.substring(0,10) : ''}</td>
                            <td><span class="status-badge ${status.className}">${status.text}</span></td>
                            <td class="action-buttons">
                                <button class="btn btn-warning" data-idx="${idx}" title="Chỉnh sửa"><i class="fas fa-edit"></i></button>
                                <button class="btn btn-danger" data-idx="${idx}" title="Xóa"><i class="fas fa-trash"></i></button>
                            </td>
                        </tr>
                    `;
                });
                
                attachCouponActions(filteredCoupons);
                renderCouponPagination(data, keyword, size);
            })
            .catch(error => {
                console.error('Error loading coupons:', error);
                showError('Lỗi khi tải danh sách phiếu giảm giá: ' + error.message);
            });
    }
    function renderCouponPagination(data, keyword, size) {
        const pag = document.getElementById('voucher-pagination');
        if (!pag) return;
        pag.innerHTML = '';
        if (!data.totalPages || data.totalPages <= 1) return;
        // Previous button
        const prevLi = document.createElement('li');
        prevLi.className = 'page-item' + (data.first ? ' disabled' : '');
        const prevA = document.createElement('a');
        prevA.className = 'page-link';
        prevA.href = '#';
        prevA.innerHTML = '<i class="fas fa-chevron-left"></i>';
        prevA.onclick = function(e) {
            e.preventDefault();
            if (!data.first) loadCoupons(keyword, data.number - 1, size);
        };
        prevLi.appendChild(prevA);
        pag.appendChild(prevLi);
        // Page numbers
        for (let i = 0; i < data.totalPages; i++) {
            const li = document.createElement('li');
            li.className = 'page-item' + (i === data.number ? ' active' : '');
            const a = document.createElement('a');
            a.className = 'page-link';
            a.href = '#';
            a.textContent = (i + 1);
            a.onclick = function(e) {
                e.preventDefault();
                if (i !== data.number) loadCoupons(keyword, i, size);
            };
            li.appendChild(a);
            pag.appendChild(li);
        }
        // Next button
        const nextLi = document.createElement('li');
        nextLi.className = 'page-item' + (data.last ? ' disabled' : '');
        const nextA = document.createElement('a');
        nextA.className = 'page-link';
        nextA.href = '#';
        nextA.innerHTML = '<i class="fas fa-chevron-right"></i>';
        nextA.onclick = function(e) {
            e.preventDefault();
            if (!data.last) loadCoupons(keyword, data.number + 1, size);
        };
        nextLi.appendChild(nextA);
        pag.appendChild(nextLi);
    }
    function attachCouponActions(data) {
        // Remove existing event listeners first
        document.querySelectorAll('#vouchers .btn-warning').forEach(btn => {
            btn.onclick = null;
        });
        document.querySelectorAll('#vouchers .btn-danger').forEach(btn => {
            btn.onclick = null;
        });
        
        // Attach new event listeners
        document.querySelectorAll('#vouchers .btn-warning').forEach(btn => {
            btn.onclick = function() {
                const idx = parseInt(btn.getAttribute('data-idx'));
                console.log('Edit button clicked for idx:', idx, 'data:', data[idx]);
                if (data[idx]) {
                    openCouponModal(true, data[idx]);
                } else {
                    showError('Không tìm thấy dữ liệu phiếu giảm giá!');
                }
            };
        });
        
        document.querySelectorAll('#vouchers .btn-danger').forEach(btn => {
            btn.onclick = function() {
                const idx = parseInt(btn.getAttribute('data-idx'));
                console.log('Delete button clicked for idx:', idx, 'data:', data[idx]);
                if (data[idx] && confirm('Bạn có chắc muốn xóa phiếu giảm giá này?')) {
                    fetch(`/api/admin/coupon/${data[idx].couponId}`, { method: 'DELETE' })
                        .then(res => {
                            if (!res.ok) {
                                throw new Error('Lỗi khi xóa phiếu giảm giá');
                            }
                            showSuccess('Đã xóa phiếu giảm giá thành công!');
                            loadCoupons(currentCouponKeyword, currentCouponPage, currentCouponSize);
                        })
                        .catch(error => {
                            console.error('Error deleting coupon:', error);
                            showError('Lỗi khi xóa: ' + error.message);
                        });
                }
            };
        });
    }
    function openCouponModal(edit = false, coupon = null) {
        console.log('Opening coupon modal:', { edit, coupon });
        
        const form = document.getElementById('couponForm');
        if (!form) {
            console.error('Coupon form not found!');
            return;
        }
        
        form.reset();
        
        if (edit && coupon) {
            console.log('Editing coupon:', coupon);
            form.couponId.value = coupon.couponId;
            form.code.value = coupon.code;
            form.description.value = coupon.description || '';
            form.value.value = coupon.discountValue;
            form.minOrderValue.value = coupon.minOrderValue || '';
            form.maxDiscountAmount.value = coupon.maxDiscountAmount || '';
            form.startDate.value = coupon.startDate ? coupon.startDate.split('T')[0] : '';
            form.endDate.value = coupon.endDate ? coupon.endDate.split('T')[0] : '';
            form.maxUsage.value = coupon.maxUsage || '';
        } else {
            console.log('Creating new coupon');
            form.couponId.value = '';
            // Set default dates
            const today = new Date();
            const nextMonth = new Date();
            nextMonth.setMonth(nextMonth.getMonth() + 1);
            form.startDate.value = today.toISOString().split('T')[0];
            form.endDate.value = nextMonth.toISOString().split('T')[0];
            form.maxUsage.value = '100';
        }
        
        // Show modal using Bootstrap
        const modal = new bootstrap.Modal(document.getElementById('addVoucherModal'));
        modal.show();
    }
    document.querySelector('[data-bs-target="#addVoucherModal"]').onclick = function() {
        openCouponModal(false);
    };
    
    // Function to submit coupon form
    window.submitCouponForm = function() {
        const form = document.getElementById('couponForm');
        
        // Validate dates
        if (form.startDate.value >= form.endDate.value) {
            showError('Thời gian kết thúc phải sau thời gian bắt đầu');
            return;
        }
        
        // Validate discount value
        const discountValue = parseFloat(form.value.value);
        if (discountValue <= 0 || discountValue > 99) {
            showError('Phần trăm giảm giá phải từ 1% đến 99%');
            return;
        }
        
        // Validate max usage
        const maxUsage = parseInt(form.maxUsage.value);
        if (maxUsage <= 0) {
            showError('Số lượng phiếu phải lớn hơn 0');
            return;
        }
        
        // Validate max discount amount
        const maxDiscountAmount = form.maxDiscountAmount.value ? parseFloat(form.maxDiscountAmount.value) : null;
        if (maxDiscountAmount !== null && maxDiscountAmount <= 0) {
            showError('Giá trị giảm tối đa phải lớn hơn 0');
            return;
        }
        
        // Validate min order value
        const minOrderValue = form.minOrderValue.value ? parseFloat(form.minOrderValue.value) : null;
        if (minOrderValue !== null && minOrderValue <= 0) {
            showError('Giá trị đơn hàng tối thiểu phải lớn hơn 0');
            return;
        }
        
        // Get form data
        const formData = new FormData(form);
        const data = {
            couponId: formData.get('couponId') || null,
            code: formData.get('code'),
            description: formData.get('description'),
            discountValue: parseFloat(formData.get('value')),
            minOrderValue: minOrderValue,
            maxDiscountAmount: maxDiscountAmount,
            startDate: formData.get('startDate') + 'T00:00:00',
            endDate: formData.get('endDate') + 'T23:59:59',
            maxUsage: maxUsage,
            usageCount: 0,
            isActive: true,
            applyToCustomer: 'all',
            type: 'percentage'
        };
        
        console.log('Submitting coupon data:', data);
        
        const url = data.couponId ? `/api/admin/coupon/${data.couponId}` : '/api/admin/coupon';
        const method = data.couponId ? 'PUT' : 'POST';
        
        fetch(url, {
            method: method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        })
        .then(res => {
            if (!res.ok) {
                return res.text().then(text => {
                    console.error('Response text:', text);
                    throw new Error(`HTTP ${res.status}: ${text}`);
                });
            }
            return res.json();
        })
        .then(result => {
            showSuccess('Lưu thành công!');
            $('#addVoucherModal').modal('hide');
            loadCoupons();
        })
        .catch(error => {
            console.error('Error saving coupon:', error);
            showError('Lỗi khi lưu: ' + error.message);
        });
    };

    // --- Load thống kê động ---
    function loadPromotionStats() {
        fetch('/api/admin/promotions')
            .then(res => res.json())
            .then(data => {
                const now = new Date();
                const activePrograms = data.filter(p => {
                    const start = new Date(p.startDate);
                    const end = new Date(p.endDate);
                    return now >= start && now <= end;
                }).length;
                document.getElementById('stat-active-programs').textContent = activePrograms;
            })
            .catch(err => console.error('Lỗi load thống kê promotion:', err));

        fetch('/api/admin/promotions/coupons')
            .then(res => res.json())
            .then(data => {
                const now = new Date();
                const activeCoupons = data.filter(c => {
                    const start = new Date(c.startDate);
                    const end = new Date(c.endDate);
                    return now >= start && now <= end && (!c.maxUsage || c.usageCount < c.maxUsage);
                }).length;
                document.getElementById('stat-active-coupons').textContent = activeCoupons;
                document.getElementById('stat-total-coupons').textContent = data.length;
                
                // Tính lượt sử dụng tháng này
                const thisMonth = new Date().getMonth();
                const thisYear = new Date().getFullYear();
                const usageThisMonth = data.reduce((total, coupon) => {
                    // Giả sử usageCount là tổng số lần sử dụng
                    return total + (coupon.usageCount || 0);
                }, 0);
                document.getElementById('stat-usage-this-month').textContent = usageThisMonth;
            })
            .catch(err => console.error('Lỗi load thống kê coupon:', err));
    }

    // --- INITIALIZE ---
    
    // Initialize event listeners
    function initializeEventListeners() {
        // Add voucher button
        const addVoucherBtn = document.querySelector('[data-bs-target="#addVoucherModal"]');
        if (addVoucherBtn) {
            addVoucherBtn.onclick = function() {
                openCouponModal(false);
            };
        }
        
        // Add program button
        const addProgramBtn = document.querySelector('[data-bs-target="#addProgramModal"]');
        if (addProgramBtn) {
            addProgramBtn.onclick = function() {
                openPromotionModal(false);
            };
        }
        
        // Search buttons
        const programSearchBtn = document.getElementById('programSearchBtn');
        if (programSearchBtn) {
            programSearchBtn.onclick = () => {
                const keyword = document.getElementById('programSearchInput').value;
                loadPromotions(keyword, 0);
            };
        }
        
        const voucherSearchBtn = document.getElementById('voucherSearchBtn');
        if (voucherSearchBtn) {
            voucherSearchBtn.onclick = () => {
                const keyword = document.getElementById('voucherSearchInput').value;
                loadCoupons(keyword);
            };
        }
        
        // Search input keyup events
        const programSearchInput = document.getElementById('programSearchInput');
        if (programSearchInput) {
            programSearchInput.onkeyup = (e) => {
                if (e.key === 'Enter') {
                    loadPromotions(e.target.value, 0);
                }
            };
        }
        
        const voucherSearchInput = document.getElementById('voucherSearchInput');
        if (voucherSearchInput) {
            voucherSearchInput.onkeyup = (e) => {
                if (e.key === 'Enter') {
                    loadCoupons(e.target.value);
                }
            };
        }
        
        // Apply type change handler
        const applyTypeSelect = document.getElementById('applyType');
        if (applyTypeSelect) {
            applyTypeSelect.onchange = function() {
                const applyType = this.value;
                const productGroup = document.getElementById('productSelectGroup');
                const categoryGroup = document.getElementById('categorySelectGroup');
                
                if (productGroup) productGroup.style.display = applyType === 'single' ? 'block' : 'none';
                if (categoryGroup) categoryGroup.style.display = applyType === 'category' ? 'block' : 'none';
            };
        }
        
        // Product selection modal
        const openProductSelectBtn = document.getElementById('openProductSelectModal');
        if (openProductSelectBtn) {
            openProductSelectBtn.onclick = function() {
                const selected = (document.getElementById('variantIdsInput').value || '').split(',').map(id => parseInt(id)).filter(id => !isNaN(id));
                openProductSelectModal(selected);
            };
        }
        
        // Category selection modal
        const openCategorySelectBtn = document.getElementById('openCategorySelectModal');
        if (openCategorySelectBtn) {
            openCategorySelectBtn.onclick = function() {
                const selected = (document.getElementById('categoryIdsInput').value || '').split(',').map(id => parseInt(id)).filter(id => !isNaN(id));
                openCategorySelectModal(selected);
            };
        }
        
        // Product search input
        const productSearchInput = document.getElementById('productSearchInput');
        if (productSearchInput) {
            productSearchInput.onkeyup = function() {
                const selected = Array.from(document.querySelectorAll('.variant-checkbox:checked')).map(cb => parseInt(cb.value));
                renderProductSelectTable(selected, this.value);
            };
        }
        
        // Category search input
        const categorySearchInput = document.getElementById('categorySearchInput');
        if (categorySearchInput) {
            categorySearchInput.onkeyup = function() {
                const selected = Array.from(document.querySelectorAll('.category-checkbox:checked')).map(cb => parseInt(cb.value));
                renderCategorySelectTable(selected, this.value);
            };
        }
        
        // Confirm buttons
        const confirmProductSelect = document.getElementById('confirmProductSelect');
        if (confirmProductSelect) {
            confirmProductSelect.onclick = function() {
                const checked = Array.from(document.querySelectorAll('.variant-checkbox:checked')).map(cb => parseInt(cb.value));
                document.getElementById('variantIdsInput').value = checked.join(',');
                let badges = [];
                allProducts.forEach(product => {
                    (product.variants || []).forEach(variant => {
                        if (checked.includes(variant.variantId)) {
                            badges.push(`<span class='badge bg-primary me-1 mb-1'>${product.name} - ${variant.colorName || ''} / ${variant.sizeName || ''}</span>`);
                        }
                    });
                });
                document.getElementById('selectedProducts').innerHTML = badges.length > 0 ? badges.join(' ') : '<span class="text-muted">Chưa chọn biến thể nào</span>';
                bootstrap.Modal.getInstance(document.getElementById('productSelectModal')).hide();
            };
        }
        
        const confirmCategorySelect = document.getElementById('confirmCategorySelect');
        if (confirmCategorySelect) {
            confirmCategorySelect.onclick = function() {
                const checked = Array.from(document.querySelectorAll('.category-checkbox:checked')).map(cb => parseInt(cb.value));
                document.getElementById('categoryIdsInput').value = checked.join(',');
                let badges = [];
                allCategories.forEach(category => {
                    if (checked.includes(category.categoryId)) {
                        badges.push(`<span class='badge bg-success me-1 mb-1'>${category.name}</span>`);
                    }
                });
                document.getElementById('selectedCategories').innerHTML = badges.length > 0 ? badges.join(' ') : '<span class="text-muted">Chưa chọn danh mục nào</span>';
                bootstrap.Modal.getInstance(document.getElementById('categorySelectModal')).hide();
            };
        }
        
        // Promotion form submit
        const promotionForm = document.getElementById('promotionForm');
        if (promotionForm) {
            promotionForm.onsubmit = async function(e) {
                e.preventDefault();
                const form = e.target;
                if (form.startDate.value >= form.endDate.value) {
                    showError('Thời gian kết thúc phải sau thời gian bắt đầu');
                    return;
                }
                
                const value = parseFloat(form.value.value);
                if (value > 99) { 
                    showError('Giá trị giảm giá phần trăm không được vượt quá 99%.'); 
                    return; 
                }
                if (value < 1) { 
                    showError('Giá trị giảm giá phần trăm phải lớn hơn 0.'); 
                    return; 
                }
                
                const applyType = form.applyType.value;
                let variantIds = [];
                let categoryIds = [];
                
                if (applyType === 'single') {
                    variantIds = document.getElementById('variantIdsInput').value ? document.getElementById('variantIdsInput').value.split(',').map(id => parseInt(id.trim())).filter(id => !isNaN(id)) : [];
                    if (!variantIds.length) {
                        showError('Vui lòng chọn ít nhất một biến thể sản phẩm để áp dụng khuyến mãi');
                        return;
                    }
                }
                if (applyType === 'category') {
                    categoryIds = document.getElementById('categoryIdsInput').value ? document.getElementById('categoryIdsInput').value.split(',').map(id => parseInt(id.trim())).filter(id => !isNaN(id)) : [];
                    if (!categoryIds.length) {
                        showError('Vui lòng chọn ít nhất một danh mục để áp dụng khuyến mãi');
                        return;
                    }
                }

                const data = {
                    promotionId: form.promotionId.value || null,
                    name: form.name.value,
                    type: 'PERCENTAGE',
                    discountValue: value,
                    startDate: toDateTimeString(form.startDate.value),
                    endDate: toDateTimeString(form.endDate.value),
                    description: form.description.value,
                    isActive: true,
                    applyType: applyType,
                    variantIds: applyType === 'single' ? variantIds : [],
                    categoryIds: applyType === 'category' ? categoryIds : []
                };
                
                const method = form.dataset.edit === 'true' ? 'PUT' : 'POST';
                const url = method === 'POST' ? '/api/admin/promotion' : `/api/admin/promotion/${data.promotionId}`;
                
                fetch(url, {
                    method: method,
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(data)
                })
                .then(res => {
                    if (!res.ok) return res.text().then(text => { throw new Error(text); });
                    return res.json();
                })
                .then(() => {
                    showSuccess('Lưu chương trình thành công!');
                    window.location.reload();
                })
                .catch(err => showError('Có lỗi khi lưu chương trình! ' + err.message));
            };
        }
    }
    
    // Load initial data
    loadPromotions();
    loadCoupons();
    loadPromotionStats();
    
    // Initialize event listeners after a short delay to ensure DOM is ready
    setTimeout(initializeEventListeners, 100);
});