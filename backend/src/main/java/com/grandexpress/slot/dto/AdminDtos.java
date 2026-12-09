package com.grandexpress.slot.dto;

import com.grandexpress.slot.model.ProfitMode;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public class AdminDtos {

    public record AdminLoginRequest(String username, String password) {}

    public record AdminLoginResponse(String token, String username, Instant expiresAt) {}

    public record ProfitConfigUpdateRequest(
            Boolean gameActive,
            BigDecimal targetProfitMarginPercent,
            ProfitMode profitMode,
            BigDecimal hitFrequencyPercent,
            BigDecimal featureTriggerChancePercent,
            BigDecimal wildMultiplierChancePercent,
            BigDecimal maxWinMultiplierCap,
            BigDecimal grandJackpotContributionPercent,
            BigDecimal grandJackpotTriggerChancePercent,
            BigDecimal minBet,
            BigDecimal maxBet,
            Boolean allowDemoTopup
    ) {}

    public record JackpotAdjustRequest(
            BigDecimal newGrandJackpotAmount,
            BigDecimal newGrandJackpotSeed
    ) {}

    public record PlayerBalanceAdjustRequest(
            BigDecimal amount,
            String operation, // "ADD", "DEDUCT", "SET"
            Boolean active
    ) {}

    public record SpinLogDto(
            Long id,
            String betId,
            String sessionId,
            String playerId,
            String playerUsername,
            BigDecimal betAmount,
            BigDecimal lineWinAmount,
            BigDecimal coinBonusAmount,
            BigDecimal jackpotWinAmount,
            BigDecimal totalPayout,
            BigDecimal houseNetProfit,
            BigDecimal winMultiplier,
            boolean freeSpin,
            boolean triggeredFeature,
            int winningLinesCount,
            String gridSummary,
            BigDecimal profitMarginTargetAtSpin,
            Instant createdAt
    ) {}

    public record PagedResponse<T>(
            List<T> items,
            int page,
            int size,
            long totalElements,
            int totalPages
    ) {}

    public record PlayerSummaryDto(
            String id,
            String username,
            String displayName,
            BigDecimal balance,
            BigDecimal totalWagered,
            BigDecimal totalWon,
            BigDecimal houseProfitFromPlayer,
            long totalSpins,
            int freeSpinsRemaining,
            boolean active,
            Instant lastSpinAt
    ) {}

    public record AuditLogDto(
            Long id,
            String action,
            String details,
            String actor,
            Instant createdAt
    ) {}

    public record AdminDashboardResponse(
            boolean gameActive,
            BigDecimal targetProfitMarginPercent,
            BigDecimal targetRtpPercent,
            ProfitMode profitMode,
            BigDecimal hitFrequencyPercent,
            BigDecimal featureTriggerChancePercent,
            BigDecimal wildMultiplierChancePercent,
            BigDecimal maxWinMultiplierCap,
            BigDecimal grandJackpotCurrent,
            BigDecimal grandJackpotSeed,
            BigDecimal grandJackpotContributionPercent,
            BigDecimal grandJackpotTriggerChancePercent,
            BigDecimal minBet,
            BigDecimal maxBet,
            boolean allowDemoTopup,
            BigDecimal totalBetVolume,
            BigDecimal totalPayoutVolume,
            BigDecimal netHouseProfit,
            BigDecimal actualProfitMarginPercent,
            BigDecimal actualRtpPercent,
            long totalSpins,
            long totalWinsCount,
            List<SpinLogDto> recentSpins,
            List<PlayerSummaryDto> players,
            List<AuditLogDto> auditLogs
    ) {}
}
