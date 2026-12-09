package com.grandexpress.slot.service;

import com.grandexpress.slot.dto.SlotDtos.*;
import com.grandexpress.slot.engine.SlotOutcomeEngine;
import com.grandexpress.slot.engine.SlotOutcomeEngine.GeneratedSpinOutcome;
import com.grandexpress.slot.model.GameProfitConfig;
import com.grandexpress.slot.model.PlayerAccount;
import com.grandexpress.slot.model.SpinRecord;
import com.grandexpress.slot.model.SymbolType;
import com.grandexpress.slot.model.WalletLedger;
import com.grandexpress.slot.repository.GameProfitConfigRepository;
import com.grandexpress.slot.repository.PlayerAccountRepository;
import com.grandexpress.slot.repository.SpinRecordRepository;
import com.grandexpress.slot.repository.WalletLedgerRepository;
import com.grandexpress.slot.service.OperationsWalletClient.CreditTransferPayload;
import com.grandexpress.slot.service.OperationsWalletClient.WalletResult;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicReference;

@Service
public class SlotGameService {

    private static final String DEFAULT_PLAYER_ID = "player-1";
    private static final List<BigDecimal> STANDARD_BET_OPTIONS = List.of(
            new BigDecimal("10.00"),
            new BigDecimal("25.00"),
            new BigDecimal("50.00"),
            new BigDecimal("100.00"),
            new BigDecimal("250.00"),
            new BigDecimal("500.00"),
            new BigDecimal("1000.00"),
            new BigDecimal("2500.00"),
            new BigDecimal("5000.00")
    );

    private final GameProfitConfigRepository configRepo;
    private final PlayerAccountRepository playerRepo;
    private final SpinRecordRepository spinRepo;
    private final WalletLedgerRepository ledgerRepo;
    private final SlotOutcomeEngine outcomeEngine;
    private final OperationsWalletClient operationsWalletClient;
    private final IdempotencyService idempotencyService;
    private final TransactionTemplate transactionTemplate;
    private final boolean opsEnabled;
    private final String settlementMode;
    private final long defaultGid;

    public SlotGameService(GameProfitConfigRepository configRepo,
                           PlayerAccountRepository playerRepo,
                           SpinRecordRepository spinRepo,
                           WalletLedgerRepository ledgerRepo,
                           SlotOutcomeEngine outcomeEngine,
                           OperationsWalletClient operationsWalletClient,
                           IdempotencyService idempotencyService,
                           PlatformTransactionManager transactionManager,
                           @Value("${operations.wallet.enabled:true}") boolean opsEnabled,
                           @Value("${operations.wallet.settlement-mode:split_spin}") String settlementMode,
                           @Value("${operations.wallet.default-gid:1001}") long defaultGid) {
        this.configRepo = configRepo;
        this.playerRepo = playerRepo;
        this.spinRepo = spinRepo;
        this.ledgerRepo = ledgerRepo;
        this.outcomeEngine = outcomeEngine;
        this.operationsWalletClient = operationsWalletClient;
        this.idempotencyService = idempotencyService;
        this.transactionTemplate = new TransactionTemplate(transactionManager);
        this.opsEnabled = opsEnabled;
        this.settlementMode = settlementMode != null ? settlementMode : "split_spin";
        this.defaultGid = defaultGid;
    }

    @Transactional
    public GameStateResponse getGameState(String playerId) {
        return getGameState(playerId, null, null, null, null, null, null);
    }

