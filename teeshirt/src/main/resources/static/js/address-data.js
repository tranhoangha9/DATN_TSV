// Address Data Management - Load from local JSON files
console.log("Address data script loaded");
let provincesData = {};
let wardsData = {};

// Load provinces data
async function loadProvincesData() {
  try {
    console.log("Loading provinces data...");
    const response = await fetch("/province.json");
    provincesData = await response.json();
    console.log(
      "Provinces data loaded successfully, count:",
      Object.keys(provincesData).length
    );
  } catch (error) {
    console.error("Error loading provinces data:", error);
  }
}

// Load wards data
async function loadWardsData() {
  try {
    console.log("Loading wards data...");
    const response = await fetch("/ward.json");
    wardsData = await response.json();
    console.log(
      "Wards data loaded successfully, count:",
      Object.keys(wardsData).length
    );
  } catch (error) {
    console.error("Error loading wards data:", error);
  }
}

// Initialize address data
async function initializeAddressData() {
  console.log("Initializing address data...");
  await Promise.all([loadProvincesData(), loadWardsData()]);
  console.log("Address data initialization completed");
  console.log("Final provincesData length:", Object.keys(provincesData).length);
  console.log("Final wardsData length:", Object.keys(wardsData).length);
}

// Get all provinces
function getAllProvinces() {
  console.log(
    "getAllProvinces called, provincesData length:",
    Object.keys(provincesData).length
  );
  if (Object.keys(provincesData).length === 0) {
    console.log("No provinces data available");
    return [];
  }
  const provinces = Object.values(provincesData).map((province) => ({
    code: province.code,
    name: province.name_with_type,
  }));
  console.log("Returning", provinces.length, "provinces");
  return provinces;
}

// Get province by code
function getProvinceByCode(code) {
  if (Object.keys(provincesData).length === 0) {
    return null;
  }
  return provincesData[code] || null;
}

// Get province name by code
function getProvinceNameByCode(code) {
  if (Object.keys(provincesData).length === 0) {
    return "";
  }
  const province = provincesData[code];
  return province ? province.name_with_type : "";
}

// Get wards by province code
function getWardsByProvinceCode(provinceCode) {
  if (Object.keys(wardsData).length === 0) {
    return [];
  }
  return Object.values(wardsData)
    .filter((ward) => ward.parent_code === provinceCode)
    .map((ward) => ({
      code: ward.code,
      name: ward.name_with_type,
    }));
}

// Get ward by code
function getWardByCode(code) {
  if (Object.keys(wardsData).length === 0) {
    return null;
  }
  return wardsData[code] || null;
}

// Get ward name by code
function getWardNameByCode(code) {
  if (Object.keys(wardsData).length === 0) {
    return "";
  }
  const ward = wardsData[code];
  return ward ? ward.name_with_type : "";
}

// Get ward name by code and province code (for validation)
function getWardNameByCodeAndProvince(wardCode, provinceCode) {
  if (Object.keys(wardsData).length === 0) {
    return "";
  }
  const ward = wardsData[wardCode];
  if (ward && ward.parent_code === provinceCode) {
    return ward.name_with_type;
  }
  return "";
}

// Populate province select element
function populateProvinceSelect(selectElement, selectedValue = "") {
  console.log("populateProvinceSelect called, selectElement:", selectElement);
  if (!selectElement) {
    console.log("No select element provided");
    return;
  }

  // Wait for data to be loaded
  if (Object.keys(provincesData).length === 0) {
    console.log("Provinces data not loaded yet, retrying...");
    setTimeout(() => populateProvinceSelect(selectElement, selectedValue), 100);
    return;
  }

  console.log(
    "Populating province select, provincesData length:",
    Object.keys(provincesData).length
  );
  selectElement.innerHTML = '<option value="">Chọn Tỉnh/Thành phố</option>';

  const provinces = getAllProvinces();
  console.log("Found provinces:", provinces.length);
  provinces.forEach((province) => {
    const option = document.createElement("option");
    option.value = province.code;
    option.textContent = province.name;
    if (province.code === selectedValue) {
      option.selected = true;
    }
    selectElement.appendChild(option);
  });
  console.log("Province select populated with", provinces.length, "options");
}

// Populate ward select element
function populateWardSelect(selectElement, provinceCode, selectedValue = "") {
  if (!selectElement) return;

  // Wait for data to be loaded
  if (Object.keys(wardsData).length === 0) {
    setTimeout(
      () => populateWardSelect(selectElement, provinceCode, selectedValue),
      100
    );
    return;
  }

  selectElement.innerHTML = '<option value="">Chọn Phường/Xã</option>';

  if (!provinceCode) return;

  const wards = getWardsByProvinceCode(provinceCode);
  wards.forEach((ward) => {
    const option = document.createElement("option");
    option.value = ward.code;
    option.textContent = ward.name;
    if (ward.code === selectedValue) {
      option.selected = true;
    }
    selectElement.appendChild(option);
  });
}

// Initialize when DOM is ready
document.addEventListener("DOMContentLoaded", function () {
  console.log("DOM loaded, initializing address data...");
  initializeAddressData();
});

// Also try to initialize immediately if DOM is already loaded
if (document.readyState === "loading") {
  console.log("DOM still loading, will initialize when ready");
} else {
  console.log("DOM already loaded, initializing immediately");
  initializeAddressData();
}

// Export functions for global use
console.log("Exporting functions to global scope...");
window.provincesData = provincesData;
window.wardsData = wardsData;
window.getAllProvinces = getAllProvinces;
window.getProvinceByCode = getProvinceByCode;
window.getProvinceNameByCode = getProvinceNameByCode;
window.getWardsByProvinceCode = getWardsByProvinceCode;
window.getWardByCode = getWardByCode;
window.getWardNameByCode = getWardNameByCode;
window.getWardNameByCodeAndProvince = getWardNameByCodeAndProvince;
window.populateProvinceSelect = populateProvinceSelect;
window.populateWardSelect = populateWardSelect;
window.initializeAddressData = initializeAddressData;
console.log("Functions exported successfully");
