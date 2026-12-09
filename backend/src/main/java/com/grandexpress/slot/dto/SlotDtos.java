package com.grandexpress.slot.dto;

import com.grandexpress.slot.model.SymbolType;
import java.math.BigDecimal;
import java.util.List;

public class SlotDtos {

    public record CellDto(
            SymbolType symbol,
            int wildMultiplier,
            BigDecimal coinValue,
            int coinMultiplier,
            boolean highlighted
    ) {}

    public record CellCoord(int col, int row) {}

    public record WinningLineDto(
            int lineNumber,
            SymbolType symbol,
            int matchCount,
            BigDecimal payout,
            int multiplierApplied,
            List<CellCoord> cells
    ) {}

    public record PaytableEntryDto(
            SymbolType symbol,
            String displayName,
            double pay3,
            double pay4,
            double pay5
    ) {}

    public record GameStateResponse(
            String playerId,
            String username,
            String displayName,
            BigDecimal balance,
            BigDecimal grandJackpot,
            BigDecimal minBet,
            BigDecimal maxBet,
            List<BigDecimal> betOptions,
            boolean gameActive,
            boolean allowDemoTopup,
            int freeSpinsRemaining,
            BigDecimal freeSpinsBetAmount,
            BigDecimal freeSpinsAccumulatedWin,
            List<List<CellDto>> initialGrid,
            List<PaytableEntryDto> paytable
    ) {}

    public record SpinRequest(
            String playerId,
            BigDecimal betAmount,
            boolean turbo,
            String sessionId,
            String token,
            String partnerCode,
            Long gid,
            String userId,
            String username,
            String extsess
    ) {
        public SpinRequest(String playerId, BigDecimal betAmount, boolean turbo) {
            this(playerId, betAmount, turbo, null, null, null, null, null, null, null);
        }

        public SpinRequest(String playerId, BigDecimal betAmount, boolean turbo, String sessionId) {
            this(playerId, betAmount, turbo, sessionId, null, null, null, null, null, null);
        }
    }

    public record SpinResponse(
            Long spinId,
            String betId,
            String sessionId,
            List<List<CellDto>> grid,
            List<WinningLineDto> winningLines,
            BigDecimal betAmount,
            BigDecimal lineWinAmount,
            BigDecimal coinBonusAmount,
            BigDecimal jackpotWinAmount,
            BigDecimal totalPayout,
            BigDecimal winMultiplier,
            String winTier,
            boolean isFreeSpin,
            boolean triggeredFirstClassFeature,
            int freeSpinsAwarded,
            int freeSpinsRemaining,
            BigDecimal freeSpinsAccumulatedWin,
            BigDecimal newBalance,
            BigDecimal grandJackpot
    ) {}

    public record DepositRequest(
            String playerId,
            BigDecimal amount
    ) {}

    public record LateSettlementRequest(
            String token,
            String partnerCode,
            String userId,
            Long gid,
            BigDecimal winAmount,
            String roundId,
            String gameType,
            String extsess
    ) {}
}
