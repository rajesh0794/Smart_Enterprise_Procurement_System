package com.eps.dto.finance;

import lombok.*;
import java.math.BigDecimal;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class InvoiceItemDto {

    private Long invoiceItemId;
    private Long invoiceId;
    private Long productId;
    private Integer quantity;
    private BigDecimal price;
    private BigDecimal tax;
    private BigDecimal subtotal;
}
