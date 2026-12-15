package com.eps.service.finance;

import com.eps.dto.finance.InvoiceItemDto;

import java.util.List;

public interface InvoiceItemService {

    InvoiceItemDto create(InvoiceItemDto dto);

    InvoiceItemDto update(Long id, InvoiceItemDto dto);

    InvoiceItemDto getById(Long id);

    List<InvoiceItemDto> getAll();

    void delete(Long id);
}
