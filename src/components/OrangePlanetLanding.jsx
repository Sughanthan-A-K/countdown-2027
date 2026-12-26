import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const REEL_SYMBOLS = ['2', '0', '7', '★', '✦', '9', '4', '1'];

// Exact same seeded Mulberry32 PRNG as TimeLoopExperience so the sky stars match 100%!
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

// Atmospheric cloud bank puffs that rush outward past the camera during descent
const ENTRY_CLOUDS = [
  { id: 'ec-1', x: '22%', y: '30%', w: '95vw',  h: '55vh', color: 'rgba(234,88,12,0.88)',  delay: 0.42, rot: -12 },
  { id: 'ec-2', x: '78%', y: '26%', w: '100vw', h: '58vh', color: 'rgba(251,146,60,0.82)', delay: 0.48, rot: 14 },
  { id: 'ec-3', x: '50%', y: '52%', w: '125vw', h: '68vh', color: 'rgba(154,52,18,0.92)',  delay: 0.54, rot: -6 },
  { id: 'ec-4', x: '18%', y: '72%', w: '105vw', h: '55vh', color: 'rgba(253,186,116,0.72)', delay: 0.62, rot: 10 },
  { id: 'ec-5', x: '80%', y: '74%', w: '105vw', h: '58vh', color: 'rgba(124,45,18,0.92)',  delay: 0.68, rot: -16 },
  { id: 'ec-6', x: '50%', y: '44%', w: '140vw', h: '80vh', color: 'rgba(249,115,22,0.94)', delay: 0.78, rot: 4 },
  { id: 'ec-7', x: '34%', y: '58%', w: '115vw', h: '60vh', color: 'rgba(254,215,170,0.68)', delay: 0.90, rot: -8 },
];

// Fast rushing vertical wind & ember streaks during cloud plunge
const ENTRY_STREAKS = Array.from({ length: 24 }, (_, i) => ({
  id: i,
  left: `${4 + (i * 4.1) % 92}%`,
  height: 70 + (i % 5) * 42,
  delay: 0.45 + (i % 8) * 0.09,
  color: i % 3 === 0 ? 'rgba(254,240,138,0.8)' : i % 2 === 0 ? 'rgba(253,186,116,0.75)' : 'rgba(251,146,60,0.7)',
}));

// Slow ambient ember specks rising softly across the rocky orange surface after touchdown
const AMBIENT_EMBERS = Array.from({ length: 18 }, (_, i) => ({
  id: i,
  left: `${6 + ((i * 19.3) % 88)}%`,
  bottom: `${8 + ((i * 13.7) % 34)}%`,
  size: i % 4 === 0 ? 3.5 : i % 2 === 0 ? 2.4 : 1.6,
  dur: 4.5 + (i % 5) * 1.4,
  delay: (i * 0.45) % 4,
}));

/**
 * Stage 2 — Orange Planet (Terracotta Ember World) Cinematic Descent & Surface Landing
 *  1) Approach (0.0–0.65s): Galaxy zooms straight into the giant Orange planet.
 *  2) Cloud Plunge (0.45–1.95s): Thick swirling orange clouds, wind streaks & fiery embers rush past!
 *  3) Touchdown (1.75–2.55s): Clouds part upward revealing the rocky orange surface, exact Milky Way
 *     galaxy + exact 5 other planets in the sky, and the interactive lever jackpot Time Machine!
 */
