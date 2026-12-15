package com.eps.controller.procurement;

import com.eps.dto.procurement.PurchaseRequisitionItemDto;
import com.eps.service.procurement.PurchaseRequisitionItemService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/purchase-requisition-items")
@RequiredArgsConstructor
public class PurchaseRequisitionItemController {

    private final PurchaseRequisitionItemService service;

    @PostMapping
    public ResponseEntity<PurchaseRequisitionItemDto> create(@RequestBody PurchaseRequisitionItemDto dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(dto));
    }

    @PutMapping("/{id}")
    public ResponseEntity<PurchaseRequisitionItemDto> update(@PathVariable Long id, @RequestBody PurchaseRequisitionItemDto dto) {
        return ResponseEntity.ok(service.update(id, dto));
    }

    @GetMapping("/{id}")
    public ResponseEntity<PurchaseRequisitionItemDto> getById(@PathVariable Long id) {
        return ResponseEntity.ok(service.getById(id));
    }

    @GetMapping
    public ResponseEntity<List<PurchaseRequisitionItemDto>> getAll() {
        return ResponseEntity.ok(service.getAll());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }
}
