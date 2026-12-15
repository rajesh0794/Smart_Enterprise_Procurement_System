package com.eps.service.finance.impl;

import com.eps.dto.finance.*;
import com.eps.entity.finance.PaymentGatewayTransaction;
import com.eps.entity.organization.User;
import com.eps.entity.procurement.PurchaseOrder;
import com.eps.exception.BusinessRuleException;
import com.eps.repository.finance.PaymentGatewayTransactionRepository;
import com.eps.repository.organization.UserRepository;
import com.eps.repository.procurement.PurchaseOrderRepository;
import com.eps.security.EpsPrincipal;
import com.eps.service.common.NotificationService;
import com.eps.service.finance.PaymentGatewayService;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional
public class PaymentGatewayServiceImpl implements PaymentGatewayService {
    private static final List<String> METHODS = List.of("CARD", "NET_BANKING", "UPI");
    private static final String SANDBOX_OTP = "123456";

    private final PaymentGatewayTransactionRepository transactionRepository;
    private final PurchaseOrderRepository purchaseOrderRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;

    @Override
    @Transactional(readOnly = true)
    public List<String> supportedMethods() { return METHODS; }

    @Override
    public GatewayPaymentResponse initiate(GatewayPaymentRequest request) {
        if (request.getPurchaseOrderId() == null || request.getInitiatedById() == null
                || request.getAmount() == null || request.getPaymentMethod() == null) {
            throw new IllegalArgumentException("purchaseOrderId, initiatedById, paymentMethod and amount are required.");
        }
        String method = request.getPaymentMethod().trim().toUpperCase(Locale.ROOT);
        if (!METHODS.contains(method)) throw new IllegalArgumentException("Unsupported payment method. Use: " + METHODS);

        PurchaseOrder po = purchaseOrder(request.getPurchaseOrderId());
        if (!"APPROVED".equalsIgnoreCase(po.getStatus())) {
            throw new IllegalStateException("Only an APPROVED purchase order can be paid. Current status: " + po.getStatus());
        }
        if (po.getGrandTotal() == null || po.getGrandTotal().compareTo(request.getAmount()) != 0) {
            throw new IllegalArgumentException("Payment amount must exactly equal the purchase order grand total.");
        }
        Long initiatorId = request.getInitiatedById();
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getPrincipal() instanceof EpsPrincipal principal && principal.userId() != null) {
            initiatorId = principal.userId();
        }
        final Long resolvedInitiatorId = initiatorId;
        User user = userRepository.findById(resolvedInitiatorId)
                .orElseThrow(() -> new EntityNotFoundException("User not found with id: " + resolvedInitiatorId));

        // Separation of duties: person initiating payout must NOT be the person who raised the PO / requisition
        Long poRequesterId = po.getRequestedBy() != null ? po.getRequestedBy().getUserId() : null;
        Long reqRequesterId = (po.getPurchaseRequisition() != null && po.getPurchaseRequisition().getRequestedBy() != null)
                ? po.getPurchaseRequisition().getRequestedBy().getUserId()
                : null;
        if (Objects.equals(poRequesterId, user.getUserId()) || Objects.equals(reqRequesterId, user.getUserId())) {
            throw new BusinessRuleException("Separation of duties violation: the person initiating a payout cannot be the one who raised the request.");
        }

        PaymentGatewayTransaction transaction = transactionRepository.save(PaymentGatewayTransaction.builder()
            .purchaseOrder(po).initiatedBy(user).paymentMethod(method).amount(request.getAmount())
                .gatewayReference("PG-" + UUID.randomUUID().toString().replace("-", "").substring(0, 16).toUpperCase(Locale.ROOT))
                .otpCode(SANDBOX_OTP).otpExpiresAt(LocalDateTime.now().plusMinutes(10)).status("OTP_PENDING").build());
        po.setStatus("PAYMENT_PENDING");
        notificationService.createAndSendNotification(user.getUserId(), "Payment OTP created",
                "An OTP was created for purchase order " + po.getPoNumber() + ". Confirm it within 10 minutes.",
                "PURCHASE_ORDER", po.getPoId());
        return response(transaction, "OTP created. Confirm the transaction to complete payment.", SANDBOX_OTP);
    }

    @Override
    public GatewayPaymentResponse confirm(Long transactionId, OtpConfirmationRequest request) {
        PaymentGatewayTransaction transaction = transactionRepository.findById(transactionId)
                .orElseThrow(() -> new EntityNotFoundException("Gateway transaction not found with id: " + transactionId));
        if (!"OTP_PENDING".equals(transaction.getStatus())) throw new IllegalStateException("This transaction is already " + transaction.getStatus());

        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getPrincipal() instanceof EpsPrincipal principal && principal.userId() != null) {
            PurchaseOrder po = transaction.getPurchaseOrder();
            Long poRequesterId = po != null && po.getRequestedBy() != null ? po.getRequestedBy().getUserId() : null;
            Long reqRequesterId = (po != null && po.getPurchaseRequisition() != null && po.getPurchaseRequisition().getRequestedBy() != null)
                    ? po.getPurchaseRequisition().getRequestedBy().getUserId()
                    : null;
            if (Objects.equals(poRequesterId, principal.userId()) || Objects.equals(reqRequesterId, principal.userId())) {
                throw new BusinessRuleException("Separation of duties violation: the requester cannot confirm a payout for their own purchase.");
            }
        }
        if (LocalDateTime.now().isAfter(transaction.getOtpExpiresAt())) {
            transaction.setStatus("FAILED"); transaction.setFailureReason("OTP expired");
            return response(transaction, "OTP expired. Start a new payment.", null);
        }
        if (request == null || !transaction.getOtpCode().equals(request.getOtp())) {
            transaction.setStatus("FAILED"); transaction.setFailureReason("Invalid OTP");
            transaction.getPurchaseOrder().setStatus("APPROVED");
            return response(transaction, "OTP is invalid; the purchase order remains APPROVED.", null);
        }
        transaction.setStatus("SUCCESS"); transaction.setConfirmedAt(LocalDateTime.now());
        transaction.getPurchaseOrder().setStatus("PAID");
        notificationService.createAndSendNotification(transaction.getInitiatedBy().getUserId(), "Payment successful",
                "Payment for purchase order " + transaction.getPurchaseOrder().getPoNumber() + " was successful.",
                "PURCHASE_ORDER", transaction.getPurchaseOrder().getPoId());
        return response(transaction, "Payment successful; purchase order status is PAID.", null);
    }

    private PurchaseOrder purchaseOrder(Long id) { return purchaseOrderRepository.findById(id).orElseThrow(() -> new EntityNotFoundException("PurchaseOrder not found with id: " + id)); }
    private GatewayPaymentResponse response(PaymentGatewayTransaction t, String message, String sandboxOtp) { return GatewayPaymentResponse.builder().transactionId(t.getGatewayTransactionId()).purchaseOrderId(t.getPurchaseOrder().getPoId()).gatewayReference(t.getGatewayReference()).paymentMethod(t.getPaymentMethod()).amount(t.getAmount()).status(t.getStatus()).otpExpiresAt(t.getOtpExpiresAt()).message(message).sandboxOtp(sandboxOtp).build(); }
}
