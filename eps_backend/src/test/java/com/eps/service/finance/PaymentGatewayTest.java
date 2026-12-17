package com.eps.service.finance;

import com.eps.dto.finance.GatewayPaymentRequest;
import com.eps.dto.finance.OtpConfirmationRequest;
import com.eps.entity.finance.PaymentGatewayTransaction;
import com.eps.entity.procurement.PurchaseOrder;
import com.eps.exception.BusinessRuleException;
import com.eps.repository.finance.PaymentGatewayTransactionRepository;
import com.eps.repository.procurement.PurchaseOrderRepository;
import com.eps.service.finance.impl.PaymentGatewayServiceImpl;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class PaymentGatewayTest {
    @Mock PurchaseOrderRepository orders;
    @Mock PaymentGatewayTransactionRepository transactions;
    @InjectMocks PaymentGatewayServiceImpl gateway;

    @ParameterizedTest
    @ValueSource(strings = {"0", "-10", "9.99", "10.01"})
    void rejectsIncorrectAmounts(String amount) {
        PurchaseOrder order = PurchaseOrder.builder().poId(5L).status("APPROVED").grandTotal(BigDecimal.TEN).build();
        when(orders.findById(5L)).thenReturn(Optional.of(order));
        GatewayPaymentRequest request = new GatewayPaymentRequest();
        request.setPaymentMethod("UPI");
        request.setPurchaseOrderId(5L);
        request.setAmount(new BigDecimal(amount));

        assertThrows(BusinessRuleException.class, () -> gateway.initiate(request));
        verifyNoInteractions(transactions);
    }

    @ParameterizedTest
    @ValueSource(ints = {-1, 1})
    void expiredOrIncorrectCodeRestoresPreviousOrderStatus(int minutesToExpiry) {
        PurchaseOrder order = PurchaseOrder.builder().poId(5L).status("PAYMENT_PENDING").build();
        PaymentGatewayTransaction transaction = PaymentGatewayTransaction.builder()
                .purchaseOrder(order).previousOrderStatus("RECEIVED").status("OTP_PENDING")
                .otpExpiresAt(LocalDateTime.now().plusMinutes(minutesToExpiry)).otpCode("123456").build();
        when(transactions.findById(2L)).thenReturn(Optional.of(transaction));
        OtpConfirmationRequest request = new OtpConfirmationRequest();
        request.setOtp("000000");

        assertEquals("FAILED", gateway.confirm(2L, request).getStatus());
        assertEquals("RECEIVED", order.getStatus());
        verify(orders, never()).save(any());
    }
}
