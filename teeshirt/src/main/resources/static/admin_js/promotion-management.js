// Sử dụng notification utilities từ notification-utils.js







document.addEventListener('DOMContentLoaded', function() {
    // Sử dụng apiCall từ notification-utils.js

    function toDateTimeString(dateStr) {
        if (!dateStr) return null;
        if (dateStr.includes('T')) return dateStr;
        return dateStr + 'T00:00:00';
    }

    

    

    


    // Function để hiển thị thông tin chi tiết về kết quả áp dụng promotion
    function showPromotionResultDetails(data) {
        if (!data.warningMessage) return;
        
        // Tạo modal hiển thị thông tin chi tiết
        const modalHTML = `
            <div class="modal fade" id="promotionResultModal" tabindex="-1">
                <div class="modal-dialog modal-lg">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h5 class="modal-title">
                                <i class="fas fa-info-circle text-info me-2"></i>
                                Kết quả áp dụng chương trình giảm giá
                            </h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <div class="alert alert-info">
                                <i class="fas fa-info-circle me-2"></i>
                                ${data.warningMessage}
                            </div>
                            <div class="row">
                                <div class="col-md-6">
                                    <div class="card border-success">
                                        <div class="card-header bg-success text-white">
                                            <i class="fas fa-check-circle me-2"></i>
                                            Sản phẩm đã áp dụng thành công
                                        </div>
                                        <div class="card-body">
                                            <p class="mb-0">Chương trình đã được áp dụng cho các sản phẩm thuộc danh mục đã chọn.</p>
                                        </div>
                                    </div>
                                </div>
                                <div class="col-md-6">
                                    <div class="card border-warning">
                                        <div class="card-header bg-warning text-dark">
                                            <i class="fas fa-exclamation-triangle me-2"></i>
                                            Sản phẩm bị bỏ qua
                                        </div>
                                        <div class="card-body">
                                            <p class="mb-0">Một số sản phẩm đã có chương trình khác trong thời gian này.</p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Đóng</button>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        // Thêm modal vào body nếu chưa có
        if (!document.getElementById('promotionResultModal')) {
            document.body.insertAdjacentHTML('beforeend', modalHTML);
        }
        
        // Hiển thị modal
        const modal = new bootstrap.Modal(document.getElementById('promotionResultModal'));
        modal.show();
    }
    
    function createToastContainer() {
        const container = document.createElement('div');
        container.className = 'toast-container position-fixed top-0 end-0 p-3';
        container.style.zIndex = '9999';
        document.body.appendChild(container);
        return container;
    }

    
    function validatePromotionForm(form) {
        const errors = [];
        
        // Validate name
        const name = form.name.value.trim();
        if (!name) {
            errors.push({ field: 'name', message: 'Tên chương trình không được để trống' });
        } else if (name.length < 3) {
            errors.push({ field: 'name', message: 'Tên chương trình phải có ít nhất 3 ký tự' });
        } else if (name.length > 100) {
            errors.push({ field: 'name', message: 'Tên chương trình không được vượt quá 100 ký tự' });
        } else if (!/^[a-zA-ZÀ-ỹ0-9\s\-\_\(\)]+$/.test(name)) {
            errors.push({ field: 'name', message: 'Tên chương trình chỉ được chứa chữ cái, số và một số ký tự đặc biệt' });
        }
        
        // Validate description
        const description = form.description.value.trim();
        if (description && description.length > 500) {
            errors.push({ field: 'description', message: 'Mô tả không được vượt quá 500 ký tự' });
        }
        
        // Enhanced discount validation
        const value = parseFloat(form.value.value);
        if (isNaN(value) || value <= 0) {
            errors.push({ field: 'value', message: 'Giá trị giảm giá phải là số dương' });
        } else if (value < 1) {
            errors.push({ field: 'value', message: 'Giá trị giảm giá phải từ 1%' });
        } else if (value > 80) {
            errors.push({ field: 'value', message: 'Giá trị giảm giá không được vượt quá 80%' });
        } else if (value % 1 !== 0 && value.toString().split('.')[1].length > 2) {
            errors.push({ field: 'value', message: 'Giá trị giảm giá tối đa 2 chữ số thập phân' });
        }
        
        // Enhanced date validation
        const startDate = new Date(form.startDate.value);
        const endDate = new Date(form.endDate.value);
        const now = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        
        if (!form.startDate.value) {
            errors.push({ field: 'startDate', message: 'Ngày bắt đầu không được để trống' });
        } else {
            // Kiểm tra xem có phải đang edit promotion không
            const isEditing = form.dataset.edit === 'true';
            const originalStartDate = form.dataset.originalStartDate;
            
            if (isEditing && originalStartDate) {
                // Nếu đang edit và có ngày bắt đầu gốc, cho phép giữ nguyên hoặc thay đổi thành ngày trong tương lai
                const originalDate = new Date(originalStartDate);
                if (startDate < today && startDate.getTime() !== originalDate.getTime()) {
                    errors.push({ field: 'startDate', message: 'Ngày bắt đầu mới phải từ hôm nay trở đi' });
                }
            } else if (!isEditing && startDate < today) {
                // Nếu tạo mới, ngày bắt đầu phải từ hôm nay trở đi
                errors.push({ field: 'startDate', message: 'Ngày bắt đầu phải từ hôm nay trở đi' });
            }
        }
        
        if (!form.endDate.value) {
            errors.push({ field: 'endDate', message: 'Ngày kết thúc không được để trống' });
        } else if (endDate <= today) {
            errors.push({ field: 'endDate', message: 'Ngày kết thúc phải trong tương lai' });
        }
        
        if (form.startDate.value && form.endDate.value) {
            if (endDate <= startDate) {
                errors.push({ field: 'endDate', message: 'Ngày kết thúc phải sau ngày bắt đầu ít nhất 1 ngày' });
            }
            
            // Check minimum duration (1 day)
            const diffTime = endDate.getTime() - startDate.getTime();
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
            if (diffDays < 1) {
                errors.push({ field: 'endDate', message: 'Chương trình khuyến mãi phải kéo dài ít nhất 1 ngày' });
            }
            
            // Check maximum duration (1 year)
            if (diffDays > 365) {
                errors.push({ field: 'endDate', message: 'Chương trình khuyến mãi không được kéo dài quá 1 năm' });
            }
        }
        
        // Validate apply target
        const applyType = form.applyType ? form.applyType.value : '';
        if (!applyType) {
            errors.push({ field: 'applyType', message: 'Vui lòng chọn loại áp dụng (sản phẩm cụ thể hoặc danh mục)' });
        } else if (applyType === 'product') {
            // Check if any products are selected
            const variantIdsInput = document.getElementById('variantIdsInput');
            const selectedVariantIds = variantIdsInput.value ? variantIdsInput.value.split(',').map(id => id.trim()).filter(id => id !== '') : [];
            if (selectedVariantIds.length === 0) {
                errors.push({ field: 'products', message: 'Vui lòng chọn ít nhất 1 sản phẩm để áp dụng giảm giá' });
            } else if (selectedVariantIds.length > 50) {
                errors.push({ field: 'products', message: 'Không thể chọn quá 50 sản phẩm cho 1 chương trình khuyến mãi' });
            }
        } else if (applyType === 'category') {
            // Check if any categories are selected
            const categoryIdsInput = document.getElementById('categoryIdsInput');
            const selectedCategoryIds = categoryIdsInput.value ? categoryIdsInput.value.split(',').map(id => id.trim()).filter(id => id !== '') : [];
            if (selectedCategoryIds.length === 0) {
                errors.push({ field: 'categories', message: 'Vui lòng chọn ít nhất 1 danh mục để áp dụng giảm giá' });
            } else if (selectedCategoryIds.length > 10) {
                errors.push({ field: 'categories', message: 'Không thể chọn quá 10 danh mục cho 1 chương trình khuyến mãi' });
            }
        }
        
        // Display field-specific errors
        clearFieldErrors();
        if (errors.length > 0) {
            errors.forEach(error => {
                displayFieldError(error.field, error.message);
            });
            return { 
                isValid: false, 
                message: `Có ${errors.length} lỗi cần sửa`, 
                errors: errors 
            };
        }
        
        return { isValid: true, message: '', errors: [] };
    }
    
    function clearFieldErrors() {
        document.querySelectorAll('.field-error').forEach(error => error.remove());
        document.querySelectorAll('.is-invalid').forEach(field => field.classList.remove('is-invalid'));
    }
    
    function displayFieldError(fieldName, message) {
        const field = document.querySelector(`[name="${fieldName}"]`) || 
                     document.getElementById(fieldName) ||
                     document.querySelector(`#${fieldName}`);
        
        if (field) {
            field.classList.add('is-invalid');
            
            // Create error message element
            const errorDiv = document.createElement('div');
            errorDiv.className = 'field-error invalid-feedback d-block';
            errorDiv.textContent = message;
            
            // Insert after field or field's parent
            const container = field.closest('.form-group') || field.closest('.mb-3') || field.parentElement;
            container.appendChild(errorDiv);
        }
    }

    
    function getPromotionStatus(promotion) {
        const now = new Date();
        const startDate = new Date(promotion.startDate);
        const endDate = new Date(promotion.endDate);
        endDate.setHours(23, 59, 59, 999); 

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

    
    let currentPromotionPage = 0;
    let currentPromotionKeyword = '';

    function loadPromotions(keyword = '', page = 0, size = 10) {
        currentPromotionPage = page;
        currentPromotionKeyword = keyword;
        let url = `/api/admin/promotion?page=${page}&size=${size}`;
        if (keyword) url += `&keyword=${encodeURIComponent(keyword)}`;
        apiCall(url)
            .then(data => {
                if (data) {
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
                }
            })
            .catch(err => {
                console.error('Lỗi khi tải danh sách promotion:', err);
                showError('Không thể tải danh sách chương trình giảm giá');
            });
    }

    
    function renderPromotionPagination(data, keyword, size) {
        const pag = document.getElementById('promotion-pagination');
        if (!pag) return;
        pag.innerHTML = '';
        if (!data.totalPages || data.totalPages <= 1) return;
        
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
                apiCall(`/api/admin/promotion/${promotionId}`)
                    .then(fullData => {
                        if (fullData) {
                            openPromotionModal(true, fullData);
                        }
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
                const promotionId = data[idx].promotionId;
                const promotionName = data[idx].name;
                
                if (confirm(`Bạn có chắc muốn xóa chương trình "${promotionName}"?\n\nLưu ý: Hành động này sẽ:\n- Xóa tất cả liên kết với sản phẩm\n- Xóa tất cả liên kết với danh mục\n- Reset giá khuyến mãi về giá gốc\n- Không thể hoàn tác!`)) {
                    // Hiển thị loading
                    btn.disabled = true;
                    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Đang xóa...';
                    
                    // Hàm xóa promotion với retry logic
                    const deletePromotion = async (retryCount = 0) => {
                        try {
                            const response = await apiCall(`/api/admin/promotion/${promotionId}`, { method: 'DELETE' });
                            
                            if (response && response.status === 'success') {
                                showSuccess(response.message || 'Đã xóa chương trình giảm giá thành công!'); 
                                
                                // Reload danh sách sau khi xóa thành công
                                if (data !== null) {
                                    await loadPromotions(currentPromotionKeyword, currentPromotionPage); 
                                }
                                
                                console.log('=== Xóa promotion thành công ===');
                            } else {
                                throw new Error(response?.message || 'Lỗi khi xóa chương trình giảm giá!');
                            }
                        } catch (error) {
                            console.error('Lỗi khi xóa promotion (lần thử ' + (retryCount + 1) + '):', error);
                            
                            // Nếu lỗi và chưa retry quá 2 lần, thử lại
                            if (retryCount < 2) {
                                console.log('=== Thử lại lần ' + (retryCount + 1) + ' ===');
                                await new Promise(resolve => setTimeout(resolve, 1000)); // Đợi 1 giây
                                return deletePromotion(retryCount + 1);
                            } else {
                                // Đã retry hết, hiển thị lỗi
                                showError('Không thể xóa chương trình giảm giá sau 3 lần thử. Vui lòng kiểm tra lại hoặc liên hệ admin!');
                                throw error;
                            }
                        }
                    };
                    
                    // Thực hiện xóa
                    deletePromotion()
                        .catch((error) => {
                            console.error('Lỗi cuối cùng khi xóa promotion:', error);
                        })
                        .finally(() => {
                            // Reset button về trạng thái ban đầu
                            btn.disabled = false;
                            btn.innerHTML = '<i class="fas fa-trash"></i>';
                        });
                }
            };
        });
    }
    function openPromotionModal(edit = false, data = null) {
        const modalEl = document.getElementById('addProgramModal');
        const modal = new bootstrap.Modal(modalEl);
        const form = document.getElementById('promotionForm');

        // Clear validation messages khi mở modal
        clearFieldErrors();
        
        form.reset();
        form.dataset.edit = edit ? 'true' : 'false';

        
        const modalTitle = modalEl.querySelector('.modal-title');
        if (edit) {
            modalTitle.innerHTML = '<i class="fas fa-edit me-2"></i>Sửa chương trình giảm giá';
        } else {
            modalTitle.innerHTML = '<i class="fas fa-plus-circle me-2"></i>Thêm chương trình giảm giá mới';
        }
        
        if (edit && data) {
            
            form.promotionId.value = data.promotionId || '';
            form.name.value = data.name || '';
            form.value.value = data.discountValue || '';
            form.startDate.value = data.startDate ? data.startDate.substring(0,10) : '';
            form.endDate.value = data.endDate ? data.endDate.substring(0,10) : '';
            form.description.value = data.description || '';
            
            // Lưu ngày bắt đầu gốc để validate
            form.dataset.originalStartDate = data.startDate ? data.startDate.substring(0,10) : '';
            
            
            const statusInfo = document.createElement('div');
            statusInfo.className = 'alert alert-info mb-3';
            
            
            // Xác định loại áp dụng dựa trên dữ liệu thực tế
            let applyType = 'unknown';
            let applyInfo = '';
            
            if (data.categoryIds && data.categoryIds.length > 0) {
                // Nếu có categoryIds, đây là promotion áp dụng cho danh mục
                applyType = 'category';
                applyInfo = `<strong>Áp dụng cho:</strong> <span class="badge bg-success">${data.categoryIds.length} danh mục</span>`;
            } else if (data.variantIds && data.variantIds.length > 0) {
                // Nếu có variantIds, đây là promotion áp dụng cho sản phẩm cụ thể
                applyType = 'single';
                applyInfo = `<strong>Áp dụng cho:</strong> <span class="badge bg-primary">${data.variantIds.length} biến thể sản phẩm</span>`;
            } else {
                applyInfo = `<strong>Áp dụng cho:</strong> <span class="text-muted">Chưa thiết lập</span>`;
            }
            
            
            let productCount = data.productIds ? data.productIds.length : 0;
            let variantCount = data.variantIds ? data.variantIds.length : 0;
            let categoryCount = data.categoryIds ? data.categoryIds.length : 0;
            
            let detailInfo = '';
            if (applyType === 'single') {
                detailInfo = `<strong>Số sản phẩm:</strong> <span class="badge bg-info">${productCount}</span> | <strong>Số biến thể:</strong> <span class="badge bg-info">${variantCount}</span>`;
            } else if (applyType === 'category') {
                detailInfo = `<strong>Số danh mục:</strong> <span class="badge bg-info">${categoryCount}</span> | <strong>Số biến thể:</strong> <span class="badge bg-info">${variantCount}</span>`;
            }
            
            statusInfo.innerHTML = `
                <div class="row">
                    <div class="col-md-6">
                        <strong>ID:</strong> <span>${data.promotionId}</span><br>
                        <strong>Trạng thái:</strong> <span class="badge ${data.isActive ? 'bg-success' : 'bg-secondary'}">${data.isActive ? 'Đang hoạt động' : 'Không hoạt động'}</span><br>
                        <strong>Loại giảm giá:</strong> <span>Phần trăm (%)</span><br>
                        ${applyInfo}
                    </div>
                    <div class="col-md-6">
                        <strong>Ngày tạo:</strong> <span>${data.createdDate ? new Date(data.createdDate).toLocaleDateString('vi-VN') : 'N/A'}</span><br>
                        <strong>Ngày cập nhật:</strong> <span>${data.updatedDate ? new Date(data.updatedDate).toLocaleDateString('vi-VN') : 'N/A'}</span><br>
                        <strong>Thời gian áp dụng:</strong> <span>${data.startDate ? new Date(data.startDate).toLocaleDateString('vi-VN') : 'N/A'} - ${data.endDate ? new Date(data.endDate).toLocaleDateString('vi-VN') : 'N/A'}</span>
                    </div>
                </div>
                ${detailInfo ? `<div class="row mt-2"><div class="col-12">${detailInfo}</div></div>` : ''}
            `;
            
            
            const oldStatusInfo = modalEl.querySelector('.alert-info');
            if (oldStatusInfo) {
                oldStatusInfo.remove();
            }
            
            
            const modalBody = modalEl.querySelector('.modal-body');
            modalBody.insertBefore(statusInfo, modalBody.firstChild);

            
            // Xử lý hiển thị form dựa trên loại áp dụng thực tế
            if (applyType === 'category' && data.categoryIds && data.categoryIds.length > 0) {
                // Promotion áp dụng cho danh mục
                form.applyType.value = 'category';
                document.getElementById('categoryIdsInput').value = data.categoryIds.join(',');
                
                // Hiển thị danh mục đã chọn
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
                    apiCall('/api/admin/category')
                        .then(data => {
                            if (data) {
                                allCategories = Array.isArray(data) ? data : (data.content || []);
                                fillCategoryBadges();
                            }
                        });
                }
                
                // Hiển thị group danh mục, ẩn group sản phẩm
                document.getElementById('categorySelectGroup').style.display = 'block';
                document.getElementById('productSelectGroup').style.display = 'none';
                
            } else if (applyType === 'single' && data.variantIds && data.variantIds.length > 0) {
                // Promotion áp dụng cho sản phẩm cụ thể
                form.applyType.value = 'single';
                document.getElementById('variantIdsInput').value = data.variantIds.join(',');
                
                // Hiển thị sản phẩm đã chọn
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
                        .then(data => {
                            allProducts = Array.isArray(data) ? data : (data.content || []);
                            fillBadges();
                        });
                }
                
                // Hiển thị group sản phẩm, ẩn group danh mục
                document.getElementById('productSelectGroup').style.display = 'block';
                document.getElementById('categorySelectGroup').style.display = 'none';
            } else {
                // Không có dữ liệu áp dụng
                document.getElementById('productSelectGroup').style.display = 'none';
                document.getElementById('categorySelectGroup').style.display = 'none';
            }

        } else {
            
            form.promotionId.value = '';
            form.name.value = '';
            form.value.value = '';
            form.startDate.value = '';
            form.endDate.value = '';
            form.description.value = '';
            form.applyType.value = '';
            document.getElementById('variantIdsInput').value = '';
            document.getElementById('categoryIdsInput').value = '';
            document.getElementById('selectedProducts').innerHTML = '';
            document.getElementById('selectedCategories').innerHTML = '';

            
            document.getElementById('productSelectGroup').style.display = 'none';
            document.getElementById('categorySelectGroup').style.display = 'none';
            
            
            const oldStatusInfo = modalEl.querySelector('.alert-info');
            if (oldStatusInfo) {
                oldStatusInfo.remove();
            }
        }

        modal.show();
    }
    document.querySelector('[data-bs-target="#addProgramModal"]').onclick = function() {
        openPromotionModal(false);
    };

    
    let allProducts = [];
    let allCategories = [];
    let selectedVariantIds = [];
    let selectedCategoryIds = [];

    
    fetch('/api/product/admin/products-with-variants')
        .then(res => res.json())
        .then(data => { 
            
            allProducts = Array.isArray(data) ? data : (data.content || []);
            
        })
        .catch(err => console.error('Lỗi load sản phẩm:', err));

    apiCall('/api/admin/category')
        .then(data => { 
            if (data) {
                allCategories = Array.isArray(data) ? data : (data.content || []);
            }
        })
        .catch(err => console.error('Lỗi load danh mục:', err));

    
    function openProductSelectModal(selectedIds = []) {
        selectedVariantIds = [...selectedIds];
        const modal = new bootstrap.Modal(document.getElementById('productSelectModal'));
        
        showProductModalLoading(true);
        
        // Load products if not already loaded
        if (!allProducts || allProducts.length === 0) {
            apiCall('/api/admin/product')
                .then(data => {
                    if (data) {
                        allProducts = Array.isArray(data) ? data : (data.content || []);
                        console.log('Loaded products:', allProducts);
                        
                        initializeProductModal();
                        renderProductTree();
                        showProductModalLoading(false);
                        modal.show();
                    }
                })
                .catch(error => {
                    console.error('Error loading products:', error);
                    showProductModalLoading(false);
                    
                    const tbody = document.getElementById('productTreeTableBody');
                    tbody.innerHTML = `
                        <tr>
                            <td colspan="8" class="text-center text-danger py-4">
                                <i class="fas fa-exclamation-triangle me-2"></i>Lỗi khi tải sản phẩm: ${error.message}
                            </td>
                        </tr>
                    `;
                    
                    modal.show();
                });
        } else {
            initializeProductModal();
            renderProductTree();
            setTimeout(() => {
                showProductModalLoading(false);
                modal.show();
            }, 300);
        }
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
        
        
        attachProductTreeEventListeners();
        updateProductSelectionCounters();
    }

    function attachProductTreeEventListeners() {
        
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
        
        
        document.querySelectorAll('.variant-checkbox').forEach(checkbox => {
            checkbox.addEventListener('change', function() {
                const variantId = parseInt(this.value);
                const productId = this.dataset.productId;
                
                if (this.checked) {
                    selectedVariantIds.push(variantId);
                } else {
                    selectedVariantIds = selectedVariantIds.filter(id => id !== variantId);
                }
                
                
                updateProductCheckboxState(productId);
                updateProductSelectionCounters();
            });
        });
        
        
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

    
    function openCategorySelectModal(selectedIds = []) {
        selectedCategoryIds = [...selectedIds];
        const modal = new bootstrap.Modal(document.getElementById('categorySelectModal'));
        
        showCategoryModalLoading(true);
        
        // Load categories if not already loaded
        if (!allCategories || allCategories.length === 0) {
            fetch('/api/admin/category')
                .then(res => {
                    if (!res.ok) {
                        throw new Error(`HTTP ${res.status}: ${res.statusText}`);
                    }
                    return res.json();
                })
                .then(data => {
                    allCategories = Array.isArray(data) ? data : (data.content || []);
                    console.log('Loaded categories:', allCategories);
                    
                    initializeCategoryModal();
                    renderCategoryTree();
                    showCategoryModalLoading(false);
                    modal.show();
                })
                .catch(error => {
                    console.error('Error loading categories:', error);
                    showCategoryModalLoading(false);
                    
                    const tbody = document.getElementById('categoryTreeTableBody');
                    tbody.innerHTML = `
                        <tr>
                            <td colspan="6" class="text-center text-danger py-4">
                                <i class="fas fa-exclamation-triangle me-2"></i>Lỗi khi tải danh mục: ${error.message}
                            </td>
                        </tr>
                    `;
                    
                    modal.show();
                });
        } else {
            initializeCategoryModal();
            renderCategoryTree();
            setTimeout(() => {
                showCategoryModalLoading(false);
                modal.show();
            }, 300);
        }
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
        
        updateCategorySelectionCounters();
    }

    function renderCategoryTree() {
        const tbody = document.getElementById('categoryTreeTableBody');
        tbody.innerHTML = '';

        const searchText = document.getElementById('categorySearchInput').value.toLowerCase();
        
        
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
        
        
        renderCategoryTreeRows(filteredTree, tbody, 0);
        
        
        attachCategoryTreeEventListeners();
        updateCategorySelectionCounters();
    }

    function buildCategoryTree(categories) {
        const categoryMap = new Map();
        const rootCategories = [];
        
        
        if (!Array.isArray(categories)) {
            console.warn('buildCategoryTree: categories is not an array:', categories);
            return [];
        }
        
        
        categories.forEach(category => {
            categoryMap.set(category.categoryId, {
                ...category,
                children: [],
                productCount: 0 
            });
        });
        
        
        categories.forEach(category => {
            const categoryNode = categoryMap.get(category.categoryId);
            
            if (category.parentId) {
                const parentNode = categoryMap.get(category.parentId);
                if (parentNode) {
                    parentNode.children.push(categoryNode);
                }
            } else {
                rootCategories.push(categoryNode);
            }
        });
        
        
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
                    
                    
                    if (child.children && child.children.length > 0) {
                        renderCategoryTreeRows(child.children, tbody, level + 2);
                    }
                });
            }
        });
    }

    function attachCategoryTreeEventListeners() {
        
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
        
        
        document.querySelectorAll('.tree-toggle').forEach(toggle => {
            toggle.addEventListener('click', function() {
                const categoryId = this.dataset.categoryId;
                const row = this.closest('tr');
                const level = parseInt(row.className.match(/tree-level-(\d+)/)?.[1] || 0);
                
                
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
                
                
                childRows.forEach(childRow => {
                    childRow.style.display = childRow.style.display === 'none' ? 'table-row' : 'none';
                });
                
                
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

    
    
    let couponStatusFilter = '';
    let currentCouponPage = 0;
    let currentCouponKeyword = '';
    let currentCouponSize = 10;

    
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
        apiCall(url)
            .then(data => {
                if (data) {

                const tbody = document.querySelector('#vouchers .table tbody');
                if (!tbody) {
                    console.error('Could not find voucher table tbody');
                    return;
                }
                tbody.innerHTML = '';

                let coupons = [];
                if (data && data.content && Array.isArray(data.content)) {
                    coupons = data.content;
                    
                } else if (Array.isArray(data)) {
                    coupons = data;
                    
                } else if (data && data.content && !Array.isArray(data.content)) {
                    console.error('data.content exists but is not an array:', data.content);
                    showError('Dữ liệu phiếu giảm giá không hợp lệ');
                    return;
                } else {
                    
                    coupons = [];
                }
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
                
                filteredCoupons.forEach((coupon, idx) => {
                    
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
                                <button class="btn btn-warning" data-idx="${idx}" data-bs-toggle="modal" data-bs-target="#addVoucherModal" title="Chỉnh sửa"><i class="fas fa-edit"></i></button>
                                <button class="btn btn-danger" data-idx="${idx}" title="Ngừng hoạt động"><i class="fas fa-power-off"></i></button>
                            </td>
                        </tr>
                    `;
                });
                
                attachCouponActions(filteredCoupons);
                renderCouponPagination(data, keyword, size);
            }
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
        
        document.querySelectorAll('#vouchers .btn-warning').forEach(btn => {
            btn.onclick = null;
        });
        document.querySelectorAll('#vouchers .btn-danger').forEach(btn => {
            btn.onclick = null;
        });
        
        
        document.querySelectorAll('#vouchers .btn-warning').forEach(btn => {
            btn.onclick = function() {
                const idx = parseInt(btn.getAttribute('data-idx'));
                
                if (data[idx]) {
                    openCouponModal(true, data[idx]);
                } else {
                    showError('Không tìm thấy dữ liệu phiếu giảm giá!');
                }
            };
        });
        
        // Xử lý nút ngừng hoạt động coupon
        document.querySelectorAll('#vouchers .btn-danger').forEach(btn => {
            btn.onclick = function() {
                const idx = parseInt(btn.getAttribute('data-idx'));
                
                if (data[idx]) {
                    const coupon = data[idx];
                    const action = confirm(`Bạn có chắc muốn ngừng hoạt động phiếu giảm giá "${coupon.code}"?\n\nKhi xác nhận, phiếu giảm giá sẽ bị tắt hoạt động và không thể sử dụng nữa.`);
                    
                    if (action) {
                        // Tắt hoạt động coupon thay vì xóa
                        apiCall(`/api/admin/coupon/${coupon.couponId}/deactivate`, { method: 'PUT' })
                            .then(() => {
                                showSuccess('Đã ngừng hoạt động phiếu giảm giá thành công!');
                                // Reload danh sách để cập nhật trạng thái
                                loadCoupons(currentCouponKeyword, currentCouponPage, currentCouponSize);
                            })
                            .catch(error => {
                                console.error('Error deactivating coupon:', error);
                                showError('Lỗi khi ngừng hoạt động: ' + error.message);
                            });
                    }
                }
            };
        });
    }
    function openCouponModal(edit = false, coupon = null) {
        
        const form = document.getElementById('couponForm');
        if (!form) {
            console.error('Coupon form not found!');
            return;
        }
        
        form.reset();
        
        if (edit && coupon) {
            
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
            
            form.couponId.value = '';
            
            const today = new Date();
            const nextMonth = new Date();
            nextMonth.setMonth(nextMonth.getMonth() + 1);
            form.startDate.value = today.toISOString().split('T')[0];
            form.endDate.value = nextMonth.toISOString().split('T')[0];
            form.maxUsage.value = '100';
        }

    }    
    
    window.submitCouponForm = function() {
        const form = document.getElementById('couponForm');
        
        if (!form.code.value || form.code.value.trim() === '') {
            window.showError('Mã phiếu giảm giá không được để trống');
            return;
        }
        
        if (!form.value.value || form.value.value.trim() === '') {
            window.showError('Phần trăm giảm giá không được để trống');
            return;
        }
        if (form.startDate.value >= form.endDate.value) {
            window.showError('Thời gian kết thúc phải sau thời gian bắt đầu');
            return;
        }
        
        const discountValue = parseFloat(form.value.value);
        if (isNaN(discountValue) || discountValue <= 0 || discountValue > 99) {
            window.showError('Phần trăm giảm giá phải từ 1% đến 99%');
            return;
        }
        
        // Validate số lượng phiếu phải lớn hơn 0
        const maxUsage = parseInt(form.maxUsage.value);
        if (isNaN(maxUsage) || maxUsage <= 0) {
            window.showError('Số lượng phiếu phải lớn hơn 0');
            return;
        }
        
        // Validate giá trị giảm tối đa phải lớn hơn 0 (nếu có)
        const maxDiscountAmount = form.maxDiscountAmount.value ? parseFloat(form.maxDiscountAmount.value) : null;
        if (maxDiscountAmount !== null && (isNaN(maxDiscountAmount) || maxDiscountAmount <= 0)) {
            window.showError('Giá trị giảm tối đa phải lớn hơn 0');
            return;
        }
        
        // Validate giá trị đơn hàng tối thiểu phải lớn hơn 0 (nếu có)
        const minOrderValue = form.minOrderValue.value ? parseFloat(form.minOrderValue.value) : null;
        if (minOrderValue !== null && (isNaN(minOrderValue) || minOrderValue <= 0)) {
            window.showError('Giá trị đơn hàng tối thiểu phải lớn hơn 0');
            return;
        }
        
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
            window.showSuccess('Lưu thành công!');
            bootstrap.Modal.getInstance(document.getElementById('addVoucherModal')).hide();
            loadCoupons();
        })
        .catch(error => {
            console.error('Error saving coupon:', error);
            window.showError('Lỗi khi lưu: ' + error.message);
        });
    };

    
    function loadPromotionStats() {
        // Load promotion stats
        fetch('/api/admin/promotions/stats')
            .then(res => {
                if (!res.ok) {
                    if (res.status === 401 || res.status === 403) {
                        // Redirect to login if unauthorized
                        window.location.href = '/admin/login';
                        return;
                    }
                    throw new Error(`HTTP error! status: ${res.status}`);
                }
                return res.json();
            })
            .then(data => {
                if (data) {
                    const now = new Date();
                    const activePrograms = data.filter(p => {
                        const start = new Date(p.startDate);
                        const end = new Date(p.endDate);
                        return now >= start && now <= end;
                    }).length;
                    document.getElementById('stat-active-programs').textContent = activePrograms;
                }
            })
            .catch(err => {
                console.error('Lỗi load thống kê promotion:', err);
                document.getElementById('stat-active-programs').textContent = '0';
            });

        // Load coupon stats
        fetch('/api/admin/promotions/coupons')
            .then(res => {
                if (!res.ok) {
                    if (res.status === 401 || res.status === 403) {
                        // Redirect to login if unauthorized
                        window.location.href = '/admin/login';
                        return;
                    }
                    throw new Error(`HTTP error! status: ${res.status}`);
                }
                return res.json();
            })
            .then(data => {
                if (data) {
                    const now = new Date();
                    const activeCoupons = data.filter(c => {
                        const start = new Date(c.startDate);
                        const end = new Date(c.endDate);
                        return now >= start && now <= end && (!c.maxUsage || c.usageCount < c.maxUsage);
                    }).length;
                    document.getElementById('stat-active-coupons').textContent = activeCoupons;
                    document.getElementById('stat-total-coupons').textContent = data.length;
                    
                    const thisMonth = new Date().getMonth();
                    const thisYear = new Date().getFullYear();
                    const usageThisMonth = data.reduce((total, coupon) => {
                        return total + (coupon.usageCount || 0);
                    }, 0);
                    document.getElementById('stat-usage-this-month').textContent = usageThisMonth;
                }
            })
            .catch(err => {
                console.error('Lỗi load thống kê coupon:', err);
                document.getElementById('stat-active-coupons').textContent = '0';
                document.getElementById('stat-total-coupons').textContent = '0';
                document.getElementById('stat-usage-this-month').textContent = '0';
            });
    }

    
    
    
    function initializeEventListeners() {
        
        const addVoucherBtn = document.querySelector('[data-bs-target="#addVoucherModal"]');
        if (addVoucherBtn) {
            addVoucherBtn.onclick = function() {
                openCouponModal(false);
            };
        }
        
        
        const addProgramBtn = document.querySelector('[data-bs-target="#addProgramModal"]');
        if (addProgramBtn) {
            addProgramBtn.onclick = function() {
                openPromotionModal(false);
            };
        }
        
        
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
        
        
        const openProductSelectBtn = document.getElementById('openProductSelectModal');
        if (openProductSelectBtn) {
            openProductSelectBtn.onclick = function() {
                const selected = (document.getElementById('variantIdsInput').value || '').split(',').map(id => parseInt(id)).filter(id => !isNaN(id));
                openProductSelectModal(selected);
            };
        }
        
        
        const openCategorySelectBtn = document.getElementById('openCategorySelectModal');
        if (openCategorySelectBtn) {
            openCategorySelectBtn.onclick = function() {
                const selected = (document.getElementById('categoryIdsInput').value || '').split(',').map(id => parseInt(id)).filter(id => !isNaN(id));
                openCategorySelectModal(selected);
            };
        }

        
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
        
        
        const categorySearchInput = document.getElementById('categorySearchInput');
        if (categorySearchInput) {
            categorySearchInput.onkeyup = function() {
                renderCategoryTree();
            };
        }
        
        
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
        
        
        const confirmProductSelect = document.getElementById('confirmProductSelect');
        if (confirmProductSelect) {
            confirmProductSelect.onclick = function() {
                document.getElementById('variantIdsInput').value = selectedVariantIds.join(',');
                
                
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
        
        
        // Clear validation messages khi đóng modal
        const addProgramModal = document.getElementById('addProgramModal');
        if (addProgramModal) {
            addProgramModal.addEventListener('hidden.bs.modal', function() {
                clearFieldErrors();
            });
        }
        
        const promotionForm = document.getElementById('promotionForm');
        if (promotionForm) {
            promotionForm.onsubmit = async function(e) {
                e.preventDefault();
                const form = e.target;
                
                
                const validationResult = validatePromotionForm(form);
                if (!validationResult.isValid) {
                    console.log('Validation errors:', validationResult.errors); // Debug log
                    
                    let errorMessage = validationResult.message;
                    if (validationResult.errors && validationResult.errors.length > 0) {
                        const errorDetails = validationResult.errors.map(error => 
                            `${error.field}: ${error.message}`
                        ).join('\n');
                        errorMessage = `Chi tiết lỗi:\n${errorDetails}`;
                    }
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
            
            // Validate that selected categories exist
            if (allCategories && allCategories.length > 0) {
                const validCategoryIds = allCategories.map(c => c.categoryId);
                const invalidCategories = categoryIds.filter(id => !validCategoryIds.includes(id));
                if (invalidCategories.length > 0) {
                    showError(`Danh mục không hợp lệ: ${invalidCategories.join(', ')}`);
                    return;
                }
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
                
                console.log('Sending promotion data:', data); // Debug log
                console.log('API URL:', url); // Debug log
                console.log('Method:', method); // Debug log
                
                fetch(url, {
                    method: method,
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(data)
                })
                .then(res => {
                    console.log('Response status:', res.status); // Debug log
                    
                    if (!res.ok) {
                        // Nếu response không OK, thử parse JSON error
                        return res.json().then(errorData => {
                            console.log('Error response body:', errorData); // Debug log
                            // Thay vì throw Error, trả về error data để xử lý
                            return { isError: true, errorData: errorData };
                        }).catch(parseError => {
                            console.log('Failed to parse error response:', parseError); // Debug log
                            // Nếu không parse được JSON, trả về error với status
                            return { isError: true, errorData: { status: 'error', message: `HTTP ${res.status}: ${res.statusText}` } };
                        });
                    }
                    
                    return res.json();
                })
                .then(data => {
                    console.log('API Response:', data); // Debug log
                    
                    // Kiểm tra nếu đây là error response
                    if (data.isError && data.errorData) {
                        const errorData = data.errorData;
                        let errorMessage = 'Có lỗi khi lưu chương trình!';
                        let errorTitle = 'Lỗi';
                        
                        if (errorData.status === 'error') {
                            if (errorData.data && typeof errorData.data === 'object') {
                                // Nếu có field errors (validation errors)
                                const errorDetails = Object.entries(errorData.data).map(([field, message]) => {
                                    return `${field}: ${message}`;
                                }).join('\n');
                                errorMessage = `Chi tiết lỗi:\n${errorDetails}`;
                                errorTitle = 'Lỗi nhập liệu';
                            } else if (errorData.message) {
                                // Nếu có business logic error
                                errorMessage = errorData.message;
                                if (errorData.message.includes('đã có chương trình khuyến mãi')) {
                                    errorTitle = 'Xung đột chương trình';
                                } else if (errorData.message.includes('không tồn tại')) {
                                    errorTitle = 'Dữ liệu không hợp lệ';
                                } else {
                                    errorTitle = 'Lỗi nghiệp vụ';
                                }
                            }
                        }
                        
                        showError(errorMessage, errorTitle);
                        return;
                    }
                    
                    // Nếu không phải error, xử lý success
                    if (data.status === 'error') {
                        let errorMessage = 'Có lỗi khi lưu chương trình!';
                        
                        if (data.data && typeof data.data === 'object') {
                            const errorDetails = Object.entries(data.data).map(([field, message]) => {
                                return `${field}: ${message}`;
                            }).join('\n');
                            errorMessage = `Chi tiết lỗi:\n${errorDetails}`;
                        } else if (data.message) {
                            errorMessage = data.message;
                        }
                        
                        showError(errorMessage, 'Lỗi nhập liệu');
                    } else {
                        // Kiểm tra nếu có warning message về conflicts
                        if (data.warningMessage) {
                            showWarning(data.warningMessage, 'Thông báo quan trọng');
                            // Hiển thị thông tin chi tiết về kết quả áp dụng
                            setTimeout(() => {
                                showPromotionResultDetails(data);
                            }, 1000); // Hiển thị modal chi tiết sau 1 giây
                        } else {
                            showSuccess('Lưu chương trình thành công!');
                        }
                        bootstrap.Modal.getInstance(document.getElementById('addProgramModal')).hide();
                        document.querySelectorAll('.modal-backdrop').forEach(el => el.remove());
                        loadPromotions();
                    }
                })
                .catch(err => {
                    console.error('Unexpected error:', err);
                    showError('Có lỗi không mong muốn xảy ra! Vui lòng thử lại.', 'Lỗi hệ thống');
                });
            };
        }
    }
    
    
    loadPromotions();
    loadCoupons();
    loadPromotionStats();
    
    
    setTimeout(initializeEventListeners, 100);
});