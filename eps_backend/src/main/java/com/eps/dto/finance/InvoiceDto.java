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
public class InvoiceDto {

    private Long invoiceId;
    private Long supplierId;
    private String supplierName;
    private Long purchaseOrderId;
    private String poNumber;
    private String invoiceNumber;
    private LocalDate invoiceDate;
    private BigDecimal subtotal;
    private BigDecimal tax;
    private BigDecimal discount;
    private BigDecimal totalAmount;
    private String status;
    private String matchStatus;
    private BigDecimal varianceAmount;
    private BigDecimal tolerancePct;
    private String matchNotes;
    private String pdfFileKey;
    private String pdfFileName;
    private String overrideReason;
    private String disputeReason;
    private Integer qtyOrdered;
    private Integer qtyReceived;
    private Integer qtyInvoiced;
    private LocalDateTime createdAt;
}
