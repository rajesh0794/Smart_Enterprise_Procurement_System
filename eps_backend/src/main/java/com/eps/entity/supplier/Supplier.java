package com.eps.entity.supplier;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "supplier")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Supplier {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "supplier_id")
    private Long supplierId;

    @Column(name = "supplier_name", nullable = false, length = 150)
    private String supplierName;

    @Column(name = "supplier_code", length = 30)
    private String supplierCode;

    @Column(length = 150)
    private String email;

    @Column(length = 255)
    private String password;

    @Column(length = 20)
    private String phone;

    @Column(name = "gst_number", length = 30)
    private String gstNumber;

    @Column(name = "tax_number", length = 30)
    private String taxNumber;

    @Column(length = 255)
    private String address;

    @Column(length = 100)
    private String city;

    @Column(length = 100)
    private String state;

    @Column(length = 100)
    private String country;

    @Column(name = "postal_code", length = 20)
    private String postalCode;

    @Column(precision = 3, scale = 2)
    private BigDecimal rating;

    @Column(length = 20)
    @Builder.Default
    private String status = "ACTIVE";

    @Column(name = "failed_attempts", nullable = false)
    @Builder.Default
    private Integer failedAttempts = 0;

    @Column(name = "locked_until")
    private LocalDateTime lockedUntil;

    @Column(nullable = false)
    @Builder.Default
    private Boolean blacklisted = false;

    @Column(name = "blacklist_reason", length = 500)
    private String blacklistReason;

    @Column(name = "on_time_delivery_pct", precision = 5, scale = 2)
    @Builder.Default
    private BigDecimal onTimeDeliveryPct = BigDecimal.valueOf(96.00);

    @Column(name = "rejection_rate_pct", precision = 5, scale = 2)
    @Builder.Default
    private BigDecimal rejectionRatePct = BigDecimal.valueOf(2.00);

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        this.createdAt = LocalDateTime.now();
        this.updatedAt = LocalDateTime.now();
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }
}
