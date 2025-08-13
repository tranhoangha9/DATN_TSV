// ====== GLOBAL SCOPE: Đặt ở đầu file, ngoài cùng ======

// Hàm mapping trạng thái đơn hàng sang tiếng Việt
function getOrderStatusVN(status) {
    const map = {
        'pending': 'Chờ xác nhận',
        'confirmed': 'Đã xác nhận',
        'preparing': 'Đang chuẩn bị hàng',
        'shipping': 'Đang giao hàng',
        'delivered': 'Đã giao hàng',
        'delivery_failed': 'Giao hàng thất bại',
        'return_requested': 'Yêu cầu hoàn trả',
        'returned': 'Đã hoàn trả',
        'cancelled': 'Đã huỷ',
        // Thêm mapping cho các trạng thái có thể có từ backend
        'PREPARING': 'Đang chuẩn bị hàng',
        'CONFIRMED': 'Đã xác nhận',
        'PENDING': 'Chờ xác nhận',
        'SHIPPING': 'Đang giao hàng',
        'DELIVERED': 'Đã giao hàng',
        'CANCELLED': 'Đã huỷ'
    };
    return map[status] || status;
}

// Hàm lấy màu badge cho trạng thái
function getStatusColor(status) {
    switch (status) {
        case 'pending': return 'warning';
        case 'preparing': return 'info';
        case 'confirmed': return 'success';
        case 'shipping': return 'primary';
        case 'delivered': return 'success';
        case 'delivery_failed': return 'danger';
        case 'return_requested': return 'warning';
        case 'returned': return 'secondary';
        case 'cancelled': return 'danger';
        default: return 'secondary';
    }
}

// Hàm formatCurrency dùng chung cho toàn file (đặt ngoài cùng, trước updateReturnTotal)
function formatCurrency(amount) {
    return new Intl.NumberFormat('vi-VN').format(amount);
}

function updateReturnTotal(containerId) {
    let total = 0;
    document.querySelectorAll('#returnModal .product-return-item').forEach(itemDiv => {
        const checkbox = itemDiv.querySelector('.return-product-checkbox');
        if (checkbox && checkbox.checked) {
            const price = parseFloat(itemDiv.getAttribute('data-price')) || 0;
            const qtyInput = itemDiv.querySelector('.return-quantity-input');
            const qty = qtyInput ? parseInt(qtyInput.value) : 1;
            total += price * qty;
        }
    });
    const totalRefundEl = document.getElementById(containerId);
    if (totalRefundEl) totalRefundEl.textContent = formatCurrency(total) + 'đ';
}

// Function kiểm tra xem đơn hàng có thể hoàn trả không (trong vòng 1 ngày)
function canReturnOrder(order) {
    if (order.status !== 'delivered') {
        return false;
    }
    
    // Lấy thời gian giao hàng từ order status history
    // Nếu không có thông tin chi tiết, sử dụng thời gian tạo đơn hàng
    const deliveredDate = new Date(order.createdAt);
    const currentDate = new Date();
    
    // quá 7 ngày thì không thể hoàn trả
    const timeDifference = currentDate.getTime() - deliveredDate.getTime();
    const daysDifference = Math.floor(timeDifference / (1000 * 3600 * 24));
    return daysDifference <= 7;
}

// ========== ADDRESS MANAGEMENT IMPROVEMENTS ==========
// Validation functions for address
function validateAddressData(data) {
    const errors = [];
    
    // Validate name
    if (!data.name || data.name.trim().length === 0) {
        errors.push('Vui lòng nhập tên người nhận');
    } else if (data.name.trim().length < 2) {
        errors.push('Tên người nhận phải có ít nhất 2 ký tự');
    } else if (data.name.trim().length > 50) {
        errors.push('Tên người nhận không được vượt quá 50 ký tự');
    }
    
    // Validate phone
    if (!data.phone || data.phone.trim().length === 0) {
        errors.push('Vui lòng nhập số điện thoại');
    } else if (!/^0[0-9]{9}$/.test(data.phone.trim())) {
        errors.push('Số điện thoại phải có 10 số và bắt đầu bằng số 0');
    }
    
    // Validate province
    if (!data.provinceId || data.provinceId === '') {
        errors.push('Vui lòng chọn tỉnh/thành phố');
    }
    
    // Validate district
    if (!data.districtId || data.districtId === '') {
        errors.push('Vui lòng chọn quận/huyện');
    }
    
    // Validate ward
    if (!data.wardId || data.wardId === '') {
        errors.push('Vui lòng chọn phường/xã');
    }
    
    // Validate specific address
    if (!data.specificAddress || data.specificAddress.trim().length === 0) {
        errors.push('Vui lòng nhập địa chỉ cụ thể');
    } else if (data.specificAddress.trim().length < 10) {
        errors.push('Địa chỉ cụ thể phải có ít nhất 10 ký tự');
    } else if (data.specificAddress.trim().length > 200) {
        errors.push('Địa chỉ cụ thể không được vượt quá 200 ký tự');
    }
    
    return {
        isValid: errors.length === 0,
        errors: errors
    };
}

// Show toast notification
function showToast(message, type = 'success') {
    const toastContainer = document.getElementById('toastContainer') || createToastContainer();
    
    const toast = document.createElement('div');
    toast.className = `toast align-items-center text-white bg-${type} border-0`;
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
    
    // Remove toast after it's hidden
    toast.addEventListener('hidden.bs.toast', () => {
        toast.remove();
    });
}

// Create toast container if it doesn't exist
function createToastContainer() {
    const container = document.createElement('div');
    container.id = 'toastContainer';
    container.className = 'toast-container position-fixed top-0 end-0 p-3';
    container.style.zIndex = '9999';
    document.body.appendChild(container);
    return container;
}

// Enhanced form submission with better error handling
function handleAddressFormSubmission(url, method, formData, successMessage) {
    // Show loading state
    const submitBtn = document.querySelector('button[type="submit"]');
    const originalText = submitBtn ? submitBtn.innerHTML : '';
    if (submitBtn) {
        submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin me-2"></i>Đang xử lý...';
        submitBtn.disabled = true;
    }
    
    return fetch(url, {
        method: method,
        body: formData
    })
    .then(response => {
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        return response.json();
    })
    .then(data => {
        if (data.status === 'ok') {
            showToast(data.message || successMessage, 'success');
            localStorage.setItem('activeTab', 'address-book');
            
            // Close modal if exists
            const modal = document.querySelector('.modal.show');
            if (modal) {
                const bsModal = bootstrap.Modal.getInstance(modal);
                if (bsModal) bsModal.hide();
            }
            
            // Reload page after a short delay
            setTimeout(() => {
                location.reload();
            }, 1000);
        } else {
            throw new Error(data.error || data.message || 'Có lỗi xảy ra');
        }
    })
    .catch(error => {
        console.error('Error:', error);
        showToast(error.message || 'Có lỗi xảy ra. Vui lòng thử lại.', 'danger');
    })
    .finally(() => {
        // Restore button state
        if (submitBtn) {
            submitBtn.innerHTML = originalText;
            submitBtn.disabled = false;
        }
    });
}

    function loadProvinces(selectElement) {
        console.log('loadProvinces called, provincesData length:', Object.keys(provincesData).length);
        // Wait for address data to be loaded
        if (Object.keys(provincesData).length === 0) {
            console.log('Provinces data not loaded yet, retrying...');
            setTimeout(() => loadProvinces(selectElement), 100);
            return;
        }

        console.log('Populating province select with', Object.keys(provincesData).length, 'provinces');
        populateProvinceSelect(selectElement);
    }

    function loadWards(provinceCode, selectElement) {
        console.log('loadWards called for province:', provinceCode, 'wardsData length:', Object.keys(wardsData).length);
        // Wait for address data to be loaded
        if (Object.keys(wardsData).length === 0) {
            console.log('Wards data not loaded yet, retrying...');
            setTimeout(() => loadWards(provinceCode, selectElement), 100);
            return;
        }

        console.log('Populating ward select for province:', provinceCode);
        populateWardSelect(selectElement, provinceCode);
    }

