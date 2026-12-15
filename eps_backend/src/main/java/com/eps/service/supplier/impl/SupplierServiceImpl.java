package com.eps.service.supplier.impl;

import com.eps.dto.supplier.SupplierDto;
import com.eps.entity.supplier.Supplier;
import com.eps.repository.supplier.SupplierRepository;
import com.eps.service.common.NotificationService;
import com.eps.service.supplier.SupplierService;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class SupplierServiceImpl implements SupplierService {

    private final SupplierRepository repository;
    private final NotificationService notificationService;

    @Override
    public SupplierDto create(SupplierDto dto) {
        Supplier entity = new Supplier();
        applyDtoToEntity(dto, entity);
        Supplier saved = repository.save(entity);
        if (saved.getEmail() != null && !saved.getEmail().isBlank()) {
            notificationService.sendSupplierRegistrationEmailAsync(saved);
        }
        return toDto(saved);
    }

    @Override
    public SupplierDto update(Long id, SupplierDto dto) {
        Supplier entity = repository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Supplier not found with id: " + id));
        applyDtoToEntity(dto, entity);
        Supplier saved = repository.save(entity);
        return toDto(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public SupplierDto getById(Long id) {
        return repository.findById(id)
                .map(this::toDto)
                .orElseThrow(() -> new EntityNotFoundException("Supplier not found with id: " + id));
    }

    @Override
    @Transactional(readOnly = true)
    public List<SupplierDto> getAll() {
        return repository.findAll().stream().map(this::toDto).collect(Collectors.toList());
    }

    @Override
    public void delete(Long id) {
        repository.deleteById(id);
    }

    private void applyDtoToEntity(SupplierDto dto, Supplier entity) {
        entity.setSupplierId(dto.getSupplierId());
        entity.setSupplierName(dto.getSupplierName());
        entity.setSupplierCode(dto.getSupplierCode());
        entity.setEmail(dto.getEmail());
        if (dto.getPassword() != null && !dto.getPassword().isBlank()) {
            entity.setPassword(dto.getPassword());
        }
        entity.setPhone(dto.getPhone());
        entity.setGstNumber(dto.getGstNumber());
        entity.setTaxNumber(dto.getTaxNumber());
        entity.setAddress(dto.getAddress());
        entity.setCity(dto.getCity());
        entity.setState(dto.getState());
        entity.setCountry(dto.getCountry());
        entity.setPostalCode(dto.getPostalCode());
        entity.setRating(dto.getRating());
        entity.setStatus(dto.getStatus());
        entity.setCreatedAt(dto.getCreatedAt());
        entity.setUpdatedAt(dto.getUpdatedAt());
    }

    private SupplierDto toDto(Supplier entity) {
        SupplierDto dto = new SupplierDto();
        dto.setSupplierId(entity.getSupplierId());
        dto.setSupplierName(entity.getSupplierName());
        dto.setSupplierCode(entity.getSupplierCode());
        dto.setEmail(entity.getEmail());
        dto.setPhone(entity.getPhone());
        dto.setGstNumber(entity.getGstNumber());
        dto.setTaxNumber(entity.getTaxNumber());
        dto.setAddress(entity.getAddress());
        dto.setCity(entity.getCity());
        dto.setState(entity.getState());
        dto.setCountry(entity.getCountry());
        dto.setPostalCode(entity.getPostalCode());
        dto.setRating(entity.getRating());
        dto.setStatus(entity.getStatus());
        dto.setCreatedAt(entity.getCreatedAt());
        dto.setUpdatedAt(entity.getUpdatedAt());
        return dto;
    }
}
