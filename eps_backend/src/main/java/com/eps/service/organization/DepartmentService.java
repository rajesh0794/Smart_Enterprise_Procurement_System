package com.eps.service.organization;

import com.eps.dto.organization.DepartmentDto;

import java.util.List;

public interface DepartmentService {

    DepartmentDto create(DepartmentDto dto);

    DepartmentDto update(Long id, DepartmentDto dto);

    DepartmentDto getById(Long id);

    List<DepartmentDto> getAll();

    void delete(Long id);
}
