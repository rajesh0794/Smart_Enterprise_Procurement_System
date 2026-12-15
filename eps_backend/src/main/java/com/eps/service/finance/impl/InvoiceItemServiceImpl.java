package com.eps.service.finance.impl;

import com.eps.dto.finance.InvoiceItemDto;
import com.eps.entity.finance.InvoiceItem;
import com.eps.repository.finance.InvoiceItemRepository;
import com.eps.service.finance.InvoiceItemService;
import com.eps.repository.catalog.ProductRepository;
import com.eps.repository.finance.InvoiceRepository;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class InvoiceItemServiceImpl implements InvoiceItemService {

    private final InvoiceItemRepository repository;
    private final InvoiceRepository invoiceRepository;
    private final ProductRepository productRepository;

    @Override
    public InvoiceItemDto create(InvoiceItemDto dto) {
        InvoiceItem entity = new InvoiceItem();
        applyDtoToEntity(dto, entity);
        InvoiceItem saved = repository.save(entity);
        return toDto(saved);
    }

    @Override
    public InvoiceItemDto update(Long id, InvoiceItemDto dto) {
        InvoiceItem entity = repository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("InvoiceItem not found with id: " + id));
        applyDtoToEntity(dto, entity);
        InvoiceItem saved = repository.save(entity);
        return toDto(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public InvoiceItemDto getById(Long id) {
        return repository.findById(id)
                .map(this::toDto)
                .orElseThrow(() -> new EntityNotFoundException("InvoiceItem not found with id: " + id));
    }

    @Override
    @Transactional(readOnly = true)
    public List<InvoiceItemDto> getAll() {
        return repository.findAll().stream().map(this::toDto).collect(Collectors.toList());
    }

    @Override
    public void delete(Long id) {
        repository.deleteById(id);
    }

    private void applyDtoToEntity(InvoiceItemDto dto, InvoiceItem entity) {
        entity.setInvoiceItemId(dto.getInvoiceItemId());
        if (dto.getInvoiceId() != null) {
            entity.setInvoice(invoiceRepository.findById(dto.getInvoiceId())
                .orElseThrow(() -> new EntityNotFoundException("Invoice not found with id: " + dto.getInvoiceId())));
        }
        if (dto.getProductId() != null) {
            entity.setProduct(productRepository.findById(dto.getProductId())
                .orElseThrow(() -> new EntityNotFoundException("Product not found with id: " + dto.getProductId())));
        }
        entity.setQuantity(dto.getQuantity());
        entity.setPrice(dto.getPrice());
        entity.setTax(dto.getTax());
        entity.setSubtotal(dto.getSubtotal());
    }

    private InvoiceItemDto toDto(InvoiceItem entity) {
        InvoiceItemDto dto = new InvoiceItemDto();
        dto.setInvoiceItemId(entity.getInvoiceItemId());
        dto.setInvoiceId(entity.getInvoice() != null ? entity.getInvoice().getInvoiceId() : null);
        dto.setProductId(entity.getProduct() != null ? entity.getProduct().getProductId() : null);
        dto.setQuantity(entity.getQuantity());
        dto.setPrice(entity.getPrice());
        dto.setTax(entity.getTax());
        dto.setSubtotal(entity.getSubtotal());
        return dto;
    }
}