document.addEventListener('DOMContentLoaded', function () {
    console.log('Account page loaded');
    console.log('Checking if address data functions are available:');
    console.log('provincesData:', typeof window.provincesData);
    console.log('populateProvinceSelect:', typeof window.populateProvinceSelect);
    console.log('initializeAddressData:', typeof window.initializeAddressData);

    // ========== LOAD ORDER HISTORY TABS ==========
    const orderHistoryTabs = document.getElementById('orderHistoryTabs');
    if (orderHistoryTabs) {
        // Mặc định load tab "Tất cả" khi vào trang lịch sử đơn hàng
        loadOrdersByStatus('all');
        
        // Cập nhật badge số lượng
        updateStatusCountBadges();

        // Bắt sự kiện khi chọn tab
        orderHistoryTabs.addEventListener('click', function (e) {
            if (e.target.classList.contains('nav-link')) {
                const status = e.target.getAttribute('data-status');
                if (status) {
                    loadOrdersByStatus(status);
                }
            }
        });
    }

    // ========== KHÔI PHỤC TAB SAU KHI RELOAD ==========
    const activeTab = localStorage.getItem('activeTab');
    if (activeTab === 'address-book') {
        const addressBookTab = document.getElementById('v-pills-address-tab');
        if (addressBookTab) {
            const tabInstance = new bootstrap.Tab(addressBookTab);
            tabInstance.show();
        }
        localStorage.removeItem('activeTab');
    }

    // ========== ĐỊA CHỈ MẶC ĐỊNH ==========
    function updateDefaultDisplay() {
        // Reset tất cả badge và radio
        document.querySelectorAll('.default-badge').forEach(badge => badge.style.display = 'none');
        document.querySelectorAll('.default-address-radio').forEach(radio => {
            // Nếu radio được checked (do Thymeleaf render isDefault), hiển thị badge
            if (radio.checked) {
                const badge = radio.closest('.address-item')?.querySelector('.default-badge');
                if (badge) badge.style.display = 'inline-block';
            }
        });
    }

    document.querySelectorAll('.default-address-radio').forEach(radio => {
        radio.addEventListener('change', function () {
            if (this.checked) {
                const addressId = this.getAttribute('data-address-id');
                fetch(`/account/address/set-default/${addressId}`, { method: 'PUT' })
                    .then(res => res.text())
                    .then(() => {
                        // Cập nhật giao diện: chỉ radio này checked, các radio khác bỏ checked, badge "Mặc định" đúng
                        document.querySelectorAll('.default-address-radio').forEach(r => r.checked = false);
                        this.checked = true;
                        document.querySelectorAll('.default-badge').forEach(badge => badge.style.display = 'none');
                        const badge = this.closest('.address-item')?.querySelector('.default-badge');
                        if (badge) badge.style.display = 'inline-block';
                    });
            }
        });
    });

    updateDefaultDisplay();
})
    // ========== MODAL SETUP ==========
    const addAddressModal = document.getElementById('addAddressModal');
    const editAddressModal = document.getElementById('editAddressModal');

    if (addAddressModal) {
        addAddressModal.addEventListener('show.bs.modal', function () {
            loadProvinces(document.getElementById('addProvinceSelect'));
        });
    }

    if (editAddressModal) {
        editAddressModal.addEventListener('show.bs.modal', function () {
            loadProvinces(document.getElementById('editProvinceSelect'));
        });
    }

    // Province/Ward change handlers
    ['add', 'edit'].forEach(prefix => {
        const provinceSelect = document.getElementById(`${prefix}ProvinceSelect`);
        const wardSelect = document.getElementById(`${prefix}WardSelect`);

        if (provinceSelect) {
            provinceSelect.addEventListener('change', function () {
                loadWards(this.value, wardSelect);
            });
        }
    });

    // ========== FORM SUBMISSIONS ==========
    function handleFormSubmission(url, method, formData, successMessage) {
        return fetch(url, {
            method: method,
            body: formData
        })
            .then(response => response.json())
            .then(data => {
                if (data.status === 'ok') {
                    alert(data.message || successMessage);
                    localStorage.setItem('activeTab', 'address-book');
                    location.reload();
                } else {
                    alert('Lỗi: ' + (data.error || 'Có lỗi xảy ra'));
                }
            });
    }

    const addAddressForm = document.getElementById('addAddressForm');
    if (addAddressForm) {
        addAddressForm.addEventListener('submit', function (e) {
            e.preventDefault();
            const formData = new FormData(this);

            handleFormSubmission('/account/address/add', 'POST', formData, 'Thêm địa chỉ thành công!')
                .catch(error => {
                    console.error('Error:', error);
                    alert('Có lỗi xảy ra khi thêm địa chỉ. Vui lòng thử lại.');
                });
        });
    }

    const editAddressForm = document.getElementById('editAddressForm');
    if (editAddressForm) {
        editAddressForm.addEventListener('submit', function (e) {
            e.preventDefault();
            const formData = new FormData(this);
            const addressId = document.getElementById('editAddressId').value;
            fetch(`/account/address/update-dto/${addressId}`, {
                method: 'PUT',
                body: formData
            })
                .then(response => response.json())
                .then(data => {
                    if (data.status === 'ok') {
                        alert(data.message || 'Cập nhật địa chỉ thành công!');
                        localStorage.setItem('activeTab', 'address-book');
                        location.reload();
                    } else {
                        alert('Lỗi: ' + (data.error || data.message || 'Có lỗi xảy ra khi cập nhật địa chỉ.'));
                    }
                })
                .catch(error => {
                    console.error('Error:', error);
                    alert('Có lỗi xảy ra khi cập nhật địa chỉ. Vui lòng thử lại.');
                });
        });
    }

    // ========== EVENT DELEGATION ==========
    document.addEventListener('click', function (e) {
        // Xử lý nút sửa địa chỉ
        if (e.target.classList.contains('edit-address-btn')) {
            const button = e.target;
            const addressId = button.getAttribute('data-id');
            const name = button.getAttribute('data-name') || '';
            const phone = button.getAttribute('data-phone') || '';
            const provinceId = button.getAttribute('data-province') || '';
            const wardId = button.getAttribute('data-ward') || '';
            const specificAddress = button.getAttribute('data-specific') || '';

            document.getElementById('editAddressId').value = addressId;
            document.getElementById('editInputName').value = name;
            document.getElementById('editInputPhone').value = phone;
            document.getElementById('editInputSpecificAddress').value = specificAddress;

            // Set giá trị cho các select sau khi load
            setTimeout(() => {
                if (provinceId) {
                    document.getElementById('editProvinceSelect').value = provinceId;
                    loadWards(provinceId, document.getElementById('editWardSelect'));

                    setTimeout(() => {
                        if (wardId) {
                            document.getElementById('editWardSelect').value = wardId;
                        }
                    }, 500);
                }
            }, 500);
        }

        // Xử lý nút xóa địa chỉ
        if (e.target.classList.contains('delete-address-btn')) {
            const button = e.target;
            const addressId = button.getAttribute('data-id');

            if (confirm('Bạn có chắc chắn muốn xóa địa chỉ này?')) {
                fetch(`/account/address/${addressId}`, {
                    method: 'DELETE',
                    headers: {
                        'Content-Type': 'application/json'
                    }
                })
                    .then(response => response.json())
                    .then(data => {
                        if (data.success) {
                            alert(data.message || 'Xóa địa chỉ thành công!');
                            localStorage.setItem('activeTab', 'address-book');
                            location.reload();
                        } else {
                            alert('Lỗi: ' + (data.error || 'Không thể xóa địa chỉ'));
                        }
                    })
                    .catch(error => {
                        console.error('Error:', error);
                        alert('Có lỗi xảy ra khi xóa địa chỉ. Vui lòng thử lại.');
                    });
            }
        }
    });

  // ========== AVATAR UPLOAD ==========
  const avatarImage = document.getElementById('avatarImage');
  const avatarInput = document.getElementById('avatarInput');

  if (avatarImage && avatarInput) {
      avatarImage.addEventListener('click', function () {
          avatarInput.click();
      });

      avatarInput.addEventListener('change', function (e) {
          const file = e.target.files[0];
          if (file) {
              const formData = new FormData();
              formData.append('avatar', file);

              fetch('/account/upload-avatar', {
                  method: 'POST',
                  body: formData
              })
                  .then(response => response.json())
                  .then(data => {
                      if (data.success) {
                          avatarImage.src = data.avatarUrl;
                          alert('Cập nhật ảnh đại diện thành công!');
                      } else {
                          alert('Lỗi: ' + data.error);
                      }
                  })
                  .catch(error => {
                      console.error('Error:', error);
                      alert('Có lỗi xảy ra khi upload ảnh đại diện. Vui lòng thử lại.');
                  });
          }
      });
  }

  // ========== ORDER HISTORY TABS ==========
  
  // Xử lý sự kiện tìm kiếm
  document.getElementById('orderSearchInput')?.addEventListener('input', function() {
      const activeTab = document.querySelector('#orderHistoryTabs .nav-link.active');
      if (activeTab) {
          const status = activeTab.getAttribute('data-status');
          loadOrdersByStatus(status);
      }
  });

  function loadOrdersByStatus(status) {
      // Mapping giữa status và orderListId
      const statusMapping = {
          'shipped': 'shippedOrders',
          'returned': 'returnedOrders',
          'shipping': 'shippedOrders'
      };
      const orderListId = statusMapping[status] || (status + 'Orders');
      const orderList = document.getElementById(orderListId);
      if (!orderList) return;
      const apiEndpoint = status === 'all' ? '/account/orders' : `/account/orders/${status}`;
      orderList.innerHTML = `
          <div class="text-center py-5">
              <div class="spinner-border" role="status">
                  <span class="visually-hidden">Loading...</span>
              </div>
              <p class="mt-3">Đang tải đơn hàng...</p>
          </div>
      `;
      fetch(apiEndpoint)
          .then(response => response.json())
          .then(data => {
              if (data.status === 'ok' && data.data && data.data.length > 0) {
                  displayOrders(data.data, orderList, status);
              } else {
                  displayEmptyOrders(orderList, status);
              }
          })
          .catch(error => {
              console.error('Error loading orders:', error);
              orderList.innerHTML = `
                  <div class="text-center py-5 text-muted">
                      <i class="fa-solid fa-exclamation-triangle fs-1 mb-3"></i>
                      <p>Có lỗi xảy ra khi tải đơn hàng</p>
                  </div>
              `;
          });
  }

  function displayOrders(orders, container, status) {
      let filteredOrders = orders;
      
      // Lấy giá trị tìm kiếm
      const searchInput = document.getElementById('orderSearchInput');
      const searchTerm = searchInput ? searchInput.value.trim().toLowerCase() : '';
      
      // Lọc theo mã đơn hàng nếu có searchTerm
      if (searchTerm) {
          filteredOrders = filteredOrders.filter(order => 
              order.orderId.toString().toLowerCase().includes(searchTerm)
          );
      }
      
      // Nếu là tab 'cancelled', lấy cả các status 'cancelled', 'đã huỷ', 'da huy', 'da hủy'... (không phân biệt hoa thường, có dấu)
      if (status === 'cancelled') {
          filteredOrders = filteredOrders.filter(order => {
              const s = (order.status || '').toLowerCase();
              return s === 'cancelled' || s === 'đã huỷ' || s === 'da huy' || s === 'da hủy';
          });
      }
      
      // Hiển thị kết quả
      if (filteredOrders.length === 0) {
          container.innerHTML = `
              <div class="text-center py-5 text-muted">
                  <i class="fa-solid fa-search fs-1 mb-3"></i>
                  <p>Không tìm thấy đơn hàng nào${searchTerm ? ' phù hợp với tìm kiếm' : ''}</p>
              </div>
          `;
      } else {
          const orderCards = filteredOrders.map(order => createOrderCard(order, status)).join('');
          container.innerHTML = `<div class="row gy-4">${orderCards}</div>`;
      }
      
      // Cập nhật badge số lượng
      updateStatusCountBadges();
  }

  function displayEmptyOrders(container, status) {
      const messages = {
          'all': { icon: 'list', text: 'Chưa có đơn hàng nào' },
          'pending': { icon: 'clock', text: 'Chưa có đơn hàng nào đang chờ xác nhận' },
          'processing': { icon: 'gear', text: 'Chưa có đơn hàng nào đang xử lý' },
          'shipping': { icon: 'truck', text: 'Chưa có đơn hàng nào đang giao' },
          'delivered': { icon: 'check-circle', text: 'Chưa có đơn hàng nào đã giao' },
          'cancelled': { icon: 'times-circle', text: 'Chưa có đơn hàng nào bị hủy' },
          'returned': { icon: 'undo', text: 'Chưa có đơn hàng nào trả hàng' }
      };

      const message = messages[status] || { icon: 'box', text: 'Không có đơn hàng' };

      container.innerHTML = `
          <div class="text-center py-5 text-muted">
              <i class="fa-solid fa-${message.icon} fs-1 mb-3"></i>
              <p>${message.text}</p>
          </div>
      `;
      
      // Cập nhật badge số lượng
      updateStatusCountBadges();
  }

  /**
   * Cập nhật badge số lượng cho các tab trạng thái
   */
  async function updateStatusCountBadges() {
      try {
          // Lấy tất cả đơn hàng để đếm
          const response = await fetch('/account/orders');
          const data = await response.json();
          
          if (data.status === 'ok' && data.data) {
              const orders = data.data;
              
              // Đếm số lượng đơn hàng theo từng trạng thái
              const counts = {
                  'all': orders.length,
                  'pending': orders.filter(o => o.status === 'pending').length,
                  'confirmed': orders.filter(o => o.status === 'confirmed').length,
                  'preparing': orders.filter(o => o.status === 'preparing').length,
                  'shipping': orders.filter(o => o.status === 'shipping').length,
                  'delivered': orders.filter(o => o.status === 'delivered').length,
                  'cancelled': orders.filter(o => o.status === 'cancelled').length,
                  'returned': orders.filter(o => o.status === 'returned').length
              };
              
              // Cập nhật các badge
              Object.keys(counts).forEach(status => {
                  const badgeElement = document.getElementById(`count-${status}`);
                  if (badgeElement) {
                      badgeElement.textContent = counts[status];
                  }
              });
          }
      } catch (error) {
          console.error('Error updating status count badges:', error);
      }
  }

  function createOrderCard(order, status) {
      const statusColors = {
          'pending': 'warning',
          'confirmed': 'info', 
          'preparing': 'primary',
          'shipping': 'warning',
          'delivered': 'success',
          'cancelled': 'danger',
          'delivery_failed': 'danger',
          'return_requested': 'warning',
          'returned': 'secondary'
      };
      const statusLabels = {
          'pending': 'Chờ xác nhận',
          'confirmed': 'Đã xác nhận',
          'preparing': 'Đang chuẩn bị',
          'shipping': 'Đang giao hàng',
          'delivered': 'Đã giao',
          'cancelled': 'Đã hủy',
          'delivery_failed': 'Giao hàng thất bại',
          'return_requested': 'Yêu cầu trả hàng',
          'returned': 'Đã trả hàng'
      };
      
      // Normalize status
      let statusKey = (order.status || '').toLowerCase();
      const color = statusColors[statusKey] || 'secondary';
      const label = statusLabels[statusKey] || order.status;
      
      // Generate action buttons based on new workflow
      let actionButtons = [];
      
      // Cancel button - chỉ khi pending
      if (statusKey === 'pending') {
          actionButtons.push(`
              <button class="btn btn-outline-danger btn-sm me-2" onclick="showCancelOrderModal(${order.orderId})">
                  <i class="fas fa-times me-1"></i>Hủy đơn hàng
              </button>
          `);
      }
      
      // Return button - chỉ khi delivered (và trong 7 ngày)
      if (statusKey === 'delivered') {
          // Kiểm tra xem đã có return request chưa
          const hasReturnRequest = order.hasReturnRequest || false;
          if (hasReturnRequest) {
              const returnStatus = order.returnRequestStatus || 'pending';
              const statusText = returnStatus === 'pending' ? 'Chờ xử lý' : 
                               returnStatus === 'approved' ? 'Đã duyệt' : 
                               returnStatus === 'rejected' ? 'Đã từ chối' : 
                               returnStatus === 'completed' ? 'Hoàn tất' : 'Đã yêu cầu';
              
              actionButtons.push(`
                  <button class="btn btn-outline-info btn-sm me-2" onclick="viewReturnRequest(${order.orderId})" title="Xem chi tiết yêu cầu trả hàng">
                      <i class="fas fa-eye me-1"></i>${statusText}
                  </button>
              `);
          } else {
              // Sẽ được check permission từ API
              actionButtons.push(`
                  <button class="btn btn-outline-warning btn-sm me-2" onclick="showReturnRequestModal(${order.orderId})" id="returnBtn-${order.orderId}">
                      <i class="fas fa-undo me-1"></i>Yêu cầu trả hàng
                  </button>
              `);
          }
      }
      
      // Return status info
      if (statusKey === 'return_requested') {
          actionButtons.push(`
              <span class="badge bg-warning text-dark">
                  <i class="fas fa-clock me-1"></i>Chờ admin xử lý
              </span>
          `);
      }
      
      if (statusKey === 'returned') {
          actionButtons.push(`
              <span class="badge bg-secondary">
                  <i class="fas fa-check me-1"></i>Đã trả hàng
              </span>
          `);
      }
      
      // View detail button - always show
      actionButtons.push(`
          <button class="btn btn-outline-primary btn-sm" onclick="loadOrderDetail(${order.orderId})">
              <i class="fas fa-eye me-1"></i>Xem chi tiết
          </button>
      `);
      
      // Tracking info for delivered orders
      let trackingInfo = '';
      if (statusKey === 'delivered' && order.trackingInfo) {
          trackingInfo = `<div class="text-muted small mt-1">${order.trackingInfo}</div>`;
      }
      
      // Tính tổng số lượng sản phẩm
      let totalQuantity = 0;
      if (order.orderItems && Array.isArray(order.orderItems)) {
          totalQuantity = order.orderItems.reduce((sum, item) => sum + (parseInt(item.quantity) || 0), 0);
      }
      
      return `
          <div class="col-12">
              <div class="card rounded-3 border-0 shadow-sm mb-3">
                  <div class="card-header bg-${color} text-white d-flex justify-content-between align-items-center">
                      <div>
                          <div class="fw-bold">#${order.orderId}</div>
                          <div class="small opacity-75">Ngày đặt: ${formatDate(order.createdAt)} | SL: ${totalQuantity}</div>
                          ${trackingInfo}
                      </div>
                      <span class="badge bg-white text-${color} fw-semibold px-3 py-2">${label}</span>
                  </div>
                  <div class="card-footer bg-light d-flex justify-content-between align-items-center">
                      <div class="d-flex gap-2 flex-wrap">
                          ${actionButtons.join('')}
                      </div>
                      <div class="fw-bold text-danger">${formatCurrency(order.finalAmount)}đ</div>
                  </div>
              </div>
          </div>
      `;
  }

  function createOrderItems(items) {
      if (!items || items.length === 0) {
          return '<div class="text-muted">Không có sản phẩm</div>';
      }

      return items.map(item => {
          const variant = item.variant || {};
          const images = variant.images || [];
          const imageUrl = images.length > 0 ? images[0].imageUrl : '/images/no-image.png';
          const productName = variant.name || 'Sản phẩm';
          const colorName = variant.colorName || '';
          const sizeName = variant.sizeName || '';
          const attributes = [colorName, sizeName].filter(attr => attr).join(' / ');

          // Debug: Log item data
          console.log('Order item:', item);
          console.log('Variant:', variant);

          return `
              <div class="d-flex align-items-center gap-4 mb-3">
                  <img src="${imageUrl}" 
                       alt="product" class="rounded-3 border" width="110" height="110">
                  <div class="flex-grow-1">
                      <div class="fw-semibold text-primary mb-1">${productName}</div>
                      <div class="text-secondary small">${attributes || 'Không có thuộc tính'}</div>
                      <div class="text-secondary small">x${item.quantity}</div>
                      <div class="fw-bold mt-1">${formatCurrency(item.priceAtPurchase)}đ</div>
                  </div>
              </div>
          `;
      }).join('');
  }

  function formatDate(dateString) {
      const date = new Date(dateString);
      return date.toLocaleDateString('vi-VN');
  }

  // Định nghĩa loadOrderDetail ở global scope
  window.loadOrderDetail = function (orderId) {
      console.log('Loading order detail for orderId:', orderId);
      fetch(`/account/orders/${orderId}/detail`)
          .then(response => response.json())
          .then(data => {
              console.log('Order data:', data);
              if (data.status === 'ok' && data.data) {
                  console.log('data.data:', data.data);
                  // data.data contains {order: {...}, canCancel: boolean, canReturn: boolean}
                  // Pass the order object and permissions separately
                  populateOrderDetailModal(data.data.order, data.data.canCancel, data.data.canReturn);
                  // Mở modal
                  const modal = new bootstrap.Modal(document.getElementById('orderDetailModal'));
                  modal.show();
              } else {
                  alert('Không thể tải chi tiết đơn hàng: ' + (data.message || 'Lỗi không xác định'));
              }
          })
          .catch(error => {
              console.error('Error loading order detail:', error);
              alert('Có lỗi xảy ra khi tải chi tiết đơn hàng');
          });
  };

  function populateOrderDetailModal(order, canCancel = false, canReturn = false) {
      console.log('Populating modal with order:', order, 'canCancel:', canCancel, 'canReturn:', canReturn);
      
      // Kiểm tra order có hợp lệ không
      if (!order || !order.orderId) {
          console.error('Invalid order data:', order);
          alert('Dữ liệu đơn hàng không hợp lệ');
          return;
      }

      document.getElementById('orderDetailModalLabel').textContent = `Chi tiết đơn hàng #${order.orderId}`;
      
      // Lấy thông tin người nhận từ shipping address hoặc customer info
      let customerName = order.shippingName || order.customerName || 'Không có thông tin';
      let customerPhone = order.shippingPhone || order.customerPhone || 'Không có thông tin';
      let customerEmail = order.customerEmail || 'Không có thông tin';
      
      // Xử lý địa chỉ đầy đủ
      let customerAddress = order.shippingFullAddress || order.shippingAddress || 'Không có thông tin';
      
      // Lấy phương thức thanh toán với status
      let paymentType = 'Không có thông tin';
      let paymentStatus = '';
      console.log('Payment info debug:', {
          paymentType: order.paymentType,
          paymentStatus: order.paymentStatus,
          paymentTypeType: typeof order.paymentType
      });
      
      if (order.paymentType) {
          // So sánh không phân biệt hoa thường
          const paymentTypeLower = order.paymentType.toLowerCase();
          if (paymentTypeLower === 'vnpay') {
              paymentType = 'Chuyển khoản ngân hàng (VNPay)';
              if (order.paymentStatus === 'completed') {
                  paymentStatus = '<span class="badge bg-success ms-2">ĐÃ THANH TOÁN</span>';
              } else if (order.paymentStatus === 'refunded') {
                  paymentStatus = '<span class="badge bg-info ms-2">ĐÃ HOÀN TIỀN</span>';
              } else if (order.paymentStatus === 'pending') {
                  paymentStatus = '<span class="badge bg-warning ms-2">CHỜ THANH TOÁN</span>';
              } else {
                  paymentStatus = '<span class="badge bg-secondary ms-2">' + (order.paymentStatus || 'KHÔNG XÁC ĐỊNH') + '</span>';
              }
          } else if (paymentTypeLower === 'cod') {
              paymentType = 'Thanh toán khi nhận hàng (COD)';
              if (order.paymentStatus === 'completed') {
                  paymentStatus = '<span class="badge bg-success ms-2">ĐÃ THANH TOÁN</span>';
              } else {
                  paymentStatus = '<span class="badge bg-secondary ms-2">THANH TOÁN KHI NHẬN HÀNG</span>';
              }
          } else {
              // Xử lý các trường hợp khác
              paymentType = order.paymentType;
              if (order.paymentStatus === 'completed') {
                  paymentStatus = '<span class="badge bg-success ms-2">ĐÃ THANH TOÁN</span>';
              } else if (order.paymentStatus === 'refunded') {
                  paymentStatus = '<span class="badge bg-info ms-2">ĐÃ HOÀN TIỀN</span>';
              } else if (order.paymentStatus === 'pending') {
                  paymentStatus = '<span class="badge bg-warning ms-2">CHỜ THANH TOÁN</span>';
              } else {
                  paymentStatus = '<span class="badge bg-secondary ms-2">' + (order.paymentStatus || 'KHÔNG XÁC ĐỊNH') + '</span>';
              }
          }
      }
      const modalBody = document.getElementById('orderDetailModalBody');
      modalBody.innerHTML = `
          <!-- Order Header with Status -->
          <div class="d-flex justify-content-between align-items-center mb-4 p-3 bg-light rounded-4">
              <div>
                  <h6 class="mb-1 text-muted">Trạng thái đơn hàng</h6>
                  <span class="badge bg-${getStatusColor(order.status)} fs-6 px-3 py-2">${getOrderStatusVN(order.status)}</span>
              </div>
              <div class="text-end">
                  <h6 class="mb-1 text-muted">Ngày đặt hàng</h6>
                  <span class="fw-bold">${formatDate(order.createdAt)}</span>
              </div>
          </div>

          <!-- Customer & Shipping Info -->
          <div class="row mb-4">
              <div class="col-md-6">
                  <div class="card border-0 shadow-sm h-100">
                      <div class="card-header bg-primary bg-opacity-10 border-0">
                          <h6 class="mb-0 text-primary"><i class="fas fa-user me-2"></i>Thông tin người nhận</h6>
                      </div>
                      <div class="card-body">
                          <div class="mb-2">
                              <small class="text-muted">Tên người nhận:</small>
                              <div class="fw-semibold">${customerName}</div>
                          </div>
                          <div class="mb-2">
                              <small class="text-muted">Số điện thoại:</small>
                              <div class="fw-semibold">${customerPhone}</div>
                          </div>
                          <div class="mb-0">
                              <small class="text-muted">Email:</small>
                              <div class="fw-semibold">${customerEmail}</div>
                          </div>
                      </div>
                  </div>
              </div>
              <div class="col-md-6">
                  <div class="card border-0 shadow-sm h-100">
                      <div class="card-header bg-success bg-opacity-10 border-0">
                          <h6 class="mb-0 text-success"><i class="fas fa-shipping-fast me-2"></i>Thông tin giao hàng</h6>
                      </div>
                      <div class="card-body">
                          <div class="mb-2">
                              <small class="text-muted">Địa chỉ giao hàng:</small>
                              <div class="fw-semibold">${customerAddress}</div>
                          </div>
                          <div class="mb-2">
                              <small class="text-muted">Ghi chú giao hàng:</small>
                              <div class="fw-semibold">${order.shippingNote || 'Không có ghi chú'}</div>
                          </div>
                          <div class="mb-0">
                              <small class="text-muted">Ghi chú đơn hàng:</small>
                              <div class="fw-semibold">${order.note || 'Không có ghi chú'}</div>
                          </div>
                      </div>
                  </div>
              </div>
          </div>

          <!-- Payment Information -->
          <div class="mb-4">
              <h5 class="fw-bold mb-3 text-primary"><i class="fas fa-credit-card me-2"></i>Thông tin thanh toán</h5>
              <div class="card border-0 shadow-sm">
                  <div class="card-body">
                      <div class="row">
                          <div class="col-md-6">
                              <div class="mb-3">
                                  <small class="text-muted">Phương thức thanh toán:</small>
                                  <div class="fw-semibold">${paymentType}</div>
                              </div>
                              <div class="mb-3">
                                  <small class="text-muted">Trạng thái thanh toán:</small>
                                  <div>${paymentStatus}</div>
                              </div>
                              ${order.transactionId ? `
                              <div class="mb-3">
                                  <small class="text-muted">Mã giao dịch:</small>
                                  <div class="fw-semibold text-monospace">${order.transactionId}</div>
                              </div>
                              ` : ''}
                          </div>
                          <div class="col-md-6">
                              <div class="mb-3">
                                  <small class="text-muted">Số tiền thanh toán:</small>
                                  <div class="fw-bold text-success fs-5">${formatCurrency(order.paymentAmount || order.finalAmount)}đ</div>
                              </div>
                              ${order.paymentDate ? `
                              <div class="mb-3">
                                  <small class="text-muted">Ngày thanh toán:</small>
                                  <div class="fw-semibold">${formatDateTime(order.paymentDate)}</div>
                              </div>
                              ` : ''}
                              ${order.refundAmount ? `
                              <div class="mb-3">
                                  <small class="text-muted">Số tiền hoàn:</small>
                                  <div class="fw-bold text-info">${formatCurrency(order.refundAmount)}đ</div>
                              </div>
                              ` : ''}
                          </div>
                      </div>
                      ${order.paymentDetails ? `
                      <div class="mt-3 p-3 bg-light rounded">
                          <small class="text-muted">Chi tiết thanh toán:</small>
                          <div class="fw-semibold mt-1">${order.paymentDetails.replace(/\n/g, '<br>')}</div>
                      </div>
                      ` : ''}
                  </div>
              </div>
          </div>

          <!-- Order Status Timeline -->
          <div class="mb-4">
              <h5 class="fw-bold mb-3 text-primary"><i class="fas fa-history me-2"></i>Lịch sử đơn hàng</h5>
              <div id="orderStatusHistory" class="mb-3"></div>
          </div>

          <!-- Order Items -->
          <div class="mb-4">
              <h5 class="fw-bold mb-3 text-primary"><i class="fas fa-shopping-bag me-2"></i>Sản phẩm đã đặt</h5>
              <div class="table-responsive">
                  <table class="table align-middle bg-white rounded-4 overflow-hidden shadow-sm">
                      <thead style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white;">
                          <tr>
                              <th class="border-0">Sản phẩm</th>
                              <th class="border-0">SKU</th>
                              <th class="border-0">Thuộc tính</th>
                              <th class="border-0 text-center">Số lượng</th>
                              <th class="border-0 text-end">Thành tiền</th>
                          </tr>
                      </thead>
                      <tbody>
                          ${createOrderDetailItems(order.items || [])}
                      </tbody>
                  </table>
              </div>
          </div>

          <!-- Order Summary -->
          <div class="card border-0 shadow-sm">
              <div class="card-header bg-warning bg-opacity-10 border-0">
                  <h6 class="mb-0 text-warning"><i class="fas fa-calculator me-2"></i>Tổng kết đơn hàng</h6>
              </div>
              <div class="card-body">
                  <div class="row">
                      <div class="col-md-8">
                          <div class="d-flex justify-content-between py-2">
                              <span>Tạm tính:</span>
                              <span class="fw-semibold">${formatCurrency(order.totalAmount)}đ</span>
                          </div>
                          <div class="d-flex justify-content-between py-2">
                              <span>Phí vận chuyển:</span>
                              <span class="fw-semibold">${formatCurrency(order.shippingFee || 0)}đ</span>
                          </div>
                          ${order.discountAmount > 0 ? `
                          <div class="d-flex justify-content-between py-2 text-success">
                              <span>Giảm giá:</span>
                              <span class="fw-semibold">-${formatCurrency(order.discountAmount)}đ</span>
                          </div>
                          ` : ''}
                      </div>
                      <div class="col-md-4 text-end">
                          <div class="fs-4 fw-bold text-primary">
                              ${formatCurrency(order.finalAmount)}đ
                          </div>
                          <small class="text-muted">Tổng thanh toán</small>
                      </div>
                  </div>
              </div>
          </div>
      `;
      
      // Render footer với permissions thực tế từ API
      const modalFooter = document.getElementById('orderDetailModalFooter');
      let actionButtons = [];
      
      // Cancel button - based on canCancel permission
      if (canCancel) {
          actionButtons.push(`
              <button class="btn btn-danger rounded-pill px-4 fw-bold me-2" onclick="showCancelOrderModal(${order.orderId})">
                  <i class="fas fa-times me-2"></i>Hủy đơn hàng
              </button>
          `);
      }
      
      // Return button - based on canReturn permission  
      if (canReturn) {
          actionButtons.push(`
              <button class="btn btn-warning rounded-pill px-4 fw-bold me-2" onclick="showReturnRequestModal(${order.orderId})">
                  <i class="fas fa-undo me-2"></i>Yêu cầu hoàn trả
              </button>
          `);
      } else if (order.status === 'delivered') {
          actionButtons.push(`
              <button class="btn btn-outline-secondary rounded-pill px-4 fw-bold me-2" disabled>
                  <i class="fas fa-clock me-2"></i>Hết thời gian hoàn trả
              </button>
          `);
      } else if (order.status === 'return_requested') {
          actionButtons.push(`
              <button class="btn btn-info rounded-pill px-4 fw-bold me-2" onclick="openViewReturnRequestModal(${order.orderId})">
                  <i class="fas fa-eye me-2"></i>Xem yêu cầu hoàn trả
              </button>
          `);
      }
      
      modalFooter.innerHTML = `
          <div class="d-flex justify-content-between align-items-center w-100">
              <div>
                  ${actionButtons.join('')}
              </div>
              <button type="button" class="btn btn-secondary rounded-pill px-4" data-bs-dismiss="modal">
                  <i class="fas fa-times me-2"></i>Đóng
              </button>
          </div>
      `;
      // Gọi hàm loadOrderStatusTimeline để hiển thị lịch sử trạng thái
      loadOrderStatusTimeline(order.orderId);
  }

  // Load order status history
  function loadOrderStatusTimeline(orderId) {
      console.log('Loading status timeline for orderId:', orderId);
      
      if (!orderId || orderId === 'undefined') {
          console.error('Invalid orderId for status timeline:', orderId);
          const container = document.getElementById('orderStatusHistory');
          if (container) {
              container.innerHTML = '<p class="text-danger text-center"><i class="fas fa-exclamation-triangle me-2"></i>Không thể tải lịch sử trạng thái</p>';
          }
          return;
      }

      fetch(`/account/orders/${orderId}/status-history`)
          .then(res => res.json())
          .then(data => {
              console.log('response order status: ', data);
              console.log('status timeline data: ', data.data);
              if (data.status === 'ok' && data.data) {
                  const statusTimeline = data.data;
                  const container = document.getElementById('orderStatusHistory');
                  if (statusTimeline.length === 0) {
                      container.innerHTML = '<p class="text-muted text-center">Chưa có lịch sử trạng thái</p>';
                      return;
                  }
                  // Sắp xếp theo thời gian tạo (cũ nhất trước - để hiển thị đúng timeline)
                  statusTimeline.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
                  
                  // Debug: Log thứ tự timeline
                  console.log('Timeline order:');
                  statusTimeline.forEach((status, index) => {
                      console.log(`${index + 1}. ${status.statusName} - ${status.createdAt}`);
                  });
                  
                  let historyHtml = '<div class="timeline">';
                  statusTimeline.forEach((status, index) => {
                      // Chỉ status cuối cùng (mới nhất) là active, các status trước đó là completed
                      const isActive = index === statusTimeline.length - 1;
                      const statusClass = isActive ? 'active' : 'completed';
                      const statusLabel = getOrderStatusVN(status.statusName);
                      
                      // Debug log
                      console.log(`Status ${index}: ${status.statusName} - ${status.createdAt} - Active: ${isActive}`);
                      
                      // Thêm lý do hủy đơn hàng nếu có
                      let displayLabel = statusLabel;
                      if (status.statusName === 'cancelled' && status.note && status.note.trim() !== '') {
                          displayLabel = `${statusLabel} (${status.note})`;
                      }
                      
                      historyHtml += `
                          <div class="timeline-item ${statusClass}">
                              <div class="timeline-content">
                                  <h6 class="mb-1">${displayLabel}</h6>
                                  <p class="text-muted small mb-0">${formatDateTime(status.createdAt)}</p>
                              </div>
                          </div>
                      `;
                  });
                  historyHtml += '</div>';
                  container.innerHTML = historyHtml;
              } else {
                  document.getElementById('orderStatusHistory').innerHTML = '<p class="text-muted text-center">Không thể tải lịch sử trạng thái</p>';
              }
          })
          .catch(() => {
              document.getElementById('orderStatusHistory').innerHTML = '<p class="text-muted text-center">Lỗi khi tải lịch sử trạng thái</p>';
          });
  }

  // Helper functions cho status history
  function getStatusIcon(statusName) {
      const icons = {
          'pending': 'fas fa-clock text-warning',
          'processing': 'fas fa-cog text-primary',
          'shipping': 'fas fa-truck text-info',
          'delivered': 'fas fa-check-circle text-success',
          'cancelled': 'fas fa-times-circle text-danger'
      };
      return icons[statusName] || 'fas fa-circle text-secondary';
  }

  function getReturnStatusIcon(returnStatus) {
      const icons = {
          'PENDING': 'fas fa-clock text-warning',
          'APPROVED': 'fas fa-check-circle text-success',
          'REJECTED': 'fas fa-times-circle text-danger',
          'COMPLETED': 'fas fa-check-double text-success',
          'CANCELLED': 'fas fa-ban text-secondary'
      };
      return icons[returnStatus] || 'fas fa-undo text-info';
  }

  function getReturnStatusLabel(returnStatus) {
      const labels = {
          'PENDING': 'Đã yêu cầu hoàn trả',
          'APPROVED': 'Đã duyệt hoàn trả',
          'REJECTED': 'Từ chối hoàn trả',
          'COMPLETED': 'Hoàn trả hoàn tất',
          'CANCELLED': 'Đã huỷ yêu cầu hoàn trả'
      };
      return labels[returnStatus] || 'Yêu cầu hoàn trả';
  }

  function createOrderDetailItems(items) {
      if (!items || items.length === 0) {
          return `
              <tr>
                  <td colspan="5" class="text-center py-4 text-muted">
                      <i class="fas fa-box-open fs-1 mb-3 d-block"></i>
                      Không có sản phẩm nào trong đơn hàng
                  </td>
              </tr>
          `;
      }

      return items.map((item, index) => {
          const variant = item.variant || {};
          const images = variant.images || [];
          const imageUrl = images.length > 0 ? images[0].imageUrl : '/images/no-image.png';
          const productName = variant.name || item.productName || 'Sản phẩm';
          const colorName = variant.colorName || '';
          const sizeName = variant.sizeName || '';
          const attributes = [colorName, sizeName].filter(attr => attr).join(' / ');
          const unitPrice = item.priceAtPurchase || item.price || 0;
          const totalPrice = unitPrice * item.quantity;
          const sku = variant.sku || item.sku || 'N/A';



          return `
              <tr class="border-bottom border-light">
                  <td class="py-3">
                      <div class="d-flex align-items-center gap-3">
                          <div class="position-relative">
                              <img src="${imageUrl}" 
                                   alt="${productName}" 
                                   class="rounded-3 shadow-sm" 
                                   width="80" height="80"
                                   style="object-fit: cover; border: 2px solid #f8f9fa;">
                              <span class="position-absolute top-0 start-0 bg-primary text-white rounded-circle d-flex align-items-center justify-content-center" 
                                    style="width: 20px; height: 20px; font-size: 12px; margin: -8px;">${index + 1}</span>
                          </div>
                          <div>
                              <h6 class="mb-1 fw-bold text-dark">${productName}</h6>
                              <small class="text-muted">Đơn giá: ${formatCurrency(unitPrice)}đ</small>
                          </div>
                      </div>
                  </td>
                  <td class="py-3">
                      <span class="badge bg-secondary text-white px-3 py-2 fw-semibold">${sku}</span>
                  </td>
                  <td class="py-3">
                      ${attributes ? 
                          `<span class="badge bg-light text-dark border">${attributes}</span>` : 
                          '<span class="text-muted">Không có thuộc tính</span>'
                      }
                  </td>
                  <td class="text-center py-3">
                      <span class="badge bg-primary rounded-pill px-3 py-2 fs-6">${item.quantity}</span>
                  </td>
                  <td class="text-end py-3">
                      <div class="fw-bold text-success fs-5">${formatCurrency(totalPrice)}đ</div>
                  </td>
              </tr>
          `;
      }).join('');
  }



  function formatDateTime(dateString) {
      const date = new Date(dateString);
      return `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')} ${date.toLocaleDateString('vi-VN')}`;
  }

  // Hủy đơn hàng
  window.cancelOrder = function (orderId) {
      if (confirm('Bạn có chắc chắn muốn hủy đơn hàng này?')) {
          fetch(`/account/orders/${orderId}/cancel`, {
              method: 'POST',
              headers: {
                  'Content-Type': 'application/json'
              }
          })
              .then(response => response.json())
              .then(data => {
                  if (data.status === 'ok') {
                      alert('Hủy đơn hàng thành công!');
                      // Reload lại tab hiện tại
                      const activeTab = document.querySelector('#orderHistoryTabs .nav-link.active');
                      if (activeTab) {
                          const status = activeTab.getAttribute('data-status');
                          loadOrdersByStatus(status);
                      }
                      // Cập nhật badge số lượng
                      updateStatusCountBadges();
                  } else {
                      alert('Lỗi: ' + (data.message || 'Không thể hủy đơn hàng'));
                  }
              })
              .catch(error => {
                  alert('Có lỗi xảy ra khi hủy đơn hàng');
              });
      }
  }

  // ========== HOÀN TRẢ HÀNG ==========
  
  // Biến global để lưu trữ ảnh hoàn trả
  window._returnImagesFiles = [];
  
  // Hàm mở modal yêu cầu hoàn trả
  window.openReturnModal = function (orderId) {
    console.log('Opening return modal for order:', orderId);
    
    // Reset form và dữ liệu
    resetReturnForm();
    
    // Load thông tin đơn hàng
    fetch(`/account/orders/${orderId}/detail`)
        .then(res => res.json())
        .then(orderData => {
            if (orderData.status === 'ok' && orderData.data) {
                const order = orderData.data;
                console.log('Order data loaded:', order);
                
                // Set order ID vào form - dùng orderId parameter thay vì từ API response
                setOrderIdInForm(orderId);
                
                // Render danh sách sản phẩm - sửa để truy cập đúng data structure
                console.log('Full order data structure:', order);
                console.log('order.order:', order.order);
                console.log('order.order?.items:', order.order?.items);
                console.log('order.items:', order.items);
                
                const orderItems = order.order?.items || order.items || [];
                console.log('Final orderItems to render:', orderItems);
                console.log('orderItems length:', orderItems.length);
                
                if (orderItems.length === 0) {
                    console.warn('No order items found! This might be a data structure issue.');
                }
                
                renderReturnProductList(orderItems);
                
                // Gắn sự kiện cho các sản phẩm
                attachReturnProductEvents();
                
                // Cập nhật tổng tiền
                updateReturnTotal('returnTotal');
                
                // Hiện nút gửi yêu cầu
                showSubmitReturnButton();
                
                // Mở modal với delay để đảm bảo DOM ready
                setTimeout(() => {
                    const modal = new bootstrap.Modal(document.getElementById('returnModal'));
                    modal.show();
                }, 100);
                
            } else {
                alert('Không thể tải thông tin đơn hàng để hoàn trả!');
            }
        })
        .catch(error => {
            console.error('Error loading order for return:', error);
            alert('Có lỗi xảy ra khi tải thông tin đơn hàng!');
        });
  };
  
     // Hàm reset form hoàn trả
   function resetReturnForm() {
       const returnForm = document.getElementById('returnForm');
       if (returnForm) {
           if (typeof returnForm.reset === 'function') {
               returnForm.reset();
           }
           Array.from(returnForm.elements).forEach(el => el.disabled = false);
       }
       
       // Reset ảnh
       const imagePreviewContainer = document.getElementById('imagePreviewContainer');
       if (imagePreviewContainer) imagePreviewContainer.innerHTML = '';
       window._returnImagesFiles = [];
       
       // Reset các trường khác
       const reasonSelect = document.getElementById('returnReason');
       if (reasonSelect) reasonSelect.value = '';
       
       const descTextarea = document.getElementById('returnDescription');
       if (descTextarea) descTextarea.value = '';
       
       // Ẩn thông báo trạng thái
       const statusNotification = document.getElementById('returnStatusNotification');
       if (statusNotification) {
           statusNotification.style.display = 'none';
       }
       
       // Reset footer nút hủy
       const footer = document.querySelector('#returnModal .modal-footer');
       if (footer) {
           footer.querySelectorAll('#cancelReturnRequestBtn').forEach(btn => btn.remove());
       }
   }
  
  // Hàm set order ID vào form
  function setOrderIdInForm(orderId) {
    const returnForm = document.getElementById('returnForm');
    if (returnForm) {
        returnForm.setAttribute('data-order-id', orderId);
        
        const orderIdInput = returnForm.querySelector('input[name="orderId"]');
        if (orderIdInput) orderIdInput.value = orderId;
        
        const hiddenOrderIdInput = document.getElementById('returnOrderId');
        if (hiddenOrderIdInput) hiddenOrderIdInput.value = orderId;
    }
  }
  
  // Hàm render danh sách sản phẩm hoàn trả
  function renderReturnProductList(orderItems) {
    const productListContainer = document.querySelector('#returnModal .product-selection .row.g-3');
    if (!productListContainer) {
        console.error('Product list container not found');
        return;
    }
    
    if (!orderItems || orderItems.length === 0) {
        productListContainer.innerHTML = '<div class="col-12 text-center text-muted">Không có sản phẩm nào trong đơn hàng</div>';
        return;
    }
    
    productListContainer.innerHTML = orderItems.map((item, idx) => {
        const variant = item.variant || {};
        const images = variant.images || [];
        const imageUrl = images.length > 0 ? images[0].imageUrl : '/images/no-image.png';
        const productName = variant.name || 'Sản phẩm';
        const colorName = variant.colorName || '';
        const sizeName = variant.sizeName || '';
        const attributes = [colorName, sizeName].filter(attr => attr).join(' / ');
        const maxQty = item.quantity || 1;
        const sku = variant.sku || item.sku || 'N/A';
        const itemPrice = item.priceAtPurchase || 0;
        
        return `
            <div class="col-12">
                <div class="d-flex align-items-center gap-3 py-3 px-3 mb-2 product-return-item" 
                     style="border-bottom:1px solid #eee; position:relative;" 
                     data-index="${idx}" 
                     data-price="${itemPrice}" 
                     data-variant-id="${variant.variantId || ''}"
                     data-item-id="${item.id || ''}">
                     <input type="checkbox" class="form-check-input return-product-checkbox">
                     <img src="${imageUrl}" alt="product" class="rounded-3 border" width="60" height="60">
                     <div class="flex-grow-1 d-flex flex-column">
                         <label class="fw-semibold text-primary mb-0">${productName}</label>
                         <span class="text-secondary small">${attributes || 'Không có thuộc tính'}</span>
                         <span class="text-secondary small mt-1">Số lượng:${maxQty}</span>
                         <span class="text-secondary small mt-1">SKU: ${sku}</span>
                     </div>
                     <div class="return-extra-inputs d-flex flex-column align-items-end ms-auto" style="min-width:150px;">
                         <div class="mb-2">
                             <label class="form-label small fw-semibold mb-1">Số lượng hoàn trả:</label>
                             <input type="number" class="form-control form-control-sm rounded-pill return-quantity-input" min="1" max="${maxQty}" value="1">
                             <small class="text-muted">Tối đa: ${maxQty}</small>
                         </div>
                         <div>
                             <label class="form-label small fw-semibold mb-1">Tình trạng sản phẩm:</label>
                             <select class="form-select form-select-sm rounded-pill return-condition-select">
                                 <option value="NEW">Mới</option>
                                 <option value="USED">Đã qua sử dụng</option>
                                 <option value="DAMAGED">Hư hỏng</option>
                             </select>
                         </div>
                     </div>
                 </div>
             </div>
         `;
    }).join('');
  }
  
  // Hàm gắn sự kiện cho các sản phẩm hoàn trả
  function attachReturnProductEvents() {
    // Gắn sự kiện cập nhật tổng tiền
    document.querySelectorAll('#returnModal .product-return-item .return-product-checkbox, #returnModal .product-return-item .return-quantity-input')
        .forEach(el => {
            el.addEventListener('change', function () {
                updateReturnTotal('returnTotal');
            });
        });
    
    // Gắn sự kiện validation số lượng hoàn trả
    document.querySelectorAll('#returnModal .product-return-item .return-quantity-input')
        .forEach(input => {
            input.addEventListener('input', function() {
                validateReturnQuantity(this);
            });
        });
  }
  
     // Hàm validation số lượng hoàn trả
   function validateReturnQuantity(input) {
     const maxQty = parseInt(input.getAttribute('max'));
     const inputValue = parseInt(input.value);
     
     if (inputValue > maxQty) {
         input.value = maxQty;
         input.classList.add('is-invalid');
         showReturnQuantityError(input, `Số lượng hoàn trả không thể vượt quá ${maxQty}`);
     } else if (inputValue < 1) {
         input.value = 1;
         input.classList.add('is-invalid');
         showReturnQuantityError(input, 'Số lượng hoàn trả phải từ 1 trở lên');
     } else {
         input.classList.remove('is-invalid');
         hideReturnQuantityError(input);
     }
     
     // Cập nhật tổng tiền sau khi validate
     updateReturnTotal('returnTotal');
   }
  
  // Hàm hiển thị lỗi số lượng
  function showReturnQuantityError(input, message) {
    let errorDiv = input.parentNode.querySelector('.invalid-feedback');
    if (!errorDiv) {
        errorDiv = document.createElement('div');
        errorDiv.className = 'invalid-feedback';
        input.parentNode.appendChild(errorDiv);
    }
    errorDiv.textContent = message;
    errorDiv.style.display = 'block';
  }
  
  // Hàm ẩn lỗi số lượng
  function hideReturnQuantityError(input) {
    const errorDiv = input.parentNode.querySelector('.invalid-feedback');
    if (errorDiv) {
        errorDiv.style.display = 'none';
    }
  }
  
  // Hàm hiện nút gửi yêu cầu
  function showSubmitReturnButton() {
    const submitReturnBtn = document.getElementById('submitReturnBtn');
    if (submitReturnBtn) {
        submitReturnBtn.style.display = '';
        submitReturnBtn.disabled = false;
    }
  }
  
     // Hàm mở modal hoàn trả
   function openReturnModal() {
     const modal = new bootstrap.Modal(document.getElementById('returnModal'));
     modal.show();
   }
   
   // Hàm kiểm tra xem đơn hàng có thể hoàn trả không
   function canReturnOrder(order) {
       if (!order || !order.status) return false;
       
       // Chỉ cho phép hoàn trả đơn hàng đã giao thành công
       if (order.status !== 'delivered') {
           return { canReturn: false, reason: 'Chỉ có thể hoàn trả đơn hàng đã giao thành công' };
       }
       
       // Kiểm tra thời gian giao hàng (trong vòng 7 ngày)
       if (order.deliveredAt) {
           const deliveredDate = new Date(order.deliveredAt);
           const currentDate = new Date();
           const timeDifference = currentDate.getTime() - deliveredDate.getTime();
           const daysDifference = Math.floor(timeDifference / (1000 * 3600 * 24));
           
           if (daysDifference > 7) {
               return { canReturn: false, reason: 'Đơn hàng đã quá thời hạn hoàn trả (7 ngày)' };
           }
       }
       
       return { canReturn: true, reason: '' };
   }
   
   // Hàm hiển thị thông báo lỗi hoàn trả
   function showReturnError(message) {
       const errorContainer = document.getElementById('returnErrorContainer');
       if (errorContainer) {
           errorContainer.innerHTML = `
               <div class="alert alert-danger alert-dismissible fade show" role="alert">
                   <i class="fas fa-exclamation-triangle me-2"></i>
                   ${message}
                   <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
               </div>
           `;
           errorContainer.style.display = 'block';
       }
   }
   
   // Hàm ẩn thông báo lỗi hoàn trả
   function hideReturnError() {
       const errorContainer = document.getElementById('returnErrorContainer');
       if (errorContainer) {
           errorContainer.style.display = 'none';
       }
   }
   
   // Hàm cập nhật trạng thái nút gửi yêu cầu
   function updateSubmitButtonState() {
       const submitBtn = document.getElementById('submitReturnBtn');
       if (!submitBtn) return;
       
       const selectedProducts = getSelectedReturnProducts();
       const hasValidForm = validateReturnForm().isValid;
       
       if (selectedProducts.length > 0 && hasValidForm) {
           submitBtn.disabled = false;
           submitBtn.classList.remove('btn-secondary');
           submitBtn.classList.add('btn-danger');
           submitBtn.innerHTML = `Gửi yêu cầu hoàn trả (${selectedProducts.length} sản phẩm)`;
       } else {
           submitBtn.disabled = true;
           submitBtn.classList.remove('btn-danger');
           submitBtn.classList.add('btn-secondary');
           submitBtn.innerHTML = 'Gửi yêu cầu hoàn trả';
       }
   }
   
   // Hàm gắn sự kiện real-time validation
   function setupRealTimeValidation() {
       // Validate khi thay đổi lý do
       const reasonSelect = document.getElementById('returnReason');
       if (reasonSelect) {
           reasonSelect.addEventListener('change', updateSubmitButtonState);
       }
       
       // Validate khi thay đổi mô tả
       const descTextarea = document.getElementById('returnDescription');
       if (descTextarea) {
           descTextarea.addEventListener('input', updateSubmitButtonState);
       }
       
       // Validate khi thay đổi sản phẩm
       document.addEventListener('change', function(e) {
           if (e.target.matches('.return-product-checkbox, .return-quantity-input, .return-condition-select')) {
               updateSubmitButtonState();
           }
       });
   }


   // Hàm gửi yêu cầu hoàn trả
   function submitReturnRequest() {
       console.log('Submitting return request...');
       
       // Lấy orderId từ input hidden
       const orderId = document.getElementById('returnOrderId').value;
       console.log('submitReturnRequest - orderId from input:', orderId);
       if (!orderId || orderId === 'undefined') {
           alert('Không thể xác định ID đơn hàng!');
           return;
       }
       
       // Lấy danh sách sản phẩm hoàn trả
       const selectedProducts = getSelectedReturnProducts();
       if (selectedProducts.length === 0) {
           alert('Vui lòng chọn ít nhất 1 sản phẩm để hoàn trả!');
           return;
       }
       
       // Validate form
       const validation = validateReturnForm();
       if (!validation.isValid) {
           alert(validation.message);
           return;
       }
       
       // Hiển thị xác nhận
       const confirmMessage = `Bạn có chắc chắn muốn gửi yêu cầu hoàn trả ${selectedProducts.length} sản phẩm?`;
       if (!confirm(confirmMessage)) {
           return;
       }
       
       // Tạo FormData để gửi cả ảnh
       const formData = createReturnFormData(orderId, selectedProducts);
       
       // Gửi yêu cầu lên server
       sendReturnRequest(formData);
   }
   
   // Hàm lấy danh sách sản phẩm được chọn để hoàn trả
   function getSelectedReturnProducts() {
       const selectedProducts = [];
       document.querySelectorAll('#returnModal .product-return-item').forEach(itemDiv => {
           const checkbox = itemDiv.querySelector('.return-product-checkbox');
           if (checkbox && checkbox.checked) {
               const itemId = itemDiv.getAttribute('data-item-id');
               const variantId = itemDiv.getAttribute('data-variant-id');
               const qtyInput = itemDiv.querySelector('.return-quantity-input');
               const qty = qtyInput ? parseInt(qtyInput.value) : 1;
               const conditionSelect = itemDiv.querySelector('.return-condition-select');
               const condition = conditionSelect ? conditionSelect.value : '';
               const price = parseFloat(itemDiv.getAttribute('data-price')) || 0;
               
               selectedProducts.push({
                   variantId: parseInt(variantId),
                   returnQuantity: qty,
                   productCondition: condition,
                   itemReturnReason: document.getElementById('returnReason').value || 'Lỗi sản phẩm'
               });
           }
       });
       return selectedProducts;
   }
   
   // Hàm validate form hoàn trả
   function validateReturnForm() {
       const reason = document.getElementById('returnReason').value;
       const description = document.getElementById('returnDescription').value;
       
       if (!reason || reason.trim() === '') {
           return { isValid: false, message: 'Vui lòng chọn lý do hoàn trả!' };
       }
       
       if (!description || description.trim() === '') {
           return { isValid: false, message: 'Vui lòng nhập mô tả chi tiết!' };
       }
       
       // Kiểm tra xem có sản phẩm nào được chọn không
       const selectedProducts = getSelectedReturnProducts();
       if (selectedProducts.length === 0) {
           return { isValid: false, message: 'Vui lòng chọn ít nhất 1 sản phẩm để hoàn trả!' };
       }
       
       // Kiểm tra số lượng hoàn trả hợp lệ
       for (let product of selectedProducts) {
           if (product.returnQuantity <= 0) {
               return { isValid: false, message: 'Số lượng hoàn trả phải lớn hơn 0!' };
           }
       }
       
       return { isValid: true, message: '' };
   }
   
   // Hàm tạo FormData cho yêu cầu hoàn trả
   function createReturnFormData(orderId, selectedProducts) {
       const formData = new FormData();
       formData.append('orderId', orderId);
       formData.append('reason', document.getElementById('returnReason').value);
       formData.append('description', document.getElementById('returnDescription').value);
       formData.append('returnType', 'return'); // Mặc định là trả hàng
       formData.append('products', JSON.stringify(selectedProducts));
       
       // Thêm ảnh nếu có
       const images = window._returnImagesFiles ? window._returnImagesFiles.slice(0, 5) : [];
       images.forEach((file, idx) => {
           formData.append('images', file);
       });
       
       return formData;
   }
   
   // Hàm gửi yêu cầu hoàn trả lên server
   function sendReturnRequest(formData) {
       // Disable nút gửi để tránh gửi nhiều lần
       const submitBtn = document.getElementById('submitReturnBtn');
       if (submitBtn) {
           submitBtn.disabled = true;
           submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Đang gửi...';
       }
       
       fetch('/account/return-request', {
           method: 'POST',
           body: formData
       })
       .then(res => res.json())
       .then(data => {
           if (data.status === 'ok') {
               handleReturnRequestSuccess();
           } else {
               handleReturnRequestError(data.message);
           }
       })
       .catch((error) => {
           console.error('Error submitting return request:', error);
           handleReturnRequestError('Có lỗi xảy ra khi gửi yêu cầu hoàn trả!');
       })
       .finally(() => {
           // Re-enable nút gửi
           if (submitBtn) {
               submitBtn.disabled = false;
               const selectedProducts = getSelectedReturnProducts();
               submitBtn.innerHTML = selectedProducts.length > 0 
                   ? `Gửi yêu cầu hoàn trả (${selectedProducts.length} sản phẩm)`
                   : 'Gửi yêu cầu hoàn trả';
           }
       });
   }
   
   // Hàm xử lý khi gửi yêu cầu hoàn trả thành công
   function handleReturnRequestSuccess() {
       const selectedProducts = getSelectedReturnProducts();
       const message = selectedProducts.length === 1 
           ? 'Gửi yêu cầu hoàn trả thành công!' 
           : `Gửi yêu cầu hoàn trả ${selectedProducts.length} sản phẩm thành công!`;
       
       alert(message);
       
       // Đóng modal
       const modal = bootstrap.Modal.getInstance(document.getElementById('returnModal'));
       if (modal) modal.hide();
       
       // Reset form và dữ liệu
       resetReturnForm();
       resetReturnProductSelection();
       
       // Reload orders và cập nhật UI
       reloadOrdersAndUpdateUI();
   }
   
   // Hàm xử lý khi gửi yêu cầu hoàn trả thất bại
   function handleReturnRequestError(message) {
       alert('Lỗi: ' + (message || 'Không gửi được yêu cầu hoàn trả'));
   }
   
   // Hàm reset lựa chọn sản phẩm hoàn trả
   function resetReturnProductSelection() {
       // Reset checkboxes
       document.querySelectorAll('.return-product-checkbox').forEach(checkbox => {
           checkbox.checked = false;
       });
       
       // Reset quantity inputs
       document.querySelectorAll('.return-quantity-input').forEach(input => {
           input.value = 1;
       });
       
       // Reset condition selects
       document.querySelectorAll('.return-condition-select').forEach(select => {
           select.value = 'NEW';
       });
       
       // Reset total
       updateReturnTotal('returnTotal');
   }
   
   // Hàm reload orders và cập nhật UI
   function reloadOrdersAndUpdateUI() {
       // Reload orders
       const activeTab = document.querySelector('#orderHistoryTabs .nav-link.active');
       if (activeTab) {
           const status = activeTab.getAttribute('data-status');
           if (status) {
               loadOrdersByStatus(status);
           }
       }
       
       // Cập nhật badge số lượng
       updateStatusCountBadges();
   }
   
   // Gắn sự kiện cho nút gửi yêu cầu hoàn trả
   const submitReturnBtn = document.getElementById('submitReturnBtn');
   if (submitReturnBtn) {
       submitReturnBtn.onclick = submitReturnRequest;
   }

   // ========== XỬ LÝ ẢNH HOÀN TRẢ ==========
   
   // Hàm xử lý thêm ảnh hoàn trả
   function setupImageHandling() {
       const addImageBtn = document.getElementById('addImageBtn');
       const returnImagesInput = document.getElementById('returnImages');
       const imagePreviewContainer = document.getElementById('imagePreviewContainer');
       
       if (!addImageBtn || !returnImagesInput || !imagePreviewContainer) {
           console.warn('Image handling elements not found');
           return;
       }
       
       // Xử lý click nút thêm ảnh
       addImageBtn.onclick = function () {
           returnImagesInput.click();
       };
       
       // Xử lý khi chọn ảnh
       returnImagesInput.onchange = function (e) {
           handleImageSelection(e.target.files, imagePreviewContainer);
       };
   }
   
   // Hàm xử lý khi chọn ảnh
   function handleImageSelection(files, container) {
       if (!files || files.length === 0) return;
       
       const newFiles = Array.from(files);
       const totalFiles = window._returnImagesFiles.length + newFiles.length;
       
       // Giới hạn tối đa 5 ảnh
       if (totalFiles > 5) {
           alert('Chỉ được chọn tối đa 5 ảnh!');
           return;
       }
       
       // Thêm ảnh mới vào danh sách
       window._returnImagesFiles = window._returnImagesFiles.concat(newFiles);
       
       // Hiển thị preview
       renderImagePreviews(container);
       
       // Reset input
       const returnImagesInput = document.getElementById('returnImages');
       if (returnImagesInput) returnImagesInput.value = '';
   }
   
   // Hàm render preview ảnh
   function renderImagePreviews(container) {
       if (!container) return;
       
       container.innerHTML = '';
       window._returnImagesFiles.forEach((file, index) => {
           const reader = new FileReader();
           reader.onload = function (ev) {
               const imgContainer = document.createElement('div');
               imgContainer.className = 'position-relative d-inline-block me-2 mb-2';
               imgContainer.innerHTML = `
                   <img src="${ev.target.result}" 
                        alt="Ảnh hoàn trả" 
                        class="rounded-3 border" 
                        width="70" height="70" 
                        style="object-fit: cover;">
                   <button type="button" 
                           class="btn btn-sm btn-danger position-absolute top-0 end-0" 
                           style="width: 20px; height: 20px; padding: 0; font-size: 10px;"
                           onclick="removeReturnImage(${index})">
                       ×
                   </button>
               `;
               container.appendChild(imgContainer);
           };
           reader.readAsDataURL(file);
       });
   }
   
   // Hàm xóa ảnh hoàn trả (global để có thể gọi từ HTML)
   window.removeReturnImage = function(index) {
       if (window._returnImagesFiles && window._returnImagesFiles[index]) {
           window._returnImagesFiles.splice(index, 1);
           
           // Re-render preview
           const container = document.getElementById('imagePreviewContainer');
           if (container) {
               renderImagePreviews(container);
           }
       }
   }
   
   // ========== SỰ KIỆN MODAL HOÀN TRẢ ==========
   
   // Hàm setup các sự kiện cho modal hoàn trả
   function setupReturnModalEvents() {
       const returnModal = document.getElementById('returnModal');
       if (!returnModal) return;
       
       // Khi đóng modal
       returnModal.addEventListener('hidden.bs.modal', function() {
           console.log('Return modal hidden');
           
           // Reset form và dữ liệu
           resetReturnForm();
           resetReturnProductSelection();
           
           // Hiện lại nút gửi yêu cầu
           const submitReturnBtn = document.getElementById('submitReturnBtn');
           if (submitReturnBtn) {
               submitReturnBtn.style.display = '';
               submitReturnBtn.disabled = false;
               submitReturnBtn.innerHTML = 'Gửi yêu cầu hoàn trả';
           }
       });
       
       // Khi mở modal
       returnModal.addEventListener('show.bs.modal', function() {
           console.log('Return modal shown');
           
           // Reset dữ liệu cũ
           window._returnImagesFiles = [];
           
           // Reset preview ảnh
           const imagePreviewContainer = document.getElementById('imagePreviewContainer');
           if (imagePreviewContainer) {
               imagePreviewContainer.innerHTML = '';
           }
       });
   }
   
   // ========== KHỞI TẠO HOÀN TRẢ ==========
   
   // Hàm khởi tạo toàn bộ chức năng hoàn trả
   function initializeReturnSystem() {
       console.log('Initializing return system...');
       
       // Setup xử lý ảnh
       setupImageHandling();
       
       // Setup sự kiện modal
       setupReturnModalEvents();
       
       // Setup real-time validation
       setupRealTimeValidation();
       
       // Gắn sự kiện cho nút gửi yêu cầu
       const submitReturnBtn = document.getElementById('submitReturnBtn');
       if (submitReturnBtn) {
           submitReturnBtn.onclick = submitReturnRequest;
       }
       
       // Khởi tạo trạng thái nút gửi
       updateSubmitButtonState();
       
       console.log('Return system initialized successfully');
   }
   
   // Khởi tạo hệ thống hoàn trả khi DOM ready
   if (document.readyState === 'loading') {
       document.addEventListener('DOMContentLoaded', initializeReturnSystem);
   } else {
       initializeReturnSystem();
   }

  // ========== PROFILE FORM ==========
  // Xử lý trường nhập liệu có thể chỉnh sửa khi click
  document.querySelectorAll('.editable-field').forEach(field => {
      const fieldText = field.querySelector('.field-text');
      const fieldEdit = field.querySelector('.field-edit');
      const input = fieldEdit.querySelector('input');

      // Khi click vào text, hiện input để chỉnh sửa
      fieldText.addEventListener('click', function () {
          fieldText.style.display = 'none';
          fieldEdit.style.display = 'block';
          input.focus();
      });
  });

  // Xử lý form cập nhật thông tin
  const updateProfileBtn = document.getElementById('updateProfileBtn');

  /**
   * Hàm kiểm tra các trường thông tin cá nhân
   * @param {string} name - Họ tên người dùng
   * @param {string} phone - Số điện thoại người dùng
   * @return {Object} Kết quả kiểm tra với các thuộc tính isValid và message
   */
  function validateProfileData(name, phone) {
      // Kiểm tra họ tên
      if (!name || name.trim().length === 0) {
          return {
              isValid: false,
              message: 'Vui lòng nhập họ và tên của bạn'
          };
      }

      // Kiểm tra độ dài họ tên
      if (name.trim().length < 2) {
          return {
              isValid: false,
              message: 'Họ tên phải có ít nhất 2 ký tự'
          };
      }

      if (name.trim().length > 50) {
          return {
              isValid: false,
              message: 'Họ tên không được vượt quá 50 ký tự'
          };
      }

      // Kiểm tra số điện thoại nếu có nhập
      if (phone && phone.trim().length > 0) {
          if (!/^0[0-9]{9}$/.test(phone)) {
              return {
                  isValid: false,
                  message: 'Số điện thoại phải có 10 số và bắt đầu bằng số 0'
              };
          }
      }

      // Nếu tất cả đều hợp lệ
      return {
          isValid: true,
          message: ''
      };
  }

  if (updateProfileBtn) {
      updateProfileBtn.addEventListener('click', function () {
          // Lấy giá trị từ các input
          const nameInput = document.getElementById('customerName');
          const phoneInput = document.getElementById('customerPhone');

          const name = nameInput ? nameInput.value.trim() : '';
          const phone = phoneInput ? phoneInput.value.trim() : '';

          // Kiểm tra dữ liệu đầu vào
          const validationResult = validateProfileData(name, phone);
          if (!validationResult.isValid) {
              alert(validationResult.message);
              return;
          }

          // Hiển thị trạng thái đang xử lý
          const originalBtnText = updateProfileBtn.innerHTML;
          updateProfileBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin me-2"></i>Đang cập nhật...';
          updateProfileBtn.disabled = true;

          // Chuẩn bị dữ liệu để gửi
          const data = {
              name: name,
              phone: phone
          };

          // Gửi request cập nhật
          fetch('/account/update-profile', {
              method: 'POST',
              headers: {
                  'Content-Type': 'application/json'
              },
              body: JSON.stringify(data)
          })
              .then(response => response.json())
              .then(result => {
                  if (result.status === 'ok') {
                      // Cập nhật lại text hiển thị
                      document.querySelectorAll('.editable-field').forEach(field => {
                          const fieldName = field.getAttribute('data-field');
                          const fieldText = field.querySelector('.field-text');
                          const input = field.querySelector('input');

                          if (fieldName === 'name' && name) {
                              fieldText.textContent = name;
                          } else if (fieldName === 'phone') {
                              // Nếu phone có giá trị thì hiển thị, nếu không thì hiện "Chưa cập nhật"
                              fieldText.textContent = phone || 'Chưa cập nhật';
                          }

                          // Hiển thị lại text, ẩn input
                          fieldText.style.display = '';
                          field.querySelector('.field-edit').style.display = 'none';
                      });

                      // Hiển thị thông báo với Toast
                      alert('Thành công', 'Cập nhật thông tin thành công!');
                  } else {
                      // Hiển thị lỗi nếu có với Toast
                      const errorMessage = result.message || 'Có lỗi xảy ra khi cập nhật thông tin';
                      alert('Lỗi', errorMessage);
                  }

                  // Khôi phục trạng thái nút
                  updateProfileBtn.innerHTML = originalBtnText;
                  updateProfileBtn.disabled = false;
              })
              .catch(error => {
                  alert('Có lỗi xảy ra khi cập nhật thông tin');

                  // Khôi phục trạng thái nút
                  updateProfileBtn.innerHTML = originalBtnText;
                  updateProfileBtn.disabled = false;
              });
      });
  }

  // Event listeners cho order history tabs
  document.querySelectorAll('#orderHistoryTabs button[data-bs-toggle="tab"]').forEach(tab => {
      tab.addEventListener('shown.bs.tab', function (e) {
          const status = this.getAttribute('data-status');
          if (status) {
              loadOrdersByStatus(status);
          }
      });
  });

  // Load đơn hàng cho tab đầu tiên khi vào trang lịch sử đơn hàng
  const orderHistoryTab = document.getElementById('v-pills-order-history-tab');
  if (orderHistoryTab) {
      orderHistoryTab.addEventListener('shown.bs.tab', function () {
          // Load tab đầu tiên (pending) ngay khi vào trang lịch sử đơn hàng
          loadOrdersByStatus('pending');
      });
  }

  // Khởi tạo trang - gộp vào event listener chính ở cuối file

