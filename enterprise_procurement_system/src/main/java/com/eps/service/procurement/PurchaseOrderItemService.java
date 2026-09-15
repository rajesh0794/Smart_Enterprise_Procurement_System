package com.eps.service.procurement;

import com.eps.dto.procurement.PurchaseOrderItemDto;

import java.util.List;

public interface PurchaseOrderItemService {

    PurchaseOrderItemDto create(PurchaseOrderItemDto dto);

    PurchaseOrderItemDto update(Long id, PurchaseOrderItemDto dto);

    PurchaseOrderItemDto getById(Long id);

    List<PurchaseOrderItemDto> getAll();

    void delete(Long id);
}
