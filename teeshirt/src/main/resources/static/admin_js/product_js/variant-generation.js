// Variant Generation Script - Tránh conflict với product-detail.js

// Dữ liệu mẫu (sẽ được thay thế bằng API call)
let variantColors = [
    { colorId: 1, name: "Đỏ" },
    { colorId: 2, name: "Xanh" },
    { colorId: 3, name: "Vàng" }
];
let variantSizes = [
    { sizeId: 1, name: "S" },
    { sizeId: 2, name: "M" },
    { sizeId: 3, name: "L" }
];

// Lấy dữ liệu từ API
async function getAllAttribute() {
    try {
        const response = await fetch('/api/attribute/get-all-attribute');
        const data = await response.json();
        console.log(data);
        if (data.status === 'ok') {
            variantColors = data.data.listColor;
            variantSizes = data.data.listSize;
            renderColorCheckboxes();
            renderSizeCheckboxes();
        } else {
            console.error('Không thể lấy dữ liệu thuộc tính');
        }
    } catch (error) {
        console.error('Lỗi khi lấy dữ liệu thuộc tính:', error);
    }
}

// Render check-box cho màu sắc
function renderColorCheckboxes() {
    const group = document.getElementById('colorCheckboxGroup');
    if (!group) return;
    
    group.innerHTML = variantColors.map(c =>
        `<div class="form-check form-check-inline">
            <input class="form-check-input" type="checkbox" value="${c.colorId}" id="colorCheck${c.colorId}">
            <label class="form-check-label" for="colorCheck${c.colorId}">${c.name}</label>
        </div>`
    ).join('');
}

// Render check-box cho size
function renderSizeCheckboxes() {
    const group = document.getElementById('sizeCheckboxGroup');
    if (!group) return;
    
    group.innerHTML = variantSizes.map(s =>
        `<div class="form-check form-check-inline">
            <input class="form-check-input" type="checkbox" value="${s.sizeId}" id="sizeCheck${s.sizeId}">
            <label class="form-check-label" for="sizeCheck${s.sizeId}">${s.name}</label>
        </div>`
    ).join('');
}

// Lấy danh sách giá trị đã chọn
function getCheckedValues(groupId) {
    return Array.from(document.querySelectorAll(`#${groupId} input[type=checkbox]:checked`)).map(cb => +cb.value);
}

// Kiểm tra biến thể đã tồn tại
async function checkExistingVariants(selectedColors, selectedSizes) {
    const productId = getProductIdFromPage();
    if (!productId) {
        showModalError('Không thể xác định ID sản phẩm');
        return;
    }
    
    try {
        // Lấy danh sách biến thể hiện tại của sản phẩm
        const response = await fetch(`/api/admin/products/${productId}/variants`);
        const data = await response.json();
        
        if (data.status === 'ok') {
            const existingVariants = data.data || [];
            const existingCombinations = new Set();
            
            // Tạo set các combination đã tồn tại
            existingVariants.forEach(variant => {
                existingCombinations.add(`${variant.colorId}-${variant.sizeId}`);
            });
            
            // Lọc ra các combination chưa tồn tại
            const newCombinations = [];
            const existingCombinationsList = [];
            
            selectedColors.forEach(colorId => {
                selectedSizes.forEach(sizeId => {
                    const combination = `${colorId}-${sizeId}`;
                    if (existingCombinations.has(combination)) {
                        existingCombinationsList.push({ colorId, sizeId });
                    } else {
                        newCombinations.push({ colorId, sizeId });
                    }
                });
            });
            
            // Hiển thị thông báo nếu có biến thể đã tồn tại
            if (existingCombinationsList.length > 0) {
                const existingNames = existingCombinationsList.map(combo => {
                    const color = variantColors.find(c => c.colorId === combo.colorId);
                    const size = variantSizes.find(s => s.sizeId === combo.sizeId);
                    return `${color?.name || combo.colorId} - ${size?.name || combo.sizeId}`;
                });
                
                const newNames = newCombinations.map(combo => {
                    const color = variantColors.find(c => c.colorId === combo.colorId);
                    const size = variantSizes.find(s => s.sizeId === combo.sizeId);
                    return `${color?.name || combo.colorId} - ${size?.name || combo.sizeId}`;
                });
                
                let message = `📋 **Phát hiện biến thể đã tồn tại:**\n\n`;
                message += `❌ **Đã tồn tại (${existingCombinationsList.length}):**\n`;
                message += existingNames.map(name => `• ${name}`).join('\n');
                
                if (newCombinations.length > 0) {
                    message += `\n\n✅ **Sẽ tạo mới (${newCombinations.length}):**\n`;
                    message += newNames.map(name => `• ${name}`).join('\n');
                    message += `\n\nBạn có muốn tiếp tục tạo các biến thể mới?`;
                } else {
                    message += `\n\n⚠️ Tất cả biến thể đã tồn tại!`;
                }
                
                if (newCombinations.length > 0 && confirm(message)) {
                    // Chỉ tạo biến thể mới
                    generateVariants(newCombinations.map(c => c.colorId), newCombinations.map(c => c.sizeId));
                } else if (newCombinations.length === 0) {
                    showModalError('Tất cả biến thể đã tồn tại! Vui lòng chọn combination khác.');
                }
            } else {
                // Không có biến thể nào tồn tại, tạo tất cả
                generateVariants(selectedColors, selectedSizes);
            }
        } else {
            // Nếu không lấy được danh sách, tạo bình thường
            generateVariants(selectedColors, selectedSizes);
        }
    } catch (error) {
        console.error('Lỗi khi kiểm tra biến thể tồn tại:', error);
        // Nếu có lỗi, tạo bình thường
        generateVariants(selectedColors, selectedSizes);
    }
}

