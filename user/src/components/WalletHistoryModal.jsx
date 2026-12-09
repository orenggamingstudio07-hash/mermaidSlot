import React, { useEffect, useState } from 'react';
import { Wallet, History, X, PlusCircle } from 'lucide-react';

export default function WalletHistoryModal({
  open,
  onClose,
  balance,
  allowDemoTopup,
  onTopup,
  playerId,
  onOpenBetHistory,
}) {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [topupBusy, setTopupBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    fetch(`/api/game/history?playerId=${encodeURIComponent(playerId || 'player-1')}&limit=15`)
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => setHistory(Array.isArray(data) ? data : []))
      .catch(() => setHistory([]))
      .finally(() => setLoading(false));
  }, [open, playerId]);

  if (!open) return null;

  const handleTopup = async (amt) => {
    setTopupBusy(true);
    try {
      await onTopup(amt);
    } finally {
      setTopupBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="relative w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-2xl border-2 border-[#67e8f9] bg-gradient-to-b from-[#083b57] via-[#042133] to-[#02101a] p-5 sm:p-6 shadow-[0_20px_60px_rgba(0,0,0,0.9)]">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 w-9 h-9 rounded-full gold-bevel-btn text-[#2b0903] flex items-center justify-center cursor-pointer"
          aria-label="Close wallet"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl gold-bevel-btn text-[#2b0903] flex items-center justify-center">
            <Wallet className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-deco text-xl font-black text-amber-100">Player Wallet & Spin Ledger</h2>
            <p className="text-xs text-amber-200/75">
              Current Balance:{' '}
              <span className="font-bold text-white">
                ₹{Number(balance).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </p>
          </div>
        </div>

        {allowDemoTopup && (
          <div className="rounded-xl bg-black/35 border border-amber-500/35 p-3.5 mb-5 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-amber-100/90">
              <div className="font-bold text-amber-300 uppercase tracking-wider">Instant Chip Reload</div>
              <div>Add funds to test betting & First Class Feature</div>
            </div>
            <div className="flex items-center gap-2">
              {[5000, 10000, 25000].map((amt) => (
                <button
                  key={amt}
                  disabled={topupBusy}
                  onClick={() => handleTopup(amt)}
                  className="px-3 py-1.5 rounded-lg gold-bevel-btn text-[#260902] text-xs font-extrabold flex items-center gap-1 cursor-pointer disabled:opacity-50"
                >
                  <PlusCircle className="w-3.5 h-3.5" /> ₹{amt.toLocaleString('en-IN')}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-300">
            <History className="w-4 h-4" /> Recent Spins
          </div>
          {onOpenBetHistory && (
            <button
              onClick={onOpenBetHistory}
              className="text-xs font-bold text-cyan-300 hover:text-amber-200 underline underline-offset-2 cursor-pointer"
            >
              Open Full Bet History →
            </button>
          )}
        </div>

        {loading ? (
          <div className="text-xs text-amber-100/60 py-6 text-center">Loading spin history...</div>
        ) : history.length === 0 ? (
          <div className="text-xs text-amber-100/60 py-6 text-center">No spins recorded yet — hit Spin to play!</div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-amber-500/25">
            <table className="w-full text-xs text-left">
              <thead className="bg-black/50 text-amber-300 uppercase">
                <tr>
                  <th className="px-3 py-2">Bet ID</th>
                  <th className="px-3 py-2">Session ID</th>
                  <th className="px-3 py-2">Bet</th>
                  <th className="px-3 py-2">Win</th>
                  <th className="px-3 py-2">Mult</th>
                  <th className="px-3 py-2">Mode</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-amber-500/15">
                {history.map((item) => (
                  <tr key={item.id} className="hover:bg-white/5">
                    <td className="px-3 py-2 font-mono text-amber-200">
                      {item.betId || `BET-${String(item.id).padStart(6, '0')}`}
                    </td>
                    <td className="px-3 py-2 font-mono text-cyan-200/85">
                      {item.sessionId || 'SES-LEGACY'}
                    </td>
                    <td className="px-3 py-2 font-semibold">
                      {item.freeSpin ? 'FREE' : `₹${Number(item.betAmount).toFixed(2)}`}
                    </td>
                    <td
                      className={`px-3 py-2 font-bold ${
                        Number(item.totalPayout) > 0 ? 'text-emerald-300' : 'text-white/50'
                      }`}
                    >
                      ₹{Number(item.totalPayout).toFixed(2)}
                    </td>
                    <td className="px-3 py-2 text-amber-200">{Number(item.winMultiplier).toFixed(2)}x</td>
                    <td className="px-3 py-2">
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
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
