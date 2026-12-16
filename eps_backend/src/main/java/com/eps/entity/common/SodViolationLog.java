package com.eps.entity.common;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "sod_violation_log")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SodViolationLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "violation_id")
    private Long violationId;

    @Column(name = "user_id")
    private Long userId;

    @Column(name = "user_email", length = 150)
    private String userEmail;

    @Column(name = "user_role", length = 40)
    private String userRole;

    @Column(name = "action_type", length = 60)
    private String actionType;

    @Column(name = "target_type", length = 60)
    private String targetType;

    @Column(name = "target_id", length = 64)
    private String targetId;

    @Column(length = 500)
    private String reason;

    @Column(name = "attempted_at", nullable = false)
    private LocalDateTime attemptedAt;

    @PrePersist
    protected void onCreate() {
        if (this.attemptedAt == null) this.attemptedAt = LocalDateTime.now();
    }
}
