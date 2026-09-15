package com.eps.service.inventory;

import com.eps.dto.inventory.WarehouseDto;

import java.util.List;

public interface WarehouseService {

    WarehouseDto create(WarehouseDto dto);

    WarehouseDto update(Long id, WarehouseDto dto);

    WarehouseDto getById(Long id);

    List<WarehouseDto> getAll();

    void delete(Long id);
}
