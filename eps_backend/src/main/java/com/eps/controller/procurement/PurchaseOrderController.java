package com.eps.controller.procurement;

import com.eps.dto.common.StatusResponse;
import com.eps.dto.procurement.PurchaseOrderDto;
import com.eps.dto.procurement.PurchaseOrderStatusRequest;
import com.eps.service.procurement.PurchaseOrderService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/purchase-orders")
@RequiredArgsConstructor
public class PurchaseOrderController {

    private final PurchaseOrderService service;

    @PostMapping
    @PreAuthorize("hasAnyRole('PROCUREMENT_HEAD','ADMIN','SUPER_ADMIN')")
    public ResponseEntity<PurchaseOrderDto> create(@RequestBody PurchaseOrderDto dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(dto));
    }

    @PostMapping("/convert/{requisitionId}")
    @PreAuthorize("hasRole('PROCUREMENT_HEAD')")
    public ResponseEntity<PurchaseOrderDto> convertFromRequisition(
            @PathVariable Long requisitionId,
            @RequestBody Map<String, Object> body) {
        Long supplierId = Long.valueOf(String.valueOf(body.get("supplierId")));
        String paymentTerms = body.get("paymentTerms") != null ? String.valueOf(body.get("paymentTerms")) : "Net 30";
        LocalDate expectedDate = body.get("expectedDeliveryDate") != null && !String.valueOf(body.get("expectedDeliveryDate")).isBlank()
                ? LocalDate.parse(String.valueOf(body.get("expectedDeliveryDate")))
                : LocalDate.now().plusDays(10);
        java.math.BigDecimal unitPriceOverride = body.get("unitPrice") != null && !String.valueOf(body.get("unitPrice")).isBlank()
                ? new java.math.BigDecimal(String.valueOf(body.get("unitPrice")))
                : null;
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(service.convertFromRequisition(requisitionId, supplierId, paymentTerms, expectedDate, unitPriceOverride));
    }

    @PostMapping("/{id}/supplier-response")
    @PreAuthorize("hasAnyRole('SUPPLIER','PROCUREMENT_HEAD','ADMIN')")
    public ResponseEntity<PurchaseOrderDto> supplierResponse(
            @PathVariable Long id,
            @RequestBody Map<String, Object> body) {
        String action = String.valueOf(body.getOrDefault("action", "ACCEPT"));
        LocalDate proposedDate = body.get("proposedDeliveryDate") != null && !String.valueOf(body.get("proposedDeliveryDate")).isBlank()
                ? LocalDate.parse(String.valueOf(body.get("proposedDeliveryDate")))
                : null;
        String note = body.get("note") != null ? String.valueOf(body.get("note")) : null;
        return ResponseEntity.ok(service.recordSupplierResponse(id, action, proposedDate, note));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('PROCUREMENT_HEAD','ADMIN','SUPER_ADMIN')")
    public ResponseEntity<PurchaseOrderDto> update(@PathVariable Long id, @RequestBody PurchaseOrderDto dto) {
        return ResponseEntity.ok(service.update(id, dto));
    }

    @RequestMapping(value = "/{id}/status", method = {RequestMethod.PATCH, RequestMethod.POST})
    @PreAuthorize("hasAnyRole('PROCUREMENT_HEAD','ADMIN','SUPER_ADMIN')")
    public ResponseEntity<PurchaseOrderDto> updateStatus(@PathVariable Long id,
                                                           @RequestBody PurchaseOrderStatusRequest request) {
        return ResponseEntity.ok(service.updateOrderStatusAndNotifySupplier(id, request));
    }

    @GetMapping("/{id}/status")
    public ResponseEntity<StatusResponse> getStatus(@PathVariable Long id) {
        return ResponseEntity.ok(new StatusResponse(service.getById(id).getStatus()));
    }

    @PostMapping("/by-number/{poNumber}/status")
    @PreAuthorize("hasAnyRole('PROCUREMENT_HEAD','ADMIN','SUPER_ADMIN')")
    public ResponseEntity<PurchaseOrderDto> updateStatusByPoNumber(@PathVariable String poNumber,
                                                                     @RequestBody PurchaseOrderStatusRequest request) {
        return ResponseEntity.ok(service.updateStatusByPoNumber(poNumber, request.getStatus()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<PurchaseOrderDto> getById(@PathVariable Long id) {
        return ResponseEntity.ok(service.getById(id));
    }

    @GetMapping("/by-number/{poNumber}")
    public ResponseEntity<PurchaseOrderDto> getByPoNumber(@PathVariable String poNumber) {
        return ResponseEntity.ok(service.getByPoNumber(poNumber));
    }

    @GetMapping
    public ResponseEntity<List<PurchaseOrderDto>> getAll() {
        return ResponseEntity.ok(service.getAll());
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }
}
