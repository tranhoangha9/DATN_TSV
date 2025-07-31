/**
 * Product Form Handler
 * Xử lý form sản phẩm: validate, submit, load dữ liệu
 */

class ProductFormHandler {
    constructor() {
        this.form = document.getElementById('product-form');
        this.updateBtn = document.getElementById('update-product-btn');
    }

    init() {
        if (this.updateBtn) {
            this.updateBtn.addEventListener('click', (e) => {
                e.preventDefault();
                this.submitForm();
            });
        }
    }

    submitForm() {
        if (!validateProductForm()) {
            showError('Vui lòng kiểm tra lại thông tin sản phẩm');
            return;
        }
        utils.showLoading(this.updateBtn, 'Đang cập nhật...');
        const formData = new FormData(this.form);
        fetch('/admin/product/update', {
            method: 'POST',
            body: formData
        })
        .then(res => res.json())
        .then(result => {
            if (result.status === 'success') {
                showSuccess('Cập nhật sản phẩm thành công!');
                setTimeout(() => window.location.reload(), 1500);
            } else {
                showError(result.message || 'Cập nhật thất bại');
            }
        })
        .catch(err => {
            showError('Lỗi cập nhật sản phẩm');
        })
        .finally(() => {
            utils.hideLoading(this.updateBtn, 'Cập nhật');
        });
    }
}

// Khởi tạo khi DOM ready
const productFormHandler = new ProductFormHandler();
document.addEventListener('DOMContentLoaded', () => {
    productFormHandler.init();
}); 