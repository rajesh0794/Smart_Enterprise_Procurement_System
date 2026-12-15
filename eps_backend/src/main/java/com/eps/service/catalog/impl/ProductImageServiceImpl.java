package com.eps.service.catalog.impl;

import com.eps.dto.catalog.ProductImageDto;
import com.eps.entity.catalog.ProductImage;
import com.eps.repository.catalog.ProductImageRepository;
import com.eps.service.catalog.ProductImageService;
import com.eps.repository.catalog.ProductRepository;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class ProductImageServiceImpl implements ProductImageService {

    private final ProductImageRepository repository;
    private final ProductRepository productRepository;

    @Override
    public ProductImageDto create(ProductImageDto dto) {
        ProductImage entity = new ProductImage();
        applyDtoToEntity(dto, entity);
        ProductImage saved = repository.save(entity);
        return toDto(saved);
    }

    @Override
    public ProductImageDto update(Long id, ProductImageDto dto) {
        ProductImage entity = repository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("ProductImage not found with id: " + id));
        applyDtoToEntity(dto, entity);
        ProductImage saved = repository.save(entity);
        return toDto(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public ProductImageDto getById(Long id) {
        return repository.findById(id)
                .map(this::toDto)
                .orElseThrow(() -> new EntityNotFoundException("ProductImage not found with id: " + id));
    }

    @Override
    @Transactional(readOnly = true)
    public List<ProductImageDto> getAll() {
        return repository.findAll().stream().map(this::toDto).collect(Collectors.toList());
    }

    @Override
    public void delete(Long id) {
        repository.deleteById(id);
    }

    private void applyDtoToEntity(ProductImageDto dto, ProductImage entity) {
        entity.setImageId(dto.getImageId());
        if (dto.getProductId() != null) {
            entity.setProduct(productRepository.findById(dto.getProductId())
                .orElseThrow(() -> new EntityNotFoundException("Product not found with id: " + dto.getProductId())));
        }
        entity.setImageUrl(dto.getImageUrl());
        entity.setIsPrimary(dto.getIsPrimary());
        entity.setCreatedAt(dto.getCreatedAt());
    }

    private ProductImageDto toDto(ProductImage entity) {
        ProductImageDto dto = new ProductImageDto();
        dto.setImageId(entity.getImageId());
        dto.setProductId(entity.getProduct() != null ? entity.getProduct().getProductId() : null);
        dto.setImageUrl(entity.getImageUrl());
        dto.setIsPrimary(entity.getIsPrimary());
        dto.setCreatedAt(entity.getCreatedAt());
        return dto;
    }
}
