package com.eps.service.finance;

import com.eps.dto.finance.PaymentDto;

import java.util.List;

public interface PaymentService {

    PaymentDto create(PaymentDto dto);

    PaymentDto update(Long id, PaymentDto dto);

    PaymentDto getById(Long id);

    List<PaymentDto> getAll();

    void delete(Long id);
}
