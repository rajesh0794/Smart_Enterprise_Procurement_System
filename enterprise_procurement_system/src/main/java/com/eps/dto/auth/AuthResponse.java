package com.eps.dto.auth;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@AllArgsConstructor
public class AuthResponse {

    private String id;
    private String fullName;
    private String email;
    private String role;
    private String message;
}