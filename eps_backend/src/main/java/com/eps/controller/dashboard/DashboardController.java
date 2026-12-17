package com.eps.controller.dashboard;

import com.eps.entity.auth.LoginAttemptLog;
import com.eps.entity.catalog.Product;
import com.eps.entity.common.OutboxEvent;
import com.eps.entity.common.SodViolationLog;
import com.eps.entity.common.SystemConfig;
import com.eps.entity.finance.Budget;
import com.eps.entity.finance.Invoice;
import com.eps.entity.finance.Payment;
import com.eps.entity.finance.PaymentGatewayTransaction;
import com.eps.entity.inventory.Inventory;
import com.eps.entity.organization.Department;
import com.eps.entity.organization.User;
import com.eps.entity.procurement.*;
import com.eps.entity.supplier.Supplier;
import com.eps.entity.supplier.VendorQuote;
import com.eps.exception.BusinessRuleException;
import com.eps.exception.ResourceNotFoundException;
import com.eps.repository.auth.LoginAttemptLogRepository;
import com.eps.repository.catalog.CategoryRepository;
import com.eps.repository.catalog.ProductRepository;
import com.eps.repository.common.OutboxEventRepository;
import com.eps.repository.common.SodViolationLogRepository;
import com.eps.repository.common.StorageErrorLogRepository;
import com.eps.repository.common.SystemConfigRepository;
import com.eps.repository.finance.*;
import com.eps.repository.inventory.InventoryRepository;
import com.eps.repository.organization.DepartmentRepository;
import com.eps.repository.organization.UserRepository;
import com.eps.repository.procurement.*;
import com.eps.repository.supplier.SupplierRepository;
import com.eps.repository.supplier.VendorQuoteRepository;
import com.eps.security.EpsPrincipal;
import com.eps.service.common.SseNotificationHub;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.Month;
import java.time.format.TextStyle;
import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/dashboard")
@RequiredArgsConstructor
public class DashboardController {

    private final PurchaseRequisitionRepository requisitionRepository;
    private final PurchaseRequisitionItemRepository requisitionItemRepository;
    private final PurchaseOrderRepository purchaseOrderRepository;
    private final PurchaseOrderItemRepository purchaseOrderItemRepository;
    private final PackageTrackingRepository packageTrackingRepository;
    private final ApprovalHistoryRepository approvalHistoryRepository;
    private final ApprovalRuleRepository approvalRuleRepository;
    private final InvoiceRepository invoiceRepository;
    private final PaymentRepository paymentRepository;
    private final PaymentGatewayTransactionRepository gatewayTransactionRepository;
    private final BudgetRepository budgetRepository;
    private final BudgetReservationRepository budgetReservationRepository;
    private final CategoryRepository categoryRepository;
    private final ProductRepository productRepository;
    private final SupplierRepository supplierRepository;
    private final VendorQuoteRepository vendorQuoteRepository;
    private final GoodsReceiptNoteRepository grnRepository;
    private final InventoryRepository inventoryRepository;
    private final UserRepository userRepository;
    private final DepartmentRepository departmentRepository;
    private final ManagerDelegationRepository managerDelegationRepository;
    private final LoginAttemptLogRepository loginAttemptLogRepository;
    private final SodViolationLogRepository sodViolationLogRepository;
    private final OutboxEventRepository outboxEventRepository;
    private final StorageErrorLogRepository storageErrorLogRepository;
    private final SystemConfigRepository systemConfigRepository;
    private final SseNotificationHub sseNotificationHub;

    @GetMapping("/employee/{userId}")
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN') or (!hasRole('SUPPLIER') and #userId == principal.userId())")
    @Transactional(readOnly = true)
    public Map<String, Object> employeeSummary(@PathVariable Long userId) {
        List<PurchaseRequisition> myReqs = requisitionRepository.findByRequestedBy_UserId(userId);
        long drafts = myReqs.stream().filter(r -> Boolean.TRUE.equals(r.getIsDraft()) || "DRAFT".equalsIgnoreCase(r.getStatus())).count();
        long pending = myReqs.stream().filter(r -> !Boolean.TRUE.equals(r.getIsDraft())
                && ("PENDING_APPROVAL".equalsIgnoreCase(r.getStatus()) || "IN_REVIEW".equalsIgnoreCase(r.getStatus()))).count();
        long approved = myReqs.stream().filter(r -> "APPROVED".equalsIgnoreCase(r.getStatus())).count();
        long rejected = myReqs.stream().filter(r -> "REJECTED".equalsIgnoreCase(r.getStatus())
                || "CHANGES_REQUESTED".equalsIgnoreCase(r.getStatus())).count();

        var missingTotals = myReqs.stream()
                .filter(r -> r.getTotalAmount() == null || r.getTotalAmount().signum() <= 0)
                .map(PurchaseRequisition::getRequestId).toList();
        Map<Long, BigDecimal> reqTotals = missingTotals.isEmpty() ? Map.of()
                : computeRequisitionTotals(requisitionItemRepository.findByPurchaseRequisition_RequestIdInOrderByItemId(missingTotals));
        BigDecimal totalSpend = myReqs.stream()
                .map(r -> r.getTotalAmount() != null && r.getTotalAmount().compareTo(BigDecimal.ZERO) > 0
                        ? r.getTotalAmount() : reqTotals.getOrDefault(r.getRequestId(), BigDecimal.ZERO))
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        List<PurchaseOrder> myPos = purchaseOrderRepository.findByRequestedBy_UserIdOrderByPoIdDesc(userId);
        long inTransit = myPos.stream()
                .filter(po -> !"DELIVERED".equalsIgnoreCase(po.getStatus())
                        && !"PAID".equalsIgnoreCase(po.getStatus())
                        && !"REJECTED".equalsIgnoreCase(po.getStatus()))
                .count();

        double avgTurnaroundHours = computeAvgApprovalHours(myReqs.stream().map(PurchaseRequisition::getRequestId).collect(Collectors.toSet()));

        User user = userRepository.findById(userId).orElse(null);
        Long deptId = user != null && user.getDepartment() != null ? user.getDepartment().getDepartmentId() : null;
        Budget budget = budgetRepository.findAll().stream()
                .filter(b -> deptId == null || (b.getDepartment() != null && Objects.equals(b.getDepartment().getDepartmentId(), deptId)))
                .findFirst().orElse(null);

        BigDecimal allocated = budget != null && budget.getAllocatedAmount() != null ? budget.getAllocatedAmount() : BigDecimal.ZERO;
        BigDecimal utilized = budget != null && budget.getUtilizedAmount() != null ? budget.getUtilizedAmount() : BigDecimal.ZERO;
        BigDecimal reserved = budget != null
                ? budgetReservationRepository.findByBudgetIdAndStatus(budget.getBudgetId(), "RESERVED").stream()
                    .map(r -> r.getAmount() != null ? r.getAmount() : BigDecimal.ZERO)
                    .reduce(BigDecimal.ZERO, BigDecimal::add)
                : BigDecimal.ZERO;

        List<Map<String, Object>> monthlySeries = buildMonthlySpendSeries(myReqs, reqTotals);
        List<Map<String, Object>> quickTemplates = productRepository
                .findTop4ByVerifiedTrueAndStatusIgnoreCaseOrderByProductId("ACTIVE").stream()
                .map(p -> Map.<String, Object>of(
                        "productId", p.getProductId(),
                        "sku", p.getSku() != null ? p.getSku() : "SKU-" + p.getProductId(),
                        "name", p.getProductName(),
                        "category", p.getCategory() != null ? p.getCategory().getCategoryName() : "General",
                        "supplier", p.getSupplier() != null ? p.getSupplier().getSupplierName() : "Approved Vendor",
                        "price", p.getPrice() != null ? p.getPrice() : BigDecimal.ZERO
                ))
                .toList();

        var recentOrders = myPos.stream().limit(6).toList();
        var orderIds = recentOrders.stream().map(PurchaseOrder::getPoId).toList();
        Map<Long, PackageTracking> tracking = orderIds.isEmpty() ? Map.of()
                : packageTrackingRepository.findByPurchaseOrder_PoIdIn(orderIds).stream()
                        .collect(Collectors.toMap(t -> t.getPurchaseOrder().getPoId(), t -> t, (first, other) -> first));
        Set<Long> received = orderIds.isEmpty() ? Set.of()
                : grnRepository.findByPurchaseOrder_PoIdIn(orderIds).stream()
                        .map(note -> note.getPurchaseOrder().getPoId()).collect(Collectors.toSet());
        List<Map<String, Object>> poTimelines = recentOrders.stream().map(po -> {
            PackageTracking trk = tracking.get(po.getPoId());
            boolean hasGrn = received.contains(po.getPoId());
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("poId", po.getPoId());
            row.put("poNumber", po.getPoNumber());
            row.put("requestNumber", po.getPurchaseRequisition() != null ? po.getPurchaseRequisition().getRequestNumber() : null);
            row.put("supplierName", po.getSupplier() != null ? po.getSupplier().getSupplierName() : null);
            row.put("status", po.getStatus());
            row.put("trackingNumber", trk != null ? trk.getTrackingNumber() : null);
            row.put("trackingStatus", trk != null ? trk.getStatus() : po.getSupplierResponseStatus());
            row.put("grnConfirmed", hasGrn);
            row.put("grandTotal", po.getGrandTotal());
            return row;
        }).toList();

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("openRequests", pending);
        result.put("approvedCount", approved);
        result.put("rejectedCount", rejected);
        result.put("draftCount", drafts);
        result.put("ordersInTransit", inTransit);
        result.put("totalSpend", totalSpend);
        result.put("avgApprovalHours", avgTurnaroundHours);
        result.put("budgetAllocated", allocated);
        result.put("budgetUtilized", utilized);
        result.put("budgetReserved", reserved);
        result.put("budgetAvailable", allocated.subtract(utilized).subtract(reserved));
        result.put("monthlySpendSeries", monthlySeries);
        result.put("quickReorderTemplates", quickTemplates);
        result.put("orderTimelines", poTimelines);
        return result;
    }

