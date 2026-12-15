package com.eps.dto.procurement;

import lombok.Data;

import java.time.LocalDateTime;

@Data
public class DeliveryStatusUpdateRequest {
    private String status;
    private Long warehouseId;
    private String trackingNumber;
    private String carrierName;
    private String location;
    private LocalDateTime eta;
    private LocalDateTime actualArrivalAt;
    private String note;
}
