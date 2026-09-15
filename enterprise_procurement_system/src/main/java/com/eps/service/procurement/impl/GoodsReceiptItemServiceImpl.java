package com.eps.service.procurement.impl;

import com.eps.dto.procurement.GoodsReceiptItemDto;
import com.eps.entity.procurement.GoodsReceiptItem;
import com.eps.repository.procurement.GoodsReceiptItemRepository;
import com.eps.service.procurement.GoodsReceiptItemService;
import com.eps.repository.catalog.ProductRepository;
import com.eps.repository.procurement.GoodsReceiptNoteRepository;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class GoodsReceiptItemServiceImpl implements GoodsReceiptItemService {

    private final GoodsReceiptItemRepository repository;
    private final GoodsReceiptNoteRepository goodsReceiptNoteRepository;
    private final ProductRepository productRepository;

    @Override
    public GoodsReceiptItemDto create(GoodsReceiptItemDto dto) {
        GoodsReceiptItem entity = new GoodsReceiptItem();
        applyDtoToEntity(dto, entity);
        GoodsReceiptItem saved = repository.save(entity);
        return toDto(saved);
    }

    @Override
    public GoodsReceiptItemDto update(Long id, GoodsReceiptItemDto dto) {
        GoodsReceiptItem entity = repository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("GoodsReceiptItem not found with id: " + id));
        applyDtoToEntity(dto, entity);
        GoodsReceiptItem saved = repository.save(entity);
        return toDto(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public GoodsReceiptItemDto getById(Long id) {
        return repository.findById(id)
                .map(this::toDto)
                .orElseThrow(() -> new EntityNotFoundException("GoodsReceiptItem not found with id: " + id));
    }

    @Override
    @Transactional(readOnly = true)
    public List<GoodsReceiptItemDto> getAll() {
        return repository.findAll().stream().map(this::toDto).collect(Collectors.toList());
    }

    @Override
    public void delete(Long id) {
        repository.deleteById(id);
    }

    private void applyDtoToEntity(GoodsReceiptItemDto dto, GoodsReceiptItem entity) {
        entity.setGrnItemId(dto.getGrnItemId());
        if (dto.getGoodsReceiptNoteId() != null) {
            entity.setGoodsReceiptNote(goodsReceiptNoteRepository.findById(dto.getGoodsReceiptNoteId())
                .orElseThrow(() -> new EntityNotFoundException("GoodsReceiptNote not found with id: " + dto.getGoodsReceiptNoteId())));
        }
        if (dto.getProductId() != null) {
            entity.setProduct(productRepository.findById(dto.getProductId())
                .orElseThrow(() -> new EntityNotFoundException("Product not found with id: " + dto.getProductId())));
        }
        entity.setOrderedQuantity(dto.getOrderedQuantity());
        entity.setReceivedQuantity(dto.getReceivedQuantity());
        entity.setAcceptedQuantity(dto.getAcceptedQuantity());
        entity.setRejectedQuantity(dto.getRejectedQuantity());
    }

    private GoodsReceiptItemDto toDto(GoodsReceiptItem entity) {
        GoodsReceiptItemDto dto = new GoodsReceiptItemDto();
        dto.setGrnItemId(entity.getGrnItemId());
        dto.setGoodsReceiptNoteId(entity.getGoodsReceiptNote() != null ? entity.getGoodsReceiptNote().getGrnId() : null);
        dto.setProductId(entity.getProduct() != null ? entity.getProduct().getProductId() : null);
        dto.setOrderedQuantity(entity.getOrderedQuantity());
        dto.setReceivedQuantity(entity.getReceivedQuantity());
        dto.setAcceptedQuantity(entity.getAcceptedQuantity());
        dto.setRejectedQuantity(entity.getRejectedQuantity());
        return dto;
    }
}
