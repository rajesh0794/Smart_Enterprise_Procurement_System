package com.eps.service.catalog;

import com.eps.dto.catalog.CategoryDto;

import java.util.List;

public interface CategoryService {

    CategoryDto create(CategoryDto dto);

    CategoryDto update(Long id, CategoryDto dto);

    CategoryDto getById(Long id);

    List<CategoryDto> getAll();

    void delete(Long id);
}
