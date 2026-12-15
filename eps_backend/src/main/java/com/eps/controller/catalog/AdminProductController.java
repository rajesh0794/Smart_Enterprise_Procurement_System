package com.eps.controller.catalog;

import com.eps.dto.catalog.ProductDto;
import com.eps.service.catalog.ProductService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/products")
@RequiredArgsConstructor
public class AdminProductController {

    private final ProductService productService;

    @PatchMapping("/{id}/verify")
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN','PROCUREMENT_HEAD')")
    public ResponseEntity<ProductDto> verifyProduct(
            @PathVariable Long id,
            @RequestParam boolean verified) {
        return ResponseEntity.ok(productService.updateProductVerificationStatus(id, verified));
    }
}
