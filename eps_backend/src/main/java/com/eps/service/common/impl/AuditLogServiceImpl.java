package com.eps.service.common.impl;

import com.eps.dto.common.AuditLogDto;
import com.eps.entity.common.AuditLog;
import com.eps.repository.common.AuditLogRepository;
import com.eps.service.common.AuditLogService;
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
public class AuditLogServiceImpl implements AuditLogService {

    private final AuditLogRepository repository;
    private final UserRepository performedByRepository;

    @Override
    public AuditLogDto create(AuditLogDto dto) {
        AuditLog entity = new AuditLog();
        applyDtoToEntity(dto, entity);
        AuditLog saved = repository.save(entity);
        return toDto(saved);
    }

    @Override
    public AuditLogDto update(Long id, AuditLogDto dto) {
        AuditLog entity = repository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("AuditLog not found with id: " + id));
        applyDtoToEntity(dto, entity);
        AuditLog saved = repository.save(entity);
        return toDto(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public AuditLogDto getById(Long id) {
        return repository.findById(id)
                .map(this::toDto)
                .orElseThrow(() -> new EntityNotFoundException("AuditLog not found with id: " + id));
    }

    @Override
    @Transactional(readOnly = true)
    public List<AuditLogDto> getAll() {
        return repository.findAll().stream().map(this::toDto).collect(Collectors.toList());
    }

    @Override
    public void delete(Long id) {
        repository.deleteById(id);
    }

    private void applyDtoToEntity(AuditLogDto dto, AuditLog entity) {
        entity.setAuditId(dto.getAuditId());
        entity.setTableName(dto.getTableName());
        entity.setRecordId(dto.getRecordId());
        entity.setAction(dto.getAction());
        if (dto.getPerformedById() != null) {
            entity.setPerformedBy(performedByRepository.findById(dto.getPerformedById())
                .orElseThrow(() -> new EntityNotFoundException("User not found with id: " + dto.getPerformedById())));
        }
        entity.setOldValue(dto.getOldValue());
        entity.setNewValue(dto.getNewValue());
        entity.setPerformedAt(dto.getPerformedAt());
    }

    private AuditLogDto toDto(AuditLog entity) {
        AuditLogDto dto = new AuditLogDto();
        dto.setAuditId(entity.getAuditId());
        dto.setTableName(entity.getTableName());
        dto.setRecordId(entity.getRecordId());
        dto.setAction(entity.getAction());
        dto.setPerformedById(entity.getPerformedBy() != null ? entity.getPerformedBy().getUserId() : null);
        dto.setOldValue(entity.getOldValue());
        dto.setNewValue(entity.getNewValue());
        dto.setPerformedAt(entity.getPerformedAt());
        return dto;
    }
}
