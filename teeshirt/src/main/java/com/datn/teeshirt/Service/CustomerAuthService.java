package com.datn.teeshirt.Service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.datn.teeshirt.DTO.AuthRequestDTO;
import com.datn.teeshirt.DTO.CustomerDTO;
import com.datn.teeshirt.DTO.CustomerRegisterDTO;
import com.datn.teeshirt.Entity.Customer;
import com.datn.teeshirt.Repository.CustomerRepository;

@Service
public class CustomerAuthService {

    @Autowired
    private CustomerRepository customerRepository;

    @Autowired
    EmailService emailService;

    @Autowired
    CartService cartService;

    @Autowired
    WishlistService wishlistService;

    public CustomerDTO register(CustomerRegisterDTO dto) {
        if (customerRepository.existsByEmail(dto.getEmail())) {
            throw new RuntimeException("Email đã tồn tại");
        }
        
        // Kiểm tra số điện thoại nếu có
        if (dto.getPhoneNumber() != null && !dto.getPhoneNumber().trim().isEmpty()) {
            // Loại bỏ khoảng trắng và ký tự đặc biệt
            String cleanPhone = dto.getPhoneNumber().replaceAll("\\s+", "");
            
            // Kiểm tra định dạng số điện thoại Việt Nam (10-11 số, bắt đầu bằng 0)
            String phoneRegex = "^0[0-9]{9,10}$";
            if (!cleanPhone.matches(phoneRegex)) {
                throw new RuntimeException("Số điện thoại không hợp lệ (phải có 10-11 số và bắt đầu bằng số 0)");
            }
            
            // Kiểm tra số điện thoại đã tồn tại chưa
            if (customerRepository.existsByPhone(cleanPhone)) {
                throw new RuntimeException("Số điện thoại đã được sử dụng bởi tài khoản khác");
            }
        }
        
        Customer customer = Customer.builder()
                .name(dto.getName())
                .email(dto.getEmail())
                .password(dto.getPassword())
                .phone(dto.getPhoneNumber() != null ? dto.getPhoneNumber().replaceAll("\\s+", "") : null)
                .avatarUrl(null)
                .build();
        Customer savedCustomer = customerRepository.save(customer);

        
        cartService.createCartForCustomer(savedCustomer);
        wishlistService.getOrCreateWishlist(savedCustomer);

        
        String subject = "Chào mừng bạn đến với TeeShirtVibe!";
        String text = "Xin chào " + savedCustomer.getName() + ",\n\n"
                + "Bạn đã đăng ký tài khoản thành công tại TeeShirtVibe.\n"
                + "Chúc bạn có trải nghiệm mua sắm vui vẻ!\n\n"
                + "Trân trọng,\nTeeShirtVibe Team";
        try {
            emailService.sendSimpleEmail(savedCustomer.getEmail(), subject, text);
        } catch (Exception e) {
            e.printStackTrace();
        }

        return CustomerDTO.builder()
                .customerId(savedCustomer.getCustomerId())
                .name(savedCustomer.getName())
                .email(savedCustomer.getEmail())
                .phone(savedCustomer.getPhone())
                .avatarUrl(savedCustomer.getAvatarUrl())
                .createdAt(savedCustomer.getCreatedAt())
                .updatedAt(savedCustomer.getUpdatedAt())
                .build();
    }

    public CustomerDTO login(AuthRequestDTO authRequestDTO) {
        Customer customer = customerRepository.findByEmail(authRequestDTO.getEmail())
                .orElseThrow(() -> new RuntimeException("Email hoặc mật khẩu không đúng"));
        
        
        if (!customer.getPassword().equals(authRequestDTO.getPassword())) {
            throw new RuntimeException("Email hoặc mật khẩu không đúng");
        }
        
        return CustomerDTO.builder()
                .customerId(customer.getCustomerId())
                .name(customer.getName())
                .email(customer.getEmail())
                .phone(customer.getPhone())
                .avatarUrl(customer.getAvatarUrl())
                .createdAt(customer.getCreatedAt())
                .updatedAt(customer.getUpdatedAt())
                .build();
    }
    
    public boolean existsByPhone(String phone) {
        return customerRepository.existsByPhone(phone);
    }
} 