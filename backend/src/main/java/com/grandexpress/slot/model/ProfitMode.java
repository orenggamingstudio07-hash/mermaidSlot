package com.grandexpress.slot.model;

/**
 * Admin-selectable house profit control strategy.
 */
public enum ProfitMode {
    BALANCED("Balanced RTP — Smooth natural variance around target margin"),
    PROFIT_GUARD("Profit Guard — Actively protects target house margin on every spin"),
    AGGRESSIVE_PROFIT("Max House Protection — Strictly caps wins whenever profit dips below target"),
    GENEROUS_PROMO("Promo / High Engagement — Boosts feature & big-win frequency within cap");

    private final String description;

    ProfitMode(String description) {
        this.description = description;
    }

    public String getDescription() {
        return description;
    }
}