export default function OrangePlanetLanding({ onCompleteAndReturn }) {
  const [landed, setLanded] = useState(false);
  const [showEntryFx, setShowEntryFx] = useState(true);

  const [leverPulled, setLeverPulled] = useState(false);
  const [isSpinning, setIsSpinning] = useState(false);
  const [reels, setReels] = useState(['0', '0', '0']);
  const [spinningCols, setSpinningCols] = useState([false, false, false]);
  const [pullCount, setPullCount] = useState(0);
  const [isWon, setIsWon] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);

  const leverDragStartRef = useRef(null);
  const audioCtxRef = useRef(null);
  const spinTimersRef = useRef([]);

  // Exact same 180 Mulberry32 organic stars + Milky Way dust stars as TimeLoopExperience!
  const skyStars = useMemo(() => {
    const rng = createRng(20271231);
    const palette = ['#ffffff', '#e0f2fe', '#fef3c7', '#fde68a', '#ddd6fe', '#ffffff', '#ffffff'];
    const list = [];

    for (let i = 0; i < 115; i++) {
      const r = rng();
      const size = r > 0.94 ? 3.0 : r > 0.78 ? 2.1 : r > 0.45 ? 1.4 : 0.9;
      list.push({
        id: `sky-${i}`,
        left: `${(rng() * 100).toFixed(2)}%`,
        top: `${(rng() * 100).toFixed(2)}%`,
        size,
        color: palette[Math.floor(rng() * palette.length)],
        dur: 2.2 + rng() * 4.2,
        delay: rng() * 4.0,
        minOp: 0.18 + rng() * 0.25,
        maxOp: 0.7 + rng() * 0.3,
      });
    }

    for (let i = 0; i < 65; i++) {
      const u = rng();
      const spread = (rng() + rng() + rng() - 1.5) * 18;
      const x = u * 110 - 5 + spread * 0.5;
      const y = 18 + u * 62 + spread;
      if (x < 0 || x > 100 || y < 0 || y > 100) continue;
      list.push({
        id: `mw-${i}`,
        left: `${x.toFixed(2)}%`,
        top: `${y.toFixed(2)}%`,
        size: rng() > 0.8 ? 1.8 : 0.95,
        color: rng() > 0.45 ? '#fffbeb' : '#e0f2fe',
        dur: 3.0 + rng() * 3.5,
        delay: rng() * 3.5,
        minOp: 0.25,
        maxOp: 0.95,
      });
    }

    return list;
  }, []);

  // Soft atmospheric entry wind-whoosh audio
  const playDescentWhoosh = () => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtxRef.current) audioCtxRef.current = new AudioCtx();
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});

      const now = ctx.currentTime;
      const dur = 1.9;
      const bufSize = Math.floor(ctx.sampleRate * dur);
      const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource();
      src.buffer = buf;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(140, now);
      filter.frequency.exponentialRampToValueAtTime(780, now + dur * 0.45);
      filter.frequency.exponentialRampToValueAtTime(120, now + dur);
      filter.Q.setValueAtTime(1.1, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.1, now + dur * 0.35);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
    } catch (_) {}
  };

  // Orchestrate the 3-beat atmospheric descent -> surface touchdown
  useEffect(() => {
    const tWhoosh = setTimeout(() => playDescentWhoosh(), 350);
    // Right inside the thickest orange cloud veil, swap to the full landed world underneath!
    const tReveal = setTimeout(() => {
      setLanded(true);
      if (navigator.vibrate) navigator.vibrate([18, 25]);
    }, 1350);
    // Cleanly unmount entry cloud FX after they part completely away
    const tCleanup = setTimeout(() => setShowEntryFx(false), 2650);

    return () => {
      clearTimeout(tWhoosh);
      clearTimeout(tReveal);
      clearTimeout(tCleanup);
    };
  }, []);

  // Ticking timer starts once landed
  useEffect(() => {
    if (!landed) return;
    const id = setInterval(() => {
      setElapsedSec((s) => s + 1);
    }, 1000);
    return () => clearInterval(id);
  }, [landed]);

  useEffect(() => {
    return () => {
      spinTimersRef.current.forEach(clearTimeout);
      spinTimersRef.current = [];
    };
  }, []);

  const formatTimer = (sec) => {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  const playTick = (freq = 220, dur = 0.04, vol = 0.04) => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtxRef.current) audioCtxRef.current = new AudioCtx();
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.55, now + dur);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.01);
    } catch (_) {}
  };

  const triggerPull = () => {
    if (isSpinning || !landed) return;
    if (navigator.vibrate) navigator.vibrate([22, 18, 28]);

    const nextPull = pullCount + 1;
    setPullCount(nextPull);
    setLeverPulled(true);
    setIsSpinning(true);
    setIsWon(false);
    setSpinningCols([true, true, true]);
    playTick(180, 0.11, 0.06);

    const tLever = setTimeout(() => setLeverPulled(false), 360);
    spinTimersRef.current.push(tLever);

    const finalDigits = ['2', '0', '7'];

    const flickerId = setInterval(() => {
      playTick(280 + Math.random() * 140, 0.03, 0.025);
      setReels((prev) =>
        prev.map((val) =>
          Math.random() > 0.15
            ? REEL_SYMBOLS[Math.floor(Math.random() * REEL_SYMBOLS.length)]
            : val
        )
      );
    }, 85);

    const stopCol = (colIdx, delayMs) => {
      const t = setTimeout(() => {
        playTick(360 + colIdx * 90, 0.09, 0.065);
        setSpinningCols((prev) => prev.map((v, i) => (i === colIdx ? false : v)));
        setReels((prev) => prev.map((v, i) => (i === colIdx ? finalDigits[colIdx] : v)));

        if (colIdx === 2) {
          clearInterval(flickerId);
          setIsSpinning(false);
          setIsWon(true);
          if (navigator.vibrate) navigator.vibrate([30, 40, 60]);
          setTimeout(() => playTick(523.25, 0.25, 0.06), 60);
          setTimeout(() => playTick(659.25, 0.28, 0.06), 160);
          setTimeout(() => playTick(783.99, 0.45, 0.07), 260);
        }
      }, delayMs);
      spinTimersRef.current.push(t);
    };

    stopCol(0, 950);
    stopCol(1, 1550);
    stopCol(2, 2200);
  };

  const handleLeverPointerDown = (e) => {
    e.stopPropagation();
    leverDragStartRef.current = e.clientY;
  };

  const handleLeverPointerMove = (e) => {
    if (leverDragStartRef.current === null) return;
    if (e.clientY - leverDragStartRef.current > 24) {
      leverDragStartRef.current = null;
      triggerPull();
    }
  };

  const handleLeverPointerUp = (e) => {
    e.stopPropagation();
    if (leverDragStartRef.current !== null) {
      leverDragStartRef.current = null;
      triggerPull();
    }
  };

  return (
    <div className="fixed inset-0 z-[450] overflow-hidden select-none touch-none pointer-events-auto">
      <style>{`
        @keyframes op-twinkle {
          0%, 100% { opacity: var(--tl-min, 0.25); }
          50% { opacity: var(--tl-max, 0.95); }
        }
        @keyframes op-ember {
          0% { transform: translateY(0px) translateX(0px); opacity: 0; }
          25% { opacity: 0.85; }
          100% { transform: translateY(-95px) translateX(18px); opacity: 0; }
        }
      `}</style>

      {/* LANDED WORLD (revealed seamlessly underneath the parting orange clouds!) */}
      <motion.div
        initial={false}
        animate={{
          opacity: landed ? 1 : 0,
          y: landed ? [18, -4, 0] : 22,
          scale: landed ? 1 : 1.05,
        }}
        transition={{
          opacity: { duration: 0.55, ease: 'easeOut' },
          y: { duration: 0.9, times: [0, 0.72, 1], ease: [0.22, 1, 0.36, 1] },
          scale: { duration: 1.0, ease: [0.22, 1, 0.36, 1] },
        }}
        className="absolute inset-0 flex flex-col items-center justify-end overflow-hidden"
        style={{
          willChange: 'transform, opacity',
          background:
            'radial-gradient(ellipse at 52% 48%, rgba(30,27,75,0.65) 0%, rgba(7,10,28,0.96) 55%, #010208 100%)',
        }}
      >
        {/* EXACT MILKY WAY GALAXY & EXACT 5 OTHER PLANETS IN THE SKY (Orange omitted because you're standing on it!) */}
        <div
          className="absolute inset-0 pointer-events-none overflow-hidden"
          style={{ contain: 'layout style paint' }}
        >
          {/* Exact Milky Way Diagonal Ribbon */}
          <div
            className="absolute -left-[25%] top-[16%] w-[155vw] h-[48vh] opacity-75"
            style={{
              background:
                'linear-gradient(90deg, transparent 0%, rgba(56,189,248,0.16) 14%, rgba(129,140,248,0.28) 32%, rgba(251,191,36,0.28) 48%, rgba(244,114,182,0.26) 58%, rgba(99,102,241,0.25) 74%, rgba(14,165,233,0.14) 88%, transparent 100%)',
              filter: 'blur(38px)',
              transform: 'rotate(-26deg) translateZ(0)',
            }}
          />
          {/* Exact Warm Golden Galactic Core Bulge */}
          <div
            className="absolute left-[22%] top-[28%] w-[58vw] max-w-[440px] h-[28vh] opacity-65"
            style={{
              background:
                'radial-gradient(ellipse at center, rgba(254,243,199,0.42) 0%, rgba(245,158,11,0.22) 30%, rgba(192,132,252,0.16) 58%, transparent 82%)',
              filter: 'blur(30px)',
              transform: 'rotate(-26deg) translateZ(0)',
            }}
          />
          {/* Exact Dark Cosmic Dust Lane */}
          <div
            className="absolute -left-[10%] top-[36%] w-[125vw] h-[8vh] opacity-55"
            style={{
              background:
                'linear-gradient(90deg, transparent 5%, rgba(2,3,12,0.85) 30%, rgba(5,4,18,0.9) 52%, rgba(2,3,12,0.8) 76%, transparent 95%)',
              filter: 'blur(14px)',
              transform: 'rotate(-26deg) translateZ(0)',
            }}
          />

          {/* Exact 180 Mulberry32 Organic Twinkling Stars */}
          {skyStars.map((s) => (
            <div
              key={s.id}
              style={{
                left: s.left,
                top: s.top,
                width: s.size,
                height: s.size,
                backgroundColor: s.color,
                boxShadow: s.size >= 2.1 ? `0 0 ${s.size * 3}px ${s.color}` : undefined,
                '--tl-min': s.minOp,
                '--tl-max': s.maxOp,
                animation: `op-twinkle ${s.dur}s ease-in-out ${s.delay}s infinite`,
                willChange: 'opacity',
              }}
              className="absolute rounded-full"
            />
          ))}

          {/* Exact Planet 6: Ultra-Far Pale Blue Dot (Earth / Home) */}
          <motion.div
            animate={{ x: [0, 3, 0], y: [0, -2, 0] }}
            transition={{ duration: 40, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute left-[46%] top-[16%] w-[18px] h-[18px] rounded-full opacity-90"
            style={{
              willChange: 'transform',
              background: 'radial-gradient(circle at 30% 30%, #e0f2fe 0%, #38bdf8 48%, #0c4a6e 88%, #020617 100%)',
              boxShadow: '0 0 12px rgba(125,211,252,0.55)',
            }}
          />

          {/* Exact Planet 5: Far Ruby-Gold Ringed Dwarf (3-layer wrap!) */}
          <motion.div
            animate={{ x: [0, 5, 0], y: [0, -4, 0], rotate: [12, 16, 12] }}
            transition={{ duration: 34, repeat: Infinity, ease: 'easeInOut' }}
            style={{ willChange: 'transform' }}
            className="absolute left-[11%] top-[12%] w-[72px] h-[58px] flex items-center justify-center opacity-92"
          >
            <div
              className="absolute z-0 w-[68px] h-[16px] rounded-[50%] border-[2.5px] border-rose-200/45"
              style={{ transform: 'rotate(20deg)', boxShadow: '0 0 8px rgba(251,113,133,0.3)' }}
            />
            <div
              className="relative z-10 w-[30px] h-[30px] rounded-full"
              style={{
                background: 'radial-gradient(circle at 32% 28%, #fecdd3 0%, #e11d48 45%, #4c0519 88%)',
                boxShadow: '0 0 16px rgba(244,63,94,0.38), inset -5px -6px 10px rgba(0,0,0,0.75)',
              }}
            />
            <div
              className="absolute z-20 w-[68px] h-[16px] rounded-[50%] border-b-[2.5px] border-l-[2px] border-r-[2px] border-rose-100/75 border-t-transparent"
              style={{ transform: 'rotate(20deg)', filter: 'drop-shadow(0 0 4px rgba(251,113,133,0.4))' }}
            />
          </motion.div>

          {/* Exact Planet 3: Vivid Amethyst-Violet Ice Giant */}
          <motion.div
            animate={{ x: [0, 11, 0], y: [0, -8, 0] }}
            transition={{ duration: 26, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute left-[6%] sm:left-[12%] top-[36%] w-[68px] sm:w-[82px] h-[68px] sm:h-[82px] rounded-full overflow-hidden"
            style={{
              willChange: 'transform',
              background: 'radial-gradient(circle at 28% 26%, #f5d0fe 0%, #a855f7 32%, #4c1d95 68%, #0f0722 95%)',
              boxShadow: '0 0 28px rgba(192,132,252,0.42), inset -12px -12px 22px rgba(0,0,0,0.82)',
            }}
          >
            <div className="absolute inset-x-[-10%] top-[36%] h-3 bg-fuchsia-200/20 blur-[2.5px] rotate-[10deg]" />
            <div className="absolute inset-x-[-10%] top-[62%] h-2.5 bg-purple-100/18 blur-[2px] rotate-[10deg]" />
          </motion.div>

          {/* Exact Planet 2: Radiant Emerald-Turquoise & Azure Ocean World (lifted slightly above orange horizon!) */}
          <motion.div
            animate={{ x: [0, -10, 0], y: [0, 11, 0] }}
            transition={{ duration: 24, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute right-[8%] sm:right-[14%] top-[48%] w-[68px] sm:w-[84px] h-[68px] sm:h-[84px] rounded-full overflow-hidden"
            style={{
              willChange: 'transform',
              background: 'radial-gradient(circle at 30% 28%, #a7f3d0 0%, #14b8a6 30%, #0369a1 64%, #082f49 92%)',
              boxShadow: '0 0 34px rgba(45,212,191,0.45), inset -14px -15px 26px rgba(0,0,0,0.80)',
            }}
          >
            <div className="absolute left-[14%] top-[24%] w-10 h-3 rounded-full bg-white/30 blur-[2.5px] -rotate-[12deg]" />
            <div className="absolute right-[10%] top-[54%] w-12 h-3.5 rounded-full bg-cyan-100/25 blur-[3px] rotate-[8deg]" />
          </motion.div>

          {/* Exact Planet 1: Golden Honey Saturn-Style Double-Ringed Gas Giant */}
          <motion.div
            animate={{ x: [-10, 14, -10], y: [-7, 9, -7], rotate: [-15, -10, -15] }}
            transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
            style={{ willChange: 'transform' }}
            className="absolute right-[-4%] sm:right-[6%] top-[9%] sm:top-[11%] w-[210px] sm:w-[255px] h-[210px] sm:h-[255px] flex items-center justify-center"
          >
            <div
              className="absolute w-[250px] sm:w-[310px] h-[62px] sm:h-[76px] rounded-[50%] border-[10px] border-amber-100/32"
              style={{ transform: 'rotate(-16deg)', boxShadow: '0 0 24px rgba(251,191,36,0.22)' }}
            />
            <div
              className="absolute w-[215px] sm:w-[266px] h-[48px] sm:h-[58px] rounded-[50%] border-[4px] border-orange-200/30"
              style={{ transform: 'rotate(-16deg)' }}
            />
            <div
              className="relative w-[124px] sm:w-[154px] h-[124px] sm:h-[154px] rounded-full overflow-hidden"
              style={{
                background:
                  'radial-gradient(circle at 28% 26%, #fef9c3 0%, #f59e0b 28%, #b45309 58%, #451a03 86%, #120602 100%)',
                boxShadow:
                  '0 0 46px rgba(251,191,36,0.38), inset -20px -22px 36px rgba(0,0,0,0.82), inset 8px 6px 20px rgba(254,249,199,0.5)',
              }}
            >
              <div className="absolute inset-x-[-20%] top-[24%] h-4 bg-amber-100/24 blur-[2px] -rotate-[7deg]" />
              <div className="absolute inset-x-[-20%] top-[46%] h-6 bg-orange-950/32 blur-[3px] -rotate-[7deg]" />
              <div className="absolute inset-x-[-20%] top-[68%] h-3.5 bg-yellow-100/20 blur-[2px] -rotate-[7deg]" />
            </div>
            <div
              className="absolute w-[250px] sm:w-[310px] h-[62px] sm:h-[76px] rounded-[50%] border-b-[11px] border-l-[6px] border-r-[6px] border-amber-100/48 border-t-transparent"
              style={{ transform: 'rotate(-16deg)' }}
            />
          </motion.div>

          {/* Soft Warm Orange Atmospheric Horizon Haze blending sky into planet ground */}
          <div
            className="absolute inset-x-0 bottom-[26%] h-[28%]"
            style={{
              background:
                'linear-gradient(180deg, rgba(234,88,12,0) 0%, rgba(194,65,12,0.28) 52%, rgba(234,88,12,0.58) 100%)',
            }}
          />
        </div>

        {/* Layered Orange Planet Rocky Surface / Dunes */}
        <svg
          viewBox="0 0 400 220"
          preserveAspectRatio="none"
          className="absolute inset-x-0 bottom-0 w-full h-[38%] pointer-events-none z-10"
        >
          <path d="M0,74 Q65,40 135,66 T275,52 T400,70 L400,220 L0,220 Z" fill="#7c2d12" />
          <path d="M0,106 Q85,76 175,100 T335,86 T400,102 L400,220 L0,220 Z" fill="#9a3412" />
          <path d="M0,146 Q110,120 225,144 T400,134 L400,220 L0,220 Z" fill="#431407" opacity="0.9" />
          <ellipse cx="78" cy="176" rx="28" ry="7" fill="#2c0b04" opacity="0.52" />
          <ellipse cx="322" cy="166" rx="34" ry="8" fill="#2c0b04" opacity="0.48" />
        </svg>

        {/* Slow Rising Ambient Terracotta Ember Specks */}
        <div className="absolute inset-0 pointer-events-none z-10 overflow-hidden">
          {AMBIENT_EMBERS.map((e) => (
            <div
              key={e.id}
              style={{
                left: e.left,
                bottom: e.bottom,
                width: e.size,
                height: e.size,
                backgroundColor: '#fdba74',
                boxShadow: '0 0 6px #f97316',
                animation: `op-ember ${e.dur}s ease-out ${e.delay}s infinite`,
                willChange: 'transform, opacity',
              }}
              className="absolute rounded-full"
            />
          ))}
        </div>

        {/* Center Interactive Jackpot Time-Machine + Pull Lever */}
        <motion.div
          initial={false}
          animate={{
            opacity: landed ? 1 : 0,
            y: landed ? 0 : 48,
            scale: landed ? 1 : 0.9,
          }}
          transition={{ duration: 0.85, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-20 mb-[11vh] flex items-center justify-center"
        >
          <div
            className="relative w-[248px] sm:w-[276px] rounded-[28px] border-2 border-amber-300/65 p-4 flex flex-col items-center shadow-[0_24px_60px_rgba(0,0,0,0.75),_0_0_40px_rgba(249,115,22,0.35)]"
            style={{
              background: 'linear-gradient(180deg, #3b1309 0%, #240b05 55%, #160602 100%)',
            }}
          >
            {/* Top Timer Display */}
            <div className="w-full px-4 py-2 rounded-2xl bg-black/75 border border-orange-400/50 flex items-center justify-between mb-3.5">
              <span className="text-[10px] font-bold tracking-[0.22em] uppercase text-amber-300/80">
                Time Core
              </span>
              <span className="font-mono text-sm font-black tracking-widest text-amber-200">
                {formatTimer(elapsedSec)}
              </span>
            </div>

            {/* 3 Spinning Jackpot Reels */}
            <div className="w-full grid grid-cols-3 gap-2.5 p-2.5 rounded-2xl bg-black/80 border border-amber-400/40 shadow-inner">
              {reels.map((sym, idx) => (
                <div
                  key={idx}
                  className={`relative h-[86px] rounded-xl border flex items-center justify-center overflow-hidden transition-all ${
                    isWon
                      ? 'border-amber-300 bg-gradient-to-b from-amber-900/50 via-orange-950/80 to-black shadow-[0_0_18px_rgba(251,191,36,0.55)]'
                      : 'border-orange-500/40 bg-gradient-to-b from-neutral-900 via-black to-neutral-900'
                  }`}
                >
                  <motion.span
                    animate={
                      spinningCols[idx]
                        ? { y: [-24, 24, -24], opacity: [0.6, 1, 0.6] }
                        : { y: 0, opacity: 1 }
                    }
                    transition={
                      spinningCols[idx]
                        ? { duration: 0.16, repeat: Infinity, ease: 'linear' }
                        : { type: 'spring', stiffness: 320, damping: 18 }
                    }
                    className={`text-4xl font-black tracking-tight select-none ${
                      isWon ? 'text-amber-200 drop-shadow-[0_0_12px_rgba(251,191,36,0.8)]' : 'text-orange-100'
                    }`}
                  >
                    {sym}
                  </motion.span>
                </div>
              ))}
            </div>

            {/* Subtle status lamp / Continue button */}
            <div className="mt-3.5 h-6 flex items-center justify-center">
              <AnimatePresence mode="wait">
                {isWon ? (
                  <motion.button
                    key="won-next"
                    type="button"
                    initial={{ opacity: 0, scale: 0.85 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={onCompleteAndReturn}
                    className="px-5 py-1.5 rounded-full bg-amber-400/20 hover:bg-amber-400/35 border border-amber-300 text-amber-100 text-[11px] font-black tracking-[0.22em] uppercase cursor-pointer shadow-[0_0_20px_rgba(251,191,36,0.5)] active:scale-95 transition"
                  >
                    Continue
                  </motion.button>
                ) : (
                  <motion.span
                    key="pull-hint"
                    animate={{ opacity: isSpinning ? 0.5 : [0.45, 0.95, 0.45] }}
                    transition={{ duration: 1.8, repeat: Infinity }}
                    className="text-[10px] font-bold tracking-[0.28em] uppercase text-amber-200/75"
                  >
                    {isSpinning ? 'Spinning…' : 'Pull Lever'}
                  </motion.span>
                )}
              </AnimatePresence>
            </div>

            {/* Interactive Right-Side Jackpot Pull Lever (tap OR drag DOWN!) */}
            <div
              onPointerDown={handleLeverPointerDown}
              onPointerMove={handleLeverPointerMove}
              onPointerUp={handleLeverPointerUp}
              onPointerCancel={() => { leverDragStartRef.current = null; }}
              className="absolute -right-[42px] top-[34px] w-[48px] h-[145px] flex flex-col items-center cursor-pointer"
              role="button"
              aria-label="Pull Time Machine Lever"
            >
              <div className="absolute left-0 top-[76px] w-4 h-12 rounded-r-lg bg-gradient-to-b from-amber-300 via-orange-500 to-amber-900 border border-amber-200/50" />
              <motion.div
                animate={{ rotate: leverPulled ? 128 : 0 }}
                transition={{ type: 'spring', stiffness: 260, damping: 16 }}
                style={{ transformOrigin: 'center bottom' }}
                className="absolute top-[12px] flex flex-col items-center"
              >
                <div
                  className="w-9 h-9 rounded-full border-2 border-amber-200/80 shadow-[0_0_22px_rgba(239,68,68,0.85)]"
                  style={{
                    background: 'radial-gradient(circle at 32% 28%, #fecaca 0%, #ef4444 45%, #7f1d1d 92%)',
                  }}
                />
                <div className="w-2.5 h-[62px] bg-gradient-to-r from-amber-200 via-white to-amber-500 rounded-b-sm" />
              </motion.div>
            </div>
          </div>
        </motion.div>
      </motion.div>

      {/* ATMOSPHERIC ENTRY CLOUD PLUNGE FX (rushing orange clouds + vertical wind/ember streaks!) */}
      {showEntryFx && (
        <div className="absolute inset-0 pointer-events-none z-50 overflow-hidden">
          {/* Warm fiery orange atmospheric veil peaking mid-plunge */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 0.92, 0.98, 0] }}
            transition={{ duration: 2.35, times: [0, 0.36, 0.56, 1], ease: 'easeInOut' }}
            style={{
              background:
                'radial-gradient(circle at 50% 50%, #fb923c 0%, #c2410c 48%, #431407 90%)',
            }}
            className="absolute inset-0"
          />

          {/* Thick swirling orange cloud banks rushing past & parting outward around the camera */}
          {ENTRY_CLOUDS.map((cl) => (
            <motion.div
              key={cl.id}
              initial={{ opacity: 0, scale: 0.35, y: 120 }}
              animate={{
                opacity: [0, 0.92, 0.85, 0],
                scale: [0.35, 1.35, 2.2, 2.85],
                y: [120, 0, -140, -260],
              }}
              transition={{
                duration: 1.75,
                delay: cl.delay,
                times: [0, 0.35, 0.65, 1],
                ease: [0.22, 0.85, 0.32, 1],
              }}
              style={{
                left: cl.x,
                top: cl.y,
                width: cl.w,
                height: cl.h,
                marginLeft: `calc(-${cl.w} / 2)`,
                marginTop: `calc(-${cl.h} / 2)`,
                background: `radial-gradient(ellipse at center, ${cl.color} 0%, rgba(194,65,12,0.5) 42%, rgba(67,20,7,0) 76%)`,
                transform: `rotate(${cl.rot}deg)`,
                willChange: 'transform, opacity',
              }}
              className="absolute rounded-full"
            />
          ))}

          {/* High-speed vertical atmospheric wind & ember streaks whipping upward */}
          {ENTRY_STREAKS.map((st) => (
            <motion.div
              key={st.id}
              initial={{ y: '110vh', opacity: 0 }}
              animate={{ y: '-35vh', opacity: [0, 0.95, 0.9, 0] }}
              transition={{
                duration: 0.72,
                delay: st.delay,
                ease: 'easeIn',
              }}
              style={{
                left: st.left,
                height: st.height,
                width: st.id % 3 === 0 ? 2.8 : 1.6,
                background: `linear-gradient(180deg, transparent 0%, ${st.color} 55%, transparent 100%)`,
                willChange: 'transform, opacity',
              }}
              className="absolute rounded-full"
            />
          ))}
        </div>
      )}
    </div>
  );
}
