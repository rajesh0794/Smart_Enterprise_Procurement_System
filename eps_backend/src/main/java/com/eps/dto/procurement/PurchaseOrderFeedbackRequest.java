package com.eps.dto.procurement;

import lombok.Data;

@Data
public class PurchaseOrderFeedbackRequest {
    private Integer rating;
    private String review;
    private String description;
}