// Tạo biến thể sau khi kiểm tra
function generateVariants(selectedColors, selectedSizes) {
    const defaultPrice = window.defaultPrice || 100000;
    const defaultStock = window.defaultStock || 10;

    generatedVariants = [];
    let idx = 0;
    selectedColors.forEach(colorId => {
        selectedSizes.forEach(sizeId => {
            generatedVariants.push({
                colorId,
                colorName: variantColors.find(c => c.colorId === colorId).name,
                sizeId,
                sizeName: variantSizes.find(s => s.sizeId === sizeId).name,
                price: defaultPrice,
                stock: defaultStock,
                sku: generateTempSKU(colorId, sizeId, idx), // Tạm thời để preview
                barcode: generateTempBarcode(colorId, sizeId, idx), // Tạm thời để preview
                images: [] // Khởi tạo mảng ảnh rỗng
            });
            idx++;
        });
    });
    renderVariantTable();
    hideModalError();
}

// Frontend tạo SKU và barcode tạm thời để preview
// Sẽ được backend tạo lại chính thức khi lưu
function generateTempSKU(colorId, sizeId, index) {
    const productId = 1; // Sẽ được truyền từ backend
    
    // Chuyển đổi tên màu tiếng Việt sang Latin
    const colorName = convertVietnameseToLatin(variantColors.find(c => c.colorId === colorId)?.name || '');
    const sizeName = variantSizes.find(s => s.sizeId === sizeId)?.name?.toUpperCase() || sizeId;
    
    // Cấu trúc: TSV-ProductID-ColorName-SizeName
    return `TSV-${String(productId).padStart(3, '0')}-${colorName}-${sizeName}`;
}

// Hàm chuyển đổi tiếng Việt sang Latin
function convertVietnameseToLatin(text) {
    if (!text) return '';
    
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
    
    // Chuyển đổi từng ký tự
    let result = '';
    for (let i = 0; i < text.length; i++) {
        const char = text[i];
        result += vietnameseMap[char] || char;
    }
    
    // Lấy 3 ký tự đầu và chuyển thành chữ hoa
    return result.substring(0, 3).toUpperCase();
}

function generateTempBarcode(colorId, sizeId, index) {
    const productId = 1; // Sẽ được truyền từ backend
    const timestamp = Date.now().toString().substring(8); // Lấy 6 số cuối
    const random = String(Math.floor(Math.random() * 1000)).padStart(3, '0');
    const productStr = String(productId).padStart(3, '0');
    const colorStr = String(colorId).padStart(3, '0');
    const sizeStr = String(sizeId).padStart(3, '0');
    return `TSV${productStr}${colorStr}${sizeStr}${timestamp}${random}`;
}

// Lưu biến thể tạm thời
let generatedVariants = [];

// Sự kiện sinh biến thể
function initVariantGeneration() {
    const generateBtn = document.getElementById('generateVariantsBtn');
    if (generateBtn) {
        generateBtn.onclick = function () {
            const selectedColors = getCheckedValues('colorCheckboxGroup');
            const selectedSizes = getCheckedValues('sizeCheckboxGroup');
            const defaultPrice = +document.getElementById('defaultPrice').value;
            const defaultStock = +document.getElementById('defaultStock').value;

            // Validate trước khi tạo biến thể
            if (selectedColors.length === 0) {
                showModalError('Vui lòng chọn ít nhất một màu sắc');
                return;
            }
            
            if (selectedSizes.length === 0) {
                showModalError('Vui lòng chọn ít nhất một kích cỡ');
                return;
            }
            
            if (!defaultPrice || defaultPrice <= 0) {
                showModalError('Vui lòng nhập giá mặc định hợp lệ');
                return;
            }
            
            if (!defaultStock || defaultStock < 0) {
                showModalError('Vui lòng nhập số lượng mặc định hợp lệ');
                return;
            }

            // Lưu giá trị mặc định để sử dụng sau
            window.defaultPrice = defaultPrice;
            window.defaultStock = defaultStock;

            // Kiểm tra biến thể đã tồn tại trước khi tạo
            checkExistingVariants(selectedColors, selectedSizes);
        };
    }
}

// Hiển thị lỗi modal
function showModalError(message) {
    const modalErrorElement = document.getElementById('modal-variant-error');
    if (modalErrorElement) {
        modalErrorElement.innerHTML = `<div class="text-danger">• ${message}</div>`;
        modalErrorElement.style.display = 'block';
    }
}

// Ẩn lỗi modal
function hideModalError() {
    const modalErrorElement = document.getElementById('modal-variant-error');
    if (modalErrorElement) {
        modalErrorElement.style.display = 'none';
    }
}

