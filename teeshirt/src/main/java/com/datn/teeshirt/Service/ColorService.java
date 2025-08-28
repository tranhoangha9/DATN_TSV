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
import org.springframework.transaction.annotation.Transactional;

import com.datn.teeshirt.DTO.ColorDTO;
import com.datn.teeshirt.Entity.Color;
import com.datn.teeshirt.Entity.ProductVariant;
import com.datn.teeshirt.Repository.ColorRepository;
import com.datn.teeshirt.Repository.ProductVariantRepository;

@Service
public class ColorService {

    @Autowired
    private ColorRepository colorRepository;

    @Autowired
    private ProductVariantRepository productVariantRepository;

    
    public List<ColorDTO> getAllColors() {
        return colorRepository.findAll().stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    
    public Page<ColorDTO> searchColors(String search, int page, int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("colorId").descending());
        String searchTerm = search != null ? search.trim() : "";

        if (searchTerm.isEmpty()) {
            return colorRepository.findAll(pageable).map(this::convertToDTO);
        } else {
            return colorRepository.findByNameContainingIgnoreCase(searchTerm, pageable)
                    .map(this::convertToDTO);
        }
    }

    
    public Optional<ColorDTO> getColorById(Long id) {
        return colorRepository.findById(id).map(this::convertToDTO);
    }

    
    public List<ColorDTO> getColorsByProductId(Long productId) {
        List<ProductVariant> variants = productVariantRepository.findByProduct_ProductId(productId);
        return variants.stream()
                .map(variant -> variant.getColor())
                .distinct()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    
    public ColorDTO createColor(ColorDTO colorDTO) {
        
        if (colorRepository.existsByNameIgnoreCase(colorDTO.getName())) {
            throw new RuntimeException("Tên màu sắc đã tồn tại");
        }

        
        if (colorRepository.existsByHexCodeIgnoreCase(colorDTO.getHexCode())) {
            throw new RuntimeException("Mã màu đã tồn tại");
        }

        Color color = Color.builder()
                .name(colorDTO.getName().trim())
                .hexCode(colorDTO.getHexCode().toUpperCase())
                .build();

        Color savedColor = colorRepository.save(color);
        return convertToDTO(savedColor);
    }

    
    public ColorDTO updateColor(Long id, ColorDTO colorDTO) {
        Optional<Color> existingColor = colorRepository.findById(id);
        if (existingColor.isEmpty()) {
            throw new RuntimeException("Không tìm thấy màu sắc với ID: " + id);
        }

        Color color = existingColor.get();

        
        if (!color.getName().equalsIgnoreCase(colorDTO.getName().trim()) &&
                colorRepository.existsByNameIgnoreCase(colorDTO.getName().trim())) {
            throw new RuntimeException("Tên màu sắc đã tồn tại");
        }

        
        if (!color.getHexCode().equalsIgnoreCase(colorDTO.getHexCode()) &&
                colorRepository.existsByHexCodeIgnoreCase(colorDTO.getHexCode())) {
            throw new RuntimeException("Mã màu đã tồn tại");
        }

        color.setName(colorDTO.getName().trim());
        color.setHexCode(colorDTO.getHexCode().toUpperCase());
        Color updatedColor = colorRepository.save(color);
        return convertToDTO(updatedColor);
    }

    
    @Transactional
    public boolean deleteColor(Long id) {
        Optional<Color> color = colorRepository.findById(id);
        if (color.isEmpty()) {
            throw new RuntimeException("Không tìm thấy màu sắc với ID: " + id);
        }

        Color colorEntity = color.get();
        
        // Kiểm tra xem màu sắc có được sử dụng trong sản phẩm nào không
        List<ProductVariant> variantsUsingColor = productVariantRepository.findByColorId(id);
        if (!variantsUsingColor.isEmpty()) {
            int productCount = variantsUsingColor.stream()
                    .map(variant -> variant.getProduct().getProductId())
                    .distinct()
                    .collect(Collectors.toList())
                    .size();
            
            throw new RuntimeException(
                String.format("Không thể xóa màu sắc '%s' vì đang được sử dụng trong %d sản phẩm. " +
                            "Vui lòng xóa hoặc thay đổi màu sắc của các sản phẩm trước khi xóa màu sắc này.", 
                            colorEntity.getName(), productCount)
            );
        }

        // Xóa màu sắc
        colorRepository.deleteById(id);
        return true;
    }

    
    private ColorDTO convertToDTO(Color color) {
        return ColorDTO.builder()
                .colorId(color.getColorId())
                .name(color.getName())
                .hexCode(color.getHexCode())
                .createdAt(color.getCreatedAt())
                .build();
    }
}