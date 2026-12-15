package com.eps.dto.procurement;

import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class GoodsReceiptItemDto {

    private Long grnItemId;
    private Long goodsReceiptNoteId;
    private Long productId;
    private Integer orderedQuantity;
    private Integer receivedQuantity;
    private Integer acceptedQuantity;
    private Integer rejectedQuantity;
}
