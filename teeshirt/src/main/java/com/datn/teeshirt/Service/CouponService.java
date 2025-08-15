package com.datn.teeshirt.Service;

import com.datn.teeshirt.DTO.CouponDTO;
import com.datn.teeshirt.Entity.Coupon;
import com.datn.teeshirt.Repository.CouponRepository;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class CouponService {
    @Autowired
    private CouponRepository couponRepository;

    
    public Page<CouponDTO> getAll(int page, int size, String code) {
        Pageable pageable = PageRequest.of(page, size);
        if (code != null && !code.trim().isEmpty()) {
            return couponRepository.findByCodeContainingIgnoreCase(code).stream()
                    .map(this::toDTO)
                    .collect(Collectors.collectingAndThen(Collectors.toList(),
                            list -> new org.springframework.data.domain.PageImpl<>(list, pageable, list.size())));
        }
        return couponRepository.findAll(pageable).map(this::toDTO);
    }

    
    public CouponDTO getById(Long id) {
        return couponRepository.findById(id).map(this::toDTO).orElse(null);
    }

    
    @Transactional
    public CouponDTO create(CouponDTO dto) {
        
        if (dto.getDiscountValue() == null || dto.getDiscountValue().doubleValue() <= 0 || dto.getDiscountValue().doubleValue() > 99) {
            throw new IllegalArgumentException("Giá trị phần trăm giảm giá phải lớn hơn 0 và không vượt quá 99%!");
        }
        
        
        if (dto.getMaxDiscountAmount() != null && dto.getMaxDiscountAmount().doubleValue() <= 0) {
            throw new IllegalArgumentException("Giá trị giảm tối đa phải lớn hơn 0!");
        }
        
        
        if (dto.getMinOrderValue() != null && dto.getMinOrderValue().doubleValue() <= 0) {
            throw new IllegalArgumentException("Giá trị đơn hàng tối thiểu phải lớn hơn 0!");
        }
        
        Coupon coupon = toEntity(dto);
        coupon.setUsageCount(dto.getUsageCount() != null ? dto.getUsageCount() : 0);
        coupon.setIsActive(dto.getIsActive() != null ? dto.getIsActive() : true);
        coupon.setType("percentage");
        return toDTO(couponRepository.save(coupon));
    }

    
    @Transactional
    public CouponDTO update(Long id, CouponDTO dto) {
        
        if (dto.getDiscountValue() == null || dto.getDiscountValue().doubleValue() <= 0 || dto.getDiscountValue().doubleValue() > 99) {
            throw new IllegalArgumentException("Giá trị phần trăm giảm giá phải lớn hơn 0 và không vượt quá 99%!");
        }
        
        
        if (dto.getMaxDiscountAmount() != null && dto.getMaxDiscountAmount().doubleValue() <= 0) {
            throw new IllegalArgumentException("Giá trị giảm tối đa phải lớn hơn 0!");
        }
        
        
        if (dto.getMinOrderValue() != null && dto.getMinOrderValue().doubleValue() <= 0) {
            throw new IllegalArgumentException("Giá trị đơn hàng tối thiểu phải lớn hơn 0!");
        }
        
        Coupon coupon = couponRepository.findById(id).orElseThrow();
        coupon.setCode(dto.getCode());
        coupon.setDescription(dto.getDescription());
        coupon.setDiscountValue(dto.getDiscountValue());
        coupon.setMinOrderValue(dto.getMinOrderValue());
        coupon.setMaxDiscountAmount(dto.getMaxDiscountAmount());
        coupon.setStartDate(dto.getStartDate());
        coupon.setEndDate(dto.getEndDate());
        coupon.setMaxUsage(dto.getMaxUsage());
        coupon.setUsageCount(dto.getUsageCount());
        coupon.setIsActive(dto.getIsActive());
        coupon.setApplyToCustomer(dto.getApplyToCustomer());
        coupon.setType("percentage");
        return toDTO(couponRepository.save(coupon));
    }

    
    @Transactional
    public void delete(Long id) {
        couponRepository.deleteById(id);
    }

    
    @Transactional
    public CouponDTO setActive(Long id, boolean active) {
        Coupon coupon = couponRepository.findById(id).orElseThrow();
        coupon.setIsActive(active);
        return toDTO(couponRepository.save(coupon));
    }

    
    private CouponDTO toDTO(Coupon coupon) {
        CouponDTO dto = new CouponDTO();
        dto.setCouponId(coupon.getCouponId());
        dto.setCode(coupon.getCode());
        dto.setDescription(coupon.getDescription());
        dto.setDiscountValue(coupon.getDiscountValue());
        dto.setMinOrderValue(coupon.getMinOrderValue());
        dto.setMaxDiscountAmount(coupon.getMaxDiscountAmount());
        dto.setStartDate(coupon.getStartDate());
        dto.setEndDate(coupon.getEndDate());
        dto.setMaxUsage(coupon.getMaxUsage());
        dto.setUsageCount(coupon.getUsageCount());
        dto.setIsActive(coupon.getIsActive());
        dto.setApplyToCustomer(coupon.getApplyToCustomer());
        dto.setType(coupon.getType());
        return dto;
    }

    
    private Coupon toEntity(CouponDTO dto) {
        Coupon.CouponBuilder builder = Coupon.builder()
                .code(dto.getCode())
                .description(dto.getDescription())
                .discountValue(dto.getDiscountValue())
                .minOrderValue(dto.getMinOrderValue())
                .maxDiscountAmount(dto.getMaxDiscountAmount())
                .startDate(dto.getStartDate())
                .endDate(dto.getEndDate())
                .maxUsage(dto.getMaxUsage())
                .usageCount(dto.getUsageCount() != null ? dto.getUsageCount() : 0)
                .isActive(dto.getIsActive() != null ? dto.getIsActive() : true)
                .applyToCustomer(dto.getApplyToCustomer() != null ? dto.getApplyToCustomer() : "all")
                .type("percentage");
        
        
        if (dto.getCouponId() != null) {
            builder.couponId(dto.getCouponId());
        }
        
        return builder.build();
    }

    public List<CouponDTO> getAvailableCouponsForCustomer() {
        return couponRepository.findAll().stream()
                .filter(coupon -> coupon.getIsActive() && coupon.getStartDate().isBefore(LocalDateTime.now()) && coupon.getEndDate().isAfter(LocalDateTime.now()))
                .map(this::toDTO)
                .collect(Collectors.toList());
    }

    public Map<String, Object> validateAndCalculateDiscount(String code, BigDecimal totalAmount) {
        Map<String, Object> result = new HashMap<>();
        
        
        var couponOpt = couponRepository.findByCode(code);
        if (couponOpt.isEmpty()) {
            result.put("success", false);
            result.put("message", "Mã giảm giá không tồn tại!");
            result.put("data", null);
            return result;
        }
        var coupon = couponOpt.get();
        LocalDateTime now = LocalDateTime.now();
        
        
        if (!Boolean.TRUE.equals(coupon.getIsActive())) {
            result.put("success", false);
            result.put("message", "Mã giảm giá không còn hiệu lực!");
            result.put("data", null);
            return result;
        }
        
        
        if (now.isBefore(coupon.getStartDate()) || now.isAfter(coupon.getEndDate())) {
            result.put("success", false);
            result.put("message", "Mã giảm giá không còn hiệu lực hoặc chưa đến thời gian áp dụng!");
            result.put("data", null);
            return result;
        }
        
        
        if (coupon.getMaxUsage() != null && coupon.getUsageCount() >= coupon.getMaxUsage()) {
            result.put("success", false);
            result.put("message", "Mã giảm giá đã hết lượt sử dụng!");
            result.put("data", null);
            return result;
        }
        
        
        if (coupon.getMinOrderValue() != null && totalAmount.compareTo(coupon.getMinOrderValue()) < 0) {
            result.put("success", false);
            result.put("message", "Đơn hàng chưa đủ giá trị tối thiểu " + coupon.getMinOrderValue().toPlainString() + " VNĐ!");
            result.put("data", null);
            return result;
        }
        
        
        BigDecimal discount = BigDecimal.ZERO;
        BigDecimal percent = coupon.getDiscountValue();
        
        
        if (percent.compareTo(new BigDecimal("99")) > 0) {
            percent = new BigDecimal("99");
        }
        
        
        BigDecimal calculatedDiscount = totalAmount.multiply(percent).divide(new BigDecimal("100"));
        
        
        boolean isMaxDiscountApplied = false;
        if (coupon.getMaxDiscountAmount() != null && calculatedDiscount.compareTo(coupon.getMaxDiscountAmount()) > 0) {
            discount = coupon.getMaxDiscountAmount();
            isMaxDiscountApplied = true;
        } else {
            discount = calculatedDiscount;
        }
        
        
        if (discount.compareTo(BigDecimal.ZERO) <= 0) {
            result.put("success", false);
            result.put("message", "Không thể tính toán giảm giá!");
            result.put("data", null);
            return result;
        }
        
        
        Map<String, Object> data = new HashMap<>();
        data.put("discountAmount", discount);
        data.put("couponId", coupon.getCouponId());
        data.put("code", coupon.getCode());
        data.put("description", coupon.getDescription());
        data.put("type", "percentage");
        data.put("percentage", percent);
        data.put("maxDiscountAmount", coupon.getMaxDiscountAmount());
        data.put("minOrderValue", coupon.getMinOrderValue());
        data.put("calculatedDiscount", calculatedDiscount);
        data.put("isMaxDiscountApplied", isMaxDiscountApplied);
        
        String message = "Áp dụng thành công: Giảm " + percent + "%";
        if (coupon.getMaxDiscountAmount() != null) {
            message += " (tối đa " + coupon.getMaxDiscountAmount().toPlainString() + " VNĐ)";
            if (isMaxDiscountApplied) {
                message += " - Đã áp dụng giảm giá tối đa";
            }
        }
        message += " - Tiết kiệm " + discount.toPlainString() + " VNĐ";
        
        result.put("success", true);
        result.put("message", message);
        result.put("data", data);
        return result;
    }
    
    
    @Transactional
    public void incrementUsageCount(Long couponId) {
        couponRepository.findById(couponId).ifPresent(coupon -> {
            coupon.setUsageCount(coupon.getUsageCount() + 1);
            couponRepository.save(coupon);
        });
    }
} 