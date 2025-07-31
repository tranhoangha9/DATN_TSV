/**
 * Variant Combination Handler
 * Sinh tổ hợp biến thể, check trùng, sinh SKU/barcode
 */

class VariantCombinationHandler {
    constructor() {}

    // Sinh tổ hợp từ danh sách màu và size
    generateCombinations(colors, sizes) {
        const combinations = [];
        colors.forEach(color => {
            sizes.forEach(size => {
                combinations.push({ colorId: color.colorId, sizeId: size.sizeId });
            });
        });
        return combinations;
    }

    // Kiểm tra trùng lặp combination với danh sách đã có
    filterNewCombinations(combinations, existingVariants) {
        const existingSet = new Set(existingVariants.map(v => `${v.colorId}-${v.sizeId}`));
        return combinations.filter(c => !existingSet.has(`${c.colorId}-${c.sizeId}`));
    }

    // Sinh SKU tạm thời
    generateTempSKU(productName, colorName, sizeName) {
        return utils.generateTempSKU(productName, colorName, sizeName);
    }

    // Sinh Barcode tạm thời
    generateTempBarcode(productId, colorId, sizeId) {
        return utils.generateTempBarcode(productId, colorId, sizeId);
    }
}

// Khởi tạo global instance
const variantCombinationHandler = new VariantCombinationHandler();
window.generateCombinations = (colors, sizes) => variantCombinationHandler.generateCombinations(colors, sizes);
window.filterNewCombinations = (combinations, existingVariants) => variantCombinationHandler.filterNewCombinations(combinations, existingVariants);
window.generateTempSKU = (productName, colorName, sizeName) => variantCombinationHandler.generateTempSKU(productName, colorName, sizeName);
window.generateTempBarcode = (productId, colorId, sizeId) => variantCombinationHandler.generateTempBarcode(productId, colorId, sizeId); 