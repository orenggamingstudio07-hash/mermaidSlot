package com.grandexpress.slot.engine;

import com.grandexpress.slot.dto.SlotDtos.CellCoord;
import com.grandexpress.slot.dto.SlotDtos.CellDto;
import com.grandexpress.slot.dto.SlotDtos.WinningLineDto;
import com.grandexpress.slot.engine.PaylineDefinitions.GridEvaluation;
import com.grandexpress.slot.model.GameProfitConfig;
import com.grandexpress.slot.model.ProfitMode;
import com.grandexpress.slot.model.SymbolType;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.security.SecureRandom;
import java.util.*;

/**
 * Generates mathematically authentic 5x3 slot outcomes while strictly respecting
 * the Admin Panel's configured profit margin, profit protection mode, hit frequency,
 * feature probability, and max payout caps.
 */
@Component
public class SlotOutcomeEngine {

    private static final SymbolType[] REGULAR_HIGH = {
        SymbolType.LADY, SymbolType.GENTLEMAN, SymbolType.PIANO, SymbolType.RING, SymbolType.COCKTAIL
    };
    private static final SymbolType[] REGULAR_LOW = {
        SymbolType.HEART, SymbolType.DIAMOND, SymbolType.CLUB, SymbolType.SPADE
    };
    private static final double[] COIN_BET_FACTORS = {0.5, 1.0, 1.5, 2.0, 3.0, 5.0};

    private final SecureRandom random = new SecureRandom();

    public record GeneratedSpinOutcome(
            CellDto[][] grid,
            List<WinningLineDto> winningLines,
            BigDecimal lineWinAmount,
            BigDecimal coinBonusAmount,
            BigDecimal jackpotWinAmount,
            BigDecimal totalPayout,
            boolean triggeredFeature,
            int freeSpinsAwarded
    ) {}

    private enum OutcomeTier {
        LOSS,
        SMALL_WIN,    // 0.2x - 1.2x bet
        MEDIUM_WIN,   // 1.2x - 4.0x bet
        BIG_WIN,      // 4.0x - 15.0x bet
        FEATURE_WIN,  // Triggers First Class Feature (5+ coins)
        JACKPOT_WIN   // Wins Grand Jackpot
    }

