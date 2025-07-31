/**
 * Image Upload Handler
 * Xử lý tất cả logic upload ảnh cho sản phẩm và biến thể
 */

class ImageUploader {
    constructor() {
        this.maxFileSize = 5 * 1024 * 1024; // 5MB
        this.maxFiles = 5;
        this.supportedTypes = ['image/jpeg', 'image/png', 'image/gif'];
    }

    // Khởi tạo upload cho sản phẩm
    initProductImageUpload() {
        const uploadArea = document.querySelector('.product-upload-area');
        const fileInput = document.getElementById('productImageInput');
        
        if (!uploadArea || !fileInput) return;

        // Drag & Drop events
        uploadArea.addEventListener('dragover', (e) => {
            e.preventDefault();
            uploadArea.classList.add('dragover');
        });

        uploadArea.addEventListener('dragleave', () => {
            uploadArea.classList.remove('dragover');
        });

        uploadArea.addEventListener('drop', (e) => {
            e.preventDefault();
            uploadArea.classList.remove('dragover');
            const files = Array.from(e.dataTransfer.files);
            this.handleProductImageFiles(files);
        });

        // Click to upload
        fileInput.addEventListener('change', (e) => {
            const files = Array.from(e.target.files);
            this.handleProductImageFiles(files);
        });
    }

    // Khởi tạo upload cho biến thể
    initVariantImageUpload() {
        const uploadAreas = document.querySelectorAll('.upload-area');
        
        uploadAreas.forEach(area => {
            const fileInput = area.querySelector('input[type="file"]');
            if (!fileInput) return;

            // Drag & Drop events
            area.addEventListener('dragover', (e) => {
                e.preventDefault();
                area.classList.add('dragover');
            });

            area.addEventListener('dragleave', () => {
                area.classList.remove('dragover');
            });

            area.addEventListener('drop', (e) => {
                e.preventDefault();
                area.classList.remove('dragover');
                const files = Array.from(e.dataTransfer.files);
                this.handleVariantImageFiles(files, area);
            });

            // Click to upload
            fileInput.addEventListener('change', (e) => {
                const files = Array.from(e.target.files);
                this.handleVariantImageFiles(files, area);
            });
        });
    }

    // Xử lý files ảnh sản phẩm
    handleProductImageFiles(files) {
        const validFiles = this.validateFiles(files);
        if (validFiles.length === 0) return;

        // Hiển thị preview
        this.showProductImagePreview(validFiles);
        
        // Cập nhật count
        this.updateProductImageCount();
    }

    // Xử lý files ảnh biến thể
    handleVariantImageFiles(files, uploadArea) {
        const validFiles = this.validateFiles(files);
        if (validFiles.length === 0) return;

        // Hiển thị preview
        this.showVariantImagePreview(validFiles, uploadArea);
    }

    // Validate files
    validateFiles(files) {
        const validFiles = [];
        
        files.forEach(file => {
            if (!this.supportedTypes.includes(file.type)) {
                this.showError(`File ${file.name} không được hỗ trợ. Chỉ chấp nhận JPG, PNG, GIF.`);
                return;
            }
            
            if (file.size > this.maxFileSize) {
                this.showError(`File ${file.name} quá lớn. Tối đa 5MB.`);
                return;
            }
            
            validFiles.push(file);
        });

        return validFiles;
    }

    // Hiển thị preview ảnh sản phẩm
    showProductImagePreview(files) {
        const container = document.getElementById('newProductImagesList');
        if (!container) return;

        files.forEach(file => {
            const reader = new FileReader();
            reader.onload = (e) => {
                const imageItem = this.createImageItem(e.target.result, file.name, file.size);
                container.appendChild(imageItem);
            };
            reader.readAsDataURL(file);
        });

        // Hiển thị container
        document.getElementById('newProductImagesContainer').style.display = 'block';
    }

    // Hiển thị preview ảnh biến thể
    showVariantImagePreview(files, uploadArea) {
        const container = uploadArea.closest('.modal-body').querySelector('#newImagesList');
        if (!container) return;

        files.forEach(file => {
            const reader = new FileReader();
            reader.onload = (e) => {
                const imageItem = this.createImageItem(e.target.result, file.name, file.size);
                container.appendChild(imageItem);
            };
            reader.readAsDataURL(file);
        });

        // Hiển thị container
        const newContainer = uploadArea.closest('.modal-body').querySelector('#newImagesContainer');
        if (newContainer) {
            newContainer.style.display = 'block';
        }
    }

    // Tạo image item
    createImageItem(src, name, size) {
        const item = document.createElement('div');
        item.className = 'image-item';
        
        const sizeKB = Math.round(size / 1024);
        const sizeText = sizeKB > 1024 ? `${(sizeKB / 1024).toFixed(1)}MB` : `${sizeKB}KB`;
        
        item.innerHTML = `
            <img src="${src}" alt="${name}" />
            <button type="button" class="delete-btn" onclick="this.parentElement.remove()">
                <i class="fas fa-times"></i>
            </button>
            <div class="image-info">${sizeText}</div>
        `;
        
        return item;
    }

