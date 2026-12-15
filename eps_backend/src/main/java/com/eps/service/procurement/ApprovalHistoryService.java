package com.eps.service.procurement;

import com.eps.dto.procurement.ApprovalHistoryDto;

import java.util.List;

public interface ApprovalHistoryService {

    ApprovalHistoryDto create(ApprovalHistoryDto dto);

    ApprovalHistoryDto update(Long id, ApprovalHistoryDto dto);

    ApprovalHistoryDto getById(Long id);

    List<ApprovalHistoryDto> getAll();

    void delete(Long id);
}
