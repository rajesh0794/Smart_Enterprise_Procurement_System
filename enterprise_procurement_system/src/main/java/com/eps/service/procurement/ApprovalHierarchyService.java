package com.eps.service.procurement;

import com.eps.dto.procurement.ApprovalHierarchyDto;

import java.util.List;

public interface ApprovalHierarchyService {

    ApprovalHierarchyDto create(ApprovalHierarchyDto dto);

    ApprovalHierarchyDto update(Long id, ApprovalHierarchyDto dto);

    ApprovalHierarchyDto getById(Long id);

    List<ApprovalHierarchyDto> getAll();

    void delete(Long id);
}
