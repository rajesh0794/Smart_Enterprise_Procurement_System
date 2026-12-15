package com.eps.service.procurement;

import com.eps.dto.procurement.ApprovalRuleDto;

import java.util.List;

public interface ApprovalRuleService {
    ApprovalRuleDto create(ApprovalRuleDto dto);
    ApprovalRuleDto update(Long id, ApprovalRuleDto dto);
    ApprovalRuleDto getById(Long id);
    List<ApprovalRuleDto> getAll();
    void delete(Long id);
}