    // Upload ảnh sản phẩm lên server
    async uploadProductImages(productId) {
        const container = document.getElementById('newProductImagesList');
        if (!container || container.children.length === 0) return [];

        const formData = new FormData();
        const imageInput = document.getElementById('productImageInput');
        
        if (imageInput.files.length > 0) {
            Array.from(imageInput.files).forEach(file => {
                formData.append('images', file);
            });
        }

        try {
            const response = await fetch(`/api/admin/products/${productId}/images`, {
                method: 'POST',
                body: formData
            });

            if (response.ok) {
                const result = await response.json();
                return result.data || [];
            } else {
                throw new Error('Upload failed');
            }
        } catch (error) {
            this.showError('Lỗi upload ảnh: ' + error.message);
            return [];
        }
    }

    // Upload ảnh biến thể lên server
    async uploadVariantImages(variantId) {
        const container = document.querySelector('#newImagesList');
        if (!container || container.children.length === 0) return [];

        const formData = new FormData();
        const imageInput = document.querySelector('#variantImageInput');
        
        if (imageInput.files.length > 0) {
            Array.from(imageInput.files).forEach(file => {
                formData.append('images', file);
            });
        }

        try {
            const response = await fetch(`/api/admin/variants/${variantId}/images`, {
                method: 'POST',
                body: formData
            });

            if (response.ok) {
                const result = await response.json();
                return result.data || [];
            } else {
                throw new Error('Upload failed');
            }
        } catch (error) {
            this.showError('Lỗi upload ảnh biến thể: ' + error.message);
            return [];
        }
    }

    // Cập nhật count ảnh sản phẩm
    updateProductImageCount() {
        const container = document.getElementById('newProductImagesList');
        const countElement = document.getElementById('product-image-count');
        
        if (!container || !countElement) return;

        const currentCount = container.children.length;
        const remaining = this.maxFiles - currentCount;
        
        countElement.textContent = `Còn lại: ${remaining} ảnh`;
        
        if (remaining <= 0) {
            countElement.textContent = 'Đã đạt giới hạn ảnh';
            countElement.style.color = '#dc3545';
        }
    }

    // Hiển thị ảnh hiện tại của sản phẩm
    showCurrentProductImages(images) {
        const container = document.getElementById('productImageList');
        if (!container || !images) return;

        container.innerHTML = '';
        images.forEach((image, index) => {
            const item = document.createElement('div');
            item.className = 'product-image-item';
            
            item.innerHTML = `
                <img src="${image.imageUrl}" alt="Product Image" />
                <button type="button" class="delete-btn" onclick="deleteProductImage(${image.imageId})">
                    <i class="fas fa-times"></i>
                </button>
                ${index === 0 ? '<span class="main-image-badge">Chính</span>' : ''}
            `;
            
            container.appendChild(item);
        });
    }

    // Hiển thị ảnh hiện tại của biến thể
    showCurrentVariantImages(images, containerId) {
        const container = document.getElementById(containerId);
        if (!container || !images) return;

        container.innerHTML = '';
        images.forEach(image => {
            const item = document.createElement('div');
            item.className = 'image-item';
            
            item.innerHTML = `
                <img src="${image.imageUrl}" alt="Variant Image" />
                <button type="button" class="delete-btn" onclick="deleteVariantImage(${image.imageId})">
                    <i class="fas fa-times"></i>
                </button>
            `;
            
            container.appendChild(item);
        });
    }

    // Xóa ảnh
    async deleteImage(imageId, type = 'product') {
        try {
            const response = await fetch(`/api/admin/${type === 'product' ? 'products' : 'variants'}/images/${imageId}`, {
                method: 'DELETE'
            });

            if (response.ok) {
                // Refresh images
                if (type === 'product') {
                    // Refresh product images
                    const productId = getProductIdFromPage();
                    const images = await this.getProductImages(productId);
                    this.showCurrentProductImages(images);
                } else {
                    // Refresh variant images
                    const variantId = getCurrentVariantId();
                    const images = await this.getVariantImages(variantId);
                    this.showCurrentVariantImages(images, 'variantImageList');
                }
            } else {
                throw new Error('Delete failed');
            }
        } catch (error) {
            this.showError('Lỗi xóa ảnh: ' + error.message);
        }
    }

    // Lấy ảnh sản phẩm
    async getProductImages(productId) {
        try {
            const response = await fetch(`/api/admin/products/${productId}/images`);
            if (response.ok) {
                const result = await response.json();
                return result.data || [];
            }
        } catch (error) {
            console.error('Lỗi lấy ảnh sản phẩm:', error);
        }
        return [];
    }

    // Lấy ảnh biến thể
    async getVariantImages(variantId) {
        try {
            const response = await fetch(`/api/admin/variants/${variantId}/images`);
            if (response.ok) {
                const result = await response.json();
                return result.data || [];
            }
        } catch (error) {
            console.error('Lỗi lấy ảnh biến thể:', error);
        }
        return [];
    }

    // Hiển thị lỗi
    showError(message) {
        // Tạo toast notification
        const toast = document.createElement('div');
        toast.className = 'toast align-items-center text-white bg-danger border-0';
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
        
        // Tự động xóa sau 5 giây
        setTimeout(() => {
            toast.remove();
        }, 5000);
    }
}

// Khởi tạo global instance
const imageUploader = new ImageUploader();

// Global functions để gọi từ HTML
window.deleteProductImage = (imageId) => imageUploader.deleteImage(imageId, 'product');
window.deleteVariantImage = (imageId) => imageUploader.deleteImage(imageId, 'variant');

// Khởi tạo khi DOM ready
document.addEventListener('DOMContentLoaded', () => {
    imageUploader.initProductImageUpload();
    imageUploader.initVariantImageUpload();
}); 