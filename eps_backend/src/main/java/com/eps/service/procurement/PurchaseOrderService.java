package com.eps.service.procurement;

import com.eps.dto.procurement.PurchaseOrderDto;
import com.eps.dto.procurement.PurchaseOrderStatusRequest;

import java.util.List;

public interface PurchaseOrderService {

    PurchaseOrderDto create(PurchaseOrderDto dto);

    PurchaseOrderDto update(Long id, PurchaseOrderDto dto);
    PurchaseOrderDto updateStatus(Long id, String status);
    PurchaseOrderDto updateStatusByPoNumber(String poNumber, String status);
    PurchaseOrderDto updateOrderStatusAndNotifySupplier(Long id, PurchaseOrderStatusRequest statusRequest);

    PurchaseOrderDto getById(Long id);
    PurchaseOrderDto getByPoNumber(String poNumber);

    List<PurchaseOrderDto> getAll();

    void delete(Long id);
}
