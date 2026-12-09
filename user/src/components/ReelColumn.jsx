import React, { memo, useMemo } from 'react';
import { SlotSymbol } from './SlotSymbol';

const STRIP_SYMBOLS = [
  { symbol: 'WILD', wildMultiplier: 1 },
  { symbol: 'LADY', wildMultiplier: 1 },
  { symbol: 'COIN', coinValue: 100, coinMultiplier: 1 },
  { symbol: 'PIANO', wildMultiplier: 1 },
  { symbol: 'RING', wildMultiplier: 1 },
  { symbol: 'GENTLEMAN', wildMultiplier: 1 },
  { symbol: 'HEART', wildMultiplier: 1 },
  { symbol: 'COCKTAIL', wildMultiplier: 1 },
  { symbol: 'CLUB', wildMultiplier: 1 },
  { symbol: 'DIAMOND', wildMultiplier: 1 },
  { symbol: 'WILD', wildMultiplier: 2 },
  { symbol: 'SPADE', wildMultiplier: 1 },
];

export const ReelColumn = memo(function ReelColumn({
  colIndex,
  cells,
  isSpinning,
  justStopped,
  turbo,
  anticipation,
  activeHighlightSet,
  onInspectSymbol,
}) {
  // Doubled strip for seamless CSS translate3d loop
  const blurredStrip = useMemo(() => {
    const shifted = [
      ...STRIP_SYMBOLS.slice((colIndex * 3) % STRIP_SYMBOLS.length),
      ...STRIP_SYMBOLS.slice(0, (colIndex * 3) % STRIP_SYMBOLS.length),
    ];
    return [...shifted, ...shifted];
  }, [colIndex]);

  return (
    <div
      className={`relative h-full w-full overflow-hidden reel-velvet-bg transition-shadow duration-300 ${
        anticipation && isSpinning
          ? 'ring-2 ring-inset ring-[#67e8f9] shadow-[inset_0_0_34px_rgba(34,211,238,0.85)]'
          : ''
      }`}
    >
      {/* Top & bottom cylinder depth shadow */}
      <div className="absolute inset-x-0 top-0 h-5 bg-gradient-to-b from-black/75 to-transparent z-20 pointer-events-none" />
      <div className="absolute inset-x-0 bottom-0 h-5 bg-gradient-to-t from-black/75 to-transparent z-20 pointer-events-none" />

      {/* High-Stakes Anticipation Laser Scanner on Reels 4 & 5 */}
      {anticipation && isSpinning && (
        <div className="absolute inset-0 pointer-events-none z-20 overflow-hidden">
          <div className="w-full h-1/2 bg-gradient-to-b from-transparent via-cyan-300/35 to-transparent animate-anticipation-sweep" />
        </div>
      )}

      {isSpinning ? (
        <div
          className={`flex flex-col w-full ${
            turbo ? 'animate-reel-spin-turbo' : 'animate-reel-spin'
          }`}
          style={{ height: '800%' }}
        >
          {blurredStrip.map((item, idx) => (
            <div
              key={idx}
              className="w-full flex-1 flex items-center justify-center opacity-95"
              style={{ filter: 'blur(0.4px) brightness(1.06)' }}
            >
              <SlotSymbol cell={item} isHighlighted={false} inReelStrip />
            </div>
          ))}
        </div>
      ) : (
        <div
          className={`grid grid-rows-3 h-full w-full ${
            justStopped ? 'animate-reel-settle' : ''
          }`}
        >
          {cells.map((cell, rowIndex) => {
            const coordKey = `${colIndex}-${rowIndex}`;
            const isHighlighted = activeHighlightSet
              ? activeHighlightSet.has(coordKey)
              : Boolean(cell.highlighted);
            return (
              <div key={rowIndex} className="w-full h-full flex items-center justify-center">
                <SlotSymbol
                  cell={cell}
                  isHighlighted={isHighlighted}
                  justLanded={justStopped}
                  colIndex={colIndex}
                  rowIndex={rowIndex}
                  onInspectSymbol={onInspectSymbol}
                />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
});
