package com.eps.controller.procurement;

import com.eps.dto.procurement.ApprovalHierarchyDto;
import com.eps.service.procurement.ApprovalHierarchyService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/approval-hierarchies")
@RequiredArgsConstructor
public class ApprovalHierarchyController {

    private final ApprovalHierarchyService service;

    @PostMapping
    public ResponseEntity<ApprovalHierarchyDto> create(@RequestBody ApprovalHierarchyDto dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(dto));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApprovalHierarchyDto> update(@PathVariable Long id, @RequestBody ApprovalHierarchyDto dto) {
        return ResponseEntity.ok(service.update(id, dto));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApprovalHierarchyDto> getById(@PathVariable Long id) {
        return ResponseEntity.ok(service.getById(id));
    }

    @GetMapping
    public ResponseEntity<List<ApprovalHierarchyDto>> getAll() {
        return ResponseEntity.ok(service.getAll());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }
}
