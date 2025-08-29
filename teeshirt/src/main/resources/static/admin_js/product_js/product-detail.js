document.addEventListener('DOMContentLoaded', function () {
    // Xóa tất cả thông báo cũ khi trang load
    clearAllToasts();
    
    // Ẩn tất cả flash messages cũ
    const flashMessages = document.getElementById('flash-messages');
    if (flashMessages) {
        const alerts = flashMessages.querySelectorAll('.alert');
        alerts.forEach(alert => {
            alert.style.display = 'none';
        });
    }
    
    const tooltipTriggerList = document.querySelectorAll('[data-bs-toggle="tooltip"]');
    tooltipTriggerList.forEach(tooltipTriggerEl => new bootstrap.Tooltip(tooltipTriggerEl));

    
    initImageUploadForModal({
        inputId: 'variantImageInput',
        uploadAreaSelector: '#variantDetailModal .upload-area',
        newImagesListId: 'newImagesList',
        newImagesContainerId: 'newImagesContainer',
        filesKey: 'newVariantFiles'
    });
    
    initImageUploadForModal({
        inputId: 'variantImageInput2',
        uploadAreaSelector: '#addVariantModal .upload-area',
        newImagesListId: 'newImagesList2',
        newImagesContainerId: 'newImagesContainer2',
        filesKey: 'newVariantFiles2'
    });

    
    initProductImageHandling();

    
    displayCurrentProductImages();

    
    initCategoryTree();

    if (document.getElementById('variantColor'))
        document.getElementById('variantColor').addEventListener('change', onVariantSelectChange);
    if (document.getElementById('variantSize'))
        document.getElementById('variantSize').addEventListener('change', onVariantSelectChange);
});

/**
 * Khởi tạo xử lý ảnh cho modal biến thể (dùng chung cho cả 2 modal)
 * @param {string} inputId - id input file
 * @param {string} uploadAreaSelector - selector vùng upload
 * @param {string} newImagesListId - id list ảnh mới
 * @param {string} newImagesContainerId - id container ảnh mới
 * @param {string} filesKey - key lưu files vào window
 */
function initImageUploadForModal({
    inputId,
    uploadAreaSelector,
    newImagesListId,
    newImagesContainerId,
    filesKey
}) {
    const uploadArea = document.querySelector(uploadAreaSelector);
    const fileInput = document.getElementById(inputId);
    const newImagesList = document.getElementById(newImagesListId);
    const newImagesContainer = document.getElementById(newImagesContainerId);
    if (!uploadArea || !fileInput) return;
    window[filesKey] = [];
    
    uploadArea.replaceWith(uploadArea.cloneNode(true));
    fileInput.replaceWith(fileInput.cloneNode(true));
    
    const uploadAreaNew = document.querySelector(uploadAreaSelector);
    const fileInputNew = document.getElementById(inputId);
    
    uploadAreaNew.addEventListener('dragover', function (e) {
        e.preventDefault();
        uploadAreaNew.classList.add('dragover');
    });
    uploadAreaNew.addEventListener('dragleave', function (e) {
        e.preventDefault();
        uploadAreaNew.classList.remove('dragover');
    });
    uploadAreaNew.addEventListener('drop', function (e) {
        e.preventDefault();
        uploadAreaNew.classList.remove('dragover');
        const files = e.dataTransfer.files;
        handleImageFilesGeneric(files, newImagesListId, newImagesContainerId, filesKey);
    });
    uploadAreaNew.addEventListener('click', function (e) {
        
        if (e.target !== fileInputNew) {
            fileInputNew.click();
        }
    });
    fileInputNew.addEventListener('change', function (e) {
        handleImageFilesGeneric(e.target.files, newImagesListId, newImagesContainerId, filesKey);
    });
}

/**
 * Xử lý files ảnh cho modal biến thể (dùng chung)
 */
function handleImageFilesGeneric(files, newImagesListId, newImagesContainerId, filesKey) {
    const newImagesList = document.getElementById(newImagesListId);
    const newImagesContainer = document.getElementById(newImagesContainerId);
    Array.from(files).forEach(file => {
        if (file.type.startsWith('image/')) {
            if (file.size > 5 * 1024 * 1024) {
                alert(`File ${file.name} quá lớn. Vui lòng chọn file nhỏ hơn 5MB.`);
                return;
            }
            const reader = new FileReader();
            reader.onload = function (e) {
                const fileIndex = window[filesKey].length;
                window[filesKey].push(file);
                const imageItem = createImageItemGeneric(e.target.result, file.name, fileIndex, 'new', null, newImagesListId, filesKey);
                newImagesList.appendChild(imageItem);
                newImagesContainer.style.display = 'block';
            };
            reader.readAsDataURL(file);
        }
    });
}

/**
 * Tạo element ảnh cho modal biến thể (dùng chung)
 */
function createImageItemGeneric(src, name, fileIndex = null, type = 'existing', imageId = null, newImagesListId, filesKey) {
    const imageItem = document.createElement('div');
    imageItem.className = 'image-item';
    imageItem.dataset.type = type;
    if (fileIndex !== null) imageItem.dataset.fileIndex = fileIndex;
    if (imageId) imageItem.dataset.imageId = imageId;
    const img = document.createElement('img');
    img.src = src;
    img.alt = name;
    img.title = name;
    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'delete-btn';
    deleteBtn.innerHTML = '×';
    deleteBtn.title = 'Xóa ảnh';
    deleteBtn.onclick = function () {
        deleteImageItemGeneric(imageItem, newImagesListId, filesKey);
    };
    const imageInfo = document.createElement('div');
    imageInfo.className = 'image-info';
    imageInfo.textContent = name.length > 10 ? name.substring(0, 10) + '...' : name;
    imageItem.appendChild(img);
    imageItem.appendChild(deleteBtn);
    imageItem.appendChild(imageInfo);
    img.addEventListener('click', function () {
        showImagePreview(src, name);
    });
    return imageItem;
}

/**
 * Xóa ảnh cho modal biến thể (dùng chung)
 */
function deleteImageItemGeneric(imageItem, newImagesListId, filesKey) {
    const type = imageItem.dataset.type;
    const imageId = imageItem.dataset.imageId;
    const fileIndex = imageItem.dataset.fileIndex;
    
    if (type === 'existing' && imageId) {
        if (confirm('Bạn có chắc muốn xóa ảnh này?')) {
            deleteExistingImage(imageId, imageItem);
        }
    } else {
        // Xóa ảnh mới (chưa upload)
        if (fileIndex !== null && window[filesKey] && window[filesKey][fileIndex]) {
            window[filesKey].splice(fileIndex, 1);
            
            // Cập nhật index cho các ảnh còn lại
            document.querySelectorAll(`#${newImagesListId} .image-item[data-type="new"]`).forEach((item, index) => {
                if (item !== imageItem) {
                    item.dataset.fileIndex = index;
                }
            });
        }
        
        // Xóa element khỏi DOM
        imageItem.remove();
        
        // Ẩn container nếu không còn ảnh nào
        const newImagesList = document.getElementById(newImagesListId);
        if (newImagesList && newImagesList.children.length === 0) {
            const container = document.getElementById(newImagesListId.replace('List', 'Container'));
            if (container) {
                container.style.display = 'none';
            }
        }
        
        // Gọi lại render biến thể để cập nhật giao diện
        refreshVariants();
    }
}


function showImagePreview(src, name) {
    const modal = document.createElement('div');
    modal.className = 'modal fade';
    modal.innerHTML = `
        <div class="modal-dialog modal-lg">
            <div class="modal-content">
                <div class="modal-header">
                    <h5 class="modal-title">${name}</h5>
                    <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                </div>
                <div class="modal-body text-center">
                    <img src="${src}" class="image-preview" alt="${name}">
                </div>
            </div>  
        </div>
    `;

    document.body.appendChild(modal);
    const bsModal = new bootstrap.Modal(modal);
    bsModal.show();

    modal.addEventListener('hidden.bs.modal', function () {
        document.body.removeChild(modal);
    });
}


const MAX_PRODUCT_IMAGES = 5;


function updateProductImageCount() {
    const currentImages = document.querySelectorAll('#productImageList .product-image-item[data-type="existing"]').length;
    const newImages = window.newProductFiles ? window.newProductFiles.length : 0;
    const total = currentImages + newImages;
    const remain = MAX_PRODUCT_IMAGES - total;
    const countDiv = document.getElementById('product-image-count');
    const fileInput = document.getElementById('productImageInput');
    const uploadArea = document.querySelector('.product-upload-area');

    if (countDiv) {
        countDiv.textContent = `Đã chọn ${total}/${MAX_PRODUCT_IMAGES} ảnh. Có thể thêm tối đa ${remain < 0 ? 0 : remain} ảnh nữa.`;
        
        if (remain <= 0) {
            countDiv.textContent += ' (Đã đạt tối đa ảnh)';
        }
    }
    
    if (fileInput && uploadArea) {
        if (remain <= 0) {
            fileInput.disabled = true;
            uploadArea.classList.add('disabled-upload-area');
            uploadArea.style.opacity = '0.5';
            uploadArea.style.pointerEvents = 'none';
        } else {
            fileInput.disabled = false;
            uploadArea.classList.remove('disabled-upload-area');
            uploadArea.style.opacity = '';
            uploadArea.style.pointerEvents = '';
        }
    }
}


