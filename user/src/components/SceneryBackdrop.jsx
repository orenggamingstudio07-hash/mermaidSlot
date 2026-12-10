import React, { memo, useEffect, useRef } from 'react';

function JellyfishSvg({ className }) {
  return (
    <svg viewBox="0 0 140 200" className={className} aria-hidden="true">
      <defs>
        <radialGradient id="jellyOuter" cx="50%" cy="38%" r="58%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="38%" stopColor="#a5f3fc" stopOpacity="0.82" />
          <stop offset="72%" stopColor="#38bdf8" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#6366f1" stopOpacity="0.1" />
        </radialGradient>
        <radialGradient id="jellyCore" cx="50%" cy="45%" r="50%">
          <stop offset="0%" stopColor="#f5d0fe" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
        </radialGradient>
      </defs>
      {/* Glowing Bell Dome */}
      <path
        d="M16,74 C14,20 126,20 124,74 C104,88 36,88 16,74 Z"
        fill="url(#jellyOuter)"
        stroke="#e0f2fe"
        strokeWidth="1.4"
      />
      <ellipse cx="70" cy="54" rx="34" ry="20" fill="url(#jellyCore)" />
      {/* Scalloped Bell Skirt */}
      <path
        d="M22,76 Q36,88 50,78 Q70,92 90,78 Q104,88 118,76"
        fill="none"
        stroke="#cffafe"
        strokeWidth="2.4"
        opacity="0.75"
      />
      {/* Flowing Bioluminescent Tentacles */}
      <path
        d="M36,80 Q24,125 40,165 M50,82 Q60,130 46,184 M64,84 Q56,136 68,194 M76,84 Q88,136 74,190 M90,82 Q102,128 88,176 M104,80 Q116,120 100,158"
        fill="none"
        stroke="#bae6fd"
        strokeWidth="2.2"
        strokeLinecap="round"
        opacity="0.75"
      />
    </svg>
  );
}