    public GeneratedSpinOutcome generateOutcome(GameProfitConfig config, BigDecimal betAmount, boolean isFreeSpin) {
        double targetProfitPct = config.getTargetProfitMarginPercent().doubleValue();
        double targetRtpRatio = Math.max(0.10, (100.0 - targetProfitPct) / 100.0);

        BigDecimal projectedBetTotal = config.getTotalBetVolume().add(isFreeSpin ? BigDecimal.ZERO : betAmount);
        BigDecimal targetTotalPayout = projectedBetTotal.multiply(BigDecimal.valueOf(targetRtpRatio));
        BigDecimal currentBudget = targetTotalPayout.subtract(config.getTotalPayoutVolume());

        // Provide a controlled early-launch buffer for the first 20 spins unless AGGRESSIVE_PROFIT
        BigDecimal maxAllowedPayout;
        BigDecimal capFromConfig = betAmount.multiply(config.getMaxWinMultiplierCap());

        if (config.getProfitMode() == ProfitMode.AGGRESSIVE_PROFIT) {
            maxAllowedPayout = currentBudget.max(BigDecimal.ZERO).min(capFromConfig);
        } else if (config.getProfitMode() == ProfitMode.PROFIT_GUARD) {
            BigDecimal launchCushion = config.getTotalSpins() < 20
                    ? betAmount.multiply(BigDecimal.valueOf(6.0))
                    : betAmount.multiply(BigDecimal.valueOf(1.5));
            maxAllowedPayout = currentBudget.max(launchCushion).min(capFromConfig);
        } else if (config.getProfitMode() == ProfitMode.GENEROUS_PROMO) {
            BigDecimal promoCushion = betAmount.multiply(BigDecimal.valueOf(25.0));
            maxAllowedPayout = currentBudget.add(promoCushion).min(capFromConfig);
        } else {
            // BALANCED
            BigDecimal balancedCushion = betAmount.multiply(BigDecimal.valueOf(12.0));
            maxAllowedPayout = currentBudget.add(balancedCushion).min(capFromConfig);
        }

        // Adjust effective hit & feature weights based on profit surplus/deficit
        double hitFreq = config.getHitFrequencyPercent().doubleValue();
        double featureChance = config.getFeatureTriggerChancePercent().doubleValue();
        double wildMultChance = config.getWildMultiplierChancePercent().doubleValue();
        double jackpotChance = config.getGrandJackpotTriggerChancePercent().doubleValue();

        if (config.getProfitMode() == ProfitMode.AGGRESSIVE_PROFIT && currentBudget.compareTo(betAmount) < 0) {
            hitFreq *= 0.45;
            featureChance *= 0.20;
            jackpotChance = 0.0;
        } else if (config.getProfitMode() == ProfitMode.PROFIT_GUARD && currentBudget.compareTo(BigDecimal.ZERO) < 0) {
            hitFreq *= 0.70;
            featureChance *= 0.40;
            jackpotChance = 0.0;
        } else if (config.getProfitMode() == ProfitMode.GENEROUS_PROMO) {
            hitFreq = Math.min(65.0, hitFreq * 1.25);
            featureChance = Math.min(20.0, featureChance * 1.5);
        }

        if (isFreeSpin) {
            hitFreq = Math.min(82.0, hitFreq * 1.8);
            featureChance = 0.0; // No re-trigger inside feature for deterministic budget control
        }

        OutcomeTier tier = pickTier(hitFreq, featureChance, jackpotChance, maxAllowedPayout, betAmount, config);

        // Handle Grand Jackpot win if selected and budget/mode permits
        if (tier == OutcomeTier.JACKPOT_WIN) {
            CellDto[][] grid = buildWinningGrid(betAmount, wildMultChance, isFreeSpin, 3.0, 8.0);
            GridEvaluation eval = PaylineDefinitions.evaluate(grid, betAmount, isFreeSpin);
            highlightWinningCells(grid, eval.winningLines(), false);
            BigDecimal jackpotWin = config.getGrandJackpotCurrent();
            BigDecimal total = eval.lineWinAmount().add(eval.coinBonusAmount()).add(jackpotWin);
            return new GeneratedSpinOutcome(grid, eval.winningLines(), eval.lineWinAmount(),
                    eval.coinBonusAmount(), jackpotWin, total, false, 0);
        }

        // Handle First Class Feature trigger (5+ Gold Coins on grid!)
        if (tier == OutcomeTier.FEATURE_WIN) {
            CellDto[][] grid = buildFeatureTriggerGrid(betAmount, wildMultChance);
            GridEvaluation eval = PaylineDefinitions.evaluate(grid, betAmount, false);
            BigDecimal total = eval.lineWinAmount().add(eval.coinBonusAmount());
            if (total.compareTo(maxAllowedPayout) <= 0 || config.getProfitMode() == ProfitMode.GENEROUS_PROMO) {
                highlightWinningCells(grid, eval.winningLines(), true);
                return new GeneratedSpinOutcome(grid, eval.winningLines(), eval.lineWinAmount(),
                        eval.coinBonusAmount(), BigDecimal.ZERO, total, true, 6);
            }
            // Fallback to medium/small win if feature coin bonus exceeded strict profit cap
            tier = OutcomeTier.SMALL_WIN;
        }

        // Generate grid matching the chosen tier & cap
        CellDto[][] bestGrid = null;
        GridEvaluation bestEval = null;

        if (tier == OutcomeTier.LOSS) {
            bestGrid = buildLosingGrid(betAmount, wildMultChance);
            bestEval = PaylineDefinitions.evaluate(bestGrid, betAmount, isFreeSpin);
        } else {
            double minMult = switch (tier) {
                case SMALL_WIN -> 0.15;
                case MEDIUM_WIN -> 1.25;
                case BIG_WIN -> 4.0;
                default -> 0.15;
            };
            double maxMult = switch (tier) {
                case SMALL_WIN -> 1.25;
                case MEDIUM_WIN -> 4.20;
                case BIG_WIN -> Math.min(25.0, config.getMaxWinMultiplierCap().doubleValue());
                default -> 1.25;
            };

            for (int attempt = 0; attempt < 25; attempt++) {
                CellDto[][] candidate = buildWinningGrid(betAmount, wildMultChance, isFreeSpin, minMult, maxMult);
                GridEvaluation eval = PaylineDefinitions.evaluate(candidate, betAmount, isFreeSpin);
                BigDecimal total = eval.lineWinAmount().add(eval.coinBonusAmount());
                if (total.compareTo(BigDecimal.ZERO) > 0 && total.compareTo(maxAllowedPayout) <= 0 && !eval.triggeredFeature()) {
                    bestGrid = candidate;
                    bestEval = eval;
                    break;
                }
            }

            if (bestGrid == null) {
                // If strict budget leaves no room for a win, return a clean near-miss losing grid
                bestGrid = buildLosingGrid(betAmount, wildMultChance);
                bestEval = PaylineDefinitions.evaluate(bestGrid, betAmount, isFreeSpin);
            }
        }

        highlightWinningCells(bestGrid, bestEval.winningLines(), bestEval.coinCount() >= 3 || (isFreeSpin && bestEval.coinCount() >= 1));
        BigDecimal totalPayout = bestEval.lineWinAmount().add(bestEval.coinBonusAmount());

        return new GeneratedSpinOutcome(
                bestGrid,
                bestEval.winningLines(),
                bestEval.lineWinAmount(),
                bestEval.coinBonusAmount(),
                BigDecimal.ZERO,
                totalPayout,
                bestEval.triggeredFeature(),
                bestEval.triggeredFeature() ? 6 : 0
        );
    }

