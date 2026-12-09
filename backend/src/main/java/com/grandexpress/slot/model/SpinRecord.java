package com.grandexpress.slot.model;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "spin_records", indexes = {
    @Index(name = "idx_spin_player_created", columnList = "playerId,createdAt"),
    @Index(name = "idx_spin_created", columnList = "createdAt"),
    @Index(name = "idx_spin_session", columnList = "sessionId"),
    @Index(name = "idx_spin_bet_id", columnList = "betId")
})
public class SpinRecord {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(length = 64)
    private String betId;

    @Column(length = 64)
    private String sessionId;

    @Column(nullable = false)
    private String playerId;

    @Column(nullable = false)
    private String playerUsername;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal betAmount;

    @Column(nullable = false, precision = 14, scale = 2)
    private BigDecimal lineWinAmount;

    @Column(nullable = false, precision = 14, scale = 2)
    private BigDecimal coinBonusAmount;

    @Column(nullable = false, precision = 14, scale = 2)
    private BigDecimal jackpotWinAmount;

    @Column(nullable = false, precision = 14, scale = 2)
    private BigDecimal totalPayout;

    @Column(nullable = false, precision = 14, scale = 2)
    private BigDecimal houseNetProfit;

    @Column(nullable = false, precision = 8, scale = 2)
    private BigDecimal winMultiplier;

    @Column(nullable = false)
    private boolean freeSpin;

    @Column(nullable = false)
    private boolean triggeredFeature;

    @Column(nullable = false)
    private int winningLinesCount;

    @Column(nullable = false, length = 1000)
    private String gridSummary;

    @Column(nullable = false, precision = 5, scale = 2)
    private BigDecimal profitMarginTargetAtSpin;

    @Column(nullable = false)
    private Instant createdAt = Instant.now();

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getBetId() {
        if (betId != null && !betId.isBlank()) return betId;
        return id != null ? String.format("BET-%06d", id) : "BET-PENDING";
    }
    public void setBetId(String betId) { this.betId = betId; }

    public String getSessionId() {
        return (sessionId != null && !sessionId.isBlank()) ? sessionId : "SES-LEGACY";
    }
    public void setSessionId(String sessionId) { this.sessionId = sessionId; }

    public String getPlayerId() { return playerId; }
    public void setPlayerId(String playerId) { this.playerId = playerId; }

    public String getPlayerUsername() { return playerUsername; }
    public void setPlayerUsername(String playerUsername) { this.playerUsername = playerUsername; }

    public BigDecimal getBetAmount() { return betAmount; }
    public void setBetAmount(BigDecimal betAmount) { this.betAmount = betAmount; }

    public BigDecimal getLineWinAmount() { return lineWinAmount; }
    public void setLineWinAmount(BigDecimal lineWinAmount) { this.lineWinAmount = lineWinAmount; }

    public BigDecimal getCoinBonusAmount() { return coinBonusAmount; }
    public void setCoinBonusAmount(BigDecimal coinBonusAmount) { this.coinBonusAmount = coinBonusAmount; }

    public BigDecimal getJackpotWinAmount() { return jackpotWinAmount; }
    public void setJackpotWinAmount(BigDecimal jackpotWinAmount) { this.jackpotWinAmount = jackpotWinAmount; }

    public BigDecimal getTotalPayout() { return totalPayout; }
    public void setTotalPayout(BigDecimal totalPayout) { this.totalPayout = totalPayout; }

    public BigDecimal getHouseNetProfit() { return houseNetProfit; }
    public void setHouseNetProfit(BigDecimal houseNetProfit) { this.houseNetProfit = houseNetProfit; }

    public BigDecimal getWinMultiplier() { return winMultiplier; }
    public void setWinMultiplier(BigDecimal winMultiplier) { this.winMultiplier = winMultiplier; }

    public boolean isFreeSpin() { return freeSpin; }
    public void setFreeSpin(boolean freeSpin) { this.freeSpin = freeSpin; }

    public boolean isTriggeredFeature() { return triggeredFeature; }
    public void setTriggeredFeature(boolean triggeredFeature) { this.triggeredFeature = triggeredFeature; }

    public int getWinningLinesCount() { return winningLinesCount; }
    public void setWinningLinesCount(int winningLinesCount) { this.winningLinesCount = winningLinesCount; }

    public String getGridSummary() { return gridSummary; }
    public void setGridSummary(String gridSummary) { this.gridSummary = gridSummary; }

    public BigDecimal getProfitMarginTargetAtSpin() { return profitMarginTargetAtSpin; }
    public void setProfitMarginTargetAtSpin(BigDecimal profitMarginTargetAtSpin) { this.profitMarginTargetAtSpin = profitMarginTargetAtSpin; }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
