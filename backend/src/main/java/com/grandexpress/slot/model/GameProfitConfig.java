package com.grandexpress.slot.model;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;

@Entity
@Table(name = "game_profit_config")
public class GameProfitConfig {

    @Id
    private Long id = 1L;

    @Column(nullable = false)
    private boolean gameActive = true;

    @Column(nullable = false, precision = 5, scale = 2)
    private BigDecimal targetProfitMarginPercent = new BigDecimal("15.00");

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ProfitMode profitMode = ProfitMode.PROFIT_GUARD;

    @Column(nullable = false, precision = 5, scale = 2)
    private BigDecimal hitFrequencyPercent = new BigDecimal("35.00");

    @Column(nullable = false, precision = 5, scale = 2)
    private BigDecimal featureTriggerChancePercent = new BigDecimal("6.00");

    @Column(nullable = false, precision = 5, scale = 2)
    private BigDecimal wildMultiplierChancePercent = new BigDecimal("22.00");

    @Column(nullable = false, precision = 8, scale = 2)
    private BigDecimal maxWinMultiplierCap = new BigDecimal("250.00");

    @Column(nullable = false, precision = 14, scale = 2)
    private BigDecimal grandJackpotCurrent = new BigDecimal("140000.00");

    @Column(nullable = false, precision = 14, scale = 2)
    private BigDecimal grandJackpotSeed = new BigDecimal("140000.00");

    @Column(nullable = false, precision = 5, scale = 2)
    private BigDecimal grandJackpotContributionPercent = new BigDecimal("2.00");

    @Column(nullable = false, precision = 5, scale = 3)
    private BigDecimal grandJackpotTriggerChancePercent = new BigDecimal("0.050");

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal minBet = new BigDecimal("10.00");

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal maxBet = new BigDecimal("5000.00");

    @Column(nullable = false)
    private boolean allowDemoTopup = true;

    @Column(nullable = false, precision = 16, scale = 2)
    private BigDecimal totalBetVolume = BigDecimal.ZERO;

    @Column(nullable = false, precision = 16, scale = 2)
    private BigDecimal totalPayoutVolume = BigDecimal.ZERO;

    @Column(nullable = false)
    private long totalSpins = 0L;

    @Column(nullable = false)
    private long totalWinsCount = 0L;

    @Column(nullable = false)
    private Instant updatedAt = Instant.now();

    public BigDecimal getTargetRtpPercent() {
        return new BigDecimal("100.00").subtract(targetProfitMarginPercent).max(BigDecimal.ZERO);
    }

    public BigDecimal getNetHouseProfit() {
        return totalBetVolume.subtract(totalPayoutVolume);
    }

    public BigDecimal getActualProfitMarginPercent() {
        if (totalBetVolume.compareTo(BigDecimal.ZERO) <= 0) {
            return targetProfitMarginPercent;
        }
        return getNetHouseProfit()
                .multiply(new BigDecimal("100"))
                .divide(totalBetVolume, 2, RoundingMode.HALF_UP);
    }

    public BigDecimal getActualRtpPercent() {
        if (totalBetVolume.compareTo(BigDecimal.ZERO) <= 0) {
            return getTargetRtpPercent();
        }
        return totalPayoutVolume
                .multiply(new BigDecimal("100"))
                .divide(totalBetVolume, 2, RoundingMode.HALF_UP);
    }

    // Getters & Setters
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public boolean isGameActive() { return gameActive; }
    public void setGameActive(boolean gameActive) { this.gameActive = gameActive; }

    public BigDecimal getTargetProfitMarginPercent() { return targetProfitMarginPercent; }
    public void setTargetProfitMarginPercent(BigDecimal targetProfitMarginPercent) { this.targetProfitMarginPercent = targetProfitMarginPercent; }

    public ProfitMode getProfitMode() { return profitMode; }
    public void setProfitMode(ProfitMode profitMode) { this.profitMode = profitMode; }

    public BigDecimal getHitFrequencyPercent() { return hitFrequencyPercent; }
    public void setHitFrequencyPercent(BigDecimal hitFrequencyPercent) { this.hitFrequencyPercent = hitFrequencyPercent; }

    public BigDecimal getFeatureTriggerChancePercent() { return featureTriggerChancePercent; }
    public void setFeatureTriggerChancePercent(BigDecimal featureTriggerChancePercent) { this.featureTriggerChancePercent = featureTriggerChancePercent; }

    public BigDecimal getWildMultiplierChancePercent() { return wildMultiplierChancePercent; }
    public void setWildMultiplierChancePercent(BigDecimal wildMultiplierChancePercent) { this.wildMultiplierChancePercent = wildMultiplierChancePercent; }

    public BigDecimal getMaxWinMultiplierCap() { return maxWinMultiplierCap; }
    public void setMaxWinMultiplierCap(BigDecimal maxWinMultiplierCap) { this.maxWinMultiplierCap = maxWinMultiplierCap; }

    public BigDecimal getGrandJackpotCurrent() { return grandJackpotCurrent; }
    public void setGrandJackpotCurrent(BigDecimal grandJackpotCurrent) { this.grandJackpotCurrent = grandJackpotCurrent; }

    public BigDecimal getGrandJackpotSeed() { return grandJackpotSeed; }
    public void setGrandJackpotSeed(BigDecimal grandJackpotSeed) { this.grandJackpotSeed = grandJackpotSeed; }

    public BigDecimal getGrandJackpotContributionPercent() { return grandJackpotContributionPercent; }
    public void setGrandJackpotContributionPercent(BigDecimal grandJackpotContributionPercent) { this.grandJackpotContributionPercent = grandJackpotContributionPercent; }

    public BigDecimal getGrandJackpotTriggerChancePercent() { return grandJackpotTriggerChancePercent; }
    public void setGrandJackpotTriggerChancePercent(BigDecimal grandJackpotTriggerChancePercent) { this.grandJackpotTriggerChancePercent = grandJackpotTriggerChancePercent; }

    public BigDecimal getMinBet() { return minBet; }
    public void setMinBet(BigDecimal minBet) { this.minBet = minBet; }

    public BigDecimal getMaxBet() { return maxBet; }
    public void setMaxBet(BigDecimal maxBet) { this.maxBet = maxBet; }

    public boolean isAllowDemoTopup() { return allowDemoTopup; }
    public void setAllowDemoTopup(boolean allowDemoTopup) { this.allowDemoTopup = allowDemoTopup; }

    public BigDecimal getTotalBetVolume() { return totalBetVolume; }
    public void setTotalBetVolume(BigDecimal totalBetVolume) { this.totalBetVolume = totalBetVolume; }

    public BigDecimal getTotalPayoutVolume() { return totalPayoutVolume; }
    public void setTotalPayoutVolume(BigDecimal totalPayoutVolume) { this.totalPayoutVolume = totalPayoutVolume; }

    public long getTotalSpins() { return totalSpins; }
    public void setTotalSpins(long totalSpins) { this.totalSpins = totalSpins; }

    public long getTotalWinsCount() { return totalWinsCount; }
    public void setTotalWinsCount(long totalWinsCount) { this.totalWinsCount = totalWinsCount; }

    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