    private OutcomeTier pickTier(double hitFreq, double featureChance, double jackpotChance,
                                 BigDecimal maxAllowedPayout, BigDecimal betAmount, GameProfitConfig config) {
        if (maxAllowedPayout.compareTo(betAmount.multiply(new BigDecimal("0.20"))) < 0) {
            return OutcomeTier.LOSS;
        }

        // Check Grand Jackpot only if pool is healthy or promo mode
        if (jackpotChance > 0 && config.getNetHouseProfit().compareTo(config.getGrandJackpotCurrent()) > 0) {
            if (random.nextDouble() * 100.0 < jackpotChance) {
                return OutcomeTier.JACKPOT_WIN;
            }
        }

        double roll = random.nextDouble() * 100.0;
        if (featureChance > 0 && roll < featureChance && maxAllowedPayout.compareTo(betAmount.multiply(BigDecimal.valueOf(2.5))) >= 0) {
            return OutcomeTier.FEATURE_WIN;
        }

        double winRoll = random.nextDouble() * 100.0;
        if (winRoll >= hitFreq) {
            return OutcomeTier.LOSS;
        }

        // Inside winning roll: distribute between small, medium, big
        double sub = random.nextDouble() * 100.0;
        if (sub < 68.0 || maxAllowedPayout.compareTo(betAmount.multiply(BigDecimal.valueOf(1.3))) < 0) {
            return OutcomeTier.SMALL_WIN;
        } else if (sub < 92.0 || maxAllowedPayout.compareTo(betAmount.multiply(BigDecimal.valueOf(4.2))) < 0) {
            return OutcomeTier.MEDIUM_WIN;
        } else {
            return OutcomeTier.BIG_WIN;
        }
    }

    private CellDto[][] buildLosingGrid(BigDecimal betAmount, double wildMultChance) {
        for (int attempt = 0; attempt < 30; attempt++) {
            CellDto[][] grid = new CellDto[5][3];
            for (int col = 0; col < 5; col++) {
                for (int row = 0; row < 3; row++) {
                    // Keep col 0 free of Wilds so lines rarely connect unintentionally, and limit coins to <=2
                    SymbolType sym = randomSymbol(col == 0 ? false : random.nextDouble() < 0.08, false);
                    grid[col][row] = createCell(sym, betAmount, wildMultChance);
                }
            }
            // Enforce distinct col 0 & col 1 symbols when needed
            GridEvaluation eval = PaylineDefinitions.evaluate(grid, betAmount, false);
            if (eval.lineWinAmount().compareTo(BigDecimal.ZERO) == 0 && !eval.triggeredFeature() && eval.coinBonusAmount().compareTo(BigDecimal.ZERO) == 0) {
                return grid;
            }
        }
        // Guaranteed zero-win deterministic fallback grid (col 0 and col 1 strictly disjoint, <=2 coins)
        CellDto[][] safe = new CellDto[5][3];
        SymbolType[] col0 = {SymbolType.HEART, SymbolType.CLUB, SymbolType.PIANO};
        SymbolType[] col1 = {SymbolType.DIAMOND, SymbolType.SPADE, SymbolType.RING};
        for (int row = 0; row < 3; row++) {
            safe[0][row] = createCell(col0[row], betAmount, wildMultChance);
            safe[1][row] = createCell(col1[row], betAmount, wildMultChance);
            for (int col = 2; col < 5; col++) {
                safe[col][row] = createCell(REGULAR_LOW[(col + row) % REGULAR_LOW.length], betAmount, wildMultChance);
            }
        }
        return safe;
    }

