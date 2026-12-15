package com.eps.controller.auth;

import com.eps.dto.auth.AuthResponse;
import com.eps.dto.auth.LoginRequest;
import com.eps.dto.auth.RefreshTokenRequest;
import com.eps.dto.auth.RegisterRequest;
import com.eps.exception.UnauthorizedException;
import com.eps.service.auth.AuthService;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Duration;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    public static final String REFRESH_COOKIE_NAME = "eps_refresh_token";

    private final AuthService authService;

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(
            @RequestBody(required = false) RegisterRequest request,
            HttpServletResponse response) {
        if (request == null) {
            return ResponseEntity.badRequest().build();
        }
        AuthResponse auth = authService.register(request);
        setRefreshCookie(response, auth.getRefreshToken());
        return ResponseEntity.status(HttpStatus.CREATED).body(auth);
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(
            @RequestBody(required = false) LoginRequest request,
            HttpServletResponse response) {
        if (request == null) {
            return ResponseEntity.badRequest().build();
        }
        AuthResponse auth = authService.login(request);
        setRefreshCookie(response, auth.getRefreshToken());
        return ResponseEntity.ok(auth);
    }

    @PostMapping("/supplier/login")
    public ResponseEntity<AuthResponse> supplierLogin(
            @Valid @RequestBody(required = false) LoginRequest request,
            HttpServletResponse response) {
        if (request == null) {
            return ResponseEntity.badRequest().build();
        }
        AuthResponse auth = authService.authenticateSupplier(request);
        setRefreshCookie(response, auth.getRefreshToken());
        return ResponseEntity.ok(auth);
    }

    @PostMapping("/refresh")
    public ResponseEntity<AuthResponse> refresh(
            @CookieValue(name = REFRESH_COOKIE_NAME, required = false) String cookieToken,
            @RequestBody(required = false) RefreshTokenRequest request,
            HttpServletResponse response) {
        String token = (cookieToken != null && !cookieToken.isBlank())
                ? cookieToken
                : (request != null ? request.getRefreshToken() : null);
        if (token == null || token.isBlank()) {
            throw new UnauthorizedException("Refresh token is required.");
        }
        RefreshTokenRequest req = new RefreshTokenRequest();
        req.setRefreshToken(token);
        AuthResponse auth = authService.refreshAccessToken(req);
        setRefreshCookie(response, auth.getRefreshToken());
        return ResponseEntity.ok(auth);
    }

    @PostMapping("/logout")
    public ResponseEntity<Map<String, String>> logout(
            @CookieValue(name = REFRESH_COOKIE_NAME, required = false) String cookieToken,
            @RequestBody(required = false) Map<String, String> payload,
            HttpServletResponse response) {
        String token = (cookieToken != null && !cookieToken.isBlank())
                ? cookieToken
                : (payload == null ? null : payload.get("refreshToken"));
        authService.logout(token);
        ResponseCookie clearCookie = ResponseCookie.from(REFRESH_COOKIE_NAME, "")
                .httpOnly(true)
                .path("/api/auth")
                .sameSite("Lax")
                .maxAge(0)
                .build();
        response.addHeader(HttpHeaders.SET_COOKIE, clearCookie.toString());
        return ResponseEntity.ok(Map.of("message", "Signed out successfully"));
    }

    public static void setRefreshCookie(HttpServletResponse response, String refreshToken) {
        if (refreshToken == null || refreshToken.isBlank()) {
            return;
        }
        ResponseCookie cookie = ResponseCookie.from(REFRESH_COOKIE_NAME, refreshToken)
                .httpOnly(true)
                .path("/api/auth")
                .sameSite("Lax")
                .maxAge(Duration.ofDays(7))
                .build();
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
    }
}
