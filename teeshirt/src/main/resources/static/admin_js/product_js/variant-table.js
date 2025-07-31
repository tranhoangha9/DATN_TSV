/**
 * Variant Table Handler
 * Render bảng biến thể, thao tác trên bảng (edit, xóa, validate từng dòng)
 */

class VariantTableHandler {
    constructor() {
        this.tableBody = document.getElementById('variantTableBody');
    }

    renderTable(variants) {
        if (!this.tableBody) return;
        this.tableBody.innerHTML = '';
        variants.forEach((variant, idx) => {
            const row = this.createRow(variant, idx);
            this.tableBody.appendChild(row);
        });
    }

    createRow(variant, idx) {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${variant.colorName || ''}</td>
            <td>${variant.sizeName || ''}</td>
            <td><input type="number" class="form-control" value="${variant.price || ''}" id="variant-${idx}-price"></td>
            <td><input type="number" class="form-control" value="${variant.stock || ''}" id="variant-${idx}-stock"></td>
            <td><!-- Ảnh --></td>
            <td><input type="text" class="form-control" value="${variant.sku || ''}" id="variant-${idx}-sku"></td>
            <td><input type="text" class="form-control" value="${variant.barcode || ''}" id="variant-${idx}-barcode"></td>
            <td><button class="btn btn-danger btn-sm" onclick="removeVariantRow(${idx})"><i class="fas fa-trash"></i></button></td>
        `;
        return tr;
    }

    removeRow(idx, variants) {
        variants.splice(idx, 1);
        this.renderTable(variants);
    }
}

// Khởi tạo global instance
const variantTableHandler = new VariantTableHandler();
window.renderVariantTable = (variants) => variantTableHandler.renderTable(variants);
window.removeVariantRow = (idx) => {
    if (window.generatedVariants) {
        variantTableHandler.removeRow(idx, window.generatedVariants);
    }
}; 