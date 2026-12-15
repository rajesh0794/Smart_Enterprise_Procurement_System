package com.eps.exception;

import org.springframework.http.HttpStatus;

public class UnauthorizedException extends EpsApiException {
    public UnauthorizedException(String message) {
        super(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", message);
    }
}
