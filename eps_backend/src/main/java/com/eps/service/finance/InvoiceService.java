package com.eps.service.finance;

import com.eps.dto.finance.InvoiceDto;

import java.util.List;

public interface InvoiceService {

    InvoiceDto create(InvoiceDto dto);

    InvoiceDto update(Long id, InvoiceDto dto);

    InvoiceDto getById(Long id);

    List<InvoiceDto> getAll();

    List<InvoiceDto> getInvoicesByUserId(Long userId);

    byte[] downloadInvoice(Long id);

    void delete(Long id);
}
