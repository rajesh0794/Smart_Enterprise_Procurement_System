package com.eps.controller.auth;

import com.eps.dto.auth.AuthResponse;
import com.eps.dto.auth.LoginRequest;
import com.eps.dto.auth.RefreshTokenRequest;
import com.eps.dto.auth.RegisterRequest;
import com.eps.exception.UnauthorizedException;
import com.eps.security.EpsPrincipal;
import com.eps.service.auth.AuthService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.Duration;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    public static final String REFRESH_COOKIE_NAME = "eps_refresh_token";

    // Static backing allows AdminAuthController to share cookie settings configured via Spring properties.
    private static volatile String cookieSameSite = "Lax";
    private static volatile boolean cookieSecure = false;

    private final AuthService authService;

    @Value("${eps.security.cookie.same-site:Lax}")
    public void setCookieSameSite(String sameSite) {
        cookieSameSite = (sameSite == null || sameSite.isBlank()) ? "Lax" : sameSite.trim();
    }

    @Value("${eps.security.cookie.secure:false}")
    public void setCookieSecure(boolean secure) {
        cookieSecure = secure;
    }

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(
            @Valid @RequestBody(required = false) RegisterRequest request,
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
            @Valid @RequestBody(required = false) LoginRequest request,
            HttpServletRequest httpRequest,
            HttpServletResponse response) {
        if (request == null) {
            return ResponseEntity.badRequest().build();
        }
        AuthResponse auth = authService.login(request, extractClientIp(httpRequest));
        setRefreshCookie(response, auth.getRefreshToken());
        return ResponseEntity.ok(auth);
    }

    @PostMapping("/supplier/login")
    public ResponseEntity<AuthResponse> supplierLogin(
            @Valid @RequestBody(required = false) LoginRequest request,
            HttpServletRequest httpRequest,
            HttpServletResponse response) {
        if (request == null) {
            return ResponseEntity.badRequest().build();
        }
        AuthResponse auth = authService.authenticateSupplier(request, extractClientIp(httpRequest));
        setRefreshCookie(response, auth.getRefreshToken());
        return ResponseEntity.ok(auth);
    }

    @PostMapping("/change-password")
    @PreAuthorize("isAuthenticated() and !hasRole('SUPPLIER')")
    public ResponseEntity<Map<String, String>> changePassword(
            @RequestBody Map<String, String> body,
            Authentication authentication) {
        if (authentication == null || !(authentication.getPrincipal() instanceof EpsPrincipal principal) || principal.userId() == null) {
            throw new UnauthorizedException("Authenticated user required.");
        }
        authService.changePassword(
                principal.userId(),
                body.get("currentPassword"),
                body.get("newPassword")
        );
        return ResponseEntity.ok(Map.of("message", "Password updated successfully."));
    }

    public static String extractClientIp(HttpServletRequest request) {
        if (request == null) return "127.0.0.1";
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        return request.getRemoteAddr() != null ? request.getRemoteAddr() : "127.0.0.1";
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
        ResponseCookie clearCookie = buildRefreshCookie("", Duration.ZERO);
        response.addHeader(HttpHeaders.SET_COOKIE, clearCookie.toString());
        return ResponseEntity.ok(Map.of("message", "Signed out successfully"));
    }

    public static void setRefreshCookie(HttpServletResponse response, String refreshToken) {
        if (refreshToken == null || refreshToken.isBlank()) {
            return;
        }
        ResponseCookie cookie = buildRefreshCookie(refreshToken, Duration.ofDays(7));
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
    }

    private static ResponseCookie buildRefreshCookie(String value, Duration maxAge) {
        boolean secure = cookieSecure || "None".equalsIgnoreCase(cookieSameSite);
        return ResponseCookie.from(REFRESH_COOKIE_NAME, value)
                .httpOnly(true)
                .secure(secure)
                .path("/api/auth")
                .sameSite(cookieSameSite)
                .maxAge(maxAge)
                .build();
    }
}
