package com.eps.service.finance.impl;

import com.eps.dto.finance.*;
import com.eps.entity.common.SodViolationLog;
import com.eps.entity.finance.Invoice;
import com.eps.entity.finance.Payment;
import com.eps.entity.finance.PaymentGatewayTransaction;
import com.eps.entity.organization.User;
import com.eps.entity.procurement.PurchaseOrder;
import com.eps.exception.BusinessRuleException;
import com.eps.repository.common.SodViolationLogRepository;
import com.eps.repository.finance.BudgetRepository;
import com.eps.repository.finance.BudgetReservationRepository;
import com.eps.repository.finance.InvoiceRepository;
import com.eps.repository.finance.PaymentGatewayTransactionRepository;
import com.eps.repository.finance.PaymentRepository;
import com.eps.repository.organization.UserRepository;
import com.eps.repository.procurement.PurchaseOrderRepository;
import com.eps.security.EpsPrincipal;
import com.eps.service.common.NotificationService;
import com.eps.service.common.OutboxService;
import com.eps.service.finance.PaymentGatewayService;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

@Service
@RequiredArgsConstructor
@Transactional(noRollbackFor = BusinessRuleException.class)
public class PaymentGatewayServiceImpl implements PaymentGatewayService {
    private static final List<String> METHODS = List.of("CARD", "CREDIT_CARD", "DEBIT_CARD", "NET_BANKING", "UPI", "QR_CODE");
    private static final String SANDBOX_OTP = "123456";
    private static final String HEAD_DEMO_MPIN = "1234";

    private final PaymentGatewayTransactionRepository transactionRepository;
    private final PurchaseOrderRepository purchaseOrderRepository;
    private final UserRepository userRepository;
    private final InvoiceRepository invoiceRepository;
    private final PaymentRepository paymentRepository;
    private final BudgetRepository budgetRepository;
    private final BudgetReservationRepository budgetReservationRepository;
    private final SodViolationLogRepository sodViolationLogRepository;
    private final NotificationService notificationService;
    private final OutboxService outboxService;

    @Override
    @Transactional(readOnly = true)
    public List<String> supportedMethods() { return METHODS; }

    @Override
    @Transactional(readOnly = true)
    public List<GatewayPaymentResponse> listTransactions() {
        return transactionRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(t -> response(t, null, null))
                .toList();
    }

    @Override
    public GatewayPaymentResponse initiate(GatewayPaymentRequest request) {
        if (request.getPurchaseOrderId() == null || request.getAmount() == null || request.getPaymentMethod() == null) {
            throw new IllegalArgumentException("purchaseOrderId, paymentMethod and amount are required.");
        }
        String method = request.getPaymentMethod().trim().toUpperCase(Locale.ROOT);
        if (!METHODS.contains(method)) throw new IllegalArgumentException("Unsupported payment method. Use: " + METHODS);

        PurchaseOrder po = purchaseOrder(request.getPurchaseOrderId());
        if (request.getAmount().signum() <= 0 || request.getAmount().compareTo(po.getGrandTotal()) != 0) {
            throw new BusinessRuleException("Payment amount must equal the positive purchase order total.");
        }
        if (Set.of("DRAFT", "PAID", "PAYMENT_PENDING", "REJECTED").contains(po.getStatus())) {
            throw new IllegalStateException("Purchase order cannot be paid in status: " + po.getStatus());
        }
        if ("PARTIALLY_RECEIVED".equalsIgnoreCase(po.getStatus())) {
            throw new BusinessRuleException("Quantity mismatch / partial delivery: PO " + po.getPoNumber() + " is PARTIALLY_RECEIVED and blocked from payment.");
        }

        payableInvoices(po);

        Long initiatorId = request.getInitiatedById();
        String actingRole = null;
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getPrincipal() instanceof EpsPrincipal principal && principal.userId() != null) {
            initiatorId = principal.userId();
            actingRole = principal.role();
        }
        if (initiatorId == null) {
            throw new BusinessRuleException("Authenticated Finance or Procurement Head user is required.");
        }
        final Long resolvedInitiatorId = initiatorId;
        User user = userRepository.findById(resolvedInitiatorId)
                .orElseThrow(() -> new EntityNotFoundException("User not found with id: " + resolvedInitiatorId));
        if (actingRole == null && user.getRole() != null) {
            actingRole = user.getRole().getRoleName();
        }
        boolean isProcurementHead = "PROCUREMENT_HEAD".equalsIgnoreCase(actingRole);
        String expectedCode = isProcurementHead ? HEAD_DEMO_MPIN : SANDBOX_OTP;

