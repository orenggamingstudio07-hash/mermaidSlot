package com.grandexpress.slot.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;
import tools.jackson.databind.ObjectMapper;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Set;

/**
 * Server-to-server client for Operations Platform internal wallet endpoints:
 * - 2051 Initial Balance: POST /api/v1/wallet/balance
 * - 2052 Credit Transfer: POST /api/v1/wallet/credit-transfer
 */
@Service
public class OperationsWalletClient {

    private static final Set<String> SESSION_EXPIRED_CODES = Set.of("ERR-0011", "ERR-0012", "ERR-0013");
    private static final Set<String> RETRYABLE_CODES = Set.of("ERR-0020", "ERR-0021");
    private static final ParameterizedTypeReference<Map<String, Object>> MAP_TYPE =
            new ParameterizedTypeReference<>() {};

    private final String baseUrl;
    private final String internalKey;
    private final int retryMax;
    private final RestClient restClient;
    private final ObjectMapper objectMapper;

    public OperationsWalletClient(
            @Value("${operations.wallet.base-url:https://operations.oreng.in}") String baseUrl,
            @Value("${operations.wallet.internal-key:}") String internalKey,
            @Value("${operations.wallet.retry-max:3}") int retryMax,
            @Value("${operations.wallet.connect-timeout-ms:5000}") int connectTimeoutMs,
            @Value("${operations.wallet.read-timeout-ms:12000}") int readTimeoutMs,
            ObjectMapper objectMapper
    ) {
        this.baseUrl = baseUrl != null ? baseUrl.replaceAll("/+$", "") : "https://operations.oreng.in";
        this.internalKey = internalKey != null ? internalKey.trim() : "";
        this.retryMax = Math.max(1, retryMax);
        this.objectMapper = objectMapper;

        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofMillis(Math.max(500, connectTimeoutMs)));
        factory.setReadTimeout(Duration.ofMillis(Math.max(500, readTimeoutMs)));
        this.restClient = RestClient.builder()
                .baseUrl(this.baseUrl)
                .requestFactory(factory)
                .build();
    }

    public record WalletResult(
            boolean status,
            BigDecimal authoritativeBalance,
            String errorCode,
            String message
    ) {}

    public record CreditTransferPayload(
            String token,
            String partnerCode,
            String userId,
            long gid,
            BigDecimal bet,
            BigDecimal win,
            String gameType,
            String tranId,
            int ttype,
            String roundId,
            String extsess
    ) {}

    /**
     * 2051 Initial Balance check before enabling the first spin/bet.
     */
    public WalletResult fetchBalance(String token, String partnerCode, String extsess) {
        requireInternalKey();
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("token", token);
        if (partnerCode != null && !partnerCode.isBlank()) {
            body.put("partner_code", partnerCode);
        }
        if (extsess != null && !extsess.isBlank()) {
            body.put("extsess", extsess);
        }
        return executeWithRetry("/api/v1/wallet/balance", body, false);
    }

    /**
     * 2052 Credit Transfer for spin, freespin, bonus, gamble, gamble_collect, or refund (ttype 2).
     * Retries network timeouts / 502 / ERR-0020 / ERR-0021 using the exact same tranId.
     */
    public WalletResult creditTransfer(CreditTransferPayload payload) {
        requireInternalKey();
        Map<String, Object> body = new LinkedHashMap<>();
        if (payload.token() != null && !payload.token().isBlank()) {
            body.put("token", payload.token());
        }
        if (payload.partnerCode() != null && !payload.partnerCode().isBlank()) {
            body.put("partner_code", payload.partnerCode());
        }
        if (payload.userId() != null && !payload.userId().isBlank() && (payload.token() == null || payload.token().isBlank())) {
            body.put("user_id", payload.userId());
        }
        body.put("gid", payload.gid());
        body.put("bet", payload.bet() != null ? payload.bet() : BigDecimal.ZERO);
        body.put("win", payload.win() != null ? payload.win() : BigDecimal.ZERO);
        body.put("game_type", payload.gameType());
        body.put("tranid", payload.tranId());
        body.put("ttype", payload.ttype());
        if (payload.roundId() != null && !payload.roundId().isBlank()) {
            body.put("roundid", payload.roundId());
        }
        if (payload.extsess() != null && !payload.extsess().isBlank()) {
            body.put("extsess", payload.extsess());
        }
        return executeWithRetry("/api/v1/wallet/credit-transfer", body, true);
    }

    private void requireInternalKey() {
        if (internalKey.isBlank()) {
            throw new OperationsWalletException(
                    HttpStatus.BAD_GATEWAY,
                    "ERR-CONFIG",
                    "INTERNAL_SERVICE_KEY is not configured on game backend",
                    false,
                    false
            );
        }
    }

    private WalletResult executeWithRetry(String path, Map<String, Object> body, boolean isTransfer) {
        int attempts = 0;
        OperationsWalletException lastRetryable = null;

        while (attempts < retryMax) {
            attempts++;
            try {
                Map<String, Object> resp = restClient.post()
                        .uri(path)
                        .contentType(MediaType.APPLICATION_JSON)
                        .header("X-Internal-Key", internalKey)
                        .body(body)
                        .retrieve()
                        .body(MAP_TYPE);

                if (resp == null) {
                    throw new OperationsWalletException(
                            HttpStatus.BAD_GATEWAY, "ERR-0020", "Empty wallet response", false, false);
                }

                boolean ok = parseBoolean(resp.get("status"));
                String code = extractCode(resp);
                String msg = extractMessage(resp);

                if (!ok) {
                    if (isSessionExpiredCode(code)) {
                        throw new OperationsWalletException(
                                HttpStatus.UNAUTHORIZED, code, msg != null ? msg : "Session expired", true, false);
                    }
                    if (isRetryableCode(code)) {
                        lastRetryable = new OperationsWalletException(
                                HttpStatus.BAD_GATEWAY, code, msg != null ? msg : "Temporary wallet error", false, false);
                        sleepBackoff(attempts);
                        continue;
                    }
                    throw new OperationsWalletException(
                            HttpStatus.BAD_REQUEST,
                            code != null ? code : "ERR-REFUSED",
                            msg != null ? msg : (isTransfer ? "Credit transfer refused" : "Balance check refused"),
                            false,
                            true
                    );
                }

                BigDecimal balance = extractAuthoritativeBalance(resp);
                return new WalletResult(true, balance, code, msg);
            } catch (OperationsWalletException ex) {
                if (isRetryableCode(ex.getErrorCode()) && attempts < retryMax) {
                    lastRetryable = ex;
                    sleepBackoff(attempts);
                    continue;
                }
                throw ex;
            } catch (RestClientResponseException ex) {
                Map<String, Object> errBody = parseErrorBody(ex.getResponseBodyAsString());
                String code = extractCode(errBody);
                String msg = extractMessage(errBody);
                int rawStatus = ex.getStatusCode().value();

                if (isSessionExpiredCode(code) || rawStatus == 401) {
                    throw new OperationsWalletException(
                            HttpStatus.UNAUTHORIZED,
                            code != null ? code : "ERR-0011",
                            msg != null ? msg : "Session invalid or expired",
                            true,
                            false
                    );
                }
                if (rawStatus == 502 || rawStatus == 503 || rawStatus == 504 || isRetryableCode(code)) {
                    lastRetryable = new OperationsWalletException(
                            HttpStatus.BAD_GATEWAY,
                            code != null ? code : "ERR-0020",
                            msg != null ? msg : "Wallet gateway error (" + rawStatus + ")",
                            false,
                            false
                    );
                    if (attempts < retryMax) {
                        sleepBackoff(attempts);
                        continue;
                    }
                    throw lastRetryable;
                }
                throw new OperationsWalletException(
                        HttpStatus.BAD_REQUEST,
                        code != null ? code : "ERR-400",
                        msg != null ? msg : "Operator refused transaction",
                        false,
                        true
                );
            } catch (ResourceAccessException ex) {
                lastRetryable = new OperationsWalletException(
                        HttpStatus.BAD_GATEWAY,
                        "ERR-0020",
                        "Wallet request timed out or unreachable",
                        false,
                        false
                );
                if (attempts < retryMax) {
                    sleepBackoff(attempts);
                    continue;
                }
                throw lastRetryable;
            }
        }

        throw lastRetryable != null ? lastRetryable : new OperationsWalletException(
                HttpStatus.BAD_GATEWAY, "ERR-0020", "Wallet request failed after retries", false, false);
    }

    private void sleepBackoff(int attempt) {
        try {
            Thread.sleep(Math.min(600L, 120L * attempt));
        } catch (InterruptedException ie) {
            Thread.currentThread().interrupt();
        }
    }

    private Map<String, Object> parseErrorBody(String raw) {
        if (raw == null || raw.isBlank()) return Map.of();
        try {
            return objectMapper.readValue(raw, new tools.jackson.core.type.TypeReference<Map<String, Object>>() {});
        } catch (Exception ignored) {
            return Map.of("message", raw);
        }
    }

    private boolean parseBoolean(Object val) {
        if (val instanceof Boolean b) return b;
        if (val instanceof String s) return "true".equalsIgnoreCase(s.trim());
        return false;
    }

    private boolean isSessionExpiredCode(String code) {
        return code != null && SESSION_EXPIRED_CODES.contains(code.toUpperCase());
    }

    private boolean isRetryableCode(String code) {
        return code != null && RETRYABLE_CODES.contains(code.toUpperCase());
    }

    private String extractCode(Map<String, Object> map) {
        for (String key : new String[]{"code", "error_code", "errorCode"}) {
            Object v = map.get(key);
            if (v != null && !String.valueOf(v).isBlank()) return String.valueOf(v).trim();
        }
        return null;
    }

    private String extractMessage(Map<String, Object> map) {
        for (String key : new String[]{"error", "message", "msg"}) {
            Object v = map.get(key);
            if (v != null && !String.valueOf(v).isBlank()) return String.valueOf(v).trim();
        }
        return null;
    }

    private BigDecimal extractAuthoritativeBalance(Map<String, Object> resp) {
        for (String key : new String[]{"balance", "amount", "message"}) {
            BigDecimal parsed = tryDecimal(resp.get(key));
            if (parsed != null) return parsed;
        }
        Object data = resp.get("data");
        if (data instanceof Map<?, ?> dataMap) {
            for (String key : new String[]{"balance", "amount", "message"}) {
                BigDecimal parsed = tryDecimal(dataMap.get(key));
                if (parsed != null) return parsed;
            }
        }
        return BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
    }

    private BigDecimal tryDecimal(Object val) {
        if (val == null) return null;
        if (val instanceof Number n) {
            return BigDecimal.valueOf(n.doubleValue()).setScale(2, RoundingMode.HALF_UP);
        }
        if (val instanceof String s) {
            String trimmed = s.trim();
            if (trimmed.matches("-?\\d+(\\.\\d+)?")) {
                return new BigDecimal(trimmed).setScale(2, RoundingMode.HALF_UP);
            }
        }
        return null;
    }
}
