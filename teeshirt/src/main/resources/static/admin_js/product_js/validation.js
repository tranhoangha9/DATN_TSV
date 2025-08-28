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
        } else if (parseFloat(basePrice) > 999999999) {
            this.addError('product-price', 'Giá sản phẩm không được vượt quá 999,999,999 VNĐ');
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

        // Chỉ kiểm tra trống các trường bắt buộc
        
        if (!name || name.trim() === '') {
            this.addError('variantName', 'Tên biến thể không được để trống');
            isValid = false;
        }

        if (!sku || sku.trim() === '') {
            this.addError('variantSku', 'SKU không được để trống');
            isValid = false;
        }

        if (!price || parseFloat(price) <= 0) {
            this.addError('variantPrice', 'Giá gốc không được để trống và phải lớn hơn 0');
            isValid = false;
        }

        if (quantity === undefined || quantity === null || parseInt(quantity) < 0) {
            this.addError('variantQuantity', 'Tồn kho không được để trống và không được âm');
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

        variants.forEach((variant, index) => {
            // Chỉ kiểm tra trống các trường bắt buộc
            
            if (!variant.sku || variant.sku.trim() === '') {
                this.addVariantError(index, 'sku', 'SKU không được để trống');
                isValid = false;
            }

            if (!variant.barcode || variant.barcode.trim() === '') {
                this.addVariantError(index, 'barcode', 'Barcode không được để trống');
                isValid = false;
            }

            if (!variant.price || parseFloat(variant.price) <= 0) {
                this.addVariantError(index, 'price', 'Giá gốc không được để trống và phải lớn hơn 0');
                isValid = false;
            }

            if (variant.stock === undefined || variant.stock === null || parseInt(variant.stock) < 0) {
                this.addVariantError(index, 'stock', 'Tồn kho không được để trống và không được âm');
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
        
        // Xóa lỗi cũ
        field.classList.remove('is-invalid');
        const feedback = field.parentNode.querySelector('.invalid-feedback');
        if (feedback) {
            feedback.style.display = 'none';
        }

        // Validate từng trường
        switch (fieldId) {
            case 'product-name':
                if (!value || value.length < 3) {
                    this.showFieldError(fieldId, 'Tên sản phẩm phải có ít nhất 3 ký tự');
                } else if (value.length > 100) {
                    this.showFieldError(fieldId, 'Tên sản phẩm không được vượt quá 100 ký tự');
                }
                break;
                
            case 'product-price':
            case 'product-base-price':
                if (!value || parseFloat(value) <= 0) {
                    this.showFieldError(fieldId, 'Giá sản phẩm phải lớn hơn 0');
                }
                break;
                
            case 'variantSku':
                if (!value || value.length < 3) {
                    this.showFieldError(fieldId, 'SKU phải có ít nhất 3 ký tự');
                } else if (value.length > 50) {
                    this.showFieldError(fieldId, 'SKU không được vượt quá 50 ký tự');
                } else if (!this.isValidSKU(value)) {
                    this.showFieldError(fieldId, 'SKU chỉ được chứa chữ hoa, số và dấu gạch ngang');
                }
                break;
                
            case 'variantPrice':
                if (!value || parseFloat(value) <= 0) {
                    this.showFieldError(fieldId, 'Giá biến thể phải lớn hơn 0');
                }
                break;
                
            case 'variantStock':
            case 'variant-quantity':
                if (!value || parseInt(value) < 0) {
                    this.showFieldError(fieldId, 'Số lượng tồn kho không được âm');
                } else if (parseInt(value) > 10000) {
                    this.showFieldError(fieldId, 'Số lượng tồn kho không được vượt quá 10,000');
                }
                break;
                
            case 'product-description':
                if (value && value.length > 2000) {
                    this.showFieldError(fieldId, 'Mô tả sản phẩm không được vượt quá 2000 ký tự');
                }
                break;
                
            case 'product-short-description':
                if (value && value.length > 500) {
                    this.showFieldError(fieldId, 'Mô tả ngắn không được vượt quá 500 ký tự');
                }
                break;
        }
    }

    
    formatPrice(input) {
        let value = input.value.replace(/[^\d]/g, '');
        
        // Ngăn chặn giá âm
        if (parseFloat(value) < 0) {
            value = '0';
        }
        
        input.value = value;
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