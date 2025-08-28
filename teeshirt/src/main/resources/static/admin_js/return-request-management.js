


let currentReturnRequestId = null;
let currentPage = 0;
const pageSize = 10;


document.addEventListener('DOMContentLoaded', function() {
    
    
    
    loadReturnRequests();
    
    
    setupEventListeners();
});


function setupEventListeners() {
    
    document.getElementById('confirmApproveBtn')?.addEventListener('click', function() {
        approveReturnRequest();
    });
    
    
    document.getElementById('confirmRejectBtn')?.addEventListener('click', function() {
        rejectReturnRequest();
    });
    
    
    document.getElementById('confirmCompleteBtn')?.addEventListener('click', function() {
        completeReturnRequest();
    });
    
    
    document.getElementById('rejectionReason')?.addEventListener('change', function() {
        const customGroup = document.getElementById('customRejectionReasonGroup');
        if (this.value === 'Khác') {
            customGroup.style.display = 'block';
        } else {
            customGroup.style.display = 'none';
        }
    });
}


async function loadReturnRequests() {
    try {
        showLoadingState();
        
        const response = await fetch(`/api/admin/return-requests?page=${currentPage}&size=${pageSize}`);
        const data = await response.json();
        
        if (data.status === 'ok') {
            displayReturnRequests(data.data);
            updateStatistics(data.data);
        } else {
            showError('Lỗi khi tải danh sách yêu cầu hoàn trả: ' + data.message);
        }
    } catch (error) {
        console.error('Error loading return requests:', error);
        showError('Có lỗi xảy ra khi tải dữ liệu');
    }
}