// Render bảng biến thể
function renderVariantTable() {
    const tbody = document.getElementById('variantTableBody');
    const container = document.getElementById('variantTableContainer');
    if (generatedVariants.length === 0) {
        if (container) container.style.display = 'none';
        return;
    }
    if (container) container.style.display = '';
    if (!tbody) return;
    
    tbody.innerHTML = generatedVariants.map((v, i) => `
        <tr>
            <td>${v.colorName}</td>
            <td>${v.sizeName}</td>
            <td>
                <input type="number" class="form-control" value="${v.price}" min="0" onchange="updateVariantField(${i}, 'price', this.value)" />
                <div class="text-danger small" id="variant-error-${i}-price" style="display: none;"></div>
            </td>
            <td>
                <input type="number" class="form-control" value="${v.stock}" min="0" onchange="updateVariantField(${i}, 'stock', this.value)" />
                <div class="text-danger small" id="variant-error-${i}-stock" style="display: none;"></div>
            </td>
            <td>
                <div>
                    <input type="file" accept="image/*" multiple
                        onchange="uploadVariantImages(event, ${i})"
                        ${v.images && v.images.length >= 3 ? 'disabled' : ''} />
                    <div class="d-flex flex-wrap gap-1 mt-1">
                        ${v.images ? v.images.map(img => `<img src="${img.url}" class="variant-img-preview" />`).join('') : ''}
                    </div>
                    <div class="text-danger small" id="img-error-${i}"></div>
                </div>
            </td>
            <td>
                <input type="text" class="form-control" value="${v.sku}" onchange="updateVariantField(${i}, 'sku', this.value)" />
                <div class="text-danger small" id="variant-error-${i}-sku" style="display: none;"></div>
            </td>
            <td>
                <input type="text" class="form-control" value="${v.barcode}" onchange="updateVariantField(${i}, 'barcode', this.value)" />
                <div class="text-danger small" id="variant-error-${i}-barcode" style="display: none;"></div>
            </td>
            <td><button class="btn btn-danger btn-sm" onclick="removeVariant(${i})">&times;</button></td>
        </tr>
    `).join('');
    
    // Validate tất cả biến thể sau khi render
    validateAllVariants();
    updateSaveButtonState();
}

// Cập nhật trường biến thể
function updateVariantField(index, field, value) {
    if (generatedVariants[index]) {
        console.log(`Cập nhật variant ${index}, field: ${field}, value: ${value}`);
        generatedVariants[index][field] = value;
        
        // Validate sau khi cập nhật
        validateVariantField(index, field, value);
        validateAllVariants();
        
        // Auto-save to localStorage
        autoSaveVariants();
        
        console.log(`Variant ${index} sau khi cập nhật:`, generatedVariants[index]);
    }
}

// Auto-save variants to localStorage
function autoSaveVariants() {
    try {
        const dataToSave = {
            variants: generatedVariants,
            timestamp: Date.now(),
            productId: getProductIdFromPage()
        };
        localStorage.setItem('auto_saved_variants', JSON.stringify(dataToSave));
    } catch (error) {
        console.warn('Không thể auto-save:', error);
    }
}

// Load auto-saved variants
function loadAutoSavedVariants() {
    try {
        const saved = localStorage.getItem('auto_saved_variants');
        if (saved) {
            const data = JSON.parse(saved);
            const currentProductId = getProductIdFromPage();
            
            // Chỉ load nếu cùng product
            if (data.productId == currentProductId) {
                const timeDiff = Date.now() - data.timestamp;
                const hoursDiff = timeDiff / (1000 * 60 * 60);
                
                // Chỉ load nếu < 24 giờ
                if (hoursDiff < 24) {
                    generatedVariants = data.variants || [];
                    renderVariantTable();
                    
                    if (generatedVariants.length > 0) {
                        showSuccessMessage(`Đã khôi phục ${generatedVariants.length} biến thể từ auto-save`);
                    }
                } else {
                    // Xóa auto-save cũ
                    localStorage.removeItem('auto_saved_variants');
                }
            }
        }
    } catch (error) {
        console.warn('Không thể load auto-save:', error);
    }
}

// Test function để kiểm tra upload ảnh
function testImageUpload() {
    console.log('=== Test Image Upload ===');
    console.log('Generated variants:', generatedVariants);
    console.log('Generated variants length:', generatedVariants.length);
    
    generatedVariants.forEach((variant, index) => {
        console.log(`Variant ${index + 1}:`, {
            colorId: variant.colorId,
            sizeId: variant.sizeId,
            images: variant.images ? variant.images.length : 0,
            hasImagesProperty: 'images' in variant,
            imagesType: typeof variant.images
        });
        
        if (variant.images && variant.images.length > 0) {
            variant.images.forEach((img, imgIndex) => {
                console.log(`  Image ${imgIndex + 1}:`, {
                    name: img.name,
                    size: img.size,
                    urlLength: img.url ? img.url.length : 0,
                    hasUrl: !!img.url
                });
            });
        } else {
            console.log(`  Variant ${index + 1} không có ảnh`);
        }
    });
    
    // Test tạo biến thể mới
    console.log('=== Test tạo biến thể mới ===');
    const testVariant = {
        colorId: 1,
        sizeId: 1,
        price: 100000,
        stock: 10,
        sku: 'TEST-001',
        barcode: 'TEST001',
        images: []
    };
    console.log('Test variant:', testVariant);
}

