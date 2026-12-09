import React, { useEffect, useRef, useState } from 'react';

export function WinCelebrationCanvas({ celebration, onClose }) {
  const canvasRef = useRef(null);
  const onCloseRef = useRef(onClose);
  const [countedAmount, setCountedAmount] = useState(0);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!celebration) return;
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

    const cx = () => canvas.width / 2;
    const cy = () => canvas.height / 2;

    // Mix of fountain-burst coins from center + shimmering ocean pearl sparkles
    const fountainCount =
      celebration.tier === 'GRAND_JACKPOT' ? 120 : celebration.tier === 'MEGA_WIN' ? 95 : 70;

    const spawnFountainCoin = (initial = false) => {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.9;
      const speed = 5.5 + Math.random() * 9.5;
      return {
        x: cx() + (Math.random() - 0.5) * 90,
        y: initial ? cy() + (Math.random() - 0.5) * 60 : cy() + 10,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2.2,
        r: 9 + Math.random() * 9,
        spin: Math.random() * Math.PI * 2,
        vSpin: (Math.random() - 0.5) * 0.28,
        kind: Math.random() < 0.24 ? 'pearl' : 'coin',
        alpha: 1,
      };
    };

    const particles = Array.from({ length: fountainCount }, () => spawnFountainCoin(true));
    const sparkles = Array.from({ length: 48 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: 1.5 + Math.random() * 3,
      phase: Math.random() * Math.PI * 2,
      gold: Math.random() < 0.65,
    }));

    let tick = 0;
    const draw = () => {
      tick += 1;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Ambient twinkling royal gold & aqua starlight
      for (const s of sparkles) {
        const pulse = 0.2 + 0.8 * Math.abs(Math.sin(tick * 0.06 + s.phase));
        ctx.save();
        ctx.globalAlpha = pulse * 0.85;
        ctx.fillStyle = s.gold ? '#fef08a' : '#67e8f9';
        ctx.shadowColor = s.gold ? '#facc15' : '#22d3ee';
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 3D Gold Coin & Pearl Fountain
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.24; // gravity arc
        p.vx *= 0.994;
        p.spin += p.vSpin;

        if (p.y > canvas.height + 40) {
          particles[i] = spawnFountainCoin(false);
          continue;
        }

        ctx.save();
        ctx.translate(p.x, p.y);
        if (p.kind === 'pearl') {
          const grad = ctx.createRadialGradient(-p.r * 0.3, -p.r * 0.3, 1, 0, 0, p.r * 0.72);
          grad.addColorStop(0, '#ffffff');
          grad.addColorStop(0.45, '#cffafe');
          grad.addColorStop(1, '#0891b2');
          ctx.fillStyle = grad;
          ctx.shadowColor = '#67e8f9';
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.arc(0, 0, p.r * 0.72, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const scaleX = Math.max(0.22, Math.abs(Math.cos(p.spin)));
          ctx.scale(scaleX, 1);
          const grad = ctx.createRadialGradient(-p.r * 0.3, -p.r * 0.3, 1, 0, 0, p.r);
          grad.addColorStop(0, '#fffce0');
          grad.addColorStop(0.45, '#f6c844');
          grad.addColorStop(0.85, '#b77409');
          grad.addColorStop(1, '#6b3e02');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(0, 0, p.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#fef08a';
          ctx.lineWidth = 1.6;
          ctx.stroke();
          // Inner coin ring detail
          ctx.strokeStyle = 'rgba(120, 68, 4, 0.55)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(0, 0, p.r * 0.65, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);

    // Smooth count-up animation inside the Royal Banner
    const targetAmt = Number(celebration.amount || 0);
    const startTs = performance.now();
    const countDur = Math.min(1300, (celebration.durationMs || 3000) * 0.45);
    let countRaf = null;
    const stepCount = (now) => {
      const progress = Math.min(1, (now - startTs) / countDur);
      const eased = 1 - Math.pow(1 - progress, 3);
      setCountedAmount(targetAmt * eased);
      if (progress < 1) {
        countRaf = requestAnimationFrame(stepCount);
      } else {
        setCountedAmount(targetAmt);
      }
    };
    countRaf = requestAnimationFrame(stepCount);

    const timer = setTimeout(() => {
      onCloseRef.current?.();
    }, celebration.durationMs || 3200);

    return () => {
      cancelAnimationFrame(rafId);
      cancelAnimationFrame(countRaf);
      clearTimeout(timer);
      window.removeEventListener('resize', resize);
    };
  }, [celebration]);

  if (!celebration) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#020c18]/75 backdrop-blur-[4px] cursor-pointer overflow-hidden px-4"
    >
      {/* Radial Golden-Aqua Spotlight */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 50%, rgba(253, 224, 71, 0.24) 0%, rgba(34, 211, 238, 0.14) 32%, transparent 68%)',
        }}
      />

      {/* Rotating Royal God-Ray Sunburst Wheel */}
      <div
        className="absolute w-[640px] h-[640px] sm:w-[820px] sm:h-[820px] rounded-full opacity-45 animate-coin-flare pointer-events-none"
        style={{
          background:
            'repeating-conic-gradient(from 0deg, rgba(254, 240, 138, 0.35) 0deg 8deg, transparent 8deg 22deg, rgba(103, 232, 249, 0.22) 22deg 28deg, transparent 28deg 45deg)',
          WebkitMaskImage: 'radial-gradient(circle, black 22%, transparent 68%)',
          maskImage: 'radial-gradient(circle, black 22%, transparent 68%)',
        }}
      />

      {/* 3D Fountain Coin & Pearl Particle Canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 pointer-events-none" />

      {/* Royal Atlantis Crowned Win Emblem */}
      <div className="relative z-10 animate-banner-pop w-full max-w-[520px] flex flex-col items-center">
        {/* Top Royal Crown & Trident Pearl Crest */}
        <div className="-mb-7 z-20 drop-shadow-[0_10px_22px_rgba(0,0,0,0.9)]">
          <svg viewBox="0 0 260 110" className="w-52 sm:w-64 h-auto">
            <defs>
              <linearGradient id="royalGold" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#fffbe0" />
                <stop offset="35%" stopColor="#fbd34d" />
                <stop offset="72%" stopColor="#d48917" />
                <stop offset="100%" stopColor="#7a4604" />
              </linearGradient>
              <radialGradient id="royalRuby" cx="35%" cy="30%" r="65%">
                <stop offset="0%" stopColor="#fda4af" />
                <stop offset="45%" stopColor="#e11d48" />
                <stop offset="100%" stopColor="#4c0519" />
              </radialGradient>
              <radialGradient id="royalPearl" cx="35%" cy="30%" r="65%">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="55%" stopColor="#cffafe" />
                <stop offset="100%" stopColor="#0891b2" />
              </radialGradient>
            </defs>

            {/* Scallop Crown Rays behind Crown */}
            <path
              d="M42,92 Q62,38 96,46 L130,10 L164,46 Q198,38 218,92 Z"
              fill="url(#royalGold)"
              stroke="#522c02"
              strokeWidth="3"
            />
            {/* Inner Royal Teal Cushion */}
            <path
              d="M58,88 Q74,50 100,56 L130,24 L160,56 Q186,50 202,88 Z"
              fill="#073d57"
              stroke="#67e8f9"
              strokeWidth="2"
            />
            {/* Crown Band */}
            <rect x="40" y="80" width="180" height="20" rx="8" fill="url(#royalGold)" stroke="#522c02" strokeWidth="2.5" />
            {/* Crown Jewel Tips & Gems */}
            <circle cx="42" cy="88" r="7" fill="url(#royalPearl)" stroke="#7a4604" strokeWidth="2" />
            <circle cx="90" cy="44" r="7" fill="url(#royalPearl)" stroke="#7a4604" strokeWidth="2" />
            <circle cx="170" cy="44" r="7" fill="url(#royalPearl)" stroke="#7a4604" strokeWidth="2" />
            <circle cx="218" cy="88" r="7" fill="url(#royalPearl)" stroke="#7a4604" strokeWidth="2" />
            <circle cx="130" cy="12" r="9" fill="url(#royalGold)" stroke="#522c02" strokeWidth="2" />
            {/* Center Giant Ruby & Flanking Pearls */}
            <polygon points="130,45 144,62 130,78 116,62" fill="url(#royalRuby)" stroke="#ffe4e6" strokeWidth="2" />
            <circle cx="88" cy="90" r="5" fill="url(#royalPearl)" />
            <circle cx="130" cy="90" r="6" fill="url(#royalRuby)" stroke="#fef08a" strokeWidth="1.5" />
            <circle cx="172" cy="90" r="5" fill="url(#royalPearl)" />
          </svg>
        </div>

        {/* Ornate Double-Bevel Royal Plaque with Filigree Side Wings */}
        <div className="relative w-full p-[5px] rounded-[28px] bg-gradient-to-b from-[#fff7c4] via-[#e9b644] via-50% to-[#8a5107] shadow-[0_24px_70px_rgba(0,0,0,0.92),0_0_55px_rgba(253,224,71,0.45)]">
          {/* Decorative Left & Right Royal Scroll Wings */}
          <svg
            viewBox="0 0 40 120"
            className="hidden sm:block absolute -left-7 top-1/2 -translate-y-1/2 w-8 h-28 drop-shadow-[0_4px_10px_rgba(0,0,0,0.8)]"
          >
            <path d="M38,10 Q6,15 10,45 Q24,52 10,60 Q24,68 10,75 Q6,105 38,110 Z" fill="#eab340" stroke="#fff3b0" strokeWidth="2" />
            <circle cx="16" cy="60" r="5" fill="#67e8f9" stroke="#fff" strokeWidth="1.5" />
          </svg>
          <svg
            viewBox="0 0 40 120"
            className="hidden sm:block absolute -right-7 top-1/2 -translate-y-1/2 w-8 h-28 scale-x-[-1] drop-shadow-[0_4px_10px_rgba(0,0,0,0.8)]"
          >
            <path d="M38,10 Q6,15 10,45 Q24,52 10,60 Q24,68 10,75 Q6,105 38,110 Z" fill="#eab340" stroke="#fff3b0" strokeWidth="2" />
            <circle cx="16" cy="60" r="5" fill="#67e8f9" stroke="#fff" strokeWidth="1.5" />
          </svg>

          {/* Inner Turquoise-Gold Filigree Ring */}
          <div className="relative rounded-[23px] border-2 border-[#67e8f9]/85 bg-[radial-gradient(ellipse_at_top,#0f5d7a_0%,#062c42_55%,#021320_100%)] px-6 sm:px-10 pt-9 pb-6 text-center overflow-hidden shadow-[inset_0_0_40px_rgba(34,211,238,0.28)]">
            {/* Animated Diagonal Royal Sheen Sweep */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
              <div className="w-1/2 h-full bg-gradient-to-r from-transparent via-white/15 to-transparent animate-sheen-sweep" />
            </div>

            {/* Subtle Corner Pearls */}
            <span className="absolute top-3 left-3 w-3 h-3 rounded-full bg-gradient-to-br from-white via-cyan-100 to-teal-400 border border-amber-200 shadow-[0_0_8px_#67e8f9]" />
            <span className="absolute top-3 right-3 w-3 h-3 rounded-full bg-gradient-to-br from-white via-cyan-100 to-teal-400 border border-amber-200 shadow-[0_0_8px_#67e8f9]" />
            <span className="absolute bottom-3 left-3 w-3 h-3 rounded-full bg-gradient-to-br from-white via-cyan-100 to-teal-400 border border-amber-200 shadow-[0_0_8px_#67e8f9]" />
            <span className="absolute bottom-3 right-3 w-3 h-3 rounded-full bg-gradient-to-br from-white via-cyan-100 to-teal-400 border border-amber-200 shadow-[0_0_8px_#67e8f9]" />

            {/* Multiplier Ribbon Pill */}
            <div className="inline-flex items-center gap-2 px-4 py-1 rounded-full bg-black/45 border border-amber-300/70 shadow-inner mb-2">
              <span className="text-amber-300 text-xs">★</span>
              <span className="text-[11px] sm:text-xs font-extrabold tracking-[0.28em] text-[#fef08a] uppercase">
                {celebration.subtitle}
              </span>
              <span className="text-amber-300 text-xs">★</span>
            </div>

            {/* Royal Metallic Embossed Title */}
            <h2
              className="font-deco text-3xl sm:text-5xl font-black tracking-wide text-transparent bg-clip-text bg-gradient-to-b from-[#fffef0] via-[#ffd859] to-[#c77408] drop-shadow-[0_5px_12px_rgba(0,0,0,0.95)]"
            >
              {celebration.title}
            </h2>

            {/* Recessed Jewel Payout Medallion Box */}
            {celebration.amount > 0 && (
              <div className="mt-4 mx-auto max-w-[330px] rounded-2xl p-[2px] bg-gradient-to-r from-amber-400 via-cyan-300 to-amber-400 shadow-[0_0_25px_rgba(103,232,249,0.35)]">
                <div className="rounded-[14px] bg-gradient-to-b from-[#031929] to-[#010b14] px-5 py-2.5 shadow-inner">
                  <div className="text-3xl sm:text-4xl font-black text-white tracking-tight drop-shadow-[0_2px_10px_rgba(253,224,71,0.6)]">
                    ₹{Number(countedAmount).toLocaleString('en-IN', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </div>
                </div>
              </div>
            )}

            <div className="mt-4 text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.28em] text-cyan-200/80 animate-pulse">
              Tap anywhere to continue
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
