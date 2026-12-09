import React, { useCallback, useEffect, useState } from 'react';
import { ReceiptText, Search } from 'lucide-react';
import Pagination from '../components/Pagination';
import { formatINR, formatDateTime } from '../utils/formatters';

export default function SpinLedgerPage({ token }) {
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(20);
  const [query, setQuery] = useState('');
  const [modeFilter, setModeFilter] = useState('ALL');
  const [data, setData] = useState({
    items: [],
    page: 0,
    size: 20,
    totalElements: 0,
    totalPages: 1,
  });

  const loadLedger = useCallback(async () => {
    if (!token) return;
    try {
      const qs = new URLSearchParams({
        page: String(page),
        size: String(size),
        mode: modeFilter,
        search: query.trim(),
      });
      const res = await fetch(`/api/admin/rounds?${qs.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } catch {
      // Ignore transient error
    }
  }, [token, page, size, modeFilter, query]);

  useEffect(() => {
    loadLedger();
  }, [loadLedger]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl sm:text-2xl font-black text-slate-900 flex items-center gap-2">
          <ReceiptText className="w-5 h-5 text-indigo-600" />
          <span>Bet &amp; Spin Profit Ledger</span>
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Inspect per-spin payouts, house net profit, Bet IDs, and Session IDs.
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(0);
            }}
            placeholder="Search by Bet ID, Session ID, or Player..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-indigo-500 shadow-2xs"
          />
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {[
            { id: 'ALL', label: 'All Spins' },
            { id: 'WINS', label: 'Wins Only' },
            { id: 'FREE', label: 'Free Spins' },
            { id: 'FEATURE', label: 'Feature Triggers' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                setModeFilter(tab.id);
                setPage(0);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition border ${
                modeFilter === tab.id
                  ? 'bg-indigo-600 border-indigo-600 text-white shadow-2xs'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3">Bet ID</th>
                <th className="px-4 py-3">Session ID</th>
                <th className="px-4 py-3">Player</th>
                <th className="px-4 py-3">Bet</th>
                <th className="px-4 py-3">Line / Coin</th>
                <th className="px-4 py-3">Payout</th>
                <th className="px-4 py-3">House Net</th>
                <th className="px-4 py-3">Mult</th>
                <th className="px-4 py-3">Mode</th>
                <th className="px-4 py-3">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.items.map((s) => {
                const net = Number(s.houseNetProfit || 0);
                return (
                  <tr key={s.id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-2.5 font-mono font-bold text-indigo-700">
                      {s.betId || `BET-${String(s.id).padStart(6, '0')}`}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-slate-600">
                      {s.sessionId || 'SES-LEGACY'}
                    </td>
                    <td className="px-4 py-2.5 font-semibold text-slate-900">{s.playerUsername}</td>
                    <td className="px-4 py-2.5 text-slate-700 tabular-nums">
                      {s.freeSpin ? 'FREE' : `₹${formatINR(s.betAmount)}`}
                    </td>
                    <td className="px-4 py-2.5 text-slate-500 tabular-nums">
                      ₹{formatINR(s.lineWinAmount)} / ₹{formatINR(s.coinBonusAmount)}
                    </td>
                    <td className="px-4 py-2.5 font-bold text-slate-900 tabular-nums">
                      ₹{formatINR(s.totalPayout)}
                    </td>
                    <td
                      className={`px-4 py-2.5 font-bold tabular-nums ${
                        net >= 0 ? 'text-emerald-600' : 'text-rose-600'
                      }`}
                    >
                      {net >= 0 ? '+' : ''}₹{formatINR(net)}
                    </td>
                    <td className="px-4 py-2.5 text-amber-600 font-semibold tabular-nums">
                      {Number(s.winMultiplier || 0).toFixed(2)}x
                    </td>
                    <td className="px-4 py-2.5">
                      {s.triggeredFeature ? (
                        <span className="px-2 py-0.5 rounded bg-rose-50 border border-rose-200 text-rose-700 font-bold text-[10px]">
                          FEATURE
                        </span>
                      ) : s.freeSpin ? (
                        <span className="px-2 py-0.5 rounded bg-sky-50 border border-sky-200 text-sky-700 font-bold text-[10px]">
                          FREE SPIN
                        </span>
                      ) : (
                        <span className="text-slate-500 text-[10px] font-semibold">BASE</span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-slate-500 whitespace-nowrap">
                      {formatDateTime(s.createdAt)}
                    </td>
                  </tr>
                );
              })}
              {data.items.length === 0 && (
                <tr>
                  <td colSpan={10} className="px-4 py-8 text-center text-slate-400">
                    No spin records match the current filter.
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
