package com.eps.service.procurement.impl;

import com.eps.dto.procurement.ApprovalHierarchyDto;
import com.eps.entity.procurement.ApprovalHierarchy;
import com.eps.repository.procurement.ApprovalHierarchyRepository;
import com.eps.service.procurement.ApprovalHierarchyService;
import com.eps.repository.organization.DepartmentRepository;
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
public class ApprovalHierarchyServiceImpl implements ApprovalHierarchyService {

    private final ApprovalHierarchyRepository repository;
    private final DepartmentRepository departmentRepository;
    private final UserRepository approverRepository;

    @Override
    public ApprovalHierarchyDto create(ApprovalHierarchyDto dto) {
        ApprovalHierarchy entity = new ApprovalHierarchy();
        applyDtoToEntity(dto, entity);
        ApprovalHierarchy saved = repository.save(entity);
        return toDto(saved);
    }

    @Override
    public ApprovalHierarchyDto update(Long id, ApprovalHierarchyDto dto) {
        ApprovalHierarchy entity = repository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("ApprovalHierarchy not found with id: " + id));
        applyDtoToEntity(dto, entity);
        ApprovalHierarchy saved = repository.save(entity);
        return toDto(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public ApprovalHierarchyDto getById(Long id) {
        return repository.findById(id)
                .map(this::toDto)
                .orElseThrow(() -> new EntityNotFoundException("ApprovalHierarchy not found with id: " + id));
    }

    @Override
    @Transactional(readOnly = true)
    public List<ApprovalHierarchyDto> getAll() {
        return repository.findAll().stream().map(this::toDto).collect(Collectors.toList());
    }

    @Override
    public void delete(Long id) {
        repository.deleteById(id);
    }

    private void applyDtoToEntity(ApprovalHierarchyDto dto, ApprovalHierarchy entity) {
        entity.setApprovalHierarchyId(dto.getApprovalHierarchyId());
        if (dto.getDepartmentId() != null) {
            entity.setDepartment(departmentRepository.findById(dto.getDepartmentId())
                .orElseThrow(() -> new EntityNotFoundException("Department not found with id: " + dto.getDepartmentId())));
        }
        entity.setApprovalLevel(dto.getApprovalLevel());
        if (dto.getApproverId() != null) {
            entity.setApprover(approverRepository.findById(dto.getApproverId())
                .orElseThrow(() -> new EntityNotFoundException("User not found with id: " + dto.getApproverId())));
        }
        entity.setMinimumAmount(dto.getMinimumAmount());
        entity.setMaximumAmount(dto.getMaximumAmount());
        entity.setCreatedAt(dto.getCreatedAt());
    }

    private ApprovalHierarchyDto toDto(ApprovalHierarchy entity) {
        ApprovalHierarchyDto dto = new ApprovalHierarchyDto();
        dto.setApprovalHierarchyId(entity.getApprovalHierarchyId());
        dto.setDepartmentId(entity.getDepartment() != null ? entity.getDepartment().getDepartmentId() : null);
        dto.setApprovalLevel(entity.getApprovalLevel());
        dto.setApproverId(entity.getApprover() != null ? entity.getApprover().getUserId() : null);
        dto.setMinimumAmount(entity.getMinimumAmount());
        dto.setMaximumAmount(entity.getMaximumAmount());
        dto.setCreatedAt(entity.getCreatedAt());
        return dto;
    }
}
