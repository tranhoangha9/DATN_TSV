
const provinceCache = {};
const wardCache = {};


document.addEventListener("DOMContentLoaded", function () {
  loadCustomers();
  loadProvincesForFilter();
});


function loadCustomers() {
  fetch("/admin/customer/api/list")
    .then((response) => response.json())
    .then((data) => {
      if (data.status === "ok") {
        displayCustomers(data.data);
      } else {
        console.error("Lỗi:", data.message);
        showAlert("Lỗi khi tải danh sách khách hàng", "error");
      }
    })
    .catch((error) => {
      console.error("Lỗi:", error);
      showAlert("Lỗi kết nối", "error");
    });
}


function displayCustomers(customers) {
  const tbody = document.getElementById("customerTableBody");
  tbody.innerHTML = "";

  if (!customers || customers.length === 0) {
    tbody.innerHTML =
      '<tr><td colspan="7" class="text-center">Không có dữ liệu</td></tr>';
    return;
  }

  customers.forEach((customer, index) => {
    const row = document.createElement("tr");
    row.innerHTML = `
            <td>${index + 1}</td>
            <td>KH${customer.customerId.toString().padStart(3, "0")}</td>
            <td>${customer.name || "N/A"}</td>
            <td>${customer.phone || "N/A"}</td>
            <td>${customer.email || "N/A"}</td>
            <td>Đang tải...</td>
            <td>
                <button class="btn btn-info btn-sm me-1" onclick="showCustomerDetails(${
                  customer.customerId
                })">
                    <i class="fa-solid fa-eye"></i>
                </button>
            </td>
        `;
    tbody.appendChild(row);

    
    loadCustomerAddressForTable(customer, row);
  });
}


async function loadCustomerAddressForTable(customer, row) {
  try {
    const response = await fetch(`/admin/customer/api/${customer.customerId}`);
    const data = await response.json();

    if (data.status === "ok" && data.data.address) {
      const address = data.data.address;
      const provinceName = await getProvinceNameById(address.provinceId);
      row.cells[5].textContent = provinceName || "N/A";
    } else {
      row.cells[5].textContent = "N/A";
    }
  } catch (error) {
    console.error("Lỗi khi lấy địa chỉ:", error);
    row.cells[5].textContent = "N/A";
  }
}


function searchCustomers() {
  const name = document.getElementById("filterName").value.trim().toLowerCase();
  const phone = document.getElementById("filterPhone").value.trim();
  const province = document.getElementById("filterProvince").value.trim();

  fetch(`/admin/customer/api/list`)
    .then((response) => response.json())
    .then(async (data) => {
      if (data.status === "ok") {
        let customers = data.data;
        
        if (name) {
          customers = customers.filter((c) =>
            (c.name || "").toLowerCase().includes(name)
          );
        }
        
        if (phone) {
          customers = customers.filter((c) => (c.phone || "").includes(phone));
        }
        
        if (province) {
          
          const filtered = [];
          for (const customer of customers) {
            const res = await fetch(
              `/admin/customer/api/${customer.customerId}`
            );
            const detail = await res.json();
            if (detail.status === "ok" && detail.data.address) {
              const address = detail.data.address;
              const provinceName = await getProvinceNameById(
                address.provinceId
              );
              
              if (
                provinceName &&
                provinceName.trim().toLowerCase() ===
                  province.trim().toLowerCase()
              ) {
                filtered.push(customer);
              }
            }
          }
          customers = filtered;
        }
        displayCustomers(customers);
      } else {
        console.error("Lỗi:", data.message);
        showAlert("Lỗi khi tìm kiếm", "error");
      }
    })
    .catch((error) => {
      console.error("Lỗi:", error);
      showAlert("Lỗi kết nối", "error");
    });
}


function resetFilter() {
  document.getElementById("filterName").value = "";
  document.getElementById("filterPhone").value = "";
  document.getElementById("filterProvince").value = "";
  loadCustomers();
}


async function showCustomerDetails(customerId) {
  try {
    const response = await fetch(`/admin/customer/api/${customerId}`);
    const data = await response.json();

    if (data.status === "ok") {
      const customer = data.data.customer;
      const address = data.data.address; 

      // Cập nhật thông tin cơ bản
      document.getElementById(
        "viewCustomerCode"
      ).value = `KH${customer.customerId.toString().padStart(3, "0")}`;
      document.getElementById("viewCustomerName").value =
        customer.name || "N/A";
      document.getElementById("viewCustomerPhone").value =
        customer.phone || "N/A";
      document.getElementById("viewCustomerEmail").value =
        customer.email || "N/A";

      // Cập nhật thông tin địa chỉ
      if (address) {
        document.getElementById("viewAddressName").value =
          address.name || "N/A";
        document.getElementById("viewAddressPhone").value =
          address.phone || "N/A";
        
        const provinceName = await getProvinceNameById(address.provinceId);
        let wardName = "Không xác định";
        if (
          address.provinceId &&
          address.wardId &&
          /^\d+$/.test(address.wardId)
        ) {
          try {
            const ward = getWardByCode(address.wardId);
            if (ward && ward.parent_code === address.provinceId) {
              wardName = ward.name_with_type;
            }
          } catch (e) {}
        }
        document.getElementById("viewAddressProvince").value =
          provinceName || "N/A";
        document.getElementById("viewAddressWard").value =
          wardName || "Không xác định";
        document.getElementById("viewAddressDetail").value =
          address.specificAddress || "N/A";
      } else {
        // Hiển thị thông báo rõ ràng khi không có địa chỉ
        document.getElementById("viewAddressName").value = "Chưa có địa chỉ trong sổ địa chỉ";
        document.getElementById("viewAddressPhone").value = "Chưa có địa chỉ trong sổ địa chỉ";
        document.getElementById("viewAddressProvince").value = "Chưa có địa chỉ trong sổ địa chỉ";
        document.getElementById("viewAddressWard").value = "Chưa có địa chỉ trong sổ địa chỉ";
        document.getElementById("viewAddressDetail").value = "Chưa có địa chỉ trong sổ địa chỉ";
        
        // Thêm class để làm nổi bật thông báo
        const addressInputs = [
          "viewAddressName", "viewAddressPhone", "viewAddressProvince", 
          "viewAddressWard", "viewAddressDetail"
        ];
        addressInputs.forEach(id => {
          const input = document.getElementById(id);
          if (input) {
            input.classList.add('text-muted', 'fst-italic');
            input.style.backgroundColor = '#f8f9fa';
          }
        });
      }
      
      // Thêm thống kê đơn hàng
      await loadCustomerOrderStats(customerId);
      
      const modal = new bootstrap.Modal(
        document.getElementById("viewCustomerModal")
      );
      modal.show();
    } else {
      showAlert("Lỗi khi tải thông tin khách hàng", "error");
    }
  } catch (error) {
    console.error("Lỗi:", error);
    showAlert("Lỗi kết nối", "error");
  }
}


