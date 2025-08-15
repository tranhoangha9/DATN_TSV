

let provincesData = {};
let wardsData = {};


async function loadProvincesData() {
  try {
    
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


async function loadWardsData() {
  try {
    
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


async function initializeAddressData() {
  
  await Promise.all([loadProvincesData(), loadWardsData()]);
  
  
  
}


function getAllProvinces() {
  console.log(
    "getAllProvinces called, provincesData length:",
    Object.keys(provincesData).length
  );
  if (Object.keys(provincesData).length === 0) {
    
    return [];
  }
  const provinces = Object.values(provincesData).map((province) => ({
    code: province.code,
    name: province.name_with_type,
  }));
  
  return provinces;
}


function getProvinceByCode(code) {
  if (Object.keys(provincesData).length === 0) {
    return null;
  }
  return provincesData[code] || null;
}


function getProvinceNameByCode(code) {
  if (Object.keys(provincesData).length === 0) {
    return "";
  }
  const province = provincesData[code];
  return province ? province.name_with_type : "";
}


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


function getWardByCode(code) {
  if (Object.keys(wardsData).length === 0) {
    return null;
  }
  return wardsData[code] || null;
}


function getWardNameByCode(code) {
  if (Object.keys(wardsData).length === 0) {
    return "";
  }
  const ward = wardsData[code];
  return ward ? ward.name_with_type : "";
}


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


function populateProvinceSelect(selectElement, selectedValue = "") {
  
  if (!selectElement) {
    
    return;
  }

  
  if (Object.keys(provincesData).length === 0) {
    
    setTimeout(() => populateProvinceSelect(selectElement, selectedValue), 100);
    return;
  }

  console.log(
    "Populating province select, provincesData length:",
    Object.keys(provincesData).length
  );
  selectElement.innerHTML = '<option value="">Chọn Tỉnh/Thành phố</option>';

  const provinces = getAllProvinces();
  
  provinces.forEach((province) => {
    const option = document.createElement("option");
    option.value = province.code;
    option.textContent = province.name;
    if (province.code === selectedValue) {
      option.selected = true;
    }
    selectElement.appendChild(option);
  });
  
}


function populateWardSelect(selectElement, provinceCode, selectedValue = "") {
  if (!selectElement) return;

  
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


document.addEventListener("DOMContentLoaded", function () {
  
  initializeAddressData();
});


if (document.readyState === "loading") {
  
} else {
  
  initializeAddressData();
}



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

