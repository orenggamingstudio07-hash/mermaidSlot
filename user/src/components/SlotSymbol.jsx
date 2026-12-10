import React, { memo, useState } from 'react';

const SYMBOL_ASSETS = {
  WILD: { src: '/assets/mermaid/sym-wild.webp', shape: 'alpha', animated: true },
  COIN: { src: '/assets/mermaid/sym-coin.webp', shape: 'circle', animated: true },
  LADY: { src: '/assets/mermaid/sym-mermaid.webp', shape: 'tile', animated: true },
  GENTLEMAN: { src: '/assets/mermaid/sym-poseidon.webp', shape: 'tile', animated: true },
  PIANO: { src: '/assets/mermaid/sym-chest.webp', shape: 'tile', animated: true },
  RING: { src: '/assets/mermaid/sym-ring.webp', shape: 'tile', animated: true },
  COCKTAIL: { src: '/assets/mermaid/sym-chalice.webp', shape: 'tile', animated: true },
  CLUB: { src: '/assets/mermaid/sym-club.webp', shape: 'alpha', animated: false },
  HEART: { src: '/assets/mermaid/sym-heart.webp', shape: 'alpha', animated: false },
  DIAMOND: { src: '/assets/mermaid/sym-diamond.webp', shape: 'alpha', animated: false },
  SPADE: { src: '/assets/mermaid/sym-spade.webp', shape: 'alpha', animated: false },
};

const OCTAGON_CLIP =
  'polygon(11% 0%, 89% 0%, 100% 11%, 100% 89%, 89% 100%, 11% 100%, 0% 89%, 0% 11%)';

function formatCoinValue(val) {
  if (val == null) return '100';
  const num = Number(val);
  if (Number.isNaN(num)) return '100';
  return num >= 1000 ? `${(num / 1000).toFixed(num % 1000 === 0 ? 0 : 1)}K` : String(Math.round(num));
}

