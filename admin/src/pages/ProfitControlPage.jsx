import React from 'react';
import { Sliders, Save } from 'lucide-react';
import { PROFIT_MODES, QUICK_PROFIT_PRESETS } from '../constants/profitPresets';

export default function ProfitControlPage({ form, setForm, saving, onSave, onApplyPreset }) {
  if (!form) return null;

  const targetRtp = Math.max(0, 100 - Number(form.targetProfitMarginPercent || 0));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-black text-slate-900 flex items-center gap-2">
          <Sliders className="w-5 h-5 text-indigo-600" />
          <span>House Profit &amp; RTP Control</span>
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Set the target house profit margin, engine defense mode, hit frequency, and betting limits.
        </p>
      </div>

      {/* Quick Presets */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
          One-Click Profit Presets
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {QUICK_PROFIT_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => onApplyPreset(preset)}
              className="text-left rounded-xl border border-slate-200 bg-slate-50 hover:border-indigo-300 hover:bg-indigo-50/50 p-3.5 cursor-pointer transition"
            >
              <div className="text-xs font-extrabold text-indigo-700">{preset.label}</div>
              <div className="text-[11px] text-slate-500 mt-1">{preset.sub}</div>
            </button>
          ))}
        </div>
      </div>

      <form onSubmit={onSave} className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Margin & Strategy */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-5">
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Target House Profit Margin (%)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  max="50"
                  value={form.targetProfitMarginPercent}
                  onChange={(e) =>
                    setForm({ ...form, targetProfitMarginPercent: Number(e.target.value) })
                  }
                  className="w-20 rounded-lg bg-slate-50 border border-slate-200 px-2.5 py-1 text-right text-sm font-black text-indigo-600 focus:outline-none focus:border-indigo-500"
                />
                <span className="text-xs font-semibold text-slate-500">
                  (RTP {targetRtp.toFixed(1)}%)
                </span>
              </div>
            </div>
            <input
              type="range"
              min="0"
              max="50"
              step="0.5"
              value={form.targetProfitMarginPercent}
              onChange={(e) =>
                setForm({ ...form, targetProfitMarginPercent: Number(e.target.value) })
              }
              className="w-full accent-indigo-600 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-400 mt-1">
              <span>0% (100% RTP)</span>
              <span>12% Standard</span>
              <span>25% High Profit</span>
              <span>50% Max</span>
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
              Engine Profit Mode
            </label>
            <div className="grid grid-cols-1 gap-2">
              {PROFIT_MODES.map((m) => (
                <label
                  key={m.value}
                  className={`rounded-xl border p-3 cursor-pointer transition flex items-start gap-2.5 ${
                    form.profitMode === m.value
                      ? 'border-indigo-500 bg-indigo-50/70'
                      : 'border-slate-200 bg-slate-50/50 hover:border-slate-300'
                  }`}
                >
                  <input
                    type="radio"
                    name="profitMode"
                    value={m.value}
                    checked={form.profitMode === m.value}
                    onChange={() => setForm({ ...form, profitMode: m.value })}
                    className="mt-0.5 accent-indigo-600"
                  />
                  <div>
                    <div className="text-xs font-extrabold text-slate-900">{m.label}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">{m.desc}</div>
                  </div>
                </label>
              ))}
            </div>
          </div>
        </div>

        {/* Volatility, Caps & Bet Limits */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-700">
            Volatility, Caps &amp; Betting Limits
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Hit Frequency (%)
              </label>
              <input
                type="number"
                step="0.5"
                min="5"
                max="80"
                value={form.hitFrequencyPercent}
                onChange={(e) => setForm({ ...form, hitFrequencyPercent: Number(e.target.value) })}
                className="w-full rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Feature Trigger Chance (%)
              </label>
              <input
                type="number"
                step="0.5"
                min="0"
                max="35"
                value={form.featureTriggerChancePercent}
                onChange={(e) =>
                  setForm({ ...form, featureTriggerChancePercent: Number(e.target.value) })
                }
                className="w-full rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Wild x2 Chance (%)
              </label>
              <input
                type="number"
                step="1"
                min="0"
                max="100"
                value={form.wildMultiplierChancePercent}
                onChange={(e) =>
                  setForm({ ...form, wildMultiplierChancePercent: Number(e.target.value) })
                }
                className="w-full rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Max Win Multiplier Cap (x)
              </label>
              <input
                type="number"
                step="5"
                min="5"
                max="1000"
                value={form.maxWinMultiplierCap}
                onChange={(e) => setForm({ ...form, maxWinMultiplierCap: Number(e.target.value) })}
                className="w-full rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Min Bet (₹)
              </label>
              <input
                type="number"
                step="5"
                min="1"
                value={form.minBet}
                onChange={(e) => setForm({ ...form, minBet: Number(e.target.value) })}
                className="w-full rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Max Bet (₹)
              </label>
              <input
                type="number"
                step="10"
                min="10"
                value={form.maxBet}
                onChange={(e) => setForm({ ...form, maxBet: Number(e.target.value) })}
                className="w-full rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <label className="flex items-center gap-2.5 pt-2 text-xs font-semibold text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(form.allowDemoTopup)}
              onChange={(e) => setForm({ ...form, allowDemoTopup: e.target.checked })}
              className="accent-indigo-600 w-4 h-4"
            />
            <span>Allow Self Demo Chip Top-Up on Standalone Player Table</span>
          </label>

          <button
            type="submit"
            disabled={saving}
            className="w-full mt-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 shadow-sm transition"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving Profit Settings...' : 'Save House Profit Settings'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
