import React, { useMemo, useState } from 'react';
import { Users, Search, Plus, Minus, Ban, CheckCircle2 } from 'lucide-react';
import Pagination from '../components/Pagination';
import { formatINR, formatDateTime } from '../utils/formatters';

export default function PlayersPage({ players = [], onAdjustPlayer }) {
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [customAmounts, setCustomAmounts] = useState({});

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return players;
    return players.filter(
      (p) =>
        (p.username || '').toLowerCase().includes(q) ||
        (p.displayName || '').toLowerCase().includes(q) ||
        (p.id || '').toLowerCase().includes(q)
    );
  }, [players, query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / size));
  const safePage = Math.min(page, totalPages - 1);
  const pagedPlayers = filtered.slice(safePage * size, (safePage + 1) * size);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 flex items-center gap-2">
            <Users className="w-5 h-5 text-indigo-600" />
            <span>Players &amp; Balances</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Analyze player profitability, adjust balances, or suspend/reactivate accounts.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(0);
            }}
            placeholder="Search username or player ID..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-indigo-500 shadow-2xs"
          />
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3">Player</th>
                <th className="px-4 py-3">Balance</th>
                <th className="px-4 py-3">Wagered</th>
                <th className="px-4 py-3">Won</th>
                <th className="px-4 py-3">House Profit</th>
                <th className="px-4 py-3">Spins</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pagedPlayers.map((p) => {
                const netProfit = Number(p.houseProfitFromPlayer || 0);
                const customVal = customAmounts[p.id] ?? '';
                return (
                  <tr key={p.id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3">
                      <div className="font-bold text-slate-900">{p.username}</div>
                      <div className="text-[11px] font-mono text-slate-500">{p.id}</div>
                      {p.lastSpinAt && (
                        <div className="text-[10px] text-slate-400">
                          Last spin: {formatDateTime(p.lastSpinAt)}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 font-extrabold text-indigo-700 tabular-nums">
                      ₹{formatINR(p.balance)}
                    </td>
                    <td className="px-4 py-3 text-slate-700 tabular-nums">₹{formatINR(p.totalWagered)}</td>
                    <td className="px-4 py-3 text-slate-700 tabular-nums">₹{formatINR(p.totalWon)}</td>
                    <td
                      className={`px-4 py-3 font-bold tabular-nums ${
                        netProfit >= 0 ? 'text-emerald-600' : 'text-rose-600'
                      }`}
                    >
                      {netProfit >= 0 ? '+' : ''}₹{formatINR(netProfit)}
                    </td>
                    <td className="px-4 py-3 text-slate-700 tabular-nums">
                      {p.totalSpins}
                      {p.freeSpinsRemaining > 0 && (
                        <span className="ml-1.5 px-1.5 py-0.5 rounded bg-sky-50 border border-sky-200 text-sky-700 text-[10px] font-bold">
                          {p.freeSpinsRemaining} FS
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          p.active
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-rose-50 text-rose-700 border border-rose-200'
                        }`}
                      >
                        {p.active ? 'ACTIVE' : 'SUSPENDED'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5 flex-wrap">
                        <button
                          onClick={() => onAdjustPlayer(p.id, { amount: 5000, operation: 'ADD' })}
                          className="px-2 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 font-bold flex items-center gap-0.5 cursor-pointer"
                          title="Add ₹5,000"
                        >
                          <Plus className="w-3 h-3" /> ₹5K
                        </button>
                        <button
                          onClick={() => onAdjustPlayer(p.id, { amount: 5000, operation: 'DEDUCT' })}
                          className="px-2 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-700 font-bold flex items-center gap-0.5 cursor-pointer"
                          title="Deduct ₹5,000"
                        >
                          <Minus className="w-3 h-3" /> ₹5K
                        </button>
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            placeholder="Set ₹"
                            value={customVal}
                            onChange={(e) =>
                              setCustomAmounts((prev) => ({ ...prev, [p.id]: e.target.value }))
                            }
                            className="w-20 rounded-lg bg-slate-50 border border-slate-200 px-2 py-1 text-[11px] text-slate-900"
                          />
                          <button
                            onClick={() => {
                              const num = Number(customVal);
                              if (Number.isNaN(num) || num < 0) return;
                              onAdjustPlayer(p.id, { amount: num, operation: 'SET' });
                              setCustomAmounts((prev) => ({ ...prev, [p.id]: '' }));
                            }}
                            className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-800 font-bold cursor-pointer"
                          >
                            Set
                          </button>
                        </div>
                        <button
                          onClick={() => onAdjustPlayer(p.id, { active: !p.active })}
                          className={`px-2 py-1 rounded-lg font-bold flex items-center gap-1 cursor-pointer border ${
                            p.active
                              ? 'bg-rose-50 hover:bg-rose-100 border-rose-200 text-rose-700'
                              : 'bg-emerald-50 hover:bg-emerald-100 border-emerald-200 text-emerald-700'
                          }`}
                        >
                          {p.active ? <Ban className="w-3 h-3" /> : <CheckCircle2 className="w-3 h-3" />}
                          <span>{p.active ? 'Suspend' : 'Activate'}</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {pagedPlayers.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-slate-400">
                    No matching players found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          page={safePage}
          size={size}
          totalElements={filtered.length}
          totalPages={totalPages}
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
