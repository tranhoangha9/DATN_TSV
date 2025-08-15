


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


async function getAllAttribute() {
    try {
        const response = await fetch('/api/attribute/get-all-attribute');
        const data = await response.json();
        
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


function getCheckedValues(groupId) {
    return Array.from(document.querySelectorAll(`#${groupId} input[type=checkbox]:checked`)).map(cb => +cb.value);
}


async function checkExistingVariants(selectedColors, selectedSizes) {
    const productId = getProductIdFromPage();
    if (!productId) {
        showModalError('Không thể xác định ID sản phẩm');
        return;
    }
    
    try {
        
        const response = await fetch(`/api/admin/products/${productId}/variants`);
        const data = await response.json();
        
        if (data.status === 'ok') {
            const existingVariants = data.data || [];
            const existingCombinations = new Set();
            
            
            existingVariants.forEach(variant => {
                existingCombinations.add(`${variant.colorId}-${variant.sizeId}`);
            });
            
            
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
                    
                    generateVariants(newCombinations.map(c => c.colorId), newCombinations.map(c => c.sizeId));
                } else if (newCombinations.length === 0) {
                    showModalError('Tất cả biến thể đã tồn tại! Vui lòng chọn combination khác.');
                }
            } else {
                
                generateVariants(selectedColors, selectedSizes);
            }
        } else {
            
            generateVariants(selectedColors, selectedSizes);
        }
    } catch (error) {
        console.error('Lỗi khi kiểm tra biến thể tồn tại:', error);
        
        generateVariants(selectedColors, selectedSizes);
    }
}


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
                sku: generateTempSKU(colorId, sizeId, idx), 
                barcode: generateTempBarcode(colorId, sizeId, idx), 
                images: [] 
            });
            idx++;
        });
    });
    renderVariantTable();
    hideModalError();
}



function generateTempSKU(colorId, sizeId, index) {
    const productId = 1; 
    
    
    const colorName = convertVietnameseToLatin(variantColors.find(c => c.colorId === colorId)?.name || '');
    const sizeName = variantSizes.find(s => s.sizeId === sizeId)?.name?.toUpperCase() || sizeId;
    
    
    return `TSV-${String(productId).padStart(3, '0')}-${colorName}-${sizeName}`;
}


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
    
    
    let result = '';
    for (let i = 0; i < text.length; i++) {
        const char = text[i];
        result += vietnameseMap[char] || char;
    }
    
    
    return result.substring(0, 3).toUpperCase();
}

function generateTempBarcode(colorId, sizeId, index) {
    const productId = 1; 
    const timestamp = Date.now().toString().substring(8); 
    const random = String(Math.floor(Math.random() * 1000)).padStart(3, '0');
    const productStr = String(productId).padStart(3, '0');
    const colorStr = String(colorId).padStart(3, '0');
    const sizeStr = String(sizeId).padStart(3, '0');
    return `TSV${productStr}${colorStr}${sizeStr}${timestamp}${random}`;
}


let generatedVariants = [];


function initVariantGeneration() {
    const generateBtn = document.getElementById('generateVariantsBtn');
    if (generateBtn) {
        generateBtn.onclick = function () {
            const selectedColors = getCheckedValues('colorCheckboxGroup');
            const selectedSizes = getCheckedValues('sizeCheckboxGroup');
            const defaultPrice = +document.getElementById('defaultPrice').value;
            const defaultStock = +document.getElementById('defaultStock').value;

            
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

            
            window.defaultPrice = defaultPrice;
            window.defaultStock = defaultStock;

            
            checkExistingVariants(selectedColors, selectedSizes);
        };
    }
}


function showModalError(message) {
    const modalErrorElement = document.getElementById('modal-variant-error');
    if (modalErrorElement) {
        modalErrorElement.innerHTML = `<div class="text-danger">• ${message}</div>`;
        modalErrorElement.style.display = 'block';
    }
}


function hideModalError() {
    const modalErrorElement = document.getElementById('modal-variant-error');
    if (modalErrorElement) {
        modalErrorElement.style.display = 'none';
    }
}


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
    
    
    validateAllVariants();
    updateSaveButtonState();
}