function loadProvincesForFilter() {
  
  if (Object.keys(provincesData).length === 0) {
    setTimeout(() => loadProvincesForFilter(), 100);
    return;
  }

  const select = document.getElementById("filterProvince");
  if (!select) return;

  const provinces = getAllProvinces();
  provinces.forEach((province) => {
    const option = document.createElement("option");
    option.value = province.name;
    option.textContent = province.name;
    select.appendChild(option);
  });
}


async function getProvinceNameById(id) {
  if (provinceCache[id]) return provinceCache[id];

  
  if (Object.keys(provincesData).length === 0) {
    await new Promise((resolve) => setTimeout(resolve, 100));
    return getProvinceNameById(id);
  }

  const name = getProvinceNameByCode(id);
  provinceCache[id] = name || "Không xác định";
  return provinceCache[id];
}


async function getWardNameById(id) {
  if (wardCache[id]) return wardCache[id];

  
  if (Object.keys(wardsData).length === 0) {
    await new Promise((resolve) => setTimeout(resolve, 100));
    return getWardNameById(id);
  }

  const name = getWardNameByCode(id);
  wardCache[id] = name || "Không xác định";
  return wardCache[id];
}


// Hàm tải thống kê đơn hàng của khách hàng
async function loadCustomerOrderStats(customerId) {
  try {
    const response = await fetch(`/admin/order/api/customer/${customerId}/stats`);
    const data = await response.json();
    
    if (data.status === "ok") {
      const stats = data.data;
      displayOrderStats(stats);
    } else {
      // Nếu không có thống kê, hiển thị thông báo
      displayOrderStats(null);
    }
  } catch (error) {
    console.error("Lỗi khi tải thống kê đơn hàng:", error);
    displayOrderStats(null);
  }
}

// Hàm hiển thị thống kê đơn hàng
function displayOrderStats(stats) {
  const statsContainer = document.getElementById("orderStatsContainer");
  if (!statsContainer) return;
  
  if (stats) {
    statsContainer.innerHTML = `
      <div class="row g-3">
        <div class="col-md-3">
          <div class="card bg-primary text-white">
            <div class="card-body text-center">
              <h5 class="card-title">${stats.totalOrders || 0}</h5>
              <p class="card-text">Tổng đơn hàng</p>
            </div>
          </div>
        </div>
        <div class="col-md-3">
          <div class="card bg-success text-white">
            <div class="card-body text-center">
              <h5 class="card-title">${stats.completedOrders || 0}</h5>
              <p class="card-text">Đã hoàn thành</p>
            </div>
          </div>
        </div>
        <div class="col-md-3">
          <div class="card bg-warning text-white">
            <div class="card-body text-center">
              <h5 class="card-title">${stats.pendingOrders || 0}</h5>
              <p class="card-text">Đang xử lý</p>
            </div>
          </div>
        </div>
        <div class="col-md-3">
          <div class="card bg-info text-white">
            <div class="card-body text-center">
              <h5 class="card-title">${stats.totalSpent ? stats.totalSpent.toLocaleString() : 0}đ</h5>
              <p class="card-text">Tổng chi tiêu</p>
            </div>
          </div>
        </div>
      </div>
    `;
  } else {
    statsContainer.innerHTML = `
      <div class="alert alert-info text-center">
        <i class="fas fa-info-circle me-2"></i>
        Khách hàng này chưa có đơn hàng nào
      </div>
    `;
  }
}

function showAlert(message, type = "info") {
  
  const alertDiv = document.createElement("div");
  alertDiv.className = `alert alert-${
    type === "error" ? "danger" : type
  } alert-dismissible fade show position-fixed`;
  alertDiv.style.cssText =
    "top: 20px; right: 20px; z-index: 9999; min-width: 300px;";
  alertDiv.innerHTML = `
        ${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    `;

  document.body.appendChild(alertDiv);

  
  setTimeout(() => {
    if (alertDiv.parentNode) {
      alertDiv.remove();
    }
  }, 3000);
}