// Kiểm tra thay đổi SKU/Barcode
function checkSkuBarcodeChanges(originalVariants, createdVariants) {
    if (!originalVariants || !createdVariants) return;
    
    const changes = [];
    
    originalVariants.forEach((original, index) => {
        if (createdVariants[index]) {
            const created = createdVariants[index];
            
            // So sánh SKU
            if (original.sku !== created.sku) {
                changes.push(`Variant ${index + 1}: SKU "${original.sku}" → "${created.sku}" (trùng lặp)`);
            }
            
            // So sánh Barcode
            if (original.barcode !== created.barcode) {
                changes.push(`Variant ${index + 1}: Barcode "${original.barcode}" → "${created.barcode}" (trùng lặp)`);
            }
        }
    });
    
    if (changes.length > 0) {
        const message = 'Một số SKU/Barcode đã được thay đổi do trùng lặp:\n' + changes.join('\n');
        console.warn(message);
        
        // Hiển thị thông báo cho user
        const alertDiv = document.createElement('div');
        alertDiv.className = 'alert alert-warning alert-dismissible fade show position-fixed';
        alertDiv.style.cssText = 'top: 20px; left: 20px; z-index: 9999; max-width: 500px;';
        alertDiv.innerHTML = `
            <i class="fas fa-exclamation-triangle me-2"></i>
            <strong>Thông báo:</strong> ${changes.length} SKU/Barcode đã được thay đổi do trùng lặp
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        `;
        document.body.appendChild(alertDiv);
        
        // Tự động ẩn sau 8 giây
        setTimeout(() => {
            if (alertDiv.parentNode) {
                alertDiv.parentNode.removeChild(alertDiv);
            }
        }, 8000);
    }
}

// Validate trường biến thể cụ thể
function validateVariantField(index, field, value) {
    const variant = generatedVariants[index];
    const errorElement = document.getElementById(`variant-error-${index}-${field}`);
    let errorMessage = '';
    
    switch (field) {
        case 'sku':
            if (!value || value.trim() === '') {
                errorMessage = 'SKU không được để trống';
            } else if (value.length < 3) {
                errorMessage = 'SKU phải có ít nhất 3 ký tự';
            } else if (!/^[A-Z0-9\-]+$/.test(value)) {
                errorMessage = 'SKU chỉ được chứa chữ hoa, số và dấu gạch ngang';
            } else if (isDuplicateSKU(value, index)) {
                errorMessage = 'SKU đã tồn tại trong danh sách (sẽ được tự động thay đổi khi lưu)';
            }
            break;
            
        case 'barcode':
            if (value && value.trim() !== '') {
                if (value.length < 10) {
                    errorMessage = 'Barcode phải có ít nhất 10 ký tự';
                } else if (!/^[A-Z0-9]+$/.test(value)) {
                    errorMessage = 'Barcode chỉ được chứa chữ hoa và số';
                } else if (isDuplicateBarcode(value, index)) {
                    errorMessage = 'Barcode đã tồn tại trong danh sách (sẽ được tự động thay đổi khi lưu)';
                }
            }
            break;
            
        case 'price':
            if (!value || value <= 0) {
                errorMessage = 'Giá phải lớn hơn 0';
            } else if (value > 10000000) {
                errorMessage = 'Giá không được vượt quá 10,000,000';
            }
            break;
            
        case 'stock':
            if (!value || value < 0) {
                errorMessage = 'Số lượng tồn kho không được âm';
            } else if (value > 10000) {
                errorMessage = 'Số lượng tồn kho không được vượt quá 10,000';
            }
            break;
    }
    
    // Hiển thị lỗi
    if (errorElement) {
        errorElement.textContent = errorMessage;
        errorElement.style.display = errorMessage ? 'block' : 'none';
    }
    
    // Cập nhật trạng thái nút lưu
    updateSaveButtonState();
}

// Kiểm tra trùng lặp SKU
function isDuplicateSKU(sku, currentIndex) {
    return generatedVariants.some((variant, index) => 
        index !== currentIndex && variant.sku === sku
    );
}

// Kiểm tra trùng lặp Barcode
function isDuplicateBarcode(barcode, currentIndex) {
    return generatedVariants.some((variant, index) => 
        index !== currentIndex && variant.barcode === barcode
    );
}

// Validate tất cả biến thể
function validateAllVariants() {
    let hasErrors = false;
    let errorMessages = [];
    
    // Kiểm tra từng biến thể
    generatedVariants.forEach((variant, index) => {
        // Validate SKU
        if (!variant.sku || variant.sku.trim() === '') {
            hasErrors = true;
            errorMessages.push(`Biến thể ${index + 1}: SKU không được để trống`);
        } else if (isDuplicateSKU(variant.sku, index)) {
            hasErrors = true;
            errorMessages.push(`Biến thể ${index + 1}: SKU đã trùng lặp`);
        }
        
        // Validate giá
        if (!variant.price || variant.price <= 0) {
            hasErrors = true;
            errorMessages.push(`Biến thể ${index + 1}: Giá không hợp lệ`);
        }
        
        // Validate số lượng
        if (variant.stock < 0) {
            hasErrors = true;
            errorMessages.push(`Biến thể ${index + 1}: Số lượng không hợp lệ`);
        }
    });
    
    // Advanced validation
    const advancedErrors = validateBusinessRules(generatedVariants);
    if (advancedErrors.length > 0) {
        hasErrors = true;
        errorMessages.push(...advancedErrors);
    }
    
    // Hiển thị tổng hợp lỗi
    const modalErrorElement = document.getElementById('modal-variant-error');
    if (modalErrorElement) {
        if (hasErrors) {
            modalErrorElement.innerHTML = errorMessages.map(msg => `<div class="text-danger small">• ${msg}</div>`).join('');
            modalErrorElement.style.display = 'block';
        } else {
            modalErrorElement.style.display = 'none';
        }
    }
    
    return !hasErrors;
}

