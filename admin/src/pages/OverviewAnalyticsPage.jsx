import React, { useMemo } from 'react';
import {
  TrendingUp,
  Coins,
  Activity,
  Percent,
  Trophy,
  Sliders,
  ArrowRight,
  Users,
  Sparkles,
  Hash,
} from 'lucide-react';
import KpiCard from '../components/KpiCard';
import ProfitChart from '../components/ProfitChart';
import { formatINR } from '../utils/formatters';

export default function OverviewAnalyticsPage({ dashboard, onNavigate }) {
  const analytics = useMemo(() => {
    const recentSpins = dashboard?.recentSpins || [];
    const players = dashboard?.players || [];
    const totalSpins = Number(dashboard?.totalSpins || 0);
    const totalWins = Number(dashboard?.totalWinsCount || 0);
    const hitRate = totalSpins > 0 ? (totalWins / totalSpins) * 100 : 0;

    let lineWinSum = 0;
    let coinBonusSum = 0;
    let jackpotWinSum = 0;
    let freeSpinCount = 0;
    let featureTriggerCount = 0;
    let biggestMult = 0;

    for (const s of recentSpins) {
      lineWinSum += Number(s.lineWinAmount || 0);
      coinBonusSum += Number(s.coinBonusAmount || 0);
      jackpotWinSum += Number(s.jackpotWinAmount || 0);
      if (s.freeSpin) freeSpinCount++;
      if (s.triggeredFeature) featureTriggerCount++;
      biggestMult = Math.max(biggestMult, Number(s.winMultiplier || 0));
    }

    let totalPlayerBalance = 0;
    let activePlayers = 0;
    for (const p of players) {
      totalPlayerBalance += Number(p.balance || 0);
      if (p.active) activePlayers++;
    }

    const totalRecentPayout = lineWinSum + coinBonusSum + jackpotWinSum;
    const actualProfitPct = Number(dashboard?.actualProfitMarginPercent || 0);
    const targetProfitPct = Number(dashboard?.targetProfitMarginPercent || 0);
    const marginGap = actualProfitPct - targetProfitPct;
    const avgBet = totalSpins > 0 ? Number(dashboard?.totalBetVolume || 0) / totalSpins : 0;

    return {
      recentCount: recentSpins.length,
      hitRate,
      lineWinSum,
      coinBonusSum,
      jackpotWinSum,
      totalRecentPayout,
      freeSpinCount,
      featureTriggerCount,
      biggestMult,
      actualProfitPct,
      targetProfitPct,
      marginGap,
      totalPlayerBalance,
      activePlayers,
      totalPlayers: players.length,
      avgBet,
    };
  }, [dashboard]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900">
            Overview &amp; Profit Analytics (INR ₹)
          </h1>
          <p className="text-xs text-slate-500">
            Complete real-time house profit, total bet volume, profit percentage, and payout stats in Indian Rupees.
          </p>
        </div>
        <button
          onClick={() => onNavigate('profit')}
          className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-xs transition"
        >
          <Sliders className="w-3.5 h-3.5" />
          <span>Set House Profit</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Primary Profit & Volume KPI Grid (4 Main Cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title="Total Profit (INR)"
          value={`₹${formatINR(dashboard?.netHouseProfit)}`}
          sub={`Target Margin: ${analytics.targetProfitPct.toFixed(1)}% • Mode: ${dashboard?.profitMode || 'PROFIT_GUARD'}`}
          icon={TrendingUp}
          accent={Number(dashboard?.netHouseProfit || 0) >= 0 ? 'emerald' : 'rose'}
        />
        <KpiCard
          title="Total Bet Amount (INR)"
          value={`₹${formatINR(dashboard?.totalBetVolume)}`}
          sub={`Avg Bet: ₹${formatINR(analytics.avgBet)} across ${dashboard?.totalSpins || 0} spins`}
          icon={Coins}
          accent="amber"
        />
        <KpiCard
          title="Profit in %"
          value={`${analytics.actualProfitPct.toFixed(2)}%`}
          sub={`Target: ${analytics.targetProfitPct.toFixed(1)}% (${analytics.marginGap >= 0 ? '+' : ''}${analytics.marginGap.toFixed(2)}% variance)`}
          icon={Percent}
          accent={analytics.actualProfitPct >= analytics.targetProfitPct ? 'emerald' : 'amber'}
        />
        <KpiCard
          title="Total Payouts (INR)"
          value={`₹${formatINR(dashboard?.totalPayoutVolume)}`}
          sub={`Actual RTP: ${Number(dashboard?.actualRtpPercent || 0).toFixed(2)}% (Target ${Number(dashboard?.targetRtpPercent || 0).toFixed(1)}%)`}
          icon={Activity}
          accent="cyan"
        />
      </div>

      {/* Secondary Stats Row (All Remaining Key Stats) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title="Total Spins"
          value={Number(dashboard?.totalSpins || 0).toLocaleString('en-IN')}
          sub={`${dashboard?.totalWinsCount || 0} winning spins`}
          icon={Hash}
          accent="slate"
        />
        <KpiCard
          title="Win Hit Rate"
          value={`${analytics.hitRate.toFixed(1)}%`}
          sub={`Best Win Multiplier: ${analytics.biggestMult.toFixed(2)}x`}
          icon={Sparkles}
          accent="slate"
        />
        <KpiCard
          title="Player Balances (INR)"
          value={`₹${formatINR(analytics.totalPlayerBalance)}`}
          sub={`${analytics.activePlayers} active / ${analytics.totalPlayers} total players`}
          icon={Users}
          accent="cyan"
        />
        <KpiCard
          title="Grand Jackpot Pool (INR)"
          value={`₹${formatINR(dashboard?.grandJackpotCurrent)}`}
          sub={`Seed Floor: ₹${formatINR(dashboard?.grandJackpotSeed)}`}
          icon={Trophy}
          accent="amber"
        />
      </div>

      {/* Profit Trend Chart */}
      <ProfitChart recentSpins={dashboard?.recentSpins || []} />

      {/* Detailed Breakdown Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3.5">
          <h2 className="text-xs font-extrabold text-slate-800 uppercase tracking-wider">
            Payout Composition in INR (Last {analytics.recentCount} Spins)
          </h2>
          <div className="space-y-3 text-xs">
            {[
              { label: 'Line Wins', val: analytics.lineWinSum, color: 'bg-sky-500' },
              { label: 'Ocean Coin Bonuses', val: analytics.coinBonusSum, color: 'bg-emerald-500' },
              { label: 'Grand Jackpot Wins', val: analytics.jackpotWinSum, color: 'bg-amber-500' },
            ].map((row) => {
              const pct =
                analytics.totalRecentPayout > 0
                  ? Math.round((row.val / analytics.totalRecentPayout) * 100)
                  : 0;
              return (
                <div key={row.label}>
                  <div className="flex justify-between mb-1">
                    <span className="text-slate-600 font-semibold">{row.label}</span>
                    <span className="text-slate-900 font-bold tabular-nums">
                      ₹{formatINR(row.val)} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div style={{ width: `${pct}%` }} className={`h-full ${row.color}`} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3.5">
          <h2 className="text-xs font-extrabold text-slate-800 uppercase tracking-wider">
            Engine Health &amp; Bet Limits (INR)
          </h2>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
              <div className="text-slate-500 font-medium">Min / Max Bet</div>
              <div className="text-sm font-black text-slate-900 mt-0.5 tabular-nums">
                ₹{formatINR(dashboard?.minBet)} – ₹{formatINR(dashboard?.maxBet)}
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5">Configured table limits</div>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
              <div className="text-slate-500 font-medium">Active Strategy</div>
              <div className="text-sm font-black text-indigo-600 mt-0.5 truncate">
                {dashboard?.profitMode || 'PROFIT_GUARD'}
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5">
                Max Cap: {dashboard?.maxWinMultiplierCap || 0}x
              </div>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
              <div className="text-slate-500 font-medium">Free Spins (Recent)</div>
              <div className="text-base font-black text-sky-600 mt-0.5 tabular-nums">
                {analytics.freeSpinCount}
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5">
                {analytics.featureTriggerCount} feature triggers
              </div>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
              <div className="text-slate-500 font-medium">Hit / Feature Rate</div>
              <div className="text-sm font-black text-slate-900 mt-0.5 tabular-nums">
                {Number(dashboard?.hitFrequencyPercent || 0).toFixed(1)}% /{' '}
                {Number(dashboard?.featureTriggerChancePercent || 0).toFixed(1)}%
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5">
                Wild x2: {Number(dashboard?.wildMultiplierChancePercent || 0).toFixed(0)}%
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