    @GetMapping("/manager/{userId}")
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN','PROCUREMENT_HEAD') or (hasRole('MANAGER') and #userId == principal.userId())")
    @Transactional(readOnly = true)
    public Map<String, Object> managerSummary(@PathVariable Long userId) {
        User manager = userRepository.findById(userId).orElse(null);
        Set<Long> deptIds = new HashSet<>();
        if (manager != null && manager.getDepartment() != null) {
            deptIds.add(manager.getDepartment().getDepartmentId());
        }
        for (ManagerDelegation d : managerDelegationRepository.findByDelegate_UserIdAndActiveTrue(userId)) {
            if (d.getManager() != null && d.getManager().getDepartment() != null) {
                deptIds.add(d.getManager().getDepartment().getDepartmentId());
            }
        }

        List<PurchaseRequisition> deptReqs = requisitionRepository.findAll().stream()
                .filter(r -> deptIds.isEmpty() || (r.getDepartment() != null && deptIds.contains(r.getDepartment().getDepartmentId())))
                .toList();

        var allItems = requisitionItemRepository.findAll();
        var itemsByRequest = allItems.stream().filter(i -> i.getPurchaseRequisition() != null)
                .collect(Collectors.groupingBy(i -> i.getPurchaseRequisition().getRequestId()));
        Map<Long, BigDecimal> reqTotals = computeRequisitionTotals(allItems);
        List<PurchaseRequisition> awaitingL1 = deptReqs.stream()
                .filter(r -> "PENDING_APPROVAL".equalsIgnoreCase(r.getStatus())
                        && (r.getCurrentStage() == null || r.getCurrentStage() == 1))
                .toList();

        long approvedByTeam = deptReqs.stream()
                .filter(r -> "APPROVED".equalsIgnoreCase(r.getStatus())
                        || ("IN_REVIEW".equalsIgnoreCase(r.getStatus()) && r.getCurrentStage() != null && r.getCurrentStage() > 1))
                .count();

        LocalDate today = LocalDate.now();
        BigDecimal teamMonthlySpend = deptReqs.stream()
                .filter(r -> !"REJECTED".equalsIgnoreCase(r.getStatus()) && !"DRAFT".equalsIgnoreCase(r.getStatus()))
                .filter(r -> r.getRequestDate() != null && r.getRequestDate().getMonth() == today.getMonth())
                .map(r -> resolveReqAmount(r, reqTotals))
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        long slaBreachRisk = awaitingL1.stream()
                .filter(r -> r.getSlaDueAt() != null && r.getSlaDueAt().isBefore(LocalDateTime.now().plusHours(12)))
                .count();

        List<Map<String, Object>> queueRows = awaitingL1.stream().map(r -> {
            List<PurchaseRequisitionItem> items = itemsByRequest.getOrDefault(r.getRequestId(), List.of());
            String itemSummary = items.isEmpty() ? (r.getRemarks() != null ? r.getRemarks() : "Items")
                    : items.stream()
                        .map(it -> (it.getQuantity() != null ? it.getQuantity() : 1) + " × "
                                + (it.getProduct() != null ? it.getProduct().getProductName() : "Item"))
                        .collect(Collectors.joining(", "));
            long hoursLeft = r.getSlaDueAt() != null
                    ? Duration.between(LocalDateTime.now(), r.getSlaDueAt()).toHours()
                    : 48;
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("requestId", r.getRequestId());
            row.put("requestNumber", r.getRequestNumber());
            row.put("requesterName", fullName(r.getRequestedBy()));
            row.put("requestedById", r.getRequestedBy() != null ? r.getRequestedBy().getUserId() : null);
            row.put("departmentName", r.getDepartment() != null ? r.getDepartment().getDepartmentName() : "Department");
            row.put("costCenter", r.getCostCenter());
            row.put("itemsSummary", itemSummary);
            row.put("amount", resolveReqAmount(r, reqTotals));
            row.put("submittedAt", r.getCreatedAt());
            row.put("slaHoursRemaining", hoursLeft);
            row.put("justification", r.getJustification() != null ? r.getJustification() : r.getRemarks());
            row.put("quotationFileName", r.getQuotationFileName());
            row.put("quotationFileKey", r.getQuotationFileKey());
            row.put("secondQuotationName", r.getSecondQuotationName());
            return row;
        }).toList();

        Budget deptBudget = budgetRepository.findAll().stream()
                .filter(b -> b.getDepartment() != null && deptIds.contains(b.getDepartment().getDepartmentId()))
                .findFirst().orElse(null);
        double deptUsedPct = 0.0;
        if (deptBudget != null && deptBudget.getAllocatedAmount() != null && deptBudget.getAllocatedAmount().compareTo(BigDecimal.ZERO) > 0) {
            BigDecimal used = deptBudget.getUtilizedAmount() != null ? deptBudget.getUtilizedAmount() : BigDecimal.ZERO;
            deptUsedPct = used.multiply(BigDecimal.valueOf(100)).divide(deptBudget.getAllocatedAmount(), 1, RoundingMode.HALF_UP).doubleValue();
        }

        Optional<ManagerDelegation> activeDelegation = managerDelegationRepository
                .findFirstByManager_UserIdAndActiveTrueOrderByCreatedAtDesc(userId);

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("managerId", userId);
        out.put("departmentName", manager != null && manager.getDepartment() != null ? manager.getDepartment().getDepartmentName() : "Department");
        out.put("pendingTeamApprovals", awaitingL1.size());
        out.put("approvedByTeam", approvedByTeam);
        out.put("approvedTotal", approvedByTeam);
        out.put("teamMonthlySpend", teamMonthlySpend);
        out.put("slaBreachRisk", slaBreachRisk);
        out.put("slaBreaches", slaBreachRisk);
        out.put("teamBudgetUsedPct", deptUsedPct);
        out.put("queue", queueRows);
        out.put("activeDelegateEmail", activeDelegation.map(d -> d.getDelegate().getEmail()).orElse(null));
        out.put("activeDelegateName", activeDelegation.map(d -> fullName(d.getDelegate())).orElse(null));
        return out;
    }

    @PostMapping("/manager/{userId}/delegation")
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN') or (hasRole('MANAGER') and #userId == principal.userId())")
    @Transactional
    public Map<String, Object> setManagerDelegation(@PathVariable Long userId, @RequestBody Map<String, String> body) {
        String delegateEmail = body != null ? body.get("delegateEmail") : null;
        if (delegateEmail == null || delegateEmail.isBlank()) {
            throw new BusinessRuleException("Delegate email is required.");
        }
        User manager = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Manager not found: " + userId));
        User delegate = userRepository.findByEmailIgnoreCase(delegateEmail.trim())
                .orElseThrow(() -> new ResourceNotFoundException("Delegate user not found: " + delegateEmail));
        if (Objects.equals(manager.getUserId(), delegate.getUserId())) {
            throw new BusinessRuleException("Cannot delegate approvals to yourself.");
        }

        managerDelegationRepository.findFirstByManager_UserIdAndActiveTrueOrderByCreatedAtDesc(userId)
                .ifPresent(prev -> {
                    prev.setActive(false);
                    managerDelegationRepository.save(prev);
                });

        ManagerDelegation saved = managerDelegationRepository.save(ManagerDelegation.builder()
                .manager(manager)
                .delegate(delegate)
                .active(true)
                .build());
        return Map.of(
                "delegationId", saved.getDelegationId(),
                "delegateEmail", delegate.getEmail(),
                "delegateName", fullName(delegate),
                "active", true
        );
    }