// Advanced business rules validation
function validateBusinessRules(variants) {
    const errors = [];
    
    if (variants.length === 0) return errors;
    
    // Kiểm tra giá không chênh lệch quá 50%
    const prices = variants.map(v => v.price);
    const avgPrice = prices.reduce((a, b) => a + b, 0) / prices.length;
    
    variants.forEach((variant, index) => {
        if (variant.price > avgPrice * 1.5) {
            errors.push(`Biến thể ${index + 1}: Giá cao hơn 50% so với trung bình (${formatCurrency(variant.price)} vs ${formatCurrency(avgPrice)})`);
        }
        
        if (variant.price < avgPrice * 0.5) {
            errors.push(`Biến thể ${index + 1}: Giá thấp hơn 50% so với trung bình (${formatCurrency(variant.price)} vs ${formatCurrency(avgPrice)})`);
        }
    });
    
    // Kiểm tra số lượng biến thể hợp lý
    if (variants.length > 50) {
        errors.push('Cảnh báo: Số lượng biến thể quá lớn (>50) có thể ảnh hưởng đến hiệu suất');
    }
    
    return errors;
}

// Format currency
function formatCurrency(amount) {
    return new Intl.NumberFormat('vi-VN', {
        style: 'currency',
        currency: 'VND'
    }).format(amount);
}

// Cập nhật trạng thái nút lưu
function updateSaveButtonState() {
    const saveBtn = document.getElementById('saveAllVariantsBtn');
    if (saveBtn) {
        const isValid = validateAllVariants();
        saveBtn.disabled = !isValid || generatedVariants.length === 0;
        
        if (saveBtn.disabled) {
            saveBtn.classList.add('btn-secondary');
            saveBtn.classList.remove('btn-primary');
        } else {
            saveBtn.classList.remove('btn-secondary');
            saveBtn.classList.add('btn-primary');
        }
    }
}

// Xóa biến thể
function removeVariant(index) {
    generatedVariants.splice(index, 1);
    renderVariantTable();
}

// Upload ảnh cho biến thể
function uploadVariantImages(event, index) {
    console.log('Upload ảnh cho variant index:', index);
    console.log('Files selected:', event.target.files);
    
    const files = Array.from(event.target.files);
    const maxImages = 3;
    const maxSize = 5 * 1024 * 1024;

    if (!generatedVariants[index].images) {
        generatedVariants[index].images = [];
        console.log('Khởi tạo mảng images cho variant', index);
    }
    let currentImages = generatedVariants[index].images;

    console.log('Current images count:', currentImages.length);

    // Validate tổng số ảnh
    if (currentImages.length + files.length > maxImages) {
        const errorDiv = document.getElementById(`img-error-${index}`);
        if (errorDiv) errorDiv.textContent = "Chỉ được chọn tối đa 3 ảnh!";
        event.target.value = "";
        return;
    }

    // Validate từng ảnh
    for (let file of files) {
        if (!file.type.startsWith("image/")) {
            const errorDiv = document.getElementById(`img-error-${index}`);
            if (errorDiv) errorDiv.textContent = "Chỉ cho phép file ảnh!";
            event.target.value = "";
            return;
        }
        if (file.size > maxSize) {
            const errorDiv = document.getElementById(`img-error-${index}`);
            if (errorDiv) errorDiv.textContent = "Dung lượng ảnh tối đa 5MB!";
            event.target.value = "";
            return;
        }
    }

    // Đọc và thêm ảnh
    files.forEach((file, fileIndex) => {
        const reader = new FileReader();
        reader.onload = function (e) {
            const imageData = { 
                name: file.name, 
                size: file.size, 
                url: e.target.result 
            };
            currentImages.push(imageData);
            console.log(`Đã thêm ảnh ${fileIndex + 1}:`, imageData.name, 'Size:', imageData.size);
            console.log('Tổng số ảnh hiện tại:', currentImages.length);
            renderVariantTable();
        };
        reader.readAsDataURL(file);
    });

    const errorDiv = document.getElementById(`img-error-${index}`);
    if (errorDiv) errorDiv.textContent = "";
    event.target.value = "";
}

