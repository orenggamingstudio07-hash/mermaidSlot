package com.grandexpress.slot.service;

import org.springframework.http.HttpStatus;

public class OperationsWalletException extends RuntimeException {

    private final HttpStatus httpStatus;
    private final String errorCode;
    private final boolean sessionExpired;
    private final boolean businessRefusal;

    public OperationsWalletException(
            HttpStatus httpStatus,
            String errorCode,
            String message,
            boolean sessionExpired,
            boolean businessRefusal
    ) {
        super(message);
        this.httpStatus = httpStatus;
        this.errorCode = errorCode;
        this.sessionExpired = sessionExpired;
        this.businessRefusal = businessRefusal;
    }

    public HttpStatus getHttpStatus() {
        return httpStatus;
    }

    public String getErrorCode() {
        return errorCode;
    }

    public boolean isSessionExpired() {
        return sessionExpired;
    }

    public boolean isBusinessRefusal() {
        return businessRefusal;
    }
}
