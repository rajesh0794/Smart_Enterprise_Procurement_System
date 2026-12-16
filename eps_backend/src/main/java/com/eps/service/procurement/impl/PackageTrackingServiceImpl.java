package com.eps.service.procurement.impl;

import com.eps.dto.procurement.DeliveryStatusResponse;
import com.eps.dto.procurement.DeliveryStatusUpdateRequest;
import com.eps.entity.procurement.PackageTracking;
import com.eps.entity.procurement.PurchaseOrder;
import com.eps.repository.procurement.PackageTrackingRepository;
import com.eps.repository.procurement.PurchaseOrderRepository;
import com.eps.repository.organization.UserRepository;
import com.eps.service.common.NotificationService;
import com.eps.service.procurement.PackageTrackingService;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Set;

@Service
@RequiredArgsConstructor
@Transactional
public class PackageTrackingServiceImpl implements PackageTrackingService {
    private static final Set<String> STATUSES = Set.of(
            "CREATED", "ACCEPTED", "IN_PRODUCTION", "PACKED", "DISPATCHED", "SHIPPED",
            "IN_TRANSIT", "OUT_FOR_DELIVERY", "DELIVERED", "DELAYED", "CANCELLED");

    private final PackageTrackingRepository trackingRepository;
    private final PurchaseOrderRepository purchaseOrderRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;

    @Override
    @Transactional(readOnly = true)
    public DeliveryStatusResponse getByPurchaseOrder(Long purchaseOrderId) {
        return trackingRepository.findByPurchaseOrder_PoId(purchaseOrderId)
                .map(this::toResponse)
                .orElseThrow(() -> new EntityNotFoundException("Package tracking not found for purchase order: " + purchaseOrderId));
    }

    @Override
    public DeliveryStatusResponse update(Long purchaseOrderId, DeliveryStatusUpdateRequest request) {
        return updateInternal(purchaseOrderId, request, null);
        }

        @Override
        public DeliveryStatusResponse updateAndNotify(Long purchaseOrderId, Long userId, DeliveryStatusUpdateRequest request) {
        userRepository.findById(userId)
            .orElseThrow(() -> new EntityNotFoundException("User not found with id: " + userId));
        DeliveryStatusResponse response = updateInternal(purchaseOrderId, request, userId);
        notificationService.createAndSendNotification(userId,
            "Delivery update for purchase order " + response.getPoNumber(),
            "Purchase order " + response.getPoNumber() + " is " + response.getStatus()
                + ". Location: " + (response.getLocation() == null ? "N/A" : response.getLocation())
                + ". ETA: " + (response.getEta() == null ? "N/A" : response.getEta()) + ".",
            "PURCHASE_ORDER", purchaseOrderId);
        return response;
        }

        private DeliveryStatusResponse updateInternal(Long purchaseOrderId, DeliveryStatusUpdateRequest request, Long userId) {
        if (request == null || request.getStatus() == null || request.getStatus().isBlank()) {
            throw new IllegalArgumentException("Delivery status is required.");
        }
        String status = request.getStatus().trim().toUpperCase();
        if (!STATUSES.contains(status)) {
            throw new IllegalArgumentException("Status must be one of: " + STATUSES);
        }

        PurchaseOrder purchaseOrder = purchaseOrderRepository.findById(purchaseOrderId)
                .orElseThrow(() -> new EntityNotFoundException("Purchase order not found with id: " + purchaseOrderId));
        PackageTracking tracking = trackingRepository.findByPurchaseOrder_PoId(purchaseOrderId)
                .orElseGet(() -> PackageTracking.builder().purchaseOrder(purchaseOrder).build());

        tracking.setStatus(status);
        tracking.setTrackingNumber(request.getTrackingNumber());
        tracking.setCarrierName(request.getCarrierName());
        tracking.setLocation(request.getLocation());
        tracking.setEta(request.getEta());
        tracking.setNote(request.getNote());
        if ("DELIVERED".equals(status)) {
            tracking.setActualArrivalAt(request.getActualArrivalAt() != null
                    ? request.getActualArrivalAt() : LocalDateTime.now());
            purchaseOrder.setStatus("DELIVERED");
        }

        return toResponse(trackingRepository.save(tracking));
    }

    private DeliveryStatusResponse toResponse(PackageTracking tracking) {
        return DeliveryStatusResponse.builder()
                .orderId(tracking.getPurchaseOrder().getPoId())
                .poNumber(tracking.getPurchaseOrder().getPoNumber())
                .status(tracking.getStatus())
                .trackingNumber(tracking.getTrackingNumber())
                .warehouseId(null)
                .location(tracking.getLocation())
                .carrierName(tracking.getCarrierName())
                .eta(tracking.getEta())
                .actualArrivalAt(tracking.getActualArrivalAt())
                .note(tracking.getNote())
                .updatedAt(tracking.getUpdatedAt())
                .build();
    }
}