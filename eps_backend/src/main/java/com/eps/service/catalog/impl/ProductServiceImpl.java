package com.eps.service.catalog.impl;

import com.eps.dto.catalog.ProductDto;
import com.eps.entity.catalog.Product;
import com.eps.repository.catalog.ProductRepository;
import com.eps.service.catalog.ProductService;
import com.eps.repository.catalog.CategoryRepository;
import com.eps.repository.supplier.SupplierRepository;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class ProductServiceImpl implements ProductService {

    private final ProductRepository repository;
    private final CategoryRepository categoryRepository;
    private final SupplierRepository supplierRepository;

    @Override
    public ProductDto create(ProductDto dto) {
        // Check if SKU already exists
        if (dto.getSku() != null && repository.existsBySku(dto.getSku())) {
            throw new IllegalArgumentException("Product with SKU '" + dto.getSku() + "' already exists");
        }
        
        Product entity = new Product();
        applyDtoToEntity(dto, entity, false);
        if (entity.getVerified() == null) {
            entity.setVerified(false);
        }
        if (entity.getStatus() == null || entity.getStatus().isBlank()) {
            entity.setStatus(Boolean.TRUE.equals(entity.getVerified()) ? "ACTIVE" : "PENDING");
        }
        Product saved = repository.save(entity);
        return toDto(saved);
    }

    @Override
    public ProductDto update(Long id, ProductDto dto) {
        Product entity = repository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Product not found with id: " + id));
        
        // Check if SKU is being changed to an existing SKU
        if (dto.getSku() != null && !dto.getSku().equals(entity.getSku()) && repository.existsBySku(dto.getSku())) {
            throw new IllegalArgumentException("Product with SKU '" + dto.getSku() + "' already exists");
        }
        
        applyDtoToEntity(dto, entity, true);
        Product saved = repository.save(entity);
        return toDto(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public ProductDto getById(Long id) {
        return repository.findById(id)
                .map(this::toDto)
                .orElseThrow(() -> new EntityNotFoundException("Product not found with id: " + id));
    }

    @Override
    @Transactional(readOnly = true)
    public List<ProductDto> getAll() {
        return repository.findAll().stream().map(this::toDto).collect(Collectors.toList());
    }

    @Override
    public void delete(Long id) {
        repository.deleteById(id);
    }

    @Override
    public ProductDto updateProductVerificationStatus(Long id, boolean verified) {
        Product entity = repository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Product not found with id: " + id));
        entity.setVerified(verified);
        entity.setStatus(verified ? "ACTIVE" : "PENDING");
        return toDto(repository.save(entity));
    }

    private void applyDtoToEntity(ProductDto dto, Product entity, boolean isUpdate) {
        if (dto.getCategoryId() != null) {
            entity.setCategory(categoryRepository.findById(dto.getCategoryId())
                .orElseThrow(() -> new EntityNotFoundException("Category not found with id: " + dto.getCategoryId())));
        }
        if (dto.getSupplierId() != null) {
            entity.setSupplier(supplierRepository.findById(dto.getSupplierId())
                .orElseThrow(() -> new EntityNotFoundException("Supplier not found with id: " + dto.getSupplierId())));
        } else if (isUpdate) {
            entity.setSupplier(null);
        }
        if (dto.getProductName() != null) {
            entity.setProductName(dto.getProductName().trim());
        }
        if (dto.getSku() != null) {
            entity.setSku(dto.getSku().trim());
        }
        entity.setBrand(dto.getBrand());
        entity.setUnit(dto.getUnit());
        if (dto.getPrice() != null) {
            entity.setPrice(dto.getPrice());
        } else if (entity.getPrice() == null) {
            entity.setPrice(java.math.BigDecimal.ZERO);
        }
        entity.setDescription(dto.getDescription());
        if (dto.getMinimumStock() != null) {
            entity.setMinimumStock(dto.getMinimumStock());
        }
        entity.setMaximumStock(dto.getMaximumStock());
        if (dto.getReorderLevel() != null) {
            entity.setReorderLevel(dto.getReorderLevel());
        }
        if (dto.getStatus() != null && !dto.getStatus().isBlank()) {
            entity.setStatus(dto.getStatus().trim().toUpperCase());
        }
        if (dto.getVerified() != null) {
            entity.setVerified(dto.getVerified());
        }
    }

    private ProductDto toDto(Product entity) {
        ProductDto dto = new ProductDto();
        dto.setProductId(entity.getProductId());
        dto.setCategoryId(entity.getCategory() != null ? entity.getCategory().getCategoryId() : null);
        dto.setCategoryName(entity.getCategory() != null ? entity.getCategory().getCategoryName() : null);
        dto.setSupplierId(entity.getSupplier() != null ? entity.getSupplier().getSupplierId() : null);
        dto.setSupplierName(entity.getSupplier() != null ? entity.getSupplier().getSupplierName() : null);
        dto.setProductName(entity.getProductName());
        dto.setSku(entity.getSku());
        dto.setBrand(entity.getBrand());
        dto.setUnit(entity.getUnit());
        dto.setPrice(entity.getPrice());
        dto.setDescription(entity.getDescription());
        dto.setMinimumStock(entity.getMinimumStock());
        dto.setMaximumStock(entity.getMaximumStock());
        dto.setReorderLevel(entity.getReorderLevel());
        dto.setStatus(entity.getStatus());
        dto.setVerified(entity.getVerified());
        dto.setCreatedAt(entity.getCreatedAt());
        dto.setUpdatedAt(entity.getUpdatedAt());
        return dto;
    }
}
