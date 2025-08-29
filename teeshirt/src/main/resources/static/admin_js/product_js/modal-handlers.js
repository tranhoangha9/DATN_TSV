/**
 * Modal Handlers
 * Xử lý tất cả logic modal và event handlers
 */

class ModalHandlers {
    constructor() {
        this.currentVariantId = null;
        this.currentProductId = null;
        this.modals = new Map();
    }

    
    init() {
        this.initProductUpdateHandler();
        this.initVariantModalHandlers();
        this.initCategoryHandlers();
        this.initBulkActionHandlers();
        this.initKeyboardShortcuts();
    }

    
    initProductUpdateHandler() {
        const updateBtn = document.getElementById('update-product-btn');
        if (updateBtn) {
            updateBtn.addEventListener('click', async (e) => {
                e.preventDefault();
                
                if (!validateProductForm()) {
                    showError('Vui lòng kiểm tra lại thông tin sản phẩm');
                    return;
                }

                utils.showLoading(updateBtn, 'Đang cập nhật...');
                
                try {
                    const form = document.getElementById('product-form');
                    const formData = new FormData(form);
                    
                    const response = await fetch('/admin/product/update', {
                        method: 'POST',
                        body: formData
                    });

                    if (response.ok) {
                        const result = await response.json();
                        if (result.status === 'success') {
                            showSuccess('Cập nhật sản phẩm thành công!');
                            setTimeout(() => {
                                window.location.reload();
                            }, 1500);
                        } 
                        else {
                            showError(result.message || 'Cập nhật thất bại');
                        }
                    } else {
                        showError('Cập nhật thất bại');
                    }
                } catch (error) {
                    console.error('Update product error:', error);
                    showError('Lỗi cập nhật sản phẩm');
                } finally {
                    utils.hideLoading(updateBtn, 'Cập nhật');
                }
            });
        }
    }

    
    initVariantModalHandlers() {
        
        const variantDetailModal = document.getElementById('variantDetailModal');
        if (variantDetailModal) {
            variantDetailModal.addEventListener('show.bs.modal', (event) => {
                const button = event.relatedTarget;
                const variantId = button.getAttribute('data-variant-id');
                this.loadVariantData(variantId);
            });
        }

        
        const addVariantModal = document.getElementById('addVariantModal');
        if (addVariantModal) {
            addVariantModal.addEventListener('show.bs.modal', () => {
                this.loadColorsAndSizes();
                this.clearVariantForm();
            });
        }

        
        const saveVariantBtn = document.getElementById('saveVariantBtn');
        if (saveVariantBtn) {
            saveVariantBtn.addEventListener('click', async () => {
                await this.saveVariant();
            });
        }

        
        const addVariantBtn = document.getElementById('addVariantBtn');
        if (addVariantBtn) {
            addVariantBtn.addEventListener('click', async () => {
                await this.addNewVariant();
            });
        }

        
        const deleteVariantBtn = document.getElementById('deleteVariantBtn');
        if (deleteVariantBtn) {
            deleteVariantBtn.addEventListener('click', async () => {
                await this.deleteVariant();
            });
        }
    }

    
    async loadVariantData(variantId) {
        if (!variantId) return;

        try {
            const response = await fetch(`/api/admin/variants/${variantId}`);
            if (response.ok) {
                const result = await response.json();
                console.log('loadVariantData response:', result);
                if (result.status === 'ok') {
                    // Kiểm tra dữ liệu trước khi xử lý
                    if (result.data && result.data.variant && result.data.variant.variantId) {
                        console.log('Variant data found:', result.data.variant);
                        console.log('Images data found:', result.data.images);
                        
                        this.currentVariantId = result.data.variant.variantId;
                        this.populateVariantForm(result.data.variant);
                        
                        // Load ảnh biến thể
                        if (result.data.images) {
                            imageUploader.showCurrentVariantImages(result.data.images, 'variantImageList');
                        }
                    } else {
                        console.error('loadVariantData: Dữ liệu biến thể không hợp lệ:', result.data);
                        console.error('Expected structure: result.data.variant.variantId');
                        console.error('Actual structure:', {
                            hasData: !!result.data,
                            hasVariant: !!(result.data && result.data.variant),
                            hasVariantId: !!(result.data && result.data.variant && result.data.variant.variantId)
                        });
                        showError('Dữ liệu biến thể không hợp lệ');
                    }
                } else {
                    console.warn('loadVariantData: API returned error:', result.message);
                    showError(result.message || 'Dữ liệu biến thể không hợp lệ');
                }
            } else {
                console.warn('loadVariantData: Response not ok:', response.status);
                showError('Lỗi tải dữ liệu biến thể');
            }
        } catch (error) {
            console.error('Load variant data error:', error);
            showError('Lỗi tải dữ liệu biến thể');
        }
    }

    
    populateVariantForm(variant) {
        const fields = {
            'variantId': variant.variantId,
            'variantName': variant.name,
            'variantSku': variant.sku,
            'variantBarcode': variant.barcode,
            'variantColor': variant.colorName,
            'variantSize': variant.sizeName,
            'variantPrice': variant.price,
            'variantDiscountPrice': variant.discountPrice || '',
            'variantDiscountStart': variant.discountStartDate || '',
            'variantDiscountEnd': variant.discountEndDate || '',
            'variantQuantity': variant.quantityInStock,
            'variantIsActive': variant.isActive ? 'true' : 'false'
        };

        Object.entries(fields).forEach(([fieldId, value]) => {
            const field = document.getElementById(fieldId);
            if (field) {
                field.value = value || '';
            }
        });

        
        // Ảnh biến thể đã được load trực tiếp trong loadVariantData
        // Không cần gọi loadVariantImages nữa
    }

    
    async loadVariantImages(variantId) {
        // Kiểm tra variantId có hợp lệ không
        if (!variantId || variantId === 'undefined' || variantId === 'null') {
            console.warn('loadVariantImages: variantId không hợp lệ:', variantId);
            return;
        }
        
        try {
            const response = await fetch(`/api/admin/variants/${variantId}/variant-images`);
            if (response.ok) {
                const result = await response.json();
                if (result.status === 'ok') {
                    imageUploader.showCurrentVariantImages(result.data, 'variantImageList');
                } else {
                    console.warn('Load variant images: API returned error:', result.message);
                }
            } else {
                console.warn('Load variant images response not ok:', response.status);
            }
        } catch (error) {
            console.error('Load variant images error:', error);
        }
    }

    
    async loadColorsAndSizes() {
        try {
            const [colorsResponse, sizesResponse] = await Promise.all([
                fetch('/api/admin/colors'),
                fetch('/api/admin/sizes')
            ]);

            if (colorsResponse.ok && sizesResponse.ok) {
                const colors = await colorsResponse.json();
                const sizes = await sizesResponse.json();

                this.populateSelect('colorSelect', colors.data || []);
                this.populateSelect('sizeSelect', sizes.data || []);
            }
        } catch (error) {
            console.error('Load colors and sizes error:', error);
        }
    }

    
    populateSelect(selectId, data) {
        const select = document.getElementById(selectId);
        if (!select) return;

        select.innerHTML = '<option value="">Chọn...</option>';
        data.forEach(item => {
            const option = document.createElement('option');
            option.value = item.id || item.colorId || item.sizeId;
            option.textContent = item.name;
            select.appendChild(option);
        });
    }

    
    clearVariantForm() {
        const fields = [
            'variantName', 'variantSku', 'variantBarcode', 'variantPrice',
            'variantDiscountPrice', 'variantDiscountStart', 'variantDiscountEnd',
            'variantQuantity', 'variantIsActive'
        ];

        fields.forEach(fieldId => {
            const field = document.getElementById(fieldId);
            if (field) {
                field.value = '';
            }
        });

        
        const imageList = document.getElementById('variantImageList');
        if (imageList) {
            imageList.innerHTML = '';
        }
    }

    
    async saveVariant() {
        if (!validateVariantForm()) {
            return;
        }

        const saveBtn = document.getElementById('saveVariantBtn');
        const originalText = saveBtn.innerHTML;
        utils.showLoading(saveBtn, 'Đang lưu...');

        try {
            const formData = this.getVariantFormData();
            const response = await fetch(`/api/admin/variants/${this.currentVariantId}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(formData)
            });

            const result = await response.json();
                if (result.status === 'ok') {
                    showSuccess('Cập nhật biến thể thành công!');
                    
                    
                    await imageUploader.uploadVariantImages(this.currentVariantId);
                    
                    
                    const modal = bootstrap.Modal.getInstance(document.getElementById('variantDetailModal'));
                    modal.hide();
                    
                    setTimeout(() => {
                        window.location.reload();
                    }, 1500);
                } else {
                    showError(result.message || 'Cập nhật thất bại');
                }
        } catch (error) {
            console.error('Save variant error:', error);
            showError('Lỗi cập nhật biến thể');
        } finally {
            utils.hideLoading(saveBtn, originalText);
        }
    }

    async addNewVariant() {
        if (!validateVariantForm()) {
            return;
        }

        const addBtn = document.getElementById('addVariantBtn');
        const originalText = addBtn.innerHTML;
        utils.showLoading(addBtn, 'Đang thêm...');

        try {
            const formData = this.getVariantFormData();
            const productId = getProductIdFromPage();
            
            const response = await fetch(`/api/admin/products/${productId}/variants`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(formData)
            });

            if (response.ok) {
                const result = await response.json();
                if (result.status === 'ok') {
                    showSuccess('Thêm biến thể thành công!');
                    
                    
                    await imageUploader.uploadVariantImages(result.data.variantId);
                    
                    
                    const modal = bootstrap.Modal.getInstance(document.getElementById('addVariantModal'));
                    modal.hide();
                    
                    setTimeout(() => {
                        window.location.reload();
                    }, 1500);
                } else {
                    showError(result.message || 'Thêm thất bại');
                }
            } else {
                showError('Thêm thất bại');
            }
        } catch (error) {
            console.error('Add variant error:', error);
            showError('Lỗi thêm biến thể');
        } finally {
            utils.hideLoading(addBtn, originalText);
        }
    }

    
    async deleteVariant() {
        if (!this.currentVariantId) {
            showError('Không tìm thấy biến thể để xóa');
            return;
        }

        if (!confirm('Bạn có chắc chắn muốn xóa biến thể này?')) {
            return;
        }

        const deleteBtn = document.getElementById('deleteVariantBtn');
        const originalText = deleteBtn.innerHTML;
        utils.showLoading(deleteBtn, 'Đang xóa...');

        try {
            const response = await fetch(`/api/admin/variants/${this.currentVariantId}`, {
                method: 'DELETE'
            });

            const result = await response.json();
            
            if (response.ok && result.status === 'ok') {
                showSuccess('Xóa biến thể thành công!');
                
                
                const modal = bootstrap.Modal.getInstance(document.getElementById('variantDetailModal'));
                modal.hide();
                
                setTimeout(() => {
                    window.location.reload();
                }, 1500);
            } else {
                // Hiển thị thông báo lỗi chi tiết từ backend
                const errorMessage = result.message || result.error || 'Xóa thất bại';
                showError(errorMessage);
            }
        } catch (error) {
            console.error('Delete variant error:', error);
            showError('Lỗi xóa biến thể: ' + error.message);
        } finally {
            utils.hideLoading(deleteBtn, originalText);
        }
    }

    
    getVariantFormData() {
        return {
            name: document.getElementById('variantName')?.value || '',
            sku: document.getElementById('variantSku')?.value || '',
            barcode: document.getElementById('variantBarcode')?.value || '',
            price: parseFloat(document.getElementById('variantPrice')?.value || 0),
            discountPrice: parseFloat(document.getElementById('variantDiscountPrice')?.value || 0),
            discountStartDate: document.getElementById('variantDiscountStart')?.value || null,
            discountEndDate: document.getElementById('variantDiscountEnd')?.value || null,
            quantityInStock: parseInt(document.getElementById('variantQuantity')?.value || 0),
            isActive: document.getElementById('variantIsActive')?.value === 'true',
            colorId: document.getElementById('colorSelect')?.value || null,
            sizeId: document.getElementById('sizeSelect')?.value || null
        };
    }

    
    initCategoryHandlers() {
        const categoryCheckboxes = document.querySelectorAll('.category-checkbox');
        const categoryCountSpan = document.getElementById('category-count');

        function updateCategoryCount() {
            const checkedCount = document.querySelectorAll('.category-checkbox:checked').length;
            if (categoryCountSpan) {
                categoryCountSpan.textContent = checkedCount;
            }
        }

        categoryCheckboxes.forEach(checkbox => {
            checkbox.addEventListener('change', updateCategoryCount);
        });

        
        updateCategoryCount();
    }

    
    initBulkActionHandlers() {
        const bulkActionSelect = document.getElementById('bulk-action-select');
        const applyBulkActionBtn = document.getElementById('apply-bulk-action');

        if (applyBulkActionBtn) {
            applyBulkActionBtn.addEventListener('click', async () => {
                const action = bulkActionSelect?.value;
                if (!action) {
                    showWarning('Vui lòng chọn hành động');
                    return;
                }

                const selectedVariants = this.getSelectedVariants();
                if (selectedVariants.length === 0) {
                    showWarning('Vui lòng chọn ít nhất 1 biến thể');
                    return;
                }

                await this.executeBulkAction(action, selectedVariants);
            });
        }
    }

    
    getSelectedVariants() {
        const checkboxes = document.querySelectorAll('#variantsList input[type="checkbox"]:checked');
        return Array.from(checkboxes).map(cb => cb.value);
    }

    
    async executeBulkAction(action, variantIds) {
        try {
            let response;
            
            window._bulkVariantIds = variantIds;
            switch (action) {
                case 'price':
                    
                    const priceInput = document.getElementById('bulkPriceInput');
                    if (priceInput) priceInput.value = '';
                    const priceModal = new bootstrap.Modal(document.getElementById('bulkPriceModal'));
                    priceModal.show();
                    break;
                case 'stock':
                    
                    const stockInput = document.getElementById('bulkStockInput');
                    if (stockInput) stockInput.value = '';
                    const stockModal = new bootstrap.Modal(document.getElementById('bulkStockModal'));
                    stockModal.show();
                    break;
                case 'delete':
                    if (confirm('Bạn có chắc chắn muốn xóa các biến thể đã chọn?')) {
                        response = await fetch('/api/admin/variants/bulk-delete', {
                            method: 'DELETE',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ variantIds })
                        });
                        if (response && response.ok) {
                            showSuccess('Thực hiện hành động thành công!');
                            setTimeout(() => { window.location.reload(); }, 1500);
                        }
                    }
                    break;
            }
        } catch (error) {
            console.error('Bulk action error:', error);
            showError('Lỗi thực hiện hành động');
        }
    }

    
    initKeyboardShortcuts() {
        document.addEventListener('keydown', (e) => {
            
            if (e.ctrlKey && e.key === 's') {
                e.preventDefault();
                document.getElementById('update-product-btn')?.click();
            }

            
            if (e.ctrlKey && e.key === 'n') {
                e.preventDefault();
                const addVariantBtn = document.querySelector('[data-bs-target="#addVariantModal"]');
                addVariantBtn?.click();
            }

            
            if (e.ctrlKey && e.key === 'd') {
                e.preventDefault();
                const bulkSelect = document.getElementById('bulk-action-select');
                if (bulkSelect) {
                    bulkSelect.value = 'delete';
                    document.getElementById('apply-bulk-action')?.click();
                }
            }

            
            if (e.key === 'Escape') {
                const openModal = document.querySelector('.modal.show');
                if (openModal) {
                    const modal = bootstrap.Modal.getInstance(openModal);
                    modal?.hide();
                }
            }
        });
    }
}


const modalHandlers = new ModalHandlers();


window.toggleChildren = (element, childrenId) => {
    const childrenElement = document.getElementById(childrenId);
    const icon = element.querySelector('i');

    if (childrenElement.style.display === 'none') {
        childrenElement.style.display = 'block';
        element.classList.remove('collapsed');
        icon.classList.remove('fa-chevron-right');
        icon.classList.add('fa-chevron-down');
    } else {
        childrenElement.style.display = 'none';
        element.classList.add('collapsed');
        icon.classList.remove('fa-chevron-down');
        icon.classList.add('fa-chevron-right');
    }
};


if (document.getElementById('confirmBulkPriceBtn')) {
    document.getElementById('confirmBulkPriceBtn').onclick = async function() {
        const newPrice = document.getElementById('bulkPriceInput').value;
        const variantIds = window._bulkVariantIds || [];
        if (!newPrice || isNaN(newPrice)) {
            showError('Vui lòng nhập giá hợp lệ!');
            return;
        }
        try {
            const response = await fetch('/api/admin/variants/bulk-update-price', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ variantIds, price: parseFloat(newPrice) })
            });
            if (response && response.ok) {
                showSuccess('Cập nhật giá thành công!');
                setTimeout(() => { window.location.reload(); }, 1500);
            }
        } catch (error) {
            showError('Lỗi cập nhật giá!');
        }
        
        const priceModal = bootstrap.Modal.getInstance(document.getElementById('bulkPriceModal'));
        priceModal.hide();
    }
}


if (document.getElementById('confirmBulkStockBtn')) {
    document.getElementById('confirmBulkStockBtn').onclick = async function() {
        const newStock = document.getElementById('bulkStockInput').value;
        const variantIds = window._bulkVariantIds || [];
        if (!newStock || isNaN(newStock)) {
            showError('Vui lòng nhập số lượng hợp lệ!');
            return;
        }
        try {
            const response = await fetch('/api/admin/variants/bulk-update-stock', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ variantIds, stock: parseInt(newStock) })
            });
            if (response && response.ok) {
                showSuccess('Cập nhật số lượng thành công!');
                setTimeout(() => { window.location.reload(); }, 1500);
            }
        } catch (error) {
            showError('Lỗi cập nhật số lượng!');
        }
        
        const stockModal = bootstrap.Modal.getInstance(document.getElementById('bulkStockModal'));
        stockModal.hide();
    }
}


document.addEventListener('DOMContentLoaded', () => {
    modalHandlers.init();
}); 