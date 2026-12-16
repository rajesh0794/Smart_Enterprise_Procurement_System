package com.eps.service.auth;

import com.eps.dto.auth.AuthResponse;
import com.eps.dto.auth.LoginRequest;
import com.eps.dto.auth.RefreshTokenRequest;
import com.eps.dto.auth.RegisterRequest;

public interface AuthService {

    AuthResponse register(RegisterRequest request);

    default AuthResponse login(LoginRequest request) {
        return login(request, "127.0.0.1");
    }

    AuthResponse login(LoginRequest request, String ipAddress);

    default AuthResponse authenticateAdmin(LoginRequest request) {
        return authenticateAdmin(request, "127.0.0.1");
    }

    AuthResponse authenticateAdmin(LoginRequest request, String ipAddress);

    default AuthResponse authenticateSupplier(LoginRequest request) {
        return authenticateSupplier(request, "127.0.0.1");
    }

    AuthResponse authenticateSupplier(LoginRequest request, String ipAddress);

    AuthResponse refreshAccessToken(RefreshTokenRequest request);

    void changePassword(Long userId, String currentPassword, String newPassword);

    void logout(String refreshToken);
}
