import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { RotateCcw, X, Volume2, VolumeX, Sparkles } from 'lucide-react';

// Helper for exact Gregorian day count to Jan 1, 2027
const daysTo2027 = (y, m, d) =>
  Math.round((Date.UTC(2027, 0, 1) - Date.UTC(y, m, d)) / 86400000);

const fmtNum = (n) => n.toLocaleString('en-US');

// Physical reverse-refill card sequence (real calendar counts -> centuries -> BC -> deep cosmic time!)
// `wipe: true` cards drift dramatically across the full screen like a cinematic transition wipe
// `delayMs` sets exact pacing (~10.5s total dramatic build-up; easy to tune later!)
const REVERSE_CARDS = [
  { id: 'c1',  date: 'Thu, Dec 31', year: '2026', count: fmtNum(daysTo2027(2026, 11, 31)), unit: 'day left',  delay: 120,  from: 'bottom', rot: -6,  tone: 'neutral' },
  { id: 'c2',  date: 'Wed, Dec 30', year: '2026', count: fmtNum(daysTo2027(2026, 11, 30)), unit: 'days left', delay: 480,  from: 'right',  rot: 5,   tone: 'neutral' },
  { id: 'c3',  date: 'Tue, Dec 29', year: '2026', count: fmtNum(daysTo2027(2026, 11, 29)), unit: 'days left', delay: 810,  from: 'left',   rot: -4,  tone: 'neutral' },
  { id: 'c4',  date: 'Fri, Dec 25', year: '2026', count: fmtNum(daysTo2027(2026, 11, 25)), unit: 'days left', delay: 1120, from: 'top',    rot: 6,   tone: 'xmas' },
  { id: 'c5',  date: 'Thu, Dec 17', year: '2026', count: fmtNum(daysTo2027(2026, 11, 17)), unit: 'days left', delay: 1410, from: 'right',  rot: -7,  tone: 'doom' },
  { id: 'c6',  date: 'Sun, Nov 8',  year: '2026', count: fmtNum(daysTo2027(2026, 10, 8)),  unit: 'days left', delay: 1690, from: 'left',   rot: 5,   tone: 'amber' },
  { id: 'c7',  date: 'Wed, Oct 14', year: '2026', count: fmtNum(daysTo2027(2026, 9, 14)),  unit: 'days left', delay: 1960, from: 'bottom', rot: -5,  tone: 'amber' },
  { id: 'c8',  date: 'Wed, Sep 23', year: '2026', count: fmtNum(daysTo2027(2026, 8, 23)),  unit: 'days left', delay: 2220, from: 'top',    rot: 4,   tone: 'neutral', tag: 'Day 100 · Start' },
  // Going BEYOND Day 100 into reverse history!
  { id: 'c9',  date: 'Sun, Sep 20', year: '2026', count: fmtNum(daysTo2027(2026, 8, 20)),  unit: 'days left', delay: 2510, from: 'right',  rot: -8,  tone: 'cyan' },
  { id: 'c10', date: 'Thu, Jan 1',  year: '2026', count: fmtNum(daysTo2027(2026, 0, 1)),   unit: 'days left', delay: 2800, from: 'left',   rot: 7,   tone: 'cyan' },
  { id: 'c11', date: 'Wed, Oct 14', year: '2020', count: fmtNum(daysTo2027(2020, 9, 14)),  unit: 'days left', delay: 3180, from: 'bottom', rot: -4,  tone: 'cyan', wipe: true, wipeLabel: '2020' },
  { id: 'c12', date: 'Wed, Jan 1',  year: '2020', count: fmtNum(daysTo2027(2020, 0, 1)),   unit: 'days left', delay: 3650, from: 'right',  rot: 6,   tone: 'cyan' },
  { id: 'c13', date: 'Tue, Dec 31', year: '2019', count: fmtNum(daysTo2027(2019, 11, 31)), unit: 'days left', delay: 4000, from: 'top',    rot: -6,  tone: 'violet' },
  { id: 'c14', date: 'Sat, Jan 1',  year: '2000', count: fmtNum(daysTo2027(2000, 0, 1)),   unit: 'days left', delay: 4440, from: 'left',   rot: 4,   tone: 'violet', wipe: true, wipeLabel: '2000' },
  { id: 'c15', date: 'Mon, Jan 1',  year: '1990', count: fmtNum(daysTo2027(1990, 0, 1)),   unit: 'days left', delay: 5050, from: 'right',  rot: -5,  tone: 'violet', wipe: true, wipeLabel: '1990' },
  { id: 'c16', date: 'Fri, Dec 31', year: '1947', count: fmtNum(daysTo2027(1947, 11, 31)), unit: 'days left', delay: 5620, from: 'bottom', rot: 7,   tone: 'indigo' },
  { id: 'c17', date: 'Wed, Jan 1',  year: '1800', count: fmtNum(daysTo2027(1800, 0, 1)),   unit: 'days left', delay: 6180, from: 'left',   rot: -6,  tone: 'indigo', wipe: true, wipeLabel: '1800' },
  { id: 'c18', date: 'Fri, Jan 1',  year: '1700', count: fmtNum(daysTo2027(1700, 0, 1)),   unit: 'days left', delay: 6780, from: 'top',    rot: 5,   tone: 'indigo', wipe: true, wipeLabel: '1700' },
  { id: 'c19', date: '2nd Century', year: '150 AD', count: '685,570',                     unit: 'days ago',  delay: 7420, from: 'right',  rot: -7,  tone: 'cosmos', wipe: true, wipeLabel: '2nd Century' },
  { id: 'c20', date: 'Ancient Dawn', year: '2 BC',  count: '740,700',                     unit: 'days ago',  delay: 8060, from: 'bottom', rot: 6,   tone: 'cosmos', wipe: true, wipeLabel: '2 BC' },
  { id: 'c21', date: 'Age of Giants', year: '65M YA', count: '23.7B',                     unit: 'days ago',  delay: 8680, from: 'left',   rot: -4,  tone: 'cosmos' },
  { id: 'c22', date: 'Origin of Time', year: '13.8B YA', count: '∞',                      unit: 'before time', delay: 9300, from: 'top',  rot: 0,   tone: 'origin' },
];

