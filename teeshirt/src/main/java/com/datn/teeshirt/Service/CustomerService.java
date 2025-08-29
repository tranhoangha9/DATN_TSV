package com.datn.teeshirt.Service;

import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;
import java.util.Map;
import java.util.HashMap;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.datn.teeshirt.DTO.CustomerDTO;
import com.datn.teeshirt.Entity.Customer;
import com.datn.teeshirt.Entity.Order;
import com.datn.teeshirt.Repository.CustomerRepository;
import com.datn.teeshirt.Repository.OrderRepository;

@Service
public class CustomerService {
    @Autowired
    private CustomerRepository customerRepository;
    
    @Autowired
    private OrderRepository orderRepository;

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

    
    public CustomerDTO createCustomer(CustomerDTO customerDTO) {
        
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
        
        
        String defaultPassword = "123456"; 
        customer.setPassword(customerDTO.getPassword() != null ? customerDTO.getPassword() : defaultPassword);
        
        customer.setCreatedAt(java.time.LocalDateTime.now());
        customer.setUpdatedAt(java.time.LocalDateTime.now());
        Customer saved = customerRepository.save(customer);
        return toDTO(saved);
    }

    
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

    
    public Customer toEntity(CustomerDTO dto) {
        if (dto == null) return null;
        return Customer.builder()
                .customerId(dto.getCustomerId())
                .name(dto.getName())
                .email(dto.getEmail())
                .avatarUrl(dto.getAvatarUrl())
                .build();
    }

    
    public CustomerDTO getCustomerDTOById(Long id) {
        Customer customer = customerRepository.findById(id)
            .orElseThrow(() -> new RuntimeException("Không tìm thấy khách hàng"));
        return toDTO(customer);
    }

    
    public Customer findById(Long id) {
        return customerRepository.findById(id).orElse(null);
    }

    /**
     * Lấy thống kê đơn hàng của khách hàng
     */
    public Map<String, Object> getCustomerOrderStats(Long customerId) {
        Map<String, Object> stats = new HashMap<>();
        
        try {
            // Lấy tất cả đơn hàng của khách hàng
            List<Order> customerOrders = orderRepository.findByCustomerCustomerId(customerId);
            
            if (customerOrders.isEmpty()) {
                stats.put("totalOrders", 0);
                stats.put("completedOrders", 0);
                stats.put("pendingOrders", 0);
                stats.put("totalSpent", 0);
                return stats;
            }
            
            // Tính tổng đơn hàng
            stats.put("totalOrders", customerOrders.size());
            
            // Tính đơn hàng đã hoàn thành
            long completedOrders = customerOrders.stream()
                .filter(order -> "COMPLETED".equals(order.getStatus()))
                .count();
            stats.put("completedOrders", completedOrders);
            
            // Tính đơn hàng đang xử lý
            long pendingOrders = customerOrders.stream()
                .filter(order -> "PENDING".equals(order.getStatus()) || "PROCESSING".equals(order.getStatus()))
                .count();
            stats.put("pendingOrders", pendingOrders);
            
            // Tính tổng chi tiêu
            double totalSpent = customerOrders.stream()
                .filter(order -> "COMPLETED".equals(order.getStatus()))
                .mapToDouble(order -> order.getTotalAmount() != null ? order.getTotalAmount().doubleValue() : 0)
                .sum();
            stats.put("totalSpent", totalSpent);
            
        } catch (Exception e) {
            // Log lỗi và trả về thống kê mặc định
            System.err.println("Lỗi khi lấy thống kê đơn hàng của khách hàng " + customerId + ": " + e.getMessage());
            stats.put("totalOrders", 0);
            stats.put("completedOrders", 0);
            stats.put("pendingOrders", 0);
            stats.put("totalSpent", 0);
        }
        
        return stats;
    }
}