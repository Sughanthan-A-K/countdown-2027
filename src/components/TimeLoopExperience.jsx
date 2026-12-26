import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { RotateCcw, X, Sparkles } from 'lucide-react';

// Timeline stamps accelerating backwards from Dec 31, 2026 -> 13.8 Billion Years Ago!
const REWIND_STAMPS = [
  { label: 'DEC 31, 2026', sub: '1 Day to 2027' },
  { label: 'DEC 30, 2026', sub: '2 Days Left' },
  { label: 'DEC 29, 2026', sub: '3 Days Left' },
  { label: 'DEC 25, 2026', sub: 'Christmas' },
  { label: 'DEC 17, 2026', sub: 'Doomsday' },
  { label: 'NOV 8, 2026',  sub: 'Diwali' },
  { label: 'OCT 14, 2026', sub: 'Birthday' },
  { label: 'SEP 23, 2026', sub: '100 Days Left' },
  { label: 'JAN 1, 2026',  sub: 'The Beginning' },
  { label: 'DEC 31, 1999', sub: 'Millennium Eve' },
  { label: 'YEAR 1800',    sub: 'Centuries Ago' },
  { label: 'YEAR 1200',    sub: 'Middle Ages' },
  { label: '2000 BC',      sub: 'Ancient Era' },
  { label: '65M YEARS AGO', sub: 'Age of Giants' },
  { label: '4.5B YEARS AGO', sub: 'Earth Forming' },
  { label: '13.8B YEARS AGO', sub: 'Origin of Time' },
];

// Shuffled floating letters spelling "FIND" in the Galaxy Era
const FIND_LETTERS = [
  { id: 'f', char: 'F', slot: 0, left: '16%', top: '26%', driftX: 10, driftY: -12, delay: 0.0 },
  { id: 'i', char: 'I', slot: 1, left: '78%', top: '63%', driftX: -12, driftY: 10, delay: 0.4 },
  { id: 'n', char: 'N', slot: 2, left: '74%', top: '22%', driftX: -9, driftY: 14, delay: 0.2 },
  { id: 'd', char: 'D', slot: 3, left: '18%', top: '67%', driftX: 12, driftY: -9, delay: 0.6 },
];

const TARGET_WORD = ['F', 'I', 'N', 'D'];

