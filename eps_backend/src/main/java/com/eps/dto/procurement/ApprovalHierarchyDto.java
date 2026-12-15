package com.eps.dto.procurement;

import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ApprovalHierarchyDto {

    private Long approvalHierarchyId;
    private Long departmentId;
    private Integer approvalLevel;
    private Long approverId;
    private BigDecimal minimumAmount;
    private BigDecimal maximumAmount;
    private LocalDateTime createdAt;
}
