package com.eps.dto.common;

import lombok.*;
import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AuditLogDto {

    private Long auditId;
    private String tableName;
    private Long recordId;
    private String action;
    private Long performedById;
    private String oldValue;
    private String newValue;
    private LocalDateTime performedAt;
}
