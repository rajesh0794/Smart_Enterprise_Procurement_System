package com.eps.controller.procurement;

import com.eps.dto.procurement.GoodsReceiptItemDto;
import com.eps.service.procurement.GoodsReceiptItemService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/goods-receipt-items")
@RequiredArgsConstructor
public class GoodsReceiptItemController {

    private final GoodsReceiptItemService service;

    @PostMapping
    public ResponseEntity<GoodsReceiptItemDto> create(@RequestBody GoodsReceiptItemDto dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(dto));
    }

    @PutMapping("/{id}")
    public ResponseEntity<GoodsReceiptItemDto> update(@PathVariable Long id, @RequestBody GoodsReceiptItemDto dto) {
        return ResponseEntity.ok(service.update(id, dto));
    }

    @GetMapping("/{id}")
    public ResponseEntity<GoodsReceiptItemDto> getById(@PathVariable Long id) {
        return ResponseEntity.ok(service.getById(id));
    }

    @GetMapping
    public ResponseEntity<List<GoodsReceiptItemDto>> getAll() {
        return ResponseEntity.ok(service.getAll());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }
}
