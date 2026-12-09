import React, { useCallback, useEffect, useState } from 'react';
import { Dices, Search, RefreshCw } from 'lucide-react';
import Pagination from '../components/Pagination';
import { formatINR, formatDateTime } from '../utils/formatters';

export default function RoundsRngPage({ token, dashboard }) {
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(20);
  const [mode, setMode] = useState('ALL');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState({
    items: [],
    page: 0,
    size: 20,
    totalElements: 0,
    totalPages: 1,
  });

  const loadRounds = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        page: String(page),
        size: String(size),
        mode,
        search: search.trim(),
      });
      const res = await fetch(`/api/admin/rounds?${qs.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } catch {
      // Ignore transient network errors
    } finally {
      setLoading(false);
    }
  }, [token, page, size, mode, search]);

  useEffect(() => {
    loadRounds();
  }, [loadRounds]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 flex items-center gap-2">
            <Dices className="w-5 h-5 text-indigo-600" />
            <span>Rounds &amp; RNG Telemetry</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Inspect every spin&apos;s RNG reel grid outcome, winning lines, and profit target at spin time.
          </p>
        </div>

        <button
          type="button"
          onClick={loadRounds}
          disabled={loading}
          className="px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 flex items-center gap-1.5 cursor-pointer shadow-2xs"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Reload Rounds</span>
        </button>
      </div>

      {/* Live RNG Engine Configuration Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-2xs">
          <div className="text-[10px] font-bold uppercase text-slate-400">Profit Mode</div>
          <div className="text-xs font-extrabold text-indigo-700 mt-1 truncate">
            {dashboard?.profitMode || 'PROFIT_GUARD'}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-2xs">
          <div className="text-[10px] font-bold uppercase text-slate-400">Target RTP / Margin</div>
          <div className="text-xs font-extrabold text-slate-900 mt-1 tabular-nums">
            {Number(dashboard?.targetRtpPercent || 0).toFixed(1)}% /{' '}
            {Number(dashboard?.targetProfitMarginPercent || 0).toFixed(1)}%
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-2xs">
          <div className="text-[10px] font-bold uppercase text-slate-400">Hit Frequency</div>
          <div className="text-xs font-extrabold text-slate-900 mt-1 tabular-nums">
            {Number(dashboard?.hitFrequencyPercent || 0).toFixed(1)}%
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-2xs">
          <div className="text-[10px] font-bold uppercase text-slate-400">Feature Chance</div>
          <div className="text-xs font-extrabold text-slate-900 mt-1 tabular-nums">
            {Number(dashboard?.featureTriggerChancePercent || 0).toFixed(1)}%
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-2xs">
          <div className="text-[10px] font-bold uppercase text-slate-400">Wild x2 Rate</div>
          <div className="text-xs font-extrabold text-slate-900 mt-1 tabular-nums">
            {Number(dashboard?.wildMultiplierChancePercent || 0).toFixed(1)}%
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-2xs">
          <div className="text-[10px] font-bold uppercase text-slate-400">Max Win Cap</div>
          <div className="text-xs font-extrabold text-slate-900 mt-1 tabular-nums">
            {Number(dashboard?.maxWinMultiplierCap || 0).toFixed(0)}x
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
            placeholder="Search Bet ID, Session ID, or Player..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-indigo-500 shadow-2xs"
          />
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {[
            { id: 'ALL', label: 'All Rounds' },
            { id: 'WINS', label: 'Wins Only' },
            { id: 'FREE', label: 'Free Spins' },
            { id: 'FEATURE', label: 'Features' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                setMode(tab.id);
                setPage(0);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition border ${
                mode === tab.id
                  ? 'bg-indigo-600 border-indigo-600 text-white'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Paginated Rounds Table */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3">Bet ID</th>
                <th className="px-4 py-3">Session ID</th>
                <th className="px-4 py-3">Player</th>
                <th className="px-4 py-3">RNG Grid Outcome</th>
                <th className="px-4 py-3">Lines</th>
                <th className="px-4 py-3">Bet / Win</th>
                <th className="px-4 py-3">Target Margin</th>
                <th className="px-4 py-3">Mode</th>
                <th className="px-4 py-3">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.items.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/80">
                  <td className="px-4 py-2.5 font-mono font-bold text-indigo-700 whitespace-nowrap">
                    {r.betId || `BET-${String(r.id).padStart(6, '0')}`}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-slate-600 whitespace-nowrap">
                    {r.sessionId || 'SES-LEGACY'}
                  </td>
                  <td className="px-4 py-2.5 font-semibold text-slate-900">{r.playerUsername}</td>
                  <td className="px-4 py-2.5 font-mono text-[10px] text-slate-600 max-w-[240px] truncate" title={r.gridSummary}>
                    {r.gridSummary || '—'}
                  </td>
                  <td className="px-4 py-2.5 font-bold text-slate-700 tabular-nums">
                    {r.winningLinesCount}
                  </td>
                  <td className="px-4 py-2.5 tabular-nums whitespace-nowrap">
                    <span className="text-slate-600">
                      {r.freeSpin ? 'FREE' : `₹${formatINR(r.betAmount)}`}
                    </span>
                    <span className="mx-1 text-slate-300">/</span>
                    <span
                      className={`font-bold ${
                        Number(r.totalPayout || 0) > 0 ? 'text-emerald-600' : 'text-slate-400'
                      }`}
                    >
                      ₹{formatINR(r.totalPayout)}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 font-semibold text-amber-600 tabular-nums">
                    {Number(r.profitMarginTargetAtSpin || 0).toFixed(1)}%
                  </td>
                  <td className="px-4 py-2.5">
                    {r.triggeredFeature ? (
                      <span className="px-2 py-0.5 rounded bg-rose-50 border border-rose-200 text-rose-700 font-bold text-[10px]">
                        FEATURE
                      </span>
                    ) : r.freeSpin ? (
                      <span className="px-2 py-0.5 rounded bg-sky-50 border border-sky-200 text-sky-700 font-bold text-[10px]">
                        FREE
                      </span>
                    ) : (
                      <span className="text-slate-500 text-[10px] font-semibold">BASE</span>
                    )}
                  </td>
                  <td className="px-4 py-2.5 text-slate-500 whitespace-nowrap">
                    {formatDateTime(r.createdAt)}
                  </td>
                </tr>
              ))}
              {!loading && data.items.length === 0 && (
                <tr>
                  <td colSpan={9} className="px-4 py-8 text-center text-slate-400">
                    No rounds found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          page={data.page}
          size={data.size}
          totalElements={data.totalElements}
          totalPages={data.totalPages}
          onPageChange={setPage}
          onSizeChange={(newSize) => {
            setSize(newSize);
            setPage(0);
          }}
        />
      </div>
    </div>
  );
}
