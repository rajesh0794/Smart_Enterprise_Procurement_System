package com.eps.service.common;

import com.eps.dto.common.AuditLogDto;

import java.util.List;

public interface AuditLogService {

    AuditLogDto create(AuditLogDto dto);

    AuditLogDto update(Long id, AuditLogDto dto);

    AuditLogDto getById(Long id);

    List<AuditLogDto> getAll();

    void delete(Long id);
}
