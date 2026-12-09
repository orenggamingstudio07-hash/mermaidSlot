import React, { useMemo } from 'react';
import { formatINR } from '../utils/formatters';

export default function ProfitChart({ recentSpins = [] }) {
  const ordered = useMemo(() => [...recentSpins].reverse(), [recentSpins]);

  const maxAbs = useMemo(() => {
    let m = 100;
    for (const s of ordered) {
      m = Math.max(m, Math.abs(Number(s.houseNetProfit || 0)), Number(s.totalPayout || 0));
    }
    return m;
  }, [ordered]);

  if (ordered.length === 0) {
    return (
      <div className="h-44 flex items-center justify-center text-xs text-slate-500 border border-slate-200 rounded-2xl bg-white shadow-xs">
        No spin data yet to plot analytics.
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div>
          <div className="text-sm font-bold text-slate-900">
            Recent {ordered.length} Spins — House Net Profit / Loss
          </div>
          <div className="text-[11px] text-slate-500">Hover any bar to inspect spin details</div>
        </div>
        <div className="flex items-center gap-3 text-[11px] font-semibold">
          <span className="inline-flex items-center gap-1.5 text-emerald-700">
            <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" /> House Profit
          </span>
          <span className="inline-flex items-center gap-1.5 text-rose-700">
            <span className="w-2.5 h-2.5 rounded-sm bg-rose-500" /> Player Win (Net Loss)
          </span>
        </div>
      </div>

      <div className="h-44 flex items-end gap-1.5 pt-4 border-b border-slate-200 bg-slate-50/60 px-2 rounded-t-xl">
        {ordered.map((spin) => {
          const net = Number(spin.houseNetProfit || 0);
          const pct = Math.max(8, Math.min(100, Math.round((Math.abs(net) / maxAbs) * 100)));
          const positive = net >= 0;
          return (
            <div
              key={spin.id}
              className="flex-1 h-full flex flex-col justify-end group relative"
              title={`#${spin.id} (${spin.betId || ''}) • Bet: ₹${formatINR(spin.betAmount)} • Payout: ₹${formatINR(spin.totalPayout)} • Net: ${positive ? '+' : ''}₹${formatINR(net)}`}
            >
              <div
                style={{ height: `${pct}%` }}
                className={`w-full rounded-t-md transition-opacity group-hover:opacity-75 ${
                  positive ? 'bg-emerald-500' : 'bg-rose-500'
                }`}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