    @Transactional
    public GameStateResponse getGameState(
            String playerId,
            String token,
            String partnerCode,
            Long gid,
            String username,
            String userId,
            String extsess
    ) {
        boolean isOperationsMode = opsEnabled && token != null && !token.isBlank();
        GameProfitConfig config = getOrThrowConfig();
        PlayerAccount player;

        if (isOperationsMode) {
            WalletResult walletResult = operationsWalletClient.fetchBalance(token, partnerCode, extsess);
            String opPlayerId = resolveOperationsPlayerId(partnerCode, userId, username, token);
            player = findOrCreateOperationsPlayer(opPlayerId, username, walletResult.authoritativeBalance());
        } else {
            String pid = (playerId == null || playerId.isBlank()) ? DEFAULT_PLAYER_ID : playerId;
            player = playerRepo.findById(pid)
                    .orElseGet(() -> playerRepo.findById(DEFAULT_PLAYER_ID)
                            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Player not found")));
        }

        List<BigDecimal> allowedBets = STANDARD_BET_OPTIONS.stream()
                .filter(b -> b.compareTo(config.getMinBet()) >= 0 && b.compareTo(config.getMaxBet()) <= 0)
                .toList();
        if (allowedBets.isEmpty()) {
            allowedBets = List.of(config.getMinBet());
        }

        List<PaytableEntryDto> paytable = Arrays.stream(SymbolType.values())
                .filter(s -> !s.isBonusCoin())
                .map(s -> new PaytableEntryDto(
                        s,
                        s.getDisplayName(),
                        s.getPayMultiplier(3).doubleValue(),
                        s.getPayMultiplier(4).doubleValue(),
                        s.getPayMultiplier(5).doubleValue()
                ))
                .toList();

        return new GameStateResponse(
                player.getId(),
                player.getUsername(),
                player.getDisplayName(),
                player.getBalance(),
                config.getGrandJackpotCurrent(),
                config.getMinBet(),
                config.getMaxBet(),
                allowedBets,
                config.isGameActive(),
                !isOperationsMode && config.isAllowDemoTopup(),
                player.getFreeSpinsRemaining(),
                player.getFreeSpinsBetAmount(),
                player.getFreeSpinsAccumulatedWin(),
                outcomeEngine.createShowcaseGrid(new BigDecimal("100.00")),
                paytable
        );
    }

    public SpinResponse spin(SpinRequest request) {
        return spin(request, null);
    }

    public SpinResponse spin(SpinRequest request, String idempotencyKey) {
        boolean isOperationsMode = opsEnabled && request.token() != null && !request.token().isBlank();
        String pid = isOperationsMode
                ? resolveOperationsPlayerId(request.partnerCode(), request.userId(), request.username(), request.token())
                : ((request.playerId() == null || request.playerId().isBlank())
                        ? DEFAULT_PLAYER_ID : request.playerId());

        SpinResponse cached = idempotencyService.get(pid, idempotencyKey);
        if (cached != null) {
            return cached;
        }

        long gid = request.gid() != null ? request.gid() : defaultGid;
        String roundId = "rnd" + UUID.randomUUID().toString().replace("-", "").substring(0, 8);
        String debitTranId = gid + "-" + roundId + "-1";
        String winTranId = gid + "-" + roundId + "-2";
        String refundTranId = gid + "-" + roundId + "-refund";

        AtomicBoolean debitCallSucceeded = new AtomicBoolean(false);
        AtomicBoolean refundIssued = new AtomicBoolean(false);
        AtomicReference<BigDecimal> debitedAmount = new AtomicReference<>(BigDecimal.ZERO);

        try {
            SpinResponse response = transactionTemplate.execute(status -> {
                GameProfitConfig config = configRepo.findSingletonForUpdate()
                        .orElseThrow(() -> new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Game config missing"));
                PlayerAccount player = isOperationsMode
                        ? playerRepo.findByIdForUpdate(pid).orElseGet(() -> findOrCreateOperationsPlayer(pid, request.username(), BigDecimal.ZERO))
                        : playerRepo.findByIdForUpdate(pid)
                                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Player not found"));

                if (!config.isGameActive()) {
                    throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Game is currently paused by the Admin");
                }
                if (!player.isActive()) {
                    throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Player account is suspended");
                }

                boolean isFreeSpin = player.getFreeSpinsRemaining() > 0;
                BigDecimal effectiveBet;

                if (isFreeSpin) {
                    effectiveBet = player.getFreeSpinsBetAmount();
                    player.setFreeSpinsRemaining(player.getFreeSpinsRemaining() - 1);
                } else {
                    if (request.betAmount() == null) {
                        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Bet amount is required");
                    }
                    effectiveBet = request.betAmount().setScale(2, RoundingMode.HALF_UP);
                    if (effectiveBet.compareTo(config.getMinBet()) < 0 || effectiveBet.compareTo(config.getMaxBet()) > 0) {
                        throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                                "Bet must be between " + config.getMinBet() + " and " + config.getMaxBet());
                    }
                    if (!isOperationsMode && player.getBalance().compareTo(effectiveBet) < 0) {
                        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Insufficient balance");
                    }
                }

                String sessionId = (request.sessionId() != null && !request.sessionId().isBlank())
                        ? request.sessionId().trim()
                        : "SES-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase(Locale.ROOT);
                String betId = "BET-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase(Locale.ROOT);

                if (!isFreeSpin) {
                    if (!isOperationsMode) {
                        player.setBalance(player.getBalance().subtract(effectiveBet));
                    }
                    player.setTotalWagered(player.getTotalWagered().add(effectiveBet));
                    config.setTotalBetVolume(config.getTotalBetVolume().add(effectiveBet));

                    BigDecimal jackpotContrib = effectiveBet
                            .multiply(config.getGrandJackpotContributionPercent())
                            .divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP);
                    config.setGrandJackpotCurrent(config.getGrandJackpotCurrent().add(jackpotContrib));

                    recordLedger(player.getId(), betId, sessionId, roundId, "BET", effectiveBet.negate(), player.getBalance());
                }

                GeneratedSpinOutcome outcome = outcomeEngine.generateOutcome(config, effectiveBet, isFreeSpin);
                BigDecimal totalPayout = outcome.totalPayout();
                BigDecimal walletBet = isFreeSpin ? BigDecimal.ZERO : effectiveBet;

                if (totalPayout.compareTo(BigDecimal.ZERO) > 0) {
                    if (!isOperationsMode) {
                        player.setBalance(player.getBalance().add(totalPayout));
                    }
                    player.setTotalWon(player.getTotalWon().add(totalPayout));
                    config.setTotalPayoutVolume(config.getTotalPayoutVolume().add(totalPayout));
                    config.setTotalWinsCount(config.getTotalWinsCount() + 1);

                    recordLedger(
                            player.getId(),
                            betId,
                            sessionId,
                            roundId,
                            isFreeSpin ? "WIN_FREESPIN" : "WIN_SPIN",
                            totalPayout,
                            player.getBalance()
                    );
                }

                // Operations Wallet Sync (2052): split_spin sends Call 1 (bet, win=0) and Call 2 (bet=0, win) if win > 0
                if (isOperationsMode) {
                    WalletResult latestWalletResult = null;
                    String gameType = isFreeSpin ? "freespin" : "spin";

                    if ("split_spin".equalsIgnoreCase(settlementMode)) {
                        if (walletBet.compareTo(BigDecimal.ZERO) > 0) {
                            debitedAmount.set(walletBet);
                            latestWalletResult = operationsWalletClient.creditTransfer(new CreditTransferPayload(
                                    request.token(),
                                    request.partnerCode(),
                                    request.userId(),
                                    gid,
                                    walletBet,
                                    BigDecimal.ZERO,
                                    gameType,
                                    debitTranId,
                                    1,
                                    roundId,
                                    request.extsess()
                            ));
                            debitCallSucceeded.set(true);
                        }
                        if (totalPayout.compareTo(BigDecimal.ZERO) > 0) {
                            latestWalletResult = operationsWalletClient.creditTransfer(new CreditTransferPayload(
                                    request.token(),
                                    request.partnerCode(),
                                    request.userId(),
                                    gid,
                                    BigDecimal.ZERO,
                                    totalPayout,
                                    gameType,
                                    winTranId,
                                    1,
                                    roundId,
                                    request.extsess()
                            ));
                        }
                    } else {
                        if (walletBet.compareTo(BigDecimal.ZERO) > 0) {
                            debitedAmount.set(walletBet);
                        }
                        latestWalletResult = operationsWalletClient.creditTransfer(new CreditTransferPayload(
                                request.token(),
                                request.partnerCode(),
                                request.userId(),
                                gid,
                                walletBet,
                                totalPayout,
                                gameType,
                                debitTranId,
                                1,
                                roundId,
                                request.extsess()
                        ));
                        if (walletBet.compareTo(BigDecimal.ZERO) > 0) {
                            debitCallSucceeded.set(true);
                        }
                    }

                    if (latestWalletResult != null) {
                        player.setBalance(latestWalletResult.authoritativeBalance());
                    }
                }

                if (outcome.jackpotWinAmount().compareTo(BigDecimal.ZERO) > 0) {
                    config.setGrandJackpotCurrent(config.getGrandJackpotSeed());
                }

                if (isFreeSpin) {
                    player.setFreeSpinsAccumulatedWin(player.getFreeSpinsAccumulatedWin().add(totalPayout));
                } else if (outcome.triggeredFeature()) {
                    player.setFreeSpinsRemaining(player.getFreeSpinsRemaining() + outcome.freeSpinsAwarded());
                    player.setFreeSpinsBetAmount(effectiveBet);
                    player.setFreeSpinsAccumulatedWin(totalPayout);
                } else if (player.getFreeSpinsRemaining() == 0) {
                    player.setFreeSpinsAccumulatedWin(BigDecimal.ZERO);
                }

                player.setTotalSpins(player.getTotalSpins() + 1);
                player.setLastSpinAt(Instant.now());
                config.setTotalSpins(config.getTotalSpins() + 1);
                config.setUpdatedAt(Instant.now());

                BigDecimal betCollected = isFreeSpin ? BigDecimal.ZERO : effectiveBet;
                BigDecimal houseNetProfit = betCollected.subtract(totalPayout);
                BigDecimal winMult = effectiveBet.compareTo(BigDecimal.ZERO) > 0
                        ? totalPayout.divide(effectiveBet, 2, RoundingMode.HALF_UP)
                        : BigDecimal.ZERO;

                SpinRecord record = new SpinRecord();
                record.setBetId(betId);
                record.setSessionId(sessionId);
                record.setPlayerId(player.getId());
                record.setPlayerUsername(player.getUsername());
                record.setBetAmount(effectiveBet);
                record.setLineWinAmount(outcome.lineWinAmount());
                record.setCoinBonusAmount(outcome.coinBonusAmount());
                record.setJackpotWinAmount(outcome.jackpotWinAmount());
                record.setTotalPayout(totalPayout);
                record.setHouseNetProfit(houseNetProfit);
                record.setWinMultiplier(winMult);
                record.setFreeSpin(isFreeSpin);
                record.setTriggeredFeature(outcome.triggeredFeature());
                record.setWinningLinesCount(outcome.winningLines().size());
                record.setGridSummary(summarizeGrid(outcome.grid()));
                record.setProfitMarginTargetAtSpin(config.getTargetProfitMarginPercent());

                SpinRecord saved = spinRepo.save(record);
                playerRepo.save(player);
                configRepo.save(config);

                String winTier = resolveWinTier(outcome.jackpotWinAmount(), winMult, totalPayout);

                return new SpinResponse(
                        saved.getId(),
                        saved.getBetId(),
                        saved.getSessionId(),
                        outcomeEngine.toColumnList(outcome.grid()),
                        outcome.winningLines(),
                        effectiveBet,
                        outcome.lineWinAmount(),
                        outcome.coinBonusAmount(),
                        outcome.jackpotWinAmount(),
                        totalPayout,
                        winMult,
                        winTier,
                        isFreeSpin,
                        outcome.triggeredFeature(),
                        outcome.freeSpinsAwarded(),
                        player.getFreeSpinsRemaining(),
                        player.getFreeSpinsAccumulatedWin(),
                        player.getBalance(),
                        config.getGrandJackpotCurrent()
                );
            });

            idempotencyService.put(pid, idempotencyKey, response);
            return response;
        } catch (RuntimeException ex) {
            if (isOperationsMode
                    && debitCallSucceeded.get()
                    && debitedAmount.get().compareTo(BigDecimal.ZERO) > 0
                    && refundIssued.compareAndSet(false, true)) {
                issueAbortedRoundRefund(request, gid, roundId, refundTranId, debitedAmount.get());
            }
            throw ex;
        }
    }

