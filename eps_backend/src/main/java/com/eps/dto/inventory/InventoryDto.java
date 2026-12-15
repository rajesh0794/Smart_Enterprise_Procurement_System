package com.eps.dto.inventory;

import lombok.*;
import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class InventoryDto {

    private Long inventoryId;
    private Long warehouseId;
    private Long productId;
    private Integer availableQuantity;
    private Integer reservedQuantity;
    private Integer damagedQuantity;
    private Integer reorderLevel;
    private LocalDateTime lastStockUpdate;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
