package com.eps.service.catalog.impl;

import com.eps.dto.catalog.CategoryDto;
import com.eps.entity.catalog.Category;
import com.eps.exception.BusinessRuleException;
import com.eps.repository.catalog.CategoryRepository;
import com.eps.repository.catalog.ProductRepository;
import com.eps.service.catalog.CategoryService;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class CategoryServiceImpl implements CategoryService {

    private final CategoryRepository repository;
    private final ProductRepository productRepository;

    @Override
    public CategoryDto create(CategoryDto dto) {
        String name = dto.getCategoryName() != null ? dto.getCategoryName().trim() : "";
        if (name.isBlank()) {
            throw new BusinessRuleException("Category name is required.");
        }
        repository.findByCategoryNameIgnoreCase(name).ifPresent(existing -> {
            throw new BusinessRuleException("Category '" + existing.getCategoryName() + "' already exists.");
        });
        Category entity = new Category();
        applyDtoToEntity(dto, entity);
        Category saved = repository.save(entity);
        return toDto(saved);
    }

    @Override
    public CategoryDto update(Long id, CategoryDto dto) {
        Category entity = repository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Category not found with id: " + id));
        String name = dto.getCategoryName() != null ? dto.getCategoryName().trim() : "";
        if (name.isBlank()) {
            throw new BusinessRuleException("Category name is required.");
        }
        repository.findByCategoryNameIgnoreCase(name).ifPresent(existing -> {
            if (!existing.getCategoryId().equals(id)) {
                throw new BusinessRuleException("Another category named '" + existing.getCategoryName() + "' already exists.");
            }
        });
        applyDtoToEntity(dto, entity);
        Category saved = repository.save(entity);
        return toDto(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public CategoryDto getById(Long id) {
        return repository.findById(id)
                .map(this::toDto)
                .orElseThrow(() -> new EntityNotFoundException("Category not found with id: " + id));
    }

    @Override
    @Transactional(readOnly = true)
    public List<CategoryDto> getAll() {
        return repository.findAll().stream()
                .sorted((a, b) -> Long.compare(a.getCategoryId(), b.getCategoryId()))
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    @Override
    public void delete(Long id) {
        Category entity = repository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Category not found with id: " + id));
        long productCount = productRepository.countByCategory_CategoryId(id);
        if (productCount > 0) {
            throw new BusinessRuleException(
                    "Cannot delete category '" + entity.getCategoryName() + "' because it has " + productCount
                            + " linked product(s). Move or deactivate the products, or set category status to INACTIVE.");
        }
        repository.deleteById(id);
    }

    private void applyDtoToEntity(CategoryDto dto, Category entity) {
        if (dto.getCategoryName() != null) {
            entity.setCategoryName(dto.getCategoryName().trim());
        }
        entity.setDescription(dto.getDescription() != null ? dto.getDescription().trim() : null);
        if (dto.getStatus() != null && !dto.getStatus().isBlank()) {
            entity.setStatus(dto.getStatus().trim().toUpperCase());
        } else if (entity.getStatus() == null || entity.getStatus().isBlank()) {
            entity.setStatus("ACTIVE");
        }
    }

    private CategoryDto toDto(Category entity) {
        CategoryDto dto = new CategoryDto();
        dto.setCategoryId(entity.getCategoryId());
        dto.setCategoryName(entity.getCategoryName());
        dto.setDescription(entity.getDescription());
        dto.setStatus(entity.getStatus());
        dto.setCreatedAt(entity.getCreatedAt());
        dto.setUpdatedAt(entity.getUpdatedAt());
        return dto;
    }
}