const FIND_LETTERS = [
  { id: 'f', char: 'F', slot: 0, left: '14%', top: '25%', driftX: 9,  driftY: -11, delay: 0.0 },
  { id: 'i', char: 'I', slot: 1, left: '80%', top: '62%', driftX: -11, driftY: 9,  delay: 0.35 },
  { id: 'n', char: 'N', slot: 2, left: '76%', top: '20%', driftX: -8, driftY: 13,  delay: 0.15 },
  { id: 'd', char: 'D', slot: 3, left: '16%', top: '68%', driftX: 11, driftY: -8,  delay: 0.55 },
];

const TARGET_WORD = ['F', 'I', 'N', 'D'];

const TONE_CLASSES = {
  neutral: 'bg-neutral-900 border-neutral-500/80 text-white',
  xmas:    'bg-[#0a232e] border-amber-300/70 text-amber-100',
  doom:    'bg-[#041b13] border-emerald-400/80 text-emerald-100',
  amber:   'bg-[#22160a] border-amber-400/75 text-amber-100',
  cyan:    'bg-[#071e2b] border-cyan-400/70 text-cyan-100',
  violet:  'bg-[#171130] border-violet-400/70 text-violet-100',
  indigo:  'bg-[#0d1233] border-indigo-400/75 text-indigo-100',
  cosmos:  'bg-[#090c26] border-cyan-300/60 text-cyan-100',
  origin:  'bg-black/95 border-amber-200/80 text-amber-100',
};

const getStartOffset = (from) => {
  if (from === 'bottom') return { x: 0, y: '115vh' };
  if (from === 'top')    return { x: 0, y: '-115vh' };
  if (from === 'left')   return { x: '-115vw', y: 0 };
  return { x: '115vw', y: 0 };
};

