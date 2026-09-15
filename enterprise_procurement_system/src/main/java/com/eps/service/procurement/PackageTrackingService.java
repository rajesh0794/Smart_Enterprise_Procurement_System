package com.eps.service.procurement;

import com.eps.dto.procurement.DeliveryStatusResponse;
import com.eps.dto.procurement.DeliveryStatusUpdateRequest;

public interface PackageTrackingService {
    DeliveryStatusResponse getByPurchaseOrder(Long purchaseOrderId);
    DeliveryStatusResponse update(Long purchaseOrderId, DeliveryStatusUpdateRequest request);
    DeliveryStatusResponse updateAndNotify(Long purchaseOrderId, Long userId, DeliveryStatusUpdateRequest request);
}