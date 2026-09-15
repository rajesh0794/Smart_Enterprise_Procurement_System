package com.eps.service.organization;

import com.eps.dto.organization.PermissionDto;

import java.util.List;

public interface PermissionService {

    PermissionDto create(PermissionDto dto);

    PermissionDto update(Long id, PermissionDto dto);

    PermissionDto getById(Long id);

    List<PermissionDto> getAll();

    void delete(Long id);
}