// Đảm bảo openViewReturnRequestModal là global, ngoài mọi function
window.openViewReturnRequestModal = function(orderId) {
  console.log('=== DEBUG: openViewReturnRequestModal for orderId: ' + orderId + ' ===');
  
  fetch(`/account/return-request/${orderId}`)
      .then(res => res.json())
      .then(data => {
          console.log('Return request data:', data);
          
          if (data.status === 'ok' && data.data) {
              const dto = data.data;
              console.log('Return request DTO:', dto);
              console.log('Return items:', dto.returnItems);
              
              fetch(`/account/orders/${orderId}/detail`)
                  .then(res => res.json())
                  .then(orderData => {
                      console.log('Order detail data:', orderData);
                      
                      if (orderData.status === 'ok' && orderData.data) {
                          const orderItems = orderData.data.items || [];
                          console.log('Order items:', orderItems);
                          
                          const returnForm = document.getElementById('returnForm');
                          if (returnForm) {
                              Array.from(returnForm.elements).forEach(el => el.disabled = true);
                              const reasonSelect = returnForm.querySelector('select[required]');
                              if (reasonSelect) reasonSelect.value = dto.returnReason || '';
                              const descTextarea = returnForm.querySelector('textarea[required]');
                              if (descTextarea) descTextarea.value = dto.returnNote || '';
                              
                              const imagePreviewContainer = document.getElementById('imagePreviewContainer');
                              if (imagePreviewContainer) {
                                  imagePreviewContainer.innerHTML = '';
                                  if (dto.returnImages) {
                                      dto.returnImages.split(',').forEach(url => {
                                          imagePreviewContainer.innerHTML += `<img src="${url}" class="rounded-3 border" width="80" height="80" style="object-fit:cover; margin-right:8px;">`;
                                      });
                                  }
                              }
                              
                              // Render toàn bộ sản phẩm của đơn hàng, tick đúng sản phẩm đã hoàn trả
                              const productListContainer = document.querySelector('#returnModal .product-selection .row.g-3');
                              console.log('Product list container found:', !!productListContainer);
                              console.log('Order items length:', orderItems.length);
                              console.log('Return items length:', dto.returnItems ? dto.returnItems.length : 0);
                              
                              if (productListContainer) {
                                  console.log('Rendering products...');
                                  productListContainer.innerHTML = orderItems.map((item, idx) => {
                                      const variant = item.variant || {};
                                      const images = variant.images || [];
                                      const imageUrl = images.length > 0 ? images[0].imageUrl : '/images/no-image.png';
                                      const productName = variant.name || 'Sản phẩm';
                                      const colorName = variant.colorName || '';
                                      const sizeName = variant.sizeName || '';
                                      const attributes = [colorName, sizeName].filter(attr => attr).join(' / ');
                                      
                                      // Kiểm tra sản phẩm này có trong returnItems không
                                      const returnItem = (dto.returnItems || []).find(ri => String(ri.variantId) === String(variant.variantId));
                                      const isReturned = !!returnItem;
                                      const returnQuantity = isReturned ? returnItem.returnQuantity : item.quantity;
                                      const productCondition = isReturned ? returnItem.productCondition : 'NEW';
                                      
                                      console.log(`Item ${idx}: variantId=${variant.variantId}, isReturned=${isReturned}, returnQuantity=${returnQuantity}, productCondition=${productCondition}`);
                                      
                                      return `
                                          <div class="col-12">
                                              <div class="d-flex align-items-center gap-3 py-2 px-3 mb-2 product-return-item" style="border-bottom:1px solid #eee; position:relative;" data-index="${idx}" data-price="${item.priceAtPurchase}" data-variant-id="${variant.variantId || ''}">
                                                  <input type="checkbox" class="form-check-input return-product-checkbox" ${isReturned ? 'checked' : ''} disabled>
                                                  <img src="${imageUrl}" alt="product" class="rounded-3 border" width="60" height="60">
                                                  <div class="flex-grow-1 d-flex flex-column flex-md-row align-items-md-center gap-2">
                                                      <label class="fw-semibold text-primary mb-0">${productName}</label>
                                                      <span class="text-secondary small">${attributes || 'Không có thuộc tính'}</span>
                                                      <span class="text-secondary small">x${returnQuantity}</span>
                                                  </div>
                                                  <div class="return-extra-inputs d-flex flex-column align-items-end ms-auto" style="display:flex; min-width:130px;">
                                                      <input type="number" class="form-control form-control-sm rounded-pill return-quantity-input mb-1" min="1" max="${item.quantity}" value="${returnQuantity}" disabled>
                                                      <select class="form-select form-select-sm rounded-pill return-condition-select mb-1" disabled>
                                                          <option value="NEW" ${productCondition === 'NEW' ? 'selected' : ''}>Mới</option>
                                                          <option value="USED" ${productCondition === 'USED' ? 'selected' : ''}>Đã qua sử dụng</option>
                                                          <option value="DAMAGED" ${productCondition === 'DAMAGED' ? 'selected' : ''}>Hư hỏng</option>
                                                      </select>
                                                  </div>
                                              </div>
                                          </div>
                                      `;
                                  }).join('');
                                  console.log('Products rendered successfully');
                              } else {
                                  console.error('Product list container not found!');
                              }
                              
                              // Tính tổng tiền hoàn trả đúng dựa trên returnItems
                              let totalRefund = 0;
                              if (dto.returnItems && dto.returnItems.length > 0) {
                                  dto.returnItems.forEach(returnItem => {
                                      if (returnItem.price && returnItem.returnQuantity) {
                                          // Chuyển BigDecimal thành số JavaScript
                                          const price = parseFloat(returnItem.price) || 0;
                                          const itemTotal = price * returnItem.returnQuantity;
                                          totalRefund += itemTotal;
                                          console.log(`Return item: variantId=${returnItem.variantId}, price=${price}, quantity=${returnItem.returnQuantity}, itemTotal=${itemTotal}`);
                                      }
                                  });
                              }
                              
                              console.log('Total refund calculated:', totalRefund);
                              
                              const returnTotalEl = document.getElementById('returnTotal');
                              if (returnTotalEl) {
                                  returnTotalEl.textContent = formatCurrency(totalRefund) + 'đ';
                              }
                          }
                      }
                      
                      // Ẩn nút gửi yêu cầu hoàn trả
                      const submitReturnBtn = document.getElementById('submitReturnBtn');
                      if (submitReturnBtn) submitReturnBtn.style.display = 'none';
                      
                      // Hiển thị thông báo trạng thái
                      const statusNotification = document.getElementById('returnStatusNotification');
                      const statusAlert = document.getElementById('returnStatusAlert');
                      const statusIcon = document.getElementById('returnStatusIcon');
                      const statusText = document.getElementById('returnStatusText');
                      
                      if (statusNotification && statusAlert && statusIcon && statusText) {
                          statusNotification.style.display = 'block';
                          
                          // Xác định trạng thái và hiển thị thông báo tương ứng
                          let alertClass = '';
                          let iconClass = '';
                          let message = '';
                          
                          switch (dto.returnStatus) {
                              case 'APPROVED':
                                  alertClass = 'alert-info';
                                  iconClass = 'fas fa-check-circle text-info';
                                  message = 'Admin đã duyệt yêu cầu trả hàng';
                                  break;
                              case 'COMPLETED':
                                  alertClass = 'alert-success';
                                  iconClass = 'fas fa-check-circle text-success';
                                  message = 'Yêu cầu trả hàng được chấp thuận';
                                  break;
                              case 'REJECTED':
                                  alertClass = 'alert-danger';
                                  iconClass = 'fas fa-times-circle text-danger';
                                  message = 'Admin đã từ chối yêu cầu trả hàng';
                                  break;
                              case 'CANCELLED':
                                  alertClass = 'alert-warning';
                                  iconClass = 'fas fa-times-circle text-warning';
                                  message = 'Yêu cầu trả hàng đã bị hủy';
                                  break;
                              default:
                                  statusNotification.style.display = 'none';
                                  break;
                          }
                          
                          if (alertClass && iconClass && message) {
                              statusAlert.className = `alert ${alertClass}`;
                              statusIcon.className = iconClass;
                              statusText.textContent = message;
                          }
                      }
                      
                      // Xử lý nút huỷ yêu cầu hoàn trả
                      const footer = document.querySelector('#returnModal .modal-footer');
                      if (footer) {
                          footer.querySelectorAll('#cancelReturnRequestBtn').forEach(btn => btn.remove());
                          if (dto.returnStatus === 'PENDING') {
                              const cancelBtn = document.createElement('button');
                              cancelBtn.type = 'button';
                              cancelBtn.className = 'btn btn-danger';
                              cancelBtn.id = 'cancelReturnRequestBtn';
                              cancelBtn.textContent = 'Huỷ yêu cầu hoàn trả';
                              cancelBtn.onclick = function() {
                                  if (confirm('Bạn có chắc chắn muốn huỷ yêu cầu hoàn trả này?')) {
                                      fetch(`/account/return-request/${orderId}/cancel`, {
                                          method: 'POST',
                                          headers: { 'Content-Type': 'application/json' }
                                      })
                                      .then(res => res.json())
                                      .then(data => {
                                          if (data.status === 'ok') {
                                              const modalEl = document.getElementById('returnModal');
                                              const reloadAfterClose = function() {
                                                  const activeTab = document.querySelector('#orderHistoryTabs .nav-link.active');
                                                  if (activeTab) {
                                                      const status = activeTab.getAttribute('data-status');
                                                      if (status) loadOrdersByStatus(status);
                                                  }
                                                  modalEl.removeEventListener('hidden.bs.modal', reloadAfterClose);
                                              };
                                              modalEl.addEventListener('hidden.bs.modal', reloadAfterClose);
                                              alert('Đã huỷ yêu cầu hoàn trả!');
                                              const modal = bootstrap.Modal.getInstance(modalEl);
                                              if (modal) modal.hide();
                                          } else {
                                              alert('Không thể huỷ yêu cầu hoàn trả!');
                                          }
                                      })
                                      .catch(() => {
                                          alert('Có lỗi xảy ra khi huỷ yêu cầu hoàn trả!');
                                      });
                                  }
                              };
                              footer.appendChild(cancelBtn);
                          }
                      }
                      
                      const modal = new bootstrap.Modal(document.getElementById('returnModal'));
                      modal.show();
                  });
          } else {
              alert('Không tìm thấy yêu cầu hoàn trả!');
          }
      });
};

