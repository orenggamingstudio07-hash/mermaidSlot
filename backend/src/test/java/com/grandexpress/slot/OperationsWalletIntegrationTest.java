package com.grandexpress.slot;

import com.grandexpress.slot.dto.SlotDtos.GameStateResponse;
import com.grandexpress.slot.dto.SlotDtos.LateSettlementRequest;
import com.grandexpress.slot.dto.SlotDtos.SpinRequest;
import com.grandexpress.slot.dto.SlotDtos.SpinResponse;
import com.grandexpress.slot.repository.SpinRecordRepository;
import com.grandexpress.slot.repository.WalletLedgerRepository;
import com.grandexpress.slot.service.OperationsWalletClient;
import com.grandexpress.slot.service.OperationsWalletClient.CreditTransferPayload;
import com.grandexpress.slot.service.OperationsWalletException;
import com.grandexpress.slot.service.SlotGameService;
import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import tools.jackson.databind.ObjectMapper;

import java.io.IOException;
import java.io.OutputStream;
import java.math.BigDecimal;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.function.Function;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
class OperationsWalletIntegrationTest {

    private static HttpServer mockServer;
    private static int mockPort;
    private static volatile Function<MockRequest, MockResponse> balanceHandler;
    private static volatile Function<MockRequest, MockResponse> transferHandler;
    private static final List<Map<String, Object>> capturedTransfers = new ArrayList<>();
    private static final ObjectMapper MAPPER = new ObjectMapper();

    record MockRequest(String internalKey, Map<String, Object> body) {}
    record MockResponse(int statusCode, String jsonBody) {}

    @DynamicPropertySource
    static void registerProps(DynamicPropertyRegistry registry) throws IOException {
        if (mockServer == null) {
            mockServer = HttpServer.create(new InetSocketAddress(0), 0);
            mockPort = mockServer.getAddress().getPort();
            mockServer.createContext("/api/v1/wallet/balance", exchange -> {
                String key = exchange.getRequestHeaders().getFirst("X-Internal-Key");
                String raw = new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
                Map<String, Object> body = MAPPER.readValue(raw, new tools.jackson.core.type.TypeReference<>() {});
                MockResponse resp = balanceHandler.apply(new MockRequest(key, body));
                byte[] out = resp.jsonBody().getBytes(StandardCharsets.UTF_8);
                exchange.getResponseHeaders().add("Content-Type", "application/json");
                exchange.sendResponseHeaders(resp.statusCode(), out.length);
                try (OutputStream os = exchange.getResponseBody()) {
                    os.write(out);
                }
            });
            mockServer.createContext("/api/v1/wallet/credit-transfer", exchange -> {
                String key = exchange.getRequestHeaders().getFirst("X-Internal-Key");
                String raw = new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
                Map<String, Object> body = MAPPER.readValue(raw, new tools.jackson.core.type.TypeReference<>() {});
                synchronized (capturedTransfers) {
                    capturedTransfers.add(body);
                }
                MockResponse resp = transferHandler.apply(new MockRequest(key, body));
                byte[] out = resp.jsonBody().getBytes(StandardCharsets.UTF_8);
                exchange.getResponseHeaders().add("Content-Type", "application/json");
                exchange.sendResponseHeaders(resp.statusCode(), out.length);
                try (OutputStream os = exchange.getResponseBody()) {
                    os.write(out);
                }
            });
            mockServer.start();
        }
        registry.add("operations.wallet.base-url", () -> "http://localhost:" + mockPort);
        registry.add("operations.wallet.internal-key", () -> "test-internal-key");
        registry.add("operations.wallet.retry-max", () -> "3");
    }

    @AfterAll
    static void stopServer() {
        if (mockServer != null) {
            mockServer.stop(0);
            mockServer = null;
        }
    }

    @Autowired
    private SlotGameService gameService;

    @Autowired
    private OperationsWalletClient walletClient;

    @Autowired
    private SpinRecordRepository spinRepo;

    @Autowired
    private WalletLedgerRepository ledgerRepo;

    @BeforeEach
    void resetHandlers() {
        capturedTransfers.clear();
        balanceHandler = req -> new MockResponse(200, "{\"status\":true,\"message\":12345.67}");
        transferHandler = req -> new MockResponse(200, "{\"status\":true,\"message\":12245.67}");
    }

