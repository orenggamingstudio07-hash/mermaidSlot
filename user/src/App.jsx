import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Volume2, VolumeX, Maximize2, Minimize2, Wallet, PauseCircle, Zap, RotateCw, History, LogOut } from 'lucide-react';
import { SceneryBackdrop } from './components/SceneryBackdrop';
import { CrystalTableFrame } from './components/CrystalTableFrame';
import { ReelColumn } from './components/ReelColumn';
import { PaylineOverlay } from './components/PaylineOverlay';
import { WinCelebrationCanvas } from './components/WinCelebrationCanvas';
import { soundEngine } from './audio/soundEngine';

const PaytableModal = lazy(() => import('./components/PaytableModal'));
const WalletHistoryModal = lazy(() => import('./components/WalletHistoryModal'));
const BetHistoryPage = lazy(() => import('./components/BetHistoryPage'));

// Instant zero-latency showcase grid matching the Grand Express aesthetic on initial mount
const SHOWCASE_GRID = [
  [
    { symbol: 'PIANO', wildMultiplier: 1, coinValue: null, coinMultiplier: 1, highlighted: false },
    { symbol: 'LADY', wildMultiplier: 1, coinValue: null, coinMultiplier: 1, highlighted: false },
    { symbol: 'CLUB', wildMultiplier: 1, coinValue: null, coinMultiplier: 1, highlighted: false },
  ],
  [
    { symbol: 'WILD', wildMultiplier: 1, coinValue: null, coinMultiplier: 1, highlighted: false },
    { symbol: 'GENTLEMAN', wildMultiplier: 1, coinValue: null, coinMultiplier: 1, highlighted: false },
    { symbol: 'HEART', wildMultiplier: 1, coinValue: null, coinMultiplier: 1, highlighted: false },
  ],
  [
    { symbol: 'COIN', wildMultiplier: 1, coinValue: 100, coinMultiplier: 2, highlighted: false },
    { symbol: 'COIN', wildMultiplier: 1, coinValue: 100, coinMultiplier: 1, highlighted: false },
    { symbol: 'RING', wildMultiplier: 1, coinValue: null, coinMultiplier: 1, highlighted: false },
  ],
  [
    { symbol: 'RING', wildMultiplier: 1, coinValue: null, coinMultiplier: 1, highlighted: false },
    { symbol: 'WILD', wildMultiplier: 1, coinValue: null, coinMultiplier: 1, highlighted: false },
    { symbol: 'WILD', wildMultiplier: 2, coinValue: null, coinMultiplier: 1, highlighted: false },
  ],
  [
    { symbol: 'COCKTAIL', wildMultiplier: 1, coinValue: null, coinMultiplier: 1, highlighted: false },
    { symbol: 'RING', wildMultiplier: 1, coinValue: null, coinMultiplier: 1, highlighted: false },
    { symbol: 'DIAMOND', wildMultiplier: 1, coinValue: null, coinMultiplier: 1, highlighted: false },
  ],
];

const SYMBOL_LABELS = {
  WILD: 'Wild Mermaid Pearl',
  COIN: 'Ocean Pearl Coin',
  LADY: 'Mermaid Queen',
  GENTLEMAN: 'Poseidon King',
  PIANO: 'Sunken Chest',
  RING: 'Coral Ruby Ring',
  COCKTAIL: 'Pearl Chalices',
  HEART: 'Crimson Sea Heart',
  DIAMOND: 'Abyssal Diamond',
  CLUB: 'Emerald Sea Club',
  SPADE: 'Sapphire Sea Spade',
};

const DEFAULT_BETS = [10, 25, 50, 100, 250, 500, 1000, 2500, 5000];
const DEFAULT_PLAYER_ID = 'player-1';

function parseLaunchSession() {
  if (typeof window === 'undefined') {
    return {
      token: null,
      partnerCode: null,
      gid: null,
      gameCode: null,
      username: null,
      userId: null,
      currency: 'INR',
      lang: 'en',
      extsess: null,
      closeUrl: null,
    };
  }
  const params = new URLSearchParams(window.location.search);
  return {
    token: params.get('token'),
    partnerCode: params.get('partner_code'),
    gid: params.get('gid'),
    gameCode: params.get('game_code'),
    username: params.get('username'),
    userId: params.get('user_id'),
    currency: (params.get('currency') || 'INR').toUpperCase(),
    lang: (params.get('lang') || 'en').toLowerCase(),
    extsess: params.get('extsess'),
    closeUrl: params.get('close_url'),
  };
}

function exitGame(closeUrl) {
  if (!closeUrl) {
    window.close();
    return;
  }
  try {
    (window.top || window).location.href = closeUrl;
  } catch {
    window.location.href = closeUrl;
  }
}

function getOrCreateSessionId() {
  try {
    const existing = sessionStorage.getItem('slot_session_id');
    if (existing) return existing;
    const hex = Math.random().toString(16).slice(2, 10).toUpperCase().padEnd(8, '0');
    const created = `SES-${hex}`;
    sessionStorage.setItem('slot_session_id', created);
    return created;
  } catch {
    return `SES-${Date.now().toString(36).toUpperCase()}`;
  }
}

