package com.eps.service.auth;

import com.eps.dto.auth.AuthResponse;
import com.eps.dto.auth.LoginRequest;
import com.eps.dto.auth.RegisterRequest;

public interface AuthService {

    AuthResponse register(RegisterRequest request);

    AuthResponse login(LoginRequest request);

    AuthResponse authenticateAdmin(LoginRequest request);

    AuthResponse authenticateSupplier(LoginRequest request);
}
