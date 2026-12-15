package com.eps.service.inventory.impl;

import com.eps.dto.inventory.InventoryDto;
import com.eps.entity.inventory.Inventory;
import com.eps.repository.inventory.InventoryRepository;
import com.eps.service.inventory.InventoryService;
import com.eps.repository.catalog.ProductRepository;
import com.eps.repository.inventory.WarehouseRepository;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class InventoryServiceImpl implements InventoryService {

    private final InventoryRepository repository;
    private final WarehouseRepository warehouseRepository;
    private final ProductRepository productRepository;

    @Override
    public InventoryDto create(InventoryDto dto) {
        Inventory entity = new Inventory();
        applyDtoToEntity(dto, entity);
        Inventory saved = repository.save(entity);
        return toDto(saved);
    }

    @Override
    public InventoryDto update(Long id, InventoryDto dto) {
        Inventory entity = repository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Inventory not found with id: " + id));
        applyDtoToEntity(dto, entity);
        Inventory saved = repository.save(entity);
        return toDto(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public InventoryDto getById(Long id) {
        return repository.findById(id)
                .map(this::toDto)
                .orElseThrow(() -> new EntityNotFoundException("Inventory not found with id: " + id));
    }

    @Override
    @Transactional(readOnly = true)
    public List<InventoryDto> getAll() {
        return repository.findAll().stream().map(this::toDto).collect(Collectors.toList());
    }

    @Override
    public void delete(Long id) {
        repository.deleteById(id);
    }

    private void applyDtoToEntity(InventoryDto dto, Inventory entity) {
        entity.setInventoryId(dto.getInventoryId());
        if (dto.getWarehouseId() != null) {
            entity.setWarehouse(warehouseRepository.findById(dto.getWarehouseId())
                .orElseThrow(() -> new EntityNotFoundException("Warehouse not found with id: " + dto.getWarehouseId())));
        }
        if (dto.getProductId() != null) {
            entity.setProduct(productRepository.findById(dto.getProductId())
                .orElseThrow(() -> new EntityNotFoundException("Product not found with id: " + dto.getProductId())));
        }
        entity.setAvailableQuantity(dto.getAvailableQuantity());
        entity.setReservedQuantity(dto.getReservedQuantity());
        entity.setDamagedQuantity(dto.getDamagedQuantity());
        entity.setReorderLevel(dto.getReorderLevel());
        entity.setLastStockUpdate(dto.getLastStockUpdate());
        entity.setCreatedAt(dto.getCreatedAt());
        entity.setUpdatedAt(dto.getUpdatedAt());
    }

    private InventoryDto toDto(Inventory entity) {
        InventoryDto dto = new InventoryDto();
        dto.setInventoryId(entity.getInventoryId());
        dto.setWarehouseId(entity.getWarehouse() != null ? entity.getWarehouse().getWarehouseId() : null);
        dto.setProductId(entity.getProduct() != null ? entity.getProduct().getProductId() : null);
        dto.setAvailableQuantity(entity.getAvailableQuantity());
        dto.setReservedQuantity(entity.getReservedQuantity());
        dto.setDamagedQuantity(entity.getDamagedQuantity());
        dto.setReorderLevel(entity.getReorderLevel());
        dto.setLastStockUpdate(entity.getLastStockUpdate());
        dto.setCreatedAt(entity.getCreatedAt());
        dto.setUpdatedAt(entity.getUpdatedAt());
        return dto;
    }
}
