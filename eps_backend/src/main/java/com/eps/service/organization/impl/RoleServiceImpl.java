package com.eps.service.organization.impl;

import com.eps.dto.organization.RoleDto;
import com.eps.entity.organization.Role;
import com.eps.repository.organization.RoleRepository;
import com.eps.service.organization.RoleService;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class RoleServiceImpl implements RoleService {

    private final RoleRepository repository;


    @Override
    public RoleDto create(RoleDto dto) {
        Role entity = new Role();
        applyDtoToEntity(dto, entity);
        Role saved = repository.save(entity);
        return toDto(saved);
    }

    @Override
    public RoleDto update(Long id, RoleDto dto) {
        Role entity = repository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Role not found with id: " + id));
        applyDtoToEntity(dto, entity);
        Role saved = repository.save(entity);
        return toDto(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public RoleDto getById(Long id) {
        return repository.findById(id)
                .map(this::toDto)
                .orElseThrow(() -> new EntityNotFoundException("Role not found with id: " + id));
    }

    @Override
    @Transactional(readOnly = true)
    public List<RoleDto> getAll() {
        return repository.findAll().stream().map(this::toDto).collect(Collectors.toList());
    }

    @Override
    public void delete(Long id) {
        repository.deleteById(id);
    }

    private void applyDtoToEntity(RoleDto dto, Role entity) {
        entity.setRoleId(dto.getRoleId());
        entity.setRoleName(dto.getRoleName());
        entity.setDescription(dto.getDescription());
        entity.setCreatedAt(dto.getCreatedAt());
        entity.setUpdatedAt(dto.getUpdatedAt());
    }

    private RoleDto toDto(Role entity) {
        RoleDto dto = new RoleDto();
        dto.setRoleId(entity.getRoleId());
        dto.setRoleName(entity.getRoleName());
        dto.setDescription(entity.getDescription());
        dto.setCreatedAt(entity.getCreatedAt());
        dto.setUpdatedAt(entity.getUpdatedAt());
        return dto;
    }
}
