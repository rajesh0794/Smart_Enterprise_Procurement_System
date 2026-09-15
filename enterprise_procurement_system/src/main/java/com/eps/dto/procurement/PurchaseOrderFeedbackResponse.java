package com.eps.dto.procurement;

import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@Builder
public class PurchaseOrderFeedbackResponse {
    private Long feedbackId;
    private Long purchaseOrderId;
    private String poNumber;
    private Long reviewerUserId;
    private Integer rating;
    private String review;
    private String description;
    private LocalDateTime createdAt;
}
