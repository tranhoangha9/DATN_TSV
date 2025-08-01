package com.datn.teeshirt.Service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;

import jakarta.annotation.PostConstruct;
import java.io.IOException;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Map;

@Service
public class AddressService {
    
    private Map<String, JsonNode> provincesData = new HashMap<>();
    private Map<String, JsonNode> wardsData = new HashMap<>();
    private final ObjectMapper objectMapper = new ObjectMapper();
    
    @PostConstruct
    public void initializeAddressData() {
        try {
            loadProvincesData();
            loadWardsData();
        } catch (IOException e) {
            System.err.println("Error loading address data: " + e.getMessage());
        }
    }
    
    private void loadProvincesData() throws IOException {
        ClassPathResource resource = new ClassPathResource("static/province.json");
        try (InputStream inputStream = resource.getInputStream()) {
            JsonNode rootNode = objectMapper.readTree(inputStream);
            if (rootNode.isObject()) {
                rootNode.fields().forEachRemaining(entry -> {
                    provincesData.put(entry.getKey(), entry.getValue());
                });
            }
        }
    }
    
    private void loadWardsData() throws IOException {
        ClassPathResource resource = new ClassPathResource("static/ward.json");
        try (InputStream inputStream = resource.getInputStream()) {
            JsonNode rootNode = objectMapper.readTree(inputStream);
            if (rootNode.isObject()) {
                rootNode.fields().forEachRemaining(entry -> {
                    wardsData.put(entry.getKey(), entry.getValue());
                });
            }
        }
    }
    
    public String getProvinceNameByCode(String provinceCode) {
        if (provinceCode == null || provinceCode.isEmpty()) {
            return "";
        }
        
        JsonNode province = provincesData.get(provinceCode);
        if (province != null && province.has("name_with_type")) {
            return province.get("name_with_type").asText();
        }
        return "";
    }
    
    public String getWardNameByCode(String wardCode) {
        if (wardCode == null || wardCode.isEmpty()) {
            return "";
        }
        
        JsonNode ward = wardsData.get(wardCode);
        if (ward != null && ward.has("name_with_type")) {
            return ward.get("name_with_type").asText();
        }
        return "";
    }
    
    public String buildFullAddress(String specificAddress, String provinceId, String wardId) {
        StringBuilder fullAddress = new StringBuilder();
        
        if (specificAddress != null && !specificAddress.trim().isEmpty()) {
            fullAddress.append(specificAddress.trim());
        }
        
        String wardName = getWardNameByCode(wardId);
        if (!wardName.isEmpty()) {
            if (fullAddress.length() > 0) {
                fullAddress.append(", ");
            }
            fullAddress.append(wardName);
        }
        
        String provinceName = getProvinceNameByCode(provinceId);
        if (!provinceName.isEmpty()) {
            if (fullAddress.length() > 0) {
                fullAddress.append(", ");
            }
            fullAddress.append(provinceName);
        }
        
        return fullAddress.toString();
    }
} 