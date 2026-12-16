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
    private String poNumber;
    private Long receivedById;
    private String receivedByName;
    private LocalDate receivedDate;
    private Integer orderedQuantity;
    private Integer receivedQuantity;
    private Integer damagedQuantity;
    private String photoKey;
    private String remarks;
    private String status;
}
