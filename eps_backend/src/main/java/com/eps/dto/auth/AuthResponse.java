package com.eps.dto.auth;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class AuthResponse {

    private String id;
    private String fullName;
    private String email;
    private String role;
    private String message;
    private String accessToken;
    private String refreshToken;
    private String token;
    private Long expiresInMs;
    private Long departmentId;
    private String departmentName;
    private Boolean mustChangePassword;

    public AuthResponse(String id, String fullName, String email, String role, String message) {
        this.id = id;
        this.fullName = fullName;
        this.email = email;
        this.role = role;
        this.message = message;
    }
}