    private void recordLedger(
            String playerId,
            String betId,
            String sessionId,
            String roundId,
            String entryType,
            BigDecimal amount,
            BigDecimal balanceAfter
    ) {
        WalletLedger ledger = new WalletLedger();
        ledger.setPlayerId(playerId);
        ledger.setBetId(betId);
        ledger.setSessionId(sessionId);
        ledger.setRoundId(roundId);
        ledger.setEntryType(entryType);
        ledger.setAmount(amount);
        ledger.setBalanceAfter(balanceAfter);
        ledgerRepo.save(ledger);
    }

    public WalletResult settleLateWin(LateSettlementRequest request) {
        if (request.winAmount() == null || request.winAmount().compareTo(BigDecimal.ZERO) <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Late settlement requires winAmount > 0");
        }
        long gid = request.gid() != null ? request.gid() : defaultGid;
        String roundId = (request.roundId() != null && !request.roundId().isBlank())
                ? request.roundId()
                : "rnd" + UUID.randomUUID().toString().replace("-", "").substring(0, 8);
        String tranId = gid + "-" + roundId + "-late";
        String gameType = (request.gameType() != null && !request.gameType().isBlank())
                ? request.gameType() : "bonus";

        return operationsWalletClient.creditTransfer(new CreditTransferPayload(
                request.token(),
                request.partnerCode(),
                request.userId(),
                gid,
                BigDecimal.ZERO,
                request.winAmount().setScale(2, RoundingMode.HALF_UP),
                gameType,
                tranId,
                1,
                roundId,
                request.extsess()
        ));
    }

