package com.eps.service.procurement;

import com.eps.dto.procurement.PurchaseOrderDto;
import com.eps.dto.procurement.PurchaseOrderStatusRequest;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public interface PurchaseOrderService {

    PurchaseOrderDto create(PurchaseOrderDto dto);

    PurchaseOrderDto update(Long id, PurchaseOrderDto dto);
    PurchaseOrderDto updateStatus(Long id, String status);
    PurchaseOrderDto updateStatusByPoNumber(String poNumber, String status);
    PurchaseOrderDto updateOrderStatusAndNotifySupplier(Long id, PurchaseOrderStatusRequest statusRequest);

    PurchaseOrderDto convertFromRequisition(Long requisitionId, Long supplierId, String paymentTerms, LocalDate expectedDeliveryDate);
    PurchaseOrderDto convertFromRequisition(Long requisitionId, Long supplierId, String paymentTerms, LocalDate expectedDeliveryDate, BigDecimal unitPriceOverride);

    PurchaseOrderDto recordSupplierResponse(Long poId, String action, LocalDate proposedDeliveryDate, String note);

    PurchaseOrderDto getById(Long id);
    PurchaseOrderDto getByPoNumber(String poNumber);

    List<PurchaseOrderDto> getAll();

    void delete(Long id);
}