// Lưu tất cả biến thể
function initSaveVariants() {
    const saveBtn = document.getElementById('saveAllVariantsBtn');
    if (saveBtn) {
        saveBtn.onclick = async function () {
            // Validate trước khi lưu
            if (!validateAllVariants()) {
                showModalError('Vui lòng sửa các lỗi trước khi lưu');
                return;
            }
            
            if (generatedVariants.length === 0) {
                showModalError('Không có biến thể nào để lưu');
                return;
            }
            
            // Hiển thị loading và progress bar
            const originalText = saveBtn.innerHTML;
            saveBtn.innerHTML = '<i class="fas fa-spinner fa-spin me-2"></i>Đang lưu...';
            saveBtn.disabled = true;
            
            // Hiển thị progress bar
            showProgressBar(0, generatedVariants.length);
            
            try {
                // Chuẩn bị dữ liệu để gửi
                const variantsToSave = generatedVariants.map(variant => ({
                    colorId: variant.colorId,
                    sizeId: variant.sizeId,
                    price: variant.price,
                    stock: variant.stock,
                    sku: variant.sku,
                    barcode: variant.barcode,
                    images: variant.images || []
                }));
                
                console.log('Dữ liệu sẽ gửi lên backend:', variantsToSave);
                
                // Lấy productId từ URL hoặc form
                const productId = getProductIdFromPage();
                
                // Gọi API tạo biến thể với retry mechanism
                const response = await fetchWithRetry(`/api/admin/variants/bulk-create/${productId}`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(variantsToSave)
                });
                
                const result = await response.json();
                
                if (result.status === 'ok') {
                    console.log('Biến thể đã tạo:', result.data);
                    console.log('Type của result.data:', typeof result.data);
                    console.log('Is Array:', Array.isArray(result.data));
                    
                    // Đảm bảo result.data là array
                    let variantsToUpload = result.data;
                    if (!Array.isArray(variantsToUpload)) {
                        if (variantsToUpload && typeof variantsToUpload === 'object') {
                            variantsToUpload = [variantsToUpload];
                        } else {
                            variantsToUpload = [];
                        }
                    }
                    
                    console.log('Variants to upload:', variantsToUpload);
                    
                    // Kiểm tra xem có SKU/barcode nào bị thay đổi không
                    checkSkuBarcodeChanges(generatedVariants, variantsToUpload);
                    
                    // Upload ảnh cho từng biến thể đã tạo
                    if (variantsToUpload && variantsToUpload.length > 0) {
                        await uploadVariantsImagesToServer(variantsToUpload);
                    }
                    
                    // Hiển thị thông báo thành công
                    showSuccessMessage(`Đã tạo thành công ${variantsToUpload.length} biến thể!`);
                    
                    // Reset form
                    resetVariantForm();
                    
                    // Refresh trang hoặc reload danh sách biến thể
                    setTimeout(() => {
                        window.location.reload();
                    }, 2000);
                    
                } else {
                    showModalError('Lỗi: ' + result.message);
                }
                
            } catch (error) {
                console.error('Lỗi khi lưu biến thể:', error);
                showModalError('Lỗi kết nối. Vui lòng thử lại.');
            } finally {
                // Khôi phục trạng thái nút
                saveBtn.innerHTML = originalText;
                saveBtn.disabled = false;
                
                // Ẩn progress bar
                hideProgressBar();
            }
        };
    }
}

// Lấy productId từ trang
function getProductIdFromPage() {
    // Thử lấy từ input hidden
    const productIdInput = document.querySelector('input[name="productId"]');
    if (productIdInput) {
        return productIdInput.value;
    }
    
    // Thử lấy từ URL
    const urlParams = new URLSearchParams(window.location.search);
    const productId = urlParams.get('id');
    if (productId) {
        return productId;
    }
    
    // Fallback
    return 1; // Hoặc throw error nếu không tìm thấy
}

// Upload ảnh cho biến thể sau khi tạo
async function uploadVariantsImagesToServer(createdVariants) {
    console.log('Upload ảnh - createdVariants:', createdVariants);
    
    // Kiểm tra createdVariants có phải array không
    if (!createdVariants || !Array.isArray(createdVariants)) {
        console.error('createdVariants không phải array:', createdVariants);
        return;
    }
    
    let processedCount = 0;
    
    for (const variant of createdVariants) {
        console.log('Đang xử lý variant:', variant);
        
        const originalVariant = generatedVariants.find(v => 
            v.colorId === variant.colorId && v.sizeId === variant.sizeId
        );
        
        console.log('Original variant tìm được:', originalVariant);
        
        if (originalVariant && originalVariant.images && originalVariant.images.length > 0) {
            try {
                const formData = new FormData();
                
                // Chuyển base64 thành file và thêm vào FormData
                originalVariant.images.forEach((img, index) => {
                    try {
                        // Validate ảnh trước khi chuyển đổi
                        if (!img.url || typeof img.url !== 'string') {
                            console.warn('Ảnh không hợp lệ:', img);
                            return;
                        }
                        
                        const file = dataURLtoFile(img.url, `variant_${variant.variantId}_${index}.jpg`);
                        
                        // Validate file size (max 5MB)
                        if (file.size > 5 * 1024 * 1024) {
                            console.warn(`File ${file.name} quá lớn (${(file.size / 1024 / 1024).toFixed(2)}MB)`);
                            return;
                        }
                        
                        formData.append('images', file);
                        console.log(`Đã thêm ảnh: ${file.name} (${(file.size / 1024).toFixed(2)}KB)`);
                        
                    } catch (error) {
                        console.warn('Lỗi khi chuyển đổi ảnh:', error);
                    }
                });
                
                // Gọi API upload ảnh
                const response = await fetchWithRetry(`/api/admin/variants/${variant.variantId}/images`, {
                    method: 'POST',
                    body: formData
                });
                
                if (response.ok) {
                    console.log(`Upload ảnh thành công cho variant ${variant.variantId}`);
                } else {
                    console.error(`Lỗi upload ảnh cho variant ${variant.variantId}:`, await response.text());
                }
                
                processedCount++;
                updateProgressBar(processedCount, createdVariants.length);
                
            } catch (error) {
                console.error('Lỗi khi upload ảnh cho biến thể:', error);
            }
        } else {
            console.log('Variant không có ảnh hoặc không tìm thấy original variant');
            // Nếu không có ảnh, vẫn tăng progress
            processedCount++;
            updateProgressBar(processedCount, createdVariants.length);
        }
    }
}

