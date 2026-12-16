package com.eps.dto.organization;

import lombok.*;
import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DepartmentDto {

    private Long departmentId;
    private Long organizationId;
    private String departmentName;
    private String departmentCode;
    private String costCenter;
    private Long managerId;
    private String description;
    private String status;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
