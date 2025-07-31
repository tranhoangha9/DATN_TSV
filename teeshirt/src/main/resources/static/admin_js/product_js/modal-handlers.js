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

    // Khởi tạo tất cả modal handlers
    init() {
        this.initProductUpdateHandler();
        this.initVariantModalHandlers();
        this.initCategoryHandlers();
        this.initBulkActionHandlers();
        this.initKeyboardShortcuts();
    }

    // Handler cập nhật sản phẩm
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
                        } else {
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

    // Handler modal biến thể
    initVariantModalHandlers() {
        // Modal chỉnh sửa biến thể
        const variantDetailModal = document.getElementById('variantDetailModal');
        if (variantDetailModal) {
            variantDetailModal.addEventListener('show.bs.modal', (event) => {
                const button = event.relatedTarget;
                const variantId = button.getAttribute('data-variant-id');
                this.loadVariantData(variantId);
            });
        }

        // Modal thêm biến thể mới
        const addVariantModal = document.getElementById('addVariantModal');
        if (addVariantModal) {
            addVariantModal.addEventListener('show.bs.modal', () => {
                this.loadColorsAndSizes();
                this.clearVariantForm();
            });
        }

        // Save variant button
        const saveVariantBtn = document.getElementById('saveVariantBtn');
        if (saveVariantBtn) {
            saveVariantBtn.addEventListener('click', async () => {
                await this.saveVariant();
            });
        }

        // Add variant button
        const addVariantBtn = document.getElementById('addVariantBtn');
        if (addVariantBtn) {
            addVariantBtn.addEventListener('click', async () => {
                await this.addNewVariant();
            });
        }

        // Delete variant button
        const deleteVariantBtn = document.getElementById('deleteVariantBtn');
        if (deleteVariantBtn) {
            deleteVariantBtn.addEventListener('click', async () => {
                await this.deleteVariant();
            });
        }
    }

    // Load dữ liệu biến thể
    async loadVariantData(variantId) {
        if (!variantId) return;

        try {
            const response = await fetch(`/api/admin/variants/${variantId}`);
            if (response.ok) {
                const result = await response.json();
                if (result.status === 'ok') {
                    this.populateVariantForm(result.data);
                    this.currentVariantId = variantId;
                }
            }
        } catch (error) {
            console.error('Load variant data error:', error);
            showError('Lỗi tải dữ liệu biến thể');
        }
    }

    // Populate form biến thể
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

        // Load images
        this.loadVariantImages(variant.variantId);
    }

    // Load ảnh biến thể
    async loadVariantImages(variantId) {
        try {
            const response = await fetch(`/api/admin/variants/${variantId}/images`);
            if (response.ok) {
                const result = await response.json();
                if (result.status === 'ok') {
                    imageUploader.showCurrentVariantImages(result.data, 'variantImageList');
                }
            }
        } catch (error) {
            console.error('Load variant images error:', error);
        }
    }

    // Load màu sắc và kích cỡ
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

    // Populate select options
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

    // Clear form biến thể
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

        // Clear images
        const imageList = document.getElementById('variantImageList');
        if (imageList) {
            imageList.innerHTML = '';
        }
    }

    // Lưu biến thể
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

            if (response.ok) {
                const result = await response.json();
                if (result.status === 'ok') {
                    showSuccess('Cập nhật biến thể thành công!');
                    
                    // Upload images if any
                    await imageUploader.uploadVariantImages(this.currentVariantId);
                    
                    // Close modal and refresh
                    const modal = bootstrap.Modal.getInstance(document.getElementById('variantDetailModal'));
                    modal.hide();
                    
                    setTimeout(() => {
                        window.location.reload();
                    }, 1500);
                } else {
                    showError(result.message || 'Cập nhật thất bại');
                }
            } else {
                showError('Cập nhật thất bại');
            }
        } catch (error) {
            console.error('Save variant error:', error);
            showError('Lỗi cập nhật biến thể');
        } finally {
            utils.hideLoading(saveBtn, originalText);
        }
    }

    // Thêm biến thể mới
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
                    
                    // Upload images if any
                    await imageUploader.uploadVariantImages(result.data.variantId);
                    
                    // Close modal and refresh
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

    // Xóa biến thể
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

            if (response.ok) {
                showSuccess('Xóa biến thể thành công!');
                
                // Close modal and refresh
                const modal = bootstrap.Modal.getInstance(document.getElementById('variantDetailModal'));
                modal.hide();
                
                setTimeout(() => {
                    window.location.reload();
                }, 1500);
            } else {
                showError('Xóa thất bại');
            }
        } catch (error) {
            console.error('Delete variant error:', error);
            showError('Lỗi xóa biến thể');
        } finally {
            utils.hideLoading(deleteBtn, originalText);
        }
    }

    // Lấy dữ liệu form biến thể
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

    // Handler danh mục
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

        // Khởi tạo số lượng danh mục
        updateCategoryCount();
    }

    // Handler bulk actions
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

    // Lấy danh sách biến thể đã chọn
    getSelectedVariants() {
        const checkboxes = document.querySelectorAll('#variantsList input[type="checkbox"]:checked');
        return Array.from(checkboxes).map(cb => cb.value);
    }

    // Thực hiện bulk action
    async executeBulkAction(action, variantIds) {
        try {
            let response;
            // Lưu variantIds vào biến tạm để modal dùng
            window._bulkVariantIds = variantIds;
            switch (action) {
                case 'price':
                    // Không dùng prompt, chỉ mở modal
                    const priceInput = document.getElementById('bulkPriceInput');
                    if (priceInput) priceInput.value = '';
                    const priceModal = new bootstrap.Modal(document.getElementById('bulkPriceModal'));
                    priceModal.show();
                    break;
                case 'stock':
                    // Không dùng prompt, chỉ mở modal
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

    // Keyboard shortcuts
    initKeyboardShortcuts() {
        document.addEventListener('keydown', (e) => {
            // Ctrl + S: Save product
            if (e.ctrlKey && e.key === 's') {
                e.preventDefault();
                document.getElementById('update-product-btn')?.click();
            }

            // Ctrl + N: Add new variant
            if (e.ctrlKey && e.key === 'n') {
                e.preventDefault();
                const addVariantBtn = document.querySelector('[data-bs-target="#addVariantModal"]');
                addVariantBtn?.click();
            }

            // Ctrl + D: Delete selected variants
            if (e.ctrlKey && e.key === 'd') {
                e.preventDefault();
                const bulkSelect = document.getElementById('bulk-action-select');
                if (bulkSelect) {
                    bulkSelect.value = 'delete';
                    document.getElementById('apply-bulk-action')?.click();
                }
            }

            // Escape: Close modals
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

// Khởi tạo global instance
const modalHandlers = new ModalHandlers();

// Global functions để gọi từ HTML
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

// Xử lý xác nhận modal nhập giá mới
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
        // Đóng modal
        const priceModal = bootstrap.Modal.getInstance(document.getElementById('bulkPriceModal'));
        priceModal.hide();
    }
}

// Xử lý xác nhận modal nhập số lượng mới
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
        // Đóng modal
        const stockModal = bootstrap.Modal.getInstance(document.getElementById('bulkStockModal'));
        stockModal.hide();
    }
}

// Khởi tạo khi DOM ready
document.addEventListener('DOMContentLoaded', () => {
    modalHandlers.init();
}); 