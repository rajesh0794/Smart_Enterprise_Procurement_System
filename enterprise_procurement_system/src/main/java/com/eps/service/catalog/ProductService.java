package com.eps.service.catalog;

import com.eps.dto.catalog.ProductDto;

import java.util.List;

public interface ProductService {

    ProductDto create(ProductDto dto);

    ProductDto update(Long id, ProductDto dto);

    ProductDto getById(Long id);

    List<ProductDto> getAll();

    ProductDto updateProductVerificationStatus(Long id, boolean verified);

    void delete(Long id);
}
