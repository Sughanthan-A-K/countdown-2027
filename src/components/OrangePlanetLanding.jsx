import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const REEL_SYMBOLS = ['2', '0', '7', '★', '✦', '9', '4', '1'];

/**
 * Stage 2 — Orange Planet (Terracotta Ember World) Landing Environment
 * Full-screen surface:
 *  - Upper sky: deep cosmic twilight with twinkling stars + the other 5 planets visible above
 *  - Lower ground: layered rocky orange dunes/ridges with soft drifting ember dust
 *  - Center: retro-cosmic Time Machine with 3 spinning jackpot reels, live timer & pull-down lever
 */
export default function OrangePlanetLanding({ onCompleteAndReturn }) {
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

  // Deterministic sky stars
  const skyStars = useMemo(
    () =>
      Array.from({ length: 46 }, (_, i) => ({
        id: i,
        left: `${(i * 23.7 + 4) % 96}%`,
        top: `${(i * 17.3 + 3) % 52}%`,
        size: i % 6 === 0 ? 2.4 : i % 3 === 0 ? 1.6 : 1.0,
        dur: 2.2 + (i % 5) * 0.7,
        delay: (i * 0.31) % 3,
      })),
    []
  );

  // Subtle ticking timer on the machine
  useEffect(() => {
    const id = setInterval(() => {
      setElapsedSec((s) => s + 1);
    }, 1000);
    return () => clearInterval(id);
  }, []);

  // Cleanup spin timers on unmount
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
    if (isSpinning) return;
    if (navigator.vibrate) navigator.vibrate([22, 18, 28]);

    const nextPull = pullCount + 1;
    setPullCount(nextPull);
    setLeverPulled(true);
    setIsSpinning(true);
    setIsWon(false);
    setSpinningCols([true, true, true]);
    playTick(180, 0.11, 0.06);

    // Spring lever back smoothly after brief hold
    const tLever = setTimeout(() => setLeverPulled(false), 360);
    spinTimersRef.current.push(tLever);

    // First pull lands a near-miss feel or jackpot; 2nd pull guaranteed 2-0-7 jackpot!
    const finalDigits = nextPull >= 2 ? ['2', '0', '7'] : ['2', '0', '7'];

    // Fast mechanical reel cycling
    const flickerId = setInterval(() => {
      playTick(280 + Math.random() * 140, 0.03, 0.025);
      setReels((prev) =>
        prev.map((val, idx) =>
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
          // Happy win chime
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
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.7, ease: 'easeOut' }}
      className="fixed inset-0 z-[450] overflow-hidden select-none touch-none flex flex-col items-center justify-end"
      style={{
        background:
          'linear-gradient(180deg, #06030d 0%, #1c0810 34%, #4c1709 62%, #9a3412 80%, #c2410c 100%)',
      }}
    >
      {/* Sky: Twinkling Stars + Other 5 Planets Visible Above the Horizon */}
      <div className="absolute inset-x-0 top-0 h-[62%] pointer-events-none overflow-hidden">
        {skyStars.map((s) => (
          <motion.div
            key={s.id}
            animate={{ opacity: [0.25, 1, 0.25] }}
            transition={{ duration: s.dur, delay: s.delay, repeat: Infinity, ease: 'easeInOut' }}
            style={{ left: s.left, top: s.top, width: s.size, height: s.size }}
            className="absolute rounded-full bg-amber-50"
          />
        ))}

        {/* Golden Ringed Saturn visible in upper-right sky */}
        <div className="absolute right-[8%] top-[14%] w-24 h-24 flex items-center justify-center opacity-90">
          <div
            className="absolute w-28 h-7 rounded-[50%] border-[4px] border-amber-100/35"
            style={{ transform: 'rotate(-16deg)' }}
          />
          <div
            className="relative w-12 h-12 rounded-full"
            style={{
              background: 'radial-gradient(circle at 30% 28%, #fef9c3 0%, #f59e0b 35%, #451a03 90%)',
              boxShadow: '0 0 22px rgba(251,191,36,0.35)',
            }}
          />
          <div
            className="absolute w-28 h-7 rounded-[50%] border-b-[4px] border-l-[2px] border-r-[2px] border-amber-100/50 border-t-transparent"
            style={{ transform: 'rotate(-16deg)' }}
          />
        </div>

        {/* Emerald Ocean World visible mid-right sky */}
        <div
          className="absolute right-[24%] top-[40%] w-9 h-9 rounded-full opacity-85"
          style={{
            background: 'radial-gradient(circle at 30% 28%, #a7f3d0 0%, #14b8a6 40%, #082f49 92%)',
            boxShadow: '0 0 16px rgba(45,212,191,0.35)',
          }}
        />

        {/* Amethyst Violet Ice Giant visible left sky */}
        <div
          className="absolute left-[10%] top-[28%] w-11 h-11 rounded-full opacity-85"
          style={{
            background: 'radial-gradient(circle at 28% 26%, #f5d0fe 0%, #a855f7 38%, #1e0a3c 92%)',
            boxShadow: '0 0 18px rgba(192,132,252,0.35)',
          }}
        />

        {/* Ruby Ringed Dwarf visible upper-left sky */}
        <div className="absolute left-[26%] top-[12%] w-10 h-10 flex items-center justify-center opacity-80">
          <div
            className="absolute w-11 h-2.5 rounded-[50%] border border-rose-200/50"
            style={{ transform: 'rotate(20deg)' }}
          />
          <div
            className="relative w-5 h-5 rounded-full"
            style={{ background: 'radial-gradient(circle at 32% 28%, #fecdd3 0%, #e11d48 52%, #4c0519 92%)' }}
          />
          <div
            className="absolute w-11 h-2.5 rounded-[50%] border-b border-rose-100/75 border-t-transparent"
            style={{ transform: 'rotate(20deg)' }}
          />
        </div>

        {/* Tiny Pale Blue Dot (Earth / Home) shining softly high in center sky */}
        <div
          className="absolute left-[49%] top-[16%] w-3.5 h-3.5 rounded-full opacity-95"
          style={{
            background: 'radial-gradient(circle at 30% 30%, #e0f2fe 0%, #38bdf8 55%, #0c4a6e 95%)',
            boxShadow: '0 0 14px rgba(125,211,252,0.8)',
          }}
        />
      </div>

      {/* Layered Orange Planet Rocky Surface / Dunes */}
      <svg
        viewBox="0 0 400 220"
        preserveAspectRatio="none"
        className="absolute inset-x-0 bottom-0 w-full h-[46%] pointer-events-none"
      >
        <path
          d="M0,78 Q65,42 135,68 T275,54 T400,72 L400,220 L0,220 Z"
          fill="#7c2d12"
        />
        <path
          d="M0,108 Q85,78 175,102 T335,88 T400,104 L400,220 L0,220 Z"
          fill="#9a3412"
        />
        <path
          d="M0,148 Q110,122 225,146 T400,136 L400,220 L0,220 Z"
          fill="#431407"
          opacity="0.88"
        />
        {/* Subtle crater shadows */}
        <ellipse cx="78" cy="176" rx="28" ry="7" fill="#2c0b04" opacity="0.5" />
        <ellipse cx="322" cy="166" rx="34" ry="8" fill="#2c0b04" opacity="0.45" />
      </svg>

      {/* Center Interactive Jackpot Time-Machine + Pull Lever */}
      <motion.div
        initial={{ opacity: 0, y: 40, scale: 0.92 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.75, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-20 mb-[13vh] flex items-center justify-center"
      >
        {/* Main Machine Body */}
        <div
          className="relative w-[250px] sm:w-[278px] rounded-[28px] border-2 border-amber-300/65 p-4 flex flex-col items-center shadow-[0_24px_60px_rgba(0,0,0,0.75),_0_0_40px_rgba(249,115,22,0.35)]"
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

          {/* Subtle status lamp */}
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
            {/* Base hinge socket attached to side of machine */}
            <div className="absolute left-0 top-[76px] w-4 h-12 rounded-r-lg bg-gradient-to-b from-amber-300 via-orange-500 to-amber-900 border border-amber-200/50" />

            {/* Moving lever arm pivoting downward */}
            <motion.div
              animate={{ rotate: leverPulled ? 128 : 0 }}
              transition={{ type: 'spring', stiffness: 260, damping: 16 }}
              style={{ transformOrigin: 'center bottom' }}
              className="absolute top-[12px] flex flex-col items-center"
            >
              {/* Glowing red/amber ball knob */}
              <div
                className="w-9 h-9 rounded-full border-2 border-amber-200/80 shadow-[0_0_22px_rgba(239,68,68,0.85)]"
                style={{
                  background: 'radial-gradient(circle at 32% 28%, #fecaca 0%, #ef4444 45%, #7f1d1d 92%)',
                }}
              />
              {/* Chrome shaft */}
              <div className="w-2.5 h-[62px] bg-gradient-to-r from-amber-200 via-white to-amber-500 rounded-b-sm" />
            </motion.div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