    private void issueAbortedRoundRefund(SpinRequest request, long gid, String roundId, String refundTranId, BigDecimal bet) {
        try {
            operationsWalletClient.creditTransfer(new CreditTransferPayload(
                    request.token(),
                    request.partnerCode(),
                    request.userId(),
                    gid,
                    bet,
                    BigDecimal.ZERO,
                    "refund",
                    refundTranId,
                    2,
                    roundId,
                    request.extsess()
            ));
        } catch (RuntimeException ignored) {
            // Best-effort refund if post-debit crash occurred
        }
    }

    private String resolveOperationsPlayerId(String partnerCode, String userId, String username, String token) {
        String p = (partnerCode != null && !partnerCode.isBlank()) ? partnerCode.trim().toUpperCase(Locale.ROOT) : "OP";
        if (userId != null && !userId.isBlank()) return p + ":" + userId.trim();
        if (username != null && !username.isBlank()) return p + ":" + username.trim();
        String tokShort = token.length() > 12 ? token.substring(0, 12) : token;
        return p + ":tok-" + tokShort;
    }

    private PlayerAccount findOrCreateOperationsPlayer(String opPlayerId, String username, BigDecimal authBalance) {
        PlayerAccount account = playerRepo.findById(opPlayerId).orElseGet(() -> {
            PlayerAccount created = new PlayerAccount();
            created.setId(opPlayerId);
            String uname = (username != null && !username.isBlank()) ? username.trim() : opPlayerId;
            created.setUsername(uname);
            created.setDisplayName(uname);
            created.setBalance(authBalance != null ? authBalance : BigDecimal.ZERO);
            created.setActive(true);
            return created;
        });
        if (authBalance != null) {
            account.setBalance(authBalance);
        }
        return playerRepo.save(account);
    }

