package com.eps.controller.procurement;

import com.eps.dto.procurement.PurchaseRequisitionDto;
import com.eps.dto.procurement.PurchaseRequisitionStatusRequest;
import com.eps.service.procurement.PurchaseRequisitionService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/purchase-requisitions")
@RequiredArgsConstructor
public class PurchaseRequisitionController {

    private final PurchaseRequisitionService service;

    @PostMapping
    public ResponseEntity<PurchaseRequisitionDto> create(@RequestBody PurchaseRequisitionDto dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(dto));
    }

    @PutMapping("/{id}")
    public ResponseEntity<PurchaseRequisitionDto> update(@PathVariable Long id, @RequestBody PurchaseRequisitionDto dto) {
        return ResponseEntity.ok(service.update(id, dto));
    }

    @GetMapping("/{id}")
    public ResponseEntity<PurchaseRequisitionDto> getById(@PathVariable Long id) {
        return ResponseEntity.ok(service.getById(id));
    }

    @GetMapping
    public ResponseEntity<List<PurchaseRequisitionDto>> getAll(@RequestParam(required = false) Long requestedById) {
        return ResponseEntity.ok(requestedById == null ? service.getAll() : service.getByRequester(requestedById));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('MANAGER','FINANCE','PROCUREMENT_HEAD')")
    public ResponseEntity<PurchaseRequisitionDto> updateStatus(
            @PathVariable Long id,
            @RequestBody PurchaseRequisitionStatusRequest request) {
        return ResponseEntity.ok(service.updateStatus(id, request));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }
}
