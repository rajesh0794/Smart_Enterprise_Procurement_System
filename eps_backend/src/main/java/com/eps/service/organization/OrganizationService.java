package com.eps.service.organization;

import com.eps.dto.organization.OrganizationDto;

import java.util.List;

public interface OrganizationService {

    OrganizationDto create(OrganizationDto dto);

    OrganizationDto update(Long id, OrganizationDto dto);

    OrganizationDto getById(Long id);

    List<OrganizationDto> getAll();

    void delete(Long id);
}
