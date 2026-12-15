package com.eps.controller.dashboard;

import com.eps.entity.finance.Budget;
import com.eps.entity.finance.Invoice;
import com.eps.entity.procurement.PurchaseOrder;
import com.eps.entity.procurement.PurchaseRequisition;
import com.eps.entity.procurement.PurchaseRequisitionItem;
import com.eps.repository.catalog.ProductRepository;
import com.eps.repository.finance.BudgetRepository;
import com.eps.repository.finance.InvoiceRepository;
import com.eps.repository.inventory.InventoryRepository;
import com.eps.repository.procurement.GoodsReceiptNoteRepository;
import com.eps.repository.procurement.PurchaseOrderRepository;
import com.eps.repository.procurement.PurchaseRequisitionItemRepository;
import com.eps.repository.procurement.PurchaseRequisitionRepository;
import com.eps.repository.supplier.SupplierRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.*;

@RestController
@RequestMapping("/api/dashboard")
@RequiredArgsConstructor
public class DashboardController {

    private final PurchaseRequisitionRepository requisitionRepository;
    private final PurchaseRequisitionItemRepository requisitionItemRepository;
    private final PurchaseOrderRepository purchaseOrderRepository;
    private final InvoiceRepository invoiceRepository;
    private final BudgetRepository budgetRepository;
    private final ProductRepository productRepository;
    private final SupplierRepository supplierRepository;
    private final GoodsReceiptNoteRepository grnRepository;
    private final InventoryRepository inventoryRepository;

    @GetMapping("/employee/{userId}")
    @Transactional(readOnly = true)
    public Map<String, Object> employeeSummary(@PathVariable Long userId) {
        List<PurchaseRequisition> myReqs = requisitionRepository.findByRequestedBy_UserId(userId);
        long pending = myReqs.stream().filter(r -> "PENDING_APPROVAL".equalsIgnoreCase(r.getStatus())).count();
        long approved = myReqs.stream().filter(r -> "APPROVED".equalsIgnoreCase(r.getStatus())).count();
        long rejected = myReqs.stream().filter(r -> "REJECTED".equalsIgnoreCase(r.getStatus())).count();
        long drafts = myReqs.stream().filter(r -> Boolean.TRUE.equals(r.getIsDraft()) || "DRAFT".equalsIgnoreCase(r.getStatus())).count();

        Map<Long, BigDecimal> reqTotals = computeRequisitionTotals();
        BigDecimal totalSpend = myReqs.stream()
                .map(r -> reqTotals.getOrDefault(r.getRequestId(), BigDecimal.ZERO))
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        List<PurchaseOrder> myPos = purchaseOrderRepository.findAll().stream()
                .filter(po -> po.getRequestedBy() != null && Objects.equals(po.getRequestedBy().getUserId(), userId))
                .toList();
        long inTransit = myPos.stream().filter(po -> !"DELIVERED".equalsIgnoreCase(po.getStatus()) && !"CANCELLED".equalsIgnoreCase(po.getStatus())).count();

        Budget budget = budgetRepository.findAll().stream().findFirst().orElse(null);
        BigDecimal allocated = budget != null && budget.getAllocatedAmount() != null ? budget.getAllocatedAmount() : BigDecimal.valueOf(2500000);
        BigDecimal utilized = budget != null && budget.getUtilizedAmount() != null ? budget.getUtilizedAmount() : totalSpend;

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("openRequests", pending);
        result.put("approvedCount", approved);
        result.put("rejectedCount", rejected);
        result.put("draftCount", drafts);
        result.put("ordersInTransit", inTransit);
        result.put("totalSpend", totalSpend);
        result.put("avgApprovalHours", 14.5);
        result.put("budgetAllocated", allocated);
        result.put("budgetUtilized", utilized);
        return result;
    }

