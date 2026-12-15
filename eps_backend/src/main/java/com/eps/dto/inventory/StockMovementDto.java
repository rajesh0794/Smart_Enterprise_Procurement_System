package com.eps.dto.inventory;

import lombok.*;
import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class StockMovementDto {

    private Long movementId;
    private Long warehouseId;
    private Long productId;
    private String movementType;
    private Integer quantity;
    private String referenceType;
    private Long referenceId;
    private Long performedById;
    private LocalDateTime movementDate;
}
