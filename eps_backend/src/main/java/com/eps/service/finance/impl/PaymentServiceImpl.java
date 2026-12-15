package com.eps.service.finance.impl;

import com.eps.dto.finance.PaymentDto;
import com.eps.entity.finance.Payment;
import com.eps.repository.finance.PaymentRepository;
import com.eps.service.finance.PaymentService;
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
public class PaymentServiceImpl implements PaymentService {

    private final PaymentRepository repository;
    private final InvoiceRepository invoiceRepository;

    @Override
    public PaymentDto create(PaymentDto dto) {
        Payment entity = new Payment();
        applyDtoToEntity(dto, entity);
        Payment saved = repository.save(entity);
        return toDto(saved);
    }

    @Override
    public PaymentDto update(Long id, PaymentDto dto) {
        Payment entity = repository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Payment not found with id: " + id));
        applyDtoToEntity(dto, entity);
        Payment saved = repository.save(entity);
        return toDto(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public PaymentDto getById(Long id) {
        return repository.findById(id)
                .map(this::toDto)
                .orElseThrow(() -> new EntityNotFoundException("Payment not found with id: " + id));
    }

    @Override
    @Transactional(readOnly = true)
    public List<PaymentDto> getAll() {
        return repository.findAll().stream().map(this::toDto).collect(Collectors.toList());
    }

    @Override
    public void delete(Long id) {
        repository.deleteById(id);
    }

    private void applyDtoToEntity(PaymentDto dto, Payment entity) {
        entity.setPaymentId(dto.getPaymentId());
        if (dto.getInvoiceId() != null) {
            entity.setInvoice(invoiceRepository.findById(dto.getInvoiceId())
                .orElseThrow(() -> new EntityNotFoundException("Invoice not found with id: " + dto.getInvoiceId())));
        }
        entity.setPaymentReference(dto.getPaymentReference());
        entity.setPaymentMethod(dto.getPaymentMethod());
        entity.setPaymentDate(dto.getPaymentDate());
        entity.setAmount(dto.getAmount());
        entity.setPaymentStatus(dto.getPaymentStatus());
        entity.setRemarks(dto.getRemarks());
    }

    private PaymentDto toDto(Payment entity) {
        PaymentDto dto = new PaymentDto();
        dto.setPaymentId(entity.getPaymentId());
        dto.setInvoiceId(entity.getInvoice() != null ? entity.getInvoice().getInvoiceId() : null);
        dto.setPaymentReference(entity.getPaymentReference());
        dto.setPaymentMethod(entity.getPaymentMethod());
        dto.setPaymentDate(entity.getPaymentDate());
        dto.setAmount(entity.getAmount());
        dto.setPaymentStatus(entity.getPaymentStatus());
        dto.setRemarks(entity.getRemarks());
        return dto;
    }
}
