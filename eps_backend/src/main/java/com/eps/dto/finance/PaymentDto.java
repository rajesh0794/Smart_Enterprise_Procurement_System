package com.eps.dto.finance;

import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDate;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PaymentDto {

    private Long paymentId;
    private Long invoiceId;
    private String paymentReference;
    private String paymentMethod;
    private LocalDate paymentDate;
    private BigDecimal amount;
    private String paymentStatus;
    private String remarks;
}