// Function xem chi tiết return request
window.viewReturnRequest = function(orderId) {
    console.log('Viewing return request for orderId:', orderId);
    
    fetch(`/account/return-request/${orderId}`)
    .then(response => response.json())
    .then(data => {
        if (data.status === 'ok' && data.data) {
            const returnRequest = data.data;
            
            // Hiển thị thông tin return request
            let statusText = '';
            let statusClass = '';
            
            switch(returnRequest.returnStatus) {
                case 'pending':
                    statusText = 'Chờ xử lý';
                    statusClass = 'warning';
                    break;
                case 'approved':
                    statusText = 'Đã duyệt';
                    statusClass = 'success';
                    break;
                case 'rejected':
                    statusText = 'Đã từ chối';
                    statusClass = 'danger';
                    break;
                case 'completed':
                    statusText = 'Hoàn tất';
                    statusClass = 'info';
                    break;
                default:
                    statusText = 'Không xác định';
                    statusClass = 'secondary';
            }
            
            const message = `
                <div class="text-center">
                    <h5 class="mb-3">Chi tiết yêu cầu trả hàng</h5>
                    <div class="alert alert-${statusClass}">
                        <strong>Trạng thái:</strong> ${statusText}
                    </div>
                    <div class="text-start">
                        <p><strong>Lý do trả hàng:</strong> ${returnRequest.returnReason || 'Không có'}</p>
                        <p><strong>Ghi chú:</strong> ${returnRequest.returnNote || 'Không có'}</p>
                        <p><strong>Ngày yêu cầu:</strong> ${returnRequest.requestDate || 'Không có'}</p>
                        ${returnRequest.refundAmount ? `<p><strong>Số tiền hoàn trả:</strong> ${returnRequest.refundAmount}đ</p>` : ''}
                    </div>
                </div>
            `;
            
            alert(message);
        } else {
            alert('Không thể tải thông tin yêu cầu trả hàng');
        }
    })
    .catch(error => {
        console.error('Error loading return request:', error);
        alert('Có lỗi xảy ra khi tải thông tin yêu cầu trả hàng');
    });
};

