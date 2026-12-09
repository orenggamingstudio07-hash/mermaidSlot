package com.grandexpress.slot.model;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "player_accounts")
public class PlayerAccount {

    @Id
    private String id;

    @Version
    private Long version = 0L;

    @Column(nullable = false, unique = true)
    private String username;

    @Column(nullable = false)
    private String displayName;

    @Column(nullable = false, precision = 14, scale = 2)
    private BigDecimal balance = new BigDecimal("25000.00");

    @Column(nullable = false, precision = 16, scale = 2)
    private BigDecimal totalWagered = BigDecimal.ZERO;

    @Column(nullable = false, precision = 16, scale = 2)
    private BigDecimal totalWon = BigDecimal.ZERO;

    @Column(nullable = false)
    private long totalSpins = 0L;

    @Column(nullable = false)
    private int freeSpinsRemaining = 0;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal freeSpinsBetAmount = new BigDecimal("100.00");

    @Column(nullable = false, precision = 14, scale = 2)
    private BigDecimal freeSpinsAccumulatedWin = BigDecimal.ZERO;

    @Column(nullable = false)
    private boolean active = true;

    @Column(nullable = false)
    private Instant createdAt = Instant.now();

    private Instant lastSpinAt;

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public Long getVersion() { return version; }
    public void setVersion(Long version) { this.version = version; }

    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; }

    public String getDisplayName() { return displayName; }
    public void setDisplayName(String displayName) { this.displayName = displayName; }

    public BigDecimal getBalance() { return balance; }
    public void setBalance(BigDecimal balance) { this.balance = balance; }

    public BigDecimal getTotalWagered() { return totalWagered; }
    public void setTotalWagered(BigDecimal totalWagered) { this.totalWagered = totalWagered; }

    public BigDecimal getTotalWon() { return totalWon; }
    public void setTotalWon(BigDecimal totalWon) { this.totalWon = totalWon; }

    public long getTotalSpins() { return totalSpins; }
    public void setTotalSpins(long totalSpins) { this.totalSpins = totalSpins; }

    public int getFreeSpinsRemaining() { return freeSpinsRemaining; }
    public void setFreeSpinsRemaining(int freeSpinsRemaining) { this.freeSpinsRemaining = freeSpinsRemaining; }

    public BigDecimal getFreeSpinsBetAmount() { return freeSpinsBetAmount; }
    public void setFreeSpinsBetAmount(BigDecimal freeSpinsBetAmount) { this.freeSpinsBetAmount = freeSpinsBetAmount; }

    public BigDecimal getFreeSpinsAccumulatedWin() { return freeSpinsAccumulatedWin; }
    public void setFreeSpinsAccumulatedWin(BigDecimal freeSpinsAccumulatedWin) { this.freeSpinsAccumulatedWin = freeSpinsAccumulatedWin; }

    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }

    public Instant getLastSpinAt() { return lastSpinAt; }
    public void setLastSpinAt(Instant lastSpinAt) { this.lastSpinAt = lastSpinAt; }
}