function updateVariantField(index, field, value) {
    if (generatedVariants[index]) {
        
        generatedVariants[index][field] = value;
        
        
        validateVariantField(index, field, value);
        validateAllVariants();
        
        
        autoSaveVariants();
        
        
    }
}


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


function loadAutoSavedVariants() {
    try {
        const saved = localStorage.getItem('auto_saved_variants');
        if (saved) {
            const data = JSON.parse(saved);
            const currentProductId = getProductIdFromPage();
            
            
            if (data.productId == currentProductId) {
                const timeDiff = Date.now() - data.timestamp;
                const hoursDiff = timeDiff / (1000 * 60 * 60);
                
                
                if (hoursDiff < 24) {
                    generatedVariants = data.variants || [];
                    renderVariantTable();
                    
                    if (generatedVariants.length > 0) {
                        showSuccessMessage(`Đã khôi phục ${generatedVariants.length} biến thể từ auto-save`);
                    }
                } else {
                    
                    localStorage.removeItem('auto_saved_variants');
                }
            }
        }
    } catch (error) {
        console.warn('Không thể load auto-save:', error);
    }
}


function testImageUpload() {
    
    
    
    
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
            
        }
    });
    
    
    
    const testVariant = {
        colorId: 1,
        sizeId: 1,
        price: 100000,
        stock: 10,
        sku: 'TEST-001',
        barcode: 'TEST001',
        images: []
    };
    
}


function checkSkuBarcodeChanges(originalVariants, createdVariants) {
    if (!originalVariants || !createdVariants) return;
    
    const changes = [];
    
    originalVariants.forEach((original, index) => {
        if (createdVariants[index]) {
            const created = createdVariants[index];
            
            
            if (original.sku !== created.sku) {
                changes.push(`Variant ${index + 1}: SKU "${original.sku}" → "${created.sku}" (trùng lặp)`);
            }
            
            
            if (original.barcode !== created.barcode) {
                changes.push(`Variant ${index + 1}: Barcode "${original.barcode}" → "${created.barcode}" (trùng lặp)`);
            }
        }
    });
    
    if (changes.length > 0) {
        const message = 'Một số SKU/Barcode đã được thay đổi do trùng lặp:\n' + changes.join('\n');
        console.warn(message);
        
        
        const alertDiv = document.createElement('div');
        alertDiv.className = 'alert alert-warning alert-dismissible fade show position-fixed';
        alertDiv.style.cssText = 'top: 20px; left: 20px; z-index: 9999; max-width: 500px;';
        alertDiv.innerHTML = `
            <i class="fas fa-exclamation-triangle me-2"></i>
            <strong>Thông báo:</strong> ${changes.length} SKU/Barcode đã được thay đổi do trùng lặp
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        `;
        document.body.appendChild(alertDiv);
        
        
        setTimeout(() => {
            if (alertDiv.parentNode) {
                alertDiv.parentNode.removeChild(alertDiv);
            }
        }, 8000);
    }
}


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
    
    
    if (errorElement) {
        errorElement.textContent = errorMessage;
        errorElement.style.display = errorMessage ? 'block' : 'none';
    }
    
    
    updateSaveButtonState();
}


function isDuplicateSKU(sku, currentIndex) {
    return generatedVariants.some((variant, index) => 
        index !== currentIndex && variant.sku === sku
    );
}


function isDuplicateBarcode(barcode, currentIndex) {
    return generatedVariants.some((variant, index) => 
        index !== currentIndex && variant.barcode === barcode
    );
}


