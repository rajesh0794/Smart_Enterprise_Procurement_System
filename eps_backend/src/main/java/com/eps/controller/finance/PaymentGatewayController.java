package com.eps.controller.finance;

import com.eps.dto.finance.*;
import com.eps.service.finance.PaymentGatewayService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/payment-gateway")
@RequiredArgsConstructor
public class PaymentGatewayController {
    private final PaymentGatewayService service;

    @GetMapping("/methods")
    public List<String> methods() { return service.supportedMethods(); }

    @GetMapping("/transactions")
    @PreAuthorize("hasAnyRole('FINANCE','PROCUREMENT_HEAD','AUDITOR','ADMIN','SUPER_ADMIN')")
    public List<GatewayPaymentResponse> transactions() { return service.listTransactions(); }

    @PostMapping("/payments")
    @PreAuthorize("hasAnyRole('FINANCE','PROCUREMENT_HEAD')")
    public ResponseEntity<GatewayPaymentResponse> initiate(@RequestBody GatewayPaymentRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.initiate(request));
    }

    @PostMapping("/payments/{transactionId}/confirm-otp")
    @PreAuthorize("hasAnyRole('FINANCE','PROCUREMENT_HEAD')")
    public GatewayPaymentResponse confirm(@PathVariable Long transactionId, @RequestBody OtpConfirmationRequest request) {
        return service.confirm(transactionId, request);
    }
}