        // SoD check 1: initiator must not be the original requester
        Long poRequesterId = po.getRequestedBy() != null ? po.getRequestedBy().getUserId() : null;
        Long reqRequesterId = (po.getPurchaseRequisition() != null && po.getPurchaseRequisition().getRequestedBy() != null)
                ? po.getPurchaseRequisition().getRequestedBy().getUserId()
                : null;
        if (Objects.equals(poRequesterId, user.getUserId()) || Objects.equals(reqRequesterId, user.getUserId())) {
            logSod(user, "PAYOUT_INITIATE", po.getPoNumber(), "Requester attempted to initiate payout for own purchase.");
            throw new BusinessRuleException("Separation of duties violation: the person initiating a payout cannot be the one who raised the request.");
        }

        PaymentGatewayTransaction transaction = transactionRepository.save(PaymentGatewayTransaction.builder()
                .purchaseOrder(po)
                .initiatedBy(user)
                .paymentMethod(method)
                .amount(request.getAmount())
                .gatewayReference("PG-" + UUID.randomUUID().toString().replace("-", "").substring(0, 16).toUpperCase(Locale.ROOT))
                .otpCode(expectedCode)
                .otpExpiresAt(LocalDateTime.now().plusMinutes(10))
                .previousOrderStatus(po.getStatus())
                .status("OTP_PENDING")
                .build());
        po.setStatus("PAYMENT_PENDING");
        purchaseOrderRepository.save(po);

