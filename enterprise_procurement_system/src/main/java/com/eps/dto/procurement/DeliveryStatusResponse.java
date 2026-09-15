package com.eps.dto.procurement;

import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@Builder
public class DeliveryStatusResponse {
    private Long orderId;
    private String poNumber;
    private String status;
    private String trackingNumber;
    private Long warehouseId;
    private String location;
    private String carrierName;
    private LocalDateTime eta;
    private LocalDateTime actualArrivalAt;
    private String note;
    private LocalDateTime updatedAt;
}
