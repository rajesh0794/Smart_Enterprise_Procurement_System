package com.eps.service.catalog;

import com.eps.dto.catalog.ProductImageDto;

import java.util.List;

public interface ProductImageService {

    ProductImageDto create(ProductImageDto dto);

    ProductImageDto update(Long id, ProductImageDto dto);

    ProductImageDto getById(Long id);

    List<ProductImageDto> getAll();

    void delete(Long id);
}
