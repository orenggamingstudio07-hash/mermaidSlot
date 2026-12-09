import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Check, ChevronLeft, ChevronRight, Copy, History, RefreshCw, Search } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';

function formatINR(num) {
  return Number(num || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatDateTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export default function BetHistoryPage({ onBack, playerId, currentSessionId, balance }) {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState('ALL');
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [copiedKey, setCopiedKey] = useState(null);

  const loadHistory = useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true);
    try {
      const res = await fetch(
        `/api/game/history?playerId=${encodeURIComponent(playerId || 'player-1')}&limit=100`
      );
      if (res.ok) {
        const data = await res.json();
        setRecords(Array.isArray(data) ? data : []);
      } else {
        setRecords([]);
      }
    } catch {
      setRecords([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [playerId]);

  useEffect(() => {
    loadHistory(false);
  }, [loadHistory]);

  const copyId = (text, key) => {
    if (!text) return;
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(key);
    setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1400);
  };

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return records.filter((item) => {
      const betId = (item.betId || `BET-${String(item.id || '').padStart(6, '0')}`).toLowerCase();
      const sesId = (item.sessionId || 'SES-LEGACY').toLowerCase();

      if (filterMode === 'SESSION' && currentSessionId && sesId !== currentSessionId.toLowerCase()) {
        return false;
      }
      if (filterMode === 'WINS' && Number(item.totalPayout || 0) <= 0) {
        return false;
      }
      if (filterMode === 'FEATURE' && !item.triggeredFeature && !item.freeSpin) {
        return false;
      }

      if (!q) return true;
      return betId.includes(q) || sesId.includes(q) || String(item.id || '').includes(q);
    });
  }, [records, searchQuery, filterMode, currentSessionId]);

  const summary = useMemo(() => {
    let wagered = 0;
    let won = 0;
    let bestMult = 0;
    for (const r of filteredRecords) {
      if (!r.freeSpin) wagered += Number(r.betAmount || 0);
      won += Number(r.totalPayout || 0);
      bestMult = Math.max(bestMult, Number(r.winMultiplier || 0));
    }
    return {
      count: filteredRecords.length,
      wagered,
      won,
      bestMult,
    };
  }, [filteredRecords]);

  const totalPages = Math.max(1, Math.ceil(filteredRecords.length / pageSize));
  const safePage = Math.min(page, totalPages - 1);
  const pagedRecords = useMemo(
    () => filteredRecords.slice(safePage * pageSize, (safePage + 1) * pageSize),
    [filteredRecords, safePage, pageSize]
  );

  return (
    <div className="relative z-40 w-full h-[100dvh] overflow-y-auto bg-[radial-gradient(circle_at_top,#0a4569_0%,#031d33_55%,#010d18_100%)] text-white px-3 sm:px-6 py-4 sm:py-6">
      <div className="max-w-6xl mx-auto flex flex-col gap-4">
        {/* Header Navigation Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-cyan-300/35 bg-[#042238]/85 px-4 py-3 shadow-[0_12px_32px_rgba(0,0,0,0.65)] backdrop-blur-md">
          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                soundEngine.playButtonClick();
                onBack();
              }}
              className="px-3.5 py-2 rounded-full gold-bevel-btn text-[#2b0903] font-black text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Table</span>
            </button>
            <div>
              <div className="flex items-center gap-2">
                <History className="w-4 h-4 text-amber-300" />
                <h1 className="font-deco text-lg sm:text-2xl font-black text-amber-100">
                  Bet History
                </h1>
              </div>
              <p className="text-[11px] text-cyan-200/80">
                Balance: <span className="font-bold text-white">₹{formatINR(balance)}</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {currentSessionId && (
              <button
                onClick={() => copyId(currentSessionId, 'header-session')}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#021627] border border-cyan-300/40 text-[11px] font-mono text-cyan-200 hover:border-amber-300/70 cursor-pointer transition"
                title="Copy Current Session ID"
              >
                <span className="text-amber-300 font-sans font-bold uppercase tracking-wider text-[10px]">
                  Session:
                </span>
                <span className="font-bold text-white">{currentSessionId}</span>
                {copiedKey === 'header-session' ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-cyan-300/75" />
                )}
              </button>
            )}

            <button
              onClick={() => {
                soundEngine.playButtonClick();
                loadHistory(true);
              }}
              disabled={refreshing}
              className="px-3 py-1.5 rounded-full tactile-sea-key border border-cyan-300/45 text-xs font-bold text-cyan-100 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
          <div className="rounded-xl border border-cyan-300/25 bg-[#042035]/80 p-3">
            <div className="text-[10px] font-bold uppercase tracking-wider text-cyan-200/75">Total Spins</div>
            <div className="text-lg sm:text-xl font-black text-white mt-0.5 tabular-nums">{summary.count}</div>
          </div>
          <div className="rounded-xl border border-cyan-300/25 bg-[#042035]/80 p-3">
            <div className="text-[10px] font-bold uppercase tracking-wider text-cyan-200/75">Total Wagered</div>
            <div className="text-lg sm:text-xl font-black text-amber-200 mt-0.5 tabular-nums">
              ₹{formatINR(summary.wagered)}
            </div>
          </div>
          <div className="rounded-xl border border-cyan-300/25 bg-[#042035]/80 p-3">
            <div className="text-[10px] font-bold uppercase tracking-wider text-cyan-200/75">Total Won</div>
            <div className="text-lg sm:text-xl font-black text-emerald-300 mt-0.5 tabular-nums">
              ₹{formatINR(summary.won)}
            </div>
          </div>
          <div className="rounded-xl border border-cyan-300/25 bg-[#042035]/80 p-3">
            <div className="text-[10px] font-bold uppercase tracking-wider text-cyan-200/75">Best Multiplier</div>
            <div className="text-lg sm:text-xl font-black text-cyan-200 mt-0.5 tabular-nums">
              {summary.bestMult.toFixed(2)}x
            </div>
          </div>
        </div>

        {/* Search & Filter Controls */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 rounded-xl border border-cyan-300/25 bg-[#031b2e]/85 p-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-cyan-300/70 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(0);
              }}
              placeholder="Search by Bet ID or Session ID..."
              className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#021220] border border-cyan-300/30 text-xs sm:text-sm text-white placeholder:text-cyan-200/45 focus:outline-none focus:border-amber-300"
            />
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {[
              { id: 'ALL', label: 'All' },
              { id: 'SESSION', label: 'This Session' },
              { id: 'WINS', label: 'Wins Only' },
              { id: 'FEATURE', label: 'Feature / Free' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => {
                  setFilterMode(tab.id);
                  setPage(0);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition ${
                  filterMode === tab.id
                    ? 'gold-bevel-btn text-[#2b0903]'
                    : 'bg-[#04243c] border border-cyan-300/30 text-cyan-100 hover:bg-[#073354]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Bet History Ledger */}
        {loading ? (
          <div className="rounded-2xl border border-cyan-300/25 bg-[#042035]/70 py-14 text-center text-sm text-cyan-200/75">
            Loading bet history...
          </div>
        ) : filteredRecords.length === 0 ? (
          <div className="rounded-2xl border border-cyan-300/25 bg-[#042035]/70 py-14 text-center text-sm text-cyan-200/75">
            No matching bets found.
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto rounded-2xl border border-amber-400/30 bg-[#031a2c]/90 shadow-xl">
              <table className="w-full text-xs text-left">
                <thead className="bg-black/45 text-amber-300 uppercase tracking-wider">
                  <tr>
                    <th className="px-4 py-3">Bet ID</th>
                    <th className="px-4 py-3">Session ID</th>
                    <th className="px-4 py-3">Time</th>
                    <th className="px-4 py-3">Bet</th>
                    <th className="px-4 py-3">Win</th>
                    <th className="px-4 py-3">Mult</th>
                    <th className="px-4 py-3">Lines</th>
                    <th className="px-4 py-3">Mode</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-cyan-300/15">
                  {pagedRecords.map((item) => {
                    const betId = item.betId || `BET-${String(item.id || '').padStart(6, '0')}`;
                    const sesId = item.sessionId || 'SES-LEGACY';
                    const payout = Number(item.totalPayout || 0);
                    return (
                      <tr key={item.id} className="hover:bg-white/5 transition-colors">
                        <td className="px-4 py-2.5 font-mono font-bold text-amber-200">
                          <button
                            onClick={() => copyId(betId, `bet-${item.id}`)}
                            className="inline-flex items-center gap-1.5 hover:text-white cursor-pointer"
                            title="Copy Bet ID"
                          >
                            <span>{betId}</span>
                            {copiedKey === `bet-${item.id}` ? (
                              <Check className="w-3 h-3 text-emerald-400" />
                            ) : (
                              <Copy className="w-3 h-3 opacity-55" />
                            )}
                          </button>
                        </td>
                        <td className="px-4 py-2.5 font-mono text-cyan-200">
                          <button
                            onClick={() => copyId(sesId, `ses-${item.id}`)}
                            className="inline-flex items-center gap-1.5 hover:text-white cursor-pointer"
                            title="Copy Session ID"
                          >
                            <span>{sesId}</span>
                            {copiedKey === `ses-${item.id}` ? (
                              <Check className="w-3 h-3 text-emerald-400" />
                            ) : (
                              <Copy className="w-3 h-3 opacity-55" />
                            )}
                          </button>
                        </td>
                        <td className="px-4 py-2.5 text-cyan-100/75 whitespace-nowrap">
                          {formatDateTime(item.createdAt)}
                        </td>
                        <td className="px-4 py-2.5 font-semibold tabular-nums">
                          {item.freeSpin ? 'FREE' : `₹${formatINR(item.betAmount)}`}
                        </td>
                        <td
                          className={`px-4 py-2.5 font-bold tabular-nums ${
                            payout > 0 ? 'text-emerald-300' : 'text-white/45'
                          }`}
                        >
                          ₹{formatINR(payout)}
                        </td>
                        <td className="px-4 py-2.5 text-amber-200 tabular-nums">
                          {Number(item.winMultiplier || 0).toFixed(2)}x
                        </td>
                        <td className="px-4 py-2.5 text-cyan-100/80 tabular-nums">
                          {item.winningLinesCount ?? 0}
                        </td>
                        <td className="px-4 py-2.5">
                          {item.triggeredFeature ? (
                            <span className="px-2 py-0.5 rounded bg-rose-600/40 border border-rose-400/50 text-rose-200 font-bold">
                              FEATURE!
                            </span>
                          ) : item.freeSpin ? (
                            <span className="px-2 py-0.5 rounded bg-amber-500/30 text-amber-200 font-bold">
                              FREE SPIN
                            </span>
                          ) : (
                            <span className="text-white/60">BASE</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Card List */}
            <div className="grid grid-cols-1 gap-2.5 md:hidden">
              {pagedRecords.map((item) => {
                const betId = item.betId || `BET-${String(item.id || '').padStart(6, '0')}`;
                const sesId = item.sessionId || 'SES-LEGACY';
                const payout = Number(item.totalPayout || 0);
                return (
                  <div
                    key={item.id}
                    className="rounded-xl border border-cyan-300/30 bg-[#042035]/90 p-3 flex flex-col gap-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <button
                        onClick={() => copyId(betId, `mbet-${item.id}`)}
                        className="inline-flex items-center gap-1 font-mono text-xs font-bold text-amber-200 cursor-pointer"
                      >
                        <span>{betId}</span>
                        {copiedKey === `mbet-${item.id}` ? (
                          <Check className="w-3 h-3 text-emerald-400" />
                        ) : (
                          <Copy className="w-3 h-3 opacity-60" />
                        )}
                      </button>
                      <span className="text-[10px] text-cyan-200/70">{formatDateTime(item.createdAt)}</span>
                    </div>

                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <button
                        onClick={() => copyId(sesId, `mses-${item.id}`)}
                        className="inline-flex items-center gap-1 font-mono text-cyan-200/90 cursor-pointer"
                      >
                        <span className="text-cyan-300/60 font-sans">Session:</span>
                        <span>{sesId}</span>
                        {copiedKey === `mses-${item.id}` ? (
                          <Check className="w-3 h-3 text-emerald-400" />
                        ) : (
                          <Copy className="w-3 h-3 opacity-50" />
                        )}
                      </button>
                      {item.triggeredFeature ? (
                        <span className="px-2 py-0.5 rounded bg-rose-600/40 border border-rose-400/50 text-rose-200 font-bold text-[10px]">
                          FEATURE!
                        </span>
                      ) : item.freeSpin ? (
                        <span className="px-2 py-0.5 rounded bg-amber-500/30 text-amber-200 font-bold text-[10px]">
                          FREE SPIN
                        </span>
                      ) : (
                        <span className="text-white/60 text-[10px] font-bold">BASE</span>
                      )}
                    </div>

                    <div className="grid grid-cols-3 gap-2 pt-1.5 border-t border-cyan-300/15 text-xs">
                      <div>
                        <div className="text-[9px] uppercase text-cyan-200/60">Bet</div>
                        <div className="font-bold tabular-nums">
                          {item.freeSpin ? 'FREE' : `₹${formatINR(item.betAmount)}`}
                        </div>
                      </div>
                      <div>
                        <div className="text-[9px] uppercase text-cyan-200/60">Win</div>
                        <div
                          className={`font-bold tabular-nums ${
                            payout > 0 ? 'text-emerald-300' : 'text-white/50'
                          }`}
                        >
                          ₹{formatINR(payout)}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-[9px] uppercase text-cyan-200/60">Mult</div>
                        <div className="font-bold text-amber-200 tabular-nums">
                          {Number(item.winMultiplier || 0).toFixed(2)}x
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Pagination Footer */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-cyan-300/25 bg-[#031b2e]/90 px-4 py-2.5 text-xs text-cyan-100">
              <div className="flex items-center gap-2.5">
                <span>
                  Showing{' '}
                  <span className="font-bold text-white">
                    {filteredRecords.length === 0 ? 0 : safePage * pageSize + 1}–
                    {Math.min(filteredRecords.length, (safePage + 1) * pageSize)}
                  </span>{' '}
                  of <span className="font-bold text-white">{filteredRecords.length}</span>
                </span>
                <select
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value));
                    setPage(0);
                  }}
                  className="rounded-lg bg-[#021220] border border-cyan-300/35 px-2 py-1 text-xs font-bold text-cyan-100 cursor-pointer"
                >
                  {[10, 20, 50].map((sz) => (
                    <option key={sz} value={sz}>
                      {sz} / page
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safePage <= 0}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  className="px-2.5 py-1.5 rounded-lg bg-[#04243c] border border-cyan-300/30 hover:bg-[#073354] text-cyan-100 font-bold flex items-center gap-1 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Prev</span>
                </button>
                <span className="px-2 font-bold text-amber-200 tabular-nums">
                  {safePage + 1} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={safePage + 1 >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                  className="px-2.5 py-1.5 rounded-lg bg-[#04243c] border border-cyan-300/30 hover:bg-[#073354] text-cyan-100 font-bold flex items-center gap-1 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <span>Next</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
