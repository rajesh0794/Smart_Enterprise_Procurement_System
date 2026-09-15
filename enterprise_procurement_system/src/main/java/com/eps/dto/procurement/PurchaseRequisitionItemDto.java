package com.eps.dto.procurement;

import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PurchaseRequisitionItemDto {

    private Long itemId;
    private Long purchaseRequisitionId;
    private Long productId;
    private Integer quantity;
    private BigDecimal estimatedPrice;
    private String remarks;
    private LocalDateTime createdAt;
}