// Thêm lại logic modal huỷ đơn hàng với textarea lý do và xử lý xác nhận
window.openCancelOrderModal = function (orderId) {
  const cancelReasonTextarea = document.getElementById('cancelReason');
  if (cancelReasonTextarea) {
      cancelReasonTextarea.value = '';
  }
  window.currentCancelOrderId = orderId;
  const modal = new bootstrap.Modal(document.getElementById('cancelOrderModal'));
  modal.show();
}
window.confirmCancelOrder = function () {
  const orderId = window.currentCancelOrderId;
  if (!orderId) {
      alert('Không tìm thấy ID đơn hàng!');
      return;
  }
  const cancelReason = document.getElementById('cancelReason').value.trim();
  if (!cancelReason) {
      alert('Vui lòng nhập lý do hủy đơn hàng!');
      return;
  }
  fetch(`/account/orders/${orderId}/cancel`, {
      method: 'POST',
      headers: {
          'Content-Type': 'application/json'
      },
      body: JSON.stringify({
          reason: cancelReason
      })
  })
  .then(response => response.json())
  .then(data => {
      if (data.status === 'ok') {
          alert('Hủy đơn hàng thành công!');
          const modal = bootstrap.Modal.getInstance(document.getElementById('cancelOrderModal'));
          if (modal) {
              modal.hide();
          }
          
          // Reload lại danh sách đơn hàng để cập nhật trạng thái
          const activeTab = document.querySelector('#orderHistoryTabs .nav-link.active');
          if (activeTab) {
              const status = activeTab.getAttribute('data-status');
              if (status) {
                  loadOrdersByStatus(status);
              }
          }
          
          // Nếu đang xem chi tiết đơn hàng, reload lại modal chi tiết
          const orderDetailModal = document.getElementById('orderDetailModal');
          if (orderDetailModal && orderDetailModal.classList.contains('show')) {
              // Chỉ cập nhật nội dung, không mở modal mới
              fetch(`/account/orders/${orderId}/detail`)
                  .then(response => response.json())
                  .then(data => {
                      if (data.status === 'ok' && data.data) {
                          populateOrderDetailModal(data.data);
                      }
                  })
                  .catch(error => {
                      console.error('Lỗi khi reload chi tiết đơn hàng:', error);
                  });
          }
      } else {
          alert('Lỗi: ' + (data.message || 'Không thể hủy đơn hàng'));
      }
  })
  .catch(error => {
      alert('Có lỗi xảy ra khi hủy đơn hàng');
  });
}

