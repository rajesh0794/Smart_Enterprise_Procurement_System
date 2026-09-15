package com.eps.service.procurement;

import com.eps.dto.procurement.GoodsReceiptNoteDto;

import java.util.List;

public interface GoodsReceiptNoteService {

    GoodsReceiptNoteDto create(GoodsReceiptNoteDto dto);

    GoodsReceiptNoteDto update(Long id, GoodsReceiptNoteDto dto);

    GoodsReceiptNoteDto getById(Long id);

    List<GoodsReceiptNoteDto> getAll();

    void delete(Long id);
}