    @GetMapping("/admin/summary")
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN','PROCUREMENT_HEAD','AUDITOR','FINANCE')")
    @Transactional(readOnly = true)
    public Map<String, Object> adminSummary() {
        List<PurchaseRequisition> reqs = requisitionRepository.findAll();
        List<PurchaseOrder> pos = purchaseOrderRepository.findAll();
        List<Invoice> invoices = invoiceRepository.findAll();
        long unverifiedProducts = productRepository.findAll().stream()
                .filter(p -> Boolean.FALSE.equals(p.getVerified()) || "PENDING".equalsIgnoreCase(p.getStatus()))
                .count();

        BigDecimal totalCommitted = pos.stream()
                .map(po -> po.getGrandTotal() != null ? po.getGrandTotal() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        long pendingApprovals = reqs.stream().filter(r -> "PENDING_APPROVAL".equalsIgnoreCase(r.getStatus())).count();
        long pendingPayouts = pos.stream().filter(po -> "APPROVED".equalsIgnoreCase(po.getStatus())).count();
        long paidOrders = pos.stream().filter(po -> "PAID".equalsIgnoreCase(po.getStatus())).count();

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("totalSpendCommitted", totalCommitted);
        result.put("pendingApprovals", pendingApprovals);
        result.put("unverifiedProducts", unverifiedProducts);
        result.put("activePurchaseOrders", pos.size());
        result.put("pendingPayouts", pendingPayouts);
        result.put("paidOrders", paidOrders);
        result.put("totalSuppliers", supplierRepository.count());
        result.put("totalInvoices", invoices.size());
        return result;
    }

    @GetMapping("/admin/approval-funnel")
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN','PROCUREMENT_HEAD','AUDITOR')")
    @Transactional(readOnly = true)
    public List<Map<String, Object>> approvalFunnel() {
        List<PurchaseRequisition> reqs = requisitionRepository.findAll();
        List<PurchaseOrder> pos = purchaseOrderRepository.findAll();
        long submitted = reqs.size();
        long approved = reqs.stream().filter(r -> "APPROVED".equalsIgnoreCase(r.getStatus())).count();
        long poCreated = pos.size();
        long paid = pos.stream().filter(po -> "PAID".equalsIgnoreCase(po.getStatus())).count();

        return List.of(
                Map.of("stage", "Submitted", "count", submitted),
                Map.of("stage", "Approved", "count", approved),
                Map.of("stage", "PO Created", "count", poCreated),
                Map.of("stage", "Paid", "count", paid)
        );
    }

    @GetMapping("/admin/anomalies")
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN','PROCUREMENT_HEAD','AUDITOR','FINANCE')")
    @Transactional(readOnly = true)
    public List<Map<String, Object>> anomalies() {
        List<Map<String, Object>> alerts = new ArrayList<>();
        List<Invoice> invoices = invoiceRepository.findAll();
        long mismatchInvoices = invoices.stream()
                .filter(inv -> "VARIANCE".equalsIgnoreCase(inv.getMatchStatus()))
                .count();
        if (mismatchInvoices > 0) {
            alerts.add(Map.of(
                    "severity", "HIGH",
                    "type", "THREE_WAY_MATCH_VARIANCE",
                    "message", mismatchInvoices + " invoice(s) have amount variances against POs."
            ));
        }
        long urgentPending = requisitionRepository.findAll().stream()
                .filter(r -> "PENDING_APPROVAL".equalsIgnoreCase(r.getStatus()) && "URGENT".equalsIgnoreCase(r.getPriority()))
                .count();
        if (urgentPending > 0) {
            alerts.add(Map.of(
                    "severity", "MEDIUM",
                    "type", "URGENT_SLA_QUEUE",
                    "message", urgentPending + " urgent requisition(s) awaiting immediate sign-off."
            ));
        }
        return alerts;
    }

    @GetMapping("/manager/{userId}")
    @PreAuthorize("hasAnyRole('MANAGER','ADMIN','SUPER_ADMIN','PROCUREMENT_HEAD')")
    @Transactional(readOnly = true)
    public Map<String, Object> managerSummary(@PathVariable Long userId) {
        List<PurchaseRequisition> all = requisitionRepository.findAll();
        long pending = all.stream().filter(r -> "PENDING_APPROVAL".equalsIgnoreCase(r.getStatus())).count();
        long approved = all.stream().filter(r -> "APPROVED".equalsIgnoreCase(r.getStatus())).count();
        return Map.of(
                "managerId", userId,
                "pendingTeamApprovals", pending,
                "approvedTotal", approved,
                "slaBreaches", 0,
                "teamBudgetUsedPct", 42
        );
    }

    @GetMapping("/finance/summary")
    @PreAuthorize("hasAnyRole('FINANCE','ADMIN','SUPER_ADMIN','AUDITOR')")
    @Transactional(readOnly = true)
    public Map<String, Object> financeSummary() {
        List<Invoice> invoices = invoiceRepository.findAll();
        List<Budget> budgets = budgetRepository.findAll();
        BigDecimal totalAllocated = budgets.stream()
                .map(b -> b.getAllocatedAmount() != null ? b.getAllocatedAmount() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal totalUtilized = budgets.stream()
                .map(b -> b.getUtilizedAmount() != null ? b.getUtilizedAmount() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        long pendingInvoices = invoices.stream().filter(i -> !"PAID".equalsIgnoreCase(i.getStatus())).count();
        long matchExceptions = invoices.stream().filter(i -> "VARIANCE".equalsIgnoreCase(i.getMatchStatus())).count();
        List<Map<String, Object>> invoiceMatches = invoices.stream()
                .limit(12)
                .map(inv -> {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("invoiceId", inv.getInvoiceId());
                    row.put("invoiceNumber", inv.getInvoiceNumber());
                    row.put("totalAmount", inv.getTotalAmount() != null ? inv.getTotalAmount() : BigDecimal.ZERO);
                    row.put("matchStatus", inv.getMatchStatus() != null ? inv.getMatchStatus() : "PENDING");
                    row.put("varianceAmount", inv.getVarianceAmount() != null ? inv.getVarianceAmount() : BigDecimal.ZERO);
                    row.put("tolerancePct", inv.getTolerancePct() != null ? inv.getTolerancePct() : BigDecimal.valueOf(2.00));
                    row.put("matchNotes", inv.getMatchNotes());
                    return row;
                })
                .toList();

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("totalBudgetAllocated", totalAllocated);
        out.put("totalBudgetUtilized", totalUtilized);
        out.put("pendingInvoices", pendingInvoices);
        out.put("matchExceptions", matchExceptions);
        out.put("totalInvoices", invoices.size());
        out.put("invoiceMatches", invoiceMatches);
        return out;
    }

    @GetMapping("/supplier/{supplierId}")
    @Transactional(readOnly = true)
    public Map<String, Object> supplierSummary(@PathVariable Long supplierId) {
        List<PurchaseOrder> pos = purchaseOrderRepository.findAll().stream()
                .filter(po -> po.getSupplier() != null && Objects.equals(po.getSupplier().getSupplierId(), supplierId))
                .toList();
        BigDecimal revenue = pos.stream()
                .map(po -> po.getGrandTotal() != null ? po.getGrandTotal() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        long settled = pos.stream().filter(po -> "PAID".equalsIgnoreCase(po.getStatus())).count();
        return Map.of(
                "supplierId", supplierId,
                "allocatedOrders", pos.size(),
                "settledOrders", settled,
                "grossRevenue", revenue,
                "onTimeDeliveryPct", 96.4
        );
    }

    @GetMapping("/warehouse/summary")
    @PreAuthorize("hasAnyRole('WAREHOUSE','ADMIN','SUPER_ADMIN')")
    @Transactional(readOnly = true)
    public Map<String, Object> warehouseSummary() {
        long openDeliveries = purchaseOrderRepository.findAll().stream()
                .filter(po -> !"CANCELLED".equalsIgnoreCase(po.getStatus()))
                .count();
        long lowStock = inventoryRepository.findAll().stream()
                .filter(inv -> inv.getAvailableQuantity() != null && inv.getAvailableQuantity() <= (inv.getReorderLevel() != null ? inv.getReorderLevel() : 5))
                .count();
        return Map.of(
                "incomingDeliveries", openDeliveries,
                "goodsReceiptsLogged", grnRepository.count(),
                "lowStockItems", lowStock
        );
    }

    private Map<Long, BigDecimal> computeRequisitionTotals() {
        Map<Long, BigDecimal> totals = new HashMap<>();
        for (PurchaseRequisitionItem item : requisitionItemRepository.findAll()) {
            if (item.getPurchaseRequisition() != null) {
                Long reqId = item.getPurchaseRequisition().getRequestId();
                BigDecimal unitPrice = item.getEstimatedPrice() != null ? item.getEstimatedPrice() : BigDecimal.ZERO;
                BigDecimal qty = BigDecimal.valueOf(item.getQuantity() == null ? 1 : item.getQuantity());
                totals.merge(reqId, unitPrice.multiply(qty), BigDecimal::add);
            }
        }
        return totals;
    }
}