function initProductImageHandling() {
    const uploadArea = document.querySelector('.product-upload-area');
    const fileInput = document.getElementById('productImageInput');
    const newImagesList = document.getElementById('newProductImagesList');
    const newImagesContainer = document.getElementById('newProductImagesContainer');

    if (!uploadArea || !fileInput) {
        console.error('Không tìm thấy upload area hoặc file input');
        return;
    }

    
    window.newProductFiles = [];

    
    uploadArea.addEventListener('dragover', function (e) {
        e.preventDefault();
        uploadArea.classList.add('dragover');
    });

    uploadArea.addEventListener('dragleave', function (e) {
        e.preventDefault();
        uploadArea.classList.remove('dragover');
    });

    uploadArea.addEventListener('drop', function (e) {
        e.preventDefault();
        uploadArea.classList.remove('dragover');
        const files = e.dataTransfer.files;
        handleProductImageFiles(files);
    });

    
    uploadArea.addEventListener('click', function (e) {
        
        if (e.target !== fileInput) {
            fileInput.click();
        }
    });

    
    fileInput.addEventListener('change', function (e) {
        handleProductImageFiles(e.target.files);
    });

    updateProductImageCount();
}


function handleProductImageFiles(files) {
    const newImagesList = document.getElementById('newProductImagesList');
    const newImagesContainer = document.getElementById('newProductImagesContainer');

    if (!newImagesList || !newImagesContainer) {
        console.error('Không tìm thấy container elements');
        return;
    }

    
    const currentImages = document.querySelectorAll('#productImageList .product-image-item[data-type="existing"]').length;
    let newFiles = window.newProductFiles || [];
    let total = currentImages + newFiles.length;
    let remain = MAX_PRODUCT_IMAGES - total;

    
    let filesToAdd = [];
    for (let i = 0; i < files.length; i++) {
        if (newFiles.length + currentImages + filesToAdd.length >= MAX_PRODUCT_IMAGES) break;
        const file = files[i];
        if (file.type.startsWith('image/')) {
            if (file.size > 5 * 1024 * 1024) {
                alert(`File ${file.name} quá lớn. Vui lòng chọn file nhỏ hơn 5MB.`);
                continue;
            }
            filesToAdd.push(file);
        }
    }
    if (filesToAdd.length === 0) {
        alert('Không thể thêm ảnh. Đã đạt tối đa hoặc không có file hợp lệ.');
        return;
    }

    
    filesToAdd.forEach(file => {
        const reader = new FileReader();
        reader.onload = function (e) {
            const fileIndex = window.newProductFiles.length;
            window.newProductFiles.push(file);
            const imageItem = createProductImageItem(e.target.result, file.name, fileIndex, 'new');
            newImagesList.appendChild(imageItem);
            newImagesContainer.style.display = 'block';
            updateProductImageCount();
        };
        reader.readAsDataURL(file);
    });
}


function createProductImageItem(src, name, fileIndex = null, type = 'existing', imageId = null) {
    const imageItem = document.createElement('div');
    imageItem.className = 'product-image-item';
    imageItem.dataset.type = type;
    if (fileIndex !== null) {
        imageItem.dataset.fileIndex = fileIndex;
    }
    if (imageId) imageItem.dataset.imageId = imageId;

    const img = document.createElement('img');
    img.src = src;
    img.alt = name;
    img.title = name;

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'delete-btn';
    deleteBtn.innerHTML = '×';
    deleteBtn.title = 'Xóa ảnh';
    deleteBtn.onclick = function () {
        deleteProductImageItem(imageItem);
    };

    const imageInfo = document.createElement('div');
    imageInfo.className = 'image-info';
    imageInfo.textContent = name.length > 12 ? name.substring(0, 12) + '...' : name;

    imageItem.appendChild(img);
    imageItem.appendChild(deleteBtn);
    imageItem.appendChild(imageInfo);

    
    img.addEventListener('click', function () {
        showImagePreview(src, name);
    });

    return imageItem;
}


function deleteProductImageItem(imageItem) {
    const type = imageItem.dataset.type;
    const imageId = imageItem.dataset.imageId;
    const fileIndex = imageItem.dataset.fileIndex;

    if (type === 'existing' && imageId) {
        // Xóa ảnh đã tồn tại trong database
        if (confirm('Bạn có chắc muốn xóa ảnh này?')) {
            deleteExistingProductImage(imageId, imageItem);
        }
    } else {
        // Xóa ảnh mới (chưa upload)
        if (fileIndex !== null && window.newProductFiles && window.newProductFiles[fileIndex]) {
            window.newProductFiles.splice(fileIndex, 1);
            
            // Cập nhật index cho các ảnh còn lại
            document.querySelectorAll('.product-image-item[data-type="new"]').forEach((item, index) => {
                if (item !== imageItem) {
                    item.dataset.fileIndex = index;
                }
            });
        }
        
        // Xóa element khỏi DOM
        imageItem.remove();

        // Ẩn container nếu không còn ảnh nào
        const newImagesList = document.getElementById('newProductImagesList');
        if (newImagesList && newImagesList.children.length === 0) {
            const container = document.getElementById('newProductImagesContainer');
            if (container) {
                container.style.display = 'none';
            }
        }
        
        // Cập nhật số lượng ảnh
        updateProductImageCount();
        
        // Gọi lại render ảnh sản phẩm để cập nhật giao diện
        refreshProductImages();
    }
}


// Sử dụng imageUploader.deleteImage từ image-upload.js
function deleteExistingProductImage(imageId, imageItem) {
    if (window.imageUploader) {
        // Xóa element khỏi DOM ngay lập tức để UX tốt hơn
        imageItem.remove();
        
        // Cập nhật UI
        const productImageList = document.getElementById('productImageList');
        if (productImageList.children.length === 0) {
            productImageList.innerHTML = '<p class="text-muted">Chưa có ảnh nào</p>';
        }
        
        // Gọi API xóa ảnh
        window.imageUploader.deleteImage(imageId, 'product').catch(error => {
            console.error('Error deleting product image:', error);
            showToast('Lỗi khi xóa ảnh sản phẩm: ' + error.message, 'error');
            
            // Nếu lỗi, khôi phục lại element
            productImageList.appendChild(imageItem);
        });
    } else {
        console.error('imageUploader not available');
        showToast('Lỗi: imageUploader không khả dụng', 'error');
    }
}

// Sử dụng imageUploader.deleteImage từ image-upload.js
function deleteExistingImage(imageId, imageItem) {
    if (window.imageUploader) {
        // Xóa element khỏi DOM ngay lập tức để UX tốt hơn
        imageItem.remove();
        
        // Cập nhật giao diện
        const newImagesList = document.getElementById('newImagesList');
        if (newImagesList && newImagesList.children.length === 0) {
            document.getElementById('newImagesList').style.display = 'none';
        }
        
        // Gọi API xóa ảnh
        window.imageUploader.deleteImage(imageId, 'variant').catch(error => {
            console.error('Error deleting variant image:', error);
            showToast('Lỗi khi xóa ảnh biến thể: ' + error.message, 'error');
            
            // Nếu lỗi, khôi phục lại element
            const newImagesList = document.getElementById('newImagesList');
            if (newImagesList) {
                newImagesList.appendChild(imageItem);
                newImagesList.style.display = 'block';
            }
        });
    } else {
        console.error('imageUploader not available');
        showToast('Lỗi: imageUploader không khả dụng', 'error');
    }
}


function displayCurrentProductImages() {
    const productId = document.querySelector('input[name="productId"]').value;
    const imagesDiv = document.getElementById('productImageList');

    
    fetch(`/api/product/${productId}/images`)
        .then(response => response.json())
        .then(response => {
            if (response.status === 'ok' && response.data && response.data.length > 0) {
                imagesDiv.innerHTML = '';
                
                const img = response.data.slice(0, MAX_PRODUCT_IMAGES);
                img.forEach(img => {
                    const imageItem = createProductImageItem(
                        img.imageUrl,
                        `Ảnh thumbnail`,
                        null,
                        'existing',
                        img.imageId,
                    );
                    imagesDiv.appendChild(imageItem);
                });
            } else {
                imagesDiv.innerHTML = '<p class="text-muted">Chưa có ảnh thumbnail</p>';
            }
            updateProductImageCount();
        })
        .catch(error => {
            console.error('Error fetching product images:', error);
            imagesDiv.innerHTML = '<p class="text-muted">Chưa có ảnh thumbnail</p>';
            updateProductImageCount();
        });
}