// Hiển thị progress bar
function showProgressBar(current, total) {
    const container = document.getElementById('upload-progress-container');
    const progressBar = document.getElementById('upload-progress');
    const progressText = document.getElementById('progress-text');
    
    if (container && progressBar && progressText) {
        container.style.display = 'block';
        updateProgressBar(current, total);
    }
}

// Cập nhật progress bar
function updateProgressBar(current, total) {
    const progressBar = document.getElementById('upload-progress');
    const progressText = document.getElementById('progress-text');
    
    if (progressBar && progressText) {
        const percentage = Math.round((current / total) * 100);
        progressBar.style.width = percentage + '%';
        progressText.textContent = `${percentage}% (${current}/${total})`;
    }
}

// Ẩn progress bar
function hideProgressBar() {
    const container = document.getElementById('upload-progress-container');
    if (container) {
        container.style.display = 'none';
    }
}

// Retry mechanism cho API calls
async function fetchWithRetry(url, options, maxRetries = 3) {
    for (let i = 0; i < maxRetries; i++) {
        try {
            const response = await fetch(url, options);
            if (response.ok) {
                return response;
            }
            
            // Nếu response không ok, throw error để retry
            const errorText = await response.text();
            throw new Error(`HTTP ${response.status}: ${errorText}`);
            
        } catch (error) {
            console.warn(`Attempt ${i + 1} failed:`, error.message);
            
            if (i === maxRetries - 1) {
                throw error; // Throw error cuối cùng nếu hết retry
            }
            
            // Delay trước khi retry (exponential backoff)
            const delay = Math.pow(2, i) * 1000; // 1s, 2s, 4s
            await new Promise(resolve => setTimeout(resolve, delay));
        }
    }
}

// Chuyển đổi base64 thành file
function dataURLtoFile(dataurl, filename) {
    try {
        const arr = dataurl.split(',');
        if (arr.length < 2) {
            throw new Error('Invalid data URL format');
        }
        
        const mimeMatch = arr[0].match(/:(.*?);/);
        if (!mimeMatch) {
            throw new Error('Invalid MIME type in data URL');
        }
        
        const mime = mimeMatch[1];
        const bstr = atob(arr[1]);
        let n = bstr.length;
        const u8arr = new Uint8Array(n);
        
        while (n--) {
            u8arr[n] = bstr.charCodeAt(n);
        }
        
        return new File([u8arr], filename, { type: mime });
    } catch (error) {
        console.error('Lỗi khi chuyển đổi base64:', error);
        throw error;
    }
}

// Hiển thị thông báo thành công
function showSuccessMessage(message) {
    const successDiv = document.createElement('div');
    successDiv.className = 'alert alert-success alert-dismissible fade show position-fixed';
    successDiv.style.cssText = 'top: 20px; right: 20px; z-index: 9999; min-width: 300px;';
    successDiv.innerHTML = `
        <i class="fas fa-check-circle me-2"></i>${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    `;
    document.body.appendChild(successDiv);
    
    // Tự động ẩn sau 5 giây
    setTimeout(() => {
        if (successDiv.parentNode) {
            successDiv.parentNode.removeChild(successDiv);
        }
    }, 5000);
}

// Reset form biến thể
function resetVariantForm() {
    generatedVariants = [];
    renderVariantTable();
    
    // Reset checkboxes
    document.querySelectorAll('#colorCheckboxGroup input[type="checkbox"]').forEach(cb => cb.checked = false);
    document.querySelectorAll('#sizeCheckboxGroup input[type="checkbox"]').forEach(cb => cb.checked = false);
    
    // Reset default values
    document.getElementById('defaultPrice').value = '100000';
    document.getElementById('defaultStock').value = '10';
    
    // Ẩn bảng biến thể
    const container = document.getElementById('variantTableContainer');
    if (container) container.style.display = 'none';
}

