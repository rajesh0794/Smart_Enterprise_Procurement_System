package com.eps.service.procurement.impl;

import com.eps.dto.procurement.GoodsReceiptNoteDto;
import com.eps.entity.procurement.GoodsReceiptNote;
import com.eps.repository.procurement.GoodsReceiptNoteRepository;
import com.eps.service.procurement.GoodsReceiptNoteService;
import com.eps.repository.procurement.PurchaseOrderRepository;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.eps.repository.organization.UserRepository;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class GoodsReceiptNoteServiceImpl implements GoodsReceiptNoteService {

    private final GoodsReceiptNoteRepository repository;
    private final PurchaseOrderRepository purchaseOrderRepository;
    private final UserRepository receivedByRepository;

    @Override
    public GoodsReceiptNoteDto create(GoodsReceiptNoteDto dto) {
        GoodsReceiptNote entity = new GoodsReceiptNote();
        applyDtoToEntity(dto, entity);
        GoodsReceiptNote saved = repository.save(entity);
        return toDto(saved);
    }

    @Override
    public GoodsReceiptNoteDto update(Long id, GoodsReceiptNoteDto dto) {
        GoodsReceiptNote entity = repository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("GoodsReceiptNote not found with id: " + id));
        applyDtoToEntity(dto, entity);
        GoodsReceiptNote saved = repository.save(entity);
        return toDto(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public GoodsReceiptNoteDto getById(Long id) {
        return repository.findById(id)
                .map(this::toDto)
                .orElseThrow(() -> new EntityNotFoundException("GoodsReceiptNote not found with id: " + id));
    }

    @Override
    @Transactional(readOnly = true)
    public List<GoodsReceiptNoteDto> getAll() {
        return repository.findAll().stream().map(this::toDto).collect(Collectors.toList());
    }

    @Override
    public void delete(Long id) {
        repository.deleteById(id);
    }

    private void applyDtoToEntity(GoodsReceiptNoteDto dto, GoodsReceiptNote entity) {
        entity.setGrnId(dto.getGrnId());
        entity.setGrnNumber(dto.getGrnNumber());
        if (dto.getPurchaseOrderId() != null) {
            entity.setPurchaseOrder(purchaseOrderRepository.findById(dto.getPurchaseOrderId())
                .orElseThrow(() -> new EntityNotFoundException("PurchaseOrder not found with id: " + dto.getPurchaseOrderId())));
        }
        if (dto.getReceivedById() != null) {
            entity.setReceivedBy(receivedByRepository.findById(dto.getReceivedById())
                .orElseThrow(() -> new EntityNotFoundException("User not found with id: " + dto.getReceivedById())));
        }
        entity.setReceivedDate(dto.getReceivedDate());
        entity.setRemarks(dto.getRemarks());
        entity.setStatus(dto.getStatus());
    }

    private GoodsReceiptNoteDto toDto(GoodsReceiptNote entity) {
        GoodsReceiptNoteDto dto = new GoodsReceiptNoteDto();
        dto.setGrnId(entity.getGrnId());
        dto.setGrnNumber(entity.getGrnNumber());
        dto.setPurchaseOrderId(entity.getPurchaseOrder() != null ? entity.getPurchaseOrder().getPoId() : null);
        dto.setReceivedById(entity.getReceivedBy() != null ? entity.getReceivedBy().getUserId() : null);
        dto.setReceivedDate(entity.getReceivedDate());
        dto.setRemarks(entity.getRemarks());
        dto.setStatus(entity.getStatus());
        return dto;
    }
}
