package com.eps.dto.inventory;

import lombok.*;
import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class WarehouseDto {

    private Long warehouseId;
    private String warehouseName;
    private String warehouseCode;
    private String location;
    private Long managerId;
    private String phone;
    private String status;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
