package com.datn.teeshirt.Entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.Builder.Default;

import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

@Entity
@Table(name = "Order_Status")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class OrderStatus {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "order_status_id")
    private Long orderStatusId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "order_id", nullable = false)
    private Order order;

    @Column(name = "status_name", nullable = false, length = 50)
    private String statusName;

    @Column(name = "previous_status", length = 50)
    private String previousStatus;

    @Column(name = "updated_by", length = 100)
    private String updatedBy;

    @Column(name = "note", length = 500)
    private String note;

    @Default
    @Column(name = "is_automatic", nullable = false)
    private Boolean isAutomatic = false;

    @CreationTimestamp
    @Column(name = "created_at")
    private LocalDateTime createdAt;
} 