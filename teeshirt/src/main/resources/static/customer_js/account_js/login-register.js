document.addEventListener("DOMContentLoaded", function () {
    const registerForm = document.getElementById("registerForm");
    const registerError = document.getElementById("registerError");
    const registerSuccess = document.getElementById("registerSuccess");
    const registerBtn = document.getElementById("registerBtn");
    const btnText = registerBtn.querySelector(".btn-text");
    const spinner = registerBtn.querySelector(".spinner-border");

    // Thêm hiệu ứng focus cho các input
    const inputs = document.querySelectorAll('input[type="text"], input[type="email"], input[type="password"], input[type="tel"]');
    inputs.forEach(input => {
        input.addEventListener('focus', function() {
            this.parentElement.classList.add('focused');
            clearFieldError(this);
        });
        
        input.addEventListener('blur', function() {
            if (!this.value) {
                this.parentElement.classList.remove('focused');
            }
            validateField(this);
        });
    });

    // Thêm hiệu ứng ripple cho button
    function createRipple(event) {
        const button = event.currentTarget;
        const circle = document.createElement("span");
        const diameter = Math.max(button.clientWidth, button.clientHeight);
        const radius = diameter / 2;

        circle.style.width = circle.style.height = `${diameter}px`;
        circle.style.left = `${event.clientX - button.offsetLeft - radius}px`;
        circle.style.top = `${event.clientY - button.offsetTop - radius}px`;
        circle.classList.add("ripple");

        const ripple = button.getElementsByClassName("ripple")[0];
        if (ripple) {
            ripple.remove();
        }

        button.appendChild(circle);
    }

    // Thêm ripple effect cho tất cả button
    const buttons = document.querySelectorAll('button');
    buttons.forEach(button => {
        button.addEventListener("click", createRipple);
    });

    // Hàm hiển thị loading
    function showLoading() {
        registerBtn.disabled = true;
        btnText.innerHTML = '<i class="fas fa-spinner fa-spin me-2"></i>Đang đăng ký...';
        spinner.classList.remove("d-none");
        registerBtn.classList.add('loading');
        
        // Thêm hiệu ứng mượt mà
        registerBtn.style.transition = 'all 0.3s ease';
        registerBtn.style.transform = 'scale(0.98)';
    }

    // Hàm ẩn loading
    function hideLoading() {
        registerBtn.disabled = false;
        btnText.innerHTML = '<i class="fas fa-user-plus me-2"></i>Đăng Ký';
        spinner.classList.add("d-none");
        registerBtn.classList.remove('loading');
        
        // Khôi phục trạng thái ban đầu
        registerBtn.style.transform = 'scale(1)';
    }

    // Hàm format số điện thoại
    function formatPhoneNumber(input) {
        let value = input.value.replace(/\D/g, ''); // Chỉ giữ lại số
        
        // Giới hạn độ dài tối đa 11 số
        if (value.length > 11) {
            value = value.substring(0, 11);
        }
        
        // Format: 0xx xxx xxxx hoặc 0xx xxxx xxxx
        if (value.length >= 4) {
            if (value.length >= 7) {
                value = value.replace(/(\d{3})(\d{3})(\d{4})/, '$1 $2 $3');
            } else {
                value = value.replace(/(\d{3})(\d{3})/, '$1 $2');
            }
        }
        
        input.value = value;
        
        // Cập nhật pattern validation để phù hợp với format có khoảng trắng
        if (value.length >= 10) {
            input.setCustomValidity(''); // Xóa validation message cũ
        }
    }

    // Hàm validation số điện thoại
    function validatePhone(phone) {
        if (!phone || phone.trim() === "") {
            return { isValid: false, message: "Số điện thoại không được để trống" };
        }
        
        // Loại bỏ khoảng trắng và ký tự đặc biệt
        const cleanPhone = phone.replace(/\s+/g, '');
        
        // Kiểm tra độ dài
        if (cleanPhone.length < 10 || cleanPhone.length > 11) {
            return { isValid: false, message: "Số điện thoại phải có 10-11 số và bắt đầu bằng số 0" };
        }
        
        // Kiểm tra định dạng: bắt đầu bằng 0 và chỉ chứa số
        const phoneRegex = /^0[0-9]{9,10}$/;
        if (!phoneRegex.test(cleanPhone)) {
            return { isValid: false, message: "Số điện thoại phải bắt đầu bằng số 0 và chỉ chứa số" };
        }
        
        // Kiểm tra các đầu số phổ biến ở Việt Nam
        const validPrefixes = ['03', '05', '07', '08', '09'];
        const prefix = cleanPhone.substring(0, 2);
        if (!validPrefixes.includes(prefix)) {
            return { isValid: false, message: "Số điện thoại không hợp lệ. Các đầu số hợp lệ: 03, 05, 07, 08, 09" };
        }
        
        return { isValid: true, message: "" };
    }
    
    // Hàm kiểm tra số điện thoại trùng lặp (async)
    async function checkPhoneDuplicate(phone) {
        try {
            const response = await fetch(`/api/auth/check-phone?phone=${encodeURIComponent(phone)}`);
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            const data = await response.json();
            // Kiểm tra response structure từ API
            if (data.status === "ok") {
                return data.data; // data.data chứa boolean exists
            } else {
                console.warn('API warning:', data.message);
                return false; // Nếu có warning, cho phép tiếp tục
            }
        } catch (error) {
            console.error('Lỗi khi kiểm tra số điện thoại:', error);
            return false; // Nếu lỗi, cho phép tiếp tục
        }
    }

    // Hàm validation tên
    function validateName(name) {
        if (!name || name.trim() === "") {
            return { isValid: false, message: "Họ tên không được để trống" };
        }
        if (name.trim().length < 2) {
            return { isValid: false, message: "Họ tên phải có ít nhất 2 ký tự" };
        }
        if (name.trim().length > 50) {
            return { isValid: false, message: "Họ tên không được vượt quá 50 ký tự" };
        }
        if (!/^[a-zA-ZÀ-ỹ\s]+$/.test(name.trim())) {
            return { isValid: false, message: "Họ tên chỉ được chứa chữ cái và khoảng trắng" };
        }
        return { isValid: true, message: "" };
    }

    // Hàm validation email
    function validateEmail(email) {
        if (!email || email.trim() === "") {
            return { isValid: false, message: "Email không được để trống" };
        }
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return { isValid: false, message: "Email không đúng định dạng" };
        }
        if (email.length > 100) {
            return { isValid: false, message: "Email không được vượt quá 100 ký tự" };
        }
        return { isValid: true, message: "" };
    }

    // Hàm validation mật khẩu
    function validatePassword(password) {
        if (!password || password === "") {
            return { isValid: false, message: "Mật khẩu không được để trống" };
        }
        if (password.length < 6) {
            return { isValid: false, message: "Mật khẩu phải có ít nhất 6 ký tự" };
        }
        if (password.length > 50) {
            return { isValid: false, message: "Mật khẩu không được vượt quá 50 ký tự" };
        }
        if (!/(?=.*[a-z])/.test(password)) {
            return { isValid: false, message: "Mật khẩu phải chứa ít nhất 1 chữ thường" };
        }
        if (!/(?=.*[A-Z])/.test(password)) {
            return { isValid: false, message: "Mật khẩu phải chứa ít nhất 1 chữ hoa" };
        }
        if (!/(?=.*\d)/.test(password)) {
            return { isValid: false, message: "Mật khẩu phải chứa ít nhất 1 số" };
        }
        return { isValid: true, message: "" };
    }

    // Hàm validation xác nhận mật khẩu
    function validateConfirmPassword(password, confirmPassword) {
        if (!confirmPassword || confirmPassword === "") {
            return { isValid: false, message: "Vui lòng xác nhận mật khẩu" };
        }
        if (password !== confirmPassword) {
            return { isValid: false, message: "Mật khẩu xác nhận không khớp" };
        }
        return { isValid: true, message: "" };
    }

    // Hàm hiển thị lỗi cho field
    function showFieldError(field, message) {
        clearFieldError(field);
        field.classList.add('is-invalid');
        field.classList.remove('is-valid');
        
        // Tạo hoặc cập nhật error message
        let errorDiv = field.parentElement.querySelector('.field-error');
        if (!errorDiv) {
            errorDiv = document.createElement('div');
            errorDiv.className = 'field-error invalid-feedback';
            field.parentElement.appendChild(errorDiv);
        }
        errorDiv.textContent = message;
        errorDiv.style.display = 'block';
        
        // Thêm icon lỗi
        if (!field.parentElement.querySelector('.error-icon')) {
            const errorIcon = document.createElement('i');
            errorIcon.className = 'fas fa-exclamation-circle text-danger position-absolute';
            errorIcon.style.right = '12px';
            errorIcon.style.top = '50%';
            errorIcon.style.transform = 'translateY(-50%)';
            errorIcon.style.zIndex = '10';
            errorIcon.style.fontSize = '16px';
            field.parentElement.style.position = 'relative';
            field.parentElement.appendChild(errorIcon);
        }
    }

    // Hàm xóa lỗi cho field
    function clearFieldError(field) {
        field.classList.remove('is-invalid');
        
        // Xóa error message
        const errorDiv = field.parentElement.querySelector('.field-error');
        if (errorDiv) {
            errorDiv.remove();
        }
        
        // Xóa error icon
        const errorIcon = field.parentElement.querySelector('.error-icon');
        if (errorIcon) {
            errorIcon.remove();
        }
        
        // Xóa valid state nếu có
        field.classList.remove('is-valid');
    }
    
    // Hàm hiển thị trạng thái valid cho field
    function showFieldValid(field) {
        field.classList.add('is-valid');
        field.classList.remove('is-invalid');
        
        // Xóa error message và icon nếu có
        const errorDiv = field.parentElement.querySelector('.field-error');
        if (errorDiv) {
            errorDiv.remove();
        }
        
        const errorIcon = field.parentElement.querySelector('.error-icon');
        if (errorIcon) {
            errorIcon.remove();
        }
        
        // Thêm valid icon
        if (!field.parentElement.querySelector('.valid-icon')) {
            const validIcon = document.createElement('i');
            validIcon.className = 'fas fa-check-circle text-success position-absolute';
            validIcon.style.right = '12px';
            validIcon.style.top = '50%';
            validIcon.style.transform = 'translateY(-50%)';
            validIcon.style.zIndex = '10';
            validIcon.style.fontSize = '16px';
            field.parentElement.style.position = 'relative';
            field.parentElement.appendChild(validIcon);
        }
    }

    // Hàm validation field
    function validateField(field) {
        const value = field.value.trim();
        let validationResult = { isValid: true, message: "" };

        switch (field.id) {
            case 'registerName':
                validationResult = validateName(value);
                break;
            case 'registerEmail':
                validationResult = validateEmail(value);
                break;
            case 'registerPhone':
                validationResult = validatePhone(value);
                break;
            case 'registerPassword':
                validationResult = validatePassword(value);
                break;
            case 'registerConfirmPassword':
                const password = document.getElementById('registerPassword').value;
                validationResult = validateConfirmPassword(password, value);
                break;
        }

        if (!validationResult.isValid) {
            showFieldError(field, validationResult.message);
        } else {
            clearFieldError(field);
            // Hiển thị trạng thái valid
            showFieldValid(field);
        }

        return validationResult.isValid;
    }

    // Hàm validation tất cả fields
    function validateAllFields() {
        const fields = [
            'registerName',
            'registerEmail', 
            'registerPhone',
            'registerPassword',
            'registerConfirmPassword'
        ];
        
        let allValid = true;
        fields.forEach(fieldId => {
            const field = document.getElementById(fieldId);
            if (field && !validateField(field)) {
                allValid = false;
            }
        });
        
        return allValid;
    }

    // Hàm hiển thị thông báo với animation
    function showMessage(element, message, type) {
        element.textContent = message;
        element.style.display = "block";
        element.classList.add('show');
        
        // Tự động ẩn sau 5 giây
        setTimeout(() => {
            element.classList.remove('show');
            setTimeout(() => {
                element.style.display = "none";
            }, 300);
        }, 5000);
    }

    // Hàm validation real-time
    function setupRealTimeValidation() {
        const phoneInput = document.getElementById('registerPhone');
        const nameInput = document.getElementById('registerName');
        const emailInput = document.getElementById('registerEmail');
        const passwordInput = document.getElementById('registerPassword');
        const confirmPasswordInput = document.getElementById('registerConfirmPassword');

        // Validation cho số điện thoại
        phoneInput.addEventListener('input', function() {
            // Format số điện thoại tự động
            formatPhoneNumber(this);
            // Chỉ validate khi đã nhập đủ ký tự
            if (this.value.replace(/\s+/g, '').length >= 10) {
                validateField(this);
            } else {
                clearFieldError(this);
            }
        });
        
        // Validation khi blur (rời khỏi field) - kiểm tra trùng lặp
        phoneInput.addEventListener('blur', async function() {
            const cleanPhone = this.value.replace(/\s+/g, '');
            if (cleanPhone.length >= 10) {
                try {
                    const isDuplicate = await checkPhoneDuplicate(cleanPhone);
                    if (isDuplicate) {
                        showFieldError(this, "Số điện thoại này đã được sử dụng bởi tài khoản khác");
                        return;
                    }
                    // Nếu không trùng lặp, validate field
                    validateField(this);
                } catch (error) {
                    console.error('Lỗi khi kiểm tra số điện thoại trùng lặp:', error);
                    // Nếu có lỗi, vẫn validate field bình thường
                    validateField(this);
                }
            } else {
                validateField(this);
            }
        });
        
        // Chỉ cho phép nhập số và một số ký tự đặc biệt
        phoneInput.addEventListener('keypress', function(e) {
            const char = String.fromCharCode(e.which);
            if (!/[0-9]/.test(char) && e.which !== 8 && e.which !== 9 && e.which !== 37 && e.which !== 39) {
                e.preventDefault();
            }
        });

        // Validation cho tên
        nameInput.addEventListener('input', function() {
            if (this.value.trim()) {
                validateField(this);
            } else {
                clearFieldError(this);
            }
        });

        // Validation cho email
        emailInput.addEventListener('input', function() {
            if (this.value.trim()) {
                validateField(this);
            } else {
                clearFieldError(this);
            }
        });

        // Validation cho mật khẩu
        passwordInput.addEventListener('input', function() {
            if (this.value) {
                validateField(this);
                // Validate lại confirm password nếu có
                if (confirmPasswordInput.value) {
                    validateField(confirmPasswordInput);
                }
            } else {
                clearFieldError(this);
            }
        });

        // Validation cho xác nhận mật khẩu
        confirmPasswordInput.addEventListener('input', function() {
            if (this.value) {
                validateField(this);
            } else {
                clearFieldError(this);
            }
        });
    }

    // Khởi tạo real-time validation
    setupRealTimeValidation();

    registerForm.addEventListener("submit", async function (e) {
        e.preventDefault(); 

        // Ẩn thông báo lỗi và thành công
        registerError.style.display = "none";
        registerSuccess.style.display = "none";

        // Validation tất cả fields
        if (!validateAllFields()) {
            showMessage(registerError, "Vui lòng kiểm tra và sửa các lỗi bên trên.", "error");
            // Scroll đến field lỗi đầu tiên
            const firstError = document.querySelector('.is-invalid');
            if (firstError) {
                firstError.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
            return;
        }

        // Lấy dữ liệu từ form
        const name = document.getElementById("registerName").value.trim();
        const email = document.getElementById("registerEmail").value.trim();
        const phoneNumber = document.getElementById("registerPhone").value.trim();
        const password = document.getElementById("registerPassword").value;
        const confirmPassword = document.getElementById("registerConfirmPassword").value;

        try {
            // Hiển thị loading
            showLoading();

            const res = await fetch("/api/auth/register", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    name,
                    email,
                    password,
                    phoneNumber
                })
            });

            const data = await res.json();
            
            // Ẩn loading
            hideLoading();
            
            // Xử lý kết quả
            if (data.status === "ok") {
                showMessage(registerSuccess, data.message || "Đăng ký thành công!", "success");
                registerForm.reset();
                
                // Xóa tất cả error states
                document.querySelectorAll('.is-invalid').forEach(field => {
                    clearFieldError(field);
                });
                
                // Chuyển về tab đăng nhập sau 2 giây
                setTimeout(() => {
                    const loginTab = document.getElementById('login-tab');
                    const loginTabInstance = new bootstrap.Tab(loginTab);
                    loginTabInstance.show();
                }, 2000);
            } else {
                showMessage(registerError, data.message || "Đăng ký thất bại.", "error");
            }

        } catch (error) {
            console.error("Lỗi khi đăng ký:", error);
            hideLoading();
            showMessage(registerError, "Đã xảy ra lỗi, vui lòng thử lại sau.", "error");
        }
    });

    // Thêm hiệu ứng cho tabs
    const tabButtons = document.querySelectorAll('.nav-link');
    tabButtons.forEach(button => {
        button.addEventListener('click', function() {
            // Thêm hiệu ứng click
            this.style.transform = 'scale(0.95)';
            setTimeout(() => {
                this.style.transform = '';
            }, 150);
        });
    });

    // Thêm hiệu ứng cho form khi chuyển tab
    const authTab = document.getElementById('authTab');
    authTab.addEventListener('shown.bs.tab', function (event) {
        const targetForm = document.querySelector(event.target.getAttribute('data-bs-target') + ' form');
        if (targetForm) {
            targetForm.style.opacity = '0';
            targetForm.style.transform = 'translateY(20px)';
            
            setTimeout(() => {
                targetForm.style.transition = 'all 0.3s ease';
                targetForm.style.opacity = '1';
                targetForm.style.transform = 'translateY(0)';
            }, 50);
        }
    });
});
