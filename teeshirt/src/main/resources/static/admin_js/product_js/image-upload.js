/**
 * Image Upload Handler
 * Xử lý tất cả logic upload ảnh cho sản phẩm và biến thể
 */

class ImageUploader {
    constructor() {
        this.maxFileSize = 5 * 1024 * 1024; 
        this.maxFiles = 5;
        this.supportedTypes = ['image/jpeg', 'image/png', 'image/gif'];
    }

    
    initProductImageUpload() {
        const uploadArea = document.querySelector('.product-upload-area');
        const fileInput = document.getElementById('productImageInput');
        
        if (!uploadArea || !fileInput) return;

        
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

        
        fileInput.addEventListener('change', (e) => {
            const files = Array.from(e.target.files);
            this.handleProductImageFiles(files);
        });
    }

    
    initVariantImageUpload() {
        const uploadAreas = document.querySelectorAll('.upload-area');
        
        uploadAreas.forEach(area => {
            const fileInput = area.querySelector('input[type="file"]');
            if (!fileInput) return;

            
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

            
            fileInput.addEventListener('change', (e) => {
                const files = Array.from(e.target.files);
                this.handleVariantImageFiles(files, area);
            });
        });
    }

    
    handleProductImageFiles(files) {
        const validFiles = this.validateFiles(files);
        if (validFiles.length === 0) return;

        
        this.showProductImagePreview(validFiles);
        
        
        this.updateProductImageCount();
    }

    
    handleVariantImageFiles(files, uploadArea) {
        const validFiles = this.validateFiles(files);
        if (validFiles.length === 0) return;

        
        this.showVariantImagePreview(validFiles, uploadArea);
    }

    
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

        
        document.getElementById('newProductImagesContainer').style.display = 'block';
    }

    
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

        
        const newContainer = uploadArea.closest('.modal-body').querySelector('#newImagesContainer');
        if (newContainer) {
            newContainer.style.display = 'block';
        }
    }

    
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
            const response = await fetch(`/api/product/${productId}/images`, {
                method: 'POST',
                body: formData
            });

            if (response.ok) {
                const result = await response.json();
                if (result.status === 'ok') {
                    return result.data || [];
                } else {
                    throw new Error(result.message || 'Upload failed');
                }
            } else {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.message || 'Upload failed');
            }
        } catch (error) {
            this.showError('Lỗi upload ảnh: ' + error.message);
            return [];
        }
    }

    
    async uploadVariantImages(variantId) {
        // Kiểm tra variantId có hợp lệ không
        if (!variantId || variantId === 'undefined' || variantId === 'null') {
            console.warn('uploadVariantImages: variantId không hợp lệ:', variantId);
            return [];
        }
        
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
            const response = await fetch(`/api/admin/variants/${variantId}/variant-images`, {
                method: 'POST',
                body: formData
            });

            if (response.ok) {
                const result = await response.json();
                if (result.status === 'ok') {
                    return result.data || [];
                } else {
                    throw new Error(result.message || 'Upload failed');
                }
            } else {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.message || 'Upload failed');
            }
        } catch (error) {
            this.showError('Lỗi upload ảnh biến thể: ' + error.message);
            return [];
        }
    }

    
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

    
    async deleteImage(imageId, type = 'product') {
        try {
            // Validate input
            if (!imageId || imageId === 'undefined' || imageId === 'null') {
                throw new Error(`Invalid imageId: ${imageId}`);
            }
            
            let endpoint;
            if (type === 'product') {
                endpoint = `/api/product/product/image/${imageId}`;
            } else {
                endpoint = `/api/admin/variants/delete-variant-image/${imageId}`;
            }
            
            console.log(`Deleting ${type} image with endpoint: ${endpoint}`);
            console.log(`Image ID: ${imageId}, Type: ${type}`);
            
            const response = await fetch(endpoint, {
                method: 'DELETE'
            });
            
            console.log(`Response status: ${response.status}`);
            console.log(`Response ok: ${response.ok}`);

            if (response.ok) {
                const result = await response.json();
                console.log(`Response body:`, result);
                if (result.status === 'ok') {
                    
                    if (type === 'product') {
                        // Refresh ảnh sản phẩm
                        const productId = getProductIdFromPage();
                        const images = await this.getProductImages(productId);
                        this.showCurrentProductImages(images);
                        
                        // Cập nhật UI nếu có function updateProductImageCount
                        if (typeof updateProductImageCount === 'function') {
                            updateProductImageCount();
                        }
                        
                        // Refresh ảnh sản phẩm nếu có function refreshProductImages
                        if (typeof refreshProductImages === 'function') {
                            refreshProductImages();
                        }
                    } else {
                        // Refresh ảnh biến thể - gọi callback nếu có
                        if (typeof window.onVariantImageDeleted === 'function') {
                            window.onVariantImageDeleted();
                        }
                        
                        console.log('Variant image deleted successfully - UI will be updated by callback');
                    }
                } else {
                    throw new Error(result.message || 'Delete failed');
                }
            } else {
                console.log(`Response not ok, trying to parse error body...`);
                const errorData = await response.json().catch((e) => {
                    console.log(`Failed to parse error response:`, e);
                    return {};
                });
                console.log(`Error response body:`, errorData);
                throw new Error(errorData.message || 'Delete failed');
            }
        } catch (error) {
            console.error('Delete image error:', error);
            this.showError('Lỗi xóa ảnh: ' + error.message);
            
            // Không reload trang, chỉ hiển thị lỗi
            // Có thể thêm retry logic hoặc manual refresh nếu cần
        }
    }

    
    async getProductImages(productId) {
        try {
            const response = await fetch(`/api/product/${productId}/images`);
            if (response.ok) {
                const result = await response.json();
                if (result.status === 'ok') {
                    return result.data || [];
                } else {
                    console.warn('getProductImages: API returned error:', result.message);
                    return [];
                }
            }
        } catch (error) {
            console.error('Lỗi lấy ảnh sản phẩm:', error);
        }
        return [];
    }

    
    async getVariantImages(variantId) {
        // Kiểm tra variantId có hợp lệ không
        if (!variantId || variantId === 'undefined' || variantId === 'null') {
            console.warn('getVariantImages: variantId không hợp lệ:', variantId);
            return [];
        }
        
        try {
            const response = await fetch(`/api/admin/variants/${variantId}/variant-images`);
            if (response.ok) {
                const result = await response.json();
                if (result.status === 'ok') {
                    return result.data || [];
                } else {
                    console.warn('getVariantImages: API returned error:', result.message);
                    return [];
                }
            }
        } catch (error) {
            console.error('Lỗi lấy ảnh biến thể:', error);
        }
        return [];
    }

    
    showError(message) {
        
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
        
        
        setTimeout(() => {
            toast.remove();
        }, 5000);
    }
}


const imageUploader = new ImageUploader();

// Export imageUploader ra global scope để các file khác có thể sử dụng
window.imageUploader = imageUploader;

// Global functions để xóa ảnh
window.deleteProductImage = (imageId) => imageUploader.deleteImage(imageId, 'product');
window.deleteVariantImage = (imageId) => imageUploader.deleteImage(imageId, 'variant');


document.addEventListener('DOMContentLoaded', () => {
    imageUploader.initProductImageUpload();
    imageUploader.initVariantImageUpload();
}); 