    private CellDto[][] buildWinningGrid(BigDecimal betAmount, double wildMultChance, boolean isFreeSpin,
                                         double minMult, double maxMult) {
        CellDto[][] grid = new CellDto[5][3];
        for (int col = 0; col < 5; col++) {
            for (int row = 0; row < 3; row++) {
                boolean allowWild = col >= 1 && random.nextDouble() < (isFreeSpin ? 0.18 : 0.10);
                boolean allowCoin = random.nextDouble() < (isFreeSpin ? 0.16 : 0.08);
                grid[col][row] = createCell(randomSymbol(allowWild, allowCoin), betAmount, wildMultChance);
            }
        }

        // Plant 1 to 3 coherent winning paylines scaled to desired tier
        int linesToPlant = maxMult >= 4.0 ? 2 + random.nextInt(2) : (maxMult >= 1.25 ? 1 + random.nextInt(2) : 1);
        SymbolType chosenSym = maxMult >= 4.0
                ? REGULAR_HIGH[random.nextInt(Math.min(3, REGULAR_HIGH.length))]
                : (maxMult >= 1.25 ? REGULAR_HIGH[random.nextInt(REGULAR_HIGH.length)] : REGULAR_LOW[random.nextInt(REGULAR_LOW.length)]);

        int matchLen = maxMult >= 4.0 ? (random.nextDouble() < 0.45 ? 5 : 4) : (maxMult >= 1.25 ? 4 : 3);

        for (int i = 0; i < linesToPlant; i++) {
            int[] lineRows = PaylineDefinitions.PAYLINES[random.nextInt(20)];
            for (int col = 0; col < matchLen; col++) {
                boolean useWild = col > 0 && random.nextDouble() < (isFreeSpin ? 0.35 : 0.22);
                grid[col][lineRows[col]] = createCell(useWild ? SymbolType.WILD : chosenSym, betAmount, wildMultChance);
            }
        }

        // Keep coins capped under 5 unless explicitly feature tier
        int coinCount = 0;
        for (int col = 0; col < 5; col++) {
            for (int row = 0; row < 3; row++) {
                if (grid[col][row].symbol().isBonusCoin()) {
                    coinCount++;
                    if (coinCount >= 5) {
                        grid[col][row] = createCell(REGULAR_LOW[random.nextInt(REGULAR_LOW.length)], betAmount, wildMultChance);
                    }
                }
            }
        }
        return grid;
    }

    private CellDto[][] buildFeatureTriggerGrid(BigDecimal betAmount, double wildMultChance) {
        CellDto[][] grid = new CellDto[5][3];
        for (int col = 0; col < 5; col++) {
            for (int row = 0; row < 3; row++) {
                SymbolType sym = randomSymbol(col >= 1 && random.nextDouble() < 0.14, false);
                grid[col][row] = createCell(sym, betAmount, wildMultChance);
            }
        }
        // Place 5 or 6 Express Gold Coins at random positions
        List<int[]> coords = new ArrayList<>();
        for (int col = 0; col < 5; col++) {
            for (int row = 0; row < 3; row++) {
                coords.add(new int[]{col, row});
            }
        }
        Collections.shuffle(coords, random);
        int coins = 5 + random.nextInt(2);
        for (int i = 0; i < coins; i++) {
            int[] c = coords.get(i);
            grid[c[0]][c[1]] = createCell(SymbolType.COIN, betAmount, wildMultChance);
        }
        return grid;
    }