function resetUpdateButton(button, originalText) {
    button.innerHTML = originalText;
    button.disabled = false;
}


document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll(".btn-edit-variant").forEach(button => {
        button.addEventListener("click", function () {
            const variantId = this.dataset.variantId;
            const productId = this.dataset.productId;

            
            resetVariantFormGeneric('variant');

            
            fetch(`/api/product/variant/${variantId}`)
                .then(response => response.json())
                .then(json => {
                    if (json.status === 'ok' && json.data && json.data.variant) {
                        const v = json.data.variant;
                        
                        document.getElementById('variantId').value = v.variantId || '';
                        document.getElementById('variantName').value = v.name || '';
                        document.getElementById('variantSku').value = v.sku || '';
                        document.getElementById('variantBarcode').value = v.barcode || '';
                        document.getElementById('variantPrice').value = v.price || '';
                        document.getElementById('variantDiscountPrice').value = v.discountPrice || '';
                        document.getElementById('variantDiscountStart').value = v.discountPriceStartAt ? v.discountPriceStartAt.substring(0, 16) : '';
                        document.getElementById('variantDiscountEnd').value = v.discountPriceEndAt ? v.discountPriceEndAt.substring(0, 16) : '';
                        document.getElementById('variantQuantity').value = v.quantityInStock || '';
                        document.getElementById('variantIsActive').value = v.isActive ? 'true' : 'false';

                        
                        if (document.getElementById('variantColor')) {
                            document.getElementById('variantColor').value = v.colorName || '';
                            // Lưu colorId vào dataset để sử dụng khi cập nhật
                            const colorId = v.colorId || '';
                            document.getElementById('variantColor').dataset.colorId = colorId;
                            console.log('Set colorId in dataset:', colorId);
                        }
                        if (document.getElementById('variantSize')) {
                            document.getElementById('variantSize').value = v.sizeName || '';
                            // Lưu sizeId vào dataset để sử dụng khi cập nhật
                            const sizeId = v.sizeId || '';
                            document.getElementById('variantSize').dataset.sizeId = sizeId;
                            console.log('Set sizeId in dataset:', sizeId);
                        }

                        
                        displayExistingImages(json.data.images);
                    } else {
                        alert(json.message || 'Không lấy được dữ liệu biến thể!');
                    }
                })
                .catch(error => console.error('Error fetching variant:', error));
        });
    });
    
    // Thêm validation real-time cho các trường
    setupVariantValidation();
});


function setupVariantValidation() {
    // Chỉ thiết lập validation nếu modal tồn tại
    const variantModal = document.getElementById('variantDetailModal');
    if (!variantModal) {
        console.log('Variant modal not found, skipping validation setup');
        return;
    }
    
    // Validation cho tên biến thể
    const variantNameInput = document.getElementById('variantName');
    if (variantNameInput) {
        variantNameInput.addEventListener('blur', function() {
            validateVariantName(this.value);
        });
        
        variantNameInput.addEventListener('input', function() {
            clearValidationMessage(this);
        });
    }
    
    // Validation cho SKU
    const variantSkuInput = document.getElementById('variantSku');
    if (variantSkuInput) {
        variantSkuInput.addEventListener('blur', function() {
            validateVariantSku(this.value);
        });
        
        variantSkuInput.addEventListener('input', function() {
            clearValidationMessage(this);
        });
    }
    
    // Validation cho barcode
    const variantBarcodeInput = document.getElementById('variantBarcode');
    if (variantBarcodeInput) {
        variantBarcodeInput.addEventListener('blur', function() {
            validateVariantBarcode(this.value);
        });
        
        variantBarcodeInput.addEventListener('input', function() {
            clearValidationMessage(this);
        });
    }
    
    // Validation cho giá
    const variantPriceInput = document.getElementById('variantPrice');
    if (variantPriceInput) {
        variantPriceInput.addEventListener('blur', function() {
            validateVariantPrice(this.value);
        });
        
        variantPriceInput.addEventListener('input', function() {
            clearValidationMessage(this);
        });
    }
    
    // Validation cho số lượng
    const variantQuantityInput = document.getElementById('variantQuantity');
    if (variantQuantityInput) {
        variantQuantityInput.addEventListener('blur', function() {
            validateVariantQuantity(this.value);
        });
        
        variantQuantityInput.addEventListener('input', function() {
            clearValidationMessage(this);
        });
    }
    
    // Validation cho giá khuyến mãi
    const variantDiscountPriceInput = document.getElementById('variantDiscountPrice');
    if (variantDiscountPriceInput) {
        variantDiscountPriceInput.addEventListener('blur', function() {
            validateVariantDiscountPrice(this.value);
        });
        
        variantDiscountPriceInput.addEventListener('input', function() {
            clearValidationMessage(this);
        });
    }
    
    // Validation cho ngày khuyến mãi
    const variantDiscountStartInput = document.getElementById('variantDiscountStart');
    const variantDiscountEndInput = document.getElementById('variantDiscountEnd');
    
    if (variantDiscountStartInput) {
        variantDiscountStartInput.addEventListener('change', function() {
            validateDiscountDates();
        });
    }
    
    if (variantDiscountEndInput) {
        variantDiscountEndInput.addEventListener('change', function() {
            validateDiscountDates();
        });
    }
    
    console.log('Variant validation setup completed');
}


function resetVariantFormGeneric(prefix) {
    document.getElementById(prefix + 'Name').value = '';
    document.getElementById(prefix + 'Sku').value = '';
    document.getElementById(prefix + 'Barcode').value = '';
    document.getElementById(prefix + 'Price').value = '';
    document.getElementById(prefix + 'DiscountPrice').value = '';
    document.getElementById(prefix + 'DiscountStart').value = '';
    document.getElementById(prefix + 'DiscountEnd').value = '';
    document.getElementById(prefix + 'Quantity').value = '';
    document.getElementById(prefix + 'IsActive').value = 'true';
    if (document.getElementById(prefix + 'ImageInput')) document.getElementById(prefix + 'ImageInput').value = '';
    if (document.getElementById('variantImageList' + (prefix === 'variant' ? '' : '2'))) document.getElementById('variantImageList' + (prefix === 'variant' ? '' : '2')).innerHTML = '';
    if (document.getElementById('newImagesList' + (prefix === 'variant' ? '' : '2'))) document.getElementById('newImagesList' + (prefix === 'variant' ? '' : '2')).innerHTML = '';
    if (document.getElementById('newImagesContainer' + (prefix === 'variant' ? '' : '2'))) document.getElementById('newImagesContainer' + (prefix === 'variant' ? '' : '2')).style.display = 'none';
    window['newVariantFiles' + (prefix === 'variant' ? '' : '2')] = [];
    
    // Xóa tất cả thông báo validation
    clearAllValidationMessages();
}


function displayExistingImages(images) {
    const imagesDiv = document.getElementById('variantImageList');
    imagesDiv.innerHTML = '';

    if (images && images.length > 0) {
        images.forEach(img => {
            const imageItem = createImageItemGeneric(
                img.imageUrl,
                `Ảnh ${img.imageId}`,
                null,
                'existing',
                img.imageId,
                'variantImageList',
                'newVariantFiles'
            );
            imagesDiv.appendChild(imageItem);
        });
    } else {
        imagesDiv.innerHTML = '<p class="text-muted">Chưa có ảnh nào</p>';
    }
}


document.addEventListener('DOMContentLoaded', function () {
    const saveVariantBtn = document.getElementById('saveVariantBtn');
    if (saveVariantBtn) {
        saveVariantBtn.addEventListener('click', function () {
            saveVariantData();
        });
    }
});


