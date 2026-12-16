package com.eps.service.finance.impl;

import com.eps.dto.finance.BudgetDto;
import com.eps.entity.finance.Budget;
import com.eps.repository.finance.BudgetRepository;
import com.eps.service.finance.BudgetService;
import com.eps.repository.organization.DepartmentRepository;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class BudgetServiceImpl implements BudgetService {

    private final BudgetRepository repository;
    private final DepartmentRepository departmentRepository;

    @Override
    public BudgetDto create(BudgetDto dto) {
        Budget entity = new Budget();
        applyDtoToEntity(dto, entity);
        Budget saved = repository.save(entity);
        return toDto(saved);
    }

    @Override
    public BudgetDto update(Long id, BudgetDto dto) {
        Budget entity = repository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Budget not found with id: " + id));
        applyDtoToEntity(dto, entity);
        Budget saved = repository.save(entity);
        return toDto(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public BudgetDto getById(Long id) {
        return repository.findById(id)
                .map(this::toDto)
                .orElseThrow(() -> new EntityNotFoundException("Budget not found with id: " + id));
    }

    @Override
    @Transactional(readOnly = true)
    public List<BudgetDto> getAll() {
        return repository.findAll().stream().map(this::toDto).collect(Collectors.toList());
    }

    @Override
    public void delete(Long id) {
        repository.deleteById(id);
    }

    private void applyDtoToEntity(BudgetDto dto, Budget entity) {
        entity.setBudgetId(dto.getBudgetId());
        if (dto.getDepartmentId() != null) {
            entity.setDepartment(departmentRepository.findById(dto.getDepartmentId())
                .orElseThrow(() -> new EntityNotFoundException("Department not found with id: " + dto.getDepartmentId())));
        }
        entity.setFiscalYear(dto.getFiscalYear());
        if (dto.getQuarter() != null) {
            entity.setQuarter(dto.getQuarter());
        }
        entity.setAllocatedAmount(dto.getAllocatedAmount());
        entity.setUtilizedAmount(dto.getUtilizedAmount());
        entity.setStartDate(dto.getStartDate());
        entity.setEndDate(dto.getEndDate());
        if (dto.getStatus() != null) {
            entity.setStatus(dto.getStatus());
        }
    }

    private BudgetDto toDto(Budget entity) {
        BudgetDto dto = new BudgetDto();
        dto.setBudgetId(entity.getBudgetId());
        dto.setDepartmentId(entity.getDepartment() != null ? entity.getDepartment().getDepartmentId() : null);
        dto.setFiscalYear(entity.getFiscalYear());
        dto.setQuarter(entity.getQuarter());
        dto.setAllocatedAmount(entity.getAllocatedAmount());
        dto.setUtilizedAmount(entity.getUtilizedAmount());
        dto.setStartDate(entity.getStartDate());
        dto.setEndDate(entity.getEndDate());
        dto.setStatus(entity.getStatus());
        dto.setCreatedAt(entity.getCreatedAt());
        dto.setUpdatedAt(entity.getUpdatedAt());
        return dto;
    }
}
