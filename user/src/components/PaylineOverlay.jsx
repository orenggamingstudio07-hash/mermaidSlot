import React, { memo } from 'react';

const LINE_COLORS = [
  '#ffe44d',
  '#4dff88',
  '#3cf0ff',
  '#ff5e99',
  '#ffaa33',
];

export const PaylineOverlay = memo(function PaylineOverlay({ activeLine, lineColorIndex = 0 }) {
  if (!activeLine || !activeLine.cells || activeLine.cells.length < 2) {
    return null;
  }

  // ViewBox 1000 x 600 maps cleanly to 5 columns (width 200 each) x 3 rows (height 200 each)
  const coords = activeLine.cells.map((c) => ({
    x: c.col * 200 + 100,
    y: c.row * 200 + 100,
  }));
  const pathData = coords.map((p, idx) => `${idx === 0 ? 'M' : 'L'}${p.x},${p.y}`).join(' ');
  const color = LINE_COLORS[lineColorIndex % LINE_COLORS.length];

  return (
    <svg
      viewBox="0 0 1000 600"
      preserveAspectRatio="none"
      className="absolute inset-0 w-full h-full pointer-events-none z-30"
    >
      {/* Outer Glow */}
      <path
        key={`glow-${activeLine.lineNumber}-${lineColorIndex}`}
        d={pathData}
        fill="none"
        stroke={color}
        strokeWidth="16"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.38"
        className="animate-payline-draw"
      />
      {/* Crisp Core Laser */}
      <path
        key={`core-${activeLine.lineNumber}-${lineColorIndex}`}
        d={pathData}
        fill="none"
        stroke="#ffffff"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="animate-payline-draw"
      />

      {/* Traveling Bioluminescent Pearl Orb racing along the winning path */}
      <circle key={`orb-${activeLine.lineNumber}-${lineColorIndex}`} r="11" fill="#ffffff" opacity="0.95">
        <animateMotion dur="0.95s" repeatCount="indefinite" path={pathData} />
      </circle>
      <circle key={`orb-halo-${activeLine.lineNumber}-${lineColorIndex}`} r="20" fill={color} opacity="0.55">
        <animateMotion dur="0.95s" repeatCount="indefinite" path={pathData} />
      </circle>

      {/* Pulsing Nodes at matched cells */}
      {coords.map((p, idx) => (
        <g key={idx}>
          <circle cx={p.x} cy={p.y} r="15" fill="none" stroke={color} strokeWidth="2.5" opacity="0.7">
            <animate attributeName="r" values="10;22;10" dur="1.1s" repeatCount="indefinite" />
            <animate attributeName="opacity" values="0.9;0.1;0.9" dur="1.1s" repeatCount="indefinite" />
          </circle>
          <circle cx={p.x} cy={p.y} r="9" fill={color} stroke="#ffffff" strokeWidth="3" />
        </g>
      ))}
    </svg>
  );
});
