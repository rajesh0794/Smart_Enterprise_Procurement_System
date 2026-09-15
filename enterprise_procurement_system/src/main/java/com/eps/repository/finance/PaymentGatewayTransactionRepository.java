package com.eps.repository.finance;

import com.eps.entity.finance.PaymentGatewayTransaction;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PaymentGatewayTransactionRepository extends JpaRepository<PaymentGatewayTransaction, Long> {
}
