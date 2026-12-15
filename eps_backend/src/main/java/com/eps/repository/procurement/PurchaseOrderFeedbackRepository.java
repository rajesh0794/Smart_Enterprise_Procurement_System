package com.eps.repository.procurement;

import com.eps.entity.procurement.PurchaseOrderFeedback;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PurchaseOrderFeedbackRepository extends JpaRepository<PurchaseOrderFeedback, Long> {
    boolean existsByPurchaseOrder_PoIdAndReviewer_UserId(Long purchaseOrderId, Long reviewerUserId);
}
