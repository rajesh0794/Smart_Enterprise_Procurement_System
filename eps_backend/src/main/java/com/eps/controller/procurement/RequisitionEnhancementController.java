package com.eps.controller.procurement;

import com.eps.entity.finance.Budget;
import com.eps.entity.procurement.ApprovalHistory;
import com.eps.entity.procurement.PurchaseRequisition;
import com.eps.entity.procurement.PurchaseRequisitionItem;
import com.eps.entity.procurement.RequisitionComment;
import com.eps.entity.supplier.VendorQuote;
import com.eps.exception.ResourceNotFoundException;
import com.eps.exception.BusinessRuleException;
import com.eps.repository.organization.UserRepository;
import org.springframework.security.access.prepost.PreAuthorize;
import com.eps.repository.finance.BudgetRepository;
import com.eps.repository.finance.BudgetReservationRepository;
import com.eps.repository.procurement.ApprovalHistoryRepository;
import com.eps.repository.procurement.PurchaseRequisitionItemRepository;
import com.eps.repository.procurement.PurchaseRequisitionRepository;
import com.eps.repository.procurement.RequisitionCommentRepository;
import com.eps.repository.supplier.VendorQuoteRepository;
import com.eps.service.common.OutboxService;
import com.eps.security.RequisitionAccess;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.*;

@RestController
@RequestMapping("/api/purchase-requisitions")
@RequiredArgsConstructor
public class RequisitionEnhancementController {

    private final RequisitionAccess access;
    private final UserRepository users;

