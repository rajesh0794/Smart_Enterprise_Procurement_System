package com.eps.entity.procurement;

import com.eps.entity.organization.Department;
import com.eps.entity.organization.User;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "purchase_request")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PurchaseRequisition {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "request_id")
    private Long requestId;

    @Column(name = "request_number", nullable = false, unique = true, length = 30)
    private String requestNumber;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "requested_by", nullable = false)
    private User requestedBy;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "department_id", nullable = false)
    private Department department;

    @Column(name = "request_date", nullable = false)
    private LocalDate requestDate;

    @Column(name = "required_date")
    private LocalDate requiredDate;

    @Column(length = 20)
    @Builder.Default
    private String priority = "NORMAL";

    @Column(length = 30, nullable = false)
    @Builder.Default
    private String status = "PENDING_APPROVAL";

    @Column(length = 500)
    private String remarks;

    @Column(length = 20)
    @Builder.Default
    private String urgency = "NORMAL";

    @Column(length = 1000)
    private String justification;

    @Column(name = "is_draft", nullable = false)
    @Builder.Default
    private Boolean isDraft = false;

    @Column(name = "current_stage", nullable = false)
    @Builder.Default
    private Integer currentStage = 1;

    @Column(name = "sla_due_at")
    private LocalDateTime slaDueAt;

    @Column(name = "cost_center", length = 50)
    private String costCenter;

    @Column(name = "tax_amount", precision = 14, scale = 2)
    @Builder.Default
    private java.math.BigDecimal taxAmount = java.math.BigDecimal.ZERO;

    @Column(name = "total_amount", precision = 14, scale = 2)
    @Builder.Default
    private java.math.BigDecimal totalAmount = java.math.BigDecimal.ZERO;

    @Column(name = "quotation_file_key", length = 255)
    private String quotationFileKey;

    @Column(name = "quotation_file_name", length = 255)
    private String quotationFileName;

    @Column(name = "second_quotation_key", length = 255)
    private String secondQuotationKey;

    @Column(name = "second_quotation_name", length = 255)
    private String secondQuotationName;

    @Column(name = "changes_requested_note", length = 1000)
    private String changesRequestedNote;

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        this.createdAt = LocalDateTime.now();
        this.updatedAt = LocalDateTime.now();
        if (this.requestDate == null) this.requestDate = LocalDate.now();
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }
}
