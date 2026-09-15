package com.eps.controller.auth;

import com.eps.dto.auth.AuthResponse;
import com.eps.dto.auth.LoginRequest;
import com.eps.dto.auth.RegisterRequest;
import com.eps.service.auth.AuthService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class AuthController {

    private final AuthService authService;

    @RequestMapping(value = "/register", method = {RequestMethod.POST, RequestMethod.GET})
    public ResponseEntity<AuthResponse> register(
            @RequestBody(required = false) RegisterRequest request) {

        if (request == null) {
            return ResponseEntity.badRequest().build();
        }
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(authService.register(request));
    }

    @RequestMapping(value = "/login", method = {RequestMethod.POST, RequestMethod.GET})
    public ResponseEntity<AuthResponse> login(
            @RequestBody(required = false) LoginRequest request) {

        if (request == null) {
            return ResponseEntity.badRequest().build();
        }
        return ResponseEntity.ok(authService.login(request));
    }

    @PostMapping("/supplier/login")
    public ResponseEntity<AuthResponse> supplierLogin(
            @Valid @RequestBody(required = false) LoginRequest request) {
        if (request == null) {
            return ResponseEntity.badRequest().build();
        }
        return ResponseEntity.ok(authService.authenticateSupplier(request));
    }
}