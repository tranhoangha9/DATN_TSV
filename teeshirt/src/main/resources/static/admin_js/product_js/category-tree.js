/**
 * Category Tree Handler
 * Xử lý cây danh mục, checkbox, đếm số lượng
 */

class CategoryTreeHandler {
    constructor() {
        this.categoryCheckboxes = document.querySelectorAll('.category-checkbox');
        this.categoryCountSpan = document.getElementById('category-count');
    }

    init() {
        this.categoryCheckboxes.forEach(checkbox => {
            checkbox.addEventListener('change', () => this.updateCategoryCount());
        });
        this.updateCategoryCount();
    }

    updateCategoryCount() {
        const checkedCount = document.querySelectorAll('.category-checkbox:checked').length;
        if (this.categoryCountSpan) {
            this.categoryCountSpan.textContent = checkedCount;
        }
    }
}

// Khởi tạo khi DOM ready
const categoryTreeHandler = new CategoryTreeHandler();
document.addEventListener('DOMContentLoaded', () => {
    categoryTreeHandler.init();
}); 