async function saveVariantData() {
    const variantId = document.getElementById('variantId').value;
    console.log('Updating variant with ID:', variantId);
    
    // Validation cơ bản
    if (!variantId || variantId === 'null' || variantId === 'undefined') {
        showToast('Lỗi: Không tìm thấy ID biến thể', 'error');
        return;
    }
    
    // Lấy thông tin màu sắc và kích cỡ từ dataset
    const colorId = document.getElementById('variantColor')?.dataset?.colorId || null;
    const sizeId = document.getElementById('variantSize')?.dataset?.sizeId || null;
    
    console.log('Color ID from dataset:', colorId);
    console.log('Size ID from dataset:', sizeId);
    
    // Validation tất cả các trường
    const name = document.getElementById('variantName').value.trim();
    const sku = document.getElementById('variantSku').value.trim();
    const barcode = document.getElementById('variantBarcode').value.trim();
    const price = parseFloat(document.getElementById('variantPrice').value);
    const quantity = parseInt(document.getElementById('variantQuantity').value);
    const discountPrice = document.getElementById('variantDiscountPrice').value ? parseFloat(document.getElementById('variantDiscountPrice').value) : null;
    const discountStart = document.getElementById('variantDiscountStart').value;
    const discountEnd = document.getElementById('variantDiscountEnd').value;
    
    // Kiểm tra validation cho từng trường
    if (!validateVariantName(name) || 
        !validateVariantSku(sku) || 
        !validateVariantBarcode(barcode) || 
        !validateVariantPrice(document.getElementById('variantPrice').value) || 
        !validateVariantQuantity(document.getElementById('variantQuantity').value) ||
        !validateVariantDiscountPrice(document.getElementById('variantDiscountPrice').value) ||
        !validateDiscountDates()) {
        return; // Dừng nếu có lỗi validation
    }
    
    const variantData = {
        variantId: variantId,
        name: name,
        sku: sku,
        barcode: barcode,
        price: price,
        discountPrice: discountPrice,
        discountPriceStartAt: discountStart || null,
        discountPriceEndAt: discountEnd || null,
        quantityInStock: quantity,
        isActive: document.getElementById('variantIsActive').value === 'true',
        colorId: colorId,
        sizeId: sizeId,
        colorName: document.getElementById('variantColor').value.trim(),
        sizeName: document.getElementById('variantSize').value.trim()
    };
    
    console.log('Variant data to update:', variantData);

    
    const saveBtn = document.getElementById('saveVariantBtn');
    const originalText = saveBtn.innerHTML;
    saveBtn.innerHTML = '<i class="fas fa-spinner fa-spin me-2"></i>Đang lưu...';
    saveBtn.disabled = true;

    
    try {
        console.log('Sending PUT request to:', `/api/product/variant/${variantId}`);
        const response = await fetch(`/api/product/variant/${variantId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(variantData)
        });
        
        console.log('Response status:', response.status);
        
        if (!response.ok) {
            const errorText = await response.text();
            console.error('Response error text:', errorText);
            
            // Xử lý các lỗi HTTP cụ thể
            if (response.status === 400) {
                showToast('Lỗi dữ liệu: ' + errorText, 'error');
            } else if (response.status === 404) {
                showToast('Không tìm thấy biến thể', 'error');
            } else if (response.status === 500) {
                showToast('Lỗi server: ' + errorText, 'error');
            } else {
                showToast(`Lỗi HTTP ${response.status}: ${errorText}`, 'error');
            }
            
            resetSaveButton(saveBtn, originalText);
            return;
        }
        
        const data = await response.json();
        console.log('Response data:', data);
        
        if (data.status === 'ok') {
            showToast('Biến thể đã được cập nhật thành công!', 'success');
            
            // Upload ảnh mới nếu có
            try {
                await uploadNewImages(variantId);
            } catch (imageError) {
                console.warn('Lỗi khi upload ảnh:', imageError);
                showToast('Biến thể đã được cập nhật nhưng có lỗi khi upload ảnh', 'warning');
            }
            
            // Đóng modal và reload trang
            const modal = bootstrap.Modal.getInstance(document.getElementById('variantDetailModal'));
            if (modal) {
                modal.hide();
                setTimeout(() => {
                    window.location.reload();
                }, 1500);
            }
        } else {
            // Xử lý lỗi từ backend
            let errorMessage = data.message || 'Lỗi không xác định';
            showToast(errorMessage, 'error');
            resetSaveButton(saveBtn, originalText);
        }
    } catch (error) {
        console.error('Error updating variant:', error);
        
        // Xử lý các loại lỗi khác nhau
        if (error.name === 'TypeError' && error.message.includes('fetch')) {
            showToast('Lỗi kết nối mạng. Vui lòng kiểm tra kết nối và thử lại.', 'error');
        } else if (error.message.includes('JSON')) {
            showToast('Lỗi xử lý dữ liệu từ server', 'error');
        } else {
            showToast('Lỗi khi cập nhật biến thể: ' + error.message, 'error');
        }
        
        resetSaveButton(saveBtn, originalText);
    }
}


async function uploadNewImages(variantId) {
    const newImagesList = document.getElementById('newImagesList');
    if (!newImagesList) {
        console.log('No new images list found');
        return;
    }
    
    const imageItems = newImagesList.querySelectorAll('.image-item[data-type="new"]');
    console.log('Found new image items:', imageItems.length);

    if (imageItems.length === 0) {
        console.log('No new images to upload');
        return;
    }

    // Lấy danh sách file hợp lệ
    const validFiles = [];
    imageItems.forEach((item) => {
        const fileIndex = item.dataset.fileIndex;
        if (fileIndex !== null && window.newVariantFiles && window.newVariantFiles[fileIndex]) {
            validFiles.push(window.newVariantFiles[fileIndex]);
        }
    });

    if (validFiles.length === 0) {
        console.warn('No valid files found for upload');
        return;
    }

    console.log('Uploading', validFiles.length, 'images for variant', variantId);

    const formData = new FormData();
    formData.append('variantId', variantId);

    // Thêm tất cả file vào FormData
    validFiles.forEach((file, index) => {
        formData.append('images', file);
        console.log(`Added file ${index}:`, file.name, file.size);
    });

    try {
        const response = await fetch('/api/product/variant/images', {
            method: 'POST',
            body: formData
        });

        console.log('Upload response status:', response.status);

        if (!response.ok) {
            const errorText = await response.text();
            console.error('Upload failed:', errorText);
            throw new Error(`HTTP ${response.status}: ${errorText}`);
        }

        const data = await response.json();
        console.log('Upload response data:', data);

        if (data.status === 'ok') {
            console.log('Images uploaded successfully');
            showToast(`Đã upload thành công ${validFiles.length} ảnh!`, 'success');
        } else {
            throw new Error(data.message || 'Upload failed');
        }
    } catch (error) {
        console.error('Error uploading images:', error);
        throw new Error('Lỗi khi upload ảnh: ' + error.message);
    }
}


function resetSaveButton(button, originalText) {
    button.innerHTML = originalText;
    button.disabled = false;
}


document.addEventListener('DOMContentLoaded', function () {
    const updateBtn = document.getElementById('update-product-btn');
    if (updateBtn) {
        updateBtn.addEventListener('click', function () {
            
            if (typeof tinymce !== 'undefined') {
                if (tinymce.get('product-description-editor')) {
                    tinymce.get('product-description-editor').save();
                }
                if (tinymce.get('product-short-description-editor')) {
                    tinymce.get('product-short-description-editor').save();
                }
            }

            
            uploadNewProductImages();
        });
    }

    
    const applyBulkActionBtn = document.getElementById('apply-bulk-action');
    if (applyBulkActionBtn) {
        applyBulkActionBtn.addEventListener('click', function () {
            applyBulkAction();
        });
    }

    
    const variantCheckboxes = document.querySelectorAll('.variant-checkbox');
    variantCheckboxes.forEach(checkbox => {
        checkbox.addEventListener('change', updateSelectedCount);
    });

    
    const selectAllCheckbox = document.getElementById('select-all-variants');
    if (selectAllCheckbox) {
        selectAllCheckbox.addEventListener('change', function () {
            const checkboxes = document.querySelectorAll('.variant-checkbox');
            checkboxes.forEach(checkbox => {
                checkbox.checked = this.checked;
            });
            updateSelectedCount();
        });
    }
});


function uploadNewProductImages() {
    const newImagesList = document.getElementById('newProductImagesList');
    const imageItems = newImagesList.querySelectorAll('.product-image-item[data-type="new"]');

    if (imageItems.length === 0) {
        
        document.getElementById('product-form').submit();
        return;
    }

    const productId = document.querySelector('input[name="productId"]').value;
    const formData = new FormData();
    formData.append('productId', productId);

    
    if (window.newProductFiles && window.newProductFiles.length > 0) {
        window.newProductFiles.slice(0, MAX_PRODUCT_IMAGES).forEach(file => {
            formData.append('images', file);
        });
    }

    
    const updateBtn = document.getElementById('update-product-btn');
    const originalText = updateBtn.innerHTML;
    updateBtn.innerHTML = '<i class="fas fa-spinner fa-spin me-2"></i>Đang cập nhật...';
    updateBtn.disabled = true;

    fetch(`/api/product/${productId}/images`, {
        method: 'POST',
        body: formData
    })
        .then(response => response.json())
        .then(data => {
            if (data.status === 'ok') {
                // Gọi lại render ảnh sản phẩm để cập nhật giao diện
                refreshProductImages();
                
                // Xóa flash messages cũ trước khi submit form
                clearAllToasts();
                document.getElementById('product-form').submit();
            } else {
                showToast('Lỗi khi upload ảnh: ' + data.message, 'error');
                resetUpdateButton(updateBtn, originalText);
            }
        })
        .catch(error => {
            console.error('Error uploading product images:', error);
            showToast('Lỗi khi upload ảnh sản phẩm', 'error');
            resetUpdateButton(updateBtn, originalText);
        });
}


















































































































function isDuplicateVariant(colorId, sizeId, existingVariants = []) {
    return existingVariants.some(variant => 
        variant.colorId === colorId && variant.sizeId === sizeId
    );
}


function isDuplicateSKU(sku, existingVariants = []) {
    const existingSKUs = existingVariants.map(v => v.sku?.toLowerCase()).filter(Boolean);
    return existingSKUs.includes(sku.toLowerCase());
}


function isDuplicateBarcode(barcode, existingVariants = []) {
    if (!barcode) return false;
    const existingBarcodes = existingVariants.map(v => v.barcode).filter(Boolean);
    return existingBarcodes.includes(barcode);
}


function applyBulkAction() {
    const selectedVariants = document.querySelectorAll('.variant-checkbox:checked');
    const action = document.getElementById('bulk-action-select').value;

    if (selectedVariants.length === 0) {
        alert('Vui lòng chọn ít nhất một biến thể!');
        return;
    }

    if (!action) {
        alert('Vui lòng chọn hành động!');
        return;
    }

    const variantIds = Array.from(selectedVariants).map(checkbox => checkbox.value);

    switch (action) {
        case 'price':
            showBulkPriceModal(variantIds);
            break;
        case 'stock':
            showBulkStockModal(variantIds);
            break;
        case 'delete':
            confirmBulkDelete(variantIds);
            break;
        default:
            alert('Hành động không hợp lệ!');
    }
}


function showBulkPriceModal(variantIds) {
    const modal = document.createElement('div');
    modal.className = 'modal fade';
    modal.innerHTML = `
        <div class="modal-dialog">
            <div class="modal-content">
                <div class="modal-header">
                    <h5 class="modal-title">Chỉnh sửa giá hàng loạt</h5>
                    <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                </div>
                <div class="modal-body">
                    <div class="mb-3">
                        <label class="form-label">Giá mới</label>
                        <input type="number" class="form-control" id="bulk-price" min="0" step="1000" required>
                    </div>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Hủy</button>
                    <button type="button" class="btn btn-primary" onclick='applyBulkPrice(${JSON.stringify(variantIds)})'>Áp dụng</button>
                </div>
            </div>
        </div>
    `;

    document.body.appendChild(modal);
    const bsModal = new bootstrap.Modal(modal);
    bsModal.show();

    modal.addEventListener('hidden.bs.modal', function () {
        document.body.removeChild(modal);
    });
}


function applyBulkPrice(variantIds) {
    const price = document.getElementById('bulk-price').value;
    
    
    if (!price) {
        alert('Vui lòng nhập giá!');
        return;
    }

    const data = {
        variantIds: variantIds,
        price: price,
    };

    fetch('/api/product/variants/bulk-price', {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(data)
    })
        .then(response => response.json())
        .then(result => {
            if (result.status === 'ok') {
                alert('Cập nhật giá thành công!');
                location.reload();
            } else {
                alert('Lỗi khi cập nhật giá: ' + result.message);
            }
        })
        .catch(error => {
            console.error('Error updating bulk price:', error);
            alert('Lỗi khi cập nhật giá');
        });
}


function showBulkStockModal(variantIds) {
    const modal = document.createElement('div');
    
    modal.className = 'modal fade';
    modal.innerHTML = `
        <div class="modal-dialog">
            <div class="modal-content">
                <div class="modal-header">
                    <h5 class="modal-title">Chỉnh sửa số lượng hàng loạt</h5>
                    <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                </div>
                <div class="modal-body">
                    <div class="mb-3">
                        <label class="form-label">Số lượng mới</label>
                        <input type="number" class="form-control" placeholder="Nhập số lượng mới" id="bulk-stock" min="0" required>
                    </div>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Hủy</button>
                    <button type="button" class="btn btn-primary" onclick='applyBulkStock(${JSON.stringify(variantIds)})'>Áp dụng</button>
                </div>
            </div>
        </div>
    `;

    document.body.appendChild(modal);
    const bsModal = new bootstrap.Modal(modal);
    bsModal.show();

    modal.addEventListener('hidden.bs.modal', function () {
        document.body.removeChild(modal);
    });
}


function applyBulkStock(variantIds) {
    const stock = document.getElementById('bulk-stock').value;

    if (!stock) {
        alert('Vui lòng nhập số lượng!');
        return;
    }

    const data = {
        variantIds: variantIds,
        stock: stock,
    };

    fetch('/api/product/variants/bulk-stock', {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(data)
    })
        .then(response => response.json())
        .then(result => {
            if (result.status === 'ok') {
                alert('Cập nhật số lượng thành công!');
                location.reload();
            } else {
                alert('Lỗi khi cập nhật số lượng: ' + result.message);
            }
        })
        .catch(error => {
            console.error('Error updating bulk stock:', error);
            alert('Lỗi khi cập nhật số lượng');
        });
}


function confirmBulkDelete(variantIds) {
    if (confirm(`Bạn có chắc muốn xóa ${variantIds.length} biến thể đã chọn?\n\nLưu ý: Chỉ có thể xóa biến thể khi tất cả đơn hàng có biến thể này đã giao thành công.`)) {
        fetch('/api/product/variants/bulk-delete', {
            method: 'DELETE',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ variantIds: variantIds })
        })
            .then(response => response.json())
            .then(result => {
                if (result.status === 'ok') {
                    alert('Xóa biến thể thành công!');
                    location.reload();
                } else {
                    // Hiển thị thông báo lỗi chi tiết từ backend
                    const errorMessage = result.message || result.error || 'Lỗi khi xóa biến thể';
                    alert('Không thể xóa biến thể:\n\n' + errorMessage);
                }
            })
            .catch(error => {
                console.error('Error deleting variants:', error);
                alert('Lỗi khi xóa biến thể: ' + error.message);
            });
    }
}


function saveVariants() {
    alert('Chức năng lưu biến thể đã được xử lý tự động khi cập nhật từng biến thể!');
}


function saveAttributes() {
    alert('Chức năng lưu thuộc tính sẽ được phát triển sau!');
}


function deleteVariant(variantId) {
    if (confirm('Bạn có chắc muốn xóa biến thể này?\n\nLưu ý: Chỉ có thể xóa biến thể khi tất cả đơn hàng có biến thể này đã giao thành công.')) {
        fetch(`/api/product/variant/${variantId}`, {
            method: 'DELETE',
            headers: {
                'Content-Type': 'application/json',
            }
        })
            .then(response => response.json())
            .then(result => {
                if (result.status === 'ok') {
                    alert('Xóa biến thể thành công!');
                    location.reload();
                } else {
                    // Hiển thị thông báo lỗi chi tiết từ backend
                    const errorMessage = result.message || result.error || 'Lỗi khi xóa biến thể';
                    alert('Không thể xóa biến thể:\n\n' + errorMessage);
                }
            })
            .catch(error => {
                console.error('Error deleting variant:', error);
                alert('Lỗi khi xóa biến thể: ' + error.message);
            });
    }
}


function updateSelectedCount() {
    const selectedVariants = document.querySelectorAll('.variant-checkbox:checked');
    const count = selectedVariants.length;

    
    const applyBtn = document.getElementById('apply-bulk-action');
    if (applyBtn) {
        if (count > 0) {
            applyBtn.textContent = `Áp dụng (${count} biến thể)`;
            applyBtn.disabled = false;
        } else {
            applyBtn.textContent = 'Áp dụng';
            applyBtn.disabled = true;
        }
    }
}


function onVariantSelectChange() {
    const colorId = document.getElementById('variantColor').value;
    const sizeId = document.getElementById('variantSize').value;
    const errorDiv = document.getElementById('variant-error');
    const saveBtn = document.getElementById('saveVariantBtn');

    if (colorId && sizeId) {
        const exists = existingVariants.some(v => v.colorId == colorId && v.sizeId == sizeId);
        if (exists) {
            errorDiv.textContent = 'Đã tồn tại biến thể với màu sắc và kích cỡ này!';
            saveBtn.disabled = true;
        } else {
            errorDiv.textContent = '';
            saveBtn.disabled = false;
        }
    } else {
        errorDiv.textContent = '';
        saveBtn.disabled = true;
    }
}


function initCategoryTree() {
    
    updateCategoryCount();

    
    const categoryCheckboxes = document.querySelectorAll('.category-checkbox');
    categoryCheckboxes.forEach(checkbox => {
        checkbox.addEventListener('change', function () {
            updateCategoryCount();
            handleCategoryToggle(this);
        });
    });

    
    showSelectedCategoryChildren();
}


function updateCategoryCount() {
    const checkedBoxes = document.querySelectorAll('.category-checkbox:checked');
    const countElement = document.getElementById('category-count');
    if (countElement) {
        countElement.textContent = checkedBoxes.length;
    }
}


function handleCategoryToggle(checkbox) {
    const categoryId = checkbox.value;
    const childrenContainer = document.getElementById('children-' + categoryId);

    if (childrenContainer) {
        if (checkbox.checked) {
            childrenContainer.style.display = 'block';
        } else {
            childrenContainer.style.display = 'none';
            
            const childCheckboxes = childrenContainer.querySelectorAll('.category-checkbox');
            childCheckboxes.forEach(child => {
                child.checked = false;
            });
        }
    }
}


function showSelectedCategoryChildren() {
    const checkedBoxes = document.querySelectorAll('.category-checkbox:checked');
    checkedBoxes.forEach(checkbox => {
        const categoryId = checkbox.value;
        const childrenContainer = document.getElementById('children-' + categoryId);
        if (childrenContainer) {
            childrenContainer.style.display = 'block';
        }
    });
}


function toggleChildren(element, childrenId) {
    const childrenElement = document.getElementById(childrenId);
    const icon = element.querySelector('i');

    if (childrenElement.style.display === 'none') {
        childrenElement.style.display = 'block';
        element.classList.remove('collapsed');
        icon.classList.remove('fa-chevron-right');
        icon.classList.add('fa-chevron-down');
    } else {
        childrenElement.style.display = 'none';
        element.classList.add('collapsed');
        icon.classList.remove('fa-chevron-down');
        icon.classList.add('fa-chevron-right');
    }
}

let existingVariants = [];
function getExistingVariants() {
    const productId = document.querySelector('input[name="productId"]').value;
    fetch(`/api/product/${productId}`)
        .then(response => response.json())
        .then(data => {
            if (data.status === 'ok') {
                existingVariants = data.data?.variants || [];
            }
        })
        .catch(error => {
            console.error('Error fetching existing variants:', error);
        });
}
getExistingVariants()
let allAttributes = {};

function getAllAttributes() {
    fetch('/api/attribute/get-all-attribute')
        .then(response => response.json())
        .then(data => {
            allAttributes = data.data || {};
        })
        .catch(error => {
            console.error('Error fetching all attributes:', error);
        });
}
getAllAttributes();
function getMissingVariants(allColors, allSizes, existingVariants) {
    const missing = [];
    allColors.forEach(color => {
        allSizes.forEach(size => {
            const exists = existingVariants.some(v => v.colorId === color.colorId && v.sizeId === size.sizeId);
            if (!exists) {
                missing.push({ color, size });
            }
            

        });
    });
    return missing;
}


const btnAddVariant = document.getElementById('btn-add-variant');
if (btnAddVariant) {
    btnAddVariant.addEventListener('click', function () {
        const missing = getMissingVariants(allAttributes.listColor, allAttributes.listSize, existingVariants);
        if (missing.length === 0) {
            alert('Đã tạo tất cả biến thể!');
            return;
        }
        

        initSelectBoxes(missing);
        const modal = new bootstrap.Modal(document.getElementById('addVariantModal'));
        modal.show();
    });
}
function initSelectBoxes(missingVariantsData) {
    missingVariants = missingVariantsData;

    populateColorSelect(missingVariants);
    populateSizeSelect(missingVariants); 

    
    document.getElementById('colorSelect').addEventListener('change', () => {
        const selectedColorId = document.getElementById('colorSelect').value;
        if (selectedColorId) {
            
            const filtered = missingVariants.filter(v => v.color.colorId == selectedColorId);
            populateSizeSelect(filtered);
        } else {
            
            populateSizeSelect(missingVariants);
        }
    });

    
}

function populateColorSelect(variants) {
    const colorSelect = document.getElementById('colorSelect');
    colorSelect.innerHTML = `<option value="">Chọn màu</option>`;

    const uniqueColors = new Map();
    variants.forEach(v => {
        uniqueColors.set(v.color.colorId, v.color.name);
    });

    uniqueColors.forEach((name, id) => {
        const option = document.createElement('option');
        option.value = id;
        option.textContent = name;
        colorSelect.appendChild(option);
    });
}

function populateSizeSelect(variants) {
    const sizeSelect = document.getElementById('sizeSelect');
    sizeSelect.innerHTML = `<option value="">Chọn kích cỡ</option>`;

    const uniqueSizes = new Map();
    variants.forEach(v => {
        uniqueSizes.set(v.size.sizeId, v.size.name);
    });

    uniqueSizes.forEach((name, id) => {
        const option = document.createElement('option');
        option.value = id;
        option.textContent = name;
        sizeSelect.appendChild(option);
    });
}


const addVariantForm = document.getElementById('addVariantForm');
if (addVariantForm) {
    addVariantForm.addEventListener('submit', function (e) {
        e.preventDefault();
        const rows = document.querySelectorAll('#missingVariantsList .variant-row');
        const formDataList = [];
        let valid = true;
        rows.forEach(row => {
            const colorId = row.querySelector('input[name="colorId"]').value;
            const sizeId = row.querySelector('input[name="sizeId"]').value;
            const price = row.querySelector('input[name="price"]').value;
            const quantity = row.querySelector('input[name="quantity"]').value;
            const imageInput = row.querySelector('input[name="image"]');
            const imageFile = imageInput.files[0];
            if (!price || !quantity || !imageFile) {
                valid = false;
            }
            const formData = new FormData();
            formData.append('colorId', colorId);
            formData.append('sizeId', sizeId);
            formData.append('price', price);
            formData.append('quantityInStock', quantity);
            formData.append('images', imageFile);
            formDataList.push(formData);
        });
        if (!valid) {
            alert('Vui lòng nhập đủ thông tin và chọn ảnh cho tất cả biến thể!');
            return;
        }
        submitNewVariants(formDataList);
    });
}


function submitNewVariants(formDataList) {
    const productId = window.productId;
    let successCount = 0;
    let failCount = 0;
    function sendNext(index) {
        if (index >= formDataList.length) {
            alert(`Đã thêm ${successCount} biến thể thành công, ${failCount} thất bại.`);
            location.reload();
            return;
        }
        const formData = formDataList[index];
        fetch(`/api/product/${productId}/add-variant`, {
            method: 'POST',
            body: formData
        })
            .then(res => res.json())
            .then(data => {
                if (data.status === 'ok') {
                    successCount++;
                } else {
                    failCount++;
                }
                sendNext(index + 1);
            })
            .catch(() => {
                failCount++;
                sendNext(index + 1);
            });
    }
    sendNext(0);
}


function getAllVariantSKUs() {
    
    if (window.existingVariants && Array.isArray(window.existingVariants)) {
        return window.existingVariants.map(v => v.sku ? v.sku.toLowerCase() : '').filter(Boolean);
    }
    
    return [];
}


document.querySelector('#addVariantBtn').addEventListener('click', async function () {
    
    const productId = document.querySelector('input[name="productId"]').value;
    const name = document.getElementById('variantName2').value.trim();
    const sku = document.getElementById('variantSku2').value.trim();
    const barcode = document.getElementById('variantBarcode2').value.trim();
    const colorId = document.getElementById('colorSelect').value;
    const sizeId = document.getElementById('sizeSelect').value;
    const price = document.getElementById('variantPrice2').value;
    const discountPrice = document.getElementById('variantDiscountPrice2').value;
    const discountStart = document.getElementById('variantDiscountStart2').value;
    const discountEnd = document.getElementById('variantDiscountEnd2').value;
    const quantity = document.getElementById('variantQuantity2').value;
    const isActive = document.getElementById('variantIsActive2').value;
    const files = window.newVariantFiles2 || [];
    const errorDiv = document.querySelector('#addVariantModal #variant-error');
    if (errorDiv) errorDiv.textContent = '';

    
    let error = '';
    if (!name || !sku || !colorId || !sizeId || !price || !quantity || files.length === 0) {
        error = 'Vui lòng nhập đầy đủ thông tin và chọn ít nhất 1 ảnh!';
    } else if (isNaN(price) || Number(price) <= 0) {
        error = 'Giá phải là số lớn hơn 0!';
    } else if (discountPrice && (isNaN(discountPrice) || Number(discountPrice) < 0)) {
        error = 'Giá khuyến mãi phải là số không âm!';
    } else if (isNaN(quantity) || Number(quantity) < 0) {
        error = 'Tồn kho phải là số không âm!';
    } else if (files.length > 5) {
        error = 'Chỉ được chọn tối đa 5 ảnh!';
    } else {
        
        for (let file of files) {
            const ext = file.name.split('.').pop().toLowerCase();
            if (!['jpg', 'jpeg', 'png', 'gif'].includes(ext)) {
                error = 'Chỉ chấp nhận ảnh JPG, PNG, GIF!';
                break;
            }
        }
    }
    
    const allSKUs = getAllVariantSKUs();
    if (allSKUs.includes(sku.toLowerCase())) {
        error = 'SKU đã tồn tại, vui lòng nhập SKU khác!';
    }
    if (error) {
        

        if (errorDiv) errorDiv.textContent = error;
        else alert(error);
        return;
    }

    
    const formData = new FormData();
    formData.append('productId', productId);
    formData.append('name', name);
    formData.append('sku', sku);
    formData.append('barcode', barcode);
    formData.append('colorId', colorId);
    formData.append('sizeId', sizeId);
    formData.append('price', price);
    formData.append('discountPrice', discountPrice);
    formData.append('discountStart', discountStart);
    formData.append('discountEnd', discountEnd);
    formData.append('quantityInStock', quantity);
    formData.append('isActive', isActive);

    
    const updateBtn = document.getElementById('addVariantBtn');
    const originalText = updateBtn.innerHTML;
    updateBtn.innerHTML = '<i class="fas fa-spinner fa-spin me-2"></i>Đang cập nhật...';
    updateBtn.disabled = true;
    
    try {
        const res = await fetch('/api/product/variant/add', {
            method: 'POST',
            body: formData
        });
        const data = await res.json();

        if (data.status === "ok" && data.data && data.data.variantId) {
            if (files.length > 0) {
                const imgForm = new FormData();
                imgForm.append('variantId', data.data.variantId);
                files.forEach(file => imgForm.append('images', file));

                const res2 = await fetch('/api/product/variant/images', {
                    method: 'POST',
                    body: imgForm
                });
                const imgData = await res2.json();

                if (imgData.status === 'ok') {
                    alert('Thêm biến thể thành công!');
                    location.reload();
                } else {
                    alert('Thêm ảnh thất bại!');
                    resetSaveButton(updateBtn, originalText);
                }
            } else {
                alert('Thêm biến thể thành công!');
                location.reload();
            }
        }
    } catch (error) {
        if (errorDiv) errorDiv.textContent = error.message;
        else alert('Có lỗi xảy ra khi thêm biến thể!');
        resetSaveButton(updateBtn, originalText);
    } finally {
        resetSaveButton(updateBtn, '<i class="fas fa-save me-2"></i>Lưu');
    }
});



function fetchAndRenderVariants() {
    const productId = document.querySelector('input[name="productId"]').value;
    const tbody = document.getElementById('variantsList');
    tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted">Đang tải...</td></tr>';
    fetch(`/api/product/${productId}`)
        .then(res => res.json())
        .then(data => {
            if (data.status === 'ok' && data.data.variants) {
                if (data.data.variants.length === 0) {
                    tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted">Chưa có biến thể nào</td></tr>';
                    return;
                }
                tbody.innerHTML = '';
                data.data.variants.forEach(variant => {
                    const tr = document.createElement('tr');
                    tr.innerHTML = `
                        <td>
                            <div class="form-check">
                                <input class="form-check-input variant-checkbox" type="checkbox" value="${variant.variantId}">
                            </div>
                        </td>
                        <td>${variant.name || ''}</td>
                        <td>${variant.price != null ? Number(variant.price).toLocaleString('vi-VN') : ''}</td>
                        <td>${variant.quantityInStock != null ? variant.quantityInStock : ''}</td>
                        <td>
                            ${variant.isActive ? '<span class="badge bg-success">Đang kích hoạt</span>' : '<span class="badge bg-secondary">Không kích hoạt</span>'}
                        </td>
                        <td>
                            <button type="button" class="btn btn-sm btn-primary btn-edit-variant" data-variant-id="${variant.variantId}" data-product-id="${productId}" data-bs-toggle="modal" data-bs-target="#variantDetailModal">
                                <i class="fas fa-edit"></i>
                            </button>
                            <button type="button" class="btn btn-sm btn-danger btn-delete-variant" data-variant-id="${variant.variantId}">
                                <i class="fas fa-trash"></i>
                            </button>
                        </td>
                    `;
                    tbody.appendChild(tr);
                });
                attachVariantRowEvents();
            } else {
                tbody.innerHTML = '<tr><td colspan="6" class="text-center text-danger">Lỗi tải biến thể</td></tr>';
            }
        })
        .catch(() => {
            tbody.innerHTML = '<tr><td colspan="6" class="text-center text-danger">Lỗi kết nối server</td></tr>';
        });
}

function attachVariantRowEvents() {
    
    document.querySelectorAll('.btn-edit-variant').forEach(button => {
        button.addEventListener('click', function () {
            const variantId = this.dataset.variantId;
            const productId = this.dataset.productId;
            
            resetVariantFormGeneric('variant');
            
            fetch(`/api/product/variant/${variantId}`)
                .then(response => response.json())
                .then(json => {
                    if (json.status === 'ok' && json.data && json.data.variant) {
                        const v = json.data.variant;
                        
                        document.getElementById('variantId').value = v.variantId || '';
                        document.getElementById('variantName').value = v.name || '';
                        document.getElementById('variantSku').value = v.sku || '';
                        document.getElementById('variantBarcode').value = v.barcode || '';
                        document.getElementById('variantPrice').value = v.price || '';
                        document.getElementById('variantDiscountPrice').value = v.discountPrice || '';
                        document.getElementById('variantDiscountStart').value = v.discountPriceStartAt ? v.discountPriceStartAt.substring(0, 16) : '';
                        document.getElementById('variantDiscountEnd').value = v.discountPriceEndAt ? v.discountPriceEndAt.substring(0, 16) : '';
                        document.getElementById('variantQuantity').value = v.quantityInStock || '';
                        document.getElementById('variantIsActive').value = v.isActive ? 'true' : 'false';
                        if (document.getElementById('variantColor'))
                            document.getElementById('variantColor').value = v.colorName || '';
                        if (document.getElementById('variantSize'))
                            document.getElementById('variantSize').value = v.sizeName || '';
                        displayExistingImages(json.data.images);
                    } else {
                        alert(json.message || 'Không lấy được dữ liệu biến thể!');
                    }
                })
                .catch(error => console.error('Error fetching variant:', error));
        });
    });
    
    document.querySelectorAll('.btn-delete-variant').forEach(button => {
        button.addEventListener('click', function () {
            const variantId = this.dataset.variantId;
            if (confirm('Bạn có chắc muốn xóa biến thể này?')) {
                fetch(`/api/product/variant/${variantId}`, {
                    method: 'DELETE',
                    headers: { 'Content-Type': 'application/json' }
                })
                    .then(response => response.json())
                    .then(result => {
                        if (result.status === 'ok') {
                            alert('Xóa biến thể thành công!');
                            fetchAndRenderVariants();
                        } else {
                            alert('Lỗi khi xóa biến thể: ' + result.message);
                        }
                    })
                    .catch(error => {
                        console.error('Error deleting variant:', error);
                        alert('Lỗi khi xóa biến thể');
                    });
            }
        });
    });
    
    
}



document.addEventListener('DOMContentLoaded', function () {
    fetchAndRenderVariants();
});


function showToast(message, type = 'info') {
    // Xóa tất cả thông báo cũ trước khi hiển thị mới
    clearAllToasts();
    
    const toastContainer = document.getElementById('toast-container') || createToastContainer();
    
    const toast = document.createElement('div');
    toast.className = `toast align-items-center text-white bg-${type === 'error' ? 'danger' : type === 'success' ? 'success' : 'info'} border-0`;
    toast.setAttribute('role', 'alert');
    toast.setAttribute('aria-live', 'assertive');
    toast.setAttribute('aria-atomic', 'true');
    
    toast.innerHTML = `
        <div class="d-flex">
            <div class="toast-body">
                ${message}
            </div>
            <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button>
        </div>
    `;
    
    toastContainer.appendChild(toast);
    const bsToast = new bootstrap.Toast(toast);
    bsToast.show();
    
    // Tự động ẩn sau 5 giây
    setTimeout(() => {
        if (toast && !toast.classList.contains('hide')) {
            bsToast.hide();
        }
    }, 5000);
    
    // Xóa toast khi ẩn
    toast.addEventListener('hidden.bs.toast', () => {
        toast.remove();
    });
}

function clearAllToasts() {
    const toastContainer = document.getElementById('toast-container');
    if (toastContainer) {
        toastContainer.innerHTML = '';
    }
    
    // Xóa flash messages cũ
    const flashMessages = document.getElementById('flash-messages');
    if (flashMessages) {
        const alerts = flashMessages.querySelectorAll('.alert');
        alerts.forEach(alert => {
            // Sử dụng Bootstrap 5 Alert API
            if (typeof bootstrap !== 'undefined' && bootstrap.Alert) {
                const bsAlert = new bootstrap.Alert(alert);
                bsAlert.close();
            } else {
                // Fallback nếu không có Bootstrap
                alert.style.display = 'none';
                alert.remove();
            }
        });
    }
    
    // Ẩn nút xóa thông báo
    const clearBtn = document.getElementById('clearNotificationsBtn');
    if (clearBtn) {
        clearBtn.style.display = 'none';
    }
}

// Function để hiển thị nút xóa thông báo
function showClearNotificationsButton() {
    const clearBtn = document.getElementById('clearNotificationsBtn');
    if (clearBtn) {
        clearBtn.style.display = 'block';
    }
}

// Function helper để render lại ảnh sản phẩm
function refreshProductImages() {
    try {
        displayCurrentProductImages();
        updateProductImageCount();
        console.log('Product images refreshed successfully');
    } catch (error) {
        console.error('Error refreshing product images:', error);
    }
}

// Function helper để render lại biến thể
function refreshVariants() {
    try {
        fetchAndRenderVariants();
        console.log('Variants refreshed successfully');
    } catch (error) {
        console.error('Error refreshing variants:', error);
    }
}

// Thêm function để xử lý alert một cách an toàn
function safeShowAlert(message, type = 'info') {
    // Xóa tất cả thông báo cũ trước
    clearAllToasts();
    
    // Tạo alert mới
    const flashMessages = document.getElementById('flash-messages');
    if (flashMessages) {
        const alertDiv = document.createElement('div');
        alertDiv.className = `alert alert-${type === 'error' ? 'danger' : type} alert-dismissible fade show`;
        alertDiv.style.cssText = 'position: relative; z-index: 1000; margin-bottom: 1rem;';
        
        const icon = type === 'error' ? 'exclamation-triangle' : 'check-circle';
        const iconColor = type === 'error' ? 'text-danger' : 'text-success';
        
        alertDiv.innerHTML = `
            <i class="fas fa-${icon} me-2 ${iconColor}"></i>
            <span>${message}</span>
            <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
        `;
        
        flashMessages.appendChild(alertDiv);
        
        // Hiển thị nút xóa thông báo
        showClearNotificationsButton();
        
        // Tự động ẩn sau 5 giây
        setTimeout(() => {
            if (alertDiv.parentNode) {
                alertDiv.remove();
            }
            // Ẩn nút xóa nếu không còn thông báo nào
            const remainingAlerts = flashMessages.querySelectorAll('.alert');
            if (remainingAlerts.length === 0) {
                const clearBtn = document.getElementById('clearNotificationsBtn');
                if (clearBtn) {
                    clearBtn.style.display = 'none';
                }
            }
        }, 5000);
    }
}


function createToastContainer() {
    const container = document.createElement('div');
    container.id = 'toast-container';
    container.className = 'toast-container position-fixed top-0 end-0 p-3';
    container.style.zIndex = '9999';
    document.body.appendChild(container);
    return container;
}

// ==================== VALIDATION FUNCTIONS ====================

// Validation cho tên biến thể
function validateVariantName(value) {
    const input = document.getElementById('variantName');
    if (!input) return true;
    
    if (!value || value.trim() === '') {
        showFieldError(input, 'Tên biến thể không được để trống');
        return false;
    }
    
    if (value.length < 2 || value.length > 100) {
        showFieldError(input, 'Tên biến thể phải từ 2-100 ký tự');
        return false;
    }
    
    showFieldSuccess(input);
    return true;
}

// Validation cho SKU
function validateVariantSku(value) {
    const input = document.getElementById('variantSku');
    if (!input) return true;
    
    if (!value || value.trim() === '') {
        showFieldError(input, 'SKU không được để trống');
        return false;
    }
    
    if (value.length < 3 || value.length > 50) {
        showFieldError(input, 'SKU phải từ 3-50 ký tự');
        return false;
    }
    
    if (!/^[a-zA-Z0-9-]+$/.test(value)) {
        showFieldError(input, 'SKU chỉ được chứa chữ cái, số và dấu gạch ngang');
        return false;
    }
    
    showFieldSuccess(input);
    return true;
}

// Validation cho barcode
function validateVariantBarcode(value) {
    const input = document.getElementById('variantBarcode');
    if (!input) return true;
    
    // Barcode không bắt buộc, nếu có thì validate
    if (value && value.trim() !== '') {
        if (value.length > 6) {
            showFieldError(input, 'Barcode phải từ 6 ký tự trở lên');
            return false;
        }
    }
    
    showFieldSuccess(input);
    return true;
}

// Validation cho giá
function validateVariantPrice(value) {
    const input = document.getElementById('variantPrice');
    if (!input) return true;
    
    if (!value || value.trim() === '') {
        showFieldError(input, 'Giá không được để trống');
        return false;
    }
    
    const price = parseFloat(value);
    if (isNaN(price) || price <= 0) {
        showFieldError(input, 'Giá phải là số lớn hơn 0');
        return false;
    }
    
    showFieldSuccess(input);
    return true;
}

// Validation cho số lượng
function validateVariantQuantity(value) {
    const input = document.getElementById('variantQuantity');
    if (!input) return true;
    
    if (!value || value.trim() === '') {
        showFieldError(input, 'Số lượng không được để trống');
        return false;
    }
    
    const quantity = parseInt(value);
    if (isNaN(quantity) || quantity < 0) {
        showFieldError(input, 'Số lượng phải là số nguyên lớn hơn hoặc bằng 0');
        return false;
    }
    
    showFieldSuccess(input);
    return true;
}

// Validation cho giá khuyến mãi
function validateVariantDiscountPrice(value) {
    const input = document.getElementById('variantDiscountPrice');
    if (!input) return true;
    
    // Giá khuyến mãi không bắt buộc
    if (value && value.trim() !== '') {
        const discountPrice = parseFloat(value);
        if (isNaN(discountPrice) || discountPrice <= 0) {
            showFieldError(input, 'Giá khuyến mãi phải là số lớn hơn 0');
            return false;
        }
        
        // Kiểm tra giá khuyến mãi có nhỏ hơn giá gốc không
        const originalPrice = parseFloat(document.getElementById('variantPrice').value);
        if (!isNaN(originalPrice) && discountPrice >= originalPrice) {
            showFieldError(input, 'Giá khuyến mãi phải nhỏ hơn giá gốc');
            return false;
        }
    }
    
    showFieldSuccess(input);
    return true;
}

// Validation cho ngày khuyến mãi
function validateDiscountDates() {
    const startInput = document.getElementById('variantDiscountStart');
    const endInput = document.getElementById('variantDiscountEnd');
    const discountPriceInput = document.getElementById('variantDiscountPrice');
    
    if (!startInput || !endInput) return true;
    
    const startDate = startInput.value;
    const endDate = endInput.value;
    const discountPrice = discountPriceInput.value;
    
    // Nếu có giá khuyến mãi thì phải có ngày
    if (discountPrice && discountPrice.trim() !== '') {
        if (!startDate) {
            showFieldError(startInput, 'Vui lòng chọn ngày bắt đầu khuyến mãi');
            return false;
        }
        if (!endDate) {
            showFieldError(endInput, 'Vui lòng chọn ngày kết thúc khuyến mãi');
            return false;
        }
    }
    
    // Nếu có ngày thì phải có cả hai
    if ((startDate && !endDate) || (!startDate && endDate)) {
        if (startDate && !endDate) {
            showFieldError(endInput, 'Vui lòng chọn ngày kết thúc khuyến mãi');
        } else {
            showFieldError(startInput, 'Vui lòng chọn ngày bắt đầu khuyến mãi');
        }
        return false;
    }
    
    // Kiểm tra logic ngày
    if (startDate && endDate) {
        const currentDate = new Date();
        const start = new Date(startDate);
        const end = new Date(endDate);
        
        
        if (end <= start) {
            showFieldError(endInput, 'Ngày kết thúc phải sau ngày bắt đầu');
            return false;
        }
    }
    
    // Xóa thông báo lỗi nếu hợp lệ
    if (startInput) showFieldSuccess(startInput);
    if (endInput) showFieldSuccess(endInput);
    
    return true;
}

// Hiển thị lỗi cho trường input
function showFieldError(input, message) {
    // Xóa class success cũ
    input.classList.remove('is-valid');
    input.classList.add('is-invalid');
    
    // Xóa thông báo lỗi cũ
    let errorDiv = input.parentNode.querySelector('.invalid-feedback');
    if (!errorDiv) {
        errorDiv = document.createElement('div');
        errorDiv.className = 'invalid-feedback';
        input.parentNode.appendChild(errorDiv);
    }
    errorDiv.textContent = message;
}

// Hiển thị thành công cho trường input
function showFieldSuccess(input) {
    // Xóa class error cũ
    input.classList.remove('is-invalid');
    input.classList.add('is-valid');
    
    // Xóa thông báo lỗi
    const errorDiv = input.parentNode.querySelector('.invalid-feedback');
    if (errorDiv) {
        errorDiv.remove();
    }
}

// Xóa thông báo validation
function clearValidationMessage(input) {
    input.classList.remove('is-valid', 'is-invalid');
    
    const errorDiv = input.parentNode.querySelector('.invalid-feedback');
    if (errorDiv) {
        errorDiv.remove();
    }
}

// Xóa tất cả thông báo validation
function clearAllValidationMessages() {
    const validationFields = [
        'variantName', 'variantSku', 'variantBarcode', 'variantPrice', 
        'variantQuantity', 'variantDiscountPrice', 'variantDiscountStart', 'variantDiscountEnd'
    ];
    
    validationFields.forEach(fieldId => {
        const field = document.getElementById(fieldId);
        if (field) {
            clearValidationMessage(field);
        }
    });
}