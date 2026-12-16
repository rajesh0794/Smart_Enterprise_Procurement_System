package com.eps.dto.finance;

import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BudgetDto {

    private Long budgetId;
    private Long departmentId;
    private String fiscalYear;
    private String quarter;
    private BigDecimal allocatedAmount;
    private BigDecimal utilizedAmount;
    private LocalDate startDate;
    private LocalDate endDate;
    private String status;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
