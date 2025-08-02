package com.datn.teeshirt.DTO;

import java.time.LocalDateTime;
import java.util.List;

import com.datn.teeshirt.Entity.CustomerAddress;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CustomerDTO {
    private Long customerId;
    private String name;
    private String password;
    private String email;
    private String phone;
    private String avatarUrl;
    private String phoneNumber;
    List<CustomerAddress> listCustomerAddresses;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public String getPhoneNumber() { return phone; }
    public void setPhoneNumber(String phoneNumber) { this.phone = phoneNumber; }
}