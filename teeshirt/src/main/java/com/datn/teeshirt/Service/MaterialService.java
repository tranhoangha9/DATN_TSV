package com.datn.teeshirt.Service;

import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;

import com.datn.teeshirt.DTO.MaterialDTO;
import com.datn.teeshirt.Entity.Material;
import com.datn.teeshirt.Repository.MaterialRepository;

@Service
public class MaterialService {

    @Autowired
    private MaterialRepository materialRepository;

    
    public List<MaterialDTO> getAllMaterials() {
        return materialRepository.findAll().stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    
    public Page<MaterialDTO> searchMaterials(String search, int page, int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("materialId").descending());
        String searchTerm = search != null ? search.trim() : "";
        
        if (searchTerm.isEmpty()) {
            return materialRepository.findAll(pageable).map(this::convertToDTO);
        } else {
            return materialRepository.findByNameContainingIgnoreCase(searchTerm, pageable)
                    .map(this::convertToDTO);
        }
    }

    
    public Optional<MaterialDTO> getMaterialById(Long id) {
        return materialRepository.findById(id).map(this::convertToDTO);
    }

    
    public MaterialDTO createMaterial(MaterialDTO materialDTO) {
        
        if (materialRepository.existsByNameIgnoreCase(materialDTO.getName())) {
            throw new RuntimeException("Tên chất liệu đã tồn tại");
        }

        Material material = Material.builder()
                .name(materialDTO.getName().trim())
                .build();

        Material savedMaterial = materialRepository.save(material);
        return convertToDTO(savedMaterial);
    }

    
    public MaterialDTO updateMaterial(Long id, MaterialDTO materialDTO) {
        Optional<Material> existingMaterial = materialRepository.findById(id);
        if (existingMaterial.isEmpty()) {
            throw new RuntimeException("Không tìm thấy chất liệu với ID: " + id);
        }

        Material material = existingMaterial.get();
        
        
        if (!material.getName().equalsIgnoreCase(materialDTO.getName().trim()) &&
            materialRepository.existsByNameIgnoreCase(materialDTO.getName().trim())) {
            throw new RuntimeException("Tên chất liệu đã tồn tại");
        }

        material.setName(materialDTO.getName().trim());
        Material updatedMaterial = materialRepository.save(material);
        return convertToDTO(updatedMaterial);
    }

    
    public boolean deleteMaterial(Long id) {
        Optional<Material> material = materialRepository.findById(id);
        if (material.isEmpty()) {
            return false;
        }

        
        
        
        materialRepository.deleteById(id);
        return true;
    }

    
    private MaterialDTO convertToDTO(Material material) {
        return MaterialDTO.builder()
                .materialId(material.getMaterialId())
                .name(material.getName())
                .createdAt(material.getCreatedAt())
                .build();
    }
} 