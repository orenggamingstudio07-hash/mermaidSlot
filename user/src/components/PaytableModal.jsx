import React from 'react';
import { X } from 'lucide-react';
import { SlotSymbol } from './SlotSymbol';

export default function PaytableModal({ open, onClose, paytable, betAmount }) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="relative w-full max-w-3xl max-h-[88vh] overflow-y-auto rounded-2xl border-2 border-[#67e8f9] bg-gradient-to-b from-[#083b57] via-[#042133] to-[#02101a] p-5 sm:p-7 shadow-[0_20px_60px_rgba(0,0,0,0.9)]">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 w-9 h-9 rounded-full gold-bevel-btn text-[#2b0903] flex items-center justify-center cursor-pointer"
          aria-label="Close paytable"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-center mb-5">
          <div className="text-xs font-bold tracking-[0.3em] text-cyan-300 uppercase">
            Mermaid Pearl Kingdom • 50 Paylines
          </div>
          <h2 className="font-deco text-2xl sm:text-3xl font-black text-amber-100 mt-1">
            Paytable & Mermaid Pearl Feature
          </h2>
        </div>

        {/* Special Rules */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
          <div className="rounded-xl bg-black/35 border border-amber-500/35 p-3">
            <div className="text-xs font-extrabold text-amber-300 uppercase">WILD Mermaid Pearl</div>
            <p className="text-xs text-amber-100/85 mt-1 leading-relaxed">
              Substitutes for all symbols except Ocean Coins. May carry an <span className="font-bold text-white">x2 Multiplier</span> that doubles winning lines!
            </p>
          </div>
          <div className="rounded-xl bg-black/35 border border-amber-500/35 p-3">
            <div className="text-xs font-extrabold text-emerald-300 uppercase">Ocean Gold Coins</div>
            <p className="text-xs text-amber-100/85 mt-1 leading-relaxed">
              Land <span className="font-bold text-white">3+ Coins</span> anywhere to collect all coin cash values (plus <span className="font-bold text-cyan-300">x2</span> badges).
            </p>
          </div>
          <div className="rounded-xl bg-black/35 border border-amber-500/35 p-3">
            <div className="text-xs font-extrabold text-cyan-300 uppercase">Mermaid Pearl Feature</div>
            <p className="text-xs text-amber-100/85 mt-1 leading-relaxed">
              Land <span className="font-bold text-white">5+ Coins</span> to win <span className="font-bold text-amber-200">6 Free Spins</span> where every single Coin pays & Wild x2 rates surge!
            </p>
          </div>
        </div>

        {/* Symbol Payout Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {(paytable || []).map((entry) => (
            <div
              key={entry.symbol}
              className="rounded-xl bg-[#18020f]/90 border border-amber-500/30 p-2.5 flex items-center gap-2.5"
            >
              <div className="w-14 h-12 shrink-0">
                <SlotSymbol cell={{ symbol: entry.symbol, wildMultiplier: 1 }} isHighlighted={false} />
              </div>
              <div className="text-[11px] leading-tight">
                <div className="font-bold text-amber-200 truncate max-w-[95px]">{entry.displayName}</div>
                <div className="text-white/90 mt-1">5x: ₹{(betAmount * entry.pay5).toFixed(0)}</div>
                <div className="text-white/75">4x: ₹{(betAmount * entry.pay4).toFixed(0)}</div>
                <div className="text-white/60">3x: ₹{(betAmount * entry.pay3).toFixed(0)}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
