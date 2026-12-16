package com.eps.entity.procurement;

import com.eps.entity.organization.Department;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "approval_rule")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ApprovalRule {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "approval_rule_id")
    private Long approvalRuleId;

    @Column(name = "rule_name", nullable = false, length = 100)
    private String ruleName;

    @Column(name = "rule_type", length = 50)
    private String ruleType;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "department_id")
    private Department department;

    @Column(name = "minimum_amount", precision = 14, scale = 2)
    private BigDecimal minimumAmount;

    @Column(name = "maximum_amount", precision = 14, scale = 2)
    private BigDecimal maximumAmount;

    @Column(name = "required_approval_level", nullable = false)
    private Integer requiredApprovalLevel;

    @Column(name = "category_id")
    private Long categoryId;

    @Column(name = "approver_role", length = 40)
    private String approverRole;

    @Column(name = "sla_hours")
    @Builder.Default
    private Integer slaHours = 24;

    @Column(name = "requires_second_quotation", nullable = false)
    @Builder.Default
    private Boolean requiresSecondQuotation = false;

    @Version
    @Column(name = "version", nullable = false)
    private Long version;

    @Column(length = 20)
    @Builder.Default
    private String status = "ACTIVE";

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        this.createdAt = LocalDateTime.now();
        this.updatedAt = LocalDateTime.now();
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }
}
