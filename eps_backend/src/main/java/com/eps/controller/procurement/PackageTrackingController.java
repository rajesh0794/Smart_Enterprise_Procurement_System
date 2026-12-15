package com.eps.controller.procurement;

import com.eps.dto.procurement.DeliveryStatusResponse;
import com.eps.dto.procurement.DeliveryStatusUpdateRequest;
import com.eps.service.procurement.PackageTrackingService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/purchase-orders")
@RequiredArgsConstructor
public class PackageTrackingController {
    private final PackageTrackingService service;

    @GetMapping("/{purchaseOrderId}/tracking")
    public ResponseEntity<DeliveryStatusResponse> getTracking(@PathVariable Long purchaseOrderId) {
        return ResponseEntity.ok(service.getByPurchaseOrder(purchaseOrderId));
    }

    @PutMapping("/{purchaseOrderId}/tracking")
    public ResponseEntity<DeliveryStatusResponse> updateTracking(
            @PathVariable Long purchaseOrderId,
            @RequestBody DeliveryStatusUpdateRequest request) {
        return ResponseEntity.ok(service.update(purchaseOrderId, request));
    }

    @PostMapping("/{purchaseOrderId}/tracking/{userId}")
    public ResponseEntity<DeliveryStatusResponse> updateTrackingAndNotify(
            @PathVariable Long purchaseOrderId,
            @PathVariable Long userId,
            @RequestBody DeliveryStatusUpdateRequest request) {
        return ResponseEntity.ok(service.updateAndNotify(purchaseOrderId, userId, request));
    }
}