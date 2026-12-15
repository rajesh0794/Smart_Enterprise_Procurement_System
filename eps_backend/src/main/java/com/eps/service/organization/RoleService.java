package com.eps.service.organization;

import com.eps.dto.organization.RoleDto;

import java.util.List;

public interface RoleService {

    RoleDto create(RoleDto dto);

    RoleDto update(Long id, RoleDto dto);

    RoleDto getById(Long id);

    List<RoleDto> getAll();

    void delete(Long id);
}
