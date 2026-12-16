package com.eps.entity.finance;

import com.eps.entity.procurement.PurchaseOrder;
import com.eps.entity.supplier.Supplier;
import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "invoice")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Invoice {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "invoice_id")
    private Long invoiceId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "supplier_id", nullable = false)
    private Supplier supplier;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "po_id")
    private PurchaseOrder purchaseOrder;

    @Column(name = "invoice_number", nullable = false, unique = true, length = 30)
    private String invoiceNumber;

    @Column(name = "invoice_date", nullable = false)
    private LocalDate invoiceDate;

    @Column(precision = 14, scale = 2, nullable = false)
    @Builder.Default
    private BigDecimal subtotal = BigDecimal.ZERO;

    @Column(precision = 14, scale = 2)
    @Builder.Default
    private BigDecimal tax = BigDecimal.ZERO;

    @Column(precision = 14, scale = 2)
    @Builder.Default
    private BigDecimal discount = BigDecimal.ZERO;

    @Column(name = "total_amount", precision = 14, scale = 2, nullable = false)
    @Builder.Default
    private BigDecimal totalAmount = BigDecimal.ZERO;

    @Column(length = 20, nullable = false)
    @Builder.Default
    private String status = "PENDING";

    @Column(name = "match_status", length = 30)
    @Builder.Default
    private String matchStatus = "PENDING";

    @Column(name = "variance_amount", precision = 14, scale = 2)
    @Builder.Default
    private BigDecimal varianceAmount = BigDecimal.ZERO;

    @Column(name = "match_notes", length = 500)
    private String matchNotes;

    @Column(name = "tolerance_pct", precision = 5, scale = 2)
    @Builder.Default
    private BigDecimal tolerancePct = BigDecimal.valueOf(2.00);

    @Column(name = "pdf_file_key", length = 255)
    private String pdfFileKey;

    @Column(name = "pdf_file_name", length = 255)
    private String pdfFileName;

    @Column(name = "override_reason", length = 500)
    private String overrideReason;

    @Column(name = "overridden_by")
    private Long overriddenBy;

    @Column(name = "overridden_at")
    private LocalDateTime overriddenAt;

    @Column(name = "dispute_reason", length = 500)
    private String disputeReason;

    @Column(name = "qty_ordered")
    private Integer qtyOrdered;

    @Column(name = "qty_received")
    private Integer qtyReceived;

    @Column(name = "qty_invoiced")
    private Integer qtyInvoiced;

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        this.createdAt = LocalDateTime.now();
        if (this.invoiceDate == null) this.invoiceDate = LocalDate.now();
    }
}
