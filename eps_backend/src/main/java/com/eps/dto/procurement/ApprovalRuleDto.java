package com.eps.dto.procurement;

import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ApprovalRuleDto {
    private Long approvalRuleId;
    private String ruleName;
    private String ruleType;
    private Long departmentId;
    private BigDecimal minimumAmount;
    private BigDecimal maximumAmount;
    private Integer requiredApprovalLevel;
    private String status;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
