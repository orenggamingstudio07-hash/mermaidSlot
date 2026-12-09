package com.grandexpress.slot.engine;

import com.grandexpress.slot.dto.SlotDtos.CellCoord;
import com.grandexpress.slot.dto.SlotDtos.CellDto;
import com.grandexpress.slot.dto.SlotDtos.WinningLineDto;
import com.grandexpress.slot.model.SymbolType;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.List;

/**
 * Defines all 50 paylines on a 5x3 slot matrix (col 0..4, row 0..2)
 * and evaluates left-to-right line wins with Wild & x2 multipliers.
 */
public final class PaylineDefinitions {

    private PaylineDefinitions() {}

    // 50 unique 5-reel paylines (each array holds row index 0..2 for columns 0..4)
    public static final int[][] PAYLINES = {
        {1, 1, 1, 1, 1}, // 1: Middle straight
        {0, 0, 0, 0, 0}, // 2: Top straight
        {2, 2, 2, 2, 2}, // 3: Bottom straight
        {0, 1, 2, 1, 0}, // 4: V-shape
        {2, 1, 0, 1, 2}, // 5: Inverted V
        {0, 0, 1, 2, 2}, // 6: Step down
        {2, 2, 1, 0, 0}, // 7: Step up
        {1, 0, 0, 0, 1}, // 8: Top arch
        {1, 2, 2, 2, 1}, // 9: Bottom arch
        {0, 1, 1, 1, 0}, // 10: Shallow V
        {2, 1, 1, 1, 2}, // 11: Shallow dome
        {1, 0, 1, 2, 1}, // 12: Wave up-down
        {1, 2, 1, 0, 1}, // 13: Wave down-up
        {0, 1, 0, 1, 0}, // 14: Zigzag top
        {2, 1, 2, 1, 2}, // 15: Zigzag bottom
        {1, 1, 0, 1, 1}, // 16: Center peak
        {1, 1, 2, 1, 1}, // 17: Center dip
        {0, 2, 0, 2, 0}, // 18: Deep zigzag A
        {2, 0, 2, 0, 2}, // 19: Deep zigzag B
        {0, 0, 2, 0, 0}, // 20: Top drop
        {2, 2, 0, 2, 2}, // 21: Bottom spike
        {0, 2, 2, 2, 0}, // 22: Bucket
        {2, 0, 0, 0, 2}, // 23: Hat
        {1, 0, 1, 0, 1}, // 24: Mid-top saw
        {1, 2, 1, 2, 1}, // 25: Mid-bot saw
        {0, 0, 1, 0, 0}, // 26: Top notch
        {2, 2, 1, 2, 2}, // 27: Bottom notch
        {0, 1, 2, 2, 2}, // 28: Slide down
        {2, 1, 0, 0, 0}, // 29: Climb up
        {0, 0, 0, 1, 2}, // 30: Late drop
        {2, 2, 2, 1, 0}, // 31: Late climb
        {1, 0, 2, 0, 1}, // 32: Diamond A
        {1, 2, 0, 2, 1}, // 33: Diamond B
        {0, 2, 1, 2, 0}, // 34: M-shape
        {2, 0, 1, 0, 2}, // 35: W-shape
        {1, 1, 0, 0, 1}, // 36: Right peak
        {1, 1, 2, 2, 1}, // 37: Right dip
        {0, 1, 1, 0, 1}, // 38: Step wave A
        {2, 1, 1, 2, 1}, // 39: Step wave B
        {1, 0, 0, 1, 2}, // 40: Crest drop
        {1, 2, 2, 1, 0}, // 41: Trough climb
        {0, 2, 1, 0, 2}, // 42: Cross A
        {2, 0, 1, 2, 0}, // 43: Cross B
        {0, 1, 0, 2, 1}, // 44: Cascade A
        {2, 1, 2, 0, 1}, // 45: Cascade B
        {1, 0, 2, 1, 0}, // 46: Plunge A
        {1, 2, 0, 1, 2}, // 47: Plunge B
        {0, 0, 1, 1, 2}, // 48: Gentle descent
        {2, 2, 1, 1, 0}, // 49: Gentle ascent
        {1, 2, 0, 1, 1}  // 50: Express special
    };