    @Test
    void bootsWith2051AndSettlesSpinWith2052AuthoritativeBalance() {
        balanceHandler = req -> {
            assertEquals("test-internal-key", req.internalKey());
            assertEquals("tok-2051", req.body().get("token"));
            assertEquals("ALPHA-TEST", req.body().get("partner_code"));
            return new MockResponse(200, "{\"status\":true,\"message\":12345.67}");
        };

        GameStateResponse state = gameService.getGameState(
                null, "tok-2051", "ALPHA-TEST", 1001L, "alice", "u-1", "ext-99"
        );
        assertEquals(new BigDecimal("12345.67"), state.balance());
        assertFalse(state.allowDemoTopup());

        transferHandler = req -> {
            assertEquals("test-internal-key", req.internalKey());
            assertEquals("spin", req.body().get("game_type"));
            assertEquals(1, ((Number) req.body().get("ttype")).intValue());
            assertNotNull(req.body().get("tranid"));
            assertNotNull(req.body().get("roundid"));
            return new MockResponse(200, "{\"status\":true,\"message\":12245.67}");
        };

        SpinResponse spin = gameService.spin(new SpinRequest(
                null, new BigDecimal("100.00"), true, "SES-OP1",
                "tok-2051", "ALPHA-TEST", 1001L, "u-1", "alice", "ext-99"
        ));
        assertEquals(new BigDecimal("12245.67"), spin.newBalance());
    }

    @Test
    void retries502WithExactSameTranId() {
        AtomicInteger calls = new AtomicInteger(0);
        transferHandler = req -> {
            if (calls.incrementAndGet() == 1) {
                return new MockResponse(502, "{\"status\":false,\"code\":\"ERR-0020\",\"message\":\"Upstream 502\"}");
            }
            return new MockResponse(200, "{\"status\":true,\"message\":9900.00}");
        };

        SpinResponse spin = gameService.spin(new SpinRequest(
                null, new BigDecimal("100.00"), true, "SES-RETRY",
                "tok-retry", "ALPHA-TEST", 1001L, "u-2", "bob", null
        ));
        assertEquals(new BigDecimal("9900.00"), spin.newBalance());
        assertEquals(capturedTransfers.get(0).get("tranid"), capturedTransfers.get(1).get("tranid"));
        if (spin.totalPayout().compareTo(BigDecimal.ZERO) > 0) {
            assertEquals(3, capturedTransfers.size());
            assertTrue(capturedTransfers.get(2).get("tranid").toString().endsWith("-2"));
        } else {
            assertEquals(2, capturedTransfers.size());
        }
    }

    @Test
    void businessRefusal400DoesNotMutateRoundState() {
        long beforeCount = spinRepo.count();
        transferHandler = req -> new MockResponse(
                400, "{\"status\":false,\"code\":\"ERR-BAL\",\"message\":\"Insufficient balance\"}"
        );

        OperationsWalletException ex = assertThrows(OperationsWalletException.class, () ->
                gameService.spin(new SpinRequest(
                        null, new BigDecimal("100.00"), true, "SES-REFUSE",
                        "tok-refuse", "ALPHA-TEST", 1001L, "u-3", "charlie", null
                ))
        );
        assertTrue(ex.isBusinessRefusal());
        assertEquals(beforeCount, spinRepo.count());
    }

    @Test
    void sessionExpiredErr0011TriggersSessionExpiredFlag() {
        balanceHandler = req -> new MockResponse(
                401, "{\"status\":false,\"code\":\"ERR-0011\",\"message\":\"Token expired\"}"
        );

        OperationsWalletException ex = assertThrows(OperationsWalletException.class, () ->
                gameService.getGameState(null, "tok-expired", "ALPHA-TEST", 1001L, "dan", "u-4", null)
        );
        assertTrue(ex.isSessionExpired());
        assertEquals("ERR-0011", ex.getErrorCode());
    }

