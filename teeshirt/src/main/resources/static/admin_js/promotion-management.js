document.addEventListener('DOMContentLoaded', function() {

    function toDateTimeString(dateStr) {

        if (!dateStr) return null;

        if (dateStr.includes('T')) return dateStr;

        return dateStr + 'T00:00:00';

    }

    function showError(message) { alert('Lỗi: ' + message); }

    function showSuccess(message) { alert(message); }


    // Enhanced validation function
    function validatePromotionForm(form) {
        // Validate name
        const name = form.name.value.trim();
        if (!name) {
            return { isValid: false, message: 'Tên chương trình không được để trống' };
        }
        if (name.length < 3) {
            return { isValid: false, message: 'Tên chương trình phải có ít nhất 3 ký tự' };
        }
        if (name.length > 100) {
            return { isValid: false, message: 'Tên chương trình không được vượt quá 100 ký tự' };
        }
        
        // Validate description
        const description = form.description.value;
        if (description && description.length > 500) {
            return { isValid: false, message: 'Mô tả không được vượt quá 500 ký tự' };
        }
        
        // Validate discount value
        const value = parseFloat(form.value.value);
        if (isNaN(value)) {
            return { isValid: false, message: 'Giá trị giảm giá không hợp lệ' };
        }
        if (value < 1) {
            return { isValid: false, message: 'Giá trị giảm giá phải từ 1%' };
        }
        if (value > 99) {
            return { isValid: false, message: 'Giá trị giảm giá không được vượt quá 99%' };
        }
        
        // Validate dates
        const startDate = new Date(form.startDate.value);
        const endDate = new Date(form.endDate.value);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        if (!form.startDate.value) {
            return { isValid: false, message: 'Ngày bắt đầu không được để trống' };
        }
        if (startDate < today) {
            return { isValid: false, message: 'Ngày bắt đầu phải từ hôm nay trở đi' };
        }
        
        if (!form.endDate.value) {
            return { isValid: false, message: 'Ngày kết thúc không được để trống' };
        }
        if (endDate <= today) {
            return { isValid: false, message: 'Ngày kết thúc phải trong tương lai' };
        }
        
        if (endDate <= startDate) {
            return { isValid: false, message: 'Ngày kết thúc phải sau ngày bắt đầu' };
        }
        
        // Validate future date limit (max 1 year)
        const maxDate = new Date();
        maxDate.setFullYear(maxDate.getFullYear() + 1);
        if (startDate > maxDate) {
            return { isValid: false, message: 'Ngày bắt đầu không được quá 1 năm trong tương lai' };
        }
        
        // Validate apply type
        const applyType = form.applyType.value;
        if (!applyType) {
            return { isValid: false, message: 'Vui lòng chọn loại áp dụng' };
        }
        
        return { isValid: true, message: '' };
    }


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

    let selectedVariantIds = [];
    let selectedCategoryIds = [];


    // Load products and categories on page load

    fetch('/api/product/admin/products-with-variants')

        .then(res => res.json())

        .then(data => { 
            // Handle both array and paged response
            allProducts = Array.isArray(data) ? data : (data.content || []);
            console.log('Loaded products:', allProducts.length);
        })
        .catch(err => console.error('Lỗi load sản phẩm:', err));



    fetch('/api/admin/category')

        .then(res => res.json())

        .then(data => { 
            // Handle both array and paged response
            allCategories = Array.isArray(data) ? data : (data.content || []);
            console.log('Loaded categories:', allCategories.length);
        })
        .catch(err => console.error('Lỗi load danh mục:', err));



    // Enhanced Product Selection Modal Functions
    function openProductSelectModal(selectedIds = []) {
        selectedVariantIds = [...selectedIds];
        const modal = new bootstrap.Modal(document.getElementById('productSelectModal'));

        
        // Show loading state
        showProductModalLoading(true);
        
        // Initialize modal
        initializeProductModal();
        
        // Render product tree
        renderProductTree();
        
        // Hide loading and show modal
        setTimeout(() => {
            showProductModalLoading(false);
        modal.show();

        }, 300);
    }

    function showProductModalLoading(show) {
        const modalBody = document.querySelector('#productSelectModal .modal-body');
        let overlay = modalBody.querySelector('.loading-overlay');
        
        if (show) {
            if (!overlay) {
                overlay = document.createElement('div');
                overlay.className = 'loading-overlay';
                overlay.innerHTML = `
                    <div class="text-center">
                        <div class="spinner-border text-primary" role="status">
                            <span class="visually-hidden">Loading...</span>
                        </div>
                        <p class="mt-2 text-muted">Đang tải danh sách sản phẩm...</p>
                    </div>
                `;
                modalBody.appendChild(overlay);
            }
            overlay.style.display = 'flex';
        } else if (overlay) {
            overlay.style.display = 'none';
        }
    }

    function initializeProductModal() {
        // Initialize category filter
        const categoryFilter = document.getElementById('categoryFilter');
        categoryFilter.innerHTML = '<option value="">Tất cả danh mục</option>';
        
        const categories = [...new Set(allProducts.flatMap(p => 
            p.categories ? p.categories.map(c => c.name) : []
        ))].sort();
        
        categories.forEach(category => {
            const option = document.createElement('option');
            option.value = category;
            option.textContent = category;
            categoryFilter.appendChild(option);
        });

        // Reset counters
        updateProductSelectionCounters();
    }

    function renderProductTree() {
        const tbody = document.getElementById('productTreeTableBody');
        tbody.innerHTML = '';
        
        

        const searchText = document.getElementById('productSearchInput').value.toLowerCase();
        const categoryFilter = document.getElementById('categoryFilter').value;
        
        const filteredProducts = allProducts.filter(product => {
            const matchesSearch = !searchText || product.name.toLowerCase().includes(searchText);
            const matchesCategory = !categoryFilter || 
                (product.categories && product.categories.some(c => c.name === categoryFilter));
            return matchesSearch && matchesCategory;
        });

        if (filteredProducts.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="8" class="text-center text-muted py-4">
                        <i class="fas fa-search me-2"></i>Không tìm thấy sản phẩm nào
                    </td>
                    </tr>

                `;

            return;
        }

        filteredProducts.forEach(product => {
            // Product row
            const productRow = document.createElement('tr');
            productRow.className = 'product-row';
            productRow.dataset.productId = product.productId;
            
            const hasVariants = product.variants && product.variants.length > 0;
            const selectedVariants = product.variants ? 
                product.variants.filter(v => selectedVariantIds.includes(v.variantId)) : [];
            const isAllSelected = hasVariants && selectedVariants.length === product.variants.length;
            const isPartiallySelected = hasVariants && selectedVariants.length > 0 && !isAllSelected;
            
            productRow.innerHTML = `
                <td>
                    <input type="checkbox" class="form-check-input product-checkbox" 
                           data-product-id="${product.productId}" 
                           ${isAllSelected ? 'checked' : ''}
                           ${isPartiallySelected ? 'indeterminate' : ''}>
                </td>
                <td><strong>${product.productId}</strong></td>
                <td>
                    ${product.images && product.images.length > 0 ? 
                        `<img src="${product.images[0].imageUrl}" class="product-thumbnail" alt="${product.name}">` :
                        `<div class="product-thumbnail-placeholder">No img</div>`
                    }
                </td>
                <td>
                    <div class="d-flex align-items-center">
                        <span class="tree-toggle me-2" data-product-id="${product.productId}">
                            ${hasVariants ? '<i class="fas fa-chevron-right"></i>' : ''}
                        </span>
                        <strong>${product.name}</strong>
                    </div>
                </td>
                <td>
                    ${product.categories ? product.categories.map(c => 
                        `<span class="badge bg-secondary me-1">${c.name}</span>`
                    ).join('') : '-'}
                </td>
                <td><strong>${parseFloat(product.basePrice).toLocaleString()}đ</strong></td>
                <td>
                    ${hasVariants ? 
                        `<span class="badge bg-info">${product.variants.length} biến thể</span>` : 
                        '<span class="badge bg-warning">Không có biến thể</span>'
                    }
                </td>
                <td>
                    <span class="badge ${product.status ? 'bg-success' : 'bg-danger'}">
                        ${product.status ? 'Hoạt động' : 'Ngừng bán'}
                    </span>
                </td>
            `;
            
            tbody.appendChild(productRow);
            
            // Add variant rows if expanded
            if (hasVariants) {
                product.variants.forEach(variant => {
                    const variantRow = document.createElement('tr');
                    variantRow.className = 'variant-row';
                    variantRow.dataset.variantId = variant.variantId;
                    variantRow.dataset.productId = product.productId;
                    variantRow.style.display = 'none';
                    
                    const isSelected = selectedVariantIds.includes(variant.variantId);
                    
                    variantRow.innerHTML = `
                        <td>
                            <input type="checkbox" class="form-check-input variant-checkbox" 
                                   value="${variant.variantId}" 
                                   data-product-id="${product.productId}"
                                   ${isSelected ? 'checked' : ''}>
                        </td>
                        <td class="text-muted">${variant.variantId}</td>
                        <td></td>
                        <td class="text-muted ps-4">
                            <i class="fas fa-circle me-2" style="font-size: 0.5em;"></i>
                            ${variant.colorName || 'N/A'} / ${variant.sizeName || 'N/A'}
                        </td>
                        <td></td>
                        <td class="text-muted">${parseFloat(variant.price || product.basePrice).toLocaleString()}đ</td>
                        <td>
                            <span class="badge bg-light text-dark">
                                ${variant.colorName || 'N/A'} / ${variant.sizeName || 'N/A'}
                            </span>
                        </td>
                        <td>
                            <span class="badge ${variant.stockQuantity > 0 ? 'bg-success' : 'bg-danger'}">
                                ${variant.stockQuantity > 0 ? 'Còn hàng' : 'Hết hàng'}
                            </span>
                        </td>
                    `;
                    
                    tbody.appendChild(variantRow);
                });
            }
        });
        
        // Attach event listeners
        attachProductTreeEventListeners();
        updateProductSelectionCounters();
    }

    function attachProductTreeEventListeners() {
        // Product checkbox events
        document.querySelectorAll('.product-checkbox').forEach(checkbox => {
            checkbox.addEventListener('change', function() {
                const productId = this.dataset.productId;
                const product = allProducts.find(p => p.productId == productId);
                
                if (product && product.variants) {
                    const variantCheckboxes = document.querySelectorAll(`.variant-checkbox[data-product-id="${productId}"]`);
                    variantCheckboxes.forEach(variantCb => {
                        variantCb.checked = this.checked;
                        if (this.checked) {
                            selectedVariantIds.push(parseInt(variantCb.value));
                        } else {
                            selectedVariantIds = selectedVariantIds.filter(id => id !== parseInt(variantCb.value));
                        }
                    });
                }
                
                updateProductSelectionCounters();
            });
        });
        
        // Variant checkbox events
        document.querySelectorAll('.variant-checkbox').forEach(checkbox => {
            checkbox.addEventListener('change', function() {
                const variantId = parseInt(this.value);
                const productId = this.dataset.productId;
                
                if (this.checked) {
                    selectedVariantIds.push(variantId);
                } else {
                    selectedVariantIds = selectedVariantIds.filter(id => id !== variantId);
                }
                
                // Update product checkbox state
                updateProductCheckboxState(productId);
                updateProductSelectionCounters();
            });
        });
        
        // Tree toggle events
        document.querySelectorAll('.tree-toggle').forEach(toggle => {
            toggle.addEventListener('click', function() {
                const productId = this.dataset.productId;
                const variantRows = document.querySelectorAll(`.variant-row[data-product-id="${productId}"]`);
                const icon = this.querySelector('i');
                
                variantRows.forEach(row => {
                    row.style.display = row.style.display === 'none' ? 'table-row' : 'none';
                });
                
                if (icon) {
                    icon.classList.toggle('fa-chevron-right');
                    icon.classList.toggle('fa-chevron-down');
                }
            });
        });
    }

    function updateProductCheckboxState(productId) {
        const productCheckbox = document.querySelector(`.product-checkbox[data-product-id="${productId}"]`);
        const variantCheckboxes = document.querySelectorAll(`.variant-checkbox[data-product-id="${productId}"]`);
        
        if (productCheckbox && variantCheckboxes.length > 0) {
            const checkedVariants = Array.from(variantCheckboxes).filter(cb => cb.checked);
            
            if (checkedVariants.length === 0) {
                productCheckbox.checked = false;
                productCheckbox.indeterminate = false;
            } else if (checkedVariants.length === variantCheckboxes.length) {
                productCheckbox.checked = true;
                productCheckbox.indeterminate = false;
            } else {
                productCheckbox.checked = false;
                productCheckbox.indeterminate = true;
            }
        }
    }

    function updateProductSelectionCounters() {
        const count = selectedVariantIds.length;
        document.getElementById('selectedCount').textContent = count;
        document.getElementById('confirmCount').textContent = count;
        
        // Show/hide summary
        const summary = document.getElementById('selectedSummary');
        const summaryContent = document.getElementById('selectedSummaryContent');
        
        if (count > 0) {
            const selectedProducts = new Set();
            allProducts.forEach(product => {
                if (product.variants) {
                    product.variants.forEach(variant => {
                        if (selectedVariantIds.includes(variant.variantId)) {
                            selectedProducts.add(product.name);
                        }
                    });
                }
            });
            
            summaryContent.innerHTML = `
                <p class="mb-2"><strong>Đã chọn ${count} biến thể từ ${selectedProducts.size} sản phẩm:</strong></p>
                <div class="d-flex flex-wrap gap-1">
                    ${Array.from(selectedProducts).map(name => 
                        `<span class="badge bg-primary">${name}</span>`
                    ).join('')}
                </div>
            `;
            summary.style.display = 'block';
        } else {
            summary.style.display = 'none';
        }
    }

    // Enhanced Category Selection Modal Functions
    function openCategorySelectModal(selectedIds = []) {
        selectedCategoryIds = [...selectedIds];
        const modal = new bootstrap.Modal(document.getElementById('categorySelectModal'));

        
        // Show loading state
        showCategoryModalLoading(true);
        
        // Initialize modal
        initializeCategoryModal();
        
        // Render category tree
        renderCategoryTree();
        
        // Hide loading and show modal
        setTimeout(() => {
            showCategoryModalLoading(false);
        modal.show();

        }, 300);
    }

    function showCategoryModalLoading(show) {
        const modalBody = document.querySelector('#categorySelectModal .modal-body');
        let overlay = modalBody.querySelector('.loading-overlay');
        
        if (show) {
            if (!overlay) {
                overlay = document.createElement('div');
                overlay.className = 'loading-overlay';
                overlay.innerHTML = `
                    <div class="text-center">
                        <div class="spinner-border text-success" role="status">
                            <span class="visually-hidden">Loading...</span>
                        </div>
                        <p class="mt-2 text-muted">Đang tải cấu trúc danh mục...</p>
                    </div>
                `;
                modalBody.appendChild(overlay);
            }
            overlay.style.display = 'flex';
        } else if (overlay) {
            overlay.style.display = 'none';
        }
    }

    function initializeCategoryModal() {
        // Reset counters
        updateCategorySelectionCounters();
    }

    function renderCategoryTree() {
        const tbody = document.getElementById('categoryTreeTableBody');
        tbody.innerHTML = '';
        
        

        const searchText = document.getElementById('categorySearchInput').value.toLowerCase();
        
        // Build category tree structure
        const categoryTree = buildCategoryTree(allCategories);
        const filteredTree = filterCategoryTree(categoryTree, searchText);
        
        if (filteredTree.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="6" class="text-center text-muted py-4">
                        <i class="fas fa-search me-2"></i>Không tìm thấy danh mục nào
                    </td>
                </tr>
            `;
            return;
        }
        
        // Render tree
        renderCategoryTreeRows(filteredTree, tbody, 0);
        
        // Attach event listeners
        attachCategoryTreeEventListeners();
        updateCategorySelectionCounters();
    }

    function buildCategoryTree(categories) {
        const categoryMap = new Map();
        const rootCategories = [];
        
        // Ensure categories is an array
        if (!Array.isArray(categories)) {
            console.warn('buildCategoryTree: categories is not an array:', categories);
            return [];
        }
        
        // Create map of all categories
        categories.forEach(category => {
            categoryMap.set(category.categoryId, {
                ...category,
                children: [],
                productCount: 0 // Will be calculated later
            });
        });
        
        // Build tree structure
        categories.forEach(category => {
            const categoryNode = categoryMap.get(category.categoryId);
            
            if (category.parent) {
                const parentNode = categoryMap.get(category.parent.categoryId);
                if (parentNode) {
                    parentNode.children.push(categoryNode);
                }
            } else {
                rootCategories.push(categoryNode);
            }
        });
        
        // Calculate product counts
        allProducts.forEach(product => {
            if (product.categories) {
                product.categories.forEach(cat => {
                    const categoryNode = categoryMap.get(cat.categoryId);
                    if (categoryNode) {
                        categoryNode.productCount++;
                    }
                });
            }
        });
        
        return rootCategories;
    }

    function filterCategoryTree(tree, searchText) {
        if (!searchText) return tree;
        
        return tree.filter(category => {
            const matchesSearch = category.name.toLowerCase().includes(searchText);
            const childrenMatch = filterCategoryTree(category.children, searchText);
            
            if (childrenMatch.length > 0) {
                category.children = childrenMatch;
                return true;
            }
            
            return matchesSearch;
        });
    }

    function renderCategoryTreeRows(categories, tbody, level) {
        categories.forEach(category => {
            const row = document.createElement('tr');
            row.className = `category-row tree-level-${level}`;
            row.dataset.categoryId = category.categoryId;
            
            const hasChildren = category.children && category.children.length > 0;
            const isSelected = selectedCategoryIds.includes(category.categoryId);
            
            row.innerHTML = `
                <td>
                    <input type="checkbox" class="form-check-input category-checkbox" 
                           value="${category.categoryId}" 
                           ${isSelected ? 'checked' : ''}>
                </td>
                    <td>${category.categoryId}</td>

                <td>
                    <div class="d-flex align-items-center">
                        <span class="tree-toggle me-2" data-category-id="${category.categoryId}">
                            ${hasChildren ? '<i class="fas fa-chevron-right"></i>' : ''}
                        </span>
                        <strong>${category.name}</strong>
                    </div>
                </td>
                <td>
                    ${category.parent ? category.parent.name : '<span class="text-muted">Danh mục gốc</span>'}
                </td>
                <td>
                    <span class="badge bg-info">${category.productCount} sản phẩm</span>
                </td>
                <td>
                    <span class="badge bg-success">Hoạt động</span>
                </td>
            `;
            
            tbody.appendChild(row);
            
            // Render children if expanded
            if (hasChildren) {
                category.children.forEach(child => {
                    const childRow = document.createElement('tr');
                    childRow.className = `category-row category-child tree-level-${level + 1}`;
                    childRow.dataset.categoryId = child.categoryId;
                    childRow.style.display = 'none';
                    
                    const isChildSelected = selectedCategoryIds.includes(child.categoryId);
                    
                    childRow.innerHTML = `
                        <td>
                            <input type="checkbox" class="form-check-input category-checkbox" 
                                   value="${child.categoryId}" 
                                   ${isChildSelected ? 'checked' : ''}>
                        </td>
                        <td>${child.categoryId}</td>
                        <td>
                            <div class="d-flex align-items-center">
                                <span class="tree-toggle me-2" data-category-id="${child.categoryId}">
                                    ${child.children && child.children.length > 0 ? '<i class="fas fa-chevron-right"></i>' : ''}
                                </span>
                                <strong>${child.name}</strong>
                            </div>
                        </td>
                    <td>${category.name}</td>

                        <td>
                            <span class="badge bg-info">${child.productCount} sản phẩm</span>
                        </td>
                        <td>
                            <span class="badge bg-success">Hoạt động</span>
                        </td>
                    `;
                    
                    tbody.appendChild(childRow);
                    
                    // Render grandchildren if any
                    if (child.children && child.children.length > 0) {
                        renderCategoryTreeRows(child.children, tbody, level + 2);
                    }
                });
            }
        });
    }

    function attachCategoryTreeEventListeners() {
        // Category checkbox events
        document.querySelectorAll('.category-checkbox').forEach(checkbox => {
            checkbox.addEventListener('change', function() {
                const categoryId = parseInt(this.value);
                
                if (this.checked) {
                    selectedCategoryIds.push(categoryId);
                } else {
                    selectedCategoryIds = selectedCategoryIds.filter(id => id !== categoryId);
                }
                
                updateCategorySelectionCounters();
            });
        });
        
        // Tree toggle events
        document.querySelectorAll('.tree-toggle').forEach(toggle => {
            toggle.addEventListener('click', function() {
                const categoryId = this.dataset.categoryId;
                const row = this.closest('tr');
                const level = parseInt(row.className.match(/tree-level-(\d+)/)?.[1] || 0);
                
                // Find all child rows
                const childRows = [];
                let nextRow = row.nextElementSibling;
                
                while (nextRow && nextRow.classList.contains('category-row')) {
                    const nextLevel = parseInt(nextRow.className.match(/tree-level-(\d+)/)?.[1] || 0);
                    if (nextLevel > level) {
                        childRows.push(nextRow);
                    } else {
                        break;
                    }
                    nextRow = nextRow.nextElementSibling;
                }
                
                // Toggle visibility
                childRows.forEach(childRow => {
                    childRow.style.display = childRow.style.display === 'none' ? 'table-row' : 'none';
                });
                
                // Toggle icon
                const icon = this.querySelector('i');
                if (icon) {
                    icon.classList.toggle('fa-chevron-right');
                    icon.classList.toggle('fa-chevron-down');
                }
            });
        });
    }

    function updateCategorySelectionCounters() {
        const count = selectedCategoryIds.length;
        document.getElementById('selectedCategoryCount').textContent = count;
        document.getElementById('confirmCategoryCount').textContent = count;
        
        // Show/hide summary
        const summary = document.getElementById('selectedCategorySummary');
        const summaryContent = document.getElementById('selectedCategorySummaryContent');
        
        if (count > 0) {
            const selectedCategoryNames = selectedCategoryIds.map(id => {
                const category = allCategories.find(c => c.categoryId === id);
                return category ? category.name : `ID: ${id}`;
            });
            
            summaryContent.innerHTML = `
                <p class="mb-2"><strong>Đã chọn ${count} danh mục:</strong></p>
                <div class="d-flex flex-wrap gap-1">
                    ${selectedCategoryNames.map(name => 
                        `<span class="badge bg-success">${name}</span>`
                    ).join('')}
                </div>
            `;
            summary.style.display = 'block';
        } else {
            summary.style.display = 'none';
        }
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
        
        

        // Enhanced Product search and filter
        const productSearchInput = document.getElementById('productSearchInput');

        if (productSearchInput) {

            productSearchInput.onkeyup = function() {

                renderProductTree();
            };
        }
        
        const categoryFilter = document.getElementById('categoryFilter');
        if (categoryFilter) {
            categoryFilter.onchange = function() {
                renderProductTree();
            };
        }
        
        // Product selection buttons
        const selectAllProductsBtn = document.getElementById('selectAllProducts');
        if (selectAllProductsBtn) {
            selectAllProductsBtn.onclick = function() {
                const checkboxes = document.querySelectorAll('#productTreeTable .variant-checkbox, #productTreeTable .product-checkbox');
                checkboxes.forEach(cb => {
                    cb.checked = true;
                    if (cb.classList.contains('variant-checkbox')) {
                        selectedVariantIds.push(parseInt(cb.value));
                    }
                });
                updateProductSelectionCounters();
            };
        }
        
        const clearAllProductsBtn = document.getElementById('clearAllProducts');
        if (clearAllProductsBtn) {
            clearAllProductsBtn.onclick = function() {
                const checkboxes = document.querySelectorAll('#productTreeTable .variant-checkbox, #productTreeTable .product-checkbox');
                checkboxes.forEach(cb => {
                    cb.checked = false;
                });
                selectedVariantIds = [];
                updateProductSelectionCounters();
            };
        }
        
        // Enhanced Category search
        const categorySearchInput = document.getElementById('categorySearchInput');

        if (categorySearchInput) {

            categorySearchInput.onkeyup = function() {

                renderCategoryTree();
            };
        }
        
        // Category selection buttons
        const selectAllCategoriesBtn = document.getElementById('selectAllCategories');
        if (selectAllCategoriesBtn) {
            selectAllCategoriesBtn.onclick = function() {
                const checkboxes = document.querySelectorAll('#categoryTreeTable .category-checkbox');
                checkboxes.forEach(cb => {
                    cb.checked = true;
                    selectedCategoryIds.push(parseInt(cb.value));
                });
                updateCategorySelectionCounters();
            };
        }
        
        const clearAllCategoriesBtn = document.getElementById('clearAllCategories');
        if (clearAllCategoriesBtn) {
            clearAllCategoriesBtn.onclick = function() {
                const checkboxes = document.querySelectorAll('#categoryTreeTable .category-checkbox');
                checkboxes.forEach(cb => {
                    cb.checked = false;
                });
                selectedCategoryIds = [];
                updateCategorySelectionCounters();
            };
        }
        
        // Enhanced Confirm buttons
        const confirmProductSelect = document.getElementById('confirmProductSelect');

        if (confirmProductSelect) {

            confirmProductSelect.onclick = function() {

                document.getElementById('variantIdsInput').value = selectedVariantIds.join(',');
                
                // Create badges for selected products
                let badges = [];

                const selectedProducts = new Set();
                
                allProducts.forEach(product => {

                    if (product.variants) {
                        const selectedVariants = product.variants.filter(v => selectedVariantIds.includes(v.variantId));
                        if (selectedVariants.length > 0) {
                            selectedProducts.add(product.name);
                            if (selectedVariants.length === product.variants.length) {
                                badges.push(`<span class='badge bg-primary me-1 mb-1'>${product.name} (Tất cả biến thể)</span>`);
                            } else {
                                badges.push(`<span class='badge bg-info me-1 mb-1'>${product.name} (${selectedVariants.length}/${product.variants.length} biến thể)</span>`);
                            }
                        }
                    }
                });
                
                document.getElementById('selectedProducts').innerHTML = badges.length > 0 ? 
                    badges.join(' ') : '<span class="text-muted">Chưa chọn biến thể nào</span>';
                
                bootstrap.Modal.getInstance(document.getElementById('productSelectModal')).hide();

            };

        }

        
        
        const confirmCategorySelect = document.getElementById('confirmCategorySelect');

        if (confirmCategorySelect) {

            confirmCategorySelect.onclick = function() {

                document.getElementById('categoryIdsInput').value = selectedCategoryIds.join(',');
                
                // Create badges for selected categories
                let badges = [];

                selectedCategoryIds.forEach(categoryId => {
                    const category = allCategories.find(c => c.categoryId === categoryId);
                    if (category) {
                        const parentName = category.parent ? ` (${category.parent.name})` : '';
                        badges.push(`<span class='badge bg-success me-1 mb-1'>${category.name}${parentName}</span>`);
                    }
                });
                
                document.getElementById('selectedCategories').innerHTML = badges.length > 0 ? 
                    badges.join(' ') : '<span class="text-muted">Chưa chọn danh mục nào</span>';
                
                bootstrap.Modal.getInstance(document.getElementById('categorySelectModal')).hide();

            };

        }

        
        
        // Promotion form submit

        const promotionForm = document.getElementById('promotionForm');

        if (promotionForm) {

            promotionForm.onsubmit = async function(e) {

                e.preventDefault();

                const form = e.target;

                
                // Enhanced validation
                const validationResult = validatePromotionForm(form);
                if (!validationResult.isValid) {
                    showError(validationResult.message);
                    return; 

                }
                
                

                const value = parseFloat(form.value.value);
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

                .then(res => res.json())
                .then(data => {
                    if (data.status === 'error') {
                        // Handle validation errors
                        if (data.data && typeof data.data === 'object') {
                            const errorMessages = Object.values(data.data).join(', ');
                            showError(errorMessages);
                        } else {
                            showError(data.message || 'Có lỗi khi lưu chương trình!');
                        }
                    } else {
                    showSuccess('Lưu chương trình thành công!');

                    window.location.reload();

                    }
                })

                .catch(err => {
                    console.error('Error:', err);
                    showError('Có lỗi khi lưu chương trình! Vui lòng thử lại.');
                });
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