function displayReturnRequests(data) {
    const tableBody = document.getElementById('returnRequestsTableBody');
    
    if (!data.content || data.content.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="7" class="text-center py-4 text-muted">
                    <i class="fas fa-inbox fa-2x mb-3 d-block"></i>
                    <p>Chưa có yêu cầu hoàn trả nào</p>
                </td>
            </tr>
        `;
        return;
    }
    
    const rows = data.content.map(request => createReturnRequestRow(request));
    tableBody.innerHTML = rows.join('');
    
    
    setupPagination(data);
}


function createReturnRequestRow(request) {
    const statusBadge = getStatusBadge(request.returnStatus);
    const actionButtons = getActionButtons(request);
    
    return `
        <tr>
            <td>
                <span class="fw-bold text-primary">#${request.returnId}</span>
            </td>
            <td>
                <div>
                    <div class="fw-semibold">${request.customerName || 'N/A'}</div>
                    <small class="text-muted">${request.customerPhone || 'N/A'}</small>
                </div>
            </td>
            <td>
                <span class="badge bg-secondary">#${request.orderId}</span>
            </td>
            <td>
                <div class="small">
                    <div>${request.productCount || 0} sản phẩm</div>
                    <div class="text-muted">${request.totalAmount ? formatCurrency(request.totalAmount) + 'đ' : 'N/A'}</div>
                </div>
            </td>
            <td>${statusBadge}</td>
            <td>
                <div class="small">
                    <div>${formatDate(request.requestDate)}</div>
                    <div class="text-muted">${formatTime(request.requestDate)}</div>
                </div>
            </td>
            <td>${actionButtons}</td>
        </tr>
    `;
}


function getStatusBadge(status) {
    const statusMap = {
        'pending': { class: 'status-pending', text: 'Chờ duyệt', icon: 'fas fa-clock' },
        'approved': { class: 'status-approved', text: 'Đã duyệt', icon: 'fas fa-check-circle' },
        'completed': { class: 'status-completed', text: 'Hoàn tất', icon: 'fas fa-check-double' },
        'rejected': { class: 'status-rejected', text: 'Từ chối', icon: 'fas fa-times-circle' },
        'canceled': { class: 'status-canceled', text: 'Đã hủy', icon: 'fas fa-ban' }
    };
    
    const statusInfo = statusMap[status] || { class: 'status-pending', text: status, icon: 'fas fa-question-circle' };
    
    return `<span class="badge ${statusInfo.class} status-badge">
        <i class="${statusInfo.icon} me-1"></i>${statusInfo.text}
    </span>`;
}


function getActionButtons(request) {
    let buttons = [];
    
    
    buttons.push(`
        <button class="btn btn-view btn-action" onclick="viewReturnRequestDetail(${request.returnId})" title="Xem chi tiết">
            <i class="fas fa-eye"></i>
        </button>
    `);
    
    
    if (request.returnStatus === 'pending') {
        buttons.push(`
            <button class="btn btn-approve btn-action" onclick="showApproveModal(${request.returnId})" title="Duyệt yêu cầu">
                <i class="fas fa-check"></i>
            </button>
            <button class="btn btn-reject btn-action" onclick="showRejectModal(${request.returnId})" title="Từ chối yêu cầu">
                <i class="fas fa-times"></i>
            </button>
        `);
    } else if (request.returnStatus === 'approved') {
        buttons.push(`
            <button class="btn btn-complete btn-action" onclick="showCompleteModal(${request.returnId})" title="Hoàn tất">
                <i class="fas fa-check-double"></i>
            </button>
        `);
    }
    
    return buttons.join('');
}


function setupPagination(data) {
    const pagination = document.getElementById('returnRequestsPagination');
    
    if (data.totalPages <= 1) {
        pagination.innerHTML = '';
        return;
    }
    
    let paginationHTML = '';
    
    
    if (data.first) {
        paginationHTML += '<li class="page-item disabled"><span class="page-link">Trước</span></li>';
    } else {
        paginationHTML += `<li class="page-item"><a class="page-link" href="#" onclick="goToPage(${currentPage - 1})">Trước</a></li>`;
    }
    
    
    for (let i = 0; i < data.totalPages; i++) {
        if (i === data.number) {
            paginationHTML += `<li class="page-item active"><span class="page-link">${i + 1}</span></li>`;
        } else {
            paginationHTML += `<li class="page-item"><a class="page-link" href="#" onclick="goToPage(${i})">${i + 1}</a></li>`;
        }
    }
    
    
    if (data.last) {
        paginationHTML += '<li class="page-item disabled"><span class="page-link">Sau</span></li>';
    } else {
        paginationHTML += `<li class="page-item"><a class="page-link" href="#" onclick="goToPage(${currentPage + 1})">Sau</a></li>`;
    }
    
    pagination.innerHTML = paginationHTML;
}


function goToPage(page) {
    currentPage = page;
    loadReturnRequests();
}


function updateStatistics(data) {
    const totalCount = data.totalElements || 0;
    const pendingCount = data.content?.filter(r => r.returnStatus === 'pending').length || 0;
    const approvedCount = data.content?.filter(r => r.returnStatus === 'approved').length || 0;
    const completedCount = data.content?.filter(r => r.returnStatus === 'completed').length || 0;
    const rejectedCount = data.content?.filter(r => r.returnStatus === 'rejected').length || 0;
    const canceledCount = data.content?.filter(r => r.returnStatus === 'canceled').length || 0;
    
    document.getElementById('totalCount').textContent = totalCount;
    document.getElementById('pendingCount').textContent = pendingCount;
    document.getElementById('approvedCount').textContent = approvedCount;
    document.getElementById('completedCount').textContent = completedCount;
    document.getElementById('rejectedCount').textContent = rejectedCount;
    document.getElementById('canceledCount').textContent = canceledCount;
}


function openAdminImageModal(imagePath) {
    const modal = document.createElement('div');
    modal.className = 'modal fade';
    modal.innerHTML = `
        <div class="modal-dialog modal-lg modal-dialog-centered">
            <div class="modal-content">
                <div class="modal-header">
                    <h5 class="modal-title">Xem hình ảnh sản phẩm lỗi</h5>
                    <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                </div>
                <div class="modal-body text-center">
                    <img src="${imagePath}" alt="Hình ảnh sản phẩm lỗi" class="img-fluid" style="max-height: 70vh;">
                </div>
            </div>
        </div>
    `;
    document.body.appendChild(modal);
    const bsModal = new bootstrap.Modal(modal);
    bsModal.show();
    modal.addEventListener('hidden.bs.modal', function() {
        document.body.removeChild(modal);
    });
}

async function viewReturnRequestDetail(returnId) {
    try {
        currentReturnRequestId = returnId;
        
        const response = await fetch(`/api/admin/return-requests/${returnId}`);
        const data = await response.json();
        
        if (data.status === 'ok') {
            displayReturnRequestDetail(data.data);
            const modal = new bootstrap.Modal(document.getElementById('returnRequestDetailModal'));
            modal.show();
        } else {
            showError('Lỗi khi tải chi tiết: ' + data.message);
        }
    } catch (error) {
        console.error('Error loading return request detail:', error);
        showError('Có lỗi xảy ra khi tải chi tiết');
    }
}


function displayReturnRequestDetail(request) {
    const content = document.getElementById('returnRequestDetailContent');
    const footer = document.getElementById('returnRequestDetailFooter');
    
    
    document.getElementById('returnRequestDetailModalLabel').textContent = 
        `Chi tiết yêu cầu hoàn trả #${request.returnId}`;
    
    
    content.innerHTML = generateReturnRequestDetailHTML(request);
    
    
    footer.innerHTML = generateActionButtonsHTML(request);
}


function generateReturnRequestDetailHTML(request) {
    return `
        <div class="row">
            <!-- Customer Information -->
            <div class="col-md-6">
                <div class="return-request-info">
                    <h6><i class="fas fa-user me-2"></i>Thông tin khách hàng</h6>
                    <div class="row">
                        <div class="col-6">
                            <small class="text-muted">Tên:</small>
                            <div class="fw-semibold">${request.customerName || 'N/A'}</div>
                        </div>
                        <div class="col-6">
                            <small class="text-muted">SĐT:</small>
                            <div class="fw-semibold">${request.customerPhone || 'N/A'}</div>
                        </div>
                    </div>
                    <div class="row mt-2">
                        <div class="col-12">
                            <small class="text-muted">Email:</small>
                            <div class="fw-semibold">${request.customerEmail || 'N/A'}</div>
                        </div>
                    </div>
                </div>
                
                <div class="return-request-info">
                    <h6><i class="fas fa-shopping-cart me-2"></i>Thông tin đơn hàng</h6>
                    <div class="row">
                        <div class="col-6">
                            <small class="text-muted">Mã đơn hàng:</small>
                            <div class="fw-semibold">#${request.orderId}</div>
                        </div>
                        <div class="col-6">
                            <small class="text-muted">Ngày đặt:</small>
                            <div class="fw-semibold">${formatDate(request.orderDate)}</div>
                        </div>
                    </div>
                    <div class="row mt-2">
                        <div class="col-6">
                            <small class="text-muted">Tổng tiền:</small>
                            <div class="fw-semibold text-success">${formatCurrency(request.orderTotal)}đ</div>
                        </div>
                        <div class="col-6">
                            <small class="text-muted">Trạng thái:</small>
                            <div>${getStatusBadge(request.orderStatus)}</div>
                        </div>
                    </div>
                </div>
            </div>
            
            <!-- Return Request Information -->
            <div class="col-md-6">
                <div class="return-request-info">
                    <h6><i class="fas fa-undo me-2"></i>Thông tin yêu cầu hoàn trả</h6>
                    <div class="row">
                        <div class="col-6">
                            <small class="text-muted">Trạng thái:</small>
                            <div>${getStatusBadge(request.returnStatus)}</div>
                        </div>
                        <div class="col-6">
                            <small class="text-muted">Ngày yêu cầu:</small>
                            <div class="fw-semibold">${formatDate(request.requestDate)}</div>
                        </div>
                    </div>
                    <div class="row mt-2">
                        <div class="col-12">
                            <small class="text-muted">Lý do hoàn trả:</small>
                            <div class="fw-semibold">${request.returnReason || 'N/A'}</div>
                        </div>
                    </div>
                    <div class="row mt-2">
                        <div class="col-12">
                            <small class="text-muted">Ghi chú khách hàng:</small>
                            <div class="fw-semibold">${request.returnNote || 'N/A'}</div>
                        </div>
                    </div>
                </div>
                
                <div class="return-request-info">
                    <h6><i class="fas fa-money-bill-wave me-2"></i>Thông tin hoàn tiền</h6>
                    <div class="row">
                        <div class="col-6">
                            <small class="text-muted">Số tiền hoàn trả:</small>
                            <div class="fw-semibold text-success">${formatCurrency(request.refundAmount)}đ</div>
                        </div>
                        <div class="col-6">
                            <small class="text-muted">Loại hoàn trả:</small>
                            <div class="fw-semibold">${request.returnType || 'N/A'}</div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
        
        <!-- Return Items -->
        <div class="mt-4">
            <h6><i class="fas fa-box me-2"></i>Sản phẩm hoàn trả</h6>
            <div class="table-responsive">
                <table class="table table-sm">
                    <thead class="table-light">
                        <tr>
                            <th>Sản phẩm</th>
                            <th>SKU</th>
                            <th>Số lượng</th>
                            <th>Tình trạng</th>
                            <th>Lý do</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${generateReturnItemsHTML(request.returnItems || [])}
                    </tbody>
                </table>
            </div>
        </div>
        
        <!-- Return Images -->
        ${request.returnImages ? `
        <div class="mt-4">
            <h6><i class="fas fa-images me-2"></i>Hình ảnh sản phẩm lỗi</h6>
            <div class="return-images-container">
                <div class="d-flex gap-2 flex-wrap">
                    ${request.returnImages.split(',').map(imagePath => `
                        <div class="return-image-container">
                            <img src="${imagePath.trim()}" 
                                 alt="Hình ảnh sản phẩm lỗi" 
                                 class="return-image rounded border" 
                                 style="width: 120px; height: 120px; object-fit: cover; cursor: pointer;"
                                 onclick="openAdminImageModal('${imagePath.trim()}')"
                                 title="Click để xem ảnh lớn">
                        </div>
                    `).join('')}
                </div>
            </div>
        </div>
        ` : ''}
        
        <!-- Admin Notes -->
        ${request.adminNote ? `
        <div class="mt-4">
            <h6><i class="fas fa-comment-dots me-2"></i>Ghi chú admin</h6>
            <div class="alert alert-info">
                ${request.adminNote}
            </div>
        </div>
        ` : ''}
        
        <!-- Rejection Reason -->
        ${request.rejectionReason ? `
        <div class="mt-4">
            <h6><i class="fas fa-times-circle me-2"></i>Lý do từ chối</h6>
            <div class="alert alert-danger">
                ${request.rejectionReason}
            </div>
        </div>
        ` : ''}
    `;
}


function generateReturnItemsHTML(items) {
    if (!items || items.length === 0) {
        return `
            <tr>
                <td colspan="5" class="text-center text-muted">Không có sản phẩm nào</td>
            </tr>
        `;
    }
    
    return items.map(item => `
        <tr>
            <td>
                <div class="d-flex align-items-center">
                    <img src="${item.images?.[0] || '/images/no-image.png'}" 
                         alt="Product" class="me-2" width="40" height="40" style="object-fit: cover;">
                    <div>
                        <div class="fw-semibold">${item.productName || 'N/A'}</div>
                        <small class="text-muted">${item.variantName || 'N/A'}</small>
                    </div>
                </div>
            </td>
            <td>
                <span class="badge bg-secondary">${item.sku || 'N/A'}</span>
            </td>
            <td>
                <span class="badge bg-primary">${item.returnQuantity}</span>
            </td>
            <td>
                <span class="badge bg-light text-dark">${item.productCondition || 'N/A'}</span>
            </td>
            <td>
                <small class="text-muted">${item.itemReturnReason || 'N/A'}</small>
            </td>
        </tr>
    `).join('');
}


function generateActionButtonsHTML(request) {
    let buttons = [];
    
    
    if (request.returnStatus === 'pending') {
        buttons.push(`
            <button class="btn btn-success me-2" onclick="showApproveModal(${request.returnId})">
                <i class="fas fa-check me-1"></i>Duyệt yêu cầu
            </button>
            <button class="btn btn-danger me-2" onclick="showRejectModal(${request.returnId})">
                <i class="fas fa-times me-1"></i>Từ chối yêu cầu
            </button>
        `);
    } else if (request.returnStatus === 'approved') {
        buttons.push(`
            <button class="btn btn-info me-2" onclick="showCompleteModal(${request.returnId})">
                <i class="fas fa-check-double me-1"></i>Hoàn tất
            </button>
        `);
    }
    
    
    buttons.push(`
        <button class="btn btn-secondary" data-bs-dismiss="modal">
            <i class="fas fa-times me-1"></i>Đóng
        </button>
    `);
    
    return buttons.join('');
}


function showApproveModal(returnId) {
    currentReturnRequestId = returnId;
    document.getElementById('approveAdminNote').value = '';
    const modal = new bootstrap.Modal(document.getElementById('approveReturnModal'));
    modal.show();
}


function showRejectModal(returnId) {
    currentReturnRequestId = returnId;
    document.getElementById('rejectionReason').value = '';
    document.getElementById('customRejectionReason').value = '';
    document.getElementById('rejectAdminNote').value = '';
    document.getElementById('customRejectionReasonGroup').style.display = 'none';
    const modal = new bootstrap.Modal(document.getElementById('rejectReturnModal'));
    modal.show();
}


function showCompleteModal(returnId) {
    currentReturnRequestId = returnId;
    document.getElementById('completeAdminNote').value = '';
    const modal = new bootstrap.Modal(document.getElementById('completeReturnModal'));
    modal.show();
}


async function approveReturnRequest() {
    try {
        const adminNote = document.getElementById('approveAdminNote').value;
        
        const response = await fetch(`/api/admin/return-requests/${currentReturnRequestId}/approve`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ adminNote })
        });
        
        const data = await response.json();
        
        if (data.status === 'ok') {
            showSuccess('Duyệt yêu cầu hoàn trả thành công');
            bootstrap.Modal.getInstance(document.getElementById('approveReturnModal')).hide();
            loadReturnRequests();
        } else {
            showError('Lỗi: ' + data.message);
        }
    } catch (error) {
        console.error('Error approving return request:', error);
        showError('Có lỗi xảy ra khi duyệt yêu cầu');
    }
}


