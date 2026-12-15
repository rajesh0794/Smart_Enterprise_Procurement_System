package com.eps.service.procurement;

import com.eps.dto.procurement.PurchaseRequisitionItemDto;

import java.util.List;

public interface PurchaseRequisitionItemService {

    PurchaseRequisitionItemDto create(PurchaseRequisitionItemDto dto);

    PurchaseRequisitionItemDto update(Long id, PurchaseRequisitionItemDto dto);

    PurchaseRequisitionItemDto getById(Long id);

    List<PurchaseRequisitionItemDto> getAll();

    void delete(Long id);
}
