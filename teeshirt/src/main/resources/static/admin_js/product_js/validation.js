/**
 * Validation Handler
 * Xử lý tất cả logic validation cho form và biến thể
 */

class Validator {
    constructor() {
        this.errors = new Map();
        this.warnings = new Map();
    }

    
    validateProductForm() {
        this.clearErrors();
        
        const name = document.getElementById('product-name')?.value?.trim();
        const basePrice = document.getElementById('product-price')?.value;
        const materialId = document.getElementById('product-material')?.value;
        
        let isValid = true;

        
        if (!name || name.length < 3) {
            this.addError('product-name', 'Tên sản phẩm phải có ít nhất 3 ký tự');
            isValid = false;
        }

        
        if (!basePrice || parseFloat(basePrice) <= 0) {
            this.addError('product-price', 'Giá sản phẩm phải lớn hơn 0');
            isValid = false;
        }

        
        if (!materialId) {
            this.addError('product-material', 'Vui lòng chọn chất liệu');
            isValid = false;
        }

        
        const selectedCategories = document.querySelectorAll('.category-checkbox:checked');
        if (selectedCategories.length === 0) {
            this.addError('category', 'Vui lòng chọn ít nhất 1 danh mục');
            isValid = false;
        }

        this.displayErrors();
        return isValid;
    }

    
    validateVariantForm() {
        this.clearErrors();
        
        const name = document.getElementById('variantName')?.value?.trim();
        const sku = document.getElementById('variantSku')?.value?.trim();
        const price = document.getElementById('variantPrice')?.value;
        const quantity = document.getElementById('variantQuantity')?.value;
        
        let isValid = true;

        
        if (!name || name.length < 3) {
            this.addError('variantName', 'Tên biến thể phải có ít nhất 3 ký tự');
            isValid = false;
        }

        
        if (!sku || sku.length < 3) {
            this.addError('variantSku', 'SKU phải có ít nhất 3 ký tự');
            isValid = false;
        } else if (!this.isValidSKU(sku)) {
            this.addError('variantSku', 'SKU chỉ được chứa chữ cái, số và dấu gạch ngang');
            isValid = false;
        }

        
        if (!price || parseFloat(price) <= 0) {
            this.addError('variantPrice', 'Giá biến thể phải lớn hơn 0');
            isValid = false;
        }

        
        if (!quantity || parseInt(quantity) < 0) {
            this.addError('variantQuantity', 'Số lượng tồn kho không được âm');
            isValid = false;
        }

        this.displayErrors();
        return isValid;
    }

    
    validateVariantList(variants) {
        this.clearErrors();
        
        if (!variants || variants.length === 0) {
            this.addModalError('Vui lòng chọn ít nhất 1 màu và 1 size để tạo biến thể');
            return false;
        }

        let isValid = true;
        const skuSet = new Set();
        const barcodeSet = new Set();

        variants.forEach((variant, index) => {
            
            if (!variant.sku || variant.sku.trim() === '') {
                this.addVariantError(index, 'sku', 'SKU không được để trống');
                isValid = false;
            } else if (!this.isValidSKU(variant.sku)) {
                this.addVariantError(index, 'sku', 'SKU chỉ được chứa chữ cái, số và dấu gạch ngang');
                isValid = false;
            } else if (skuSet.has(variant.sku)) {
                this.addVariantError(index, 'sku', 'SKU bị trùng lặp');
                isValid = false;
            } else {
                skuSet.add(variant.sku);
            }

            
            if (variant.barcode && variant.barcode.trim() !== '') {
                if (!this.isValidBarcode(variant.barcode)) {
                    this.addVariantError(index, 'barcode', 'Barcode chỉ được chứa chữ cái và số');
                    isValid = false;
                } else if (barcodeSet.has(variant.barcode)) {
                    this.addVariantError(index, 'barcode', 'Barcode bị trùng lặp');
                    isValid = false;
                } else {
                    barcodeSet.add(variant.barcode);
                }
            }

            
            if (!variant.price || parseFloat(variant.price) <= 0) {
                this.addVariantError(index, 'price', 'Giá phải lớn hơn 0');
                isValid = false;
            }

            
            if (!variant.stock || parseInt(variant.stock) < 0) {
                this.addVariantError(index, 'stock', 'Số lượng không được âm');
                isValid = false;
            }

            
            if (variant.images && variant.images.length > 5) {
                this.addVariantError(index, 'images', 'Tối đa 5 ảnh cho mỗi biến thể');
                isValid = false;
            }
        });

        this.displayVariantErrors();
        return isValid;
    }

    
    isValidSKU(sku) {
        
        const skuRegex = /^[A-Za-z0-9_-]+$/;
        return skuRegex.test(sku);
    }

    
    isValidBarcode(barcode) {
        
        const barcodeRegex = /^[A-Za-z0-9]+$/;
        return barcodeRegex.test(barcode);
    }

    
    isValidEmail(email) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    }

    
    isValidPhone(phone) {
        const phoneRegex = /^[0-9+\-\s()]+$/;
        return phoneRegex.test(phone) && phone.length >= 10;
    }

    
    validatePriceRange(minPrice, maxPrice) {
        if (minPrice && maxPrice && parseFloat(minPrice) > parseFloat(maxPrice)) {
            return false;
        }
        return true;
    }

    
    validateStockQuantity(quantity) {
        return quantity >= 0 && quantity <= 999999;
    }

    
    validateImageFiles(files) {
        const maxSize = 5 * 1024 * 1024; 
        const allowedTypes = ['image/jpeg', 'image/png', 'image/gif'];
        
        for (let file of files) {
            if (!allowedTypes.includes(file.type)) {
                return { valid: false, message: `File ${file.name} không được hỗ trợ` };
            }
            
            if (file.size > maxSize) {
                return { valid: false, message: `File ${file.name} quá lớn (tối đa 5MB)` };
            }
        }
        
        return { valid: true };
    }

    
    addError(fieldId, message) {
        this.errors.set(fieldId, message);
    }

    
    addVariantError(variantIndex, field, message) {
        const key = `variant-${variantIndex}-${field}`;
        this.errors.set(key, message);
    }

    
    addModalError(message) {
        this.errors.set('modal', message);
    }

    
    addWarning(fieldId, message) {
        this.warnings.set(fieldId, message);
    }

    
    clearErrors() {
        this.errors.clear();
        this.warnings.clear();
        
        
        document.querySelectorAll('.is-invalid').forEach(el => {
            el.classList.remove('is-invalid');
        });
        
        document.querySelectorAll('.invalid-feedback').forEach(el => {
            el.style.display = 'none';
        });
        
        document.querySelectorAll('.alert-danger').forEach(el => {
            el.style.display = 'none';
        });
    }

    
    displayErrors() {
        this.errors.forEach((message, fieldId) => {
            if (fieldId === 'modal') {
                this.showModalError(message);
            } else {
                this.showFieldError(fieldId, message);
            }
        });
    }

    
    displayVariantErrors() {
        this.errors.forEach((message, key) => {
            if (key.startsWith('variant-')) {
                const parts = key.split('-');
                const variantIndex = parts[1];
                const field = parts[2];
                this.showVariantFieldError(variantIndex, field, message);
            }
        });
    }

    
    showFieldError(fieldId, message) {
        const field = document.getElementById(fieldId);
        if (!field) return;

        field.classList.add('is-invalid');
        
        let feedback = field.parentNode.querySelector('.invalid-feedback');
        if (!feedback) {
            feedback = document.createElement('div');
            feedback.className = 'invalid-feedback';
            field.parentNode.appendChild(feedback);
        }
        
        feedback.textContent = message;
        feedback.style.display = 'block';
    }

    
    showVariantFieldError(variantIndex, field, message) {
        const fieldElement = document.querySelector(`#variant-${variantIndex}-${field}`);
        if (!fieldElement) return;

        fieldElement.classList.add('is-invalid');
        
        let feedback = fieldElement.parentNode.querySelector('.invalid-feedback');
        if (!feedback) {
            feedback = document.createElement('div');
            feedback.className = 'invalid-feedback';
            feedback.style.fontSize = '12px';
            fieldElement.parentNode.appendChild(feedback);
        }
        
        feedback.textContent = message;
        feedback.style.display = 'block';
    }

    
    showModalError(message) {
        const errorContainer = document.getElementById('modal-variant-error');
        if (errorContainer) {
            errorContainer.innerHTML = message;
            errorContainer.style.display = 'block';
        }
    }

    
    hideModalError() {
        const errorContainer = document.getElementById('modal-variant-error');
        if (errorContainer) {
            errorContainer.style.display = 'none';
        }
    }

    
    setupRealTimeValidation() {
        
        const productFields = ['product-name', 'product-price', 'product-material'];
        productFields.forEach(fieldId => {
            const field = document.getElementById(fieldId);
            if (field) {
                field.addEventListener('blur', () => {
                    this.validateField(fieldId);
                });
            }
        });

        
        const variantFields = ['variantName', 'variantSku', 'variantPrice', 'variantQuantity'];
        variantFields.forEach(fieldId => {
            const field = document.getElementById(fieldId);
            if (field) {
                field.addEventListener('blur', () => {
                    this.validateField(fieldId);
                });
            }
        });
    }

    
    validateField(fieldId) {
        const field = document.getElementById(fieldId);
        if (!field) return;

        const value = field.value?.trim();
        
        
        field.classList.remove('is-invalid');
        const feedback = field.parentNode.querySelector('.invalid-feedback');
        if (feedback) {
            feedback.style.display = 'none';
        }

        
        switch (fieldId) {
            case 'product-name':
                if (!value || value.length < 3) {
                    this.showFieldError(fieldId, 'Tên sản phẩm phải có ít nhất 3 ký tự');
                }
                break;
                
            case 'product-price':
                if (!value || parseFloat(value) <= 0) {
                    this.showFieldError(fieldId, 'Giá sản phẩm phải lớn hơn 0');
                }
                break;
                
            case 'variantSku':
                if (!value || value.length < 3) {
                    this.showFieldError(fieldId, 'SKU phải có ít nhất 3 ký tự');
                } else if (!this.isValidSKU(value)) {
                    this.showFieldError(fieldId, 'SKU chỉ được chứa chữ cái, số và dấu gạch ngang');
                }
                break;
                
            case 'variantPrice':
                if (!value || parseFloat(value) <= 0) {
                    this.showFieldError(fieldId, 'Giá biến thể phải lớn hơn 0');
                }
                break;
        }
    }

    
    formatPrice(input) {
        let value = input.value.replace(/[^\d]/g, '');
        if (value) {
            value = parseInt(value).toLocaleString('vi-VN');
            input.value = value;
        }
    }

    
    formatQuantity(input) {
        let value = input.value.replace(/[^\d]/g, '');
        if (value) {
            input.value = parseInt(value);
        }
    }
}


const validator = new Validator();


window.validateProductForm = () => validator.validateProductForm();
window.validateVariantForm = () => validator.validateVariantForm();
window.validateVariantList = (variants) => validator.validateVariantList(variants);
window.showModalError = (message) => validator.showModalError(message);
window.hideModalError = () => validator.hideModalError();


document.addEventListener('DOMContentLoaded', () => {
    validator.setupRealTimeValidation();
}); 