    public record GridEvaluation(
            List<WinningLineDto> winningLines,
            BigDecimal lineWinAmount,
            BigDecimal coinBonusAmount,
            int coinCount,
            boolean triggeredFeature
    ) {}

    public static GridEvaluation evaluate(CellDto[][] grid, BigDecimal betAmount, boolean isFreeSpin) {
        List<WinningLineDto> winningLines = new ArrayList<>();
        BigDecimal totalLineWin = BigDecimal.ZERO;

        for (int lineIdx = 0; lineIdx < PAYLINES.length; lineIdx++) {
            int[] rows = PAYLINES[lineIdx];
            SymbolType target = null;
            int matchCount = 0;
            int wildMultiplierProduct = 1;
            List<CellCoord> matchedCoords = new ArrayList<>();

            for (int col = 0; col < 5; col++) {
                CellDto cell = grid[col][rows[col]];
                SymbolType sym = cell.symbol();
                if (sym.isBonusCoin()) {
                    break;
                }
                if (sym.isWild()) {
                    matchCount++;
                    matchedCoords.add(new CellCoord(col, rows[col]));
                    if (cell.wildMultiplier() > 1) {
                        wildMultiplierProduct = Math.min(4, wildMultiplierProduct * cell.wildMultiplier());
                    }
                } else {
                    if (target == null) {
                        target = sym;
                        matchCount++;
                        matchedCoords.add(new CellCoord(col, rows[col]));
                    } else if (target == sym) {
                        matchCount++;
                        matchedCoords.add(new CellCoord(col, rows[col]));
                    } else {
                        break;
                    }
                }
            }

            if (matchCount >= 3) {
                SymbolType paySymbol = (target != null) ? target : SymbolType.WILD;
                BigDecimal baseMult = paySymbol.getPayMultiplier(matchCount);
                if (baseMult.compareTo(BigDecimal.ZERO) > 0) {
                    BigDecimal payout = betAmount
                            .multiply(baseMult)
                            .multiply(BigDecimal.valueOf(wildMultiplierProduct))
                            .setScale(2, RoundingMode.HALF_UP);
                    totalLineWin = totalLineWin.add(payout);
                    winningLines.add(new WinningLineDto(
                            lineIdx + 1,
                            paySymbol,
                            matchCount,
                            payout,
                            wildMultiplierProduct,
                            matchedCoords
                    ));
                }
            }
        }

        // Count Coins (Cash-on-Reels)
        int coinCount = 0;
        BigDecimal rawCoinTotal = BigDecimal.ZERO;
        for (int col = 0; col < 5; col++) {
            for (int row = 0; row < 3; row++) {
                CellDto cell = grid[col][row];
                if (cell.symbol().isBonusCoin()) {
                    coinCount++;
                    BigDecimal val = cell.coinValue() != null ? cell.coinValue() : BigDecimal.ZERO;
                    int mult = Math.max(1, cell.coinMultiplier());
                    rawCoinTotal = rawCoinTotal.add(val.multiply(BigDecimal.valueOf(mult)));
                }
            }
        }

        // Coins pay out when 3+ land on a regular spin, or on ANY coin during First Class Feature!
        BigDecimal coinBonus = (coinCount >= 3 || (isFreeSpin && coinCount >= 1))
                ? rawCoinTotal.setScale(2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO;

        // 5+ coins on base spin (or 6+ coins) triggers First Class Feature
        boolean triggeredFeature = !isFreeSpin && coinCount >= 5;

        return new GridEvaluation(winningLines, totalLineWin, coinBonus, coinCount, triggeredFeature);
    }
}
