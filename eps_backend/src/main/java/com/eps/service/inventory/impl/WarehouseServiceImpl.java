package com.eps.service.inventory.impl;

import com.eps.dto.inventory.WarehouseDto;
import com.eps.entity.inventory.Warehouse;
import com.eps.repository.inventory.WarehouseRepository;
import com.eps.service.inventory.WarehouseService;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.eps.repository.organization.UserRepository;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class WarehouseServiceImpl implements WarehouseService {

    private final WarehouseRepository repository;
    private final UserRepository managerRepository;

    @Override
    public WarehouseDto create(WarehouseDto dto) {
        Warehouse entity = new Warehouse();
        applyDtoToEntity(dto, entity);
        Warehouse saved = repository.save(entity);
        return toDto(saved);
    }

    @Override
    public WarehouseDto update(Long id, WarehouseDto dto) {
        Warehouse entity = repository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Warehouse not found with id: " + id));
        applyDtoToEntity(dto, entity);
        Warehouse saved = repository.save(entity);
        return toDto(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public WarehouseDto getById(Long id) {
        return repository.findById(id)
                .map(this::toDto)
                .orElseThrow(() -> new EntityNotFoundException("Warehouse not found with id: " + id));
    }

    @Override
    @Transactional(readOnly = true)
    public List<WarehouseDto> getAll() {
        return repository.findAll().stream().map(this::toDto).collect(Collectors.toList());
    }

    @Override
    public void delete(Long id) {
        repository.deleteById(id);
    }

    private void applyDtoToEntity(WarehouseDto dto, Warehouse entity) {
        entity.setWarehouseId(dto.getWarehouseId());
        entity.setWarehouseName(dto.getWarehouseName());
        entity.setWarehouseCode(dto.getWarehouseCode());
        entity.setLocation(dto.getLocation());
        if (dto.getManagerId() != null) {
            entity.setManager(managerRepository.findById(dto.getManagerId())
                .orElseThrow(() -> new EntityNotFoundException("User not found with id: " + dto.getManagerId())));
        }
        entity.setPhone(dto.getPhone());
        entity.setStatus(dto.getStatus());
        entity.setCreatedAt(dto.getCreatedAt());
        entity.setUpdatedAt(dto.getUpdatedAt());
    }

    private WarehouseDto toDto(Warehouse entity) {
        WarehouseDto dto = new WarehouseDto();
        dto.setWarehouseId(entity.getWarehouseId());
        dto.setWarehouseName(entity.getWarehouseName());
        dto.setWarehouseCode(entity.getWarehouseCode());
        dto.setLocation(entity.getLocation());
        dto.setManagerId(entity.getManager() != null ? entity.getManager().getUserId() : null);
        dto.setPhone(entity.getPhone());
        dto.setStatus(entity.getStatus());
        dto.setCreatedAt(entity.getCreatedAt());
        dto.setUpdatedAt(entity.getUpdatedAt());
        return dto;
    }
}
