/**
 * Variant Combination Handler
 * Sinh tổ hợp biến thể, check trùng, sinh SKU/barcode
 */

class VariantCombinationHandler {
    constructor() {}

    
    generateCombinations(colors, sizes) {
        const combinations = [];
        colors.forEach(color => {
            sizes.forEach(size => {
                combinations.push({ colorId: color.colorId, sizeId: size.sizeId });
            });
        });
        return combinations;
    }

    
    filterNewCombinations(combinations, existingVariants) {
        const existingSet = new Set(existingVariants.map(v => `${v.colorId}-${v.sizeId}`));
        return combinations.filter(c => !existingSet.has(`${c.colorId}-${c.sizeId}`));
    }

    
    generateTempSKU(productName, colorName, sizeName) {
        return utils.generateTempSKU(productName, colorName, sizeName);
    }

    
    generateTempBarcode(productId, colorId, sizeId) {
        return utils.generateTempBarcode(productId, colorId, sizeId);
    }
}


const variantCombinationHandler = new VariantCombinationHandler();
window.generateCombinations = (colors, sizes) => variantCombinationHandler.generateCombinations(colors, sizes);
window.filterNewCombinations = (combinations, existingVariants) => variantCombinationHandler.filterNewCombinations(combinations, existingVariants);
window.generateTempSKU = (productName, colorName, sizeName) => variantCombinationHandler.generateTempSKU(productName, colorName, sizeName);
window.generateTempBarcode = (productId, colorId, sizeId) => variantCombinationHandler.generateTempBarcode(productId, colorId, sizeId); 