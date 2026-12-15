package com.eps.exception;

import org.springframework.http.HttpStatus;

public class BusinessRuleException extends EpsApiException {
    public BusinessRuleException(String message) {
        super(HttpStatus.UNPROCESSABLE_ENTITY, "BUSINESS_RULE_VIOLATION", message);
    }
}