    @GetMapping("/finance/summary")
    @PreAuthorize("hasAnyRole('FINANCE','ADMIN','SUPER_ADMIN','AUDITOR')")
    @Transactional(readOnly = true)
    public Map<String, Object> financeSummary() {
        List<Invoice> invoices = invoiceRepository.findAll();
        List<Budget> budgets = budgetRepository.findAll();

        BigDecimal totalAllocated = BigDecimal.ZERO;
        BigDecimal totalUtilized = BigDecimal.ZERO;
        BigDecimal totalReserved = BigDecimal.ZERO;
        List<Map<String, Object>> budgetBreakdown = new ArrayList<>();
        for (Budget b : budgets) {
            BigDecimal alloc = b.getAllocatedAmount() != null ? b.getAllocatedAmount() : BigDecimal.ZERO;
            BigDecimal util = b.getUtilizedAmount() != null ? b.getUtilizedAmount() : BigDecimal.ZERO;
            BigDecimal res = budgetReservationRepository.findByBudgetIdAndStatus(b.getBudgetId(), "RESERVED").stream()
                    .map(r -> r.getAmount() != null ? r.getAmount() : BigDecimal.ZERO)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            totalAllocated = totalAllocated.add(alloc);
            totalUtilized = totalUtilized.add(util);
            totalReserved = totalReserved.add(res);
            Map<String, Object> bm = new LinkedHashMap<>();
            bm.put("budgetId", b.getBudgetId());
            bm.put("departmentId", b.getDepartment() != null ? b.getDepartment().getDepartmentId() : null);
            bm.put("departmentName", b.getDepartment() != null ? b.getDepartment().getDepartmentName() : "Dept");
            bm.put("costCenter", b.getDepartment() != null ? b.getDepartment().getCostCenter() : null);
            bm.put("quarter", b.getQuarter() != null ? b.getQuarter() : "Q3");
            bm.put("fiscalYear", b.getFiscalYear());
            bm.put("allocated", alloc);
            bm.put("spent", util);
            bm.put("reserved", res);
            bm.put("available", alloc.subtract(util).subtract(res));
            budgetBreakdown.add(bm);
        }

        List<Invoice> unpaid = invoices.stream().filter(i -> !"PAID".equalsIgnoreCase(i.getStatus())).toList();
        BigDecimal pendingPayables = unpaid.stream()
                .map(i -> i.getTotalAmount() != null ? i.getTotalAmount() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        long matchExceptions = invoices.stream()
                .filter(i -> "VARIANCE".equalsIgnoreCase(i.getMatchStatus())
                        || "QTY_MISMATCH".equalsIgnoreCase(i.getMatchStatus())
                        || "DISPUTED".equalsIgnoreCase(i.getMatchStatus()))
                .count();

        List<Map<String, Object>> invoiceMatches = invoices.stream().map(inv -> {
            PurchaseOrder po = inv.getPurchaseOrder();
            BigDecimal poTot = po != null && po.getGrandTotal() != null ? po.getGrandTotal() : BigDecimal.ZERO;
            BigDecimal invTot = inv.getTotalAmount() != null ? inv.getTotalAmount() : BigDecimal.ZERO;
            BigDecimal varAmt = inv.getVarianceAmount() != null ? inv.getVarianceAmount() : invTot.subtract(poTot).abs();
            BigDecimal varPct = poTot.compareTo(BigDecimal.ZERO) > 0
                    ? varAmt.multiply(BigDecimal.valueOf(100)).divide(poTot, 2, RoundingMode.HALF_UP)
                    : BigDecimal.ZERO;
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("invoiceId", inv.getInvoiceId());
            row.put("invoiceNumber", inv.getInvoiceNumber());
            row.put("poId", po != null ? po.getPoId() : null);
            row.put("poNumber", po != null ? po.getPoNumber() : null);
            row.put("supplierName", inv.getSupplier() != null ? inv.getSupplier().getSupplierName() : null);
            row.put("poAmount", poTot);
            row.put("totalAmount", invTot);
            row.put("varianceAmount", varAmt);
            row.put("variancePercent", varPct);
            row.put("tolerancePct", inv.getTolerancePct() != null ? inv.getTolerancePct() : BigDecimal.valueOf(2.00));
            row.put("qtyOrdered", inv.getQtyOrdered());
            row.put("qtyReceived", inv.getQtyReceived());
            row.put("qtyInvoiced", inv.getQtyInvoiced());
            row.put("matchStatus", inv.getMatchStatus() != null ? inv.getMatchStatus() : "PENDING");
            row.put("status", inv.getStatus());
            row.put("matchNotes", inv.getMatchNotes());
            row.put("overrideReason", inv.getOverrideReason());
            row.put("disputeReason", inv.getDisputeReason());
            return row;
        }).toList();

        var allItems = requisitionItemRepository.findAll();
        var itemsByRequest = allItems.stream().filter(i -> i.getPurchaseRequisition() != null)
                .collect(Collectors.groupingBy(i -> i.getPurchaseRequisition().getRequestId()));
        Map<Long, BigDecimal> reqTotals = computeRequisitionTotals(allItems);
        List<Supplier> activeSuppliers = supplierRepository.findAll().stream()
                .filter(s -> !Boolean.TRUE.equals(s.getBlacklisted()))
                .toList();
        List<Map<String, Object>> stage2Queue = requisitionRepository.findAll().stream()
                .filter(r -> "IN_REVIEW".equalsIgnoreCase(r.getStatus()) && Objects.equals(r.getCurrentStage(), 2))
                .map(r -> {
                    BigDecimal amt = resolveReqAmount(r, reqTotals);
                    Long dId = r.getDepartment() != null ? r.getDepartment().getDepartmentId() : null;
                    Map<String, Object> bInfo = budgetBreakdown.stream()
                            .filter(b -> Objects.equals(b.get("departmentId"), dId))
                            .findFirst().orElse(Map.of());
                    BigDecimal avail = (BigDecimal) bInfo.getOrDefault("available", BigDecimal.ZERO);
                    List<PurchaseRequisitionItem> reqItems = itemsByRequest.getOrDefault(r.getRequestId(), List.of());
                    PurchaseRequisitionItem firstItem = reqItems.isEmpty() ? null : reqItems.get(0);
                    int qty = firstItem != null && firstItem.getQuantity() != null && firstItem.getQuantity() > 0 ? firstItem.getQuantity() : 1;
                    BigDecimal unitPrice = firstItem != null && firstItem.getEstimatedPrice() != null
                            ? firstItem.getEstimatedPrice()
                            : amt.divide(BigDecimal.valueOf(qty), 2, RoundingMode.HALF_UP);
                    Long productId = firstItem != null && firstItem.getProduct() != null ? firstItem.getProduct().getProductId() : null;
                    String productName = firstItem != null && firstItem.getProduct() != null
                            ? firstItem.getProduct().getProductName()
                            : (r.getRemarks() != null ? r.getRemarks() : r.getRequestNumber());
                    List<Map<String, Object>> quotes = productId != null
                            ? vendorQuoteRepository.findByProduct_ProductIdOrderByUnitPriceAsc(productId).stream()
                                .map(vq -> Map.<String, Object>of(
                                        "quoteId", vq.getQuoteId(),
                                        "supplierId", vq.getSupplier().getSupplierId(),
                                        "supplierName", vq.getSupplier().getSupplierName(),
                                        "unitPrice", vq.getUnitPrice(),
                                        "leadTimeDays", vq.getLeadTimeDays(),
                                        "isPreferred", Boolean.TRUE.equals(vq.getIsPreferred()),
                                        "notes", vq.getNotes() != null ? vq.getNotes() : ""
                                )).toList()
                            : List.of();
                    Map<String, Object> item = new LinkedHashMap<>();
                    item.put("requestId", r.getRequestId());
                    item.put("requestNumber", r.getRequestNumber());
                    item.put("requesterName", fullName(r.getRequestedBy()));
                    item.put("departmentId", dId);
                    item.put("departmentName", r.getDepartment() != null ? r.getDepartment().getDepartmentName() : "Dept");
                    item.put("productName", productName);
                    item.put("quantity", qty);
                    item.put("unitPrice", unitPrice);
                    item.put("amount", amt);
                    item.put("justification", r.getJustification() != null ? r.getJustification() : r.getRemarks());
                    item.put("budgetAvailable", avail);
                    item.put("availableAfterReserve", avail.subtract(amt));
                    item.put("sufficientBudget", avail.compareTo(amt) >= 0);
                    item.put("vendorQuotes", quotes);
                    return item;
                }).toList();

        List<Map<String, Object>> pendingDualControlPayouts = gatewayTransactionRepository.findByStatusOrderByCreatedAtDesc("OTP_PENDING")
                .stream()
                .map(t -> Map.<String, Object>of(
                        "transactionId", t.getGatewayTransactionId(),
                        "poId", t.getPurchaseOrder().getPoId(),
                        "poNumber", t.getPurchaseOrder().getPoNumber(),
                        "supplierName", t.getPurchaseOrder().getSupplier() != null ? t.getPurchaseOrder().getSupplier().getSupplierName() : "",
                        "amount", t.getAmount(),
                        "paymentMethod", t.getPaymentMethod(),
                        "gatewayReference", t.getGatewayReference(),
                        "initiatedById", t.getInitiatedBy().getUserId(),
                        "initiatedByName", fullName(t.getInitiatedBy()),
                        "status", t.getStatus()
                ))
                .toList();

        List<Map<String, Object>> readyForPayoutPos = purchaseOrderRepository.findAll().stream()
                .filter(po -> "APPROVED".equalsIgnoreCase(po.getStatus()) || "RECEIVED".equalsIgnoreCase(po.getStatus()))
                .filter(po -> invoices.stream().anyMatch(inv -> inv.getPurchaseOrder() != null
                        && Objects.equals(inv.getPurchaseOrder().getPoId(), po.getPoId())
                        && ("MATCHED".equalsIgnoreCase(inv.getMatchStatus()) || "OVERRIDDEN".equalsIgnoreCase(inv.getMatchStatus()))
                        && !"PAID".equalsIgnoreCase(inv.getStatus())))
                .map(po -> Map.<String, Object>of(
                        "poId", po.getPoId(),
                        "poNumber", po.getPoNumber(),
                        "supplierName", po.getSupplier() != null ? po.getSupplier().getSupplierName() : "",
                        "grandTotal", po.getGrandTotal(),
                        "status", po.getStatus()
                ))
                .toList();

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("totalBudgetAllocated", totalAllocated);
        out.put("totalBudgetUtilized", totalUtilized);
        out.put("totalBudgetReserved", totalReserved);
        out.put("pendingInvoices", unpaid.size());
        out.put("pendingPayables", pendingPayables);
        out.put("matchExceptions", matchExceptions);
        out.put("totalInvoices", invoices.size());
        out.put("activeBudgets", budgets.size());
        out.put("budgets", budgetBreakdown);
        out.put("invoiceMatches", invoiceMatches);
        out.put("stage2Queue", stage2Queue);
        out.put("pendingDualControlPayouts", pendingDualControlPayouts);
        out.put("readyForPayoutPos", readyForPayoutPos);
        out.put("allSuppliers", activeSuppliers.stream()
                .map(s -> Map.<String, Object>of("supplierId", s.getSupplierId(), "supplierName", s.getSupplierName()))
                .toList());
        return out;
    }

    @GetMapping("/head/summary")
    @PreAuthorize("hasAnyRole('PROCUREMENT_HEAD','ADMIN','SUPER_ADMIN','AUDITOR')")
    @Transactional(readOnly = true)
    public Map<String, Object> headSummary() {
        BigDecimal tier1Max = getConfigDecimal("threshold.tier1.max", BigDecimal.valueOf(50000));
        BigDecimal tier2Max = getConfigDecimal("threshold.tier2.max", BigDecimal.valueOf(500000));
        var allItems = requisitionItemRepository.findAll();
        var itemsByRequest = allItems.stream().filter(i -> i.getPurchaseRequisition() != null)
                .collect(Collectors.groupingBy(i -> i.getPurchaseRequisition().getRequestId()));
        Map<Long, BigDecimal> reqTotals = computeRequisitionTotals(allItems);

        List<PurchaseOrder> allPos = purchaseOrderRepository.findAll();
        Set<Long> converted = allPos.stream()
                .filter(po -> po.getPurchaseRequisition() != null)
                .map(po -> po.getPurchaseRequisition().getRequestId()).collect(Collectors.toSet());
        List<PurchaseRequisition> stage3Queue = requisitionRepository.findAll().stream()
                .filter(r -> ("IN_REVIEW".equalsIgnoreCase(r.getStatus()) && Objects.equals(r.getCurrentStage(), 3))
                        || ("APPROVED".equalsIgnoreCase(r.getStatus()) && !converted.contains(r.getRequestId())))
                .toList();

        List<Map<String, Object>> queueRows = stage3Queue.stream().map(r -> {
            BigDecimal amt = resolveReqAmount(r, reqTotals);
            List<PurchaseRequisitionItem> items = itemsByRequest.getOrDefault(r.getRequestId(), List.of());
            Long productId = !items.isEmpty() && items.get(0).getProduct() != null ? items.get(0).getProduct().getProductId() : null;
            List<Map<String, Object>> quotes = productId != null
                    ? vendorQuoteRepository.findByProduct_ProductIdOrderByUnitPriceAsc(productId).stream()
                        .map(vq -> Map.<String, Object>of(
                                "supplierId", vq.getSupplier().getSupplierId(),
                                "supplierName", vq.getSupplier().getSupplierName(),
                                "unitPrice", vq.getUnitPrice(),
                                "leadTimeDays", vq.getLeadTimeDays(),
                                "isPreferred", Boolean.TRUE.equals(vq.getIsPreferred()),
                                "onTimeDeliveryPct", vq.getSupplier().getOnTimeDeliveryPct() != null ? vq.getSupplier().getOnTimeDeliveryPct() : BigDecimal.valueOf(95),
                                "notes", vq.getNotes() != null ? vq.getNotes() : ""
                        )).toList()
                    : List.of();
            List<Map<String, Object>> trail = approvalHistoryRepository.findByPurchaseRequisition_RequestIdOrderByApprovalLevelAsc(r.getRequestId())
                    .stream()
                    .map(ah -> Map.<String, Object>of(
                            "level", ah.getApprovalLevel(),
                            "status", ah.getStatus().name(),
                            "approverName", fullName(ah.getApprovedBy()),
                            "comments", ah.getComments() != null ? ah.getComments() : "",
                            "approvedAt", String.valueOf(ah.getApprovedAt())
                    )).toList();

            PurchaseRequisitionItem firstItem = items.isEmpty() ? null : items.get(0);
            int qty = firstItem != null && firstItem.getQuantity() != null && firstItem.getQuantity() > 0 ? firstItem.getQuantity() : 1;
            BigDecimal approvedUnitPrice = firstItem != null && firstItem.getEstimatedPrice() != null
                    ? firstItem.getEstimatedPrice()
                    : amt.divide(BigDecimal.valueOf(qty), 2, RoundingMode.HALF_UP);

            Map<String, Object> row = new LinkedHashMap<>();
            row.put("requestId", r.getRequestId());
            row.put("requestNumber", r.getRequestNumber());
            row.put("requesterName", fullName(r.getRequestedBy()));
            row.put("departmentName", r.getDepartment() != null ? r.getDepartment().getDepartmentName() : "");
            row.put("status", r.getStatus());
            row.put("currentStage", r.getCurrentStage());
            row.put("quantity", qty);
            row.put("unitPrice", approvedUnitPrice);
            row.put("amount", amt);
            row.put("requiresSecondQuote", amt.compareTo(tier2Max) > 0);
            row.put("hasSecondQuote", (r.getSecondQuotationKey() != null && !r.getSecondQuotationKey().isBlank())
                    || (r.getSecondQuotationName() != null && !r.getSecondQuotationName().isBlank()));
            row.put("quotationFileName", r.getQuotationFileName());
            row.put("secondQuotationName", r.getSecondQuotationName());
            row.put("justification", r.getJustification() != null ? r.getJustification() : r.getRemarks());
            row.put("approvalTrail", trail);
            row.put("vendorQuotes", quotes);
            return row;
        }).toList();

        BigDecimal totalPoSpend = allPos.stream()
                .map(po -> po.getGrandTotal() != null ? po.getGrandTotal() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        List<Supplier> suppliers = supplierRepository.findAll();
        List<Map<String, Object>> vendorPerformance = suppliers.stream().map(s -> {
            List<PurchaseOrder> supPos = allPos.stream()
                    .filter(po -> po.getSupplier() != null && Objects.equals(po.getSupplier().getSupplierId(), s.getSupplierId()))
                    .toList();
            BigDecimal spend = supPos.stream()
                    .map(po -> po.getGrandTotal() != null ? po.getGrandTotal() : BigDecimal.ZERO)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            double sharePct = totalPoSpend.compareTo(BigDecimal.ZERO) > 0
                    ? spend.multiply(BigDecimal.valueOf(100)).divide(totalPoSpend, 1, RoundingMode.HALF_UP).doubleValue()
                    : 0.0;
            Map<String, Object> vm = new LinkedHashMap<>();
            vm.put("supplierId", s.getSupplierId());
            vm.put("supplierName", s.getSupplierName());
            vm.put("email", s.getEmail());
            vm.put("onTimeDeliveryPct", s.getOnTimeDeliveryPct() != null ? s.getOnTimeDeliveryPct() : BigDecimal.valueOf(96));
            vm.put("rejectionRatePct", s.getRejectionRatePct() != null ? s.getRejectionRatePct() : BigDecimal.valueOf(2));
            vm.put("poCount", supPos.size());
            vm.put("totalSpend", spend);
            vm.put("spendSharePct", sharePct);
            vm.put("blacklisted", Boolean.TRUE.equals(s.getBlacklisted()));
            return vm;
        }).sorted((a, b) -> ((BigDecimal) b.get("totalSpend")).compareTo((BigDecimal) a.get("totalSpend"))).toList();

        BigDecimal savings = BigDecimal.ZERO;
        for (VendorQuote vq : vendorQuoteRepository.findAll()) {
            if (!Boolean.TRUE.equals(vq.getIsPreferred())) {
                BigDecimal preferredPrice = vendorQuoteRepository.findByProduct_ProductIdOrderByUnitPriceAsc(vq.getProduct().getProductId())
                        .stream().filter(q -> Boolean.TRUE.equals(q.getIsPreferred()))
                        .map(VendorQuote::getUnitPrice).findFirst().orElse(vq.getUnitPrice());
                if (vq.getUnitPrice().compareTo(preferredPrice) > 0) {
                    savings = savings.add(vq.getUnitPrice().subtract(preferredPrice).multiply(BigDecimal.TEN));
                }
            }
        }

        Map<String, Object> topVendor = vendorPerformance.isEmpty() ? Map.of() : vendorPerformance.get(0);

        List<Map<String, Object>> issuedPurchaseOrders = allPos.stream()
                .sorted((a, b) -> Long.compare(b.getPoId(), a.getPoId()))
                .map(po -> {
                    Supplier sup = po.getSupplier();
                    Map<String, Object> poMap = new LinkedHashMap<>();
                    poMap.put("poId", po.getPoId());
                    poMap.put("poNumber", po.getPoNumber());
                    poMap.put("supplierId", sup != null ? sup.getSupplierId() : null);
                    poMap.put("supplierName", sup != null ? sup.getSupplierName() : "Supplier");
                    poMap.put("supplierEmail", sup != null ? sup.getEmail() : "");
                    poMap.put("supplierCode", sup != null ? sup.getSupplierCode() : "");
                    poMap.put("city", sup != null ? sup.getCity() : "Bengaluru");
                    poMap.put("requestNumber", po.getPurchaseRequisition() != null ? po.getPurchaseRequisition().getRequestNumber() : "");
                    poMap.put("orderDate", po.getOrderDate() != null ? po.getOrderDate().toString() : "");
                    poMap.put("expectedDeliveryDate", po.getExpectedDeliveryDate() != null ? po.getExpectedDeliveryDate().toString() : "");
                    poMap.put("grandTotal", po.getGrandTotal() != null ? po.getGrandTotal() : BigDecimal.ZERO);
                    poMap.put("paymentTerms", po.getPaymentTerms() != null ? po.getPaymentTerms() : "Net 30");
                    poMap.put("status", po.getStatus());
                    poMap.put("supplierResponseStatus", po.getSupplierResponseStatus());
                    return poMap;
                }).toList();

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("tier1Max", tier1Max);
        out.put("tier2Max", tier2Max);
        out.put("approvalRules", approvalRuleRepository.findAll());
        out.put("stage3Queue", queueRows);
        out.put("issuedPurchaseOrders", issuedPurchaseOrders);
        out.put("highValueCount", queueRows.size());
        out.put("contractSavings", savings);
        out.put("topVendorName", topVendor.getOrDefault("supplierName", "N/A"));
        out.put("topVendorConcentrationPct", topVendor.getOrDefault("spendSharePct", 0.0));
        out.put("vendorPerformance", vendorPerformance);
        out.put("allSuppliers", suppliers.stream().filter(s -> !Boolean.TRUE.equals(s.getBlacklisted()))
                .map(s -> Map.<String, Object>of(
                        "supplierId", s.getSupplierId(),
                        "supplierName", s.getSupplierName(),
                        "email", s.getEmail() != null ? s.getEmail() : "",
                        "supplierCode", s.getSupplierCode() != null ? s.getSupplierCode() : "",
                        "city", s.getCity() != null ? s.getCity() : "Bengaluru"
                )).toList());
        return out;
    }

    @GetMapping("/supplier/{supplierId}")
    @PreAuthorize("hasAnyRole('SUPPLIER','ADMIN','SUPER_ADMIN','PROCUREMENT_HEAD')")
    @Transactional(readOnly = true)
    public Map<String, Object> supplierSummary(@PathVariable Long supplierId) {
        Long effectiveSupplierId = supplierId;
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getPrincipal() instanceof EpsPrincipal principal
                && "SUPPLIER".equalsIgnoreCase(principal.role()) && principal.userId() != null) {
            effectiveSupplierId = principal.userId();
        }
        final Long targetSupId = effectiveSupplierId;
        Supplier supplier = supplierRepository.findById(targetSupId).orElse(null);

        List<PurchaseOrder> pos = purchaseOrderRepository.findAll().stream()
                .filter(po -> po.getSupplier() != null && Objects.equals(po.getSupplier().getSupplierId(), targetSupId))
                .toList();
        BigDecimal revenue = pos.stream()
                .map(po -> po.getGrandTotal() != null ? po.getGrandTotal() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        long settled = pos.stream().filter(po -> "PAID".equalsIgnoreCase(po.getStatus())).count();
        long pendingAck = pos.stream().filter(po -> "PENDING".equalsIgnoreCase(po.getSupplierResponseStatus())).count();
        long invCount = invoiceRepository.findAll().stream()
                .filter(i -> i.getSupplier() != null && Objects.equals(i.getSupplier().getSupplierId(), targetSupId))
                .count();

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("supplierId", targetSupId);
        out.put("supplierName", supplier != null ? supplier.getSupplierName() : "Supplier");
        out.put("allocatedOrders", pos.size());
        out.put("pendingResponseOrders", pendingAck);
        out.put("settledOrders", settled);
        out.put("invoicesSubmitted", invCount);
        out.put("grossRevenue", revenue);
        out.put("onTimeDeliveryPct", supplier != null && supplier.getOnTimeDeliveryPct() != null ? supplier.getOnTimeDeliveryPct() : BigDecimal.valueOf(96.4));
        out.put("rejectionRatePct", supplier != null && supplier.getRejectionRatePct() != null ? supplier.getRejectionRatePct() : BigDecimal.valueOf(1.2));
        return out;
    }

    @GetMapping("/warehouse/summary")
    @PreAuthorize("hasAnyRole('WAREHOUSE','ADMIN','SUPER_ADMIN')")
    @Transactional(readOnly = true)
    public Map<String, Object> warehouseSummary() {
        List<PurchaseOrder> allPos = purchaseOrderRepository.findAll();
        List<Map<String, Object>> expectedDeliveries = allPos.stream()
                .filter(po -> !"CANCELLED".equalsIgnoreCase(po.getStatus()) && !"REJECTED".equalsIgnoreCase(po.getStatus()))
                .map(po -> {
                    int orderedQty = purchaseOrderItemRepository.findByPurchaseOrder_PoId(po.getPoId()).stream()
                            .mapToInt(it -> it.getQuantity() == null ? 0 : it.getQuantity()).sum();
                    PackageTracking trk = packageTrackingRepository.findByPurchaseOrder_PoId(po.getPoId()).orElse(null);
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("poId", po.getPoId());
                    row.put("poNumber", po.getPoNumber());
                    row.put("supplierName", po.getSupplier() != null ? po.getSupplier().getSupplierName() : "");
                    row.put("expectedDeliveryDate", po.getExpectedDeliveryDate());
                    row.put("orderedQuantity", orderedQty > 0 ? orderedQty : 10);
                    row.put("status", po.getStatus());
                    row.put("trackingNumber", trk != null ? trk.getTrackingNumber() : null);
                    row.put("trackingStatus", trk != null ? trk.getStatus() : po.getSupplierResponseStatus());
                    return row;
                }).toList();

        List<Map<String, Object>> grnList = grnRepository.findAll().stream()
                .sorted(Comparator.comparing(GoodsReceiptNote::getGrnId).reversed())
                .map(g -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("grnId", g.getGrnId());
                    m.put("grnNumber", g.getGrnNumber());
                    m.put("poId", g.getPurchaseOrder() != null ? g.getPurchaseOrder().getPoId() : null);
                    m.put("poNumber", g.getPurchaseOrder() != null ? g.getPurchaseOrder().getPoNumber() : null);
                    m.put("orderedQuantity", g.getOrderedQuantity());
                    m.put("receivedQuantity", g.getReceivedQuantity());
                    m.put("damagedQuantity", g.getDamagedQuantity());
                    m.put("receivedDate", g.getReceivedDate());
                    m.put("receivedByName", fullName(g.getReceivedBy()));
                    m.put("status", g.getStatus());
                    m.put("remarks", g.getRemarks());
                    m.put("photoKey", g.getPhotoKey());
                    return m;
                }).toList();

        List<Map<String, Object>> lowStockList = inventoryRepository.findAll().stream()
                .filter(inv -> inv.getAvailableQuantity() != null
                        && inv.getAvailableQuantity() <= (inv.getReorderLevel() != null ? inv.getReorderLevel() : 5))
                .map(inv -> Map.<String, Object>of(
                        "inventoryId", inv.getInventoryId(),
                        "productName", inv.getProduct() != null ? inv.getProduct().getProductName() : "Item",
                        "sku", inv.getProduct() != null && inv.getProduct().getSku() != null ? inv.getProduct().getSku() : "",
                        "warehouseName", inv.getWarehouse() != null ? inv.getWarehouse().getWarehouseName() : "Main",
                        "availableQuantity", inv.getAvailableQuantity(),
                        "reorderLevel", inv.getReorderLevel() != null ? inv.getReorderLevel() : 5
                )).toList();

        long openCount = expectedDeliveries.stream()
                .filter(d -> !"PAID".equalsIgnoreCase(String.valueOf(d.get("status")))
                        && !"RECEIVED".equalsIgnoreCase(String.valueOf(d.get("status"))))
                .count();

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("incomingDeliveries", openCount);
        out.put("goodsReceiptsLogged", grnList.size());
        out.put("lowStockItems", lowStockList.size());
        out.put("expectedDeliveries", expectedDeliveries);
        out.put("grns", grnList);
        out.put("lowStockWatchlist", lowStockList);
        return out;
    }

    @GetMapping("/auditor/summary")
    @PreAuthorize("hasAnyRole('AUDITOR','ADMIN','SUPER_ADMIN','PROCUREMENT_HEAD')")
    @Transactional(readOnly = true)
    public Map<String, Object> auditorSummary() {
        List<PurchaseRequisition> allReqs = requisitionRepository.findAll();
        List<Invoice> allInvoices = invoiceRepository.findAll();
        List<Payment> allPayments = paymentRepository.findAll();
        List<Supplier> allSuppliers = supplierRepository.findAll();
        List<LoginAttemptLog> loginAttempts = loginAttemptLogRepository.findTop100ByOrderByAttemptedAtDesc();
        List<SodViolationLog> sodLogs = sodViolationLogRepository.findTop50ByOrderByAttemptedAtDesc();

        int slaHours = (int) getConfigDecimal("sla.approval.hours", BigDecimal.valueOf(48)).longValue();
        long overduePending = allReqs.stream()
                .filter(r -> ("PENDING_APPROVAL".equalsIgnoreCase(r.getStatus()) || "IN_REVIEW".equalsIgnoreCase(r.getStatus()))
                        && r.getSlaDueAt() != null && r.getSlaDueAt().isBefore(LocalDateTime.now()))
                .count();
        long slowHistoryApprovals = approvalHistoryRepository.findAll().stream()
                .filter(ah -> ah.getPurchaseRequisition() != null && ah.getPurchaseRequisition().getCreatedAt() != null && ah.getApprovedAt() != null)
                .filter(ah -> Duration.between(ah.getPurchaseRequisition().getCreatedAt(), ah.getApprovedAt()).toHours() > slaHours)
                .count();
        long approvalsOverSla = overduePending + slowHistoryApprovals;

        List<Invoice> overrideInvoices = allInvoices.stream()
                .filter(inv -> "OVERRIDDEN".equalsIgnoreCase(inv.getMatchStatus())
                        || (inv.getOverrideReason() != null && !inv.getOverrideReason().isBlank()))
                .toList();

        Map<String, Long> failedByEmail = loginAttempts.stream()
                .filter(l -> !Boolean.TRUE.equals(l.getSuccess()))
                .collect(Collectors.groupingBy(LoginAttemptLog::getEmail, Collectors.counting()));
        List<String> spikeAccounts = failedByEmail.entrySet().stream()
                .filter(e -> e.getValue() >= 5)
                .map(e -> e.getKey() + " (" + e.getValue() + " attempts)")
                .toList();

        BigDecimal tier2Max = getConfigDecimal("threshold.tier2.max", BigDecimal.valueOf(500000));
        Map<Long, BigDecimal> reqTotals = computeRequisitionTotals();
        long highValueWithoutSecondQuote = allReqs.stream()
                .filter(r -> "APPROVED".equalsIgnoreCase(r.getStatus()))
                .filter(r -> resolveReqAmount(r, reqTotals).compareTo(tier2Max) > 0)
                .filter(r -> (r.getSecondQuotationKey() == null || r.getSecondQuotationKey().isBlank())
                        && (r.getSecondQuotationName() == null || r.getSecondQuotationName().isBlank()))
                .count();

        List<Map<String, Object>> requisitionReview = allReqs.stream().map(r -> {
            List<Map<String, Object>> trail = approvalHistoryRepository.findByPurchaseRequisition_RequestIdOrderByApprovalLevelAsc(r.getRequestId())
                    .stream()
                    .map(ah -> Map.<String, Object>of(
                            "level", ah.getApprovalLevel(),
                            "status", ah.getStatus().name(),
                            "approverName", fullName(ah.getApprovedBy()),
                            "approverRole", ah.getApprovedBy().getRole() != null ? ah.getApprovedBy().getRole().getRoleName() : "",
                            "comments", ah.getComments() != null ? ah.getComments() : "",
                            "approvedAt", String.valueOf(ah.getApprovedAt())
                    )).toList();
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("requestId", r.getRequestId());
            m.put("requestNumber", r.getRequestNumber());
            m.put("requesterName", fullName(r.getRequestedBy()));
            m.put("departmentName", r.getDepartment() != null ? r.getDepartment().getDepartmentName() : "");
            m.put("requestDate", r.getRequestDate());
            m.put("status", r.getStatus());
            m.put("amount", resolveReqAmount(r, reqTotals));
            m.put("approvalTrail", trail);
            return m;
        }).toList();

        List<Map<String, Object>> matchReport = allInvoices.stream().map(inv -> {
            PurchaseOrder po = inv.getPurchaseOrder();
            BigDecimal poAmt = po != null && po.getGrandTotal() != null ? po.getGrandTotal() : BigDecimal.ZERO;
            BigDecimal invAmt = inv.getTotalAmount() != null ? inv.getTotalAmount() : BigDecimal.ZERO;
            BigDecimal diff = invAmt.subtract(poAmt).abs();
            BigDecimal diffPct = poAmt.compareTo(BigDecimal.ZERO) > 0
                    ? diff.multiply(BigDecimal.valueOf(100)).divide(poAmt, 2, RoundingMode.HALF_UP) : BigDecimal.ZERO;
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("invoiceId", inv.getInvoiceId());
            m.put("invoiceNumber", inv.getInvoiceNumber());
            m.put("poNumber", po != null ? po.getPoNumber() : "");
            m.put("supplierName", inv.getSupplier() != null ? inv.getSupplier().getSupplierName() : "");
            m.put("poAmount", poAmt);
            m.put("invoiceAmount", invAmt);
            m.put("qtyOrdered", inv.getQtyOrdered());
            m.put("qtyReceived", inv.getQtyReceived());
            m.put("qtyInvoiced", inv.getQtyInvoiced());
            m.put("differencePct", diffPct);
            m.put("matchStatus", inv.getMatchStatus());
            m.put("overrideReason", inv.getOverrideReason());
            m.put("disputeReason", inv.getDisputeReason());
            m.put("invoiceDate", inv.getInvoiceDate());
            return m;
        }).toList();

        List<Map<String, Object>> paymentReview = allPayments.stream().map(p -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("paymentId", p.getPaymentId());
            m.put("paymentReference", p.getPaymentReference());
            m.put("invoiceNumber", p.getInvoice() != null ? p.getInvoice().getInvoiceNumber() : "");
            m.put("poNumber", p.getInvoice() != null && p.getInvoice().getPurchaseOrder() != null ? p.getInvoice().getPurchaseOrder().getPoNumber() : "");
            m.put("supplierName", p.getInvoice() != null && p.getInvoice().getSupplier() != null ? p.getInvoice().getSupplier().getSupplierName() : "");
            m.put("amount", p.getAmount());
            m.put("paymentDate", p.getPaymentDate());
            m.put("paymentMethod", p.getPaymentMethod());
            m.put("initiatorName", fullName(p.getInitiatedBy()));
            m.put("confirmerName", fullName(p.getConfirmedBy()));
            m.put("dualControlVerified", p.getInitiatedBy() != null && p.getConfirmedBy() != null
                    && !Objects.equals(p.getInitiatedBy().getUserId(), p.getConfirmedBy().getUserId()));
            return m;
        }).toList();

        List<Map<String, Object>> supplierReview = allSuppliers.stream().map(s -> Map.<String, Object>of(
                "supplierId", s.getSupplierId(),
                "supplierName", s.getSupplierName(),
                "onTimeDeliveryPct", s.getOnTimeDeliveryPct() != null ? s.getOnTimeDeliveryPct() : BigDecimal.valueOf(96),
                "rejectionRatePct", s.getRejectionRatePct() != null ? s.getRejectionRatePct() : BigDecimal.valueOf(2),
                "blacklisted", Boolean.TRUE.equals(s.getBlacklisted()),
                "blacklistReason", s.getBlacklistReason() != null ? s.getBlacklistReason() : "",
                "status", s.getStatus() != null ? s.getStatus() : "ACTIVE"
        )).toList();

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("sodViolationsAttempted", sodLogs.size());
        out.put("approvalsOverSla", approvalsOverSla);
        out.put("threeWayMatchOverrides", overrideInvoices.size());
        out.put("failedLoginSpikesCount", spikeAccounts.size());
        out.put("failedLoginSpikeDetails", spikeAccounts);
        out.put("highValueWithoutSecondQuote", highValueWithoutSecondQuote);
        out.put("sodLogs", sodLogs);
        out.put("requisitionReview", requisitionReview);
        out.put("matchReport", matchReport);
        out.put("paymentReview", paymentReview);
        out.put("supplierReview", supplierReview);
        out.put("outboxEvents", outboxEventRepository.findTop100ByOrderByCreatedAtDesc());
        return out;
    }