// ========== NEW WORKFLOW FUNCTIONS ==========

// Global variables for current order
let currentOrderForAction = null;

// Show cancel order modal
function showCancelOrderModal(orderId) {
    // Fetch order details and permissions
    fetch(`/account/orders/${orderId}/permissions`)
    .then(response => response.json())
    .then(data => {
        if (data.status === 'ok' && data.data.canCancel) {
            currentOrderForAction = orderId;
            
            // Populate modal with order info
            fetch(`/account/orders/${orderId}/detail`)
            .then(response => response.json())
            .then(orderData => {
                if (orderData.status === 'ok') {
                    const order = orderData.data.order;
                    document.getElementById('cancelOrderId').textContent = '#' + order.orderId;
                    document.getElementById('cancelOrderAmount').textContent = formatCurrency(order.finalAmount) + 'đ';
                    
                    const statusBadge = document.getElementById('cancelOrderStatus');
                    statusBadge.textContent = getOrderStatusVN(order.status);
                    statusBadge.className = `badge bg-${getStatusColor(order.status)}`;
                    
                    // Show modal
                    const modal = new bootstrap.Modal(document.getElementById('cancelOrderModal'));
                    modal.show();
                }
            });
        } else {
            alert('Không thể hủy đơn hàng này. Chỉ có thể hủy đơn hàng ở trạng thái "Chờ xác nhận".');
        }
    })
    .catch(error => {
        console.error('Error:', error);
        alert('Có lỗi xảy ra khi kiểm tra quyền hủy đơn hàng');
    });
}

