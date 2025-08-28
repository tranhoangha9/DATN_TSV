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

import com.datn.teeshirt.DTO.SizeDTO;
import com.datn.teeshirt.Entity.ProductVariant;
import com.datn.teeshirt.Entity.Size;
import com.datn.teeshirt.Repository.ProductVariantRepository;
import com.datn.teeshirt.Repository.SizeRepository;

@Service
public class SizeService {

    @Autowired
    private SizeRepository sizeRepository;

    @Autowired
    private ProductVariantRepository productVariantRepository;

    
    public List<SizeDTO> getAllSizes() {
        return sizeRepository.findAll().stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    
    public Page<SizeDTO> searchSizes(String search, int page, int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("sizeId").descending());
        String searchTerm = search != null ? search.trim() : "";

        if (searchTerm.isEmpty()) {
            return sizeRepository.findAll(pageable).map(this::convertToDTO);
        } else {
            return sizeRepository.findByNameContainingIgnoreCase(searchTerm, pageable)
                    .map(this::convertToDTO);
        }
    }

    
    public Optional<SizeDTO> getSizeById(Long id) {
        return sizeRepository.findById(id).map(this::convertToDTO);
    }

    
    public List<SizeDTO> getSizesByProductId(Long productId) {
        List<ProductVariant> variants = productVariantRepository.findByProduct_ProductId(productId);
        return variants.stream()
                .map(variant -> variant.getSize())
                .distinct()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    
    public SizeDTO createSize(SizeDTO sizeDTO) {
        
        if (sizeRepository.existsByNameIgnoreCase(sizeDTO.getName())) {
            throw new RuntimeException("Tên kích cỡ đã tồn tại");
        }

        Size size = Size.builder()
                .name(sizeDTO.getName().trim())
                .build();

        Size savedSize = sizeRepository.save(size);
        return convertToDTO(savedSize);
    }

    
    public SizeDTO updateSize(Long id, SizeDTO sizeDTO) {
        Optional<Size> existingSize = sizeRepository.findById(id);
        if (existingSize.isEmpty()) {
            throw new RuntimeException("Không tìm thấy kích cỡ với ID: " + id);
        }

        Size size = existingSize.get();

        
        if (!size.getName().equalsIgnoreCase(sizeDTO.getName().trim()) &&
                sizeRepository.existsByNameIgnoreCase(sizeDTO.getName().trim())) {
            throw new RuntimeException("Tên kích cỡ đã tồn tại");
        }

        size.setName(sizeDTO.getName().trim());
        Size updatedSize = sizeRepository.save(size);
        return convertToDTO(updatedSize);
    }

    
    @Transactional
    public boolean deleteSize(Long id) {
        Optional<Size> size = sizeRepository.findById(id);
        if (size.isEmpty()) {
            throw new RuntimeException("Không tìm thấy kích cỡ với ID: " + id);
        }

        Size sizeEntity = size.get();
        
        // Kiểm tra xem kích cỡ có được sử dụng trong sản phẩm nào không
        List<ProductVariant> variantsUsingSize = productVariantRepository.findBySizeId(id);
        if (!variantsUsingSize.isEmpty()) {
            int productCount = variantsUsingSize.stream()
                    .map(variant -> variant.getProduct().getProductId())
                    .distinct()
                    .collect(Collectors.toList())
                    .size();
            
            throw new RuntimeException(
                String.format("Không thể xóa kích cỡ '%s' vì đang được sử dụng trong %d sản phẩm. " +
                            "Vui lòng xóa hoặc thay đổi kích cỡ của các sản phẩm trước khi xóa kích cỡ này.", 
                            sizeEntity.getName(), productCount)
            );
        }

        // Xóa kích cỡ
        sizeRepository.deleteById(id);
        return true;
    }

    
    private SizeDTO convertToDTO(Size size) {
        return SizeDTO.builder()
                .sizeId(size.getSizeId())
                .name(size.getName())
                .createdAt(size.getCreatedAt())
                .build();
    }
}