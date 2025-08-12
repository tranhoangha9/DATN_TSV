package com.datn.teeshirt.Service;

import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.datn.teeshirt.DTO.CustomerDTO;
import com.datn.teeshirt.Entity.Customer;
import com.datn.teeshirt.Repository.CustomerRepository;

@Service
public class CustomerService {
    @Autowired
    private CustomerRepository customerRepository;

    public List<CustomerDTO> findAll() {
        return customerRepository.findAll().stream().map(this::toDTO).collect(Collectors.toList());
    }

    public Optional<Customer> findByEmail(String email) {
        return customerRepository.findByEmail(email);
    }

    public Optional<Customer> findByEmailWithAddresses(String email) {
        Optional<Customer> customerOpt = customerRepository.findByEmail(email);
        if (customerOpt.isPresent()) {
            Customer customer = customerOpt.get();
            // Force lazy loading of addresses
            customer.getAddresses().size();
        }
        return customerOpt;
    }

    public Customer save(Customer customer) {
        return customerRepository.save(customer);
    }

    public void delete(Long id) {
        customerRepository.deleteById(id);
    }

    // Tìm kiếm khách hàng theo tên, số điện thoại hoặc email
    public List<CustomerDTO> searchCustomers(String query) {
        List<Customer> customers = customerRepository.findAll();
        String lowerQuery = query.toLowerCase();
        return customers.stream()
            .filter(c -> 
                (c.getName() != null && c.getName().toLowerCase().contains(lowerQuery)) ||
                (c.getPhone() != null && c.getPhone().toLowerCase().contains(lowerQuery)) ||
                (c.getEmail() != null && c.getEmail().toLowerCase().contains(lowerQuery))
            )
            .map(this::toDTO)
            .collect(Collectors.toList());
    }

    // Tạo khách hàng mới
    public CustomerDTO createCustomer(CustomerDTO customerDTO) {
        // Kiểm tra email đã tồn tại chưa
        if (customerDTO.getEmail() != null && !customerDTO.getEmail().trim().isEmpty()) {
            if (customerRepository.existsByEmail(customerDTO.getEmail())) {
                throw new RuntimeException("Email đã tồn tại trong hệ thống");
            }
        }
        
        Customer customer = new Customer();
        customer.setName(customerDTO.getName());
        customer.setEmail(customerDTO.getEmail());
        customer.setPhone(customerDTO.getPhoneNumber());
        customer.setAvatarUrl(customerDTO.getAvatarUrl());
        
        // Tạo password mặc định nếu không có
        String defaultPassword = "123456"; // Có thể thay đổi thành password phức tạp hơn
        customer.setPassword(customerDTO.getPassword() != null ? customerDTO.getPassword() : defaultPassword);
        
        customer.setCreatedAt(java.time.LocalDateTime.now());
        customer.setUpdatedAt(java.time.LocalDateTime.now());
        Customer saved = customerRepository.save(customer);
        return toDTO(saved);
    }

    // Chuyển từ Entity sang DTO
    public CustomerDTO toDTO(Customer customer) {
        if (customer == null) return null;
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

    // Chuyển từ DTO sang Entity
    public Customer toEntity(CustomerDTO dto) {
        if (dto == null) return null;
        return Customer.builder()
                .customerId(dto.getCustomerId())
                .name(dto.getName())
                .email(dto.getEmail())
                .avatarUrl(dto.getAvatarUrl())
                .build();
    }

    // Ví dụ hàm trả về CustomerDTO
    public CustomerDTO getCustomerDTOById(Long id) {
        Customer customer = customerRepository.findById(id)
            .orElseThrow(() -> new RuntimeException("Không tìm thấy khách hàng"));
        return toDTO(customer);
    }

    // Tìm khách hàng theo ID
    public Customer findById(Long id) {
        return customerRepository.findById(id).orElse(null);
    }
}