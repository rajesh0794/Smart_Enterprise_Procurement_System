package com.eps.service.procurement.impl;

import com.eps.dto.procurement.ApprovalRuleDto;
import com.eps.entity.procurement.ApprovalRule;
import com.eps.repository.organization.DepartmentRepository;
import com.eps.repository.procurement.ApprovalRuleRepository;
import com.eps.service.procurement.ApprovalRuleService;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class ApprovalRuleServiceImpl implements ApprovalRuleService {

    private final ApprovalRuleRepository repository;
    private final DepartmentRepository departmentRepository;

    @Override
    public ApprovalRuleDto create(ApprovalRuleDto dto) {
        ApprovalRule entity = new ApprovalRule();
        applyDtoToEntity(dto, entity);
        ApprovalRule saved = repository.save(entity);
        return toDto(saved);
    }

    @Override
    public ApprovalRuleDto update(Long id, ApprovalRuleDto dto) {
        ApprovalRule entity = repository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("ApprovalRule not found with id: " + id));
        applyDtoToEntity(dto, entity);
        ApprovalRule saved = repository.save(entity);
        return toDto(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public ApprovalRuleDto getById(Long id) {
        return repository.findById(id)
                .map(this::toDto)
                .orElseThrow(() -> new EntityNotFoundException("ApprovalRule not found with id: " + id));
    }

    @Override
    @Transactional(readOnly = true)
    public List<ApprovalRuleDto> getAll() {
        return repository.findAll().stream().map(this::toDto).collect(Collectors.toList());
    }

    @Override
    public void delete(Long id) {
        repository.deleteById(id);
    }

    private void applyDtoToEntity(ApprovalRuleDto dto, ApprovalRule entity) {
        entity.setApprovalRuleId(dto.getApprovalRuleId());
        entity.setRuleName(dto.getRuleName());
        entity.setRuleType(dto.getRuleType());
        if (dto.getDepartmentId() != null) {
            entity.setDepartment(departmentRepository.findById(dto.getDepartmentId())
                    .orElseThrow(() -> new EntityNotFoundException("Department not found with id: " + dto.getDepartmentId())));
        }
        entity.setMinimumAmount(dto.getMinimumAmount());
        entity.setMaximumAmount(dto.getMaximumAmount());
        entity.setRequiredApprovalLevel(dto.getRequiredApprovalLevel());
        entity.setStatus(dto.getStatus());
        entity.setCreatedAt(dto.getCreatedAt());
        entity.setUpdatedAt(dto.getUpdatedAt());
    }

    private ApprovalRuleDto toDto(ApprovalRule entity) {
        ApprovalRuleDto dto = new ApprovalRuleDto();
        dto.setApprovalRuleId(entity.getApprovalRuleId());
        dto.setRuleName(entity.getRuleName());
        dto.setRuleType(entity.getRuleType());
        dto.setDepartmentId(entity.getDepartment() != null ? entity.getDepartment().getDepartmentId() : null);
        dto.setMinimumAmount(entity.getMinimumAmount());
        dto.setMaximumAmount(entity.getMaximumAmount());
        dto.setRequiredApprovalLevel(entity.getRequiredApprovalLevel());
        dto.setStatus(entity.getStatus());
        dto.setCreatedAt(entity.getCreatedAt());
        dto.setUpdatedAt(entity.getUpdatedAt());
        return dto;
    }
}
