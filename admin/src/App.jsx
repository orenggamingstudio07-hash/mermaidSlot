import React, { useCallback, useEffect, useState } from 'react';
import {
  ShieldCheck,
  TrendingUp,
  Coins,
  Sliders,
  Users,
  Activity,
  Power,
  RefreshCw,
  LogOut,
  RotateCcw,
  Trophy,
  Plus,
  Minus,
  Ban,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';

function formatINR(val) {
  return Number(val || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

const PROFIT_MODES = [
  {
    value: 'PROFIT_GUARD',
    label: 'Profit Guard (Recommended)',
    desc: 'Actively defends target house margin and scales down big wins when margin dips.',
  },
  {
    value: 'AGGRESSIVE_PROFIT',
    label: 'Strict Profit Lock',
    desc: 'Strictly caps payouts whenever actual house profit drops below target margin.',
  },
  {
    value: 'BALANCED',
    label: 'Balanced RTP',
    desc: 'Allows natural casino variance while steering long-term RTP to target.',
  },
  {
    value: 'GENEROUS_PROMO',
    label: 'VIP / Promo Mode',
    desc: 'Boosts feature & big-win excitement for player retention within max win cap.',
  },
];

export default function App() {
  const [token, setToken] = useState(() => localStorage.getItem('gx_admin_token') || '');
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('admin123');
  const [authError, setAuthError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const [dashboard, setDashboard] = useState(null);
  const [form, setForm] = useState(null);
  const [jackpotInput, setJackpotInput] = useState('');
  const [seedInput, setSeedInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [statusBanner, setStatusBanner] = useState(null);

  const notify = useCallback((type, text) => {
    setStatusBanner({ type, text });
    setTimeout(() => setStatusBanner(null), 3500);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('gx_admin_token');
    setToken('');
    setDashboard(null);
  }, []);

  const fetchDashboard = useCallback(async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/admin/dashboard', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        logout();
        return;
      }
      if (!res.ok) return;
      const data = await res.json();
      setDashboard(data);
      setForm((prev) =>
        prev || {
          gameActive: data.gameActive,
          targetProfitMarginPercent: Number(data.targetProfitMarginPercent),
          profitMode: data.profitMode,
          hitFrequencyPercent: Number(data.hitFrequencyPercent),
          featureTriggerChancePercent: Number(data.featureTriggerChancePercent),
          wildMultiplierChancePercent: Number(data.wildMultiplierChancePercent),
          maxWinMultiplierCap: Number(data.maxWinMultiplierCap),
          grandJackpotContributionPercent: Number(data.grandJackpotContributionPercent),
          grandJackpotTriggerChancePercent: Number(data.grandJackpotTriggerChancePercent),
          minBet: Number(data.minBet),
          maxBet: Number(data.maxBet),
          allowDemoTopup: data.allowDemoTopup,
        }
      );
      setJackpotInput((prev) => (prev === '' ? String(data.grandJackpotCurrent) : prev));
      setSeedInput((prev) => (prev === '' ? String(data.grandJackpotSeed) : prev));
    } catch {
      // ignore transient network errors during poll
    }
  }, [token, logout]);

  useEffect(() => {
    if (!token) return;
    fetchDashboard();
    const timer = setInterval(fetchDashboard, 3500);
    return () => clearInterval(timer);
  }, [token, fetchDashboard]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthError('');
    setLoggingIn(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Invalid credentials');
      }
      localStorage.setItem('gx_admin_token', data.token);
      setToken(data.token);
    } catch (err) {
      setAuthError(err.message);
    } finally {
      setLoggingIn(false);
    }
  };

  const applyProfitConfig = async (overridePayload = null) => {
    const payload = overridePayload || form;
    if (!payload) return;
    setSaving(true);
    try {
      const res = await fetch('/api/admin/profit-config', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update config');
      setDashboard(data);
      setForm({
        gameActive: data.gameActive,
        targetProfitMarginPercent: Number(data.targetProfitMarginPercent),
        profitMode: data.profitMode,
        hitFrequencyPercent: Number(data.hitFrequencyPercent),
        featureTriggerChancePercent: Number(data.featureTriggerChancePercent),
        wildMultiplierChancePercent: Number(data.wildMultiplierChancePercent),
        maxWinMultiplierCap: Number(data.maxWinMultiplierCap),
        grandJackpotContributionPercent: Number(data.grandJackpotContributionPercent),
        grandJackpotTriggerChancePercent: Number(data.grandJackpotTriggerChancePercent),
        minBet: Number(data.minBet),
        maxBet: Number(data.maxBet),
        allowDemoTopup: data.allowDemoTopup,
      });
      notify('success', 'Profit & House Edge settings applied live to all upcoming spins!');
    } catch (err) {
      notify('error', err.message);
    } finally {
      setSaving(false);
    }
  };

  const applyPreset = (preset) => {
    const next = { ...form, ...preset };
    setForm(next);
    applyProfitConfig(next);
  };

  const handleJackpotUpdate = async () => {
    try {
      const res = await fetch('/api/admin/jackpot/adjust', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          newGrandJackpotAmount: Number(jackpotInput),
          newGrandJackpotSeed: Number(seedInput),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to adjust jackpot');
      setDashboard(data);
      notify('success', 'Grand Jackpot updated!');
    } catch (err) {
      notify('error', err.message);
    }
  };

  const handlePlayerAdjust = async (playerId, payload) => {
    try {
      const res = await fetch(`/api/admin/players/${playerId}/adjust`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Player update failed');
      setDashboard(data);
      notify('success', 'Player account updated.');
    } catch (err) {
      notify('error', err.message);
    }
  };

  const handleResetLedger = async () => {
    try {
      const res = await fetch('/api/admin/ledger/reset', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setDashboard(data);
        notify('success', 'House spin ledger reset to zero.');
      }
    } catch {
      notify('error', 'Could not reset ledger');
    }
  };

  if (!token) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-slate-950 via-[#1b0816] to-slate-950">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-md rounded-2xl bg-slate-900/90 border border-amber-500/35 p-7 shadow-2xl"
        >
          <div className="flex items-center gap-3 mb-5">
            <div className="w-11 h-11 rounded-xl bg-amber-500/20 border border-amber-400/50 flex items-center justify-center text-amber-300">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-black text-white">Grand Express Admin</h1>
              <p className="text-xs text-slate-400">House Profit, RTP & Risk Control Panel</p>
            </div>
          </div>

          {authError && (
            <div className="mb-4 px-3 py-2 rounded-lg bg-rose-950/80 border border-rose-500/50 text-xs text-rose-200">
              {authError}
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Username</label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-amber-400"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-amber-400"
                required
              />
            </div>
            <button
              type="submit"
              disabled={loggingIn}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-950 font-black text-sm hover:brightness-110 transition cursor-pointer disabled:opacity-50"
            >
              {loggingIn ? 'Authenticating...' : 'Enter Profit Control Console'}
            </button>
          </div>

          <p className="mt-4 text-[11px] text-slate-500 text-center">
            Default local credentials: <code className="text-amber-300">admin</code> /{' '}
            <code className="text-amber-300">admin123</code>
          </p>
        </form>
      </div>
    );
  }

  if (!dashboard || !form) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-amber-300 text-sm font-semibold">
        Loading Grand Express Profit Telemetry...
      </div>
    );
  }

  const netProfit = Number(dashboard.netHouseProfit || 0);
  const targetRtp = (100 - Number(form.targetProfitMarginPercent || 0)).toFixed(2);

  return (
    <div className="min-h-screen bg-[#080b13] text-slate-100 pb-14">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 bg-slate-950/90 backdrop-blur-md border-b border-slate-800 px-4 sm:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-400/50 flex items-center justify-center text-amber-300">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base sm:text-lg font-black text-white">Grand Express Profit Engine</h1>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                  dashboard.gameActive
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                    : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                }`}
              >
                {dashboard.gameActive ? 'LIVE BETTING' : 'PAUSED'}
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              Live House Edge, Payout Guard & Jackpot Telemetry (Auto-syncing every 3.5s)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => applyProfitConfig({ ...form, gameActive: !form.gameActive })}
            className={`px-3 py-1.5 rounded-lg text-xs font-extrabold flex items-center gap-1.5 cursor-pointer border transition ${
              form.gameActive
                ? 'bg-rose-950/70 border-rose-500/50 text-rose-200 hover:bg-rose-900/70'
                : 'bg-emerald-950/70 border-emerald-500/50 text-emerald-200 hover:bg-emerald-900/70'
            }`}
          >
            <Power className="w-3.5 h-3.5" />
            {form.gameActive ? 'Pause Table' : 'Resume Table'}
          </button>

          <button
            onClick={fetchDashboard}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>

          <button
            onClick={logout}
            className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 hover:bg-slate-800 text-xs font-semibold text-slate-300 flex items-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-8 pt-6 space-y-6">
        {statusBanner && (
          <div
            className={`px-4 py-2.5 rounded-xl border text-xs font-bold flex items-center gap-2 ${
              statusBanner.type === 'success'
                ? 'bg-emerald-950/80 border-emerald-500/50 text-emerald-200'
                : 'bg-rose-950/80 border-rose-500/50 text-rose-200'
            }`}
          >
            {statusBanner.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            )}
            {statusBanner.text}
          </div>
        )}

        {/* KPI Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard
            title="Net House Profit"
            value={`₹${formatINR(netProfit)}`}
            sub={`Actual Margin: ${dashboard.actualProfitMarginPercent}% (Target: ${dashboard.targetProfitMarginPercent}%)`}
            icon={<TrendingUp className="w-5 h-5" />}
            accent={netProfit >= 0 ? 'emerald' : 'rose'}
          />
          <KpiCard
            title="Total Bet Volume"
            value={`₹${formatINR(dashboard.totalBetVolume)}`}
            sub={`${dashboard.totalSpins} Total Spins • ${dashboard.totalWinsCount} Winning Spins`}
            icon={<Coins className="w-5 h-5" />}
            accent="amber"
          />
          <KpiCard
            title="Total Player Payouts"
            value={`₹${formatINR(dashboard.totalPayoutVolume)}`}
            sub={`Actual RTP: ${dashboard.actualRtpPercent}% (Target RTP: ${dashboard.targetRtpPercent}%)`}
            icon={<Activity className="w-5 h-5" />}
            accent="sky"
          />
          <KpiCard
            title="Grand Jackpot Pool"
            value={`₹${formatINR(dashboard.grandJackpotCurrent)}`}
            sub={`Seed: ₹${formatINR(dashboard.grandJackpotSeed)} • +${dashboard.grandJackpotContributionPercent}%/bet`}
            icon={<Trophy className="w-5 h-5" />}
            accent="purple"
          />
        </section>

        {/* Profit Control Engine + Jackpot Control */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left 2 Columns: Profit & RTP Engine */}
          <div className="lg:col-span-2 rounded-2xl bg-slate-900/80 border border-slate-800 p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Sliders className="w-5 h-5 text-amber-400" />
                <div>
                  <h2 className="text-base font-black text-white">House Profit & Margin Controls</h2>
                  <p className="text-xs text-slate-400">
                    Changes take effect immediately on the next player spin.
                  </p>
                </div>
              </div>

              {/* Quick Profit Presets */}
              <div className="flex flex-wrap gap-1.5">
                <button
                  onClick={() =>
                    applyPreset({
                      targetProfitMarginPercent: 25,
                      profitMode: 'AGGRESSIVE_PROFIT',
                      hitFrequencyPercent: 28,
                      featureTriggerChancePercent: 3.5,
                    })
                  }
                  className="px-2.5 py-1 rounded-lg bg-rose-500/15 border border-rose-500/40 text-rose-200 text-[11px] font-bold hover:bg-rose-500/25 cursor-pointer"
                >
                  High Profit (25%)
                </button>
                <button
                  onClick={() =>
                    applyPreset({
                      targetProfitMarginPercent: 15,
                      profitMode: 'PROFIT_GUARD',
                      hitFrequencyPercent: 35,
                      featureTriggerChancePercent: 6,
                    })
                  }
                  className="px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-500/40 text-amber-200 text-[11px] font-bold hover:bg-amber-500/25 cursor-pointer"
                >
                  Balanced House (15%)
                </button>
                <button
                  onClick={() =>
                    applyPreset({
                      targetProfitMarginPercent: 6,
                      profitMode: 'GENEROUS_PROMO',
                      hitFrequencyPercent: 46,
                      featureTriggerChancePercent: 11,
                    })
                  }
                  className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-200 text-[11px] font-bold hover:bg-emerald-500/25 cursor-pointer"
                >
                  VIP Promo (6%)
                </button>
              </div>
            </div>

            {/* Target Profit Slider */}
            <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                  Target House Profit Margin
                </span>
                <div className="flex items-center gap-3 text-sm font-black">
                  <span className="text-emerald-400">{form.targetProfitMarginPercent}% House Profit</span>
                  <span className="text-slate-600">|</span>
                  <span className="text-sky-400">{targetRtp}% Player RTP</span>
                </div>
              </div>
              <input
                type="range"
                min="2"
                max="65"
                step="0.5"
                value={form.targetProfitMarginPercent}
                onChange={(e) =>
                  setForm((f) => ({ ...f, targetProfitMarginPercent: Number(e.target.value) }))
                }
                className="w-full accent-amber-400 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-slate-500 mt-1">
                <span>2% (98% RTP — Generous)</span>
                <span>15% (85% RTP — Standard)</span>
                <span>40%+ (60% RTP — Strict House)</span>
              </div>
            </div>

            {/* Profit Mode Selection */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {PROFIT_MODES.map((m) => (
                <button
                  key={m.value}
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, profitMode: m.value }))}
                  className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                    form.profitMode === m.value
                      ? 'bg-amber-500/15 border-amber-400 text-white'
                      : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <div className="text-xs font-extrabold">{m.label}</div>
                  <div className="text-[11px] opacity-75 mt-0.5 leading-snug">{m.desc}</div>
                </button>
              ))}
            </div>

            {/* Fine-tuning Numeric Controls */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <NumberField
                label="Hit Freq (%)"
                value={form.hitFrequencyPercent}
                min={5}
                max={75}
                onChange={(v) => setForm((f) => ({ ...f, hitFrequencyPercent: v }))}
              />
              <NumberField
                label="Feature Chance (%)"
                value={form.featureTriggerChancePercent}
                min={0}
                max={30}
                onChange={(v) => setForm((f) => ({ ...f, featureTriggerChancePercent: v }))}
              />
              <NumberField
                label="Wild x2 Chance (%)"
                value={form.wildMultiplierChancePercent}
                min={0}
                max={60}
                onChange={(v) => setForm((f) => ({ ...f, wildMultiplierChancePercent: v }))}
              />
              <NumberField
                label="Max Win Cap (xBet)"
                value={form.maxWinMultiplierCap}
                min={5}
                max={5000}
                onChange={(v) => setForm((f) => ({ ...f, maxWinMultiplierCap: v }))}
              />
              <NumberField
                label="Min Bet (₹)"
                value={form.minBet}
                min={1}
                max={1000}
                onChange={(v) => setForm((f) => ({ ...f, minBet: v }))}
              />
              <NumberField
                label="Max Bet (₹)"
                value={form.maxBet}
                min={10}
                max={50000}
                onChange={(v) => setForm((f) => ({ ...f, maxBet: v }))}
              />
              <NumberField
                label="Jackpot Contrib (%)"
                value={form.grandJackpotContributionPercent}
                min={0}
                max={10}
                step="0.25"
                onChange={(v) => setForm((f) => ({ ...f, grandJackpotContributionPercent: v }))}
              />
              <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-2.5 flex flex-col justify-between">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Self Top-Up</span>
                <button
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, allowDemoTopup: !f.allowDemoTopup }))}
                  className={`mt-1 py-1 rounded-lg text-xs font-extrabold cursor-pointer ${
                    form.allowDemoTopup
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {form.allowDemoTopup ? 'ENABLED' : 'DISABLED'}
                </button>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                onClick={() => applyProfitConfig()}
                disabled={saving}
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-950 font-black text-xs sm:text-sm hover:brightness-110 transition cursor-pointer disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save & Apply Profit Controls'}
              </button>
            </div>
          </div>

          {/* Right Column: Grand Jackpot + Player Controls */}
          <div className="space-y-6">
            {/* Jackpot Control */}
            <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-5 space-y-4">
              <div className="flex items-center gap-2">
                <Trophy className="w-5 h-5 text-purple-400" />
                <h2 className="text-base font-black text-white">Grand Jackpot Control</h2>
              </div>
              <div className="space-y-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 mb-1">
                    Current Grand Jackpot (₹)
                  </label>
                  <input
                    type="number"
                    value={jackpotInput}
                    onChange={(e) => setJackpotInput(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm font-bold text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 mb-1">
                    Reset Seed Amount (₹)
                  </label>
                  <input
                    type="number"
                    value={seedInput}
                    onChange={(e) => setSeedInput(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm font-bold text-white"
                  />
                </div>
                <button
                  onClick={handleJackpotUpdate}
                  className="w-full py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-extrabold cursor-pointer transition"
                >
                  Update Grand Jackpot
                </button>
              </div>
            </div>

            {/* Player Accounts */}
            <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-5 space-y-3">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-sky-400" />
                <h2 className="text-base font-black text-white">Active Players</h2>
              </div>

              <div className="space-y-3">
                {dashboard.players.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-xl bg-slate-950/80 border border-slate-800 p-3 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-xs font-extrabold text-white">{p.displayName}</div>
                        <div className="text-[11px] text-slate-400">
                          @{p.username} • {p.totalSpins} spins
                        </div>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          p.active ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'
                        }`}
                      >
                        {p.active ? 'ACTIVE' : 'BANNED'}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[11px]">
                      <div className="bg-slate-900 px-2.5 py-1.5 rounded-lg">
                        <div className="text-slate-400">Balance</div>
                        <div className="font-bold text-amber-300">₹{formatINR(p.balance)}</div>
                      </div>
                      <div className="bg-slate-900 px-2.5 py-1.5 rounded-lg">
                        <div className="text-slate-400">House Net</div>
                        <div
                          className={`font-bold ${
                            Number(p.houseProfitFromPlayer) >= 0 ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          ₹{formatINR(p.houseProfitFromPlayer)}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5 pt-1">
                      <button
                        onClick={() => handlePlayerAdjust(p.id, { operation: 'ADD', amount: 5000 })}
                        className="px-2 py-1 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3 h-3" /> ₹5,000
                      </button>
                      <button
                        onClick={() => handlePlayerAdjust(p.id, { operation: 'DEDUCT', amount: 5000 })}
                        className="px-2 py-1 rounded bg-amber-500/15 border border-amber-500/40 text-amber-300 text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Minus className="w-3 h-3" /> ₹5,000
                      </button>
                      <button
                        onClick={() => handlePlayerAdjust(p.id, { active: !p.active })}
                        className="px-2 py-1 rounded bg-rose-500/15 border border-rose-500/40 text-rose-300 text-[10px] font-bold flex items-center gap-1 cursor-pointer ml-auto"
                      >
                        <Ban className="w-3 h-3" /> {p.active ? 'Suspend' : 'Unban'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Live Spin Profit Ledger & Admin Audit Trail */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 rounded-2xl bg-slate-900/80 border border-slate-800 p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-black text-white">Live Spin Profit Ledger</h2>
                <p className="text-xs text-slate-400">Real-time per-spin bet, payout & house profit</p>
              </div>
              <button
                onClick={handleResetLedger}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-bold text-slate-300 flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset Ledger
              </button>
            </div>

            <div className="overflow-x-auto max-h-[360px]">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-950 text-slate-400 uppercase text-[10px] sticky top-0">
                  <tr>
                    <th className="px-3 py-2">Spin</th>
                    <th className="px-3 py-2">Player</th>
                    <th className="px-3 py-2">Bet</th>
                    <th className="px-3 py-2">Payout</th>
                    <th className="px-3 py-2">Mult</th>
                    <th className="px-3 py-2">House Profit</th>
                    <th className="px-3 py-2">Target</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {dashboard.recentSpins.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-3 py-8 text-center text-slate-500">
                        No spins yet. Launch the player game and spin to see live profit tracking!
                      </td>
                    </tr>
                  ) : (
                    dashboard.recentSpins.map((s) => (
                      <tr key={s.id} className="hover:bg-slate-800/40">
                        <td className="px-3 py-2 text-slate-400">#{s.id}</td>
                        <td className="px-3 py-2 font-semibold">{s.playerUsername}</td>
                        <td className="px-3 py-2">
                          {s.freeSpin ? (
                            <span className="text-amber-300 font-bold">FREE</span>
                          ) : (
                            `₹${formatINR(s.betAmount)}`
                          )}
                        </td>
                        <td className="px-3 py-2 font-bold text-sky-300">₹{formatINR(s.totalPayout)}</td>
                        <td className="px-3 py-2 text-slate-300">{Number(s.winMultiplier).toFixed(2)}x</td>
                        <td
                          className={`px-3 py-2 font-extrabold ${
                            Number(s.houseNetProfit) >= 0 ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          {Number(s.houseNetProfit) >= 0 ? '+' : ''}₹{formatINR(s.houseNetProfit)}
                        </td>
                        <td className="px-3 py-2 text-slate-400">{s.profitMarginTargetAtSpin}%</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-5">
            <h2 className="text-base font-black text-white mb-3">Admin Audit Trail</h2>
            <div className="space-y-2.5 max-h-[360px] overflow-y-auto pr-1">
              {dashboard.auditLogs.map((log) => (
                <div key={log.id} className="rounded-xl bg-slate-950/75 border border-slate-800 p-3">
                  <div className="flex items-center justify-between text-[10px] font-bold text-amber-300">
                    <span>{log.action}</span>
                    <span className="text-slate-500">{new Date(log.createdAt).toLocaleTimeString()}</span>
                  </div>
                  <div className="text-xs text-slate-300 mt-1 leading-snug">{log.details}</div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

function KpiCard({ title, value, sub, icon, accent }) {
  const accentMap = {
    emerald: 'border-emerald-500/30 text-emerald-400 bg-emerald-500/10',
    amber: 'border-amber-500/30 text-amber-400 bg-amber-500/10',
    sky: 'border-sky-500/30 text-sky-400 bg-sky-500/10',
    purple: 'border-purple-500/30 text-purple-400 bg-purple-500/10',
    rose: 'border-rose-500/30 text-rose-400 bg-rose-500/10',
  };
  return (
    <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-4 flex items-start justify-between gap-3">
      <div>
        <div className="text-xs font-semibold text-slate-400">{title}</div>
        <div className="text-xl sm:text-2xl font-black text-white mt-1">{value}</div>
        <div className="text-[11px] text-slate-400 mt-1">{sub}</div>
      </div>
      <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${accentMap[accent]}`}>
        {icon}
      </div>
    </div>
  );
}

function NumberField({ label, value, min, max, step = '1', onChange }) {
  return (
    <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-2.5">
      <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">{label}</label>
      <input
        type="number"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-xs font-bold text-white focus:outline-none focus:border-amber-400"
      />
    </div>
  );
}
