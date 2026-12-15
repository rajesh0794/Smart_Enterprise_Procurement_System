package com.eps.service.procurement;

import com.eps.dto.procurement.GoodsReceiptItemDto;

import java.util.List;

public interface GoodsReceiptItemService {

    GoodsReceiptItemDto create(GoodsReceiptItemDto dto);

    GoodsReceiptItemDto update(Long id, GoodsReceiptItemDto dto);

    GoodsReceiptItemDto getById(Long id);

    List<GoodsReceiptItemDto> getAll();

    void delete(Long id);
}
