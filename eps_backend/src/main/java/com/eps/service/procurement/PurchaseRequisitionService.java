package com.eps.service.procurement;

import com.eps.dto.procurement.PurchaseRequisitionDto;
import com.eps.dto.procurement.PurchaseRequisitionStatusRequest;

import java.util.List;

public interface PurchaseRequisitionService {

    PurchaseRequisitionDto create(PurchaseRequisitionDto dto);

    PurchaseRequisitionDto update(Long id, PurchaseRequisitionDto dto);

    PurchaseRequisitionDto getById(Long id);

    List<PurchaseRequisitionDto> getAll();

    List<PurchaseRequisitionDto> getByRequester(Long userId);

    PurchaseRequisitionDto updateStatus(Long id, PurchaseRequisitionStatusRequest request);

    void delete(Long id);
}
