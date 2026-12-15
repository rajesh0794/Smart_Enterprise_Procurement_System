package com.eps.dto.procurement;

import lombok.*;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PurchaseRequisitionDto {

    private Long requestId;
    private String requestNumber;
    private Long requestedById;
    private Long departmentId;
    private String departmentName;
    private LocalDate requestDate;
    private LocalDate requiredDate;
    private String priority;
    private String status;
    private String remarks;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
