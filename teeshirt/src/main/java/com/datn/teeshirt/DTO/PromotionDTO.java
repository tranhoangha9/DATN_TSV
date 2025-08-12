package com.datn.teeshirt.DTO;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.Future;
import jakarta.validation.constraints.FutureOrPresent;

import lombok.Data;

@Data
public class PromotionDTO {
    private Long promotionId;
    
    @NotBlank(message = "Tên chương trình không được để trống")
    @Size(min = 3, max = 100, message = "Tên chương trình phải từ 3 đến 100 ký tự")
    private String name;
    
    @Size(max = 500, message = "Mô tả không được vượt quá 500 ký tự")
    private String description;
    
    @NotNull(message = "Giá trị giảm giá không được để trống")
    @DecimalMin(value = "1.0", message = "Giá trị giảm giá phải từ 1%")
    @DecimalMax(value = "99.0", message = "Giá trị giảm giá không được vượt quá 99%")
    private BigDecimal discountValue;
    
    @NotBlank(message = "Loại giảm giá không được để trống")
    private String type;
    
    @NotNull(message = "Ngày bắt đầu không được để trống")
    @FutureOrPresent(message = "Ngày bắt đầu phải từ hôm nay trở đi")
    private LocalDateTime startDate;
    
    @NotNull(message = "Ngày kết thúc không được để trống")
    @Future(message = "Ngày kết thúc phải trong tương lai")
    private LocalDateTime endDate;
    
    private Boolean isActive;
    private List<Long> productIds;
    private List<Long> variantIds;
    private List<Long> categoryIds;
}
