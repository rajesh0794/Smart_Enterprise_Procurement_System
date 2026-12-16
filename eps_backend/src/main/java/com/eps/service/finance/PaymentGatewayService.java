package com.eps.service.finance;

import com.eps.dto.finance.GatewayPaymentRequest;
import com.eps.dto.finance.GatewayPaymentResponse;
import com.eps.dto.finance.OtpConfirmationRequest;
import java.util.List;

public interface PaymentGatewayService {
    List<String> supportedMethods();
    GatewayPaymentResponse initiate(GatewayPaymentRequest request);
    GatewayPaymentResponse confirm(Long transactionId, OtpConfirmationRequest request);
    List<GatewayPaymentResponse> listTransactions();
}
