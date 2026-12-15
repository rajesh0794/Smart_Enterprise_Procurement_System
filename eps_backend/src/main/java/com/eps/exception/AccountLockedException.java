package com.eps.exception;

import org.springframework.http.HttpStatus;

public class AccountLockedException extends EpsApiException {
    public AccountLockedException(String message) {
        super(HttpStatus.LOCKED, "ACCOUNT_LOCKED", message);
    }
}
