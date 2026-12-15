package com.eps.exception;

import lombok.Getter;
import org.springframework.http.HttpStatus;

@Getter
public class EpsApiException extends RuntimeException {

    private final HttpStatus status;
    private final String errorCode;

    public EpsApiException(HttpStatus status, String errorCode, String message) {
        super(message);
        this.status = status;
        this.errorCode = errorCode;
    }
}