export const SceneryBackdrop = memo(function SceneryBackdrop() {
  const canvasRef = useRef(null);
  const bgLayerRef = useRef(null);

  useEffect(() => {
    const onMove = (e) => {
      if (!bgLayerRef.current) return;
      const nx = (e.clientX / window.innerWidth - 0.5) * -14;
      const ny = (e.clientY / window.innerHeight - 0.5) * -10;
      bgLayerRef.current.style.transform = `translate3d(${nx.toFixed(1)}px, ${ny.toFixed(1)}px, 0) scale(1.05)`;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let rafId = null;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const makeBubble = (randomY = false) => {
      const fromVent = Math.random() < 0.55;
      const ventSide = Math.random() < 0.5 ? 0.08 + Math.random() * 0.14 : 0.78 + Math.random() * 0.14;
      const x = fromVent ? ventSide * canvas.width : Math.random() * canvas.width;
      const r = fromVent ? 2.5 + Math.random() * 9.5 : 1.8 + Math.random() * 6.5;
      return {
        x,
        baseX: x,
        y: randomY ? Math.random() * canvas.height : canvas.height + 20 + Math.random() * 80,
        r,
        vy: 0.55 + Math.random() * 1.45 + r * 0.06,
        wobbleAmp: 4 + Math.random() * 14,
        wobbleFreq: 0.008 + Math.random() * 0.018,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.25 + Math.random() * 0.5,
      };
    };

    const motes = Array.from({ length: 42 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: 1.2 + Math.random() * 2.6,
      vx: (Math.random() - 0.5) * 0.35,
      vy: -0.15 - Math.random() * 0.35,
      phase: Math.random() * Math.PI * 2,
      gold: Math.random() < 0.45,
    }));

    const bubbles = Array.from({ length: 78 }, () => makeBubble(true));

    let tick = 0;
    const draw = () => {
      tick += 1;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (const m of motes) {
        m.x += m.vx + Math.sin(tick * 0.015 + m.phase) * 0.18;
        m.y += m.vy;
        if (m.y < -10) {
          m.y = canvas.height + 10;
          m.x = Math.random() * canvas.width;
        }
        if (m.x < -10) m.x = canvas.width + 10;
        if (m.x > canvas.width + 10) m.x = -10;

        const pulse = 0.45 + 0.55 * Math.sin(tick * 0.04 + m.phase);
        ctx.save();
        ctx.globalAlpha = pulse * 0.8;
        ctx.fillStyle = m.gold ? '#fde68a' : '#67e8f9';
        ctx.shadowColor = m.gold ? '#facc15' : '#22d3ee';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      for (let i = 0; i < bubbles.length; i++) {
        const b = bubbles[i];
        b.y -= b.vy;
        b.x = b.baseX + Math.sin(tick * b.wobbleFreq + b.phase) * b.wobbleAmp;

        if (b.y < -25) {
          bubbles[i] = makeBubble(false);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = b.alpha;
        const grad = ctx.createRadialGradient(
          b.x - b.r * 0.32,
          b.y - b.r * 0.32,
          b.r * 0.1,
          b.x,
          b.y,
          b.r
        );
        grad.addColorStop(0, 'rgba(255, 255, 255, 0.85)');
        grad.addColorStop(0.35, 'rgba(165, 243, 252, 0.28)');
        grad.addColorStop(0.85, 'rgba(34, 211, 238, 0.14)');
        grad.addColorStop(1, 'rgba(224, 242, 254, 0.72)');

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = 'rgba(207, 250, 254, 0.65)';
        ctx.lineWidth = Math.max(0.7, b.r * 0.11);
        ctx.stroke();

        ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
        ctx.beginPath();
        ctx.arc(b.x - b.r * 0.35, b.y - b.r * 0.35, Math.max(0.8, b.r * 0.22), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-0 bg-[#021226]">
      {/* Generated Underwater Mermaid Kingdom Background with interactive mouse parallax */}
      <div
        ref={bgLayerRef}
        className="w-full h-full transition-transform duration-300 ease-out will-change-transform"
        style={{ transform: 'scale(1.05)' }}
      >
        <img
          src="/assets/mermaid/bg-sea.webp"
          alt="Mermaid Kingdom Underwater Background"
          loading="eager"
          decoding="async"
          fetchPriority="high"
          className="w-full h-full object-cover animate-ocean-sway brightness-[0.86] contrast-[1.08] saturate-[1.08]"
        />
      </div>

      {/* Deep Azure Ocean Vignette on sides so crystal cabinet pops */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 68% 68% at 50% 42%, rgba(6, 78, 118, 0.18) 0%, rgba(2, 20, 44, 0.68) 100%)',
        }}
      />

      {/* Slow, Calm Volumetric Underwater Sunbeams + Swimming Fish Silhouettes */}
      <div
        className="absolute -top-12 left-[6%] right-[6%] h-[88%] mix-blend-screen animate-sunray-calm-a blur-[6px]"
        style={{
          background:
            'conic-gradient(from 160deg at 50% 0%, transparent 0deg, rgba(165, 243, 252, 0.34) 8deg, transparent 18deg, rgba(224, 242, 254, 0.32) 28deg, transparent 40deg, rgba(103, 232, 249, 0.28) 50deg, transparent 64deg)',
          WebkitMaskImage: 'linear-gradient(to bottom, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.5) 58%, transparent 100%)',
          maskImage: 'linear-gradient(to bottom, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.5) 58%, transparent 100%)',
        }}
      />
      <div
        className="absolute -top-14 left-[14%] right-[14%] h-[82%] mix-blend-screen animate-sunray-calm-b blur-[10px]"
        style={{
          background:
            'conic-gradient(from 168deg at 48% 0%, transparent 0deg, rgba(186, 230, 253, 0.28) 12deg, transparent 24deg, rgba(103, 232, 249, 0.26) 36deg, transparent 52deg)',
          WebkitMaskImage: 'linear-gradient(to bottom, rgba(0,0,0,0.9) 0%, rgba(0,0,0,0.45) 55%, transparent 100%)',
          maskImage: 'linear-gradient(to bottom, rgba(0,0,0,0.9) 0%, rgba(0,0,0,0.45) 55%, transparent 100%)',
        }}
      />
      <svg viewBox="0 0 400 90" className="absolute top-3 left-1/2 -translate-x-1/2 w-72 sm:w-96 opacity-35 pointer-events-none">
        <path d="M90,34 Q102,28 112,34 Q102,40 90,34 L82,39 L84,34 L82,29 Z" fill="#04294a" />
        <path d="M120,24 Q130,19 138,24 Q130,29 120,24 L114,28 L115,24 L114,20 Z" fill="#04294a" />
        <path d="M275,30 Q287,24 297,30 Q287,36 275,30 L268,34 L270,30 L268,26 Z" fill="#04294a" />
        <path d="M245,45 Q255,40 264,45 Q255,50 245,45 L239,49 L240,45 L239,41 Z" fill="#04294a" />
      </svg>

      {/* Bioluminescent Jellyfish Upper Left & Upper Right */}
      <JellyfishSvg className="absolute top-[7%] left-[1%] w-20 sm:w-28 opacity-85 drop-shadow-[0_0_20px_rgba(103,232,249,0.85)] animate-sea-breathe" />
      <JellyfishSvg className="absolute top-[6%] right-[1.5%] w-16 sm:w-24 opacity-80 drop-shadow-[0_0_20px_rgba(129,140,248,0.85)] animate-sea-breathe" />

      {/* Moving Underwater Caustic Light Ripples */}
      <div
        className="absolute inset-0 mix-blend-screen animate-caustic-drift"
        style={{
          background:
            'radial-gradient(circle at 22% 28%, rgba(103, 232, 249, 0.25), transparent 38%), radial-gradient(circle at 78% 35%, rgba(56, 189, 248, 0.22), transparent 40%), radial-gradient(circle at 50% 12%, rgba(186, 230, 253, 0.3), transparent 45%)',
        }}
      />

      {/* Shimmering Caustic Ripples across Sandy Ocean Floor */}
      <div
        className="absolute bottom-0 inset-x-0 h-20 opacity-55 mix-blend-screen"
        style={{
          background:
            'radial-gradient(ellipse 80% 100% at 50% 100%, rgba(56, 189, 248, 0.6), transparent 75%)',
        }}
      />

      {/* 60fps Canvas Stream of 78 Ocean Bubbles & Bioluminescent Plankton */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
    </div>
  );
});
