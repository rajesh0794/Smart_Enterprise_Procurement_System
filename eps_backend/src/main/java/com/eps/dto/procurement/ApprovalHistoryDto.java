package com.eps.dto.procurement;

import lombok.*;
import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ApprovalHistoryDto {

    private Long approvalHistoryId;
    private Long purchaseRequisitionId;
    private Long approvedById;
    private Integer approvalLevel;
    private String status;
    private String comments;
    private LocalDateTime approvedAt;
}