// Keyboard shortcuts
function initKeyboardShortcuts() {
    document.addEventListener('keydown', function(e) {
        // Chỉ áp dụng khi modal đang mở
        const modal = document.getElementById('autoVariantModal');
        if (!modal || !modal.classList.contains('show')) return;
        
        // Ctrl+Enter: Lưu biến thể
        if (e.ctrlKey && e.key === 'Enter') {
            e.preventDefault();
            const saveBtn = document.getElementById('saveAllVariantsBtn');
            if (saveBtn && !saveBtn.disabled) {
                saveBtn.click();
            }
        }
        
        // Ctrl+G: Tạo biến thể
        if (e.ctrlKey && e.key === 'g') {
            e.preventDefault();
            const generateBtn = document.getElementById('generateVariantsBtn');
            if (generateBtn) {
                generateBtn.click();
            }
        }
        
        // Ctrl+A: Chọn tất cả màu
        if (e.ctrlKey && e.key === 'a') {
            e.preventDefault();
            document.querySelectorAll('#colorCheckboxGroup input[type="checkbox"]').forEach(cb => cb.checked = true);
        }
        
        // Ctrl+S: Chọn tất cả size
        if (e.ctrlKey && e.key === 's') {
            e.preventDefault();
            document.querySelectorAll('#sizeCheckboxGroup input[type="checkbox"]').forEach(cb => cb.checked = true);
        }
        
        // Escape: Đóng modal
        if (e.key === 'Escape') {
            e.preventDefault();
            const closeBtn = modal.querySelector('.btn-close');
            if (closeBtn) closeBtn.click();
        }
    });
}

// Hotkeys và tooltips
function initHotkeys() {
    // Thêm tooltip cho các nút
    const generateBtn = document.getElementById('generateVariantsBtn');
    if (generateBtn) {
        generateBtn.title = 'Tạo biến thể (Ctrl+G)';
    }
    
    const saveBtn = document.getElementById('saveAllVariantsBtn');
    if (saveBtn) {
        saveBtn.title = 'Lưu tất cả (Ctrl+Enter)';
    }
    
    // Thêm tooltip cho checkboxes
    document.querySelectorAll('#colorCheckboxGroup, #sizeCheckboxGroup').forEach(group => {
        const label = group.previousElementSibling;
        if (label) {
            label.innerHTML += ' <small class="text-muted">(Ctrl+A: Chọn tất cả)</small>';
        }
    });
    
    // Thêm template buttons
    addTemplateButtons();
}

// Thêm template buttons
function addTemplateButtons() {
    const templateContainer = document.createElement('div');
    templateContainer.className = 'mt-3 p-3 border rounded bg-light';
    templateContainer.innerHTML = `
        <div class="d-flex justify-content-between align-items-center mb-2">
            <h6 class="mb-0"><i class="fas fa-save me-2"></i>Templates</h6>
            <button class="btn btn-sm btn-outline-primary" onclick="saveCurrentTemplate()">
                <i class="fas fa-save me-1"></i>Lưu template
            </button>
        </div>
        <div id="template-list" class="d-flex flex-wrap gap-2">
            <!-- Templates sẽ được load ở đây -->
        </div>
    `;
    
    // Thêm vào modal
    const modalBody = document.querySelector('#autoVariantModal .modal-body');
    if (modalBody) {
        modalBody.appendChild(templateContainer);
        loadTemplates();
    }
}

// Lưu template hiện tại
function saveCurrentTemplate() {
    const templateName = prompt('Nhập tên template:');
    if (!templateName) return;
    
    const template = {
        name: templateName,
        colors: getCheckedValues('colorCheckboxGroup'),
        sizes: getCheckedValues('sizeCheckboxGroup'),
        defaultPrice: document.getElementById('defaultPrice').value,
        defaultStock: document.getElementById('defaultStock').value,
        timestamp: Date.now()
    };
    
    // Lưu vào localStorage
    const templates = JSON.parse(localStorage.getItem('variant_templates') || '[]');
    templates.push(template);
    localStorage.setItem('variant_templates', JSON.stringify(templates));
    
    showSuccessMessage(`Template "${templateName}" đã được lưu!`);
    loadTemplates();
}

// Load templates
function loadTemplates() {
    const templateList = document.getElementById('template-list');
    if (!templateList) return;
    
    const templates = JSON.parse(localStorage.getItem('variant_templates') || '[]');
    
    templateList.innerHTML = templates.map(template => `
        <button class="btn btn-sm btn-outline-secondary" onclick="loadTemplate('${template.name}')">
            <i class="fas fa-folder me-1"></i>${template.name}
            <small class="text-muted ms-1">(${template.colors.length}x${template.sizes.length})</small>
        </button>
    `).join('');
}

// Load template
function loadTemplate(templateName) {
    const templates = JSON.parse(localStorage.getItem('variant_templates') || '[]');
    const template = templates.find(t => t.name === templateName);
    
    if (!template) return;
    
    // Load colors
    document.querySelectorAll('#colorCheckboxGroup input[type="checkbox"]').forEach(cb => {
        cb.checked = template.colors.includes(parseInt(cb.value));
    });
    
    // Load sizes
    document.querySelectorAll('#sizeCheckboxGroup input[type="checkbox"]').forEach(cb => {
        cb.checked = template.sizes.includes(parseInt(cb.value));
    });
    
    // Load default values
    document.getElementById('defaultPrice').value = template.defaultPrice;
    document.getElementById('defaultStock').value = template.defaultStock;
    
    showSuccessMessage(`Template "${templateName}" đã được load!`);
}

// Khởi tạo khi DOM ready
document.addEventListener('DOMContentLoaded', function() {
    getAllAttribute();
    initVariantGeneration();
    initSaveVariants();
    initKeyboardShortcuts();
    initHotkeys();
    
    // Load auto-saved variants sau khi load attributes
    setTimeout(() => {
        loadAutoSavedVariants();
    }, 1000);
}); 