package com.eps.service.finance;

import com.eps.dto.finance.BudgetDto;

import java.util.List;

public interface BudgetService {

    BudgetDto create(BudgetDto dto);

    BudgetDto update(Long id, BudgetDto dto);

    BudgetDto getById(Long id);

    List<BudgetDto> getAll();

    void delete(Long id);
}
