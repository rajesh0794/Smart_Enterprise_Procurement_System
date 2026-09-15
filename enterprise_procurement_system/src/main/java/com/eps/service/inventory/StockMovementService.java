package com.eps.service.inventory;

import com.eps.dto.inventory.StockMovementDto;

import java.util.List;

public interface StockMovementService {

    StockMovementDto create(StockMovementDto dto);

    StockMovementDto update(Long id, StockMovementDto dto);

    StockMovementDto getById(Long id);

    List<StockMovementDto> getAll();

    void delete(Long id);
}
