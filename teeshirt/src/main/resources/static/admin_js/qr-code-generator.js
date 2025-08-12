class QRCodeGenerator {
    
    /**
     * Tạo QR code cho một biến thể
     */
    static async generateQRCodeForVariant(variantId) {
        try {
            const response = await fetch(`/api/qrcode/variant/${variantId}`);
            if (response.ok) {
                const blob = await response.blob();
                return URL.createObjectURL(blob);
            } else {
                throw new Error('Không thể tạo QR code');
            }
        } catch (error) {
            console.error('Lỗi tạo QR code:', error);
            throw error;
        }
    }

    /**
     * Tạo QR codes cho nhiều biến thể
     */
    static async generateQRCodesForVariants(variantIds) {
        try {
            const response = await fetch('/api/qrcode/variants/batch', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(variantIds)
            });
            
            if (response.ok) {
                return await response.json();
            } else {
                throw new Error('Không thể tạo QR codes');
            }
        } catch (error) {
            console.error('Lỗi tạo QR codes:', error);
            throw error;
        }
    }

    /**
     * Hiển thị QR code trong modal
     */
    static async showQRCodeModal(variantId, variantName) {
        try {
            const qrCodeUrl = await this.generateQRCodeForVariant(variantId);
            
            // Tạo modal HTML
            const modalHtml = `
                <div class="modal fade" id="qrCodeModal" tabindex="-1" aria-labelledby="qrCodeModalLabel" aria-hidden="true">
                    <div class="modal-dialog modal-dialog-centered">
                        <div class="modal-content">
                            <div class="modal-header">
                                <h5 class="modal-title" id="qrCodeModalLabel">QR Code - ${variantName}</h5>
                                <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
                            </div>
                            <div class="modal-body text-center">
                                <img src="${qrCodeUrl}" alt="QR Code" class="img-fluid" style="max-width: 300px;">
                                <div class="mt-3">
                                    <button class="btn btn-primary" onclick="QRCodeGenerator.downloadQRCode('${qrCodeUrl}', '${variantName}')">
                                        <i class="fas fa-download"></i> Tải xuống
                                    </button>
                                    <button class="btn btn-secondary" onclick="QRCodeGenerator.printQRCode('${qrCodeUrl}')">
                                        <i class="fas fa-print"></i> In
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            `;
            
            // Xóa modal cũ nếu có
            const existingModal = document.getElementById('qrCodeModal');
            if (existingModal) {
                existingModal.remove();
            }
            
            // Thêm modal mới vào body
            document.body.insertAdjacentHTML('beforeend', modalHtml);
            
            // Hiển thị modal
            const modal = new bootstrap.Modal(document.getElementById('qrCodeModal'));
            modal.show();
            
        } catch (error) {
            console.error('Lỗi hiển thị QR code:', error);
            this.showError('Không thể tạo QR code. Vui lòng thử lại.');
        }
    }

    /**
     * Tải xuống QR code
     */
    static downloadQRCode(qrCodeUrl, variantName) {
        const link = document.createElement('a');
        link.href = qrCodeUrl;
        link.download = `qr-code-${variantName}-${Date.now()}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }

    /**
     * In QR code
     */
    static printQRCode(qrCodeUrl) {
        const printWindow = window.open('', '_blank');
        printWindow.document.write(`
            <html>
                <head>
                    <title>In QR Code</title>
                    <style>
                        body { 
                            margin: 0; 
                            padding: 20px; 
                            text-align: center; 
                            font-family: Arial, sans-serif;
                        }
                        img { 
                            max-width: 100%; 
                            height: auto; 
                        }
                        @media print {
                            body { margin: 0; }
                        }
                    </style>
                </head>
                <body>
                    <img src="${qrCodeUrl}" alt="QR Code">
                    <script>window.print();</script>
                </body>
            </html>
        `);
        printWindow.document.close();
    }

    /**
     * Tạo QR code cho tất cả biến thể của sản phẩm
     */
    static async generateQRCodesForProduct(productId) {
        try {
            // Lấy danh sách biến thể của sản phẩm
            const response = await fetch(`/api/products/${productId}/variants`);
            if (!response.ok) {
                throw new Error('Không thể lấy danh sách biến thể');
            }
            
            const variants = await response.json();
            const variantIds = variants.map(variant => variant.variantId);
            
            // Tạo QR codes cho tất cả biến thể
            const qrCodes = await this.generateQRCodesForVariants(variantIds);
            
            // Hiển thị kết quả
            this.showBatchQRCodeResult(qrCodes, variants);
            
        } catch (error) {
            console.error('Lỗi tạo QR codes cho sản phẩm:', error);
            this.showError('Không thể tạo QR codes. Vui lòng thử lại.');
        }
    }

    /**
     * Hiển thị kết quả QR codes hàng loạt
     */
    static showBatchQRCodeResult(qrCodes, variants) {
        const modalHtml = `
            <div class="modal fade" id="batchQRCodeModal" tabindex="-1" aria-labelledby="batchQRCodeModalLabel" aria-hidden="true">
                <div class="modal-dialog modal-xl">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h5 class="modal-title" id="batchQRCodeModalLabel">QR Codes - Tất cả biến thể</h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
                        </div>
                        <div class="modal-body">
                            <div class="row" id="qrCodesContainer">
                                ${variants.map((variant, index) => `
                                    <div class="col-md-4 mb-3">
                                        <div class="card">
                                            <div class="card-body text-center">
                                                <img src="${qrCodes[index].qrCodeUrl}" alt="QR Code" class="img-fluid" style="max-width: 200px;">
                                                <h6 class="mt-2">${variant.sku}</h6>
                                                <p class="text-muted small">${variant.color.name} - ${variant.size.name}</p>
                                                <button class="btn btn-sm btn-primary" onclick="QRCodeGenerator.downloadQRCode('${qrCodes[index].qrCodeUrl}', '${variant.sku}')">
                                                    <i class="fas fa-download"></i>
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                `).join('')}
                            </div>
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Đóng</button>
                            <button type="button" class="btn btn-primary" onclick="QRCodeGenerator.downloadAllQRCodes(${JSON.stringify(qrCodes)})">
                                <i class="fas fa-download"></i> Tải xuống tất cả
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        // Xóa modal cũ nếu có
        const existingModal = document.getElementById('batchQRCodeModal');
        if (existingModal) {
            existingModal.remove();
        }
        
        // Thêm modal mới vào body
        document.body.insertAdjacentHTML('beforeend', modalHtml);
        
        // Hiển thị modal
        const modal = new bootstrap.Modal(document.getElementById('batchQRCodeModal'));
        modal.show();
    }

    /**
     * Tải xuống tất cả QR codes
     */
    static async downloadAllQRCodes(qrCodes) {
        try {
            const zip = new JSZip();
            
            for (let i = 0; i < qrCodes.length; i++) {
                const response = await fetch(qrCodes[i].qrCodeUrl);
                const blob = await response.blob();
                zip.file(`qr-code-${i + 1}.png`, blob);
            }
            
            const zipBlob = await zip.generateAsync({ type: 'blob' });
            const link = document.createElement('a');
            link.href = URL.createObjectURL(zipBlob);
            link.download = `qr-codes-${Date.now()}.zip`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            
        } catch (error) {
            console.error('Lỗi tải xuống tất cả QR codes:', error);
            this.showError('Không thể tải xuống tất cả QR codes.');
        }
    }

    /**
     * Hiển thị thông báo lỗi
     */
    static showError(message) {
        // Sử dụng Toast hoặc Alert để hiển thị lỗi
        if (typeof Toast !== 'undefined') {
            Toast.fire({
                icon: 'error',
                title: 'Lỗi',
                text: message
            });
        } else {
            alert(message);
        }
    }

    /**
     * Thêm nút QR code vào bảng sản phẩm
     */
    static addQRCodeButtonsToTable() {
        const table = document.querySelector('#productTable');
        if (!table) return;
        
        // Thêm cột QR Code nếu chưa có
        const headerRow = table.querySelector('thead tr');
        if (headerRow && !headerRow.querySelector('.qr-code-column')) {
            const th = document.createElement('th');
            th.className = 'qr-code-column';
            th.textContent = 'QR Code';
            headerRow.appendChild(th);
        }
        
        // Thêm nút QR code cho mỗi hàng
        const rows = table.querySelectorAll('tbody tr');
        rows.forEach(row => {
            if (!row.querySelector('.qr-code-btn')) {
                const variantId = row.getAttribute('data-variant-id');
                const variantName = row.querySelector('.variant-name')?.textContent || 'Variant';
                
                const td = document.createElement('td');
                td.innerHTML = `
                    <button class="btn btn-sm btn-outline-primary qr-code-btn" 
                            onclick="QRCodeGenerator.showQRCodeModal('${variantId}', '${variantName}')"
                            title="Tạo QR Code">
                        <i class="fas fa-qrcode"></i>
                    </button>
                `;
                row.appendChild(td);
            }
        });
    }

    /**
     * Khởi tạo QR code generator
     */
    static init() {
        // Thêm event listeners
        document.addEventListener('DOMContentLoaded', function() {
            // Thêm nút QR code vào bảng sản phẩm
            QRCodeGenerator.addQRCodeButtonsToTable();
            
            // Thêm nút tạo QR code cho tất cả biến thể
            const productActions = document.querySelector('.product-actions');
            if (productActions) {
                const qrCodeBtn = document.createElement('button');
                qrCodeBtn.className = 'btn btn-success';
                qrCodeBtn.innerHTML = '<i class="fas fa-qrcode"></i> Tạo QR Codes';
                qrCodeBtn.onclick = () => {
                    const productId = document.querySelector('[data-product-id]')?.getAttribute('data-product-id');
                    if (productId) {
                        QRCodeGenerator.generateQRCodesForProduct(productId);
                    }
                };
                productActions.appendChild(qrCodeBtn);
            }
        });
    }
}

// Khởi tạo khi trang được load
QRCodeGenerator.init();