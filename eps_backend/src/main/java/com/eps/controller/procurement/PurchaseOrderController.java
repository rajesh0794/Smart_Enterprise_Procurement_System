package com.eps.controller.procurement;

import com.eps.dto.common.StatusResponse;
import com.eps.dto.procurement.PurchaseOrderDto;
import com.eps.dto.procurement.PurchaseOrderStatusRequest;
import com.eps.service.procurement.PurchaseOrderService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/purchase-orders")
@RequiredArgsConstructor
public class PurchaseOrderController {

    private final PurchaseOrderService service;

    @PostMapping
    public ResponseEntity<PurchaseOrderDto> create(@RequestBody PurchaseOrderDto dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(dto));
    }

    @PutMapping("/{id}")
    public ResponseEntity<PurchaseOrderDto> update(@PathVariable Long id, @RequestBody PurchaseOrderDto dto) {
        return ResponseEntity.ok(service.update(id, dto));
    }

    @RequestMapping(value = "/{id}/status", method = {RequestMethod.PATCH, RequestMethod.POST})
    public ResponseEntity<PurchaseOrderDto> updateStatus(@PathVariable Long id,
                                                           @RequestBody PurchaseOrderStatusRequest request) {
        return ResponseEntity.ok(service.updateOrderStatusAndNotifySupplier(id, request));
    }

    @GetMapping("/{id}/status")
    public ResponseEntity<StatusResponse> getStatus(@PathVariable Long id) {
        return ResponseEntity.ok(new StatusResponse(service.getById(id).getStatus()));
    }

    @PostMapping("/by-number/{poNumber}/status")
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
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }
}