export const SlotSymbol = memo(function SlotSymbol({
  cell,
  isHighlighted,
  justLanded = false,
  inReelStrip = false,
  colIndex = 0,
  rowIndex = 0,
  onInspectSymbol,
}) {
  const [rippleKey, setRippleKey] = useState(0);
  const cfg = SYMBOL_ASSETS[cell.symbol] || SYMBOL_ASSETS.SPADE;
  const isCoin = cell.symbol === 'COIN';
  const isWild = cell.symbol === 'WILD';
  const isTile = cfg.shape === 'tile';

  const handleTap = () => {
    if (inReelStrip || !onInspectSymbol) return;
    setRippleKey((k) => k + 1);
    onInspectSymbol(cell, colIndex, rowIndex);
  };

  return (
    <div
      onClick={handleTap}
      className={`group relative w-full h-full flex items-center justify-center p-1 sm:p-1.5 transition-all duration-200 ${
        !inReelStrip && onInspectSymbol ? 'cursor-pointer hover:scale-[1.06] hover:-translate-y-0.5 hover:z-20' : ''
      } ${
        isHighlighted
          ? 'animate-win-pulse z-10'
          : justLanded && !inReelStrip
            ? 'animate-land-splash'
            : !inReelStrip && cfg.animated
              ? 'animate-sea-breathe'
              : ''
      }`}
    >
      {/* Interactive Aqua Ripple on Click/Tap */}
      {rippleKey > 0 && (
        <span
          key={rippleKey}
          className="absolute inset-2 rounded-full border-2 border-cyan-300 pointer-events-none animate-tap-ripple z-30"
        />
      )}

      {/* Hover Bioluminescent Halo */}
      {!inReelStrip && (
        <div className="absolute inset-1 rounded-xl bg-cyan-300/0 group-hover:bg-cyan-300/12 group-hover:shadow-[0_0_20px_rgba(103,232,249,0.5)] transition-all duration-200 pointer-events-none" />
      )}

      {/* Rotating Radiant Aura behind Gold Medallion Coins */}
      {isCoin && !inReelStrip && (
        <div
          className="absolute inset-2 rounded-full opacity-45 animate-coin-flare pointer-events-none"
          style={{
            background:
              'conic-gradient(from 0deg, transparent 0deg, rgba(255,230,120,0.6) 20deg, transparent 45deg, rgba(103,232,249,0.5) 110deg, transparent 140deg, rgba(255,230,120,0.6) 200deg, transparent 230deg, rgba(103,232,249,0.5) 300deg, transparent 360deg)',
          }}
        />
      )}

      {/* Symbol Artwork Container */}
      <div
        className={`relative flex items-center justify-center overflow-hidden ${
          isCoin
            ? 'w-full h-full rounded-full'
            : isTile
              ? 'w-[90%] h-[90%] drop-shadow-[0_6px_14px_rgba(0,0,0,0.8)]'
              : 'w-full h-full'
        }`}
        style={isTile ? { clipPath: OCTAGON_CLIP } : undefined}
      >
        <img
          src={cfg.src}
          alt={cell.symbol}
          loading="eager"
          decoding="async"
          draggable={false}
          className={`w-full h-full transition-transform duration-200 group-hover:brightness-110 ${
            isTile
              ? 'object-cover scale-[1.02]'
              : 'object-contain drop-shadow-[0_4px_12px_rgba(0,0,0,0.75)]'
          }`}
        />

        {/* Sleek Octagonal Thin Gold & Aqua Rim matching the reference UI */}
        {isTile && (
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="absolute inset-0 w-full h-full pointer-events-none"
          >
            <defs>
              <linearGradient id="octGold" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#fff4bd" />
                <stop offset="45%" stopColor="#e5b342" />
                <stop offset="100%" stopColor="#8c5809" />
              </linearGradient>
            </defs>
            <polygon
              points="11,1.5 89,1.5 98.5,11 98.5,89 89,98.5 11,98.5 1.5,89 1.5,11"
              fill="none"
              stroke="url(#octGold)"
              strokeWidth="3.2"
            />
            <polygon
              points="12,3.5 88,3.5 96.5,12 96.5,88 88,96.5 12,96.5 3.5,88 3.5,12"
              fill="none"
              stroke="rgba(165, 243, 252, 0.45)"
              strokeWidth="1"
            />
          </svg>
        )}

        {/* Animated Diagonal Underwater Light Sweep on Premium/Wild/Winning Symbols */}
        {!inReelStrip && (isHighlighted || isWild || isCoin || justLanded) && (
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            <div
              className="w-1/2 h-full bg-gradient-to-r from-transparent via-cyan-100/40 to-transparent animate-sheen-sweep"
              style={{ animationDuration: isHighlighted ? '1.1s' : '2.8s' }}
            />
          </div>
        )}

        {/* Dynamic Cash-on-Reels Green Value for Ocean Gold Coins */}
        {isCoin && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <span
              className="font-extrabold text-sm sm:text-2xl md:text-3xl text-[#52ff78] tracking-tight tabular-nums"
              style={{
                fontFamily: 'system-ui, -apple-system, sans-serif',
                textShadow:
                  '0 2px 0 #043810, 0 -1px 0 #043810, 2px 0 0 #043810, -2px 0 0 #043810, 0 4px 10px rgba(0,0,0,0.9)',
              }}
            >
              {formatCoinValue(cell.coinValue)}
            </span>
          </div>
        )}
      </div>

      {/* Crisp x2 Multiplier Corner Badge on Wild */}
      {isWild && cell.wildMultiplier > 1 && (
        <div className="absolute bottom-0.5 right-0.5 sm:bottom-1.5 sm:right-2 bg-black/90 border border-[#67e8f9] sm:border-2 text-white font-black text-[9px] sm:text-sm px-1 sm:px-1.5 py-0 sm:py-0.5 rounded-md shadow-[0_0_12px_rgba(103,232,249,0.85)] z-20 pointer-events-none">
          x{cell.wildMultiplier}
        </div>
      )}

      {/* Cyan x2 Multiplier Corner Badge on Coin */}
      {isCoin && cell.coinMultiplier > 1 && (
        <div className="absolute bottom-0.5 right-0.5 sm:bottom-1.5 sm:right-2 bg-black/95 border border-[#3cf0ff] sm:border-2 text-white font-black text-[9px] sm:text-sm px-1 sm:px-1.5 py-0 sm:py-0.5 rounded-md shadow-[0_0_12px_rgba(60,240,255,0.85)] z-20 pointer-events-none">
          x{cell.coinMultiplier}
        </div>
      )}

      {/* Glowing Win Highlight Frame + Aqua Pearl Sparkle */}
      {isHighlighted && (
        <>
          <div className="absolute inset-1 rounded-xl border-2 border-[#67e8f9] shadow-[0_0_18px_rgba(103,232,249,0.95),inset_0_0_14px_rgba(253,224,71,0.55)] pointer-events-none z-20" />
          <span className="absolute top-2 right-2 w-2.5 h-2.5 rounded-full bg-cyan-200 shadow-[0_0_10px_#67e8f9] animate-ping pointer-events-none z-20" />
        </>
      )}
    </div>
  );
});
