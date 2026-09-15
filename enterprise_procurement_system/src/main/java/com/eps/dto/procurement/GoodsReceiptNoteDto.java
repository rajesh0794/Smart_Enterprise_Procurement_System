package com.eps.dto.procurement;

import lombok.*;
import java.time.LocalDate;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class GoodsReceiptNoteDto {

    private Long grnId;
    private String grnNumber;
    private Long purchaseOrderId;
    private Long receivedById;
    private LocalDate receivedDate;
    private String remarks;
    private String status;
}
