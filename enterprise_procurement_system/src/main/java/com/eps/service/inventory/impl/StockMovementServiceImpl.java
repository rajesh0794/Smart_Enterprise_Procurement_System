package com.eps.service.inventory.impl;

import com.eps.dto.inventory.StockMovementDto;
import com.eps.entity.inventory.StockMovement;
import com.eps.repository.inventory.StockMovementRepository;
import com.eps.service.inventory.StockMovementService;
import com.eps.repository.catalog.ProductRepository;
import com.eps.repository.inventory.WarehouseRepository;
import jakarta.persistence.EntityNotFoundException;

import com.eps.repository.organization.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class StockMovementServiceImpl implements StockMovementService {

    private final StockMovementRepository repository;
    private final WarehouseRepository warehouseRepository;
    private final ProductRepository productRepository;
    private final UserRepository performedByRepository;

    @Override
    public StockMovementDto create(StockMovementDto dto) {
        StockMovement entity = new StockMovement();
        applyDtoToEntity(dto, entity);
        StockMovement saved = repository.save(entity);
        return toDto(saved);
    }

    @Override
    public StockMovementDto update(Long id, StockMovementDto dto) {
        StockMovement entity = repository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("StockMovement not found with id: " + id));
        applyDtoToEntity(dto, entity);
        StockMovement saved = repository.save(entity);
        return toDto(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public StockMovementDto getById(Long id) {
        return repository.findById(id)
                .map(this::toDto)
                .orElseThrow(() -> new EntityNotFoundException("StockMovement not found with id: " + id));
    }

    @Override
    @Transactional(readOnly = true)
    public List<StockMovementDto> getAll() {
        return repository.findAll().stream().map(this::toDto).collect(Collectors.toList());
    }

    @Override
    public void delete(Long id) {
        repository.deleteById(id);
    }

    private void applyDtoToEntity(StockMovementDto dto, StockMovement entity) {
        entity.setMovementId(dto.getMovementId());
        if (dto.getWarehouseId() != null) {
            entity.setWarehouse(warehouseRepository.findById(dto.getWarehouseId())
                .orElseThrow(() -> new EntityNotFoundException("Warehouse not found with id: " + dto.getWarehouseId())));
        }
        if (dto.getProductId() != null) {
            entity.setProduct(productRepository.findById(dto.getProductId())
                .orElseThrow(() -> new EntityNotFoundException("Product not found with id: " + dto.getProductId())));
        }
        entity.setMovementType(dto.getMovementType() != null ? StockMovement.MovementType.valueOf(dto.getMovementType()) : null);
        entity.setQuantity(dto.getQuantity());
        entity.setReferenceType(dto.getReferenceType());
        entity.setReferenceId(dto.getReferenceId());
        if (dto.getPerformedById() != null) {
            entity.setPerformedBy(performedByRepository.findById(dto.getPerformedById())
                .orElseThrow(() -> new EntityNotFoundException("User not found with id: " + dto.getPerformedById())));
        }
        entity.setMovementDate(dto.getMovementDate());
    }

    private StockMovementDto toDto(StockMovement entity) {
        StockMovementDto dto = new StockMovementDto();
        dto.setMovementId(entity.getMovementId());
        dto.setWarehouseId(entity.getWarehouse() != null ? entity.getWarehouse().getWarehouseId() : null);
        dto.setProductId(entity.getProduct() != null ? entity.getProduct().getProductId() : null);
        dto.setMovementType(entity.getMovementType() != null ? entity.getMovementType().name() : null);
        dto.setQuantity(entity.getQuantity());
        dto.setReferenceType(entity.getReferenceType());
        dto.setReferenceId(entity.getReferenceId());
        dto.setPerformedById(entity.getPerformedBy() != null ? entity.getPerformedBy().getUserId() : null);
        dto.setMovementDate(entity.getMovementDate());
        return dto;
    }
}
