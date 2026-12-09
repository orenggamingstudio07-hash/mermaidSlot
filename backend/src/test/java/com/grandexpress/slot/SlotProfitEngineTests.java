package com.grandexpress.slot;

import com.grandexpress.slot.dto.AdminDtos.AdminLoginRequest;
import com.grandexpress.slot.dto.AdminDtos.ProfitConfigUpdateRequest;
import com.grandexpress.slot.dto.SlotDtos.SpinRequest;
import com.grandexpress.slot.dto.SlotDtos.SpinResponse;
import com.grandexpress.slot.model.ProfitMode;
import com.grandexpress.slot.service.AdminProfitService;
import com.grandexpress.slot.service.SlotGameService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
class SlotProfitEngineTests {

    @Autowired
    private SlotGameService gameService;

    @Autowired
    private AdminProfitService adminService;

    @Test
    void adminProfitControlEnforcesTargetMarginAcrossSpins() {
        var login = adminService.login(new AdminLoginRequest("admin", "admin123"));
        assertNotNull(login.token());

        // Set aggressive 25% house profit margin (75% RTP)
        adminService.updateProfitConfig(new ProfitConfigUpdateRequest(
                true,
                new BigDecimal("25.00"),
                ProfitMode.AGGRESSIVE_PROFIT,
                new BigDecimal("35.00"),
                new BigDecimal("5.00"),
                new BigDecimal("20.00"),
                new BigDecimal("50.00"),
                new BigDecimal("2.00"),
                new BigDecimal("0.000"),
                new BigDecimal("10.00"),
                new BigDecimal("5000.00"),
                true
        ));

        for (int i = 0; i < 60; i++) {
            SpinResponse resp = gameService.spin(new SpinRequest("player-1", new BigDecimal("100.00"), true));
            assertEquals(5, resp.grid().size());
            assertEquals(3, resp.grid().get(0).size());
        }

        var dash = adminService.getDashboard();
        assertTrue(dash.totalBetVolume().compareTo(BigDecimal.ZERO) > 0);
        assertTrue(dash.netHouseProfit().compareTo(BigDecimal.ZERO) > 0,
                "Expected positive house profit under AGGRESSIVE_PROFIT 25% margin, got: " + dash.netHouseProfit());
        assertTrue(dash.actualProfitMarginPercent().compareTo(new BigDecimal("15.00")) >= 0,
                "Expected actual margin >= 15%, got: " + dash.actualProfitMarginPercent());
    }

    @Test
    void spinPersistsAndReturnsBetIdAndSessionIdInHistory() {
        SpinResponse resp = gameService.spin(new SpinRequest("player-1", new BigDecimal("100.00"), true, "SES-TEST1234"));
        assertNotNull(resp.betId());
        assertTrue(resp.betId().startsWith("BET-"));
        assertEquals("SES-TEST1234", resp.sessionId());

        var history = gameService.getPlayerHistory("player-1", 5);
        assertFalse(history.isEmpty());
        assertEquals(resp.betId(), history.get(0).getBetId());
        assertEquals("SES-TEST1234", history.get(0).getSessionId());
    }
}
