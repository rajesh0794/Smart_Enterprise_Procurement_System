package com.eps.service.supplier;

import com.eps.dto.supplier.SupplierContactDto;

import java.util.List;

public interface SupplierContactService {

    SupplierContactDto create(SupplierContactDto dto);

    SupplierContactDto update(Long id, SupplierContactDto dto);

    SupplierContactDto getById(Long id);

    List<SupplierContactDto> getAll();

    void delete(Long id);
}
