import React, { useEffect, useMemo, useRef } from 'react';

// Shared seeded Mulberry32 PRNG so Galaxy & Planet sky stars match pixel-for-pixel
const createRng = (seed) => {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

// Lightweight shared Milky Way + 180-star DPR-capped <canvas>:
// - 1 DOM node instead of 180 animated <div> layers
// - Zero CSS filter: blur() offscreen GPU buffers (pure soft feathered gradients)
// - Auto-pauses RAF when paused prop is true or browser tab is hidden
// - Gentle ~20 FPS twinkle step (indistinguishable for 2.2-6.4s fades, huge mobile battery/FPS win!)
export default function GalaxySky({ paused = false }) {
  const canvasRef = useRef(null);

  const stars = useMemo(() => {
    const rng = createRng(20271231);
    const palette = ['#ffffff', '#e0f2fe', '#fef3c7', '#fde68a', '#ddd6fe', '#ffffff', '#ffffff'];
    const list = [];

    for (let i = 0; i < 115; i++) {
      const r = rng();
      const size = r > 0.94 ? 3.0 : r > 0.78 ? 2.1 : r > 0.45 ? 1.4 : 0.9;
      list.push({
        x: rng(),
        y: rng(),
        r: size * 0.5,
        glow: size >= 2.1,
        color: palette[Math.floor(rng() * palette.length)],
        dur: 2.2 + rng() * 4.2,
        phase: rng() * Math.PI * 2,
        minOp: 0.18 + rng() * 0.25,
        maxOp: 0.7 + rng() * 0.3,
      });
    }

    for (let i = 0; i < 65; i++) {
      const u = rng();
      const spread = (rng() + rng() + rng() - 1.5) * 18;
      const x = (u * 110 - 5 + spread * 0.5) / 100;
      const y = (18 + u * 62 + spread) / 100;
      if (x < 0 || x > 1 || y < 0 || y > 1) continue;
      const size = rng() > 0.8 ? 1.8 : 0.95;
      list.push({
        x,
        y,
        r: size * 0.5,
        glow: false,
        color: rng() > 0.45 ? '#fffbeb' : '#e0f2fe',
        dur: 3.0 + rng() * 3.5,
        phase: rng() * Math.PI * 2,
        minOp: 0.25,
        maxOp: 0.95,
      });
    }

    return list;
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return undefined;

    let width = 0;
    let height = 0;
    let rafId = 0;
    let lastDraw = 0;
    const FRAME_MS = 50; // ~20 FPS for slow organic twinkling — super cool & smooth on mobile

    const resize = () => {
      const rect = canvas.parentElement?.getBoundingClientRect();
      width = Math.max(1, Math.round(rect?.width || window.innerWidth));
      height = Math.max(1, Math.round(rect?.height || window.innerHeight));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const drawFrame = (nowSec) => {
      ctx.clearRect(0, 0, width, height);
      for (let i = 0; i < stars.length; i += 1) {
        const s = stars[i];
        const wave = 0.5 + 0.5 * Math.sin((nowSec / s.dur) * Math.PI * 2 + s.phase);
        const alpha = s.minOp + (s.maxOp - s.minOp) * wave;
        const px = s.x * width;
        const py = s.y * height;

        if (s.glow) {
          ctx.globalAlpha = alpha * 0.28;
          ctx.fillStyle = s.color;
          ctx.beginPath();
          ctx.arc(px, py, s.r * 3.4, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.globalAlpha = alpha;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(px, py, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    resize();
    drawFrame(performance.now() / 1000);

    if (paused) {
      window.addEventListener('resize', resize);
      return () => window.removeEventListener('resize', resize);
    }

    const loop = (ts) => {
      if (!document.hidden && ts - lastDraw >= FRAME_MS) {
        lastDraw = ts;
        drawFrame(ts / 1000);
      }
      rafId = requestAnimationFrame(loop);
    };

    const onVis = () => {
      if (!document.hidden) drawFrame(performance.now() / 1000);
    };

    rafId = requestAnimationFrame(loop);
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', onVis);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [stars, paused]);

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      {/* Zero-blur soft multi-stop Milky Way band (matches blur(38px) silkiness with ~50x less mobile GPU cost!) */}
      <div
        className="absolute -left-[25%] top-[10%] w-[155vw] h-[60vh] opacity-75"
        style={{
          background:
            'radial-gradient(ellipse 46% 38% at 32% 48%, rgba(56,189,248,0.18) 0%, rgba(129,140,248,0.22) 40%, transparent 78%), radial-gradient(ellipse 52% 40% at 54% 52%, rgba(251,191,36,0.22) 0%, rgba(244,114,182,0.18) 38%, rgba(99,102,241,0.18) 62%, transparent 82%), radial-gradient(ellipse 42% 34% at 78% 48%, rgba(14,165,233,0.14) 0%, rgba(99,102,241,0.16) 42%, transparent 78%)',
          transform: 'rotate(-26deg)',
        }}
      />
      {/* Soft luminous galactic core (zero filter: blur!) */}
      <div
        className="absolute left-[18%] top-[24%] w-[68vw] max-w-[520px] h-[34vh] opacity-70"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(254,243,199,0.40) 0%, rgba(245,158,11,0.20) 28%, rgba(192,132,252,0.12) 52%, transparent 76%)',
          transform: 'rotate(-26deg)',
        }}
      />
      {/* Soft feathered cosmic dust lane (zero filter: blur!) */}
      <div
        className="absolute -left-[10%] top-[34%] w-[125vw] h-[12vh] opacity-55"
        style={{
          background:
            'radial-gradient(ellipse 50% 48% at 50% 50%, rgba(2,3,12,0.82) 0%, rgba(5,4,18,0.48) 46%, transparent 78%)',
          transform: 'rotate(-26deg)',
        }}
      />
      {/* Single DPR-capped <canvas> replacing 180 animated DOM nodes */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none" />
    </div>
  );
}