        notificationService.createAndSendNotification(user.getUserId(),
                isProcurementHead ? "PO Payment Initiated" : "Dual-Control Payout Initiated",
                "Payment initiated for " + po.getPoNumber() + " via " + method + " (" + transaction.getGatewayReference() + ").",
                "PURCHASE_ORDER", po.getPoId());
        String msg = isProcurementHead
                ? "Payment initialized. Authorize with 4-digit Demo MPIN (1234)."
                : "Payout initiated. Awaiting confirmation from a second Finance user (OTP: 123456).";
        return response(transaction, msg, expectedCode);
    }

    @Override
    public GatewayPaymentResponse confirm(Long transactionId, OtpConfirmationRequest request) {
        PaymentGatewayTransaction transaction = transactionRepository.findById(transactionId)
                .orElseThrow(() -> new EntityNotFoundException("Gateway transaction not found with id: " + transactionId));
        if (!"OTP_PENDING".equals(transaction.getStatus())) {
            throw new IllegalStateException("This transaction is already " + transaction.getStatus());
        }

        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        User confirmer = null;
        boolean isProcurementHead = false;
        if (auth != null && auth.getPrincipal() instanceof EpsPrincipal principal && principal.userId() != null) {
            confirmer = userRepository.findById(principal.userId()).orElse(null);
            isProcurementHead = "PROCUREMENT_HEAD".equalsIgnoreCase(principal.role());
            PurchaseOrder po = transaction.getPurchaseOrder();
            Long poRequesterId = po != null && po.getRequestedBy() != null ? po.getRequestedBy().getUserId() : null;
            Long reqRequesterId = (po != null && po.getPurchaseRequisition() != null && po.getPurchaseRequisition().getRequestedBy() != null)
                    ? po.getPurchaseRequisition().getRequestedBy().getUserId()
                    : null;
            if (Objects.equals(poRequesterId, principal.userId()) || Objects.equals(reqRequesterId, principal.userId())) {
                logSod(confirmer, "PAYOUT_CONFIRM", po != null ? po.getPoNumber() : String.valueOf(transactionId),
                        "Original requester attempted to confirm payout.");
                throw new BusinessRuleException("Separation of duties violation: the requester cannot confirm a payout for their own purchase.");
            }
            if (!isProcurementHead && transaction.getInitiatedBy() != null && Objects.equals(transaction.getInitiatedBy().getUserId(), principal.userId())) {
                logSod(confirmer, "PAYOUT_SELF_CONFIRM", po != null ? po.getPoNumber() : String.valueOf(transactionId),
                        "Finance initiator attempted to self-confirm their own payout.");
                throw new BusinessRuleException("Dual-control Separation of Duties: a different Finance user must confirm this payout (initiated by "
                        + fullName(transaction.getInitiatedBy()) + ").");
            }
        }

        PurchaseOrder po = transaction.getPurchaseOrder();
        if (!"PAYMENT_PENDING".equals(po.getStatus())) {
            throw new BusinessRuleException("Purchase order no longer has a pending payment.");
        }
        if (LocalDateTime.now().isAfter(transaction.getOtpExpiresAt())) {
            restoreOrder(transaction);
            transaction.setStatus("FAILED");
            transaction.setFailureReason("OTP expired");
            return response(transaction, "OTP/MPIN expired. Start a new payment.", null);
        }
        String suppliedCode = request != null && request.getOtp() != null ? request.getOtp().trim() : "";
        boolean validCode = transaction.getOtpCode().equals(suppliedCode)
                || (isProcurementHead && (HEAD_DEMO_MPIN.equals(suppliedCode) || SANDBOX_OTP.equals(suppliedCode)));
        if (!validCode) {
            transaction.setStatus("FAILED");
            transaction.setFailureReason("Invalid MPIN/OTP");
            restoreOrder(transaction);
            return response(transaction, "MPIN/OTP is invalid; purchase order was not marked paid.", null);
        }

        List<Invoice> invoices = payableInvoices(po);
        transaction.setStatus("SUCCESS");
        transaction.setConfirmedAt(LocalDateTime.now());
        transaction.setConfirmedBy(confirmer);
        po.setStatus("PAID");
        purchaseOrderRepository.save(po);

        // Mark linked invoices PAID and create dual-control Payment ledger entry
        for (Invoice inv : invoices) {
            inv.setStatus("PAID");
            invoiceRepository.save(inv);
            paymentRepository.save(Payment.builder()
                    .invoice(inv)
                    .paymentReference(transaction.getGatewayReference())
                    .paymentMethod(transaction.getPaymentMethod())
                    .paymentDate(LocalDate.now())
                    .amount(invoices.size() == 1 ? transaction.getAmount() : inv.getTotalAmount())
                    .paymentStatus("PAID")
                    .initiatedBy(transaction.getInitiatedBy())
                    .confirmedBy(confirmer)
                    .remarks("Dual-control payout: Initiated by " + fullName(transaction.getInitiatedBy())
                            + ", Confirmed by " + fullName(confirmer))
                    .build());
        }

        // Move budget reservation to CONSUMED and update utilizedAmount
        if (po.getPurchaseRequisition() != null) {
            budgetReservationRepository.findByRequestId(po.getPurchaseRequisition().getRequestId()).ifPresent(res -> {
                if ("RESERVED".equalsIgnoreCase(res.getStatus())) {
                    res.setStatus("CONSUMED");
                    budgetReservationRepository.save(res);
                    budgetRepository.findById(res.getBudgetId()).ifPresent(b -> {
                        BigDecimal used = b.getUtilizedAmount() != null ? b.getUtilizedAmount() : BigDecimal.ZERO;
                        b.setUtilizedAmount(used.add(transaction.getAmount()));
                        budgetRepository.save(b);
                    });
                }
            });
        }

        notificationService.createAndSendNotification(transaction.getInitiatedBy().getUserId(), "Dual-Control Payment Completed",
                "Payment for " + po.getPoNumber() + " confirmed by " + fullName(confirmer) + ".",
                "PURCHASE_ORDER", po.getPoId());
        outboxService.publish("Payment", String.valueOf(transaction.getGatewayTransactionId()),
                "payment.confirmed", "PAYMENT_CONFIRMED",
                Map.of("poId", po.getPoId(), "poNumber", po.getPoNumber(),
                        "initiatedBy", fullName(transaction.getInitiatedBy()),
                        "confirmedBy", fullName(confirmer), "amount", transaction.getAmount()));
        return response(transaction, "Payment confirmed by " + fullName(confirmer) + "; purchase order status is PAID.", null);
    }

    private void restoreOrder(PaymentGatewayTransaction transaction) {
        String previous = transaction.getPreviousOrderStatus();
        transaction.getPurchaseOrder().setStatus(previous != null ? previous : "APPROVED");
    }

    private List<Invoice> payableInvoices(PurchaseOrder po) {
        List<Invoice> invoices = invoiceRepository.findByPurchaseOrder_PoId(po.getPoId());
        for (Invoice invoice : invoices) {
            if ("PAID".equalsIgnoreCase(invoice.getStatus())) {
                throw new BusinessRuleException("Invoice " + invoice.getInvoiceNumber() + " is already paid.");
            }
            String match = invoice.getMatchStatus();
            if ("QTY_MISMATCH".equalsIgnoreCase(match) || "VARIANCE".equalsIgnoreCase(match) || "DISPUTED".equalsIgnoreCase(match)) {
                throw new BusinessRuleException("Payment blocked: invoice " + invoice.getInvoiceNumber() + " is flagged as " + match + ".");
            }
        }
        if (invoices.size() > 1 && invoices.stream().map(Invoice::getTotalAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add).compareTo(po.getGrandTotal()) != 0) {
            throw new BusinessRuleException("Combined invoice amounts do not match the order total.");
        }
        return invoices;
    }

    private void logSod(User user, String action, String targetId, String reason) {
        sodViolationLogRepository.save(SodViolationLog.builder()
                .userId(user != null ? user.getUserId() : null)
                .userEmail(user != null ? user.getEmail() : null)
                .userRole(user != null && user.getRole() != null ? user.getRole().getRoleName() : "FINANCE")
                .actionType(action)
                .targetType("PurchaseOrder")
                .targetId(targetId)
                .reason(reason)
                .build());
    }

    private String fullName(User user) {
        if (user == null) return "Finance Officer";
        return (user.getFirstName() + " " + (user.getLastName() != null ? user.getLastName() : "")).trim();
    }

    private PurchaseOrder purchaseOrder(Long id) {
        return purchaseOrderRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("PurchaseOrder not found with id: " + id));
    }

    private GatewayPaymentResponse response(PaymentGatewayTransaction t, String message, String sandboxOtp) {
        return GatewayPaymentResponse.builder()
                .transactionId(t.getGatewayTransactionId())
                .purchaseOrderId(t.getPurchaseOrder().getPoId())
                .poNumber(t.getPurchaseOrder().getPoNumber())
                .gatewayReference(t.getGatewayReference())
                .paymentMethod(t.getPaymentMethod())
                .amount(t.getAmount())
                .status(t.getStatus())
                .otpExpiresAt(t.getOtpExpiresAt())
                .initiatedById(t.getInitiatedBy() != null ? t.getInitiatedBy().getUserId() : null)
                .initiatedByName(fullName(t.getInitiatedBy()))
                .confirmedById(t.getConfirmedBy() != null ? t.getConfirmedBy().getUserId() : null)
                .confirmedByName(t.getConfirmedBy() != null ? fullName(t.getConfirmedBy()) : null)
                .message(message)
                .sandboxOtp(sandboxOtp)
                .build();
    }
}
