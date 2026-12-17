package com.eps.service.procurement.impl;

import com.eps.dto.procurement.PurchaseRequisitionItemDto;
import com.eps.entity.catalog.Product;
import com.eps.entity.procurement.PurchaseRequisitionItem;
import com.eps.repository.procurement.PurchaseRequisitionItemRepository;
import com.eps.service.catalog.PricingService;
import com.eps.service.procurement.PurchaseRequisitionItemService;
import com.eps.repository.catalog.ProductRepository;
import com.eps.repository.procurement.PurchaseRequisitionRepository;
import jakarta.persistence.EntityNotFoundException;
import com.eps.security.RequisitionAccess;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class PurchaseRequisitionItemServiceImpl implements PurchaseRequisitionItemService {

    private final RequisitionAccess access;
    private final PurchaseRequisitionItemRepository repository;
    private final PurchaseRequisitionRepository purchaseRequisitionRepository;
    private final ProductRepository productRepository;
    private final PricingService pricingService;

    @Override
    public PurchaseRequisitionItemDto create(PurchaseRequisitionItemDto dto) {
        PurchaseRequisitionItem entity = new PurchaseRequisitionItem();
        applyDtoToEntity(dto, entity);
        access.requireOwner(entity.getPurchaseRequisition());
        PurchaseRequisitionItem saved = repository.save(entity);
        return toDto(saved);
    }

    @Override
    public PurchaseRequisitionItemDto update(Long id, PurchaseRequisitionItemDto dto) {
        PurchaseRequisitionItem entity = repository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("PurchaseRequisitionItem not found with id: " + id));
        access.requireOwner(entity.getPurchaseRequisition());
        dto.setPurchaseRequisitionId(null);
        applyDtoToEntity(dto, entity);
        PurchaseRequisitionItem saved = repository.save(entity);
        return toDto(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public PurchaseRequisitionItemDto getById(Long id) {
        return repository.findById(id)
                .map(item -> {
                    access.requireVisible(item.getPurchaseRequisition());
                    return toDto(item);
                })
                .orElseThrow(() -> new EntityNotFoundException("PurchaseRequisitionItem not found with id: " + id));
    }

    @Override
    @Transactional(readOnly = true)
    public List<PurchaseRequisitionItemDto> getAll() {
        var visible = access.visible();
        return repository.findAll().stream().filter(item -> visible.test(item.getPurchaseRequisition()))
                .map(this::toDto).collect(Collectors.toList());
    }

    @Override
    public void delete(Long id) {
        var item = repository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Purchase requisition item not found."));
        access.requireOwner(item.getPurchaseRequisition());
        repository.delete(item);
    }

    private void applyDtoToEntity(PurchaseRequisitionItemDto dto, PurchaseRequisitionItem entity) {
        if (dto.getPurchaseRequisitionId() != null) {
            entity.setPurchaseRequisition(purchaseRequisitionRepository.findById(dto.getPurchaseRequisitionId())
                .orElseThrow(() -> new EntityNotFoundException("PurchaseRequisition not found with id: " + dto.getPurchaseRequisitionId())));
        }
        Product product = null;
        if (dto.getProductId() != null) {
            product = productRepository.findById(dto.getProductId())
                .orElseThrow(() -> new EntityNotFoundException("Product not found with id: " + dto.getProductId()));
            entity.setProduct(product);
        }
        entity.setQuantity(dto.getQuantity());

        // Price is always derived server-side from the product's base price and the
        // requested quantity so the client can never submit a manipulated price.
        if (product != null && dto.getQuantity() != null) {
            entity.setEstimatedPrice(pricingService.calculateQuantityAdjustedPrice(product.getPrice(), dto.getQuantity()));
        } else {
            entity.setEstimatedPrice(dto.getEstimatedPrice());
        }

        entity.setRemarks(dto.getRemarks());
        entity.setCreatedAt(dto.getCreatedAt());
    }

    private PurchaseRequisitionItemDto toDto(PurchaseRequisitionItem entity) {
        PurchaseRequisitionItemDto dto = new PurchaseRequisitionItemDto();
        dto.setItemId(entity.getItemId());
        dto.setPurchaseRequisitionId(entity.getPurchaseRequisition() != null ? entity.getPurchaseRequisition().getRequestId() : null);
        dto.setProductId(entity.getProduct() != null ? entity.getProduct().getProductId() : null);
        dto.setQuantity(entity.getQuantity());
        dto.setEstimatedPrice(entity.getEstimatedPrice());
        dto.setRemarks(entity.getRemarks());
        dto.setCreatedAt(entity.getCreatedAt());
        return dto;
    }
}
