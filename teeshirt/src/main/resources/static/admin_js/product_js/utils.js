/**
 * Utility Functions
 * Các hàm tiện ích và helper methods
 */

class Utils {
    constructor() {
        this.templates = new Map();
        this.autoSaveInterval = null;
    }

    
    convertVietnameseToLatin(text) {
        if (!text || typeof text !== 'string') return '';
        
        
        const vietnameseMap = {
            'à': 'a', 'á': 'a', 'ả': 'a', 'ã': 'a', 'ạ': 'a',
            'ă': 'a', 'ằ': 'a', 'ắ': 'a', 'ẳ': 'a', 'ẵ': 'a', 'ặ': 'a',
            'â': 'a', 'ầ': 'a', 'ấ': 'a', 'ẩ': 'a', 'ẫ': 'a', 'ậ': 'a',
            'è': 'e', 'é': 'e', 'ẻ': 'e', 'ẽ': 'e', 'ẹ': 'e',
            'ê': 'e', 'ề': 'e', 'ế': 'e', 'ể': 'e', 'ễ': 'e', 'ệ': 'e',
            'ì': 'i', 'í': 'i', 'ỉ': 'i', 'ĩ': 'i', 'ị': 'i',
            'ò': 'o', 'ó': 'o', 'ỏ': 'o', 'õ': 'o', 'ọ': 'o',
            'ô': 'o', 'ồ': 'o', 'ố': 'o', 'ổ': 'o', 'ỗ': 'o', 'ộ': 'o',
            'ơ': 'o', 'ờ': 'o', 'ớ': 'o', 'ở': 'o', 'ỡ': 'o', 'ợ': 'o',
            'ù': 'u', 'ú': 'u', 'ủ': 'u', 'ũ': 'u', 'ụ': 'u',
            'ư': 'u', 'ừ': 'u', 'ứ': 'u', 'ử': 'u', 'ữ': 'u', 'ự': 'u',
            'ỳ': 'y', 'ý': 'y', 'ỷ': 'y', 'ỹ': 'y', 'ỵ': 'y',
            'đ': 'd',
            
            'À': 'A', 'Á': 'A', 'Ả': 'A', 'Ã': 'A', 'Ạ': 'A',
            'Ă': 'A', 'Ằ': 'A', 'Ắ': 'A', 'Ẳ': 'A', 'Ẵ': 'A', 'Ặ': 'A',
            'Â': 'A', 'Ầ': 'A', 'Ấ': 'A', 'Ẩ': 'A', 'Ẫ': 'A', 'Ậ': 'A',
            'È': 'E', 'É': 'E', 'Ẻ': 'E', 'Ẽ': 'E', 'Ẹ': 'E',
            'Ê': 'E', 'Ề': 'E', 'Ế': 'E', 'Ể': 'E', 'Ễ': 'E', 'Ệ': 'E',
            'Ì': 'I', 'Í': 'I', 'Ỉ': 'I', 'Ĩ': 'I', 'Ị': 'I',
            'Ò': 'O', 'Ó': 'O', 'Ỏ': 'O', 'Õ': 'O', 'Ọ': 'O',
            'Ô': 'O', 'Ồ': 'O', 'Ố': 'O', 'Ổ': 'O', 'Ỗ': 'O', 'Ộ': 'O',
            'Ơ': 'O', 'Ờ': 'O', 'Ớ': 'O', 'Ở': 'O', 'Ỡ': 'O', 'Ợ': 'O',
            'Ù': 'U', 'Ú': 'U', 'Ủ': 'U', 'Ũ': 'U', 'Ụ': 'U',
            'Ư': 'U', 'Ừ': 'U', 'Ứ': 'U', 'Ử': 'U', 'Ữ': 'U', 'Ự': 'U',
            'Ỳ': 'Y', 'Ý': 'Y', 'Ỷ': 'Y', 'Ỹ': 'Y', 'Ỵ': 'Y',
            'Đ': 'D'
        };

        let result = text;
        for (const [vietnamese, latin] of Object.entries(vietnameseMap)) {
            result = result.replace(new RegExp(vietnamese, 'g'), latin);
        }

        return result;
    }

    
    generateTempSKU(productName, colorName, sizeName) {
        const productCode = this.convertVietnameseToLatin(productName).substring(0, 3).toUpperCase();
        const colorCode = this.convertVietnameseToLatin(colorName).substring(0, 3).toUpperCase();
        const sizeCode = sizeName.toUpperCase();
        
        return `${productCode}-${colorCode}-${sizeCode}`;
    }

    
    generateTempBarcode(productId, colorId, sizeId) {
        const timestamp = Date.now().toString().slice(-6);
        const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
        
        return `TSV${productId.toString().padStart(3, '0')}${colorId.toString().padStart(3, '0')}${sizeId.toString().padStart(3, '0')}${timestamp}${random}`;
    }

    
    formatPrice(price) {
        if (!price) return '0 ₫';
        return new Intl.NumberFormat('vi-VN', {
            style: 'currency',
            currency: 'VND'
        }).format(price);
    }

    
    formatQuantity(quantity) {
        if (!quantity) return '0';
        return new Intl.NumberFormat('vi-VN').format(quantity);
    }

    
    formatDate(date) {
        if (!date) return '';
        return new Intl.DateTimeFormat('vi-VN').format(new Date(date));
    }

    
    formatDateTime(date) {
        if (!date) return '';
        return new Intl.DateTimeFormat('vi-VN', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit'
        }).format(new Date(date));
    }

    
    getProductIdFromPage() {
        const urlParams = new URLSearchParams(window.location.search);
        return urlParams.get('id') || document.querySelector('input[name="productId"]')?.value;
    }

    
    getCurrentVariantId() {
        return document.getElementById('variantId')?.value;
    }

    
    generateUUID() {
        return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
            const r = Math.random() * 16 | 0;
            const v = c == 'x' ? r : (r & 0x3 | 0x8);
            return v.toString(16);
        });
    }

    
    debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }

    
    throttle(func, limit) {
        let inThrottle;
        return function() {
            const args = arguments;
            const context = this;
            if (!inThrottle) {
                func.apply(context, args);
                inThrottle = true;
                setTimeout(() => inThrottle = false, limit);
            }
        };
    }

    
    deepClone(obj) {
        if (obj === null || typeof obj !== 'object') return obj;
        if (obj instanceof Date) return new Date(obj.getTime());
        if (obj instanceof Array) return obj.map(item => this.deepClone(item));
        if (typeof obj === 'object') {
            const clonedObj = {};
            for (const key in obj) {
                if (obj.hasOwnProperty(key)) {
                    clonedObj[key] = this.deepClone(obj[key]);
                }
            }
            return clonedObj;
        }
    }

    
    mergeObjects(...objects) {
        return objects.reduce((result, obj) => {
            return { ...result, ...obj };
        }, {});
    }

    
    isEmpty(obj) {
        if (obj === null || obj === undefined) return true;
        if (typeof obj === 'string') return obj.trim() === '';
        if (Array.isArray(obj)) return obj.length === 0;
        if (typeof obj === 'object') return Object.keys(obj).length === 0;
        return false;
    }

    
    getNestedValue(obj, path) {
        return path.split('.').reduce((current, key) => {
            return current && current[key] !== undefined ? current[key] : undefined;
        }, obj);
    }

    
    setNestedValue(obj, path, value) {
        const keys = path.split('.');
        const lastKey = keys.pop();
        const target = keys.reduce((current, key) => {
            if (!current[key] || typeof current[key] !== 'object') {
                current[key] = {};
            }
            return current[key];
        }, obj);
        target[lastKey] = value;
    }

    
    createTemplate(name, html) {
        this.templates.set(name, html);
    }

    
    renderTemplate(name, data = {}) {
        const template = this.templates.get(name);
        if (!template) return '';

        return template.replace(/\{\{(\w+)\}\}/g, (match, key) => {
            return data[key] || '';
        });
    }

    
    startAutoSave(key, data, interval = 30000) {
        this.stopAutoSave();
        
        this.autoSaveInterval = setInterval(() => {
            try {
                localStorage.setItem(key, JSON.stringify(data));
                
            } catch (error) {
                console.error('Auto save error:', error);
            }
        }, interval);
    }

    
    stopAutoSave() {
        if (this.autoSaveInterval) {
            clearInterval(this.autoSaveInterval);
            this.autoSaveInterval = null;
        }
    }

    
    loadAutoSavedData(key) {
        try {
            const data = localStorage.getItem(key);
            return data ? JSON.parse(data) : null;
        } catch (error) {
            console.error('Load auto saved data error:', error);
            return null;
        }
    }

    
    clearAutoSavedData(key) {
        try {
            localStorage.removeItem(key);
            
        } catch (error) {
            console.error('Clear auto saved data error:', error);
        }
    }

    
    showLoading(element, text = 'Đang tải...') {
        if (!element) return;
        
        element.disabled = true;
        element.innerHTML = `
            <span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
            ${text}
        `;
    }

    
    hideLoading(element, originalText) {
        if (!element) return;
        
        element.disabled = false;
        element.innerHTML = originalText;
    }

    
    showSuccess(message, duration = 3000) {
        this.showToast(message, 'success', duration);
    }

    
    showError(message, duration = 5000) {
        this.showToast(message, 'danger', duration);
    }

    
    showWarning(message, duration = 4000) {
        this.showToast(message, 'warning', duration);
    }

    
    showInfo(message, duration = 3000) {
        this.showToast(message, 'info', duration);
    }

    
    showToast(message, type = 'info', duration = 3000) {
        const toast = document.createElement('div');
        toast.className = `toast align-items-center text-white bg-${type} border-0`;
        toast.setAttribute('role', 'alert');
        toast.innerHTML = `
            <div class="d-flex">
                <div class="toast-body">${message}</div>
                <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>
            </div>
        `;
        
        const container = document.querySelector('.toast-container') || document.body;
        container.appendChild(toast);
        
        const bsToast = new bootstrap.Toast(toast);
        bsToast.show();
        
        
        setTimeout(() => {
            toast.remove();
        }, duration);
    }

    
    async copyToClipboard(text) {
        try {
            await navigator.clipboard.writeText(text);
            this.showSuccess('Đã copy vào clipboard!');
        } catch (error) {
            console.error('Copy to clipboard error:', error);
            this.showError('Không thể copy vào clipboard');
        }
    }

    
    downloadFile(data, filename, type = 'text/plain') {
        const blob = new Blob([data], { type });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    }

    
    exportToCSV(data, filename) {
        if (!Array.isArray(data) || data.length === 0) {
            this.showError('Không có dữ liệu để export');
            return;
        }

        const headers = Object.keys(data[0]);
        const csvContent = [
            headers.join(','),
            ...data.map(row => headers.map(header => `"${row[header] || ''}"`).join(','))
        ].join('\n');

        this.downloadFile(csvContent, filename, 'text/csv');
    }

    
    exportToJSON(data, filename) {
        const jsonContent = JSON.stringify(data, null, 2);
        this.downloadFile(jsonContent, filename, 'application/json');
    }

    
    importFromFile(file, callback) {
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = JSON.parse(e.target.result);
                callback(data);
            } catch (error) {
                this.showError('File không đúng định dạng JSON');
            }
        };
        reader.readAsText(file);
    }

    
    validateFileType(file, allowedTypes) {
        return allowedTypes.includes(file.type);
    }

    
    validateFileSize(file, maxSize) {
        return file.size <= maxSize;
    }

    
    getFileExtension(filename) {
        return filename.split('.').pop().toLowerCase();
    }

    
    sanitizeFilename(filename) {
        return filename.replace(/[^a-zA-Z0-9.-]/g, '_');
    }

    
    generateRandomString(length = 8) {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
        let result = '';
        for (let i = 0; i < length; i++) {
            result += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return result;
    }

    
    generateRandomNumber(min, max) {
        return Math.floor(Math.random() * (max - min + 1)) + min;
    }

    
    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    
    async retry(fn, maxAttempts = 3, delay = 1000) {
        for (let attempt = 1; attempt <= maxAttempts; attempt++) {
            try {
                return await fn();
            } catch (error) {
                if (attempt === maxAttempts) throw error;
                await this.sleep(delay * attempt);
            }
        }
    }
}


const utils = new Utils();


window.convertVietnameseToLatin = (text) => utils.convertVietnameseToLatin(text);
window.generateTempSKU = (productName, colorName, sizeName) => utils.generateTempSKU(productName, colorName, sizeName);
window.generateTempBarcode = (productId, colorId, sizeId) => utils.generateTempBarcode(productId, colorId, sizeId);
window.formatPrice = (price) => utils.formatPrice(price);
window.formatQuantity = (quantity) => utils.formatQuantity(quantity);
window.getProductIdFromPage = () => utils.getProductIdFromPage();
window.getCurrentVariantId = () => utils.getCurrentVariantId();
window.showSuccess = (message) => utils.showSuccess(message);
window.showError = (message) => utils.showError(message);
window.showWarning = (message) => utils.showWarning(message);
window.showInfo = (message) => utils.showInfo(message); 