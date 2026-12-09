package com.grandexpress.slot.controller;

import com.grandexpress.slot.service.OperationsWalletException;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

@RestControllerAdvice
public class ApiExceptionHandler {

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String, Object>> handleStatus(ResponseStatusException ex) {
        return ResponseEntity.status(ex.getStatusCode()).body(Map.of(
                "status", ex.getStatusCode().value(),
                "error", ex.getReason() != null ? ex.getReason() : "Request error",
                "timestamp", Instant.now().toString()
        ));
    }

    @ExceptionHandler(OperationsWalletException.class)
    public ResponseEntity<Map<String, Object>> handleOperationsWallet(OperationsWalletException ex) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("status", ex.getHttpStatus().value());
        body.put("error", ex.getMessage() != null ? ex.getMessage() : "Wallet operation failed");
        body.put("errorCode", ex.getErrorCode() != null ? ex.getErrorCode() : "");
        body.put("sessionExpired", ex.isSessionExpired());
        body.put("businessRefusal", ex.isBusinessRefusal());
        body.put("timestamp", Instant.now().toString());
        return ResponseEntity.status(ex.getHttpStatus()).body(body);
    }
}
