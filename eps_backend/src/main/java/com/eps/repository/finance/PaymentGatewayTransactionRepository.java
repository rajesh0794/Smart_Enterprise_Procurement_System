package com.eps.repository.finance;

import com.eps.entity.finance.PaymentGatewayTransaction;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface PaymentGatewayTransactionRepository extends JpaRepository<PaymentGatewayTransaction, Long> {
    List<PaymentGatewayTransaction> findByStatusOrderByCreatedAtDesc(String status);
    List<PaymentGatewayTransaction> findAllByOrderByCreatedAtDesc();
}
