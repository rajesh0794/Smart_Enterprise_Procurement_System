package com.eps.dto.procurement;

import lombok.Data;

import java.math.BigDecimal;

@Data
public class PurchaseRequisitionStatusRequest {
    private String status;
    private Long approvedById;
    private String comments;
    private BigDecimal approvedUnitPrice;
    private BigDecimal approvedTotalAmount;
    private Long selectedSupplierId;
}