export default function TimeLoopExperience({ active, onClose }) {
  const [stage, setStage] = useState('rewind'); // 'rewind' | 'blackout' | 'cosmic'
  const [stampIdx, setStampIdx] = useState(0);
  const [collectedIds, setCollectedIds] = useState([]);
  const [flickerDim, setFlickerDim] = useState(false);
  const [runKey, setRunKey] = useState(0);
  const audioCtxRef = useRef(null);

  const isComplete = collectedIds.length === FIND_LETTERS.length;

  // Deterministic lightweight starfield (zero flicker/recompute)
  const stars = useMemo(
    () =>
      Array.from({ length: 54 }, (_, i) => ({
        id: i,
        left: `${(i * 19.7 + 7) % 98}%`,
        top: `${(i * 31.3 + 5) % 96}%`,
        size: i % 6 === 0 ? 2.6 : i % 3 === 0 ? 1.8 : 1.2,
        dur: 2.2 + (i % 5) * 0.85,
        delay: (i * 0.27) % 3,
      })),
    []
  );

  // Subtle crystalline Web Audio chime on letter pickup & completion
  const playChime = (freq = 587.33, isFinal = false) => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtxRef.current) audioCtxRef.current = new AudioCtx();
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      const now = ctx.currentTime;
      const notes = isFinal ? [523.25, 659.25, 783.99, 1046.5] : [freq, freq * 1.5];
      notes.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        const t = now + idx * (isFinal ? 0.09 : 0.04);
        osc.frequency.setValueAtTime(f, t);
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.exponentialRampToValueAtTime(isFinal ? 0.065 : 0.05, t + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + (isFinal ? 0.9 : 0.45));
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + (isFinal ? 0.95 : 0.5));
      });
    } catch (_) {}
  };

  // Drive Rewind -> Blackout -> Cosmic Era sequence
  useEffect(() => {
    if (!active) return;

    setStage('rewind');
    setStampIdx(0);
    setCollectedIds([]);
    setFlickerDim(false);

    let cancelled = false;
    const timers = [];
    const schedule = (ms, fn) => {
      const t = setTimeout(() => {
        if (!cancelled) fn();
      }, ms);
      timers.push(t);
    };

    // Accelerating reverse timeline stamps (Dec 31 -> 13.8B Years Ago)
    let elapsed = 0;
    for (let i = 1; i < REWIND_STAMPS.length; i++) {
      const stepMs = Math.max(130, 390 - i * 18);
      elapsed += stepMs;
      schedule(elapsed, () => setStampIdx(i));
    }

    // Plunge into eerie pure blackout screen
    schedule(elapsed + 650, () => setStage('blackout'));
    // Fade in dimly flickering Cosmic / Galaxy Era
    schedule(elapsed + 1800, () => setStage('cosmic'));

    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
    };
  }, [active, runKey]);

  // Eerie dim off/on flicker effect on the trapped cosmic card
  useEffect(() => {
    if (!active || stage !== 'cosmic' || isComplete) {
      setFlickerDim(false);
      return;
    }
    let alive = true;
    let t = null;
    const pulse = () => {
      if (!alive) return;
      const shouldDim = Math.random() < 0.42;
      setFlickerDim(shouldDim);
      t = setTimeout(pulse, shouldDim ? 140 + Math.random() * 240 : 420 + Math.random() * 900);
    };
    t = setTimeout(pulse, 500);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [active, stage, isComplete]);

  const handleCollectLetter = (letter) => {
    if (collectedIds.includes(letter.id)) return;
    const next = [...collectedIds, letter.id];
    setCollectedIds(next);
    if (navigator.vibrate) navigator.vibrate(25);
    const freqMap = { f: 523.25, i: 587.33, n: 659.25, d: 783.99 };
    if (next.length === FIND_LETTERS.length) {
      playChime(783.99, true);
    } else {
      playChime(freqMap[letter.id] || 600, false);
    }
  };

  if (!active) return null;

  const currentStamp = REWIND_STAMPS[Math.min(stampIdx, REWIND_STAMPS.length - 1)];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.35 }}
      className="fixed inset-0 z-[400] overflow-hidden select-none touch-none flex flex-col items-center justify-center"
      style={{
        background:
          stage === 'blackout'
            ? '#000000'
            : stage === 'rewind'
              ? 'radial-gradient(circle at 50% 50%, #102a2a 0%, #050d12 52%, #000000 100%)'
              : 'radial-gradient(circle at 50% 42%, #1a1040 0%, #090e26 42%, #02040a 78%, #000000 100%)',
        transition: 'background 1.1s ease-in-out',
      }}
    >
      {/* Top Dev Controls (Exit & Replay) */}
      <div className="fixed top-5 right-5 z-[430] flex items-center gap-2">
        {stage === 'cosmic' && (
          <button
            type="button"
            onClick={() => setRunKey((k) => k + 1)}
            title="Replay Time Loop"
            className="p-2.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-cyan-200 backdrop-blur-md cursor-pointer transition"
          >
            <RotateCcw size={16} />
          </button>
        )}
        <button
          type="button"
          onClick={onClose}
          title="Exit to Dec 31"
          className="flex items-center gap-1.5 px-3 py-2 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-white/85 text-[11px] font-bold backdrop-blur-md cursor-pointer transition"
        >
          <X size={14} />
          <span>Exit Loop</span>
        </button>
      </div>

      {/* Starfield (visible in Rewind lightly & vivid in Cosmic Era) */}
      {stage !== 'blackout' && (
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            opacity: stage === 'cosmic' ? 0.92 : 0.35,
            transition: 'opacity 1.2s ease-in-out',
          }}
        >
          {stars.map((s) => (
            <motion.div
              key={s.id}
              animate={{ opacity: [0.25, 1, 0.25] }}
              transition={{ duration: s.dur, delay: s.delay, repeat: Infinity, ease: 'easeInOut' }}
              style={{ left: s.left, top: s.top, width: s.size, height: s.size }}
              className="absolute rounded-full bg-white shadow-[0_0_5px_rgba(165,243,252,0.7)]"
            />
          ))}
        </div>
      )}

      {/* Reverse-spinning Time Clock / Vortex Rings */}
      {stage !== 'blackout' && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none overflow-hidden">
          <motion.svg
            viewBox="0 0 360 360"
            animate={{ rotate: stage === 'rewind' ? -360 : -360 }}
            transition={{
              duration: stage === 'rewind' ? 4.5 : 42,
              repeat: Infinity,
              ease: 'linear',
            }}
            className="w-[92vw] max-w-[520px] h-auto opacity-30"
          >
            <circle cx="180" cy="180" r="168" fill="none" stroke="rgba(52,211,153,0.45)" strokeWidth="1" strokeDasharray="4 10" />
            <circle cx="180" cy="180" r="138" fill="none" stroke="rgba(56,189,248,0.4)" strokeWidth="1.2" strokeDasharray="18 8 4 8" />
            <circle cx="180" cy="180" r="108" fill="none" stroke="rgba(167,139,250,0.45)" strokeWidth="0.9" strokeDasharray="2 7" />
            {/* 12 subtle clock dial ticks */}
            {Array.from({ length: 12 }, (_, i) => {
              const a = (i * 30 * Math.PI) / 180;
              const x1 = 180 + Math.cos(a) * 150;
              const y1 = 180 + Math.sin(a) * 150;
              const x2 = 180 + Math.cos(a) * 164;
              const y2 = 180 + Math.sin(a) * 164;
              return (
                <line
                  key={i}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={i % 3 === 0 ? 'rgba(253,224,71,0.7)' : 'rgba(148,163,184,0.4)'}
                  strokeWidth={i % 3 === 0 ? 2 : 1}
                />
              );
            })}
          </motion.svg>
        </div>
      )}

      {/* Subtle Swirling Galaxy Nebula Glow (Cosmic Era) */}
      {stage === 'cosmic' && (
        <motion.div
          animate={{ rotate: 360, scale: [1, 1.06, 1] }}
          transition={{
            rotate: { duration: 60, repeat: Infinity, ease: 'linear' },
            scale: { duration: 8, repeat: Infinity, ease: 'easeInOut' },
          }}
          className="absolute w-[82vw] max-w-[460px] h-[82vw] max-h-[460px] rounded-full pointer-events-none opacity-45"
          style={{
            background:
              'conic-gradient(from 0deg, rgba(16,185,129,0.22), rgba(56,189,248,0.32), rgba(139,92,246,0.36), rgba(244,114,182,0.16), rgba(16,185,129,0.22))',
            filter: 'blur(36px)',
          }}
        />
      )}

      {/* Stage 1: Rapid Rewind Card */}
      <AnimatePresence mode="wait">
        {stage === 'rewind' && (
          <motion.div
            key="stage-rewind"
            initial={{ scale: 1, opacity: 1 }}
            animate={{ scale: [1, 0.96, 1.02, 0.92], opacity: 1 }}
            exit={{ scale: 0.4, opacity: 0, filter: 'blur(12px)' }}
            transition={{ duration: 0.55 }}
            className="relative z-10 w-[82vw] max-w-[310px] aspect-[3/4] rounded-3xl border border-emerald-400/50 bg-neutral-950/90 backdrop-blur-md shadow-[0_0_55px_rgba(16,185,129,0.28)] flex flex-col items-center justify-center p-6 text-center"
          >
            <span className="text-[10px] font-bold tracking-[0.28em] uppercase text-emerald-300/80 mb-3">
              ◀◀ Time Loop Triggered
            </span>
            <motion.h2
              key={currentStamp.label}
              initial={{ opacity: 0, y: -14, scale: 1.08 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.14 }}
              className="text-2xl sm:text-3xl font-black tracking-wider text-white drop-shadow-[0_0_16px_rgba(52,211,153,0.75)]"
            >
              {currentStamp.label}
            </motion.h2>
            <p className="text-xs font-semibold tracking-widest uppercase text-cyan-200/75 mt-2">
              {currentStamp.sub}
            </p>
            <div className="mt-6 w-28 h-1 rounded-full bg-white/10 overflow-hidden">
              <motion.div
                className="h-full bg-gradient-to-r from-emerald-400 via-cyan-300 to-violet-400"
                initial={{ width: '0%' }}
                animate={{ width: `${Math.round(((stampIdx + 1) / REWIND_STAMPS.length) * 100)}%` }}
                transition={{ duration: 0.16 }}
              />
            </div>
          </motion.div>
        )}

        {/* Stage 2: Eerie Blackout Pause */}
        {stage === 'blackout' && (
          <motion.div
            key="stage-blackout"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="relative z-10 text-center px-6"
          >
            <motion.p
              animate={{ opacity: [0.15, 0.75, 0.2] }}
              transition={{ duration: 1.1, repeat: Infinity }}
              className="text-[11px] font-bold tracking-[0.35em] uppercase text-cyan-200/70"
            >
              13.8 Billion Years Ago...
            </motion.p>
          </motion.div>
        )}

        {/* Stage 3: Cosmic / Galaxy Era with Dim Flickering Card & Interactive F-I-N-D Letters */}
        {stage === 'cosmic' && (
          <motion.div
            key="stage-cosmic"
            initial={{ opacity: 0, scale: 0.88 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 flex flex-col items-center justify-center w-full h-full px-4"
          >
            {/* Top Era Title */}
            <div className="mb-5 text-center pointer-events-none">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-bold tracking-[0.3em] uppercase text-cyan-300/85">
                <Sparkles size={11} />
                Galaxy Era · Origin of Time
              </span>
            </div>

            {/* Trapped Dimly Flickering Time-Loop Card */}
            <motion.div
              animate={{
                opacity: isComplete ? 1 : flickerDim ? 0.28 : 0.86,
                boxShadow: isComplete
                  ? '0 0 65px rgba(52,211,153,0.45), inset 0 0 30px rgba(56,189,248,0.22)'
                  : flickerDim
                    ? '0 0 10px rgba(56,189,248,0.1)'
                    : '0 0 42px rgba(139,92,246,0.38)',
              }}
              transition={{ duration: 0.14 }}
              className="relative w-[78vw] max-w-[300px] aspect-[3/4] rounded-3xl border border-cyan-300/35 bg-gradient-to-b from-slate-950/90 via-indigo-950/75 to-black/95 flex flex-col items-center justify-between p-6 text-center overflow-hidden"
            >
              {/* Subtle orbiting planetary arc inside card */}
              <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 24, repeat: Infinity, ease: 'linear' }}
                  className="w-44 h-44 rounded-full border border-dashed border-cyan-300/20"
                >
                  <div className="w-3 h-3 rounded-full bg-cyan-300 shadow-[0_0_12px_#67e8f9] -mt-1.5 mx-auto" />
                </motion.div>
              </div>

              <div className="relative z-10">
                <div className="text-[10px] font-bold tracking-[0.26em] uppercase text-violet-200/75">
                  13.8 Billion Years Ago
                </div>
              </div>

              <div className="relative z-10 px-2">
                {isComplete ? (
                  <motion.div
                    initial={{ scale: 0.85, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: 'spring', stiffness: 220, damping: 18 }}
                  >
                    <div className="text-3xl font-black tracking-[0.3em] text-emerald-300 drop-shadow-[0_0_16px_rgba(52,211,153,0.85)]">
                      FIND
                    </div>
                    <p className="text-xs text-cyan-100/90 mt-3 leading-relaxed">
                      Time Fragment #1 unlocked!
                    </p>
                    <p className="text-[11px] text-slate-300/75 mt-2">
                      Next: Black Hole pull → more eras → Double Tap Key Door!
                    </p>
                  </motion.div>
                ) : (
                  <>
                    <div className="text-xl font-black tracking-wide text-white/90 drop-shadow-[0_0_12px_rgba(56,189,248,0.55)]">
                      Lost in Time
                    </div>
                    <p className="text-xs leading-relaxed text-cyan-100/75 mt-2.5">
                      Find the way to the New Era...
                      <br />
                      Tap the glowing letters hidden in the galaxy.
                    </p>
                  </>
                )}
              </div>

              {/* 4-Slot Clue Collector Tray */}
              <div className="relative z-10 flex items-center justify-center gap-2.5">
                {TARGET_WORD.map((ch, idx) => {
                  const found = collectedIds.includes(ch.toLowerCase());
                  return (
                    <motion.div
                      key={ch}
                      animate={
                        found
                          ? { scale: [1, 1.2, 1], borderColor: 'rgba(52,211,153,0.9)' }
                          : { scale: 1 }
                      }
                      transition={{ duration: 0.35 }}
                      className={`w-10 h-11 rounded-xl border flex items-center justify-center text-base font-black transition-all ${
                        found
                          ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200 shadow-[0_0_16px_rgba(52,211,153,0.5)]'
                          : 'bg-white/5 border-white/20 text-white/25 border-dashed'
                      }`}
                    >
                      {found ? ch : '?'}
                    </motion.div>
                  );
                })}
              </div>
            </motion.div>

            {/* Floating Shuffled Letters Hidden Around the Galaxy (F, I, N, D) */}
            {FIND_LETTERS.map((letter) => {
              const isFound = collectedIds.includes(letter.id);
              if (isFound) return null;
              return (
                <motion.button
                  key={letter.id}
                  type="button"
                  onClick={() => handleCollectLetter(letter)}
                  initial={{ opacity: 0, scale: 0.5 }}
                  animate={{
                    opacity: [0.55, 1, 0.7, 1],
                    scale: [0.95, 1.12, 0.98, 1.08],
                    x: [0, letter.driftX, -letter.driftX * 0.6, 0],
                    y: [0, letter.driftY, -letter.driftY * 0.5, 0],
                  }}
                  whileTap={{ scale: 1.45, opacity: 0 }}
                  transition={{
                    duration: 4.8,
                    delay: letter.delay,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }}
                  style={{ left: letter.left, top: letter.top }}
                  className="fixed z-[420] w-12 h-12 rounded-full bg-cyan-400/15 hover:bg-cyan-400/30 border border-cyan-200/60 backdrop-blur-sm text-amber-200 text-lg font-black flex items-center justify-center cursor-pointer shadow-[0_0_24px_rgba(56,189,248,0.6)]"
                  aria-label={`Collect letter ${letter.char}`}
                >
                  {letter.char}
                </motion.button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
