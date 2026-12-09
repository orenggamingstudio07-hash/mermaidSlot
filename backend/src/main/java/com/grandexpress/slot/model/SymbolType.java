package com.grandexpress.slot.model;

import java.math.BigDecimal;

/**
 * All reel symbols matching the Grand Express 5x3 luxury Art Deco slot.
 * Payout multipliers are expressed per winning line as a multiple of the total bet
 * (divided across 50 lines internally or expressed directly as total-bet factors).
 */
public enum SymbolType {
    WILD("Wild Mermaid Pearl", true, false, 0.40, 1.60, 6.00),
    COIN("Ocean Pearl Coin", false, true, 0.0, 0.0, 0.0),
    LADY("Mermaid Queen", false, false, 0.30, 1.10, 4.00),
    GENTLEMAN("Poseidon King", false, false, 0.25, 0.90, 3.20),
    PIANO("Sunken Chest", false, false, 0.20, 0.70, 2.50),
    RING("Coral Ruby Ring", false, false, 0.16, 0.55, 1.80),
    COCKTAIL("Pearl Chalices", false, false, 0.14, 0.45, 1.50),
    HEART("Crimson Sea Heart", false, false, 0.08, 0.22, 0.75),
    DIAMOND("Abyssal Diamond", false, false, 0.08, 0.22, 0.75),
    CLUB("Emerald Sea Club", false, false, 0.06, 0.18, 0.60),
    SPADE("Sapphire Sea Spade", false, false, 0.06, 0.18, 0.60);

    private final String displayName;
    private final boolean wild;
    private final boolean bonusCoin;
    private final double pay3Multiplier;
    private final double pay4Multiplier;
    private final double pay5Multiplier;

    SymbolType(String displayName, boolean wild, boolean bonusCoin,
               double pay3Multiplier, double pay4Multiplier, double pay5Multiplier) {
        this.displayName = displayName;
        this.wild = wild;
        this.bonusCoin = bonusCoin;
        this.pay3Multiplier = pay3Multiplier;
        this.pay4Multiplier = pay4Multiplier;
        this.pay5Multiplier = pay5Multiplier;
    }

    public String getDisplayName() {
        return displayName;
    }

    public boolean isWild() {
        return wild;
    }

    public boolean isBonusCoin() {
        return bonusCoin;
    }

    public BigDecimal getPayMultiplier(int count) {
        return switch (count) {
            case 3 -> BigDecimal.valueOf(pay3Multiplier);
            case 4 -> BigDecimal.valueOf(pay4Multiplier);
            case 5 -> BigDecimal.valueOf(pay5Multiplier);
            default -> BigDecimal.ZERO;
        };
    }
}
