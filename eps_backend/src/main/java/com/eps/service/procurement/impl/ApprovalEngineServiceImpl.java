package com.eps.service.procurement.impl;

import com.eps.entity.procurement.ApprovalRule;
import com.eps.entity.procurement.PurchaseOrder;
import com.eps.entity.procurement.PurchaseRequisition;
import com.eps.repository.procurement.ApprovalRuleRepository;
import com.eps.service.procurement.ApprovalEngineService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.Comparator;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ApprovalEngineServiceImpl implements ApprovalEngineService {

    private final ApprovalRuleRepository approvalRuleRepository;

    @Override
    public void validateApprovalThreshold(PurchaseOrder purchaseOrder) {
        if (purchaseOrder == null || purchaseOrder.getGrandTotal() == null) {
            return;
        }
        PurchaseRequisition linkedReq = purchaseOrder.getPurchaseRequisition();
        if (linkedReq == null) {
            return;
        }
        if (!"APPROVED".equalsIgnoreCase(linkedReq.getStatus())) {
            BigDecimal amount = purchaseOrder.getGrandTotal();
            List<ApprovalRule> rules = approvalRuleRepository.findAll();

            ApprovalRule matchingRule = rules.stream()
                    .filter(rule -> rule.getStatus() == null || "ACTIVE".equalsIgnoreCase(rule.getStatus()))
                    .filter(rule -> amount.compareTo(rule.getMinimumAmount() == null ? BigDecimal.ZERO : rule.getMinimumAmount()) >= 0)
                    .filter(rule -> rule.getMaximumAmount() == null || amount.compareTo(rule.getMaximumAmount()) <= 0)
                    .min(Comparator.comparingInt(ApprovalRule::getRequiredApprovalLevel))
                    .orElse(null);

            int requiredLevel = matchingRule != null && matchingRule.getRequiredApprovalLevel() != null
                    ? matchingRule.getRequiredApprovalLevel() : 1;
            int currentStage = linkedReq.getCurrentStage() != null ? linkedReq.getCurrentStage() : 1;
            if (requiredLevel > 1 && currentStage < requiredLevel) {
                throw new IllegalStateException(
                        "Approval threshold requires level " + requiredLevel + " approval before PO can be approved."
                );
            }
        }
    }
}
