package com.eps.service.supplier;

import com.eps.dto.supplier.SupplierDto;

import java.util.List;

public interface SupplierService {

    SupplierDto create(SupplierDto dto);

    SupplierDto update(Long id, SupplierDto dto);

    SupplierDto getById(Long id);

    List<SupplierDto> getAll();

    void delete(Long id);
}
