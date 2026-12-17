package com.eps.entity.finance;

import com.eps.entity.organization.User;
import com.eps.entity.procurement.PurchaseOrder;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "payment_gateway_transaction")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PaymentGatewayTransaction {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "gateway_transaction_id")
    private Long gatewayTransactionId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "po_id", nullable = false)
    private PurchaseOrder purchaseOrder;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "initiated_by", nullable = false)
    private User initiatedBy;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "confirmed_by")
    private User confirmedBy;

    @Column(name = "payment_method", nullable = false, length = 30)
    private String paymentMethod;
    @Column(nullable = false, precision = 14, scale = 2)
    private BigDecimal amount;
    @Column(name = "gateway_reference", nullable = false, unique = true, length = 50)
    private String gatewayReference;
    @Column(name = "otp_code", nullable = false, length = 6)
    private String otpCode;
    @Column(name = "otp_expires_at", nullable = false)
    private LocalDateTime otpExpiresAt;
    @Column(nullable = false, length = 20)
    private String status;
    @Column(name = "previous_order_status", length = 30)
    private String previousOrderStatus;
    @Column(name = "failure_reason", length = 255)
    private String failureReason;
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;
    @Column(name = "confirmed_at")
    private LocalDateTime confirmedAt;

    @PrePersist
    void onCreate() { if (createdAt == null) createdAt = LocalDateTime.now(); }
}
