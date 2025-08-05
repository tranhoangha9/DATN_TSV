// ====== GLOBAL SCOPE: Đặt ở đầu file, ngoài cùng ======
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
    
    // Tính số ngày chênh lệch
    const timeDifference = currentDate.getTime() - deliveredDate.getTime();
    const daysDifference = Math.floor(timeDifference / (1000 * 3600 * 24));
    
    console.log('=== Return Time Check ===');
    console.log('Order ID:', order.orderId);
    console.log('Delivered date:', deliveredDate);
    console.log('Current date:', currentDate);
    console.log('Days difference:', daysDifference);
    
    // Trả về true nếu trong vòng 5 ngày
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

  function loadOrdersByStatus(status) {
      const orderListId = status + 'Orders';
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
      // Nếu là tab 'cancelled', lấy cả các status 'cancelled', 'đã huỷ', 'da huy', 'da hủy'... (không phân biệt hoa thường, có dấu)
      if (status === 'cancelled') {
          filteredOrders = orders.filter(order => {
              const s = (order.status || '').toLowerCase();
              return s === 'cancelled' || s === 'đã huỷ' || s === 'da huy' || s === 'da hủy';
          });
      }
      // Các tab khác giữ nguyên
      const orderCards = filteredOrders.map(order => createOrderCard(order, status)).join('');
      container.innerHTML = `<div class="row gy-4">${orderCards}</div>`;
  }

  function displayEmptyOrders(container, status) {
      const messages = {
          'all': { icon: 'list', text: 'Chưa có đơn hàng nào' },
          'pending': { icon: 'clock', text: 'Chưa có đơn hàng nào đang chờ xác nhận' },
          'processing': { icon: 'gear', text: 'Chưa có đơn hàng nào đang xử lý' },
          'shipped': { icon: 'truck', text: 'Chưa có đơn hàng nào đang giao' },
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
  }

  function createOrderCard(order, status) {
      const statusColors = {
          'pending': 'secondary',
          'confirmed': 'info',
          'processing': 'primary',
          'shipping': 'primary',
          'delivered': 'success',
          'cancelled': 'danger',
          'returned': 'warning'
      };
      const statusLabels = {
          'pending': 'Chờ xác nhận',
          'confirmed': 'Đã xác nhận',
          'processing': 'Đang xử lý',
          'shipping': 'Đang giao',
          'delivered': 'Đã giao',
          'cancelled': 'Đã huỷ',
          'returned': 'Trả hàng'
      };
      // Normalize status về lowercase và gộp các status huỷ về 1
      let statusKey = (order.status || '').toLowerCase();
      if (['cancelled', 'đã huỷ', 'da huy', 'da hủy'].includes(statusKey)) {
          statusKey = 'cancelled';
      }
      const color = statusColors[statusKey] || 'secondary';
      const label = statusLabels[statusKey] || order.status;
      
      let returnBtnHtml = '';
      if (order.status === 'delivered') {
          // Kiểm tra thời gian: chỉ hiển thị nút hoàn trả nếu trong vòng 1 ngày
          if (canReturnOrder(order)) {
              returnBtnHtml = `<button class="btn btn-danger rounded-pill px-4 fw-bold" onclick="openReturnModal(${order.orderId})">Hoàn trả hàng</button>`;
          } else {
              returnBtnHtml = `<button class="btn btn-outline-secondary rounded-pill px-4 fw-bold me-2" disabled>Hết thời gian hoàn trả</button>`;
          }
      } else if (order.status === 'returned') {
          // Đơn hàng đã trả hàng - luôn hiển thị button để xem chi tiết return request
          returnBtnHtml = `<button class="btn btn-secondary rounded-pill px-4 fw-bold me-2" onclick="openViewReturnRequestModal(${order.orderId})">Đã yêu cầu hoàn trả</button>`;
      }
      
      // Lấy tổng số lượng sản phẩm từ API (order.totalQuantity)
      const totalQuantity = typeof order.totalQuantity === 'number' ? order.totalQuantity : 0;
      return `
          <div class="col-12">
              <div class="card rounded-4 border-0 shadow-sm mb-4">
                  <div class="card-header bg-${color} text-white rounded-top-4 d-flex justify-content-between align-items-center" style="min-height: 70px; padding-left: 2rem; padding-right: 2rem;">
                      <div>
                          <div class="fw-bold text-white">#${order.orderId}</div>
                          <div class="text-white fw-semibold small mt-1">Ngày đặt: ${formatDate(order.createdAt)} | Số lượng: ${totalQuantity}</div>
                      </div>
                      <span class="badge bg-white text-${color} fw-semibold px-4 py-2 rounded-pill">${label}</span>
                  </div>
                  <!-- Không còn phần card-body hiển thị sản phẩm ở ngoài -->
                  <div class="card-footer bg-light d-flex align-items-center rounded-bottom-4">
                      <div class="d-flex gap-2">
                          <button class="btn btn-outline-dark rounded-pill px-4 fw-bold" onclick="loadOrderDetail(${order.orderId})">Xem chi tiết đơn hàng</button>
                          ${(order.status === 'pending' || order.status === 'processing') ? `<button class="btn btn-danger rounded-pill px-4 fw-bold" onclick="openCancelOrderModal(${order.orderId})">Hủy đơn hàng</button>` : ''}
                          ${returnBtnHtml}
                      </div>
                      <div class="ms-auto fw-bold fs-5">${formatCurrency(order.finalAmount)}đ</div>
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
      fetch(`/account/orders/${orderId}/detail`)
          .then(response => response.json())
          .then(data => {
              if (data.status === 'ok' && data.data) {
                  populateOrderDetailModal(data.data);
                  // Mở modal
                  const modal = new bootstrap.Modal(document.getElementById('orderDetailModal'));
                  modal.show();
              } else {
                  alert('Không thể tải chi tiết đơn hàng: ' + (data.message || 'Lỗi không xác định'));
              }
          })
          .catch(error => {
              alert('Có lỗi xảy ra khi tải chi tiết đơn hàng');
          });
  };

  function populateOrderDetailModal(order) {
      document.getElementById('orderDetailModalLabel').textContent = `Chi tiết đơn hàng #${order.orderId}`;
      // Lấy thông tin người nhận, số điện thoại, địa chỉ
      let customerName = 'Không có thông tin';
      let customerPhone = 'Không có thông tin';
      let customerAddress = 'Không có thông tin';
      
      // Lấy từ shipping address
      if (order.shippingName) {
          customerName = order.shippingName;
      }
      if (order.shippingPhone) {
          customerPhone = order.shippingPhone;
      }
      if (order.shippingAddress) {
          customerAddress = order.shippingAddress;
      }
      
      // Debug: Log để kiểm tra dữ liệu
      console.log('Order data:', order);
      console.log('Shipping info:', {
          name: order.shippingName,
          phone: order.shippingPhone,
          address: order.shippingAddress
      });
      
      // Lấy email từ customer
      let customerEmail = 'Không có thông tin';
      if (order.customerEmail) {
          customerEmail = order.customerEmail;
      }
      
      // Lấy phương thức thanh toán
      let paymentType = 'Không có thông tin';
      if (order.paymentType) {
          if (order.paymentType === 'VNPAY') {
              // Kiểm tra payment status để hiển thị đúng
              if (order.paymentStatus === 'completed') {
                  paymentType = 'Chuyển khoản (ĐÃ THANH TOÁN)';
              } else {
                  paymentType = 'Chuyển khoản (CHƯA THANH TOÁN)';
              }
          } else if (order.paymentType === 'COD') {
              paymentType = 'COD';
          } else {
              paymentType = order.paymentType;
          }
      }
      const modalBody = document.getElementById('orderDetailModalBody');
      modalBody.innerHTML = `
          <div class="row mb-4">
              <div class="col-md-6">
                  <div class="mb-2"><span class="fw-semibold">Ngày đặt hàng:</span></div>
                  <div class="mb-3">${formatDate(order.createdAt)}</div>
                  <div class="mb-2"><span class="fw-semibold">Tên người nhận:</span></div>
                  <div class="mb-3">${customerName}</div>
                  <div class="mb-2"><span class="fw-semibold">Số điện thoại:</span></div>
                  <div class="mb-3">${customerPhone}</div>
                  <div class="mb-2"><span class="fw-semibold">Địa chỉ giao hàng:</span></div>
                  <div>${customerAddress}</div>
              </div>
              <div class="col-md-6">
                  <div class="mb-2"><span class="fw-semibold">Phương thức thanh toán:</span></div>
                  <div class="mb-3">${paymentType}</div>
                  <div class="mb-2"><span class="fw-semibold">Email:</span></div>
                  <div class="mb-3">${customerEmail}</div>
                  <div class="mb-2"><span class="fw-semibold">Ghi chú:</span></div>
                  <div>${order.note || '-'}</div>
              </div>
          </div>
          <div class="mb-4">
              <h5 class="fw-bold mb-3">Tình trạng đơn hàng</h5>
              <div id="orderStatusHistory" class="mb-3"></div>
          </div>
          <div class="table-responsive">
              <table class="table align-middle bg-white rounded-4 overflow-hidden">
                  <thead class="table-light">
                      <tr>
                          <th>Sản phẩm</th>
                          <th>Thuộc tính</th>
                          <th>Số lượng</th>
                          <th class="text-end">Thành tiền</th>
                      </tr>
                  </thead>
                  <tbody>
                      ${createOrderDetailItems(order.items || [])}
                  </tbody>
              </table>
          </div>
      `;
      // Render lại footer với đầy đủ nút
      const modalFooter = document.getElementById('orderDetailModalFooter');
      let returnBtnHtml = '';
      if (order.status === 'delivered') {
          // Kiểm tra xem có thể return không
          if (canReturnOrder(order)) {
              returnBtnHtml = `<button class="btn btn-danger rounded-pill px-4 fw-bold me-2" onclick="openReturnModal(${order.orderId})">Hoàn trả hàng</button>`;
          } else {
              returnBtnHtml = `<button class="btn btn-outline-secondary rounded-pill px-4 fw-bold me-2" disabled>Hết thời gian hoàn trả</button>`;
          }
      } else if (order.status === 'returned') {
          returnBtnHtml = `<button class="btn btn-secondary rounded-pill px-4 fw-bold me-2" onclick="openViewReturnRequestModal(${order.orderId})">Đã yêu cầu hoàn trả</button>`;
      }
      modalFooter.innerHTML = `
          <div>
              ${(order.status === 'pending' || order.status === 'processing') ? `<button class="btn btn-danger rounded-pill px-4 fw-bold" onclick="openCancelOrderModal(${order.orderId})">Hủy đơn hàng</button>` : ''}
              ${returnBtnHtml}
          </div>
          <div class="fw-bold fs-5">Tổng tiền: ${formatCurrency(order.finalAmount)}đ</div>
      `;
      // Gọi hàm loadOrderStatusTimeline để hiển thị lịch sử trạng thái
      loadOrderStatusTimeline(order.orderId);
  }

  // Load order status history
  function loadOrderStatusTimeline(orderId) {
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
                      const statusLabel = getStatusLabel(status.statusName);
                      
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
          'shipped': 'fas fa-truck text-info',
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
      return items.map(item => {
          const variant = item.variant || {};
          const images = variant.images || [];
          const imageUrl = images.length > 0 ? images[0].imageUrl : '/images/no-image.png';
          const productName = variant.name || 'Sản phẩm';
          const colorName = variant.colorName || '';
          const sizeName = variant.sizeName || '';
          const attributes = [colorName, sizeName].filter(attr => attr).join(' / ');

          return `
              <tr>
                  <td class="d-flex align-items-center gap-2">
                      <img src="${imageUrl}" 
                           alt="product" class="rounded-3 border" width="90" height="90">
                      <span class="fw-semibold text-primary">${productName}</span>
                  </td>
                  <td>${attributes || 'Không có thuộc tính'}</td>
                  <td>${item.quantity}</td>
                  <td class="fw-bold text-end">${formatCurrency(item.priceAtPurchase * item.quantity)}đ</td>
              </tr>
          `;
      }).join('');
  }

  function getStatusLabel(status) {
      const statusLabels = {
          'pending': 'Chờ xác nhận',
          'confirmed': 'Đã xác nhận',
          'processing': 'Đang xử lý',
          'shipping': 'Đang giao',
          'delivered': 'Đã giao',
          'cancelled': 'Đã huỷ',
          'returned': 'Trả hàng'
      };
      return statusLabels[status] || status;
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
  // Hàm dùng chung để tính tổng tiền hoàn trả cho cả hai modal
  window.openReturnModal = function(orderId) {
      fetch(`/account/orders/${orderId}/detail`)
          .then(res => res.json())
          .then(orderData => {
              if (orderData.status === 'ok' && orderData.data) {
                  const order = orderData.data;
                  const returnForm = document.getElementById('returnForm');
                  if (returnForm) {
                      returnForm.reset && returnForm.reset();
                      Array.from(returnForm.elements).forEach(el => el.disabled = false);
                      returnForm.setAttribute('data-order-id', order.orderId);
                      const orderIdInput = returnForm.querySelector('input[name="orderId"]');
                      if (orderIdInput) orderIdInput.value = order.orderId;
                  }
                  // Reset các trường khác như cũ
                  const footer = document.querySelector('#returnModal .modal-footer');
                  if (footer) {
                      footer.querySelectorAll('#cancelReturnRequestBtn').forEach(btn => btn.remove());
                  }
                  
                  // Ẩn thông báo trạng thái khi tạo yêu cầu mới
                  const statusNotification = document.getElementById('returnStatusNotification');
                  if (statusNotification) {
                      statusNotification.style.display = 'none';
                  }
                  
                  const imagePreviewContainer = document.getElementById('imagePreviewContainer');
                  if (imagePreviewContainer) imagePreviewContainer.innerHTML = '';
                  const reasonSelect = returnForm ? returnForm.querySelector('select[required]') : null;
                  if (reasonSelect) reasonSelect.value = '';
                  const descTextarea = returnForm ? returnForm.querySelector('textarea[required]') : null;
                  if (descTextarea) descTextarea.value = '';
                  // Reset ảnh
                  if (imagePreviewContainer) imagePreviewContainer.innerHTML = '';
                  window._returnImagesFiles = [];
                  // Render danh sách sản phẩm
                  const productListContainer = document.querySelector('#returnModal .product-selection .row.g-3');
                  if (productListContainer) {
                      productListContainer.innerHTML = (order.items || []).map((item, idx) => {
                          const variant = item.variant || {};
                          const images = variant.images || [];
                          const imageUrl = images.length > 0 ? images[0].imageUrl : '/images/no-image.png';
                          const productName = variant.name || 'Sản phẩm';
                          const colorName = variant.colorName || '';
                          const sizeName = variant.sizeName || '';
                          const attributes = [colorName, sizeName].filter(attr => attr).join(' / ');
                          const maxQty = item.quantity || 1;
                          return `
                              <div class="col-12">
                                  <div class="d-flex align-items-center gap-3 py-2 px-3 mb-2 product-return-item" style="border-bottom:1px solid #eee; position:relative;" data-index="${idx}" data-price="${item.priceAtPurchase}" data-variant-id="${variant.variantId || ''}">
                                      <input type="checkbox" class="form-check-input return-product-checkbox">
                                      <img src="${imageUrl}" alt="product" class="rounded-3 border" width="60" height="60">
                                      <div class="flex-grow-1 d-flex flex-column flex-md-row align-items-md-center gap-2">
                                          <label class="fw-semibold text-primary mb-0">${productName}</label>
                                          <span class="text-secondary small">${attributes || 'Không có thuộc tính'}</span>
                                          <span class="text-secondary small">x${maxQty}</span>
                                      </div>
                                      <div class="return-extra-inputs d-flex flex-column align-items-end ms-auto" style="display:flex; min-width:130px;">
                                          <input type="number" class="form-control form-control-sm rounded-pill return-quantity-input mb-1" min="1" max="${maxQty}" value="1">
                                          <select class="form-select form-select-sm rounded-pill return-condition-select mb-1">
                                              <option value="NEW">Mới</option>
                                              <option value="USED">Đã qua sử dụng</option>
                                              <option value="DAMAGED">Hư hỏng</option>
                                          </select>
                                      </div>
                                  </div>
                              </div>
                          `;
                      }).join('');
                  }
                  // Gắn sự kiện cập nhật tổng tiền
                  document.querySelectorAll('#returnModal .product-return-item .return-product-checkbox, #returnModal .product-return-item .return-quantity-input').forEach(el => {
                      el.addEventListener('change', function() {
                          updateReturnTotal('returnTotal');
                      });
                  });
                  updateReturnTotal('returnTotal');
                  // Hiện nút gửi yêu cầu hoàn trả
                  const submitReturnBtn = document.getElementById('submitReturnBtn');
                  if (submitReturnBtn) submitReturnBtn.style.display = '';
                  // Mở modal
                  const modal = new bootstrap.Modal(document.getElementById('returnModal'));
                  modal.show();
              } else {
                  alert('Không thể tải thông tin đơn hàng để hoàn trả!');
              }
          });
  };

  // Gửi yêu cầu hoàn trả
  const submitReturnBtn = document.getElementById('submitReturnBtn');
  if (submitReturnBtn) {
      submitReturnBtn.onclick = function () {
          const returnForm = document.getElementById('returnForm');
          // Lấy orderId từ input hidden (ưu tiên), nếu không có thì lấy từ attribute
          let orderId = '';
          const orderIdInput = returnForm.querySelector('input[name="orderId"]');
          if (orderIdInput && orderIdInput.value) {
              orderId = orderIdInput.value;
          } else {
              orderId = returnForm.getAttribute('data-order-id');
          }
          // Lấy danh sách sản phẩm hoàn trả
          const selectedProducts = [];
          document.querySelectorAll('#returnModal .product-return-item').forEach(itemDiv => {
              const checkbox = itemDiv.querySelector('.return-product-checkbox');
              if (checkbox && checkbox.checked) {
                  const variantId = itemDiv.getAttribute('data-variant-id');
                  const qtyInput = itemDiv.querySelector('.return-quantity-input');
                  const qty = qtyInput ? parseInt(qtyInput.value) : 1;
                  const conditionSelect = itemDiv.querySelector('.return-condition-select');
                  const condition = conditionSelect ? conditionSelect.value : '';
                  selectedProducts.push({
                      variantId: variantId,
                      returnQuantity: qty,
                      productCondition: condition,
                      itemReturnReason: ''
                  });
              }
          });
          if (selectedProducts.length === 0) {
              alert('Vui lòng chọn ít nhất 1 sản phẩm để hoàn trả!');
              return;
          }
          // Lý do, mô tả
          const reasonSelect = returnForm.querySelector('select[required]');
          const reason = reasonSelect ? reasonSelect.value : '';
          const description = returnForm.querySelector('textarea[required]')?.value || '';
          // Ảnh
          const images = window._returnImagesFiles ? window._returnImagesFiles.slice(0, 5) : [];
          // Tạo FormData để gửi cả ảnh
          const formData = new FormData();
          formData.append('orderId', orderId);
          formData.append('reason', reason);
          formData.append('description', description);
          formData.append('products', JSON.stringify(selectedProducts));
          formData.append('returnType', 'refund'); // Mặc định là hoàn tiền
          images.forEach((file, idx) => {
              formData.append('images', file);
          });
          // Gửi lên server
          fetch('/account/return-request', {
              method: 'POST',
              body: formData
          })
              .then(res => res.json())
              .then(data => {
                  if (data.status === 'ok') {
                      alert('Gửi yêu cầu hoàn trả thành công!');
                      const modal = bootstrap.Modal.getInstance(document.getElementById('returnModal'));
                      if (modal) modal.hide();

                      const activeTab = document.querySelector('#orderHistoryTabs .nav-link.active');
                      if (activeTab) {
                          const status = activeTab.getAttribute('data-status');
          if (status) {
              loadOrdersByStatus(status);
          }
                      }
                  } else {
                      alert('Lỗi: ' + (data.message || 'Không gửi được yêu cầu hoàn trả'));
                  }
              })
              .catch(() => {
                  alert('Có lỗi xảy ra khi gửi yêu cầu hoàn trả!');
              });
      }
  }

  // Xử lý ảnh hoàn trả
  const addImageBtn = document.getElementById('addImageBtn');
  const returnImagesInput = document.getElementById('returnImages');
  const imagePreviewContainer = document.getElementById('imagePreviewContainer');
  window._returnImagesFiles = [];
  if (addImageBtn && returnImagesInput) {
      addImageBtn.onclick = function () {
          returnImagesInput.click();
      };
      returnImagesInput.onchange = function (e) {
          if (!imagePreviewContainer) return;
          let files = Array.from(e.target.files);
          window._returnImagesFiles = window._returnImagesFiles.concat(files);
          if (window._returnImagesFiles.length > 5) {
              window._returnImagesFiles = window._returnImagesFiles.slice(0, 5);
          }
          imagePreviewContainer.innerHTML = '';
          window._returnImagesFiles.forEach(file => {
              const reader = new FileReader();
              reader.onload = function (ev) {
                  const img = document.createElement('img');
                  img.src = ev.target.result;
                  img.style.width = '70px';
                  img.style.height = '70px';
                  img.style.objectFit = 'cover';
                  img.className = 'rounded-3 border me-2 mb-2';
                  imagePreviewContainer.appendChild(img);
              };
              reader.readAsDataURL(file);
          });
          returnImagesInput.value = '';
      };
  }

  // Khi đóng modal hoặc mở modal tạo mới, nhớ show lại nút gửi yêu cầu hoàn trả
  const returnModal = document.getElementById('returnModal');
  if (returnModal) {
      returnModal.addEventListener('hidden.bs.modal', function() {
          const submitReturnBtn = document.getElementById('submitReturnBtn');
          if (submitReturnBtn) submitReturnBtn.style.display = '';
      });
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

  // Khởi tạo trang
  document.addEventListener('DOMContentLoaded', function() {
      // Load orders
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
});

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
document.addEventListener('DOMContentLoaded', function() {
  const confirmCancelBtn = document.getElementById('confirmCancelBtn');
  if (confirmCancelBtn) {
      confirmCancelBtn.addEventListener('click', confirmCancelOrder);
  }
});
