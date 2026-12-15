package com.eps.dto.catalog;

import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProductDto {

    private Long productId;
    private Long categoryId;
    private String categoryName;
    private Long supplierId;
    private String supplierName;
    private String productName;
    private String sku;
    private String brand;
    private String unit;
    private BigDecimal price;
    private String description;
    private Integer minimumStock;
    private Integer maximumStock;
    private Integer reorderLevel;
    private String status;
    private Boolean verified;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
