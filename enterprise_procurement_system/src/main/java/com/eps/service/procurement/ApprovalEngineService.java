package com.eps.service.procurement;

import com.eps.entity.procurement.PurchaseOrder;

public interface ApprovalEngineService {
    void validateApprovalThreshold(PurchaseOrder purchaseOrder);
}