function formatINR(num, currency = 'INR') {
  const val = Number(num || 0);
  const locale = currency === 'INR' ? 'en-IN' : 'en-US';
  return val.toLocaleString(locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function getCurrencySymbol(currency = 'INR') {
  const symbols = { INR: '₹', USD: '$', EUR: '€', GBP: '£', BDT: '৳', PKR: '₨', AED: 'د.إ' };
  return symbols[currency] || `${currency} `;
}

function App() {
  const [grid, setGrid] = useState(SHOWCASE_GRID);
  const [balance, setBalance] = useState(25000);
  const [grandJackpot, setGrandJackpot] = useState(140000);
  const [betOptions, setBetOptions] = useState(DEFAULT_BETS);
  const [betIndex, setBetIndex] = useState(3); // ₹100.00 default
  const [paytable, setPaytable] = useState([]);
  const [allowDemoTopup, setAllowDemoTopup] = useState(true);
  const [gameActive, setGameActive] = useState(true);
  const [freeSpinsRemaining, setFreeSpinsRemaining] = useState(0);
  const [freeSpinsBet, setFreeSpinsBet] = useState(100);
  const [freeSpinsAccumulated, setFreeSpinsAccumulated] = useState(0);

  // Reel & Motion States
  const [spinningCols, setSpinningCols] = useState([false, false, false, false, false]);
  const [justStoppedCols, setJustStoppedCols] = useState([false, false, false, false, false]);
  const [anticipationCols, setAnticipationCols] = useState([false, false, false, false, false]);
  const [isBusy, setIsBusy] = useState(false);

  // Win & Interactive States
  const [displayedWin, setDisplayedWin] = useState(0);
  const [displayedBalance, setDisplayedBalance] = useState(25000);
  const [displayedJackpot, setDisplayedJackpot] = useState(140000);
  const [winningLines, setWinningLines] = useState([]);
  const [activeLineIdx, setActiveLineIdx] = useState(0);
  const [showAllWinsFlash, setShowAllWinsFlash] = useState(false);
  const [floatingPops, setFloatingPops] = useState([]);
  const [inspectedSymbol, setInspectedSymbol] = useState(null);
  const [spinPulseKey, setSpinPulseKey] = useState(0);
  const [canSlamStop, setCanSlamStop] = useState(false);
  const [celebration, setCelebration] = useState(null);
  const [toastMsg, setToastMsg] = useState(null);

  // Controls
  const [turbo, setTurbo] = useState(false);
  const [autoRemaining, setAutoRemaining] = useState(0);
  const [showAutoMenu, setShowAutoMenu] = useState(false);
  const [muted, setMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showPaytable, setShowPaytable] = useState(false);
  const [showWallet, setShowWallet] = useState(false);
  const [showBetHistory, setShowBetHistory] = useState(false);
  const [launchSession] = useState(parseLaunchSession);
  const [activePlayerId, setActivePlayerId] = useState(DEFAULT_PLAYER_ID);
  const [sessionExpiredMsg, setSessionExpiredMsg] = useState(null);
  const [sessionId] = useState(getOrCreateSessionId);
  const currencySym = getCurrencySymbol(launchSession.currency);

  const timersRef = useRef([]);
  const autoTimerRef = useRef(null);
  const inspectTimerRef = useRef(null);
  const pendingResultRef = useRef(null);
  const spinningColsRef = useRef([false, false, false, false, false]);
  const mountedRef = useRef(true);

  const currentBet = freeSpinsRemaining > 0 ? freeSpinsBet : (betOptions[betIndex] ?? 100);

  const clearAllTimers = useCallback(() => {
    timersRef.current.forEach((t) => clearTimeout(t));
    timersRef.current = [];
  }, []);

  const showToast = useCallback((msg) => {
    setToastMsg(msg);
    setTimeout(() => {
      if (mountedRef.current) setToastMsg(null);
    }, 3200);
  }, []);

  // Fast initial bootstrap from Spring Boot (including 2051 Operations balance check when token is present)
  const syncState = useCallback(async () => {
    try {
      const qs = new URLSearchParams();
      if (launchSession.token) {
        qs.set('token', launchSession.token);
        if (launchSession.partnerCode) qs.set('partner_code', launchSession.partnerCode);
        if (launchSession.gid) qs.set('gid', launchSession.gid);
        if (launchSession.username) qs.set('username', launchSession.username);
        if (launchSession.userId) qs.set('user_id', launchSession.userId);
        if (launchSession.extsess) qs.set('extsess', launchSession.extsess);
      } else {
        qs.set('playerId', DEFAULT_PLAYER_ID);
      }
      const res = await fetch(`/api/game/state?${qs.toString()}`);
      const data = await res.json().catch(() => ({}));
      if (!mountedRef.current) return;
      if (!res.ok) {
        if (res.status === 401 || data.sessionExpired) {
          setSessionExpiredMsg(data.error || 'Your session has expired. Please return to the lobby.');
        }
        return;
      }
      if (data.playerId) setActivePlayerId(data.playerId);
      setBalance(Number(data.balance));
      setGrandJackpot(Number(data.grandJackpot));
      setGameActive(Boolean(data.gameActive));
      setAllowDemoTopup(Boolean(data.allowDemoTopup));
      setFreeSpinsRemaining(data.freeSpinsRemaining || 0);
      setFreeSpinsBet(Number(data.freeSpinsBetAmount || 100));
      setFreeSpinsAccumulated(Number(data.freeSpinsAccumulatedWin || 0));
      setPaytable(data.paytable || []);
      if (Array.isArray(data.betOptions) && data.betOptions.length > 0) {
        const opts = data.betOptions.map(Number);
        setBetOptions(opts);
        const idx100 = opts.indexOf(100);
        if (idx100 >= 0) setBetIndex(idx100);
        else setBetIndex(0);
      }
    } catch {
      // Keeps showcase playable while backend starts
    }
  }, [launchSession]);

  useEffect(() => {
    mountedRef.current = true;
    syncState();

    // Auto-start looping background music on first user gesture (browser autoplay safe)
    const unlockBg = () => {
      soundEngine.startBgMusic();
    };
    window.addEventListener('pointerdown', unlockBg, { once: true, passive: true });
    window.addEventListener('keydown', unlockBg, { once: true, passive: true });

    return () => {
      mountedRef.current = false;
      window.removeEventListener('pointerdown', unlockBg);
      window.removeEventListener('keydown', unlockBg);
      clearAllTimers();
      clearTimeout(autoTimerRef.current);
      clearTimeout(inspectTimerRef.current);
      soundEngine.stopReelLoop();
    };
  }, [syncState, clearAllTimers]);

  // Smooth odometer tweening for Balance & Grand Pearl Jackpot
  useEffect(() => {
    const startVal = displayedBalance;
    const diff = balance - startVal;
    if (Math.abs(diff) < 0.01) {
      setDisplayedBalance(balance);
      return;
    }
    const start = performance.now();
    const duration = 450;
    let rafId = null;
    const tick = (now) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplayedBalance(startVal + diff * eased);
      if (p < 1) rafId = requestAnimationFrame(tick);
      else setDisplayedBalance(balance);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [balance]);

  useEffect(() => {
    const startVal = displayedJackpot;
    const diff = grandJackpot - startVal;
    if (Math.abs(diff) < 0.01) {
      setDisplayedJackpot(grandJackpot);
      return;
    }
    const start = performance.now();
    const duration = 500;
    let rafId = null;
    const tick = (now) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplayedJackpot(startVal + diff * eased);
      if (p < 1) rafId = requestAnimationFrame(tick);
      else setDisplayedJackpot(grandJackpot);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [grandJackpot]);

  // Cycle active payline animation when multiple winning lines hit
  useEffect(() => {
    if (isBusy || showAllWinsFlash || winningLines.length === 0) return;
    const interval = setInterval(() => {
      setActiveLineIdx((prev) => (prev + 1) % winningLines.length);
    }, 1350);
    return () => clearInterval(interval);
  }, [isBusy, showAllWinsFlash, winningLines]);

  const activeLine =
    !isBusy && !showAllWinsFlash && winningLines.length > 0
      ? winningLines[activeLineIdx % winningLines.length]
      : null;

  const activeHighlightSet = useMemo(() => {
    if (isBusy || showAllWinsFlash || !activeLine) return null;
    const set = new Set();
    activeLine.cells?.forEach((c) => set.add(`${c.col}-${c.row}`));
    return set;
  }, [isBusy, showAllWinsFlash, activeLine]);

  // Animate win odometer smoothly
  const animateWinCounter = useCallback((targetWin, duration = 650) => {
    if (targetWin <= 0) {
      setDisplayedWin(0);
      return;
    }
    const start = performance.now();
    let lastTick = 0;
    const step = (now) => {
      if (!mountedRef.current) return;
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayedWin(targetWin * eased);
      if (now - lastTick > 75 && progress < 0.95) {
        soundEngine.playCoinTick();
        lastTick = now;
      }
      if (progress < 1) {
        requestAnimationFrame(step);
      } else {
        setDisplayedWin(targetWin);
      }
    };
    requestAnimationFrame(step);
  }, []);

  const finalizeSpin = useCallback(
    (result) => {
      if (!mountedRef.current || !result) return;
      soundEngine.stopReelLoop();
      setCanSlamStop(false);
      pendingResultRef.current = null;
      setAnticipationCols([false, false, false, false, false]);
      setBalance(Number(result.newBalance));
      setGrandJackpot(Number(result.grandJackpot));
      setFreeSpinsRemaining(result.freeSpinsRemaining || 0);
      setFreeSpinsAccumulated(Number(result.freeSpinsAccumulatedWin || 0));
      setWinningLines(result.winningLines || []);

      const payout = Number(result.totalPayout || 0);
      if (payout > 0) {
        animateWinCounter(payout, turbo ? 360 : 750);
        soundEngine.playWin(result.winTier);

        // Flash all winning cells simultaneously for 650ms before cycling line-by-line
        setShowAllWinsFlash(true);
        const flashTimer = setTimeout(() => {
          if (mountedRef.current) setShowAllWinsFlash(false);
        }, turbo ? 320 : 650);
        timersRef.current.push(flashTimer);

        // Spawn floating +₹ score popups from winning line centers & coins
        const pops = [];
        (result.winningLines || []).slice(0, 3).forEach((ln, idx) => {
          const mid = ln.cells?.[Math.floor((ln.cells.length - 1) / 2)] || { col: 2, row: 1 };
          pops.push({
            id: `${Date.now()}-ln-${idx}`,
            col: mid.col,
            row: mid.row,
            label: `+₹${formatINR(ln.payout)}`,
            isCoin: false,
          });
        });
        if (Number(result.coinBonusAmount || 0) > 0) {
          pops.push({
            id: `${Date.now()}-coin`,
            col: 2,
            row: 0,
            label: `COINS +₹${formatINR(result.coinBonusAmount)}`,
            isCoin: true,
          });
        }
        setFloatingPops(pops);
        const popTimer = setTimeout(() => {
          if (mountedRef.current) setFloatingPops([]);
        }, 1450);
        timersRef.current.push(popTimer);
      }

      if (result.triggeredFirstClassFeature) {
        soundEngine.playFeatureTrigger();
        setCelebration({
          tier: 'MEGA_WIN',
          subtitle: '5+ OCEAN PEARL COINS LANDED!',
          title: 'MERMAID PEARL FEATURE',
          amount: payout,
          durationMs: 3600,
        });
      } else if (result.winTier === 'GRAND_JACKPOT') {
        soundEngine.playFeatureTrigger();
        setCelebration({
          tier: 'GRAND_JACKPOT',
          subtitle: 'ATLANTIS GRAND JACKPOT!',
          title: 'GRAND JACKPOT!',
          amount: payout,
          durationMs: 4800,
        });
      } else if (result.winTier === 'MEGA_WIN' || result.winTier === 'BIG_WIN') {
        setCelebration({
          tier: result.winTier,
          subtitle: `${Number(result.winMultiplier).toFixed(1)}x TOTAL BET`,
          title: result.winTier === 'MEGA_WIN' ? 'MEGA WIN!' : 'BIG WIN!',
          amount: payout,
          durationMs: 2800,
        });
      }

      const finishDelay = turbo ? 160 : 320;
      const tEnd = setTimeout(() => {
        if (mountedRef.current) setIsBusy(false);
      }, finishDelay);
      timersRef.current.push(tEnd);
    },
    [turbo, animateWinCounter]
  );

  const stopColumn = useCallback(
    (col, result, triggerAnticipation = false) => {
      if (!mountedRef.current || !result) return;
      spinningColsRef.current[col] = false;
      setGrid((prev) => {
        const next = [...prev];
        next[col] = result.grid[col];
        return next;
      });
      setSpinningCols((prev) => {
        const next = [...prev];
        next[col] = false;
        return next;
      });
      setJustStoppedCols((prev) => {
        const next = [...prev];
        next[col] = true;
        return next;
      });

      const hasSpecial = result.grid[col].some((c) => c.symbol === 'WILD' || c.symbol === 'COIN');
      if (col === 4) {
        soundEngine.stopReelLoop();
      }
      soundEngine.playReelStop(col, hasSpecial);

      if (triggerAnticipation && col === 2) {
        setAnticipationCols([false, false, false, true, true]);
        soundEngine.playAnticipation();
      }
      if (col === 4) {
        // Brief beat so the 5th column's stop sound rings out cleanly before win fanfare
        const finTimer = setTimeout(() => finalizeSpin(result), turbo ? 120 : 220);
        timersRef.current.push(finTimer);
      }
    },
    [finalizeSpin, turbo]
  );

  const handleSlamStop = useCallback(() => {
    const result = pendingResultRef.current;
    if (!isBusy || !canSlamStop || !result) return;
    clearAllTimers();
    setCanSlamStop(false);
    setAnticipationCols([false, false, false, false, false]);
    soundEngine.playSlamStop();

    const remainingCols = [0, 1, 2, 3, 4].filter((c) => spinningColsRef.current[c]);
    if (remainingCols.length === 0) {
      finalizeSpin(result);
      return;
    }
    remainingCols.forEach((col, idx) => {
      const t = setTimeout(() => stopColumn(col, result, false), idx * 45);
      timersRef.current.push(t);
    });
  }, [isBusy, canSlamStop, clearAllTimers, stopColumn, finalizeSpin]);

  const handleInspectSymbol = useCallback(
    (cell, col, row) => {
      if (isBusy) return;
      soundEngine.playPearlTap();
      const entry = paytable.find((p) => p.symbol === cell.symbol);
      setInspectedSymbol({
        symbol: cell.symbol,
        label: SYMBOL_LABELS[cell.symbol] || cell.symbol,
        col,
        row,
        coinValue: cell.coinValue,
        coinMultiplier: cell.coinMultiplier,
        wildMultiplier: cell.wildMultiplier,
        entry,
      });
      clearTimeout(inspectTimerRef.current);
      inspectTimerRef.current = setTimeout(() => {
        if (mountedRef.current) setInspectedSymbol(null);
      }, 2600);
    },
    [isBusy, paytable]
  );

  const handleSpin = useCallback(async () => {
    if (isBusy) {
      if (canSlamStop) handleSlamStop();
      return;
    }
    if (sessionExpiredMsg) {
      setAutoRemaining(0);
      return;
    }
    if (!gameActive) {
      showToast('Game is currently paused by Admin');
      setAutoRemaining(0);
      return;
    }
    if (freeSpinsRemaining === 0 && balance < currentBet) {
      showToast('Insufficient balance — open Wallet to add chips');
      setAutoRemaining(0);
      return;
    }

    clearAllTimers();
    setShowAutoMenu(false);
    setInspectedSymbol(null);
    setFloatingPops([]);
    setShowAllWinsFlash(false);
    setSpinPulseKey((k) => k + 1);
    setIsBusy(true);
    setCanSlamStop(false);
    pendingResultRef.current = null;
    setWinningLines([]);
    setActiveLineIdx(0);
    setDisplayedWin(0);
    setCelebration(null);
    setJustStoppedCols([false, false, false, false, false]);
    setAnticipationCols([false, false, false, false, false]);
    spinningColsRef.current = [true, true, true, true, true];
    setSpinningCols([true, true, true, true, true]);

    soundEngine.playSpinStart(turbo);

    if (!launchSession.token && freeSpinsRemaining === 0) {
      setBalance((prev) => Math.max(0, prev - currentBet));
    }

    const spinStartTs = performance.now();
    const idempotencyKey =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `${sessionId}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    let result = null;
    try {
      const res = await fetch('/api/game/spin', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-idempotency-key': idempotencyKey,
        },
        body: JSON.stringify({
          playerId: activePlayerId,
          betAmount: currentBet,
          turbo,
          sessionId,
          token: launchSession.token,
          partnerCode: launchSession.partnerCode,
          gid: launchSession.gid ? Number(launchSession.gid) : null,
          userId: launchSession.userId,
          username: launchSession.username,
          extsess: launchSession.extsess,
        }),
      });
      const rawText = await res.text();
      let data = {};
      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch {
        data = {};
      }
      if (!res.ok) {
        if (res.status === 401 || data.sessionExpired) {
          setSessionExpiredMsg(data.error || 'Session invalid or expired. Please return to lobby.');
          throw new Error(data.error || 'Session expired');
        }
        if (res.status === 502 || res.status === 504) {
          throw new Error(data.error || 'Wallet or backend server unavailable (502)');
        }
        throw new Error(data.error || 'Spin failed');
      }
      result = data;
    } catch (err) {
      soundEngine.stopReelLoop();
      spinningColsRef.current = [false, false, false, false, false];
      setSpinningCols([false, false, false, false, false]);
      setIsBusy(false);
      setCanSlamStop(false);
      setAutoRemaining(0);
      showToast(err.message || 'Connection error');
      syncState();
      return;
    }

    pendingResultRef.current = result;
    setCanSlamStop(true);

    // Check if early reels have 3+ coins for pro anticipation glow on reels 4 & 5
    let earlyCoins = 0;
    for (let c = 0; c < 3; c++) {
      for (let r = 0; r < 3; r++) {
        if (result.grid[c][r].symbol === 'COIN') earlyCoins++;
      }
    }
    const triggerAnticipation = earlyCoins >= 3 && !turbo;

    const elapsed = performance.now() - spinStartTs;
    const minSpinMs = turbo ? 750 : 2500;
    const baseDelay = Math.max(0, minSpinMs - elapsed);
    const stepMs = turbo ? 190 : 480;

    // Schedule crisp staggered reel stops col 0..4
    for (let col = 0; col < 5; col++) {
      const extraAnticipation = triggerAnticipation && col >= 3 ? (col - 2) * 650 : 0;
      const stopAt = baseDelay + col * stepMs + extraAnticipation;
      const t = setTimeout(() => stopColumn(col, result, triggerAnticipation), stopAt);
      timersRef.current.push(t);
    }
  }, [
    isBusy,
    canSlamStop,
    handleSlamStop,
    gameActive,
    freeSpinsRemaining,
    balance,
    currentBet,
    turbo,
    sessionId,
    activePlayerId,
    launchSession,
    sessionExpiredMsg,
    clearAllTimers,
    stopColumn,
    showToast,
    syncState,
  ]);

  // Auto-Spin & Free-Spin auto-continuation
  useEffect(() => {
    if (isBusy || celebration) return;
    if (autoRemaining > 0) {
      autoTimerRef.current = setTimeout(() => {
        setAutoRemaining((prev) => Math.max(0, prev - 1));
        handleSpin();
      }, turbo ? 260 : 750);
      return () => clearTimeout(autoTimerRef.current);
    }
  }, [isBusy, celebration, autoRemaining, turbo, handleSpin]);

  // Spacebar shortcut to spin
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.code === 'Space' && !showPaytable && !showWallet) {
        e.preventDefault();
        handleSpin();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleSpin, showPaytable, showWallet]);

  const changeBet = (delta) => {
    if (isBusy || freeSpinsRemaining > 0) return;
    const nextIdx = Math.min(betOptions.length - 1, Math.max(0, betIndex + delta));
    if (nextIdx !== betIndex) {
      setBetIndex(nextIdx);
      soundEngine.playBetChange(delta > 0);
    }
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
    if (!next) soundEngine.playButtonClick();
  };

  const toggleFullscreen = () => {
    soundEngine.playButtonClick();
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().then(() => setIsFullscreen(true)).catch(() => { });
    } else {
      document.exitFullscreen?.().then(() => setIsFullscreen(false)).catch(() => { });
    }
  };

  const handleCloseCelebration = useCallback(() => {
    setCelebration(null);
  }, []);

  const handleTopup = async (amount) => {
    const res = await fetch('/api/game/deposit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ playerId: activePlayerId, amount }),
    });
    if (res.ok) {
      const data = await res.json();
      setBalance(Number(data.balance));
      soundEngine.playWin('WIN');
    }
  };

  return (
    <div className="relative w-screen h-[100dvh] overflow-hidden flex flex-col items-center justify-between sm:justify-center px-2.5 sm:px-6 pt-2 pb-[max(0.65rem,env(safe-area-inset-bottom))] sm:py-4">
      <SceneryBackdrop />

      {/* Top Structured HUD Bar on Mobile; Fixed Corner Badges on Desktop */}
      <div className="w-full flex items-start justify-between gap-2 z-40 shrink-0 sm:contents">
        {/* Top-Left Corner: Crowned GRAND PEARL Jackpot Plaque */}
        <div className="sm:fixed sm:top-2 sm:left-3.5 sm:z-40">
          <div className="relative pt-2.5 sm:pt-3.5">
            {/* 3D Metallic Gold Royal Crown */}
            <svg
              viewBox="0 0 84 36"
              className="w-8 sm:w-11 h-auto absolute top-0 left-1/2 -translate-x-1/2 z-20 drop-shadow-[0_4px_8px_rgba(0,0,0,0.92)] pointer-events-none"
            >
              <defs>
                <linearGradient id="hdrCrownGold" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#fffbe0" />
                  <stop offset="40%" stopColor="#f5c954" />
                  <stop offset="85%" stopColor="#b8740e" />
                  <stop offset="100%" stopColor="#6e3f04" />
                </linearGradient>
              </defs>
              <path
                d="M12,32 L7,11 L27,21 L42,4 L57,21 L77,11 L72,32 Z"
                fill="url(#hdrCrownGold)"
                stroke="#522c02"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              <rect x="12" y="28" width="60" height="5" rx="2.5" fill="url(#hdrCrownGold)" stroke="#522c02" strokeWidth="1.5" />
              <circle cx="42" cy="4" r="3.4" fill="#fffbe0" stroke="#7a4604" strokeWidth="1.2" />
              <circle cx="7" cy="11" r="2.8" fill="#cffafe" stroke="#0e7490" strokeWidth="1" />
              <circle cx="77" cy="11" r="2.8" fill="#cffafe" stroke="#0e7490" strokeWidth="1" />
              <polygon points="42,15 47,21 42,27 37,21" fill="#e11d48" stroke="#ffe4e6" strokeWidth="1" />
            </svg>

            <div className="p-[2px] rounded-full bg-gradient-to-b from-[#fff3b0] via-[#e5b342] to-[#875309] shadow-[0_8px_24px_rgba(0,0,0,0.85),0_0_20px_rgba(251,191,36,0.28)]">
              <div className="crimson-plaque rounded-full border border-[#67e8f9]/45 px-3 sm:px-5 py-1 sm:py-1.5 text-center flex items-center gap-1.5 sm:gap-2.5">
                {/* Left Golden Laurel */}
                <svg viewBox="0 0 24 44" className="w-3 sm:w-3.5 h-auto text-[#f5cb5c] shrink-0 hidden sm:block">
                  <path d="M18,40 C8,32 6,18 14,4 M12,35 C5,32 4,26 8,23 M10,25 C4,22 4,16 9,13 M11,15 C6,12 7,7 13,5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
                </svg>
                <div>
                  <div className="text-[7px] sm:text-[10px] font-extrabold tracking-[0.2em] sm:tracking-[0.22em] text-cyan-100 leading-none">
                    GRAND PEARL
                  </div>
                  <div className="text-[11px] sm:text-base font-black text-[#fef3c7] tracking-tight mt-0.5 drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)] tabular-nums">
                    ₹{formatINR(displayedJackpot)}
                  </div>
                </div>
                {/* Right Golden Laurel */}
                <svg viewBox="0 0 24 44" className="w-3 sm:w-3.5 h-auto text-[#f5cb5c] scale-x-[-1] shrink-0 hidden sm:block">
                  <path d="M18,40 C8,32 6,18 14,4 M12,35 C5,32 4,26 8,23 M10,25 C4,22 4,16 9,13 M11,15 C6,12 7,7 13,5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
                </svg>
              </div>
            </div>
          </div>
        </div>

        {/* Top-Right Utility HUD */}
        <div className="pt-2 sm:pt-0 sm:fixed sm:top-2 sm:right-2.5 sm:z-40 flex items-center gap-1.5">
          {launchSession.username && (
            <div className="hidden md:flex items-center px-2.5 py-1 rounded-full bg-[#042138]/85 border border-cyan-300/40 text-[11px] font-bold text-cyan-100">
              {launchSession.username}
            </div>
          )}

          <button
            onClick={() => {
              soundEngine.playButtonClick();
              setShowWallet(true);
            }}
            className="flex items-center gap-1.5 px-2.5 py-1.5 sm:py-1 rounded-full bg-[#042138]/85 hover:bg-[#083457] border border-amber-400/60 text-[11px] font-bold shadow-lg backdrop-blur-sm cursor-pointer transition"
          >
            <Wallet className="w-3.5 h-3.5 text-amber-300" />
            <span className="text-amber-200/80 uppercase tracking-wider hidden sm:inline">Balance</span>
            <span className="text-white font-extrabold tabular-nums">
              {currencySym}{formatINR(displayedBalance, launchSession.currency)}
            </span>
          </button>

          <button
            onClick={() => {
              soundEngine.playButtonClick();
              setShowBetHistory(true);
            }}
            className="flex items-center gap-1 px-2.5 py-1.5 sm:py-1 rounded-full bg-[#042138]/85 hover:bg-[#083457] border border-cyan-300/50 text-[11px] font-bold text-cyan-100 shadow-lg backdrop-blur-sm cursor-pointer transition"
            title="Bet History"
          >
            <History className="w-3.5 h-3.5 text-cyan-300" />
            <span className="hidden sm:inline">History</span>
          </button>

          {(launchSession.closeUrl || launchSession.token) && (
            <button
              onClick={() => exitGame(launchSession.closeUrl)}
              className="w-8 h-8 rounded-full bg-rose-950/80 hover:bg-rose-900 border border-rose-400/60 flex items-center justify-center text-rose-200 cursor-pointer transition"
              title="Exit to Lobby"
              aria-label="Exit to Lobby"
            >
              <LogOut className="w-4 h-4" />
            </button>
          )}

          <button
            onClick={toggleMute}
            className="w-8 h-8 rounded-full bg-black/65 hover:bg-black/80 border border-amber-400/50 flex items-center justify-center text-amber-200 cursor-pointer transition"
            title={muted ? 'Unmute Sound' : 'Mute Sound'}
          >
            {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            onClick={toggleFullscreen}
            className="w-8 h-8 rounded-full bg-black/65 hover:bg-black/80 border border-amber-400/50 flex items-center justify-center text-amber-200 cursor-pointer transition hidden sm:flex"
            title="Toggle Fullscreen"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed top-14 left-1/2 -translate-x-1/2 z-50 px-5 py-2 rounded-full bg-rose-950/95 border border-amber-400 text-amber-100 text-xs sm:text-sm font-bold shadow-2xl">
          {toastMsg}
        </div>
      )}

      {/* Main Slot Machine Cabinet Container — centered & structured for mobile & desktop */}
      <div className="relative z-10 w-full flex-1 sm:flex-none min-h-0 flex flex-col items-center justify-center cabinet-max-width">
        {/* Top Center Seashell & Giant Pearl Crest + Active Free Spins indicator */}
        <div className="w-full flex items-end justify-center relative -mb-3.5 sm:-mb-6 z-30 pointer-events-none">
          <img
            src="/assets/mermaid/crest-shell-pearl.png"
            alt="Mermaid Pearl Crest"
            loading="eager"
            decoding="async"
            className="w-14 sm:w-28 h-auto drop-shadow-[0_6px_16px_rgba(0,0,0,0.85)]"
          />

          {freeSpinsRemaining > 0 && (
            <div className="absolute right-1 sm:right-14 bottom-1 sm:bottom-2 crimson-plaque rounded-full border-2 border-[#a5f3fc]/85 px-2.5 sm:px-4 py-1 sm:py-1.5 text-center shadow-[0_0_24px_rgba(34,211,238,0.5)] animate-pulse pointer-events-auto">
              <div className="text-[9px] sm:text-xs font-extrabold tracking-[0.12em] text-white uppercase">
                {freeSpinsRemaining} FREE SPINS
              </div>
              <div className="text-[9px] sm:text-[10px] font-bold text-amber-300 leading-none mt-0.5">
                WIN: ₹{formatINR(freeSpinsAccumulated)}
              </div>
            </div>
          )}
        </div>

        {/* Exact Layered Liquid-Water & Golden Arch Table Border */}
        <CrystalTableFrame>
          <div className="relative w-full h-full grid grid-cols-5">
            {[0, 1, 2, 3, 4].map((colIdx) => (
              <ReelColumn
                key={colIdx}
                colIndex={colIdx}
                cells={grid[colIdx] || SHOWCASE_GRID[colIdx]}
                isSpinning={spinningCols[colIdx]}
                justStopped={justStoppedCols[colIdx]}
                turbo={turbo}
                anticipation={anticipationCols[colIdx]}
                activeHighlightSet={activeHighlightSet}
                onInspectSymbol={handleInspectSymbol}
              />
            ))}

            {/* Underwater Caustic Glass Glaze inside the Reel Aquarium */}
            <div
              className="absolute inset-0 pointer-events-none z-20 opacity-30 mix-blend-screen animate-caustic-drift"
              style={{
                background:
                  'radial-gradient(ellipse 75% 45% at 50% 0%, rgba(165, 243, 252, 0.5), transparent 70%)',
              }}
            />

            {/* Animated SVG Winning Paylines Overlay */}
            <PaylineOverlay activeLine={activeLine} lineColorIndex={activeLineIdx} />

            {/* Floating +₹ Payout Popups */}
            {floatingPops.map((pop) => (
              <div
                key={pop.id}
                className={`absolute z-35 pointer-events-none animate-float-score px-2.5 py-0.5 rounded-full font-black text-xs sm:text-sm shadow-xl whitespace-nowrap ${pop.isCoin
                  ? 'bg-emerald-950/90 border border-emerald-300 text-emerald-200'
                  : 'bg-cyan-950/90 border border-amber-300 text-amber-200'
                  }`}
                style={{
                  left: `${pop.col * 20 + 10}%`,
                  top: `${pop.row * 33.3 + 12}%`,
                }}
              >
                {pop.label}
              </div>
            ))}

            {/* Interactive Click-to-Inspect Symbol Payout Tooltip */}
            {inspectedSymbol && !isBusy && (
              <div
                onClick={() => setInspectedSymbol(null)}
                className="absolute z-40 px-3 py-2 rounded-xl bg-[#042236]/95 border border-cyan-300/80 shadow-[0_8px_24px_rgba(0,0,0,0.85)] text-[11px] sm:text-xs text-white cursor-pointer backdrop-blur-md animate-banner-pop"
                style={{
                  left: `${Math.min(72, Math.max(8, inspectedSymbol.col * 20 + 2))}%`,
                  top: `${inspectedSymbol.row === 0 ? 34 : inspectedSymbol.row === 1 ? 6 : 36}%`,
                }}
              >
                <div className="font-black text-cyan-200">{inspectedSymbol.label}</div>
                {inspectedSymbol.symbol === 'COIN' ? (
                  <div className="text-emerald-300 font-bold mt-0.5">
                    Cash Value: ₹{formatINR((inspectedSymbol.coinValue || currentBet) * (inspectedSymbol.coinMultiplier || 1))} • 5+ triggers Free Spins!
                  </div>
                ) : inspectedSymbol.entry ? (
                  <div className="text-amber-200 mt-0.5 flex gap-2 font-semibold">
                    <span>5x: ₹{(currentBet * inspectedSymbol.entry.pay5).toFixed(0)}</span>
                    <span>4x: ₹{(currentBet * inspectedSymbol.entry.pay4).toFixed(0)}</span>
                    <span>3x: ₹{(currentBet * inspectedSymbol.entry.pay3).toFixed(0)}</span>
                  </div>
                ) : null}
              </div>
            )}

            {/* Floating Active Winning Line Pill */}
            {activeLine && !isBusy && (
              <div className="absolute bottom-1 sm:bottom-2 left-1/2 -translate-x-1/2 z-30 px-2.5 sm:px-3.5 py-0.5 sm:py-1 rounded-full bg-black/85 border border-amber-400 text-[9px] sm:text-xs font-extrabold text-amber-200 shadow-lg pointer-events-none whitespace-nowrap max-w-[92%] truncate">
                LINE {activeLine.lineNumber} • {activeLine.matchCount}x {SYMBOL_LABELS[activeLine.symbol] || activeLine.symbol}
                {activeLine.multiplierApplied > 1 ? ` (x${activeLine.multiplierApplied})` : ''} • +₹
                {formatINR(activeLine.payout)}
              </div>
            )}

            {/* Admin Pause Overlay */}
            {!gameActive && (
              <div className="absolute inset-0 z-40 bg-black/75 flex flex-col items-center justify-center text-center p-4">
                <PauseCircle className="w-12 h-12 text-amber-400 mb-2" />
                <div className="font-deco text-xl font-black text-amber-100">Table Paused by Admin</div>
                <div className="text-xs text-amber-200/75 mt-1">Waiting for operator to resume betting...</div>
              </div>
            )}
          </div>
        </CrystalTableFrame>

        {/* Bottom Floating 3D Atlantis Gold & Crystal-Water Console (Symmetric 2-row cockpit on mobile, single pill on desktop) */}
        <div className="w-full sm:w-[97%] mt-2 sm:-mt-2 z-20 rounded-[22px] sm:rounded-full p-[2px] gold-frame-outer shadow-[0_14px_36px_rgba(0,0,0,0.85),0_0_26px_rgba(34,211,238,0.22)] relative shrink-0">
          <div className="w-full rounded-[20px] sm:rounded-full ocean-console-dock border border-cyan-200/35 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-1.5 md:gap-2.5 px-2.5 py-2 sm:px-3.5 md:px-5 sm:py-2 relative">
            {/* Subtle top glass specular highlight */}
            <div className="pointer-events-none absolute inset-x-8 top-[1px] h-[1px] bg-gradient-to-r from-transparent via-cyan-100/60 to-transparent" />

            {/* Mobile Row 1: Symmetric 50/50 TOTAL BET + WIN/READY; Desktop flattens via sm:contents */}
            <div className="grid grid-cols-2 gap-2 w-full items-center sm:contents">
              {/* TOTAL BET Capsule */}
              <div className="flex flex-col items-center w-full sm:w-auto sm:order-2">
                <div className="w-full sm:w-auto p-[1.5px] rounded-full bg-gradient-to-b from-[#fff1b8] via-[#d99b26] to-[#7c4a08] shadow-[0_5px_14px_rgba(0,0,0,0.7)]">
                  <div className="flex items-center justify-between rounded-full overflow-hidden bg-[#031c32]/95 shadow-[inset_0_2px_8px_rgba(0,0,0,0.85)]">
                    <button
                      onClick={() => changeBet(-1)}
                      disabled={isBusy || freeSpinsRemaining > 0 || betIndex <= 0}
                      className="w-8 sm:w-9 h-9 gold-bevel-btn text-[#3b2003] font-black text-lg sm:text-xl flex items-center justify-center cursor-pointer disabled:opacity-40 transition shrink-0"
                      aria-label="Decrease bet"
                    >
                      −
                    </button>
                    <div className="px-1.5 sm:px-3.5 md:px-5 py-0.5 text-center flex-1 sm:flex-none sm:min-w-[96px] md:min-w-[112px] border-x border-amber-300/30 bg-[linear-gradient(180deg,rgba(8,52,84,0.65)_0%,rgba(2,20,38,0.95)_100%)]">
                      <div className="text-xs sm:text-base font-black text-white leading-tight tabular-nums drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
                        ₹{formatINR(currentBet)}
                      </div>
                      <div className="text-[7px] sm:text-[9px] font-bold tracking-[0.16em] sm:tracking-[0.18em] text-cyan-200/85 uppercase leading-none">
                        {freeSpinsRemaining > 0 ? 'FREE BET' : 'TOTAL BET'}
                      </div>
                    </div>
                    <button
                      onClick={() => changeBet(1)}
                      disabled={isBusy || freeSpinsRemaining > 0 || betIndex >= betOptions.length - 1}
                      className="w-8 sm:w-9 h-9 gold-bevel-btn text-[#3b2003] font-black text-lg sm:text-xl flex items-center justify-center cursor-pointer disabled:opacity-40 transition shrink-0"
                      aria-label="Increase bet"
                    >
                      +
                    </button>
                  </div>
                </div>
                <div className="hidden sm:flex items-center gap-1.5 text-[9px] font-bold tracking-[0.2em] text-amber-200/90 mt-0.5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
                  <span className="w-3 h-[1px] bg-gradient-to-r from-transparent to-amber-300/80" />
                  <span className="w-1 h-1 rounded-full bg-amber-300/85" />
                  <span>PLAYING 50 LINES</span>
                  <span className="w-1 h-1 rounded-full bg-amber-300/85" />
                  <span className="w-3 h-[1px] bg-gradient-to-l from-transparent to-amber-300/80" />
                </div>
              </div>

              {/* Center Sculpted Gold & Pearl-Studded WIN / READY Jewel Plaque */}
              <div className="w-full sm:flex-1 min-w-0 sm:min-w-[140px] sm:max-w-[235px] sm:mx-1 gold-win-capsule border-2 border-[#fff3bd] rounded-full p-[2px] sm:p-[3px] relative sm:order-3">
                {/* Flanking Pearl Studs */}
                <span className="hidden sm:block absolute left-2 top-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-[radial-gradient(circle_at_35%_30%,#ffffff_0%,#fde68a_55%,#92400e_100%)] shadow-[0_0_6px_rgba(255,243,189,0.9)]" />
                <span className="hidden sm:block absolute right-2 top-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-[radial-gradient(circle_at_35%_30%,#ffffff_0%,#fde68a_55%,#92400e_100%)] shadow-[0_0_6px_rgba(255,243,189,0.9)]" />
                <div className="relative overflow-hidden rounded-full bg-[linear-gradient(180deg,rgba(7,49,82,0.95)_0%,rgba(3,25,46,0.98)_55%,rgba(2,16,32,0.99)_100%)] border border-[#fef08a]/50 px-2.5 sm:px-7 py-0.5 sm:py-1 text-center shadow-[inset_0_2px_10px_rgba(0,0,0,0.85)]">
                  <div className="pointer-events-none absolute inset-x-3 top-0 h-1/2 rounded-full bg-gradient-to-b from-white/15 to-transparent" />
                  <div className="relative text-sm sm:text-2xl font-black text-white tracking-tight min-h-[19px] sm:min-h-[28px] flex items-center justify-center tabular-nums drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]">
                    {displayedWin > 0 ? (
                      <span className="text-[#fef08a] drop-shadow-[0_0_12px_rgba(251,191,36,0.65)]">
                        ₹{formatINR(displayedWin)}
                      </span>
                    ) : (
                      <span className="font-deco tracking-[0.2em] text-[#fff3bd]">READY</span>
                    )}
                  </div>
                  <div className="relative text-[7px] sm:text-[10px] font-extrabold tracking-[0.28em] text-cyan-200/90 uppercase leading-none">
                    WIN
                  </div>
                </div>
              </div>
            </div>

            {/* Mobile Row 2: Symmetric 3-column Action Bar ([i + TURBO] [SPIN] [AUTO + 50L]); Desktop flattens via sm:contents */}
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-1.5 w-full sm:contents">
              {/* Left Cluster on Mobile (i + TURBO); flattened on Desktop */}
              <div className="flex items-center justify-start gap-1.5 sm:contents">
                <button
                  onClick={() => {
                    soundEngine.playButtonClick();
                    setShowPaytable(true);
                  }}
                  className="p-[2px] rounded-full gold-frame-outer shadow-[0_4px_14px_rgba(0,0,0,0.75)] cursor-pointer transition-transform hover:scale-105 active:scale-95 shrink-0 sm:order-1"
                  title="Paytable & Rules"
                >
                  <span className="w-8 h-8 sm:w-10 sm:h-10 rounded-full tactile-sea-key border border-cyan-200/30 flex items-center justify-center font-serif italic font-black text-base sm:text-xl text-[#fde68a] drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
                    i
                  </span>
                </button>

                <button
                  onClick={() => {
                    soundEngine.playButtonClick();
                    setTurbo((t) => !t);
                  }}
                  className={`p-[1.5px] rounded-full cursor-pointer transition-transform hover:scale-105 active:scale-95 shrink-0 sm:order-4 ${turbo
                    ? 'bg-gradient-to-b from-[#a5f3fc] via-[#22d3ee] to-[#0e7490] shadow-[0_0_18px_rgba(34,211,238,0.8)]'
                    : 'bg-gradient-to-b from-[#fff1b8] via-[#d99b26] to-[#7c4a08] shadow-[0_4px_12px_rgba(0,0,0,0.65)]'
                    }`}
                >
                  <span
                    className={`px-2.5 sm:px-3 md:px-4 h-8 sm:h-9 md:h-10 rounded-full font-bold text-[9px] sm:text-[11px] md:text-xs tracking-wider uppercase flex items-center gap-1 sm:gap-1.5 ${turbo
                      ? 'bg-[linear-gradient(180deg,#0891b2_0%,#0e7490_55%,#164e63_100%)] text-white shadow-[inset_0_1.5px_2px_rgba(255,255,255,0.65)]'
                      : 'tactile-sea-key text-cyan-100'
                      }`}
                  >
                    <Zap className={`w-3 h-3 sm:w-3.5 sm:h-3.5 ${turbo ? 'text-[#fef08a]' : 'text-cyan-200'}`} />
                    <span>TURBO</span>
                  </span>
                </button>
              </div>

              {/* Center Hero Cardinal-Gem Sculpted Gold & Sapphire-Violet Crystal SPIN / SLAM-STOP Orb */}
              <div className="relative justify-self-center -my-0.5 sm:-my-3 md:-my-4 shrink-0 sm:order-6">
                {spinPulseKey > 0 && (
                  <span
                    key={spinPulseKey}
                    className="absolute inset-0 rounded-full border-2 border-amber-300 pointer-events-none animate-spin-shockwave"
                  />
                )}
                <button
                  onClick={handleSpin}
                  disabled={isBusy && !canSlamStop}
                  aria-label={canSlamStop ? 'Stop Reels' : 'Spin Reels'}
                  title={canSlamStop ? 'Click or Space to Slam-Stop!' : 'Spin Reels (Space)'}
                  className={`relative w-14 h-14 sm:w-16 sm:h-16 md:w-[74px] md:h-[74px] rounded-full p-[3.5px] gold-frame-outer shadow-[0_10px_30px_rgba(0,0,0,0.9),0_0_28px_rgba(251,191,36,0.5)] cursor-pointer transition-transform ${isBusy && !canSlamStop
                    ? 'opacity-90 cursor-wait'
                    : 'hover:scale-105 active:scale-95'
                    }`}
                >
                  {/* Cardinal Pearl & Aqua Gem Studs on the Gold Bezel */}
                  <span className="pointer-events-none absolute -top-0.5 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-[radial-gradient(circle_at_35%_30%,#ffffff_0%,#a5f3fc_65%,#0e7490_100%)] shadow-[0_0_6px_rgba(165,243,252,0.95)]" />
                  <span className="pointer-events-none absolute -bottom-0.5 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-[radial-gradient(circle_at_35%_30%,#ffffff_0%,#a5f3fc_65%,#0e7490_100%)] shadow-[0_0_6px_rgba(165,243,252,0.95)]" />
                  <span className="pointer-events-none absolute top-1/2 -left-0.5 -translate-y-1/2 w-2 h-2 rounded-full bg-[radial-gradient(circle_at_35%_30%,#ffffff_0%,#fde68a_65%,#92400e_100%)] shadow-[0_0_6px_rgba(253,230,138,0.95)]" />
                  <span className="pointer-events-none absolute top-1/2 -right-0.5 -translate-y-1/2 w-2 h-2 rounded-full bg-[radial-gradient(circle_at_35%_30%,#ffffff_0%,#fde68a_65%,#92400e_100%)] shadow-[0_0_6px_rgba(253,230,138,0.95)]" />

                  <div className="relative overflow-hidden w-full h-full rounded-full bg-[radial-gradient(circle_at_35%_22%,#7c83ff_0%,#312e81_48%,#0d1136_100%)] border-2 border-[#fff3bd] flex items-center justify-center shadow-[inset_0_4px_14px_rgba(165,243,252,0.55),inset_0_-6px_12px_rgba(2,6,23,0.85)]">
                    {/* Crystal Dome Specular Arc */}
                    <div className="pointer-events-none absolute inset-x-2 top-1 h-1/3 rounded-full bg-gradient-to-b from-white/35 to-transparent" />
                    {canSlamStop ? (
                      <div className="relative w-5 h-5 sm:w-7 sm:h-7 rounded-md bg-gradient-to-b from-[#fef08a] to-[#f59e0b] border border-white shadow-[0_0_16px_rgba(254,240,138,0.95)] animate-pulse" />
                    ) : (
                      <svg
                        viewBox="0 0 64 64"
                        className={`relative w-7 h-7 sm:w-9 sm:h-9 md:w-11 md:h-11 text-[#fde68a] drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)] ${isBusy ? 'animate-spin-arrows' : ''
                          }`}
                      >
                        <path
                          d="M16 28 A17 17 0 0 1 46 20 L49 14 L52 28 L38 25 L42 22 A12 12 0 0 0 21 29 Z"
                          fill="currentColor"
                        />
                        <path
                          d="M48 36 A17 17 0 0 1 18 44 L15 50 L12 36 L26 39 L22 42 A12 12 0 0 0 43 35 Z"
                          fill="currentColor"
                        />
                      </svg>
                    )}
                  </div>
                </button>
              </div>

              {/* Right Cluster on Mobile (AUTO + 50 LINES badge); flattened on Desktop */}
              <div className="flex items-center justify-end gap-1.5 sm:contents">
                <div className="relative shrink-0 sm:order-5">
                  <button
                    onClick={() => {
                      soundEngine.playButtonClick();
                      if (autoRemaining > 0) {
                        setAutoRemaining(0);
                      } else {
                        setShowAutoMenu((s) => !s);
                      }
                    }}
                    className={`p-[1.5px] rounded-full cursor-pointer transition-transform hover:scale-105 active:scale-95 ${autoRemaining > 0
                      ? 'bg-gradient-to-b from-[#fef08a] via-[#f43f5e] to-[#881337] shadow-[0_0_18px_rgba(244,63,94,0.8)] animate-pulse'
                      : 'bg-gradient-to-b from-[#fff1b8] via-[#d99b26] to-[#7c4a08] shadow-[0_4px_12px_rgba(0,0,0,0.65)]'
                      }`}
                  >
                    <span
                      className={`px-2.5 sm:px-3 md:px-4 h-8 sm:h-9 md:h-10 rounded-full font-bold text-[9px] sm:text-[11px] md:text-xs tracking-wider uppercase flex items-center gap-1 sm:gap-1.5 ${autoRemaining > 0
                        ? 'bg-[linear-gradient(180deg,#e11d48_0%,#9f1239_60%,#4c0519_100%)] text-white'
                        : 'tactile-sea-key text-cyan-100'
                        }`}
                    >
                      <RotateCw className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-cyan-200" />
                      <span>{autoRemaining > 0 ? `STOP (${autoRemaining})` : 'AUTO'}</span>
                    </span>
                  </button>

                  {showAutoMenu && (
                    <div className="absolute bottom-12 right-0 bg-[#042236] border-2 border-[#67e8f9] rounded-xl p-2 shadow-2xl flex flex-col gap-1 min-w-[115px] z-50">
                      <div className="text-[10px] font-bold text-cyan-300 uppercase px-2 py-0.5">
                        Auto Spins
                      </div>
                      {[10, 25, 50, 100].map((count) => (
                        <button
                          key={count}
                          onClick={() => {
                            soundEngine.playButtonClick();
                            setShowAutoMenu(false);
                            setAutoRemaining(count);
                          }}
                          className="px-3 py-1.5 rounded-lg hover:bg-cyan-500/25 text-xs font-extrabold text-white text-left cursor-pointer"
                        >
                          {count} Spins
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Compact 50 LINES Jewel Badge balancing the 'i' medallion on Mobile */}
                <div className="sm:hidden px-2 h-8 rounded-full border border-amber-300/45 bg-[#031c32]/90 flex flex-col items-center justify-center leading-none shrink-0 shadow-[inset_0_1px_4px_rgba(0,0,0,0.8)]">
                  <span className="text-[10px] font-black text-[#fde68a] leading-none">50</span>
                  <span className="text-[6px] font-bold tracking-[0.14em] text-cyan-200/85 uppercase mt-0.5">LINES</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Big Win / Feature Celebration Canvas */}
      <WinCelebrationCanvas celebration={celebration} onClose={handleCloseCelebration} />

      {/* Subtle Foreground Rising Sea Bubbles around cabinet edges */}
      <div className="fixed inset-0 pointer-events-none z-30 overflow-hidden">
        {[
          { left: '4%', top: '82%', size: 14, dur: '6.2s', delay: '0s' },
          { left: '9%', top: '65%', size: 9, dur: '5.1s', delay: '1.4s' },
          { left: '14%', top: '88%', size: 11, dur: '7.0s', delay: '0.6s' },
          { left: '86%', top: '85%', size: 13, dur: '6.4s', delay: '0.9s' },
          { left: '92%', top: '70%', size: 10, dur: '5.5s', delay: '2.1s' },
          { left: '96%', top: '88%', size: 16, dur: '7.4s', delay: '0.3s' },
        ].map((b, i) => (
          <span
            key={i}
            className="absolute rounded-full animate-bubble-rise"
            style={{
              left: b.left,
              top: b.top,
              width: b.size,
              height: b.size,
              '--dur': b.dur,
              '--delay': b.delay,
              background:
                'radial-gradient(circle at 30% 30%, rgba(255,255,255,0.9), rgba(103,232,249,0.25) 60%, rgba(103,232,249,0.06))',
              border: '1px solid rgba(207, 250, 254, 0.7)',
              boxShadow: '0 0 10px rgba(103, 232, 249, 0.4)',
            }}
          />
        ))}
      </div>

      {/* Lazy-Loaded Modals for ultra-fast initial load */}
      <Suspense fallback={null}>
        {showPaytable && (
          <PaytableModal
            open={showPaytable}
            onClose={() => setShowPaytable(false)}
            paytable={paytable}
            betAmount={currentBet}
          />
        )}
        {showWallet && (
          <WalletHistoryModal
            open={showWallet}
            onClose={() => setShowWallet(false)}
            balance={balance}
            allowDemoTopup={allowDemoTopup}
            onTopup={handleTopup}
            playerId={activePlayerId}
            onOpenBetHistory={() => {
              setShowWallet(false);
              setShowBetHistory(true);
            }}
          />
        )}
        {showBetHistory && (
          <div className="fixed inset-0 z-50">
            <BetHistoryPage
              onBack={() => setShowBetHistory(false)}
              playerId={activePlayerId}
              currentSessionId={sessionId}
              balance={balance}
            />
          </div>
        )}
      </Suspense>

      {/* Session Invalid / Expired Modal (ERR-0011 / 0012 / 0013) */}
      {sessionExpiredMsg && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl border-2 border-amber-400 bg-gradient-to-b from-[#083b57] via-[#042133] to-[#02101a] p-6 text-center shadow-2xl">
            <h2 className="font-deco text-xl font-black text-amber-200">Session Expired</h2>
            <p className="text-xs sm:text-sm text-cyan-100/85 mt-2 leading-relaxed">{sessionExpiredMsg}</p>
            <button
              onClick={() => exitGame(launchSession.closeUrl)}
              className="mt-5 px-6 py-2.5 rounded-full gold-bevel-btn text-[#2b0903] font-black text-sm cursor-pointer"
            >
              Return to Lobby
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
