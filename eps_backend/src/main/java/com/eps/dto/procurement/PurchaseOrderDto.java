package com.eps.dto.procurement;

import com.fasterxml.jackson.annotation.JsonAlias;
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
public class PurchaseOrderDto {

    private Long poId;
    private String poNumber;
    private Long supplierId;
    private String supplierName;
    private Long purchaseRequisitionId;
    private String requestNumber;
    private Long requestedById;
    private Long cartId;
    private LocalDate orderDate;
    @JsonAlias("requiredDate")
    private LocalDate expectedDeliveryDate;
    private BigDecimal totalAmount;
    private BigDecimal taxAmount;
    private BigDecimal discount;
    private BigDecimal grandTotal;
    private String status;
    private String paymentTerms;
    private String supplierResponseStatus;
    private LocalDate proposedDeliveryDate;
    private String supplierResponseNote;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private List<PurchaseOrderItemDto> items;
}