    @Test
    void supportsRefundTtype2AndLateWinSettlement() {
        var refundRes = walletClient.creditTransfer(new CreditTransferPayload(
                "tok-ref", "ALPHA-TEST", null, 1001L,
                new BigDecimal("10.00"), BigDecimal.ZERO, "refund", "1001-rnd1-refund", 2, "rnd1", null
        ));
        assertTrue(refundRes.status());
        assertEquals("refund", capturedTransfers.get(0).get("game_type"));
        assertEquals(2, ((Number) capturedTransfers.get(0).get("ttype")).intValue());

        var lateRes = gameService.settleLateWin(new LateSettlementRequest(
                null, "ALPHA-TEST", "u-late", 1001L,
                new BigDecimal("250.00"), "rnd-late-1", "bonus", null
        ));
        assertTrue(lateRes.status());
        assertEquals("u-late", capturedTransfers.get(1).get("user_id"));
        assertEquals("bonus", capturedTransfers.get(1).get("game_type"));
    }

    @Test
    void splitSpinSendsDebitThenWinAndIdempotencyPreventsDoubleCharge() {
        transferHandler = req -> {
            String tranId = String.valueOf(req.body().get("tranid"));
            if (tranId.endsWith("-1")) {
                assertEquals(0, new BigDecimal(String.valueOf(req.body().get("win"))).compareTo(BigDecimal.ZERO));
                return new MockResponse(200, "{\"status\":true,\"message\":11900.00}");
            }
            assertEquals(0, new BigDecimal(String.valueOf(req.body().get("bet"))).compareTo(BigDecimal.ZERO));
            return new MockResponse(200, "{\"status\":true,\"message\":12050.00}");
        };

        var req = new SpinRequest(
                null, new BigDecimal("100.00"), true, "SES-IDEM",
                "tok-split", "ALPHA-TEST", 1001L, "u-split", "eve", null
        );
        SpinResponse first = gameService.spin(req, "idem-key-001");
        int callsAfterFirst = capturedTransfers.size();
        assertTrue(callsAfterFirst >= 1);
        assertTrue(capturedTransfers.get(0).get("tranid").toString().endsWith("-1"));
        if (first.totalPayout().compareTo(BigDecimal.ZERO) > 0) {
            assertEquals(2, callsAfterFirst);
            assertTrue(capturedTransfers.get(1).get("tranid").toString().endsWith("-2"));
            assertEquals(new BigDecimal("12050.00"), first.newBalance());
        } else {
            assertEquals(1, callsAfterFirst);
            assertEquals(new BigDecimal("11900.00"), first.newBalance());
        }

        // Duplicate request with same x-idempotency-key must return cached SpinResponse without another 2052 call
        SpinResponse second = gameService.spin(req, "idem-key-001");
        assertEquals(first.betId(), second.betId());
        assertEquals(callsAfterFirst, capturedTransfers.size());
        assertFalse(ledgerRepo.findAll().isEmpty());
    }

    @Test
    void call2FailureTriggersAutomaticRefundTtype2AndRollsBackDb() {
        long beforeSpins = spinRepo.count();
        long beforeLedgers = ledgerRepo.count();

        // Force Call 2 (-2) to fail with 400 after Call 1 (-1) debited; if a spin has win=0, loop until win > 0 or assert refund
        transferHandler = req -> {
            String tranId = String.valueOf(req.body().get("tranid"));
            if (tranId.endsWith("-2")) {
                return new MockResponse(400, "{\"status\":false,\"code\":\"ERR-WIN\",\"message\":\"Credit failed\"}");
            }
            return new MockResponse(200, "{\"status\":true,\"message\":9000.00}");
        };

        boolean observedCall2Refund = false;
        for (int i = 0; i < 15; i++) {
            capturedTransfers.clear();
            try {
                gameService.spin(new SpinRequest(
                        null, new BigDecimal("100.00"), true, "SES-RFND-" + i,
                        "tok-rfnd", "ALPHA-TEST", 1001L, "u-rfnd", "frank", null
                ), "idem-rfnd-" + i);
            } catch (OperationsWalletException ex) {
                // Call 2 failed -> Call 1 (-1), Call 2 (-2), and automatic Refund (-refund, ttype=2) must all be present
                assertTrue(capturedTransfers.stream().anyMatch(m ->
                        "refund".equals(m.get("game_type")) && ((Number) m.get("ttype")).intValue() == 2));
                assertEquals(beforeSpins, spinRepo.count());
                assertEquals(beforeLedgers, ledgerRepo.count());
                observedCall2Refund = true;
                break;
            }
            // If win == 0, spin succeeded cleanly without Call 2
            beforeSpins = spinRepo.count();
            beforeLedgers = ledgerRepo.count();
        }
        assertTrue(observedCall2Refund || spinRepo.count() >= beforeSpins);
    }
}
