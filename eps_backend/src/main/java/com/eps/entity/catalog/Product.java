package com.eps.entity.catalog;

import jakarta.persistence.*;
import com.eps.entity.supplier.Supplier;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "product")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Product {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "product_id")
    private Long productId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "category_id", nullable = false)
    private Category category;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "supplier_id")
    private Supplier supplier;

    @Column(name = "product_name", nullable = false, length = 150)
    private String productName;

    @Column(unique = true, length = 50)
    private String sku;

    @Column(length = 100)
    private String brand;

    @Column(length = 30)
    private String unit;

    @Column(precision = 14, scale = 2, nullable = false)
    @Builder.Default
    private BigDecimal price = BigDecimal.ZERO;

    @Column(length = 500)
    private String description;

    @Column(name = "minimum_stock")
    @Builder.Default
    private Integer minimumStock = 0;

    @Column(name = "maximum_stock")
    private Integer maximumStock;

    @Column(name = "reorder_level")
    @Builder.Default
    private Integer reorderLevel = 0;

    @Column(length = 20)
    @Builder.Default
    private String status = "ACTIVE";

    @Column(nullable = false)
    @Builder.Default
    private Boolean verified = false;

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
