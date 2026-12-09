import React from 'react';
import { Trophy, RotateCcw } from 'lucide-react';
import { formatINR } from '../utils/formatters';

export default function JackpotControlPage({
  dashboard,
  form,
  setForm,
  jackpotInput,
  setJackpotInput,
  seedInput,
  setSeedInput,
  saving,
  onAdjustJackpot,
  onSaveContribution,
  onResetLedger,
}) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-black text-slate-900 flex items-center gap-2">
          <Trophy className="w-5 h-5 text-amber-500" />
          <span>Grand Jackpot &amp; Pool Settings</span>
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Manage the progressive Grand Pearl pool, seed floor, contribution rate, and ledger counters.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Adjust Jackpot & Seed */}
        <form
          onSubmit={onAdjustJackpot}
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4"
        >
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Current Grand Jackpot
              </div>
              <div className="text-2xl font-black text-amber-600 mt-1 tabular-nums">
                ₹{formatINR(dashboard?.grandJackpotCurrent)}
              </div>
            </div>
            <div className="text-right">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Seed Floor
              </div>
              <div className="text-lg font-bold text-slate-900 mt-1 tabular-nums">
                ₹{formatINR(dashboard?.grandJackpotSeed)}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                New Current Jackpot (₹)
              </label>
              <input
                type="number"
                step="0.01"
                value={jackpotInput}
                onChange={(e) => setJackpotInput(e.target.value)}
                className="w-full rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                New Seed Floor (₹)
              </label>
              <input
                type="number"
                step="0.01"
                value={seedInput}
                onChange={(e) => setSeedInput(e.target.value)}
                className="w-full rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2.5 text-sm cursor-pointer disabled:opacity-50 shadow-xs transition"
          >
            Update Jackpot Pool
          </button>
        </form>

        {/* Jackpot Contribution & Reset */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-5">
          {form && (
            <form onSubmit={onSaveContribution} className="space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Jackpot Contribution &amp; Drop Rate
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Bet Contribution (%)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="10"
                    value={form.grandJackpotContributionPercent}
                    onChange={(e) =>
                      setForm({ ...form, grandJackpotContributionPercent: Number(e.target.value) })
                    }
                    className="w-full rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Jackpot Trigger Chance (%)
                  </label>
                  <input
                    type="number"
                    step="0.005"
                    min="0"
                    max="5"
                    value={form.grandJackpotTriggerChancePercent}
                    onChange={(e) =>
                      setForm({ ...form, grandJackpotTriggerChancePercent: Number(e.target.value) })
                    }
                    className="w-full rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-xs font-bold text-slate-800 cursor-pointer"
              >
                Save Jackpot Rates
              </button>
            </form>
          )}

          <div className="pt-4 border-t border-slate-200 flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-bold text-rose-700">Reset Aggregate Profit Ledger</div>
              <div className="text-[11px] text-slate-500">
                Clears cumulative bet, payout, and spin counters for a fresh period.
              </div>
            </div>
            <button
              type="button"
              onClick={onResetLedger}
              className="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-xs font-bold text-rose-700 flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Stats</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
