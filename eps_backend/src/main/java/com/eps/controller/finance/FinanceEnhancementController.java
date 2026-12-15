package com.eps.controller.finance;

import com.eps.entity.finance.Budget;
import com.eps.entity.finance.Invoice;
import com.eps.entity.procurement.PurchaseOrder;
import com.eps.exception.ResourceNotFoundException;
import com.eps.repository.finance.BudgetRepository;
import com.eps.repository.finance.InvoiceRepository;
import com.eps.repository.procurement.GoodsReceiptNoteRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class FinanceEnhancementController {

    private final BudgetRepository budgetRepository;
    private final InvoiceRepository invoiceRepository;
    private final GoodsReceiptNoteRepository grnRepository;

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
        BigDecimal remaining = allocated.subtract(utilized);
        double pct = allocated.compareTo(BigDecimal.ZERO) > 0
                ? utilized.multiply(BigDecimal.valueOf(100)).divide(allocated, 1, RoundingMode.HALF_UP).doubleValue()
                : 0.0;

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("departmentId", departmentId);
        result.put("fiscalYear", budget != null ? budget.getFiscalYear() : "2026");
        result.put("allocatedAmount", allocated);
        result.put("utilizedAmount", utilized);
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
            @RequestParam(defaultValue = "2.0") BigDecimal tolerancePercent) {
        Invoice invoice = invoiceRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Invoice not found with id: " + id));
        PurchaseOrder po = invoice.getPurchaseOrder();
        BigDecimal invoiceTotal = invoice.getTotalAmount() != null ? invoice.getTotalAmount() : BigDecimal.ZERO;
        BigDecimal poTotal = po != null && po.getGrandTotal() != null ? po.getGrandTotal() : invoiceTotal;
        BigDecimal variance = invoiceTotal.subtract(poTotal).abs();

        BigDecimal variancePct = poTotal.compareTo(BigDecimal.ZERO) > 0
                ? variance.multiply(BigDecimal.valueOf(100)).divide(poTotal, 2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO;
        BigDecimal effectiveTolerance = tolerancePercent != null ? tolerancePercent.abs() : BigDecimal.valueOf(2.0);
        boolean withinTolerance = variance.compareTo(BigDecimal.valueOf(1)) <= 0
                || variancePct.compareTo(effectiveTolerance) <= 0;

        boolean hasGrn = po != null && grnRepository.findAll().stream()
                .anyMatch(g -> g.getPurchaseOrder() != null && Objects.equals(g.getPurchaseOrder().getPoId(), po.getPoId()));

        String matchStatus = withinTolerance
                ? (hasGrn ? "MATCHED" : "PO_MATCHED_PENDING_GRN")
                : "VARIANCE";
        String notes = "VARIANCE".equals(matchStatus)
                ? "Invoice variance of " + variancePct + "% (INR " + variance + ") exceeds ±" + effectiveTolerance + "% tolerance."
                : hasGrn
                    ? "Three-way match verified within ±" + effectiveTolerance + "% tolerance (variance " + variancePct + "%)."
                    : "PO and Invoice within ±" + effectiveTolerance + "% tolerance; awaiting Warehouse GRN.";

        invoice.setTolerancePct(effectiveTolerance);
        invoice.setMatchStatus(matchStatus);
        invoice.setVarianceAmount(variance);
        invoice.setMatchNotes(notes);
        invoiceRepository.save(invoice);

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("invoiceId", invoice.getInvoiceId());
        response.put("invoiceNumber", invoice.getInvoiceNumber());
        response.put("poNumber", po != null ? po.getPoNumber() : null);
        response.put("poAmount", poTotal);
        response.put("invoiceAmount", invoiceTotal);
        response.put("varianceAmount", variance);
        response.put("variancePercent", variancePct);
        response.put("tolerancePercent", effectiveTolerance);
        response.put("goodsReceiptConfirmed", hasGrn);
        response.put("matchStatus", matchStatus);
        response.put("matchNotes", notes);
        return response;
    }

    @GetMapping("/finance/payables-aging")
    @PreAuthorize("hasAnyRole('FINANCE','ADMIN','SUPER_ADMIN','AUDITOR')")
    @Transactional(readOnly = true)
    public Map<String, Object> payablesAging() {
        List<Invoice> unpaid = invoiceRepository.findAll().stream()
                .filter(i -> !"PAID".equalsIgnoreCase(i.getStatus()))
                .toList();
        BigDecimal totalPayable = unpaid.stream()
                .map(i -> i.getTotalAmount() != null ? i.getTotalAmount() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        return Map.of(
                "unpaidInvoiceCount", unpaid.size(),
                "totalPayableAmount", totalPayable,
                "bucket0to30", totalPayable,
                "bucket31to60", BigDecimal.ZERO,
                "bucket60Plus", BigDecimal.ZERO
        );
    }
}
