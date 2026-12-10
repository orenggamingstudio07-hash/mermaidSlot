import React, { memo } from 'react';

/**
 * Renders the generated transparent Mermaid Sea Crystal-Water & Golden Crest table frame
 * (`table-frame.png`) and aligns the 5x3 reel grid cleanly inside its inner sapphire bezel.
 */
export const CrystalTableFrame = memo(function CrystalTableFrame({ children }) {
  return (
    <div className="relative w-full select-none">
      {/* Generated Crystal-Water & Golden Wave Table Frame Image */}
      <img
        src="/assets/mermaid/table-frame.webp"
        alt="Mermaid Sea Slot Frame"
        loading="eager"
        decoding="async"
        fetchPriority="high"
        draggable={false}
        className="w-full h-auto block pointer-events-none drop-shadow-[0_18px_48px_rgba(1,12,26,0.9)]"
      />

      {/* 5x3 Reel Matrix aligned precisely inside the frame's inner bezel */}
      <div
        className="absolute overflow-hidden rounded-[12px] sm:rounded-[16px]"
        style={{
          left: '8.52%',
          right: '8.70%',
          top: '18.84%',
          bottom: '11.16%',
        }}
      >
        {children}
      </div>
    </div>
  );
});
