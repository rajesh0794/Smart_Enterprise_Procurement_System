package com.eps.dto.procurement;

import lombok.Data;

@Data
public class PurchaseRequisitionStatusRequest {
    private String status;
    private Long approvedById;
    private String comments;
}