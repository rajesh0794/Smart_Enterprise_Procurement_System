package com.eps.dto.finance;

import lombok.Builder;
import lombok.Value;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Value
@Builder
public class GatewayPaymentResponse {
    Long transactionId;
    Long purchaseOrderId;
    String gatewayReference;
    String paymentMethod;
    BigDecimal amount;
    String status;
    LocalDateTime otpExpiresAt;
    String message;
    String sandboxOtp;
}
