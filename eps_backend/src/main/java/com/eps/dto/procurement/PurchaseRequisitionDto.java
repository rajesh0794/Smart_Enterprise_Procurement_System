package com.eps.dto.procurement;

import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PurchaseRequisitionDto {

    private Long requestId;
    private String requestNumber;
    private Long requestedById;
    private String requestedByName;
    private Long departmentId;
    private String departmentName;
    private String costCenter;
    private LocalDate requestDate;
    private LocalDate requiredDate;
    private String priority;
    private String urgency;
    private String status;
    private Integer currentStage;
    private LocalDateTime slaDueAt;
    private Boolean isDraft;
    private BigDecimal taxAmount;
    private BigDecimal totalAmount;
    private String justification;
    private String remarks;
    private String quotationFileKey;
    private String quotationFileName;
    private String secondQuotationKey;
    private String secondQuotationName;
    private String changesRequestedNote;
    private List<PurchaseRequisitionItemDto> items;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