// Show return request modal - Global function để gọi từ HTML
window.showReturnRequestModal = function(orderId) {
    console.log('showReturnRequestModal called with orderId:', orderId);
    
    // Kiểm tra quyền hoàn trả trực tiếp từ đơn hàng
    fetch(`/account/orders/${orderId}/detail`)
    .then(response => response.json())
    .then(data => {
        console.log('Order detail response:', data);
        
        if (data.status === 'ok' && data.data) {
            const orderData = data.data;
            console.log('Order data:', orderData);
            
            // Kiểm tra quyền hoàn trả từ API response
            console.log('Checking return permissions:', {
                canReturn: orderData.canReturn,
                daysLeft: orderData.daysLeftForReturn,
                trackingInfo: orderData.trackingInfo
            });
            
            // Kiểm tra đơn giản: chỉ khi canReturn = true và daysLeft > 0
            if (orderData.canReturn === true && orderData.daysLeftForReturn > 0) {
                console.log('Order can be returned. Opening return modal...');
                console.log(`Days left for return: ${orderData.daysLeftForReturn}`);
                
                // Mở modal hoàn trả
                console.log('Calling openReturnModal with orderId:', orderId);
                window.openReturnModal(orderId);
                
            } else {
                console.log('Order cannot be returned');
                
                // Hiển thị thông báo chi tiết
                let errorMessage = 'Không thể yêu cầu trả hàng cho đơn hàng này!';
                
                if (orderData.daysLeftForReturn === 0) {
                    errorMessage = 'Đã hết thời gian yêu cầu trả hàng (7 ngày kể từ khi nhận hàng)';
                } else if (orderData.trackingInfo && orderData.trackingInfo.trim() !== '') {
                    errorMessage = `Không thể yêu cầu trả hàng: ${orderData.trackingInfo}`;
                } else if (orderData.canReturn === false) {
                    errorMessage = 'Đơn hàng này không đủ điều kiện để yêu cầu trả hàng';
                }
                
                console.log('Final error message:', errorMessage);
                alert(errorMessage);
            }
            
        } else {
            console.error('Order detail response error:', data);
            alert('Không thể tải thông tin đơn hàng để kiểm tra quyền hoàn trả!');
        }
    })
    .catch(error => {
        console.error('Error checking return permissions:', error);
        alert('Có lỗi xảy ra khi kiểm tra quyền trả hàng');
    });
};




