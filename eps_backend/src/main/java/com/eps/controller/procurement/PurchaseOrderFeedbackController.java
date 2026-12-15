package com.eps.controller.procurement;

import com.eps.dto.procurement.PurchaseOrderFeedbackRequest;
import com.eps.dto.procurement.PurchaseOrderFeedbackResponse;
import com.eps.service.procurement.PurchaseOrderFeedbackService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/purchase-orders")
@RequiredArgsConstructor
public class PurchaseOrderFeedbackController {

    private final PurchaseOrderFeedbackService service;

    @PostMapping("/{purchaseOrderId}/feedback/{reviewerUserId}")
    public ResponseEntity<PurchaseOrderFeedbackResponse> create(
            @PathVariable Long purchaseOrderId,
            @PathVariable Long reviewerUserId,
            @RequestBody PurchaseOrderFeedbackRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(service.create(purchaseOrderId, reviewerUserId, request));
    }
}
