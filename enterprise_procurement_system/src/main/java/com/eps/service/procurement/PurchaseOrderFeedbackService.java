package com.eps.service.procurement;

import com.eps.dto.procurement.PurchaseOrderFeedbackRequest;
import com.eps.dto.procurement.PurchaseOrderFeedbackResponse;

public interface PurchaseOrderFeedbackService {
    PurchaseOrderFeedbackResponse create(Long purchaseOrderId, Long reviewerUserId,
                                          PurchaseOrderFeedbackRequest request);
}