// Event listeners setup
document.addEventListener('DOMContentLoaded', function() {
    // Cancel order modal events
    const confirmCancelBtn = document.getElementById('confirmCancelBtn');
    if (confirmCancelBtn) {
        confirmCancelBtn.addEventListener('click', function() {
            if (currentOrderForAction) {
                const reason = document.getElementById('cancelReason').value;
                const customReason = document.getElementById('customCancelReason').value;
                
                let finalReason = '';
                if (reason === 'Khác') {
                    finalReason = customReason || 'Khác';
                } else {
                    finalReason = reason || 'Khách hàng hủy đơn hàng';
                }
                
                // Call API to cancel order
                const formData = new FormData();
                formData.append('reason', finalReason);
                
                fetch(`/account/orders/${currentOrderForAction}/cancel`, {
                    method: 'POST',
                    body: formData
                })
                .then(response => response.json())
                .then(data => {
                    if (data.status === 'ok') {
                        alert('Đã hủy đơn hàng thành công!');
                        
                        // Hide modal
                        const modal = bootstrap.Modal.getInstance(document.getElementById('cancelOrderModal'));
                        if (modal) {
                            modal.hide();
                        }
                        
                        // Reload orders
                        const activeTab = document.querySelector('#orderHistoryTabs .nav-link.active');
                        if (activeTab) {
                            loadOrdersByStatus(activeTab.getAttribute('data-status'));
                        }
                        
                        // Cập nhật badge số lượng
                        updateStatusCountBadges();
                        
                        // Reset form
                        document.getElementById('cancelReason').value = '';
                        document.getElementById('customCancelReason').value = '';
                        document.getElementById('customCancelReasonGroup').style.display = 'none';
                        currentOrderForAction = null;
                    } else {
                        alert('Lỗi: ' + data.message);
                    }
                })
                .catch(error => {
                    console.error('Error:', error);
                    alert('Có lỗi xảy ra khi hủy đơn hàng');
                });
            }
        });
    }
    
    // Cancel reason dropdown change event
    const cancelReason = document.getElementById('cancelReason');
    if (cancelReason) {
        cancelReason.addEventListener('change', function() {
            const customGroup = document.getElementById('customCancelReasonGroup');
            if (this.value === 'Khác') {
                customGroup.style.display = 'block';
            } else {
                customGroup.style.display = 'none';
            }
        });
    }
    
    // Setup search and filter
    setupSearchAndFilter();
    
    // Cập nhật badge số lượng khi trang load
    updateStatusCountBadges();
    
    // Load orders cho tab đầu tiên
    loadOrdersByStatus('all');
    
    // Xử lý tab navigation
    document.querySelectorAll('#orderHistoryTabs .nav-link').forEach(tab => {
        tab.addEventListener('click', function(e) {
            e.preventDefault();
            
            // Remove active class từ tất cả tabs
            document.querySelectorAll('#orderHistoryTabs .nav-link').forEach(t => t.classList.remove('active'));
            document.querySelectorAll('#orderHistoryContent .tab-pane').forEach(p => p.classList.remove('active', 'show'));
            
            // Add active class cho tab được click
            this.classList.add('active');
            const targetId = this.getAttribute('href');
            const targetPane = document.querySelector(targetId);
            if (targetPane) {
                targetPane.classList.add('active', 'show');
            }
            
            // Load orders cho status tương ứng
            const status = this.getAttribute('data-status');
            if (status) {
                loadOrdersByStatus(status);
            }
        });
    });
});

// Enhanced search and filter functionality
let searchTimeout;
function setupSearchAndFilter() {
    const searchInput = document.getElementById('orderSearchInput');
    const dateFromFilter = document.getElementById('dateFromFilter');
    const dateToFilter = document.getElementById('dateToFilter');
    
    if (searchInput) {
        searchInput.addEventListener('input', function() {
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(() => {
                applyFilters();
            }, 300);
        });
    }
    
    if (dateFromFilter) {
        dateFromFilter.addEventListener('change', applyFilters);
    }
    
    if (dateToFilter) {
        dateToFilter.addEventListener('change', applyFilters);
    }
}

function applyFilters() {
    const activeTab = document.querySelector('#orderHistoryTabs .nav-link.active');
    if (activeTab) {
        loadOrdersByStatus(activeTab.getAttribute('data-status'));
        // Cập nhật badge số lượng
        updateStatusCountBadges();
    }
}

function getFilterParams() {
    const search = document.getElementById('orderSearchInput')?.value || '';
    const dateFrom = document.getElementById('dateFromFilter')?.value || '';
    const dateTo = document.getElementById('dateToFilter')?.value || '';
    
    const params = new URLSearchParams();
    if (search) params.append('search', search);
    if (dateFrom) params.append('dateFrom', dateFrom);
    if (dateTo) params.append('dateTo', dateTo);
    return params.toString();
}