package com.eps.controller.auth;

import com.eps.dto.auth.AuthResponse;
import com.eps.dto.auth.LoginRequest;
import com.eps.service.auth.AuthService;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/auth")
@RequiredArgsConstructor
public class AdminAuthController {

    private final AuthService authService;

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> authenticateAdmin(
            @RequestBody(required = false) LoginRequest request,
            HttpServletResponse response) {
        if (request == null) {
            return ResponseEntity.badRequest().build();
        }
        AuthResponse auth = authService.authenticateAdmin(request);
        AuthController.setRefreshCookie(response, auth.getRefreshToken());
        return ResponseEntity.ok(auth);
    }
}