function validateAllVariants() {
    let hasErrors = false;
    let errorMessages = [];
    
    
    generatedVariants.forEach((variant, index) => {
        
        if (!variant.sku || variant.sku.trim() === '') {
            hasErrors = true;
            errorMessages.push(`Biến thể ${index + 1}: SKU không được để trống`);
        } else if (isDuplicateSKU(variant.sku, index)) {
            hasErrors = true;
            errorMessages.push(`Biến thể ${index + 1}: SKU đã trùng lặp`);
        }
        
        
        if (!variant.price || variant.price <= 0) {
            hasErrors = true;
            errorMessages.push(`Biến thể ${index + 1}: Giá không hợp lệ`);
        }
        
        
        if (variant.stock < 0) {
            hasErrors = true;
            errorMessages.push(`Biến thể ${index + 1}: Số lượng không hợp lệ`);
        }
    });
    
    
    const advancedErrors = validateBusinessRules(generatedVariants);
    if (advancedErrors.length > 0) {
        hasErrors = true;
        errorMessages.push(...advancedErrors);
    }
    
    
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


function validateBusinessRules(variants) {
    const errors = [];
    
    if (variants.length === 0) return errors;
    
    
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
    
    
    if (variants.length > 50) {
        errors.push('Cảnh báo: Số lượng biến thể quá lớn (>50) có thể ảnh hưởng đến hiệu suất');
    }
    
    return errors;
}


function formatCurrency(amount) {
    return new Intl.NumberFormat('vi-VN', {
        style: 'currency',
        currency: 'VND'
    }).format(amount);
}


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


function removeVariant(index) {
    generatedVariants.splice(index, 1);
    renderVariantTable();
}


function uploadVariantImages(event, index) {
    
    
    
    const files = Array.from(event.target.files);
    const maxImages = 3;
    const maxSize = 5 * 1024 * 1024;

    if (!generatedVariants[index].images) {
        generatedVariants[index].images = [];
        
    }
    let currentImages = generatedVariants[index].images;

    

    
    if (currentImages.length + files.length > maxImages) {
        const errorDiv = document.getElementById(`img-error-${index}`);
        if (errorDiv) errorDiv.textContent = "Chỉ được chọn tối đa 3 ảnh!";
        event.target.value = "";
        return;
    }

    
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

    
    files.forEach((file, fileIndex) => {
        const reader = new FileReader();
        reader.onload = function (e) {
            const imageData = { 
                name: file.name, 
                size: file.size, 
                url: e.target.result 
            };
            currentImages.push(imageData);
            
            
            renderVariantTable();
        };
        reader.readAsDataURL(file);
    });

    const errorDiv = document.getElementById(`img-error-${index}`);
    if (errorDiv) errorDiv.textContent = "";
    event.target.value = "";
}


function initSaveVariants() {
    const saveBtn = document.getElementById('saveAllVariantsBtn');
    if (saveBtn) {
        saveBtn.onclick = async function () {
            
            if (!validateAllVariants()) {
                showModalError('Vui lòng sửa các lỗi trước khi lưu');
                return;
            }
            
            if (generatedVariants.length === 0) {
                showModalError('Không có biến thể nào để lưu');
                return;
            }
            
            
            const originalText = saveBtn.innerHTML;
            saveBtn.innerHTML = '<i class="fas fa-spinner fa-spin me-2"></i>Đang lưu...';
            saveBtn.disabled = true;
            
            
            showProgressBar(0, generatedVariants.length);
            
            try {
                
                const variantsToSave = generatedVariants.map(variant => ({
                    colorId: variant.colorId,
                    sizeId: variant.sizeId,
                    price: variant.price,
                    stock: variant.stock,
                    sku: variant.sku,
                    barcode: variant.barcode,
                    images: variant.images || []
                }));
                
                
                
                
                const productId = getProductIdFromPage();
                
                
                const response = await fetchWithRetry(`/api/admin/variants/bulk-create/${productId}`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(variantsToSave)
                });
                
                const result = await response.json();
                
                if (result.status === 'ok') {
                    
                    
                    
                    
                    
                    let variantsToUpload = result.data;
                    if (!Array.isArray(variantsToUpload)) {
                        if (variantsToUpload && typeof variantsToUpload === 'object') {
                            variantsToUpload = [variantsToUpload];
                        } else {
                            variantsToUpload = [];
                        }
                    }
                    
                    
                    
                    
                    checkSkuBarcodeChanges(generatedVariants, variantsToUpload);
                    
                    
                    if (variantsToUpload && variantsToUpload.length > 0) {
                        await uploadVariantsImagesToServer(variantsToUpload);
                    }
                    
                    
                    showSuccessMessage(`Đã tạo thành công ${variantsToUpload.length} biến thể!`);
                    
                    
                    resetVariantForm();
                    
                    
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
                
                saveBtn.innerHTML = originalText;
                saveBtn.disabled = false;
                
                
                hideProgressBar();
            }
        };
    }
}


function getProductIdFromPage() {
    
    const productIdInput = document.querySelector('input[name="productId"]');
    if (productIdInput) {
        return productIdInput.value;
    }
    
    
    const urlParams = new URLSearchParams(window.location.search);
    const productId = urlParams.get('id');
    if (productId) {
        return productId;
    }
    
    
    return 1; 
}


async function uploadVariantsImagesToServer(createdVariants) {
    
    
    
    if (!createdVariants || !Array.isArray(createdVariants)) {
        console.error('createdVariants không phải array:', createdVariants);
        return;
    }
    
    let processedCount = 0;
    
    for (const variant of createdVariants) {
        
        
        const originalVariant = generatedVariants.find(v => 
            v.colorId === variant.colorId && v.sizeId === variant.sizeId
        );
        
        
        
        if (originalVariant && originalVariant.images && originalVariant.images.length > 0) {
            try {
                const formData = new FormData();
                
                
                originalVariant.images.forEach((img, index) => {
                    try {
                        
                        if (!img.url || typeof img.url !== 'string') {
                            console.warn('Ảnh không hợp lệ:', img);
                            return;
                        }
                        
                        const file = dataURLtoFile(img.url, `variant_${variant.variantId}_${index}.jpg`);
                        
                        
                        if (file.size > 5 * 1024 * 1024) {
                            console.warn(`File ${file.name} quá lớn (${(file.size / 1024 / 1024).toFixed(2)}MB)`);
                            return;
                        }
                        
                        formData.append('images', file);
                        
                        
                    } catch (error) {
                        console.warn('Lỗi khi chuyển đổi ảnh:', error);
                    }
                });
                
                
                const response = await fetchWithRetry(`/api/admin/variants/${variant.variantId}/images`, {
                    method: 'POST',
                    body: formData
                });
                
                if (response.ok) {
                    
                } else {
                    console.error(`Lỗi upload ảnh cho variant ${variant.variantId}:`, await response.text());
                }
                
                processedCount++;
                updateProgressBar(processedCount, createdVariants.length);
                
            } catch (error) {
                console.error('Lỗi khi upload ảnh cho biến thể:', error);
            }
        } else {
            
            
            processedCount++;
            updateProgressBar(processedCount, createdVariants.length);
        }
    }
}


function showProgressBar(current, total) {
    const container = document.getElementById('upload-progress-container');
    const progressBar = document.getElementById('upload-progress');
    const progressText = document.getElementById('progress-text');
    
    if (container && progressBar && progressText) {
        container.style.display = 'block';
        updateProgressBar(current, total);
    }
}


function updateProgressBar(current, total) {
    const progressBar = document.getElementById('upload-progress');
    const progressText = document.getElementById('progress-text');
    
    if (progressBar && progressText) {
        const percentage = Math.round((current / total) * 100);
        progressBar.style.width = percentage + '%';
        progressText.textContent = `${percentage}% (${current}/${total})`;
    }
}


function hideProgressBar() {
    const container = document.getElementById('upload-progress-container');
    if (container) {
        container.style.display = 'none';
    }
}


async function fetchWithRetry(url, options, maxRetries = 3) {
    for (let i = 0; i < maxRetries; i++) {
        try {
            const response = await fetch(url, options);
            if (response.ok) {
                return response;
            }
            
            
            const errorText = await response.text();
            throw new Error(`HTTP ${response.status}: ${errorText}`);
            
        } catch (error) {
            console.warn(`Attempt ${i + 1} failed:`, error.message);
            
            if (i === maxRetries - 1) {
                throw error; 
            }
            
            
            const delay = Math.pow(2, i) * 1000; 
            await new Promise(resolve => setTimeout(resolve, delay));
        }
    }
}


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


function showSuccessMessage(message) {
    const successDiv = document.createElement('div');
    successDiv.className = 'alert alert-success alert-dismissible fade show position-fixed';
    successDiv.style.cssText = 'top: 20px; right: 20px; z-index: 9999; min-width: 300px;';
    successDiv.innerHTML = `
        <i class="fas fa-check-circle me-2"></i>${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    `;
    document.body.appendChild(successDiv);
    
    
    setTimeout(() => {
        if (successDiv.parentNode) {
            successDiv.parentNode.removeChild(successDiv);
        }
    }, 5000);
}


function resetVariantForm() {
    generatedVariants = [];
    renderVariantTable();
    
    
    document.querySelectorAll('#colorCheckboxGroup input[type="checkbox"]').forEach(cb => cb.checked = false);
    document.querySelectorAll('#sizeCheckboxGroup input[type="checkbox"]').forEach(cb => cb.checked = false);
    
    
    document.getElementById('defaultPrice').value = '100000';
    document.getElementById('defaultStock').value = '10';
    
    
    const container = document.getElementById('variantTableContainer');
    if (container) container.style.display = 'none';
}


function initKeyboardShortcuts() {
    document.addEventListener('keydown', function(e) {
        
        const modal = document.getElementById('autoVariantModal');
        if (!modal || !modal.classList.contains('show')) return;
        
        
        if (e.ctrlKey && e.key === 'Enter') {
            e.preventDefault();
            const saveBtn = document.getElementById('saveAllVariantsBtn');
            if (saveBtn && !saveBtn.disabled) {
                saveBtn.click();
            }
        }
        
        
        if (e.ctrlKey && e.key === 'g') {
            e.preventDefault();
            const generateBtn = document.getElementById('generateVariantsBtn');
            if (generateBtn) {
                generateBtn.click();
            }
        }
        
        
        if (e.ctrlKey && e.key === 'a') {
            e.preventDefault();
            document.querySelectorAll('#colorCheckboxGroup input[type="checkbox"]').forEach(cb => cb.checked = true);
        }
        
        
        if (e.ctrlKey && e.key === 's') {
            e.preventDefault();
            document.querySelectorAll('#sizeCheckboxGroup input[type="checkbox"]').forEach(cb => cb.checked = true);
        }
        
        
        if (e.key === 'Escape') {
            e.preventDefault();
            const closeBtn = modal.querySelector('.btn-close');
            if (closeBtn) closeBtn.click();
        }
    });
}


function initHotkeys() {
    
    const generateBtn = document.getElementById('generateVariantsBtn');
    if (generateBtn) {
        generateBtn.title = 'Tạo biến thể (Ctrl+G)';
    }
    
    const saveBtn = document.getElementById('saveAllVariantsBtn');
    if (saveBtn) {
        saveBtn.title = 'Lưu tất cả (Ctrl+Enter)';
    }
    
    
    document.querySelectorAll('#colorCheckboxGroup, #sizeCheckboxGroup').forEach(group => {
        const label = group.previousElementSibling;
        if (label) {
            label.innerHTML += ' <small class="text-muted">(Ctrl+A: Chọn tất cả)</small>';
        }
    });
    
    
    addTemplateButtons();
}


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
    
    
    const modalBody = document.querySelector('#autoVariantModal .modal-body');
    if (modalBody) {
        modalBody.appendChild(templateContainer);
        loadTemplates();
    }
}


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
    
    
    const templates = JSON.parse(localStorage.getItem('variant_templates') || '[]');
    templates.push(template);
    localStorage.setItem('variant_templates', JSON.stringify(templates));
    
    showSuccessMessage(`Template "${templateName}" đã được lưu!`);
    loadTemplates();
}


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


function loadTemplate(templateName) {
    const templates = JSON.parse(localStorage.getItem('variant_templates') || '[]');
    const template = templates.find(t => t.name === templateName);
    
    if (!template) return;
    
    
    document.querySelectorAll('#colorCheckboxGroup input[type="checkbox"]').forEach(cb => {
        cb.checked = template.colors.includes(parseInt(cb.value));
    });
    
    
    document.querySelectorAll('#sizeCheckboxGroup input[type="checkbox"]').forEach(cb => {
        cb.checked = template.sizes.includes(parseInt(cb.value));
    });
    
    
    document.getElementById('defaultPrice').value = template.defaultPrice;
    document.getElementById('defaultStock').value = template.defaultStock;
    
    showSuccessMessage(`Template "${templateName}" đã được load!`);
}


document.addEventListener('DOMContentLoaded', function() {
    getAllAttribute();
    initVariantGeneration();
    initSaveVariants();
    initKeyboardShortcuts();
    initHotkeys();
    
    
    setTimeout(() => {
        loadAutoSavedVariants();
    }, 1000);
}); 