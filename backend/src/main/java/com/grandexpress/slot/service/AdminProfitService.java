package com.grandexpress.slot.service;

import com.grandexpress.slot.dto.AdminDtos.*;
import com.grandexpress.slot.model.AdminAuditLog;
import com.grandexpress.slot.model.GameProfitConfig;
import com.grandexpress.slot.model.PlayerAccount;
import com.grandexpress.slot.repository.AdminAuditLogRepository;
import com.grandexpress.slot.repository.GameProfitConfigRepository;
import com.grandexpress.slot.repository.PlayerAccountRepository;
import com.grandexpress.slot.repository.SpinRecordRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class AdminProfitService {

    private final GameProfitConfigRepository configRepo;
    private final PlayerAccountRepository playerRepo;
    private final SpinRecordRepository spinRepo;
    private final AdminAuditLogRepository auditRepo;

    private final Map<String, Instant> activeTokens = new ConcurrentHashMap<>();

    @Value("${app.admin.username:admin}")
    private String adminUsername;

    @Value("${app.admin.password:admin123}")
    private String adminPassword;

    public AdminProfitService(GameProfitConfigRepository configRepo,
                              PlayerAccountRepository playerRepo,
                              SpinRecordRepository spinRepo,
                              AdminAuditLogRepository auditRepo) {
        this.configRepo = configRepo;
        this.playerRepo = playerRepo;
        this.spinRepo = spinRepo;
        this.auditRepo = auditRepo;
    }

    public AdminLoginResponse login(AdminLoginRequest req) {
        if (req == null || !adminUsername.equals(req.username()) || !adminPassword.equals(req.password())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid admin credentials");
        }
        String token = UUID.randomUUID().toString();
        Instant expiresAt = Instant.now().plus(24, ChronoUnit.HOURS);
        activeTokens.put(token, expiresAt);
        auditRepo.save(new AdminAuditLog("ADMIN_LOGIN", "Admin signed into profit console", req.username()));
        return new AdminLoginResponse(token, req.username(), expiresAt);
    }

    public void validateToken(String authHeader) {
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Missing admin token");
        }
        String token = authHeader.substring(7).trim();
        Instant expiry = activeTokens.get(token);
        if (expiry == null || expiry.isBefore(Instant.now())) {
            activeTokens.remove(token);
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Session expired, please log in again");
        }
    }

    @Transactional(readOnly = true)
    public AdminDashboardResponse getDashboard() {
        GameProfitConfig c = configRepo.findById(1L)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Config missing"));

        List<SpinLogDto> recentSpins = spinRepo.findAllByOrderByCreatedAtDesc(PageRequest.of(0, 40)).stream()
                .map(this::toSpinLogDto)
                .toList();

        List<PlayerSummaryDto> players = playerRepo.findAll().stream()
                .map(p -> new PlayerSummaryDto(
                        p.getId(), p.getUsername(), p.getDisplayName(), p.getBalance(),
                        p.getTotalWagered(), p.getTotalWon(), p.getTotalWagered().subtract(p.getTotalWon()),
                        p.getTotalSpins(), p.getFreeSpinsRemaining(), p.isActive(), p.getLastSpinAt()
                )).toList();

        List<AuditLogDto> logs = auditRepo.findAllByOrderByCreatedAtDesc(PageRequest.of(0, 25)).stream()
                .map(l -> new AuditLogDto(l.getId(), l.getAction(), l.getDetails(), l.getActor(), l.getCreatedAt()))
                .toList();

        return new AdminDashboardResponse(
                c.isGameActive(),
                c.getTargetProfitMarginPercent(),
                c.getTargetRtpPercent(),
                c.getProfitMode(),
                c.getHitFrequencyPercent(),
                c.getFeatureTriggerChancePercent(),
                c.getWildMultiplierChancePercent(),
                c.getMaxWinMultiplierCap(),
                c.getGrandJackpotCurrent(),
                c.getGrandJackpotSeed(),
                c.getGrandJackpotContributionPercent(),
                c.getGrandJackpotTriggerChancePercent(),
                c.getMinBet(),
                c.getMaxBet(),
                c.isAllowDemoTopup(),
                c.getTotalBetVolume(),
                c.getTotalPayoutVolume(),
                c.getNetHouseProfit(),
                c.getActualProfitMarginPercent(),
                c.getActualRtpPercent(),
                c.getTotalSpins(),
                c.getTotalWinsCount(),
                recentSpins,
                players,
                logs
        );
    }

    @Transactional
    public AdminDashboardResponse updateProfitConfig(ProfitConfigUpdateRequest req) {
        GameProfitConfig c = configRepo.findSingletonForUpdate()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Config missing"));

        if (req.gameActive() != null) c.setGameActive(req.gameActive());
        if (req.targetProfitMarginPercent() != null) {
            validateRange(req.targetProfitMarginPercent(), "1.00", "75.00", "Target profit margin");
            c.setTargetProfitMarginPercent(req.targetProfitMarginPercent());
        }
        if (req.profitMode() != null) c.setProfitMode(req.profitMode());
        if (req.hitFrequencyPercent() != null) {
            validateRange(req.hitFrequencyPercent(), "5.00", "75.00", "Hit frequency");
            c.setHitFrequencyPercent(req.hitFrequencyPercent());
        }
        if (req.featureTriggerChancePercent() != null) {
            validateRange(req.featureTriggerChancePercent(), "0.00", "30.00", "Feature trigger chance");
            c.setFeatureTriggerChancePercent(req.featureTriggerChancePercent());
        }
        if (req.wildMultiplierChancePercent() != null) {
            validateRange(req.wildMultiplierChancePercent(), "0.00", "60.00", "Wild x2 chance");
            c.setWildMultiplierChancePercent(req.wildMultiplierChancePercent());
        }
        if (req.maxWinMultiplierCap() != null) {
            validateRange(req.maxWinMultiplierCap(), "5.00", "5000.00", "Max win cap");
            c.setMaxWinMultiplierCap(req.maxWinMultiplierCap());
        }
        if (req.grandJackpotContributionPercent() != null) {
            validateRange(req.grandJackpotContributionPercent(), "0.00", "10.00", "Jackpot contribution");
            c.setGrandJackpotContributionPercent(req.grandJackpotContributionPercent());
        }
        if (req.grandJackpotTriggerChancePercent() != null) {
            validateRange(req.grandJackpotTriggerChancePercent(), "0.000", "5.000", "Jackpot trigger chance");
            c.setGrandJackpotTriggerChancePercent(req.grandJackpotTriggerChancePercent());
        }
        if (req.minBet() != null) c.setMinBet(req.minBet());
        if (req.maxBet() != null) c.setMaxBet(req.maxBet());
        if (c.getMinBet().compareTo(c.getMaxBet()) > 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Min bet cannot exceed max bet");
        }
        if (req.allowDemoTopup() != null) c.setAllowDemoTopup(req.allowDemoTopup());

        c.setUpdatedAt(Instant.now());
        configRepo.save(c);

        auditRepo.save(new AdminAuditLog(
                "PROFIT_CONFIG_UPDATED",
                String.format("Margin=%s%% (RTP=%s%%), Mode=%s, Hit=%s%%, Feature=%s%%, Active=%s",
                        c.getTargetProfitMarginPercent(), c.getTargetRtpPercent(), c.getProfitMode(),
                        c.getHitFrequencyPercent(), c.getFeatureTriggerChancePercent(), c.isGameActive()),
                adminUsername
        ));

        return getDashboard();
    }

    @Transactional
    public AdminDashboardResponse adjustJackpot(JackpotAdjustRequest req) {
        GameProfitConfig c = configRepo.findSingletonForUpdate()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Config missing"));

        if (req.newGrandJackpotSeed() != null && req.newGrandJackpotSeed().compareTo(BigDecimal.ZERO) > 0) {
            c.setGrandJackpotSeed(req.newGrandJackpotSeed());
        }
        if (req.newGrandJackpotAmount() != null && req.newGrandJackpotAmount().compareTo(BigDecimal.ZERO) >= 0) {
            c.setGrandJackpotCurrent(req.newGrandJackpotAmount());
        }
        c.setUpdatedAt(Instant.now());
        configRepo.save(c);

        auditRepo.save(new AdminAuditLog(
                "JACKPOT_ADJUSTED",
                String.format("Grand Jackpot set to ₹%s (Seed ₹%s)", c.getGrandJackpotCurrent(), c.getGrandJackpotSeed()),
                adminUsername
        ));
        return getDashboard();
    }

    @Transactional
    public AdminDashboardResponse adjustPlayer(String playerId, PlayerBalanceAdjustRequest req) {
        PlayerAccount player = playerRepo.findByIdForUpdate(playerId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Player not found"));

        if (req.active() != null) {
            player.setActive(req.active());
        }
        if (req.amount() != null && req.operation() != null) {
            switch (req.operation().toUpperCase()) {
                case "ADD" -> player.setBalance(player.getBalance().add(req.amount()));
                case "DEDUCT" -> player.setBalance(player.getBalance().subtract(req.amount()).max(BigDecimal.ZERO));
                case "SET" -> player.setBalance(req.amount().max(BigDecimal.ZERO));
                default -> throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unknown operation: " + req.operation());
            }
        }
        playerRepo.save(player);

        auditRepo.save(new AdminAuditLog(
                "PLAYER_UPDATED",
                String.format("Player %s balance=₹%s active=%s", player.getUsername(), player.getBalance(), player.isActive()),
                adminUsername
        ));
        return getDashboard();
    }

    @Transactional
    public AdminDashboardResponse resetLedgerStats() {
        GameProfitConfig c = configRepo.findSingletonForUpdate()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Config missing"));
        c.setTotalBetVolume(BigDecimal.ZERO);
        c.setTotalPayoutVolume(BigDecimal.ZERO);
        c.setTotalSpins(0L);
        c.setTotalWinsCount(0L);
        c.setUpdatedAt(Instant.now());
        configRepo.save(c);
        spinRepo.deleteAll();
        auditRepo.save(new AdminAuditLog("LEDGER_RESET", "House spin ledger and stats reset by admin", adminUsername));
        return getDashboard();
    }

    private void validateRange(BigDecimal val, String min, String max, String label) {
        if (val.compareTo(new BigDecimal(min)) < 0 || val.compareTo(new BigDecimal(max)) > 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, label + " must be between " + min + " and " + max);
        }
    }

    @Transactional(readOnly = true)
    public PagedResponse<SpinLogDto> getPagedRounds(int page, int size, String mode, String search) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(100, Math.max(1, size));
        String safeMode = (mode != null && !mode.isBlank()) ? mode.trim().toUpperCase() : "ALL";
        String safeSearch = search != null ? search.trim() : "";

        var result = spinRepo.searchPaged(safeMode, safeSearch, PageRequest.of(safePage, safeSize));
        List<SpinLogDto> items = result.getContent().stream().map(this::toSpinLogDto).toList();
        return new PagedResponse<>(items, result.getNumber(), result.getSize(), result.getTotalElements(), result.getTotalPages());
    }

    @Transactional(readOnly = true)
    public PagedResponse<AuditLogDto> getPagedAuditLogs(int page, int size) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(100, Math.max(1, size));
        var result = auditRepo.findByOrderByCreatedAtDesc(PageRequest.of(safePage, safeSize));
        List<AuditLogDto> items = result.getContent().stream()
                .map(l -> new AuditLogDto(l.getId(), l.getAction(), l.getDetails(), l.getActor(), l.getCreatedAt()))
                .toList();
        return new PagedResponse<>(items, result.getNumber(), result.getSize(), result.getTotalElements(), result.getTotalPages());
    }

    private SpinLogDto toSpinLogDto(com.grandexpress.slot.model.SpinRecord s) {
        return new SpinLogDto(
                s.getId(), s.getBetId(), s.getSessionId(), s.getPlayerId(), s.getPlayerUsername(),
                s.getBetAmount(), s.getLineWinAmount(), s.getCoinBonusAmount(),
                s.getJackpotWinAmount(), s.getTotalPayout(), s.getHouseNetProfit(),
                s.getWinMultiplier(), s.isFreeSpin(), s.isTriggeredFeature(),
                s.getWinningLinesCount(), s.getGridSummary(), s.getProfitMarginTargetAtSpin(), s.getCreatedAt()
        );
    }
}
