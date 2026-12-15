package com.eps.service.supplier.impl;

import com.eps.dto.supplier.SupplierContactDto;
import com.eps.entity.supplier.SupplierContact;
import com.eps.repository.supplier.SupplierContactRepository;
import com.eps.service.supplier.SupplierContactService;
import com.eps.repository.supplier.SupplierRepository;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class SupplierContactServiceImpl implements SupplierContactService {

    private final SupplierContactRepository repository;
    private final SupplierRepository supplierRepository;

    @Override
    public SupplierContactDto create(SupplierContactDto dto) {
        SupplierContact entity = new SupplierContact();
        applyDtoToEntity(dto, entity);
        SupplierContact saved = repository.save(entity);
        return toDto(saved);
    }

    @Override
    public SupplierContactDto update(Long id, SupplierContactDto dto) {
        SupplierContact entity = repository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("SupplierContact not found with id: " + id));
        applyDtoToEntity(dto, entity);
        SupplierContact saved = repository.save(entity);
        return toDto(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public SupplierContactDto getById(Long id) {
        return repository.findById(id)
                .map(this::toDto)
                .orElseThrow(() -> new EntityNotFoundException("SupplierContact not found with id: " + id));
    }

    @Override
    @Transactional(readOnly = true)
    public List<SupplierContactDto> getAll() {
        return repository.findAll().stream().map(this::toDto).collect(Collectors.toList());
    }

    @Override
    public void delete(Long id) {
        repository.deleteById(id);
    }

    private void applyDtoToEntity(SupplierContactDto dto, SupplierContact entity) {
        entity.setContactId(dto.getContactId());
        if (dto.getSupplierId() != null) {
            entity.setSupplier(supplierRepository.findById(dto.getSupplierId())
                .orElseThrow(() -> new EntityNotFoundException("Supplier not found with id: " + dto.getSupplierId())));
        }
        entity.setContactName(dto.getContactName());
        entity.setDesignation(dto.getDesignation());
        entity.setEmail(dto.getEmail());
        entity.setPhone(dto.getPhone());
        entity.setMobile(dto.getMobile());
        entity.setIsPrimary(dto.getIsPrimary());
        entity.setCreatedAt(dto.getCreatedAt());
    }

    private SupplierContactDto toDto(SupplierContact entity) {
        SupplierContactDto dto = new SupplierContactDto();
        dto.setContactId(entity.getContactId());
        dto.setSupplierId(entity.getSupplier() != null ? entity.getSupplier().getSupplierId() : null);
        dto.setContactName(entity.getContactName());
        dto.setDesignation(entity.getDesignation());
        dto.setEmail(entity.getEmail());
        dto.setPhone(entity.getPhone());
        dto.setMobile(entity.getMobile());
        dto.setIsPrimary(entity.getIsPrimary());
        dto.setCreatedAt(entity.getCreatedAt());
        return dto;
    }
}
