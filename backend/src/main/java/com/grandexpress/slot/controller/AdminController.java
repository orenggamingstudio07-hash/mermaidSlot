package com.grandexpress.slot.controller;

import com.grandexpress.slot.dto.AdminDtos.*;
import com.grandexpress.slot.service.AdminProfitService;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final AdminProfitService adminService;

    public AdminController(AdminProfitService adminService) {
        this.adminService = adminService;
    }

    @PostMapping("/login")
    public AdminLoginResponse login(@RequestBody AdminLoginRequest request) {
        return adminService.login(request);
    }

    @GetMapping("/dashboard")
    public AdminDashboardResponse dashboard(@RequestHeader(value = "Authorization", required = false) String auth) {
        adminService.validateToken(auth);
        return adminService.getDashboard();
    }

    @PutMapping("/profit-config")
    public AdminDashboardResponse updateProfitConfig(
            @RequestHeader(value = "Authorization", required = false) String auth,
            @RequestBody ProfitConfigUpdateRequest request) {
        adminService.validateToken(auth);
        return adminService.updateProfitConfig(request);
    }

    @PostMapping("/jackpot/adjust")
    public AdminDashboardResponse adjustJackpot(
            @RequestHeader(value = "Authorization", required = false) String auth,
            @RequestBody JackpotAdjustRequest request) {
        adminService.validateToken(auth);
        return adminService.adjustJackpot(request);
    }

    @PostMapping("/players/{playerId}/adjust")
    public AdminDashboardResponse adjustPlayer(
            @RequestHeader(value = "Authorization", required = false) String auth,
            @PathVariable String playerId,
            @RequestBody PlayerBalanceAdjustRequest request) {
        adminService.validateToken(auth);
        return adminService.adjustPlayer(playerId, request);
    }

    @PostMapping("/ledger/reset")
    public AdminDashboardResponse resetLedger(@RequestHeader(value = "Authorization", required = false) String auth) {
        adminService.validateToken(auth);
        return adminService.resetLedgerStats();
    }
}