    @GetMapping("/admin/summary")
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN','PROCUREMENT_HEAD','AUDITOR','FINANCE')")
    @Transactional(readOnly = true)
    public Map<String, Object> adminSummary() {
        List<PurchaseRequisition> reqs = requisitionRepository.findAll();
        List<PurchaseOrder> pos = purchaseOrderRepository.findAll();
        List<Invoice> invoices = invoiceRepository.findAll();
        List<User> users = userRepository.findAll();
        long unverifiedProducts = productRepository.findAll().stream()
                .filter(p -> Boolean.FALSE.equals(p.getVerified()) || "PENDING".equalsIgnoreCase(p.getStatus()))
                .count();

        BigDecimal totalCommitted = pos.stream()
                .map(po -> po.getGrandTotal() != null ? po.getGrandTotal() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        long pendingApprovals = reqs.stream()
                .filter(r -> "PENDING_APPROVAL".equalsIgnoreCase(r.getStatus()) || "IN_REVIEW".equalsIgnoreCase(r.getStatus()))
                .count();
        long pendingPayouts = pos.stream().filter(po -> "APPROVED".equalsIgnoreCase(po.getStatus()) || "PAYMENT_PENDING".equalsIgnoreCase(po.getStatus())).count();
        long paidOrders = pos.stream().filter(po -> "PAID".equalsIgnoreCase(po.getStatus())).count();
        long lockedUsers = users.stream()
                .filter(u -> u.getLockedUntil() != null && u.getLockedUntil().isAfter(LocalDateTime.now()))
                .count();

        List<OutboxEvent> allOutbox = outboxEventRepository.findTop100ByOrderByCreatedAtDesc();
        long outboxPending = allOutbox.stream().filter(e -> "PENDING".equalsIgnoreCase(e.getStatus())).count();
        long outboxFailed = allOutbox.stream().filter(e -> "DEAD_LETTER".equalsIgnoreCase(e.getStatus())).count();

        Map<Long, BigDecimal> reqTotals = computeRequisitionTotals();
        List<Map<String, Object>> departmentSpend = departmentRepository.findAll().stream().map(d -> {
            BigDecimal deptSum = reqs.stream()
                    .filter(r -> r.getDepartment() != null && Objects.equals(r.getDepartment().getDepartmentId(), d.getDepartmentId()))
                    .filter(r -> !"REJECTED".equalsIgnoreCase(r.getStatus()) && !"DRAFT".equalsIgnoreCase(r.getStatus()))
                    .map(r -> resolveReqAmount(r, reqTotals))
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            Budget b = budgetRepository.findAll().stream()
                    .filter(bg -> bg.getDepartment() != null && Objects.equals(bg.getDepartment().getDepartmentId(), d.getDepartmentId()))
                    .findFirst().orElse(null);
            BigDecimal alloc = b != null && b.getAllocatedAmount() != null ? b.getAllocatedAmount() : BigDecimal.valueOf(2500000);
            int pct = alloc.compareTo(BigDecimal.ZERO) > 0
                    ? Math.min(100, deptSum.multiply(BigDecimal.valueOf(100)).divide(alloc, 0, RoundingMode.HALF_UP).intValue())
                    : 0;
            return Map.<String, Object>of(
                    "departmentId", d.getDepartmentId(),
                    "name", d.getDepartmentName(),
                    "costCenter", d.getCostCenter() != null ? d.getCostCenter() : "",
                    "amount", deptSum,
                    "allocated", alloc,
                    "percentage", pct
            );
        }).toList();

        List<Map<String, Object>> supplierScorecards = supplierRepository.findAll().stream().map(s -> {
            BigDecimal spend = pos.stream()
                    .filter(po -> po.getSupplier() != null && Objects.equals(po.getSupplier().getSupplierId(), s.getSupplierId()))
                    .map(po -> po.getGrandTotal() != null ? po.getGrandTotal() : BigDecimal.ZERO)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            return Map.<String, Object>of(
                    "supplierId", s.getSupplierId(),
                    "name", s.getSupplierName(),
                    "onTime", s.getOnTimeDeliveryPct() != null ? s.getOnTimeDeliveryPct() : BigDecimal.valueOf(96),
                    "rejectionRate", s.getRejectionRatePct() != null ? s.getRejectionRatePct() : BigDecimal.valueOf(2),
                    "rating", s.getRating() != null ? s.getRating() : BigDecimal.valueOf(4.7),
                    "spend", spend,
                    "blacklisted", Boolean.TRUE.equals(s.getBlacklisted())
            );
        }).toList();

        List<Map<String, Object>> cycleTimes = computeCycleTimes();

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("totalSpendCommitted", totalCommitted);
        result.put("pendingApprovals", pendingApprovals);
        result.put("totalCategories", categoryRepository.count());
        result.put("totalProducts", productRepository.count());
        result.put("unverifiedProducts", unverifiedProducts);
        result.put("activePurchaseOrders", pos.size());
        result.put("pendingPayouts", pendingPayouts);
        result.put("paidOrders", paidOrders);
        result.put("totalSuppliers", supplierRepository.count());
        result.put("totalInvoices", invoices.size());
        result.put("totalUsers", users.size());
        result.put("lockedUsers", lockedUsers);
        result.put("outboxPending", outboxPending);
        result.put("outboxFailed", outboxFailed);
        result.put("activeSseConnections", sseNotificationHub.activeConnectionCount());
        result.put("storageErrors", storageErrorLogRepository.count());
        result.put("departmentSpend", departmentSpend);
        result.put("supplierScorecards", supplierScorecards);
        result.put("cycleTimes", cycleTimes);
        return result;
    }

    @GetMapping("/admin/approval-funnel")
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN','PROCUREMENT_HEAD','AUDITOR')")
    @Transactional(readOnly = true)
    public List<Map<String, Object>> approvalFunnel() {
        List<PurchaseRequisition> reqs = requisitionRepository.findAll();
        List<PurchaseOrder> pos = purchaseOrderRepository.findAll();
        long submitted = reqs.stream().filter(r -> !Boolean.TRUE.equals(r.getIsDraft())).count();
        long inReview = reqs.stream().filter(r -> "PENDING_APPROVAL".equalsIgnoreCase(r.getStatus()) || "IN_REVIEW".equalsIgnoreCase(r.getStatus())).count();
        long approved = reqs.stream().filter(r -> "APPROVED".equalsIgnoreCase(r.getStatus())).count();
        long poCreated = pos.size();
        long paid = pos.stream().filter(po -> "PAID".equalsIgnoreCase(po.getStatus())).count();

        return List.of(
                Map.of("stage", "Submitted Requisitions", "count", submitted),
                Map.of("stage", "In Approval Review", "count", inReview),
                Map.of("stage", "Approved Requisitions", "count", approved),
                Map.of("stage", "Purchase Orders Issued", "count", poCreated),
                Map.of("stage", "Settled / Paid", "count", paid)
        );
    }

    @GetMapping("/admin/anomalies")
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN','PROCUREMENT_HEAD','AUDITOR','FINANCE')")
    @Transactional(readOnly = true)
    public List<Map<String, Object>> anomalies() {
        List<Map<String, Object>> alerts = new ArrayList<>();
        List<Invoice> invoices = invoiceRepository.findAll();
        long mismatchInvoices = invoices.stream()
                .filter(inv -> "VARIANCE".equalsIgnoreCase(inv.getMatchStatus()) || "QTY_MISMATCH".equalsIgnoreCase(inv.getMatchStatus()))
                .count();
        if (mismatchInvoices > 0) {
            alerts.add(Map.of(
                    "severity", "HIGH",
                    "type", "THREE_WAY_MATCH_EXCEPTION",
                    "message", mismatchInvoices + " invoice(s) flagged for amount or quantity mismatch against PO/GRN."
            ));
        }
        long lockedAccounts = userRepository.findAll().stream()
                .filter(u -> u.getLockedUntil() != null && u.getLockedUntil().isAfter(LocalDateTime.now()))
                .count();
        if (lockedAccounts > 0) {
            alerts.add(Map.of(
                    "severity", "HIGH",
                    "type", "LOCKED_USER_ACCOUNTS",
                    "message", lockedAccounts + " user account(s) currently locked after failed login attempts."
            ));
        }
        long overduePrs = requisitionRepository.findAll().stream()
                .filter(r -> ("PENDING_APPROVAL".equalsIgnoreCase(r.getStatus()) || "IN_REVIEW".equalsIgnoreCase(r.getStatus()))
                        && r.getSlaDueAt() != null && r.getSlaDueAt().isBefore(LocalDateTime.now()))
                .count();
        if (overduePrs > 0) {
            alerts.add(Map.of(
                    "severity", "MEDIUM",
                    "type", "APPROVAL_SLA_BREACH",
                    "message", overduePrs + " pending requisition(s) have exceeded their approval SLA window."
            ));
        }
        return alerts;
    }

    private List<Map<String, Object>> computeCycleTimes() {
        List<ApprovalHistory> histories = approvalHistoryRepository.findAll();
        Map<Integer, List<Long>> hoursByLevel = new HashMap<>();
        for (ApprovalHistory ah : histories) {
            if (ah.getPurchaseRequisition() != null && ah.getPurchaseRequisition().getCreatedAt() != null && ah.getApprovedAt() != null) {
                long hrs = Math.max(1, Duration.between(ah.getPurchaseRequisition().getCreatedAt(), ah.getApprovedAt()).toHours());
                hoursByLevel.computeIfAbsent(ah.getApprovalLevel(), k -> new ArrayList<>()).add(hrs);
            }
        }
        return List.of(
                cycleRow("Level 1 · Manager Review", hoursByLevel.getOrDefault(1, List.of()), 12),
                cycleRow("Level 2 · Finance Treasury", hoursByLevel.getOrDefault(2, List.of()), 24),
                cycleRow("Level 3 · Procurement Head", hoursByLevel.getOrDefault(3, List.of()), 48)
        );
    }

    private Map<String, Object> cycleRow(String stage, List<Long> durations, int target) {
        double avg = durations.isEmpty() ? 0.0 : durations.stream().mapToLong(Long::longValue).average().orElse(0.0);
        return Map.of("stage", stage, "hours", Math.round(avg * 10.0) / 10.0, "target", target);
    }

    private double computeAvgApprovalHours(Set<Long> reqIds) {
        if (reqIds.isEmpty()) return 0.0;
        List<ApprovalHistory> list = approvalHistoryRepository.findAll().stream()
                .filter(ah -> ah.getPurchaseRequisition() != null && reqIds.contains(ah.getPurchaseRequisition().getRequestId()))
                .filter(ah -> ah.getPurchaseRequisition().getCreatedAt() != null && ah.getApprovedAt() != null)
                .toList();
        if (list.isEmpty()) return 0.0;
        double avg = list.stream()
                .mapToLong(ah -> Math.max(1, Duration.between(ah.getPurchaseRequisition().getCreatedAt(), ah.getApprovedAt()).toHours()))
                .average().orElse(0.0);
        return Math.round(avg * 10.0) / 10.0;
    }

    private List<Map<String, Object>> buildMonthlySpendSeries(List<PurchaseRequisition> reqs, Map<Long, BigDecimal> reqTotals) {
        LocalDate now = LocalDate.now();
        List<Map<String, Object>> series = new ArrayList<>();
        for (int i = 5; i >= 0; i--) {
            LocalDate mDate = now.minusMonths(i);
            Month month = mDate.getMonth();
            int year = mDate.getYear();
            BigDecimal sum = reqs.stream()
                    .filter(r -> !"REJECTED".equalsIgnoreCase(r.getStatus()) && !"DRAFT".equalsIgnoreCase(r.getStatus()))
                    .filter(r -> r.getRequestDate() != null && r.getRequestDate().getMonth() == month && r.getRequestDate().getYear() == year)
                    .map(r -> resolveReqAmount(r, reqTotals))
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            series.add(Map.of(
                    "month", month.getDisplayName(TextStyle.SHORT, Locale.ENGLISH),
                    "amount", sum
            ));
        }
        return series;
    }

    private Map<Long, BigDecimal> computeRequisitionTotals() {
        return computeRequisitionTotals(requisitionItemRepository.findAll());
    }

    private Map<Long, BigDecimal> computeRequisitionTotals(List<PurchaseRequisitionItem> items) {
        Map<Long, BigDecimal> totals = new HashMap<>();
        for (PurchaseRequisitionItem item : items) {
            if (item.getPurchaseRequisition() != null) {
                Long reqId = item.getPurchaseRequisition().getRequestId();
                BigDecimal unitPrice = item.getEstimatedPrice() != null ? item.getEstimatedPrice() : BigDecimal.ZERO;
                BigDecimal qty = BigDecimal.valueOf(item.getQuantity() == null ? 1 : item.getQuantity());
                totals.merge(reqId, unitPrice.multiply(qty), BigDecimal::add);
            }
        }
        return totals;
    }

    private BigDecimal resolveReqAmount(PurchaseRequisition r, Map<Long, BigDecimal> reqTotals) {
        if (r.getTotalAmount() != null && r.getTotalAmount().compareTo(BigDecimal.ZERO) > 0) {
            return r.getTotalAmount();
        }
        return reqTotals.getOrDefault(r.getRequestId(), BigDecimal.ZERO);
    }

    private BigDecimal getConfigDecimal(String key, BigDecimal fallback) {
        return systemConfigRepository.findById(key)
                .map(SystemConfig::getConfigValue)
                .map(v -> { try { return new BigDecimal(v.trim()); } catch (Exception e) { return fallback; } })
                .orElse(fallback);
    }

    private String fullName(User u) {
        if (u == null) return "User";
        return (u.getFirstName() + " " + (u.getLastName() != null ? u.getLastName() : "")).trim();
    }
}
