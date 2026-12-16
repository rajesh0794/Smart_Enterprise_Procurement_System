package com.eps.service.organization.impl;

import com.eps.dto.organization.DepartmentDto;
import com.eps.entity.organization.Department;
import com.eps.repository.organization.DepartmentRepository;
import com.eps.service.organization.DepartmentService;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.eps.repository.organization.UserRepository;
import java.util.List;

import com.eps.repository.organization.OrganizationRepository;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class DepartmentServiceImpl implements DepartmentService {

    private final DepartmentRepository repository;
    private final OrganizationRepository organizationRepository;
    private final UserRepository managerRepository;

    @Override
    public DepartmentDto create(DepartmentDto dto) {
        Department entity = new Department();
        applyDtoToEntity(dto, entity);
        Department saved = repository.save(entity);
        return toDto(saved);
    }

    @Override
    public DepartmentDto update(Long id, DepartmentDto dto) {
        Department entity = repository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Department not found with id: " + id));
        applyDtoToEntity(dto, entity);
        Department saved = repository.save(entity);
        return toDto(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public DepartmentDto getById(Long id) {
        return repository.findById(id)
                .map(this::toDto)
                .orElseThrow(() -> new EntityNotFoundException("Department not found with id: " + id));
    }

    @Override
    @Transactional(readOnly = true)
    public List<DepartmentDto> getAll() {
        return repository.findAll().stream().map(this::toDto).collect(Collectors.toList());
    }

    @Override
    public void delete(Long id) {
        repository.deleteById(id);
    }

    private void applyDtoToEntity(DepartmentDto dto, Department entity) {
        if (dto.getOrganizationId() != null) {
            entity.setOrganization(organizationRepository.findById(dto.getOrganizationId())
                .orElseThrow(() -> new EntityNotFoundException("Organization not found with id: " + dto.getOrganizationId())));
        }
        entity.setDepartmentName(dto.getDepartmentName());
        entity.setDepartmentCode(dto.getDepartmentCode());
        entity.setCostCenter(dto.getCostCenter());
        if (dto.getManagerId() != null) {
            entity.setManager(managerRepository.findById(dto.getManagerId())
                .orElse(null));
        }
        entity.setDescription(dto.getDescription());
        if (dto.getStatus() != null) {
            entity.setStatus(dto.getStatus());
        }
    }

    private DepartmentDto toDto(Department entity) {
        DepartmentDto dto = new DepartmentDto();
        dto.setDepartmentId(entity.getDepartmentId());
        dto.setOrganizationId(entity.getOrganization() != null ? entity.getOrganization().getOrganizationId() : null);
        dto.setDepartmentName(entity.getDepartmentName());
        dto.setDepartmentCode(entity.getDepartmentCode());
        dto.setCostCenter(entity.getCostCenter());
        dto.setManagerId(entity.getManager() != null ? entity.getManager().getUserId() : null);
        dto.setDescription(entity.getDescription());
        dto.setStatus(entity.getStatus());
        dto.setCreatedAt(entity.getCreatedAt());
        dto.setUpdatedAt(entity.getUpdatedAt());
        return dto;
    }
}
