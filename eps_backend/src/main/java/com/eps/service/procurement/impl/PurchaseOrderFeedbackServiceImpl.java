package com.eps.service.procurement.impl;

import com.eps.dto.procurement.PurchaseOrderFeedbackRequest;
import com.eps.dto.procurement.PurchaseOrderFeedbackResponse;
import com.eps.entity.procurement.PackageTracking;
import com.eps.entity.procurement.PurchaseOrder;
import com.eps.entity.procurement.PurchaseOrderFeedback;
import com.eps.repository.organization.UserRepository;
import com.eps.repository.procurement.PackageTrackingRepository;
import com.eps.repository.procurement.PurchaseOrderFeedbackRepository;
import com.eps.repository.procurement.PurchaseOrderRepository;
import com.eps.service.procurement.PurchaseOrderFeedbackService;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional
public class PurchaseOrderFeedbackServiceImpl implements PurchaseOrderFeedbackService {

    private final PurchaseOrderFeedbackRepository feedbackRepository;
    private final PurchaseOrderRepository purchaseOrderRepository;
    private final PackageTrackingRepository trackingRepository;
    private final UserRepository userRepository;

    @Override
    public PurchaseOrderFeedbackResponse create(Long purchaseOrderId, Long reviewerUserId,
                                                 PurchaseOrderFeedbackRequest request) {
        if (request == null || request.getRating() == null || request.getRating() < 1 || request.getRating() > 5) {
            throw new IllegalArgumentException("Rating must be between 1 and 5.");
        }

        PurchaseOrder purchaseOrder = purchaseOrderRepository.findById(purchaseOrderId)
                .orElseThrow(() -> new EntityNotFoundException("Purchase order not found with id: " + purchaseOrderId));
        PackageTracking tracking = trackingRepository.findByPurchaseOrder_PoId(purchaseOrderId)
                .orElseThrow(() -> new IllegalStateException("Feedback can only be submitted after delivery."));
        if (!"DELIVERED".equalsIgnoreCase(tracking.getStatus())) {
            throw new IllegalStateException("Feedback can only be submitted after delivery.");
        }
        if (feedbackRepository.existsByPurchaseOrder_PoIdAndReviewer_UserId(purchaseOrderId, reviewerUserId)) {
            throw new IllegalStateException("Feedback has already been submitted for this purchase order by this user.");
        }

        PurchaseOrderFeedback feedback = PurchaseOrderFeedback.builder()
                .purchaseOrder(purchaseOrder)
                .reviewer(userRepository.findById(reviewerUserId)
                        .orElseThrow(() -> new EntityNotFoundException("User not found with id: " + reviewerUserId)))
                .rating(request.getRating())
                .review(request.getReview())
                .description(request.getDescription())
                .build();
        return toResponse(feedbackRepository.save(feedback));
    }

    private PurchaseOrderFeedbackResponse toResponse(PurchaseOrderFeedback feedback) {
        return PurchaseOrderFeedbackResponse.builder()
                .feedbackId(feedback.getFeedbackId())
                .purchaseOrderId(feedback.getPurchaseOrder().getPoId())
                .poNumber(feedback.getPurchaseOrder().getPoNumber())
                .reviewerUserId(feedback.getReviewer().getUserId())
                .rating(feedback.getRating())
                .review(feedback.getReview())
                .description(feedback.getDescription())
                .createdAt(feedback.getCreatedAt())
                .build();
    }
}