async function rejectReturnRequest() {
    try {
        const rejectionReason = document.getElementById('rejectionReason').value;
        const customReason = document.getElementById('customRejectionReason').value;
        const adminNote = document.getElementById('rejectAdminNote').value;
        
        if (!rejectionReason) {
            showError('Vui lòng chọn lý do từ chối');
            return;
        }
        
        if (rejectionReason === 'Khác' && !customReason.trim()) {
            showError('Vui lòng nhập lý do từ chối');
            return;
        }
        
        const finalReason = rejectionReason === 'Khác' ? customReason : rejectionReason;
        
        const response = await fetch(`/api/admin/return-requests/${currentReturnRequestId}/reject`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ 
                rejectionReason: finalReason,
                adminNote 
            })
        });
        
        const data = await response.json();
        
        if (data.status === 'ok') {
            showSuccess('Từ chối yêu cầu hoàn trả thành công');
            bootstrap.Modal.getInstance(document.getElementById('rejectReturnModal')).hide();
            loadReturnRequests();
        } else {
            showError('Lỗi: ' + data.message);
        }
    } catch (error) {
        console.error('Error rejecting return request:', error);
        showError('Có lỗi xảy ra khi từ chối yêu cầu');
    }
}


async function completeReturnRequest() {
    try {
        const adminNote = document.getElementById('completeAdminNote').value;
        
        const response = await fetch(`/api/admin/return-requests/${currentReturnRequestId}/complete`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ adminNote })
        });
        
        const data = await response.json();
        
        if (data.status === 'ok') {
            showSuccess('Hoàn tất yêu cầu hoàn trả thành công');
            bootstrap.Modal.getInstance(document.getElementById('completeReturnModal')).hide();
            loadReturnRequests();
        } else {
            showError('Lỗi: ' + data.message);
        }
    } catch (error) {
        console.error('Error completing return request:', error);
        showError('Có lỗi xảy ra khi hoàn tất yêu cầu');
    }
}


function refreshReturnRequests() {
    currentPage = 0;
    loadReturnRequests();
}


function formatCurrency(amount) {
    if (!amount) return '0';
    return new Intl.NumberFormat('vi-VN').format(amount);
}

function formatDate(dateString) {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('vi-VN');
}

function formatTime(dateString) {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
}

function showLoadingState() {
    const tableBody = document.getElementById('returnRequestsTableBody');
    tableBody.innerHTML = `
        <tr>
            <td colspan="7" class="text-center py-4">
                <div class="spinner-border text-primary" role="status">
                    <span class="visually-hidden">Loading...</span>
                </div>
                <p class="mt-2 text-muted">Đang tải dữ liệu...</p>
            </td>
        </tr>
    `;
}

function showSuccess(message) {
    
    alert('Thành công: ' + message);
}

function showError(message) {
    
    alert('Lỗi: ' + message);
}
