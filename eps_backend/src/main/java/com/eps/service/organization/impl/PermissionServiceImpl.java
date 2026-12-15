package com.eps.service.organization.impl;

import com.eps.dto.organization.PermissionDto;
import com.eps.entity.organization.Permission;
import com.eps.repository.organization.PermissionRepository;
import com.eps.service.organization.PermissionService;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class PermissionServiceImpl implements PermissionService {

    private final PermissionRepository repository;


    @Override
    public PermissionDto create(PermissionDto dto) {
        Permission entity = new Permission();
        applyDtoToEntity(dto, entity);
        Permission saved = repository.save(entity);
        return toDto(saved);
    }

    @Override
    public PermissionDto update(Long id, PermissionDto dto) {
        Permission entity = repository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Permission not found with id: " + id));
        applyDtoToEntity(dto, entity);
        Permission saved = repository.save(entity);
        return toDto(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public PermissionDto getById(Long id) {
        return repository.findById(id)
                .map(this::toDto)
                .orElseThrow(() -> new EntityNotFoundException("Permission not found with id: " + id));
    }

    @Override
    @Transactional(readOnly = true)
    public List<PermissionDto> getAll() {
        return repository.findAll().stream().map(this::toDto).collect(Collectors.toList());
    }

    @Override
    public void delete(Long id) {
        repository.deleteById(id);
    }

    private void applyDtoToEntity(PermissionDto dto, Permission entity) {
        entity.setPermissionId(dto.getPermissionId());
        entity.setPermissionName(dto.getPermissionName());
        entity.setModule(dto.getModule());
        entity.setDescription(dto.getDescription());
        entity.setCreatedAt(dto.getCreatedAt());
        entity.setUpdatedAt(dto.getUpdatedAt());
    }

    private PermissionDto toDto(Permission entity) {
        PermissionDto dto = new PermissionDto();
        dto.setPermissionId(entity.getPermissionId());
        dto.setPermissionName(entity.getPermissionName());
        dto.setModule(entity.getModule());
        dto.setDescription(entity.getDescription());
        dto.setCreatedAt(entity.getCreatedAt());
        dto.setUpdatedAt(entity.getUpdatedAt());
        return dto;
    }
}