    private SymbolType randomSymbol(boolean allowWild, boolean allowCoin) {
        if (allowCoin && random.nextDouble() < 0.45) {
            return SymbolType.COIN;
        }
        if (allowWild && random.nextDouble() < 0.40) {
            return SymbolType.WILD;
        }
        if (random.nextDouble() < 0.36) {
            return REGULAR_HIGH[random.nextInt(REGULAR_HIGH.length)];
        }
        return REGULAR_LOW[random.nextInt(REGULAR_LOW.length)];
    }

    private CellDto createCell(SymbolType sym, BigDecimal betAmount, double wildMultChance) {
        if (sym == SymbolType.WILD) {
            int mult = (random.nextDouble() * 100.0 < wildMultChance) ? 2 : 1;
            return new CellDto(sym, mult, null, 1, false);
        }
        if (sym == SymbolType.COIN) {
            double factor = COIN_BET_FACTORS[random.nextInt(COIN_BET_FACTORS.length)];
            BigDecimal coinVal = betAmount.multiply(BigDecimal.valueOf(factor)).setScale(2, RoundingMode.HALF_UP);
            int mult = (random.nextDouble() * 100.0 < wildMultChance * 0.8) ? 2 : 1;
            return new CellDto(sym, 1, coinVal, mult, false);
        }
        return new CellDto(sym, 1, null, 1, false);
    }

    private void highlightWinningCells(CellDto[][] grid, List<WinningLineDto> lines, boolean highlightCoins) {
        boolean[][] marks = new boolean[5][3];
        for (WinningLineDto line : lines) {
            for (CellCoord c : line.cells()) {
                marks[c.col()][c.row()] = true;
            }
        }
        for (int col = 0; col < 5; col++) {
            for (int row = 0; row < 3; row++) {
                CellDto cell = grid[col][row];
                boolean hl = marks[col][row] || (highlightCoins && cell.symbol().isBonusCoin());
                if (hl != cell.highlighted()) {
                    grid[col][row] = new CellDto(cell.symbol(), cell.wildMultiplier(), cell.coinValue(), cell.coinMultiplier(), hl);
                }
            }
        }
    }

    /**
     * Iconic showcase grid matching the Grand Express aesthetic on initial load.
     */
    public List<List<CellDto>> createShowcaseGrid(BigDecimal betAmount) {
        CellDto[][] grid = new CellDto[5][3];
        // Column 0: Piano, Lady, Club
        grid[0][0] = new CellDto(SymbolType.PIANO, 1, null, 1, false);
        grid[0][1] = new CellDto(SymbolType.LADY, 1, null, 1, false);
        grid[0][2] = new CellDto(SymbolType.CLUB, 1, null, 1, false);
        // Column 1: Wild, Gentleman, Heart
        grid[1][0] = new CellDto(SymbolType.WILD, 1, null, 1, false);
        grid[1][1] = new CellDto(SymbolType.GENTLEMAN, 1, null, 1, false);
        grid[1][2] = new CellDto(SymbolType.HEART, 1, null, 1, false);
        // Column 2: Coin(100 x2), Coin(100), Ring
        grid[2][0] = new CellDto(SymbolType.COIN, 1, betAmount, 2, false);
        grid[2][1] = new CellDto(SymbolType.COIN, 1, betAmount, 1, false);
        grid[2][2] = new CellDto(SymbolType.RING, 1, null, 1, false);
        // Column 3: Ring, Wild, Wild(x2)
        grid[3][0] = new CellDto(SymbolType.RING, 1, null, 1, false);
        grid[3][1] = new CellDto(SymbolType.WILD, 1, null, 1, false);
        grid[3][2] = new CellDto(SymbolType.WILD, 2, null, 1, false);
        // Column 4: Cocktail, Ring, Diamond
        grid[4][0] = new CellDto(SymbolType.COCKTAIL, 1, null, 1, false);
        grid[4][1] = new CellDto(SymbolType.RING, 1, null, 1, false);
        grid[4][2] = new CellDto(SymbolType.DIAMOND, 1, null, 1, false);

        return toColumnList(grid);
    }

    public List<List<CellDto>> toColumnList(CellDto[][] grid) {
        List<List<CellDto>> cols = new ArrayList<>(5);
        for (int col = 0; col < 5; col++) {
            List<CellDto> rows = new ArrayList<>(3);
            for (int row = 0; row < 3; row++) {
                rows.add(grid[col][row]);
            }
            cols.add(rows);
        }
        return cols;
    }
}