    @Transactional
    public GameStateResponse demoTopup(DepositRequest request) {
        String pid = (request.playerId() == null || request.playerId().isBlank())
                ? DEFAULT_PLAYER_ID : request.playerId();
        GameProfitConfig config = getOrThrowConfig();
        if (!config.isAllowDemoTopup()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Self top-up is disabled by Admin");
        }
        BigDecimal amount = request.amount() != null ? request.amount() : new BigDecimal("10000.00");
        if (amount.compareTo(BigDecimal.ZERO) <= 0 || amount.compareTo(new BigDecimal("100000.00")) > 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Top-up must be between 1 and 100,000");
        }
        PlayerAccount player = playerRepo.findByIdForUpdate(pid)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Player not found"));
        player.setBalance(player.getBalance().add(amount));
        playerRepo.save(player);
        return getGameState(pid);
    }

    @Transactional(readOnly = true)
    public List<SpinRecord> getPlayerHistory(String playerId, int limit) {
        String pid = (playerId == null || playerId.isBlank()) ? DEFAULT_PLAYER_ID : playerId;
        return spinRepo.findByPlayerIdOrderByCreatedAtDesc(pid, PageRequest.of(0, Math.min(100, Math.max(1, limit))));
    }

    private GameProfitConfig getOrThrowConfig() {
        return configRepo.findById(1L)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Config not initialized"));
    }

    private String resolveWinTier(BigDecimal jackpotWin, BigDecimal winMult, BigDecimal totalPayout) {
        if (jackpotWin.compareTo(BigDecimal.ZERO) > 0) return "GRAND_JACKPOT";
        if (totalPayout.compareTo(BigDecimal.ZERO) <= 0) return "NONE";
        if (winMult.compareTo(new BigDecimal("10.0")) >= 0) return "MEGA_WIN";
        if (winMult.compareTo(new BigDecimal("4.0")) >= 0) return "BIG_WIN";
        return "WIN";
    }

    private String summarizeGrid(CellDto[][] grid) {
        StringBuilder sb = new StringBuilder();
        for (int row = 0; row < 3; row++) {
            if (row > 0) sb.append(" | ");
            for (int col = 0; col < 5; col++) {
                if (col > 0) sb.append(",");
                sb.append(grid[col][row].symbol().name());
            }
        }
        return sb.toString();
    }
}
