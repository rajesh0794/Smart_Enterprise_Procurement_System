package com.eps.controller.procurement;

import com.eps.dto.procurement.ApprovalHistoryDto;
import com.eps.service.procurement.ApprovalHistoryService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/approval-histories")
@RequiredArgsConstructor
public class ApprovalHistoryController {

    private final ApprovalHistoryService service;

    @PostMapping
    public ResponseEntity<ApprovalHistoryDto> create(@RequestBody ApprovalHistoryDto dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(dto));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApprovalHistoryDto> update(@PathVariable Long id, @RequestBody ApprovalHistoryDto dto) {
        return ResponseEntity.ok(service.update(id, dto));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApprovalHistoryDto> getById(@PathVariable Long id) {
        return ResponseEntity.ok(service.getById(id));
    }

    @GetMapping
    public ResponseEntity<List<ApprovalHistoryDto>> getAll() {
        return ResponseEntity.ok(service.getAll());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }
}
