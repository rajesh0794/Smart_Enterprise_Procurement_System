package com.eps.service.finance.impl;

import com.eps.dto.finance.InvoiceDto;
import com.eps.entity.finance.Invoice;
import com.eps.repository.finance.InvoiceRepository;
import com.eps.repository.procurement.PurchaseOrderRepository;
import com.eps.repository.supplier.SupplierRepository;
import com.eps.service.finance.InvoiceService;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class InvoiceServiceImpl implements InvoiceService {

    private final InvoiceRepository repository;
    private final SupplierRepository supplierRepository;
    private final PurchaseOrderRepository purchaseOrderRepository;

    @Override
    public InvoiceDto create(InvoiceDto dto) {
        Invoice entity = new Invoice();
        applyDtoToEntity(dto, entity);
        Invoice saved = repository.save(entity);
        return toDto(saved);
    }

    @Override
    public InvoiceDto update(Long id, InvoiceDto dto) {
        Invoice entity = repository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Invoice not found with id: " + id));
        applyDtoToEntity(dto, entity);
        Invoice saved = repository.save(entity);
        return toDto(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public InvoiceDto getById(Long id) {
        return repository.findById(id)
                .map(this::toDto)
                .orElseThrow(() -> new EntityNotFoundException("Invoice not found with id: " + id));
    }

    @Override
    @Transactional(readOnly = true)
    public List<InvoiceDto> getAll() {
        return repository.findAll().stream().map(this::toDto).collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<InvoiceDto> getInvoicesByUserId(Long userId) {
        return repository.findByRequestedByUserId(userId).stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public byte[] downloadInvoice(Long id) {
        Invoice invoice = repository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Invoice not found with id: " + id));

        String csv = "invoiceId,invoiceNumber,supplierId,purchaseOrderId,invoiceDate,subtotal,tax,discount,totalAmount,status\n"
                + invoice.getInvoiceId() + ","
                + escape(invoice.getInvoiceNumber()) + ","
                + (invoice.getSupplier() != null ? invoice.getSupplier().getSupplierId() : "") + ","
                + (invoice.getPurchaseOrder() != null ? invoice.getPurchaseOrder().getPoId() : "") + ","
                + invoice.getInvoiceDate() + ","
                + invoice.getSubtotal() + ","
                + invoice.getTax() + ","
                + invoice.getDiscount() + ","
                + invoice.getTotalAmount() + ","
                + escape(invoice.getStatus()) + "\n";

        return ("\uFEFF" + csv).getBytes(StandardCharsets.UTF_8);
    }

    @Override
    public void delete(Long id) {
        repository.deleteById(id);
    }

    private String escape(String value) {
        if (value == null) {
            return "";
        }
        return '"' + value.replace("\"", "\"\"") + '"';
    }

    private void applyDtoToEntity(InvoiceDto dto, Invoice entity) {
        entity.setInvoiceId(dto.getInvoiceId());
        if (dto.getSupplierId() != null) {
            entity.setSupplier(supplierRepository.findById(dto.getSupplierId())
                .orElseThrow(() -> new EntityNotFoundException("Supplier not found with id: " + dto.getSupplierId())));
        }
        if (dto.getPurchaseOrderId() != null) {
            entity.setPurchaseOrder(purchaseOrderRepository.findById(dto.getPurchaseOrderId())
                .orElseThrow(() -> new EntityNotFoundException("PurchaseOrder not found with id: " + dto.getPurchaseOrderId())));
        }
        entity.setInvoiceNumber(dto.getInvoiceNumber());
        entity.setInvoiceDate(dto.getInvoiceDate());
        entity.setSubtotal(dto.getSubtotal());
        entity.setTax(dto.getTax());
        entity.setDiscount(dto.getDiscount());
        entity.setTotalAmount(dto.getTotalAmount());
        entity.setStatus(dto.getStatus());
        entity.setCreatedAt(dto.getCreatedAt());
    }

    private InvoiceDto toDto(Invoice entity) {
        InvoiceDto dto = new InvoiceDto();
        dto.setInvoiceId(entity.getInvoiceId());
        dto.setSupplierId(entity.getSupplier() != null ? entity.getSupplier().getSupplierId() : null);
        dto.setPurchaseOrderId(entity.getPurchaseOrder() != null ? entity.getPurchaseOrder().getPoId() : null);
        dto.setInvoiceNumber(entity.getInvoiceNumber());
        dto.setInvoiceDate(entity.getInvoiceDate());
        dto.setSubtotal(entity.getSubtotal());
        dto.setTax(entity.getTax());
        dto.setDiscount(entity.getDiscount());
        dto.setTotalAmount(entity.getTotalAmount());
        dto.setStatus(entity.getStatus());
        dto.setCreatedAt(entity.getCreatedAt());
        return dto;
    }
}
