package com.eps.controller.finance;

import com.eps.entity.common.AuditLog;
import com.eps.entity.common.SystemConfig;
import com.eps.entity.finance.Budget;
import com.eps.entity.finance.BudgetReservation;
import com.eps.entity.finance.Invoice;
import com.eps.entity.procurement.GoodsReceiptNote;
import com.eps.entity.procurement.PurchaseOrder;
import com.eps.entity.procurement.PurchaseOrderItem;
import com.eps.exception.BusinessRuleException;
import com.eps.exception.ResourceNotFoundException;
import com.eps.repository.common.AuditLogRepository;
import com.eps.repository.common.SystemConfigRepository;
import com.eps.repository.finance.BudgetRepository;
import com.eps.repository.finance.BudgetReservationRepository;
import com.eps.repository.finance.InvoiceRepository;
import com.eps.repository.organization.UserRepository;
import com.eps.repository.procurement.GoodsReceiptNoteRepository;
import com.eps.repository.procurement.PurchaseOrderItemRepository;
import com.eps.security.EpsPrincipal;
import com.eps.service.common.NotificationService;
import com.eps.service.common.OutboxService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.*;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class FinanceEnhancementController {

    private final BudgetRepository budgetRepository;
    private final BudgetReservationRepository budgetReservationRepository;
    private final InvoiceRepository invoiceRepository;
    private final GoodsReceiptNoteRepository grnRepository;
    private final PurchaseOrderItemRepository poItemRepository;
    private final SystemConfigRepository systemConfigRepository;
    private final AuditLogRepository auditLogRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;
    private final OutboxService outboxService;

    @GetMapping("/budgets/department/{departmentId}/utilization")
    @PreAuthorize("isAuthenticated()")
    @Transactional(readOnly = true)
    public Map<String, Object> departmentBudgetUtilization(@PathVariable Long departmentId) {
        Budget budget = budgetRepository.findAll().stream()
                .filter(b -> b.getDepartment() != null && Objects.equals(b.getDepartment().getDepartmentId(), departmentId))
                .findFirst()
                .orElse(null);

        BigDecimal allocated = budget != null && budget.getAllocatedAmount() != null
                ? budget.getAllocatedAmount()
                : BigDecimal.valueOf(2500000);
        BigDecimal utilized = budget != null && budget.getUtilizedAmount() != null
                ? budget.getUtilizedAmount()
                : BigDecimal.ZERO;
        BigDecimal reserved = budget != null
                ? budgetReservationRepository.findByBudgetIdAndStatus(budget.getBudgetId(), "RESERVED").stream()
                .map(r -> r.getAmount() != null ? r.getAmount() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add)
                : BigDecimal.ZERO;
        BigDecimal remaining = allocated.subtract(utilized).subtract(reserved);
        BigDecimal committed = utilized.add(reserved);
        double pct = allocated.compareTo(BigDecimal.ZERO) > 0
                ? committed.multiply(BigDecimal.valueOf(100)).divide(allocated, 1, RoundingMode.HALF_UP).doubleValue()
                : 0.0;

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("budgetId", budget != null ? budget.getBudgetId() : null);
        result.put("departmentId", departmentId);
        result.put("departmentName", budget != null && budget.getDepartment() != null ? budget.getDepartment().getDepartmentName() : "Department");
        result.put("costCenter", budget != null && budget.getDepartment() != null ? budget.getDepartment().getCostCenter() : null);
        result.put("fiscalYear", budget != null ? budget.getFiscalYear() : "2026");
        result.put("quarter", budget != null && budget.getQuarter() != null ? budget.getQuarter() : "Q3");
        result.put("allocatedAmount", allocated);
        result.put("utilizedAmount", utilized);
        result.put("reservedAmount", reserved);
        result.put("remainingAmount", remaining);
        result.put("utilizationPercent", pct);
        result.put("warningThresholdReached", pct >= 80.0);
        return result;
    }

    @GetMapping("/invoices/{id}/match")
    @PreAuthorize("hasAnyRole('FINANCE','ADMIN','SUPER_ADMIN','PROCUREMENT_HEAD','AUDITOR')")
    @Transactional
    public Map<String, Object> threeWayMatch(
            @PathVariable Long id,
            @RequestParam(required = false) BigDecimal tolerancePercent) {
        Invoice invoice = invoiceRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Invoice not found with id: " + id));
        PurchaseOrder po = invoice.getPurchaseOrder();
        BigDecimal invoiceTotal = invoice.getTotalAmount() != null ? invoice.getTotalAmount() : BigDecimal.ZERO;
        BigDecimal poTotal = po != null && po.getGrandTotal() != null ? po.getGrandTotal() : invoiceTotal;
        BigDecimal variance = invoiceTotal.subtract(poTotal).abs();

        BigDecimal defaultTol = systemConfigRepository.findById("match.tolerance.pct")
                .map(SystemConfig::getConfigValue)
                .map(v -> { try { return new BigDecimal(v.trim()); } catch (Exception e) { return BigDecimal.valueOf(2.0); } })
                .orElse(BigDecimal.valueOf(2.0));
        BigDecimal effectiveTolerance = tolerancePercent != null ? tolerancePercent.abs() : defaultTol;

        BigDecimal variancePct = poTotal.compareTo(BigDecimal.ZERO) > 0
                ? variance.multiply(BigDecimal.valueOf(100)).divide(poTotal, 2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO;
        boolean withinTolerance = variance.compareTo(BigDecimal.valueOf(1)) <= 0
                || variancePct.compareTo(effectiveTolerance) <= 0;

        int qtyOrdered = invoice.getQtyOrdered() != null ? invoice.getQtyOrdered() : 0;
        if (qtyOrdered == 0 && po != null) {
            qtyOrdered = poItemRepository.findByPurchaseOrder_PoId(po.getPoId()).stream()
                    .mapToInt(it -> it.getQuantity() == null ? 0 : it.getQuantity()).sum();
        }
        List<GoodsReceiptNote> grns = po != null ? grnRepository.findByPurchaseOrder_PoId(po.getPoId()) : List.of();
        boolean hasGrn = !grns.isEmpty();
        final int fallbackQtyOrdered = qtyOrdered;
        int qtyReceived = grns.stream()
                .mapToInt(g -> g.getReceivedQuantity() != null && g.getReceivedQuantity() > 0 ? g.getReceivedQuantity() : fallbackQtyOrdered)
                .sum();
        int qtyInvoiced = invoice.getQtyInvoiced() != null ? invoice.getQtyInvoiced() : qtyOrdered;

        boolean qtyMismatch = hasGrn && qtyInvoiced > 0 && qtyReceived < qtyInvoiced;

        String matchStatus;
        String notes;
        if ("OVERRIDDEN".equalsIgnoreCase(invoice.getMatchStatus()) || "DISPUTED".equalsIgnoreCase(invoice.getMatchStatus())) {
            matchStatus = invoice.getMatchStatus();
            notes = invoice.getMatchNotes();
        } else if (qtyMismatch) {
            matchStatus = "QTY_MISMATCH";
            notes = "Quantity Mismatch: Warehouse GRN received " + qtyReceived + " units but invoice bills "
                    + qtyInvoiced + " units. Payment blocked.";
        } else if (!hasGrn) {
            matchStatus = withinTolerance ? "PO_MATCHED_PENDING_GRN" : "VARIANCE";
            notes = withinTolerance
                    ? "PO and Invoice within ±" + effectiveTolerance + "% tolerance; awaiting Warehouse GRN."
                    : "Flagged: Mismatch (" + variancePct + "% exceeds ±" + effectiveTolerance + "% tolerance).";
        } else if (withinTolerance) {
            matchStatus = "MATCHED";
            notes = "Auto-Matched (" + variancePct + "% variance within ±" + effectiveTolerance + "% tolerance) → Ready for Payment.";
        } else {
            matchStatus = "VARIANCE";
            notes = "Flagged: Mismatch (+" + variancePct + "% / ₹" + variance + " exceeds ±" + effectiveTolerance
                    + "% tolerance). Dispute or approve with reason.";
        }

        invoice.setTolerancePct(effectiveTolerance);
        invoice.setMatchStatus(matchStatus);
        invoice.setVarianceAmount(variance);
        invoice.setMatchNotes(notes);
        invoice.setQtyOrdered(qtyOrdered);
        invoice.setQtyReceived(qtyReceived);
        invoice.setQtyInvoiced(qtyInvoiced);
        invoiceRepository.save(invoice);

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("invoiceId", invoice.getInvoiceId());
        response.put("invoiceNumber", invoice.getInvoiceNumber());
        response.put("poId", po != null ? po.getPoId() : null);
        response.put("poNumber", po != null ? po.getPoNumber() : null);
        response.put("supplierName", invoice.getSupplier() != null ? invoice.getSupplier().getSupplierName() : null);
        response.put("poAmount", poTotal);
        response.put("invoiceAmount", invoiceTotal);
        response.put("varianceAmount", variance);
        response.put("variancePercent", variancePct);
        response.put("tolerancePercent", effectiveTolerance);
        response.put("qtyOrdered", qtyOrdered);
        response.put("qtyReceived", qtyReceived);
        response.put("qtyInvoiced", qtyInvoiced);
        response.put("goodsReceiptConfirmed", hasGrn && !qtyMismatch);
        response.put("matchStatus", matchStatus);
        response.put("matchNotes", notes);
        response.put("overrideReason", invoice.getOverrideReason());
        response.put("disputeReason", invoice.getDisputeReason());
        return response;
    }

    @PostMapping("/invoices/{id}/override")
    @PreAuthorize("hasRole('FINANCE')")
    @Transactional
    public Map<String, Object> overrideMismatch(@PathVariable Long id, @RequestBody Map<String, String> body) {
        String reason = body != null ? body.get("reason") : null;
        if (reason == null || reason.isBlank()) {
            throw new BusinessRuleException("A clear override reason is mandatory to approve a mismatched invoice.");
        }
        Invoice invoice = invoiceRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Invoice not found with id: " + id));
        if ("QTY_MISMATCH".equalsIgnoreCase(invoice.getMatchStatus())) {
            throw new BusinessRuleException("Quantity Mismatch cannot be overridden while goods are unreceived; confirm Warehouse GRN first.");
        }

        Long actorId = resolveActorId();
        String oldVal = invoice.getMatchStatus();
        invoice.setMatchStatus("OVERRIDDEN");
        invoice.setOverrideReason(reason.trim());
        invoice.setOverriddenBy(actorId);
        invoice.setOverriddenAt(LocalDateTime.now());
        invoice.setMatchNotes("Approved with override reason: " + reason.trim());
        invoiceRepository.save(invoice);

        auditLogRepository.save(AuditLog.builder()
                .tableName("invoice")
                .recordId(invoice.getInvoiceId())
                .action("MATCH_OVERRIDE")
                .performedBy(actorId != null ? userRepository.findById(actorId).orElse(null) : null)
                .oldValue(oldVal)
                .newValue("OVERRIDDEN: " + reason.trim())
                .build());

        return Map.of(
                "invoiceId", invoice.getInvoiceId(),
                "invoiceNumber", invoice.getInvoiceNumber(),
                "matchStatus", invoice.getMatchStatus(),
                "overrideReason", invoice.getOverrideReason()
        );
    }

    @PostMapping("/invoices/{id}/dispute")
    @PreAuthorize("hasRole('FINANCE')")
    @Transactional
    public Map<String, Object> disputeInvoice(@PathVariable Long id, @RequestBody Map<String, String> body) {
        String reason = body != null ? body.get("reason") : null;
        if (reason == null || reason.isBlank()) {
            throw new BusinessRuleException("A dispute reason is mandatory.");
        }
        Invoice invoice = invoiceRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Invoice not found with id: " + id));
        invoice.setMatchStatus("DISPUTED");
        invoice.setDisputeReason(reason.trim());
        invoice.setMatchNotes("Disputed by Finance: " + reason.trim());
        invoiceRepository.save(invoice);

        outboxService.publish("Invoice", String.valueOf(invoice.getInvoiceId()),
                "invoice.disputed", "INVOICE_DISPUTED",
                Map.of("invoiceId", invoice.getInvoiceId(), "invoiceNumber", invoice.getInvoiceNumber(),
                        "reason", reason.trim()));

        return Map.of(
                "invoiceId", invoice.getInvoiceId(),
                "invoiceNumber", invoice.getInvoiceNumber(),
                "matchStatus", invoice.getMatchStatus(),
                "disputeReason", invoice.getDisputeReason()
        );
    }

    @GetMapping("/finance/payables-aging")
    @PreAuthorize("hasAnyRole('FINANCE','ADMIN','SUPER_ADMIN','AUDITOR')")
    @Transactional(readOnly = true)
    public Map<String, Object> payablesAging() {
        LocalDate today = LocalDate.now();
        List<Invoice> unpaid = invoiceRepository.findAll().stream()
                .filter(i -> !"PAID".equalsIgnoreCase(i.getStatus()))
                .toList();

        BigDecimal b0to30 = BigDecimal.ZERO;
        BigDecimal b31to60 = BigDecimal.ZERO;
        BigDecimal b60Plus = BigDecimal.ZERO;
        for (Invoice inv : unpaid) {
            BigDecimal amt = inv.getTotalAmount() != null ? inv.getTotalAmount() : BigDecimal.ZERO;
            long days = inv.getInvoiceDate() != null ? ChronoUnit.DAYS.between(inv.getInvoiceDate(), today) : 0;
            if (days <= 30) b0to30 = b0to30.add(amt);
            else if (days <= 60) b31to60 = b31to60.add(amt);
            else b60Plus = b60Plus.add(amt);
        }
        BigDecimal totalPayable = b0to30.add(b31to60).add(b60Plus);

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("unpaidInvoiceCount", unpaid.size());
        out.put("totalPayableAmount", totalPayable);
        out.put("bucket0to30", b0to30);
        out.put("bucket31to60", b31to60);
        out.put("bucket60Plus", b60Plus);
        out.put("0-30_days", b0to30);
        out.put("31-60_days", b31to60);
        out.put("60+_days", b60Plus);
        return out;
    }

    private Long resolveActorId() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getPrincipal() instanceof EpsPrincipal principal) {
            return principal.userId();
        }
        return null;
    }
}
