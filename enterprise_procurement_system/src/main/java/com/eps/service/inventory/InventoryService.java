package com.eps.service.inventory;

import com.eps.dto.inventory.InventoryDto;

import java.util.List;

public interface InventoryService {

    InventoryDto create(InventoryDto dto);

    InventoryDto update(Long id, InventoryDto dto);

    InventoryDto getById(Long id);

    List<InventoryDto> getAll();

    void delete(Long id);
}
