package com.eps.dto.finance;

import lombok.Data;
import java.math.BigDecimal;

@Data
public class GatewayPaymentRequest {
    private Long purchaseOrderId;
    private Long initiatedById;
    private String paymentMethod;
    private BigDecimal amount;
}
