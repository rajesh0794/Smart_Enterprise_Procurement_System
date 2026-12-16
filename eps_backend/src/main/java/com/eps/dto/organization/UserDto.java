package com.eps.dto.organization;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.*;
import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UserDto {

    private Long userId;
    private Long organizationId;
    private Long departmentId;
    private String departmentName;
    private Long roleId;
    private String roleName;
    private Long managerId;
    private String managerName;
    private String employeeCode;
    private String firstName;
    private String lastName;
    private String email;
    private String phone;
    @JsonProperty(access = JsonProperty.Access.WRITE_ONLY)
    private String password;
    private String designation;
    private String profileImage;
    private String status;
    private Integer failedAttempts;
    private LocalDateTime lockedUntil;
    private Boolean mustChangePassword;
    private String unlockReason;
    private LocalDateTime lastLogin;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