    private PurchaseRequisition visibleRequest(Long id) {
        PurchaseRequisition request = requisitionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("PurchaseRequisition not found with id: " + id));
        access.requireVisible(request);
        return request;
    }

    private final RequisitionCommentRepository commentRepository;
    private final PurchaseRequisitionRepository requisitionRepository;
    private final PurchaseRequisitionItemRepository itemRepository;
    private final ApprovalHistoryRepository approvalHistoryRepository;
    private final BudgetRepository budgetRepository;
    private final BudgetReservationRepository budgetReservationRepository;
    private final VendorQuoteRepository vendorQuoteRepository;
    private final OutboxService outboxService;

    @GetMapping("/{id}/comments")
    @Transactional(readOnly = true)
    public List<RequisitionComment> listComments(@PathVariable Long id) {
        visibleRequest(id);
        return commentRepository.findByRequestIdOrderByCreatedAtAsc(id);
    }

    @PostMapping("/{id}/comments")
    @Transactional
    public ResponseEntity<RequisitionComment> addComment(
            @PathVariable Long id,
            @RequestBody Map<String, Object> body) {
        visibleRequest(id);
        var actor = access.actor();
        var user = users.findById(actor.userId()).orElseThrow();
        String text = Objects.toString(body.get("body"), "").trim();
        if (text.isEmpty()) throw new BusinessRuleException("Comment text is required.");
        RequisitionComment comment = RequisitionComment.builder()
                .requestId(id)
                .authorId(actor.userId())
                .authorName((user.getFirstName() + " " + Objects.toString(user.getLastName(), "")).trim())
                .authorRole(actor.role())
                .body(text)
                .build();
        return ResponseEntity.status(HttpStatus.CREATED).body(commentRepository.save(comment));
    }

    @GetMapping("/{id}/approval-trail")
    @Transactional(readOnly = true)
    public List<Map<String, Object>> approvalTrail(@PathVariable Long id) {
        visibleRequest(id);
        return approvalHistoryRepository.findByPurchaseRequisition_RequestIdOrderByApprovalLevelAsc(id).stream()
                .map(ah -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("approvalHistoryId", ah.getApprovalHistoryId());
                    m.put("approvalLevel", ah.getApprovalLevel());
                    m.put("status", ah.getStatus() != null ? ah.getStatus().name() : null);
                    m.put("comments", ah.getComments());
                    m.put("approvedAt", ah.getApprovedAt());
                    if (ah.getApprovedBy() != null) {
                        m.put("approverId", ah.getApprovedBy().getUserId());
                        m.put("approverName", (ah.getApprovedBy().getFirstName() + " "
                                + (ah.getApprovedBy().getLastName() != null ? ah.getApprovedBy().getLastName() : "")).trim());
                        m.put("approverRole", ah.getApprovedBy().getRole() != null ? ah.getApprovedBy().getRole().getRoleName() : null);
                    }
                    return m;
                })
                .toList();
    }

    @GetMapping("/{id}/review-context")
    @PreAuthorize("hasAnyRole('MANAGER','FINANCE','PROCUREMENT_HEAD','ADMIN','SUPER_ADMIN','AUDITOR')")
    @Transactional(readOnly = true)
    public Map<String, Object> reviewContext(@PathVariable Long id) {
        PurchaseRequisition pr = visibleRequest(id);
        Long deptId = pr.getDepartment() != null ? pr.getDepartment().getDepartmentId() : null;

        List<PurchaseRequisition> deptPrs = deptId != null
                ? requisitionRepository.findByDepartment_DepartmentId(deptId)
                : List.of();
        BigDecimal deptMonthlySpend = deptPrs.stream()
                .filter(r -> !"REJECTED".equalsIgnoreCase(r.getStatus()) && !"WITHDRAWN".equalsIgnoreCase(r.getStatus()))
                .filter(r -> r.getRequestDate() != null && pr.getRequestDate() != null
                        && r.getRequestDate().withDayOfMonth(1).equals(pr.getRequestDate().withDayOfMonth(1)))
                .map(r -> r.getTotalAmount() != null ? r.getTotalAmount() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        List<Map<String, Object>> similarPast = deptPrs.stream()
                .filter(r -> !Objects.equals(r.getRequestId(), pr.getRequestId()))
                .filter(r -> "APPROVED".equalsIgnoreCase(r.getStatus()))
                .limit(3)
                .map(r -> Map.<String, Object>of(
                        "requestId", r.getRequestId(),
                        "requestNumber", r.getRequestNumber(),
                        "totalAmount", r.getTotalAmount() != null ? r.getTotalAmount() : BigDecimal.ZERO,
                        "requestDate", String.valueOf(r.getRequestDate()),
                        "remarks", r.getRemarks() != null ? r.getRemarks() : ""
                ))
                .toList();

        Map<String, Object> budgetSnapshot = new LinkedHashMap<>();
        if (deptId != null) {
            Budget b = budgetRepository.findAll().stream()
                    .filter(bg -> bg.getDepartment() != null && Objects.equals(bg.getDepartment().getDepartmentId(), deptId))
                    .findFirst().orElse(null);
            if (b != null) {
                BigDecimal allocated = b.getAllocatedAmount() != null ? b.getAllocatedAmount() : BigDecimal.ZERO;
                BigDecimal utilized = b.getUtilizedAmount() != null ? b.getUtilizedAmount() : BigDecimal.ZERO;
                BigDecimal reserved = budgetReservationRepository.findByBudgetIdAndStatus(b.getBudgetId(), "RESERVED").stream()
                        .map(res -> res.getAmount() != null ? res.getAmount() : BigDecimal.ZERO)
                        .reduce(BigDecimal.ZERO, BigDecimal::add);
                BigDecimal available = allocated.subtract(utilized).subtract(reserved);
                BigDecimal reqAmt = pr.getTotalAmount() != null ? pr.getTotalAmount() : BigDecimal.ZERO;
                budgetSnapshot.put("departmentName", pr.getDepartment().getDepartmentName());
                budgetSnapshot.put("quarter", b.getQuarter() != null ? b.getQuarter() : "Q3");
                budgetSnapshot.put("allocated", allocated);
                budgetSnapshot.put("spent", utilized);
                budgetSnapshot.put("reserved", reserved);
                budgetSnapshot.put("available", available);
                budgetSnapshot.put("thisRequest", reqAmt);
                budgetSnapshot.put("availableAfterReserve", available.subtract(reqAmt));
                budgetSnapshot.put("sufficient", available.compareTo(reqAmt) >= 0);
            }
        }

        List<PurchaseRequisitionItem> items = itemRepository.findByPurchaseRequisition_RequestId(id);
        List<Map<String, Object>> vendorQuotes = new ArrayList<>();
        if (!items.isEmpty() && items.get(0).getProduct() != null) {
            for (VendorQuote vq : vendorQuoteRepository.findByProduct_ProductIdOrderByUnitPriceAsc(items.get(0).getProduct().getProductId())) {
                vendorQuotes.add(Map.of(
                        "quoteId", vq.getQuoteId(),
                        "supplierId", vq.getSupplier().getSupplierId(),
                        "supplierName", vq.getSupplier().getSupplierName(),
                        "unitPrice", vq.getUnitPrice(),
                        "leadTimeDays", vq.getLeadTimeDays(),
                        "isPreferred", Boolean.TRUE.equals(vq.getIsPreferred()),
                        "onTimeDeliveryPct", vq.getSupplier().getOnTimeDeliveryPct() != null ? vq.getSupplier().getOnTimeDeliveryPct() : BigDecimal.valueOf(95),
                        "rejectionRatePct", vq.getSupplier().getRejectionRatePct() != null ? vq.getSupplier().getRejectionRatePct() : BigDecimal.valueOf(2),
                        "notes", vq.getNotes() != null ? vq.getNotes() : ""
                ));
            }
        }

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("requestId", id);
        out.put("departmentMonthlySpend", deptMonthlySpend);
        out.put("similarPastRequests", similarPast);
        out.put("budgetSnapshot", budgetSnapshot);
        out.put("approvalTrail", approvalTrail(id));
        out.put("vendorQuotes", vendorQuotes);
        return out;
    }

    @PostMapping("/{id}/withdraw")
    @Transactional
    public ResponseEntity<Map<String, Object>> withdraw(@PathVariable Long id) {
        PurchaseRequisition req = requisitionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("PurchaseRequisition not found with id: " + id));
        access.requireOwner(req);
        if (!"PENDING_APPROVAL".equals(req.getStatus())) {
            throw new BusinessRuleException("Only pending requisitions can be withdrawn.");
        }
        req.setStatus("WITHDRAWN");
        req.setSlaDueAt(null);
        requisitionRepository.save(req);
        outboxService.publish("PurchaseRequisition", String.valueOf(id), "requisition.rejected", "REQUISITION_WITHDRAWN",
                Map.of("requestId", id, "status", "WITHDRAWN"));
        return ResponseEntity.ok(Map.of("requestId", id, "status", req.getStatus()));
    }

    @PostMapping("/{id}/resubmit")
    @Transactional
    public ResponseEntity<Map<String, Object>> resubmit(
            @PathVariable Long id,
            @RequestBody(required = false) Map<String, Object> body) {
        PurchaseRequisition req = requisitionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("PurchaseRequisition not found with id: " + id));
        access.requireOwner(req);
        if (!Set.of("DRAFT", "REJECTED", "CHANGES_REQUESTED", "WITHDRAWN").contains(req.getStatus())) {
            throw new BusinessRuleException("This requisition cannot be resubmitted.");
        }
        if (body != null) {
            if (body.get("justification") != null) req.setJustification(String.valueOf(body.get("justification")));
            if (body.get("remarks") != null) req.setRemarks(String.valueOf(body.get("remarks")));
            if (body.get("quotationFileKey") != null) req.setQuotationFileKey(String.valueOf(body.get("quotationFileKey")));
            if (body.get("quotationFileName") != null) req.setQuotationFileName(String.valueOf(body.get("quotationFileName")));
            if (body.get("secondQuotationKey") != null) req.setSecondQuotationKey(String.valueOf(body.get("secondQuotationKey")));
            if (body.get("secondQuotationName") != null) req.setSecondQuotationName(String.valueOf(body.get("secondQuotationName")));
        }
        req.setStatus("PENDING_APPROVAL");
        req.setCurrentStage(1);
        req.setIsDraft(false);
        req.setChangesRequestedNote(null);
        req.setSlaDueAt(LocalDateTime.now().plusHours(48));
        requisitionRepository.save(req);
        outboxService.publish("PurchaseRequisition", String.valueOf(id), "requisition.submitted", "REQUISITION_RESUBMITTED",
                Map.of("requestId", id, "requestNumber", req.getRequestNumber(), "status", "PENDING_APPROVAL",
                        "requestedById", req.getRequestedBy() != null ? req.getRequestedBy().getUserId() : 0L));
        return ResponseEntity.ok(Map.of("requestId", id, "status", req.getStatus()));
    }
}