export default function TimeLoopExperience({ active, onClose }) {
  const [stage, setStage] = useState('stacking'); // 'stacking' | 'blackout' | 'cosmic'
  const [visibleCount, setVisibleCount] = useState(0);
  const [activeWipe, setActiveWipe] = useState(null); // { id, label, year }
  const [collectedIds, setCollectedIds] = useState([]);
  const [flickerDim, setFlickerDim] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [runKey, setRunKey] = useState(0);

  const audioCtxRef = useRef(null);
  const droneNodesRef = useRef(null);
  const mutedRef = useRef(false);
  mutedRef.current = isMuted;

  const isComplete = collectedIds.length === FIND_LETTERS.length;

  // Deterministic lightweight starfield (zero recompute jitter)
  const stars = useMemo(
    () =>
      Array.from({ length: 68 }, (_, i) => ({
        id: i,
        left: `${(i * 19.7 + 7) % 98}%`,
        top: `${(i * 31.3 + 5) % 96}%`,
        size: i % 7 === 0 ? 2.8 : i % 3 === 0 ? 1.8 : 1.2,
        dur: 2.2 + (i % 5) * 0.85,
        delay: (i * 0.27) % 3,
      })),
    []
  );

  // Start / stop deep-space ambient drone smoothly via Web Audio API
  const startAmbience = () => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtxRef.current) audioCtxRef.current = new AudioCtx();
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      if (droneNodesRef.current) return;

      const master = ctx.createGain();
      master.gain.setValueAtTime(0.0001, ctx.currentTime);
      master.gain.linearRampToValueAtTime(mutedRef.current ? 0.0001 : 0.09, ctx.currentTime + 2.2);
      master.connect(ctx.destination);

      // Warm low cosmic pad drone (55 Hz A1 + 82.4 Hz E2 + subtle detuned shimmer)
      const osc1 = ctx.createOscillator();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(55, ctx.currentTime);

      const osc2 = ctx.createOscillator();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(82.4, ctx.currentTime);

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(220, ctx.currentTime);

      const osc3 = ctx.createOscillator();
      osc3.type = 'sine';
      osc3.frequency.setValueAtTime(110.4, ctx.currentTime);
      const g3 = ctx.createGain();
      g3.gain.setValueAtTime(0.28, ctx.currentTime);

      osc1.connect(lp);
      osc2.connect(lp);
      osc3.connect(g3);
      g3.connect(lp);
      lp.connect(master);

      // Subtle filtered airy space wind
      const bufSize = ctx.sampleRate * 2;
      const noiseBuf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuf;
      noise.loop = true;
      const nFilter = ctx.createBiquadFilter();
      nFilter.type = 'bandpass';
      nFilter.frequency.setValueAtTime(340, ctx.currentTime);
      nFilter.Q.setValueAtTime(1.4, ctx.currentTime);
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.14, ctx.currentTime);
      noise.connect(nFilter);
      nFilter.connect(nGain);
      nGain.connect(master);

      osc1.start();
      osc2.start();
      osc3.start();
      noise.start();

      droneNodesRef.current = { master, lp, oscs: [osc1, osc2, osc3, noise] };
    } catch (_) {}
  };

  const stopAmbience = () => {
    const nodes = droneNodesRef.current;
    const ctx = audioCtxRef.current;
    if (!nodes || !ctx) return;
    try {
      nodes.master.gain.cancelScheduledValues(ctx.currentTime);
      nodes.master.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.5);
      setTimeout(() => {
        nodes.oscs.forEach((o) => {
          try { o.stop(); } catch (_) {}
        });
      }, 600);
    } catch (_) {}
    droneNodesRef.current = null;
  };

  // Crisp subtle card-slam reverse whoosh tick
  const playCardFlipWhoosh = (intensity = 0.5) => {
    if (mutedRef.current) return;
    const ctx = audioCtxRef.current;
    if (!ctx || ctx.state !== 'running') return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const base = 180 + intensity * 190;
      osc.frequency.setValueAtTime(base * 1.4, now);
      osc.frequency.exponentialRampToValueAtTime(base * 0.55, now + 0.12);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.032 + intensity * 0.025, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.16);
    } catch (_) {}
  };

  // Crystalline letter pickup / completion chime
  const playChime = (freq = 587.33, isFinal = false) => {
    if (mutedRef.current) return;
    try {
      const ctx = audioCtxRef.current;
      if (!ctx) return;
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
        gain.gain.exponentialRampToValueAtTime(isFinal ? 0.07 : 0.055, t + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + (isFinal ? 0.95 : 0.45));
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + (isFinal ? 1.0 : 0.5));
      });
    } catch (_) {}
  };

  // Toggle mute live
  useEffect(() => {
    const nodes = droneNodesRef.current;
    const ctx = audioCtxRef.current;
    if (!nodes || !ctx) return;
    try {
      nodes.master.gain.setTargetAtTime(isMuted ? 0.0001 : 0.09, ctx.currentTime, 0.25);
    } catch (_) {}
  }, [isMuted]);

  // Clean up ambience on unmount / close
  useEffect(() => {
    if (!active) {
      stopAmbience();
      return;
    }
    startAmbience();
    return () => stopAmbience();
  }, [active]);

  // Main Timeline: Pure Black -> Physical Reverse Card Stack (~10s) -> Blackout -> Deep Galaxy & Drifting Planet!
  useEffect(() => {
    if (!active) return;

    setStage('stacking');
    setVisibleCount(0);
    setActiveWipe(null);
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

    REVERSE_CARDS.forEach((card, idx) => {
      schedule(card.delay, () => {
        setVisibleCount(idx + 1);
        const progress = idx / Math.max(1, REVERSE_CARDS.length - 1);
        playCardFlipWhoosh(progress);
        if (navigator.vibrate && (card.wipe || idx === REVERSE_CARDS.length - 1)) {
          navigator.vibrate(18);
        }
        // Subtle cinematic floating transition wipe across the whole screen for key era milestones!
        if (card.wipe) {
          setActiveWipe({ id: card.id, label: card.wipeLabel || card.year });
          schedule(680, () => {
            setActiveWipe((cur) => (cur?.id === card.id ? null : cur));
          });
        }
        // Open low-pass filter gradually as we travel into deep cosmic time
        if (droneNodesRef.current && audioCtxRef.current) {
          try {
            droneNodesRef.current.lp.frequency.setTargetAtTime(
              220 + progress * 340,
              audioCtxRef.current.currentTime,
              0.4
            );
          } catch (_) {}
        }
      });
    });

    // Brief eerie blackout beat after 13.8B YA card lands
    schedule(10350, () => {
      setActiveWipe(null);
      setStage('blackout');
    });

    // Emerge beside the drifting ringed planet in deep galaxy space!
    schedule(11650, () => {
      setStage('cosmic');
      if (droneNodesRef.current && audioCtxRef.current) {
        try {
          droneNodesRef.current.lp.frequency.setTargetAtTime(320, audioCtxRef.current.currentTime, 0.9);
        } catch (_) {}
      }
    });

    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
    };
  }, [active, runKey]);

  // Eerie dim off/on flicker on the trapped cosmic card
  useEffect(() => {
    if (!active || stage !== 'cosmic' || isComplete) {
      setFlickerDim(false);
      return;
    }
    let alive = true;
    let t = null;
    const pulse = () => {
      if (!alive) return;
      const shouldDim = Math.random() < 0.4;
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

  // Keep only the top 8 cards in the DOM at once for silky 60fps mobile rendering
  const stackSlice = REVERSE_CARDS.slice(Math.max(0, visibleCount - 8), visibleCount);
  const cosmicBackdropOpacity =
    stage === 'cosmic' ? 1 : stage === 'blackout' ? 0 : Math.max(0, (visibleCount - 14) / 8) * 0.55;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
      className="fixed inset-0 z-[400] overflow-hidden select-none touch-none flex flex-col items-center justify-center bg-black"
    >
      {/* Top Dev Controls */}
      <div className="fixed top-5 right-5 z-[440] flex items-center gap-2">
        <button
          type="button"
          onClick={() => setIsMuted((m) => !m)}
          title={isMuted ? 'Unmute Ambience' : 'Mute Ambience'}
          className="p-2.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-white/85 backdrop-blur-md cursor-pointer transition"
        >
          {isMuted ? <VolumeX size={15} /> : <Volume2 size={15} />}
        </button>
        {stage === 'cosmic' && (
          <button
            type="button"
            onClick={() => setRunKey((k) => k + 1)}
            title="Replay Time Loop"
            className="p-2.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-cyan-200 backdrop-blur-md cursor-pointer transition"
          >
            <RotateCcw size={15} />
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

      {/* Deep Galaxy Background (gradually emerges as cards rewind past 1800 -> 2 BC -> 13.8B YA!) */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          opacity: cosmicBackdropOpacity,
          transition: 'opacity 1.1s ease-in-out',
          background:
            'radial-gradient(circle at 74% 34%, rgba(56,189,248,0.22) 0%, rgba(124,58,237,0.26) 28%, rgba(9,14,38,0.92) 60%, #000000 100%)',
        }}
      >
        {/* Multi-depth twinkling starfield */}
        {stars.map((s) => (
          <motion.div
            key={s.id}
            animate={{ opacity: [0.22, 1, 0.22] }}
            transition={{ duration: s.dur, delay: s.delay, repeat: Infinity, ease: 'easeInOut' }}
            style={{ left: s.left, top: s.top, width: s.size, height: s.size }}
            className="absolute rounded-full bg-white shadow-[0_0_5px_rgba(186,230,253,0.75)]"
          />
        ))}

        {/* Soft rotating spiral nebula glow */}
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 85, repeat: Infinity, ease: 'linear' }}
          className="absolute left-[-20%] top-[8%] w-[90vw] max-w-[560px] h-[90vw] max-h-[560px] rounded-full opacity-35"
          style={{
            background:
              'conic-gradient(from 0deg, rgba(16,185,129,0.22), rgba(56,189,248,0.3), rgba(139,92,246,0.36), rgba(244,114,182,0.16), rgba(16,185,129,0.22))',
            filter: 'blur(42px)',
          }}
        />

        {/* Majestic Slowly Drifting Ringed Planet (cosmic landmark beside the trapped card!) */}
        <motion.div
          animate={{
            x: [-10, 14, -10],
            y: [-8, 10, -8],
            rotate: [-14, -11, -14],
          }}
          transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -right-12 sm:right-[6%] top-[10%] sm:top-[12%] w-[210px] sm:w-[250px] h-[210px] sm:h-[250px] flex items-center justify-center"
        >
          {/* Back ring arc */}
          <div
            className="absolute w-[250px] sm:w-[300px] h-[66px] sm:h-[78px] rounded-[50%] border-[10px] sm:border-[12px] border-cyan-200/20"
            style={{
              transform: 'rotate(-16deg)',
              boxShadow: '0 0 28px rgba(56,189,248,0.18)',
            }}
          />
          {/* Planet Sphere */}
          <div
            className="relative w-[138px] sm:w-[162px] h-[138px] sm:h-[162px] rounded-full overflow-hidden"
            style={{
              background:
                'radial-gradient(circle at 30% 28%, #93c5fd 0%, #3b82f6 22%, #312e81 56%, #090b1a 88%, #000000 100%)',
              boxShadow:
                '0 0 42px rgba(56,189,248,0.34), inset -18px -20px 36px rgba(0,0,0,0.85), inset 8px 6px 24px rgba(186,230,253,0.45)',
            }}
          >
            {/* Atmospheric cloud bands drifting slowly across the gas giant */}
            <motion.div
              animate={{ x: [-18, 18, -18] }}
              transition={{ duration: 30, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute inset-x-[-20%] top-[24%] h-4 bg-cyan-200/15 blur-[3px] rotate-[-8deg]"
            />
            <motion.div
              animate={{ x: [14, -14, 14] }}
              transition={{ duration: 36, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute inset-x-[-20%] top-[46%] h-6 bg-violet-300/15 blur-[4px] rotate-[-8deg]"
            />
            <motion.div
              animate={{ x: [-12, 16, -12] }}
              transition={{ duration: 28, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute inset-x-[-20%] top-[68%] h-3 bg-sky-200/12 blur-[3px] rotate-[-8deg]"
            />
          </div>
          {/* Front ring half (clips cleanly over planet equator!) */}
          <div
            className="absolute w-[250px] sm:w-[300px] h-[66px] sm:h-[78px] rounded-[50%] border-b-[11px] sm:border-b-[13px] border-l-[6px] border-r-[6px] border-cyan-100/35 border-t-transparent"
            style={{
              transform: 'rotate(-16deg)',
              filter: 'drop-shadow(0 0 12px rgba(125,211,252,0.3))',
            }}
          />
        </motion.div>

        {/* Subtle smaller distant moon */}
        <motion.div
          animate={{ y: [0, -8, 0], x: [0, 6, 0] }}
          transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute left-[10%] bottom-[16%] w-10 h-10 rounded-full opacity-75"
          style={{
            background: 'radial-gradient(circle at 35% 30%, #e2e8f0 0%, #64748b 58%, #0f172a 100%)',
            boxShadow: '0 0 16px rgba(226,232,240,0.22)',
          }}
        />
      </div>

      {/* Stage 1: Physical Reverse Card-Stacking Refill + Cinematic Cross-Screen Transition Cards! */}
      <AnimatePresence>
        {stage === 'stacking' && (
          <div className="relative z-10 w-[85vw] max-w-[330px] aspect-[3/4] flex items-center justify-center">
            {/* Subtle spinning rewind clock ring behind the falling stack */}
            <motion.svg
              viewBox="0 0 360 360"
              animate={{ rotate: -360 }}
              transition={{ duration: 6, repeat: Infinity, ease: 'linear' }}
              className="absolute w-[125%] h-auto opacity-25 pointer-events-none"
            >
              <circle cx="180" cy="180" r="165" fill="none" stroke="rgba(52,211,153,0.5)" strokeWidth="1" strokeDasharray="5 12" />
              <circle cx="180" cy="180" r="134" fill="none" stroke="rgba(56,189,248,0.4)" strokeWidth="1.2" strokeDasharray="18 8 4 8" />
            </motion.svg>

            {stackSlice.map((card, i) => {
              const start = getStartOffset(card.from);
              const toneCls = TONE_CLASSES[card.tone] || TONE_CLASSES.neutral;
              const isTopCard = i === stackSlice.length - 1;
              return (
                <motion.div
                  key={card.id}
                  initial={{ x: start.x, y: start.y, rotateZ: card.rot * 3.5, scale: 1.18, opacity: 0.92 }}
                  animate={{ x: 0, y: 0, rotateZ: card.rot * 0.45, scale: 1, opacity: 1 }}
                  transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
                  style={{ zIndex: 10 + i }}
                  className={`absolute inset-0 rounded-3xl border-2 shadow-[0_22px_50px_rgba(0,0,0,0.8)] flex flex-col items-center justify-between p-6 text-center ${toneCls}`}
                >
                  {/* Top Calendar Binder Tabs (matches real calendar card silhouette!) */}
                  <div className="absolute -top-3 left-[15%] w-12 h-3.5 rounded-t-lg border-t-2 border-l-2 border-r-2 border-current bg-black/80" />
                  <div className="absolute -top-3 right-[15%] w-12 h-3.5 rounded-t-lg border-t-2 border-l-2 border-r-2 border-current bg-black/80" />

                  <div className="pt-3 flex flex-col items-center">
                    <span className="text-sm sm:text-base font-black tracking-[0.18em] uppercase opacity-90">
                      {card.date}
                    </span>
                    <span className="text-xs font-bold tracking-[0.3em] opacity-65 mt-0.5">
                      {card.year}
                    </span>
                  </div>

                  <div className="flex flex-col items-center">
                    {card.tag && (
                      <span className="text-[10px] font-bold tracking-[0.2em] uppercase px-2.5 py-0.5 rounded-full bg-white/10 border border-white/25 mb-2">
                        {card.tag}
                      </span>
                    )}
                    <div
                      className={`font-black leading-none tracking-tighter ${
                        card.count.length > 5 ? 'text-4xl sm:text-5xl' : 'text-5xl sm:text-6xl'
                      } ${isTopCard ? 'drop-shadow-[0_0_18px_rgba(56,189,248,0.45)]' : ''}`}
                    >
                      {card.count}
                    </div>
                    <span className="text-[11px] font-bold italic opacity-75 mt-1.5">
                      {card.unit}
                    </span>
                  </div>

                  <div className="pb-2 px-4 py-1 rounded-full border border-current/40 text-[9px] font-bold tracking-[0.22em] uppercase opacity-75">
                    ◀◀ Rewinding to Origin
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </AnimatePresence>

      {/* Cinematic Floating Milestone Wipe Card drifting across the screen (2020, 2000, 1990, 1800, 1700, 2nd Century, 2 BC) */}
      <AnimatePresence>
        {stage === 'stacking' && activeWipe && (
          <motion.div
            key={`wipe-${activeWipe.id}`}
            initial={{ x: '110vw', opacity: 0, rotate: 4 }}
            animate={{ x: ['110vw', '0vw', '-110vw'], opacity: [0, 0.92, 0], rotate: [4, 0, -4] }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.68, times: [0, 0.45, 1], ease: 'easeInOut' }}
            className="fixed inset-0 z-[425] pointer-events-none flex items-center justify-center"
          >
            <div className="px-10 py-6 rounded-3xl bg-black/75 border border-cyan-300/40 backdrop-blur-md shadow-[0_0_60px_rgba(56,189,248,0.3)] text-center">
              <div className="text-[10px] font-bold tracking-[0.35em] uppercase text-cyan-300/80 mb-1">
                Passing Era
              </div>
              <div className="text-4xl sm:text-5xl font-black tracking-widest text-white drop-shadow-[0_0_20px_rgba(165,243,252,0.65)]">
                {activeWipe.label}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Stage 2: Pure Blackout Beat */}
      <AnimatePresence>
        {stage === 'blackout' && (
          <motion.div
            key="stage-blackout"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="relative z-20 text-center px-6"
          >
            <motion.p
              animate={{ opacity: [0.15, 0.8, 0.2] }}
              transition={{ duration: 1.15, repeat: Infinity }}
              className="text-[11px] font-bold tracking-[0.35em] uppercase text-cyan-200/80"
            >
              13.8 Billion Years Ago...
            </motion.p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Stage 3: Cosmic / Galaxy Era beside Drifting Ringed Planet + Flickering Card + F-I-N-D */}
      <AnimatePresence>
        {stage === 'cosmic' && (
          <motion.div
            key="stage-cosmic"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1.25, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-20 flex flex-col items-center justify-center w-full h-full px-4"
          >
            <div className="mb-4 text-center pointer-events-none">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-bold tracking-[0.3em] uppercase text-cyan-200/85">
                <Sparkles size={11} />
                Cosmic Era · Origin of Time
              </span>
            </div>

            {/* Trapped Dimly Flickering Card */}
            <motion.div
              animate={{
                opacity: isComplete ? 1 : flickerDim ? 0.3 : 0.88,
                boxShadow: isComplete
                  ? '0 0 65px rgba(52,211,153,0.45), inset 0 0 30px rgba(56,189,248,0.22)'
                  : flickerDim
                    ? '0 0 8px rgba(56,189,248,0.1)'
                    : '0 0 42px rgba(139,92,246,0.38)',
              }}
              transition={{ duration: 0.14 }}
              className="relative w-[78vw] max-w-[300px] aspect-[3/4] rounded-3xl border border-cyan-300/40 bg-gradient-to-b from-slate-950/88 via-indigo-950/72 to-black/92 backdrop-blur-sm flex flex-col items-center justify-between p-6 text-center overflow-hidden"
            >
              <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 24, repeat: Infinity, ease: 'linear' }}
                  className="w-44 h-44 rounded-full border border-dashed border-cyan-300/20"
                >
                  <div className="w-3 h-3 rounded-full bg-cyan-300 shadow-[0_0_12px_#67e8f9] -mt-1.5 mx-auto" />
                </motion.div>
              </div>

              <div className="relative z-10 text-[10px] font-bold tracking-[0.26em] uppercase text-violet-200/75">
                13.8 Billion Years Ago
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
                    <div className="text-xl font-black tracking-wide text-white/95 drop-shadow-[0_0_12px_rgba(56,189,248,0.55)]">
                      Lost in Time
                    </div>
                    <p className="text-xs leading-relaxed text-cyan-100/75 mt-2.5">
                      Find the way to the New Era...
                      <br />
                      Tap the glowing letters orbiting nearby.
                    </p>
                  </>
                )}
              </div>

              {/* 4-Slot Clue Collector Tray */}
              <div className="relative z-10 flex items-center justify-center gap-2.5">
                {TARGET_WORD.map((ch) => {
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

            {/* Floating Shuffled Letters Around the Planet & Stars */}
            {FIND_LETTERS.map((letter) => {
              if (collectedIds.includes(letter.id)) return null;
              return (
                <motion.button
                  key={letter.id}
                  type="button"
                  onClick={() => handleCollectLetter(letter)}
                  initial={{ opacity: 0, scale: 0.5 }}
                  animate={{
                    opacity: [0.58, 1, 0.72, 1],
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
                  className="fixed z-[425] w-12 h-12 rounded-full bg-cyan-400/15 hover:bg-cyan-400/30 border border-cyan-200/60 backdrop-blur-sm text-amber-200 text-lg font-black flex items-center justify-center cursor-pointer shadow-[0_0_24px_rgba(56,189,248,0.6)]"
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
