import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Star, PartyPopper } from 'lucide-react';
import confetti from 'canvas-confetti';
import GoldenKey from './GoldenKey';

// Web Audio SFX: slow glowing forge rumble, metallic locked thud, crisp "THADAK!" latch unlock & chime
const playForgeGlow = () => {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(92, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 3.6);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.048, now + 1.2);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 4.1);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 4.15);
  } catch {}
};

const playLockedThud = () => {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.14);
    g.gain.setValueAtTime(0.09, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.18);
  } catch {}
};

// Crisp heavy metallic "THADAK!" lock click sound
const playThadakUnlock = () => {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    // Sharp mechanical snap noise burst
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.12), ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2.2);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(980, now);
    bp.Q.setValueAtTime(1.8, now);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.18, now);
    ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
    src.connect(bp);
    bp.connect(ng);
    ng.connect(ctx.destination);
    src.start(now);

    // Deep heavy iron bolt clunk
    const osc = ctx.createOscillator();
    const og = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(195, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.18);
    og.gain.setValueAtTime(0.14, now);
    og.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    osc.connect(og);
    og.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.24);
  } catch {}
};

const playDoorOpenSweep = () => {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    [261.63, 329.63, 392.0, 523.25, 659.25].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.11);
      g.gain.setValueAtTime(0.0001, now + i * 0.11);
      g.gain.linearRampToValueAtTime(0.05, now + i * 0.11 + 0.08);
      g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.11 + 2.2);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + i * 0.11);
      osc.stop(now + i * 0.11 + 2.25);
    });
  } catch {}
};

const fireCelebrationConfetti = () => {
  try {
    const colors = ['#fef08a', '#f59e0b', '#ec4899', '#38bdf8', '#a855f7', '#ffffff'];
    confetti({ particleCount: 90, spread: 80, startVelocity: 40, origin: { y: 0.54 }, colors, zIndex: 640 });
    setTimeout(() => {
      confetti({ particleCount: 50, angle: 60, spread: 68, origin: { x: 0, y: 0.62 }, colors, zIndex: 640 });
      confetti({ particleCount: 50, angle: 120, spread: 68, origin: { x: 1, y: 0.62 }, colors, zIndex: 640 });
    }, 380);
  } catch {}
};

// Branching glowing golden fissure veins surrounding the portal door (fills the black screen!)
const OUTER_CRACKS = [
  { d: 'M 195,120 L 165,78 L 118,52 L 58,20', delay: 0.2, dur: 2.2 },
  { d: 'M 195,120 L 232,74 L 288,48 L 352,18', delay: 0.35, dur: 2.3 },
  { d: 'M 72,285 L 44,262 L 16,232 L 0,218', delay: 0.6, dur: 2.1 },
  { d: 'M 72,392 L 38,412 L 12,452 L 0,478', delay: 0.9, dur: 2.0 },
  { d: 'M 318,278 L 348,252 L 378,228 L 390,208', delay: 0.7, dur: 2.1 },
  { d: 'M 318,402 L 356,424 L 376,468 L 390,498', delay: 1.0, dur: 2.0 },
  { d: 'M 72,542 L 44,586 L 24,648 L 8,720', delay: 1.25, dur: 2.2 },
  { d: 'M 318,542 L 348,592 L 368,652 L 382,728', delay: 1.35, dur: 2.2 },
  { d: 'M 142,608 L 122,672 L 96,748 L 82,840', delay: 1.5, dur: 2.1 },
  { d: 'M 252,608 L 274,678 L 298,754 L 312,844', delay: 1.55, dur: 2.1 },
  { d: 'M 118,52 L 94,104', delay: 1.1, dur: 1.5 },
  { d: 'M 288,48 L 306,96', delay: 1.2, dur: 1.5 },
  { d: 'M 44,262 L 26,312', delay: 1.45, dur: 1.4 },
  { d: 'M 348,252 L 366,304', delay: 1.5, dur: 1.4 },
  { d: 'M 44,586 L 90,618', delay: 1.8, dur: 1.3 },
  { d: 'M 348,592 L 302,624', delay: 1.85, dur: 1.3 },
];

export default function Dec31FinalEnding({
  isOpen,
  hasKey = false,
  isDarkMode = true,
  globalLang = 'english',
  onClose,
}) {
  // Stages: 'forming' -> 'flash' -> 'locked' -> 'key_spin' -> 'key_thadak' -> 'opening' -> 'card'
  const [stage, setStage] = useState('forming');
  const [lockedLabelVisible, setLockedLabelVisible] = useState(false);
  const [doorShake, setDoorShake] = useState(false);
  const [whiteFlood, setWhiteFlood] = useState(0);

  // Interactive 3D inertia card spinner (drag/swipe left-right to whirl like a key/coin!)
  const spinAngleRef = useRef(0);
  const spinVelRef = useRef(0);
  const spinDragRef = useRef({ active: false, lastX: 0, lastTs: 0 });
  const spinCardElRef = useRef(null);

  const timersRef = useRef([]);
  const lastTapRef = useRef(0);
  const isTanglish = globalLang !== 'english';

  const clearTimers = () => {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
  };

  const startUnlockAndZoom = (withKeyAnim) => {
    clearTimers();
    const q = (ms, fn) => timersRef.current.push(setTimeout(fn, ms));

    const openPortal = () => {
      setStage('opening');
      playDoorOpenSweep();
      // Gradually flood viewport pure radiant white as camera dives deep PAST the door
      q(900, () => setWhiteFlood(1));
      q(2750, () => {
        setStage('card');
        setWhiteFlood(0);
        fireCelebrationConfetti();
        if (navigator.vibrate) navigator.vibrate([32, 22, 38]);
      });
    };

    if (withKeyAnim) {
      setLockedLabelVisible(false);
      // Key spawns & spins 2-3 full rotations right before your eyes -> enters keyhole!
      setStage('key_spin');
      if (navigator.vibrate) navigator.vibrate([16, 18]);
      q(1550, () => {
        // Key snaps into keyhole -> "THADAK!" latch click!
        setStage('key_thadak');
        playThadakUnlock();
        if (navigator.vibrate) navigator.vibrate([45, 25, 30]);
      });
      q(2150, openPortal);
    } else {
      openPortal();
    }
  };

  const startFormation = () => {
    clearTimers();
    setStage('forming');
    setLockedLabelVisible(false);
    setDoorShake(false);
    setWhiteFlood(0);
    spinAngleRef.current = 0;
    spinVelRef.current = 0;
    playForgeGlow();

    const q = (ms, fn) => timersRef.current.push(setTimeout(fn, ms));
    // Very slow, majestic 4.2s golden crack forging!
    q(4100, () => {
      setStage('flash');
      if (navigator.vibrate) navigator.vibrate([20, 22]);
    });
    q(4650, () => {
      setStage('locked');
      if (!hasKey) {
        // Non-key holders: no lock barrier — door opens smoothly after brief reveal!
        q(550, () => startUnlockAndZoom(false));
      }
    });
  };

  useEffect(() => {
    if (!isOpen) {
      clearTimers();
      return;
    }
    startFormation();
    return clearTimers;
  }, [isOpen, hasKey]);

  // Smooth 60fps inertia physics for the spinning New Year card (drag hard -> keeps spinning!)
  useEffect(() => {
    if (stage !== 'card') return undefined;
    let rafId = 0;
    let lastTs = performance.now();

    const tick = (ts) => {
      const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;

      if (!spinDragRef.current.active) {
        spinAngleRef.current += spinVelRef.current * dt;
        // Silky natural air-friction coast-down
        spinVelRef.current *= Math.exp(-dt * 1.45);
        if (Math.abs(spinVelRef.current) < 0.8) spinVelRef.current = 0;
      }

      if (spinCardElRef.current) {
        spinCardElRef.current.style.transform = `rotateY(${spinAngleRef.current.toFixed(2)}deg)`;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [stage]);

  // NO double-tap clue! First tap simply shows "Door Locked"; user discovers double-tap!
  const handleDoorTap = () => {
    if (!hasKey || stage !== 'locked') return;
    const now = performance.now();
    if (now - lastTapRef.current < 420) {
      lastTapRef.current = 0;
      startUnlockAndZoom(true);
    } else {
      lastTapRef.current = now;
      playLockedThud();
      setLockedLabelVisible(true);
      setDoorShake(true);
      setTimeout(() => setDoorShake(false), 320);
      if (navigator.vibrate) navigator.vibrate(24);
    }
  };

  const handleCardPointerDown = (e) => {
    spinDragRef.current = { active: true, lastX: e.clientX, lastTs: performance.now() };
    spinVelRef.current = 0;
  };
  const handleCardPointerMove = (e) => {
    if (!spinDragRef.current.active) return;
    const now = performance.now();
    const dx = e.clientX - spinDragRef.current.lastX;
    const dt = Math.max(0.008, (now - spinDragRef.current.lastTs) / 1000);
    spinDragRef.current.lastX = e.clientX;
    spinDragRef.current.lastTs = now;
    const degDelta = dx * 0.72;
    spinAngleRef.current += degDelta;
    spinVelRef.current = Math.max(-1100, Math.min(1100, degDelta / dt));
  };
  const handleCardPointerUp = () => {
    spinDragRef.current.active = false;
  };

  const sparkles = useMemo(
    () =>
      Array.from({ length: 24 }, (_, i) => ({
        id: i,
        left: `${6 + ((i * 37) % 88)}%`,
        top: `${6 + ((i * 29) % 86)}%`,
        size: i % 4 === 0 ? 4 : i % 2 === 0 ? 2.6 : 1.8,
        delay: `${(i * 0.28).toFixed(2)}s`,
        dur: `${2.4 + (i % 4) * 0.65}s`,
        color: i % 3 === 0 ? '#fef08a' : i % 3 === 1 ? '#f9a8d4' : '#7dd3fc',
      })),
    []
  );

  // Original CalendarPage.jsx palette tokens for authentic New Year card restoration
  const cardBg = isDarkMode ? 'bg-neutral-900' : 'bg-white';
  const cardBorder = isDarkMode ? 'border-neutral-300' : 'border-neutral-800';
  const textPrimary = isDarkMode ? 'text-neutral-100' : 'text-neutral-800';
  const textSecondary = isDarkMode ? 'text-neutral-400' : 'text-neutral-500';
  const pillBg = isDarkMode ? 'bg-neutral-200' : 'bg-neutral-800';
  const pillText = isDarkMode ? 'text-neutral-900' : 'text-white';

  const isDoorOpen = stage === 'opening';
  const showDoorScene = stage !== 'card';
  const isSolidDoor = stage !== 'forming';

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.4 }}
          className="fixed inset-0 z-[520] overflow-hidden select-none flex items-center justify-center bg-black"
        >
          <style>{`
            @keyframes d31-crack-pulse {
              0%, 100% { opacity: 0.55; }
              50%      { opacity: 1; }
            }
            @keyframes d31-lock-shake {
              0%, 100% { transform: translate3d(0, 0, 0); }
              20%      { transform: translate3d(-5px, 0, 0); }
              45%      { transform: translate3d(5px, 0, 0); }
              70%      { transform: translate3d(-3px, 0, 0); }
            }
            @keyframes d31-beam-l {
              0%, 100% { transform: rotate(-28deg); opacity: 0.36; }
              50%      { transform: rotate(16deg); opacity: 0.68; }
            }
            @keyframes d31-beam-r {
              0%, 100% { transform: rotate(28deg); opacity: 0.36; }
              50%      { transform: rotate(-16deg); opacity: 0.68; }
            }
            @keyframes d31-sparkle {
              0%, 100% { transform: scale(0.7); opacity: 0.2; }
              50%      { transform: scale(1.3) translate3d(0, -8px, 0); opacity: 0.95; }
            }
          `}</style>

          {/* ==================== STAGE 1–5: OBSIDIAN BLACK SCREEN + GOLDEN CRACKS + UNIQUE CURVED-TOP / SHARP-BOTTOM PORTAL DOOR ==================== */}
          {showDoorScene && (
            <motion.div
              onClick={handleDoorTap}
              onDoubleClick={() => hasKey && stage === 'locked' && startUnlockAndZoom(true)}
              animate={isDoorOpen ? { scale: 5.2 } : { scale: 1 }}
              transition={isDoorOpen ? { duration: 2.55, ease: [0.45, 0.02, 0.25, 1] } : { duration: 0.2 }}
              style={{ perspective: '1200px', transformOrigin: '50% 52%' }}
              className={`absolute inset-0 bg-[#040304] flex items-center justify-center overflow-hidden ${
                hasKey && stage === 'locked' ? 'cursor-pointer' : 'pointer-events-none'
              }`}
            >
              {/* Full-screen glowing golden stone crack veins surrounding the portal door (ZERO empty void!) */}
              <svg
                viewBox="0 0 390 844"
                preserveAspectRatio="xMidYMid slice"
                className="absolute inset-0 w-full h-full pointer-events-none z-0"
              >
                <defs>
                  <linearGradient id="d31VeinGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#fef9c3" />
                    <stop offset="50%" stopColor="#f59e0b" />
                    <stop offset="100%" stopColor="#d97706" />
                  </linearGradient>
                  <radialGradient id="d31WallGlow" cx="50%" cy="50%" r="55%">
                    <stop offset="0%" stopColor="rgba(217, 119, 6, 0.28)" />
                    <stop offset="58%" stopColor="rgba(120, 53, 15, 0.14)" />
                    <stop offset="100%" stopColor="rgba(0, 0, 0, 0)" />
                  </radialGradient>
                </defs>

                {/* Warm ambient obsidian-stone glow behind the cracks */}
                <rect x="0" y="0" width="390" height="844" fill="url(#d31WallGlow)" />

                {/* Branching glowing golden cracks spreading outward/inward */}
                {OUTER_CRACKS.map((cr, idx) => (
                  <g key={idx} style={isSolidDoor ? { animation: `d31-crack-pulse ${2.4 + (idx % 3) * 0.6}s ease-in-out ${idx * 0.12}s infinite` } : undefined}>
                    <motion.path
                      d={cr.d}
                      fill="none"
                      stroke="rgba(245,158,11,0.42)"
                      strokeWidth="5.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      initial={{ pathLength: 0, opacity: 0 }}
                      animate={{ pathLength: 1, opacity: 0.7 }}
                      transition={{ duration: cr.dur, delay: cr.delay, ease: [0.32, 0.05, 0.28, 1] }}
                    />
                    <motion.path
                      d={cr.d}
                      fill="none"
                      stroke="url(#d31VeinGrad)"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      initial={{ pathLength: 0, opacity: 0 }}
                      animate={{ pathLength: 1, opacity: 1 }}
                      transition={{ duration: cr.dur, delay: cr.delay, ease: [0.32, 0.05, 0.28, 1] }}
                    />
                  </g>
                ))}
              </svg>

              {/* Unique Curved-Top / Razor-Sharp-Square-Bottom Portal Door */}
              <div
                style={{
                  animation: doorShake ? 'd31-lock-shake 0.3s ease-in-out' : undefined,
                }}
                className="relative z-10 w-[72vw] max-w-[276px] h-[52vh] max-h-[416px] flex items-center justify-center"
              >
                {/* Slow glowing golden crack outline sketching the unique portal shape */}
                <svg
                  viewBox="0 0 260 390"
                  className="pointer-events-none absolute inset-0 w-full h-full z-30 overflow-visible"
                >
                  <defs>
                    <linearGradient id="d31FrameGold" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#fffbeb" />
                      <stop offset="45%" stopColor="#fbbf24" />
                      <stop offset="100%" stopColor="#b45309" />
                    </linearGradient>
                  </defs>
                  {/* Curved top arch + sharp crisp square bottom base */}
                  <motion.path
                    d="M 10,382 L 10,126 C 10,48 64,12 130,12 C 196,12 250,48 250,126 L 250,382 Z"
                    fill="none"
                    stroke="url(#d31FrameGold)"
                    strokeWidth="5"
                    strokeLinejoin="miter"
                    initial={{ pathLength: 0, opacity: 0.95 }}
                    animate={{ pathLength: 1, opacity: isDoorOpen ? 0 : 1 }}
                    transition={{ duration: 3.4, ease: [0.28, 0.04, 0.25, 1] }}
                    style={{ filter: 'drop-shadow(0 0 14px rgba(251,191,36,0.9))' }}
                  />
                  {/* Center seam crack glowing right down the middle */}
                  <motion.line
                    x1="130"
                    y1="14"
                    x2="130"
                    y2="380"
                    stroke="#fef08a"
                    strokeWidth="2.8"
                    initial={{ pathLength: 0, opacity: 0.9 }}
                    animate={{ pathLength: 1, opacity: isDoorOpen ? 0 : 0.92 }}
                    transition={{ duration: 2.1, delay: 1.5, ease: 'easeOut' }}
                    style={{ filter: 'drop-shadow(0 0 10px rgba(254,240,138,0.85))' }}
                  />
                </svg>

                {/* Solid Ornate Obsidian & Molten Gold Portal Door (Curved Top, Sharp Square Bottom!) */}
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: isSolidDoor ? 1 : 0 }}
                  transition={{ duration: 0.55 }}
                  className="relative w-full h-full rounded-t-[136px] rounded-b-none p-[8px]"
                  style={{
                    background:
                      'linear-gradient(155deg, #fef9c3 0%, #f59e0b 28%, #451a03 62%, #d97706 100%)',
                    boxShadow:
                      stage === 'flash'
                        ? '0 0 120px rgba(254,240,138,0.95), 0 0 48px rgba(255,255,255,0.95)'
                        : '0 0 58px rgba(245,158,11,0.38), 0 28px 64px rgba(0,0,0,0.92)',
                  }}
                >
                  {/* PURE BLINDING WHITE LIGHT INSIDE THE OPEN PORTAL */}
                  <div className="relative w-full h-full rounded-t-[128px] rounded-b-none overflow-hidden flex bg-white">
                    {/* Left Panel */}
                    <motion.div
                      initial={{ rotateY: 0 }}
                      animate={isDoorOpen ? { rotateY: -112 } : { rotateY: 0 }}
                      transition={{ duration: 1.85, ease: [0.22, 0.8, 0.3, 1] }}
                      style={{
                        transformOrigin: 'left center',
                        background:
                          'linear-gradient(180deg, #1f140d 0%, #3b2010 26%, #1c1009 68%, #0e0704 100%)',
                        borderRight: '2px solid rgba(254, 240, 138, 0.78)',
                      }}
                      className="w-1/2 h-full relative flex flex-col items-center justify-center p-3"
                    >
                      <div className="w-full h-[36%] rounded-t-[48px] border border-amber-300/50 mb-3 bg-gradient-to-b from-amber-400/15 to-transparent" />
                      <div className="w-full h-[46%] rounded-none border border-amber-300/45 bg-gradient-to-b from-amber-500/10 to-transparent" />
                      <div className="absolute right-2.5 top-[52%] w-2.5 h-8 bg-gradient-to-b from-yellow-100 via-amber-400 to-amber-700 shadow-[0_0_8px_rgba(251,191,36,0.65)]" />
                    </motion.div>

                    {/* Right Panel */}
                    <motion.div
                      initial={{ rotateY: 0 }}
                      animate={isDoorOpen ? { rotateY: 112 } : { rotateY: 0 }}
                      transition={{ duration: 1.85, ease: [0.22, 0.8, 0.3, 1] }}
                      style={{
                        transformOrigin: 'right center',
                        background:
                          'linear-gradient(180deg, #1f140d 0%, #3b2010 26%, #1c1009 68%, #0e0704 100%)',
                        borderLeft: '2px solid rgba(254, 240, 138, 0.78)',
                      }}
                      className="w-1/2 h-full relative flex flex-col items-center justify-center p-3"
                    >
                      <div className="w-full h-[36%] rounded-t-[48px] border border-amber-300/50 mb-3 bg-gradient-to-b from-amber-400/15 to-transparent" />
                      <div className="w-full h-[46%] rounded-none border border-amber-300/45 bg-gradient-to-b from-amber-500/10 to-transparent" />
                      <div className="absolute left-2.5 top-[52%] w-2.5 h-8 bg-gradient-to-b from-yellow-100 via-amber-400 to-amber-700 shadow-[0_0_8px_rgba(251,191,36,0.65)]" />
                    </motion.div>

                    {/* Glowing Central Keyhole */}
                    {!isDoorOpen && (
                      <div className="pointer-events-none absolute left-1/2 top-[52%] -translate-x-1/2 -translate-y-1/2 w-11 h-14 rounded-t-full border-2 border-amber-200/85 bg-neutral-950/95 flex flex-col items-center justify-center shadow-[0_0_24px_rgba(253,224,71,0.65)]">
                        <div className="w-3.5 h-3.5 rounded-full bg-amber-300 shadow-[0_0_10px_#fde047]" />
                        <div className="w-2 h-4 -mt-0.5 bg-amber-300" style={{ clipPath: 'polygon(15% 0%, 85% 0%, 100% 100%, 0% 100%)' }} />
                      </div>
                    )}
                  </div>
                </motion.div>

                {/* Summoned Golden Key: spawns out of nowhere -> spins 2-3 times -> snaps into lock ("THADAK!") */}
                {hasKey && (stage === 'key_spin' || stage === 'key_thadak') && (
                  <motion.div
                    initial={{ scale: 0.25, y: 90, rotate: 0, opacity: 0 }}
                    animate={
                      stage === 'key_spin'
                        ? { scale: [0.25, 1.38, 1.1], y: [90, -28, 6], rotate: [0, 720, 1080], opacity: 1 }
                        : { scale: 0.88, y: 6, rotate: 1170, opacity: 1 }
                    }
                    transition={
                      stage === 'key_spin'
                        ? { duration: 1.5, ease: [0.22, 0.85, 0.32, 1] }
                        : { duration: 0.25, ease: 'easeOut' }
                    }
                    className="pointer-events-none absolute left-1/2 top-[52%] -translate-x-1/2 -translate-y-1/2 z-40"
                    style={{ filter: 'drop-shadow(0 0 24px rgba(254,240,138,0.9))' }}
                  >
                    <GoldenKey size={88} />
                  </motion.div>
                )}
              </div>

              {/* Minimal "Door Locked" pill ONLY — ZERO double-tap clue! */}
              {hasKey && stage === 'locked' && lockedLabelVisible && (
                <div className="fixed bottom-14 inset-x-0 z-30 flex justify-center pointer-events-none">
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="px-5 py-2 rounded-full bg-black/82 border border-amber-300/45 text-amber-100 text-[12px] font-bold tracking-[0.22em] uppercase backdrop-blur-sm shadow-xl"
                  >
                    Door Locked
                  </motion.div>
                </div>
              )}

              {/* Flash burst when forged cracks lock into the solid Golden Door */}
              {stage === 'flash' && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: [0, 0.9, 0] }}
                  transition={{ duration: 0.55, ease: 'easeOut' }}
                  className="fixed inset-0 z-40 pointer-events-none"
                  style={{
                    background:
                      'radial-gradient(circle at 50% 52%, rgba(255,255,255,0.96) 0%, rgba(254,240,138,0.68) 34%, transparent 72%)',
                  }}
                />
              )}
            </motion.div>
          )}

          {/* Blinding Pure White Screen passing deep through the Golden Door */}
          <motion.div
            initial={false}
            animate={{ opacity: whiteFlood }}
            transition={{ duration: 1.05, ease: 'easeInOut' }}
            className="fixed inset-0 z-[530] bg-white pointer-events-none"
          />

          {/* ==================== STAGE 6: ORIGINAL HAPPY NEW YEAR 2027 CARD + DISCO LIGHTS + 3D FREE-SPIN ==================== */}
          {stage === 'card' && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.65, ease: 'easeOut' }}
              style={{
                background:
                  'radial-gradient(ellipse at 50% 34%, #2e1065 0%, #100622 52%, #04020a 100%)',
              }}
              className="absolute inset-0 flex flex-col items-center justify-center px-5 overflow-hidden"
            >
              {/* Colorful Sweeping Disco Lights around the Original New Year Card */}
              <div
                style={{
                  transformOrigin: 'top center',
                  animation: 'd31-beam-l 3.8s ease-in-out infinite',
                  background:
                    'linear-gradient(180deg, rgba(250, 204, 21, 0.42) 0%, rgba(236, 72, 153, 0.22) 50%, transparent 100%)',
                  clipPath: 'polygon(42% 0%, 58% 0%, 100% 100%, 0% 100%)',
                }}
                className="pointer-events-none absolute -top-6 left-[8%] w-64 h-[110vh]"
              />
              <div
                style={{
                  transformOrigin: 'top center',
                  animation: 'd31-beam-r 3.2s ease-in-out infinite',
                  background:
                    'linear-gradient(180deg, rgba(56, 189, 248, 0.42) 0%, rgba(168, 85, 247, 0.22) 50%, transparent 100%)',
                  clipPath: 'polygon(42% 0%, 58% 0%, 100% 100%, 0% 100%)',
                }}
                className="pointer-events-none absolute -top-6 right-[8%] w-64 h-[110vh]"
              />

              {/* Sparkling Disco Dots */}
              <div className="absolute inset-0 pointer-events-none overflow-hidden">
                {sparkles.map((sp) => (
                  <span
                    key={sp.id}
                    style={{
                      left: sp.left,
                      top: sp.top,
                      width: sp.size,
                      height: sp.size,
                      backgroundColor: sp.color,
                      boxShadow: `0 0 10px ${sp.color}`,
                      animation: `d31-sparkle ${sp.dur} ease-in-out ${sp.delay} infinite`,
                    }}
                    className="absolute rounded-full"
                  />
                ))}
              </div>

              {/* 3D Interactive Free-Spinning Card Container (swipe/flick left or right!) */}
              <div
                style={{ perspective: '1200px' }}
                onPointerDown={handleCardPointerDown}
                onPointerMove={handleCardPointerMove}
                onPointerUp={handleCardPointerUp}
                onPointerCancel={handleCardPointerUp}
                onPointerLeave={handleCardPointerUp}
                className="relative z-20 pt-4 w-full max-w-[400px] flex justify-center cursor-grab active:cursor-grabbing touch-none"
              >
                <div
                  ref={spinCardElRef}
                  style={{ transformStyle: 'preserve-3d', willChange: 'transform' }}
                  className="relative w-[85vw] max-w-[340px] aspect-[3/4] max-h-[450px]"
                >
                  {/* ===== FRONT FACE: EXACT ORIGINAL CalendarPage.jsx HAPPY NEW YEAR 2027 CARD ===== */}
                  <div
                    style={{ backfaceVisibility: 'hidden' }}
                    className="absolute inset-0"
                  >
                    {/* Original Top Binder Rings */}
                    <div className={`absolute -top-3 left-[13%] w-12 h-4 rounded-t-lg border-t-2 border-l-2 border-r-2 z-10 ${cardBg} ${cardBorder}`} />
                    <div className={`absolute -top-3 right-[13%] w-12 h-4 rounded-t-lg border-t-2 border-l-2 border-r-2 z-10 ${cardBg} ${cardBorder}`} />

                    <div
                      className={`w-full h-full rounded-3xl border-2 shadow-[0_24px_65px_rgba(0,0,0,0.65)] flex flex-col items-center justify-between relative z-20 p-6 text-center overflow-hidden ${cardBg} ${cardBorder}`}
                    >
                      <motion.div className="absolute top-8 left-6 text-yellow-400" animate={{ opacity: [0.2, 1, 0.2], scale: [0.8, 1.2, 0.8], rotate: [0, 90, 180] }} transition={{ repeat: Infinity, duration: 2, ease: 'linear' }}>
                        <Sparkles size={24} />
                      </motion.div>
                      <motion.div className="absolute top-16 right-8 text-yellow-500" animate={{ opacity: [1, 0.2, 1], scale: [1.2, 0.8, 1.2], rotate: [0, -90, -180] }} transition={{ repeat: Infinity, duration: 3, ease: 'linear' }}>
                        <Star size={20} fill="currentColor" />
                      </motion.div>
                      <motion.div className="absolute bottom-24 left-8 text-yellow-500" animate={{ opacity: [0.5, 1, 0.5], scale: [1, 1.3, 1], rotate: [0, 45, 90] }} transition={{ repeat: Infinity, duration: 2.5, ease: 'linear' }}>
                        <Star size={16} fill="currentColor" />
                      </motion.div>
                      <motion.div className="absolute bottom-32 right-6 text-yellow-400" animate={{ opacity: [0.2, 1, 0.2], scale: [0.9, 1.4, 0.9], rotate: [0, -45, -90] }} transition={{ repeat: Infinity, duration: 1.8, ease: 'linear' }}>
                        <Sparkles size={28} />
                      </motion.div>

                      <div className="flex flex-col items-center gap-1 w-full mt-4 z-10">
                        <h1 className={`text-2xl sm:text-3xl font-black leading-none ${textPrimary}`}>
                          CONGRATS!
                        </h1>
                        <p className={`font-bold text-[9px] sm:text-[10px] uppercase tracking-[0.2em] mt-1 ${textSecondary}`}>
                          You successfully reached
                        </p>
                      </div>

                      <motion.div
                        className="flex flex-col items-center justify-center w-full my-auto z-10"
                        animate={{ scale: [1, 1.05, 1] }}
                        transition={{ repeat: Infinity, duration: 2, ease: 'easeInOut' }}
                      >
                        <h1 className={`text-[2.5rem] sm:text-[3rem] font-black leading-[1] tracking-tighter ${textPrimary}`}>
                          HAPPY<br />NEW YEAR
                        </h1>
                        <motion.span
                          className="text-4xl sm:text-5xl font-black text-yellow-500 mt-2 tracking-widest drop-shadow-md"
                          animate={{ color: ['#eab308', '#f59e0b', '#eab308'] }}
                          transition={{ repeat: Infinity, duration: 2 }}
                        >
                          2027
                        </motion.span>
                      </motion.div>

                      <motion.div
                        className={`mb-2 px-6 py-3 rounded-full flex items-center gap-2 shadow-lg z-10 ${pillBg}`}
                        animate={{ y: [0, -5, 0] }}
                        transition={{ repeat: Infinity, duration: 1.5, ease: 'easeInOut' }}
                      >
                        <PartyPopper size={16} className={isDarkMode ? 'text-neutral-900' : 'text-yellow-400'} />
                        <span className={`text-[10px] sm:text-xs font-bold tracking-[0.2em] uppercase ${pillText}`}>
                          Journey Complete
                        </span>
                      </motion.div>
                    </div>
                  </div>

                  {/* ===== BACK FACE: FINAL HEARTFELT MESSAGE ("You are the final touch.") ===== */}
                  <div
                    style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
                    className="absolute inset-0"
                  >
                    <div className="absolute -top-3 left-[13%] w-12 h-4 rounded-t-lg border-t-2 border-l-2 border-r-2 border-amber-300/70 bg-[#140e1f] z-10" />
                    <div className="absolute -top-3 right-[13%] w-12 h-4 rounded-t-lg border-t-2 border-l-2 border-r-2 border-amber-300/70 bg-[#140e1f] z-10" />

                    <div
                      style={{
                        background:
                          'linear-gradient(165deg, #271a0d 0%, #110c1a 58%, #07050c 100%)',
                      }}
                      className="w-full h-full rounded-3xl border-2 border-amber-300/65 shadow-[0_24px_65px_rgba(0,0,0,0.75)] flex flex-col items-center justify-between p-7 text-center relative z-20"
                    >
                      <span className="text-[10px] font-bold tracking-[0.28em] uppercase text-amber-300/85 mt-2">
                        December 31, 2026
                      </span>

                      <div className="flex flex-col items-center">
                        <h2 className="text-2xl font-black tracking-tight text-amber-100">
                          Thank You for 100 Days
                        </h2>
                        <p className="mt-4 text-[13.5px] font-medium text-amber-50/90 leading-relaxed">
                          Every single card you tore brought us to this moment. Thank you for completing this 100 Days Calendar.
                        </p>
                        {isTanglish && (
                          <p className="mt-2.5 text-[12.5px] font-medium text-amber-200/85 leading-relaxed">
                            100 days calendar-a mudichadhuku romba nandri! Puthiya nambikkaiyoda 2027-la kalakkunga.
                          </p>
                        )}
                        <div className="my-5 h-px w-16 bg-amber-300/50" />
                        <p className="text-lg font-black tracking-wide text-amber-300 drop-shadow-[0_0_16px_rgba(251,191,36,0.45)]">
                          You are the final touch.
                        </p>
                      </div>

                      <span className="text-[9.5px] font-bold tracking-[0.24em] uppercase text-amber-200/60">
                        Happy New Year 2027
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Subtle swipe-to-spin hint & Close button */}
              <p className="relative z-20 mt-6 text-[11px] font-semibold tracking-[0.2em] uppercase text-amber-200/75">
                Swipe card to spin ↻
              </p>

              <button
                type="button"
                onClick={onClose}
                className="relative z-20 mt-4 px-6 py-2 rounded-full border border-white/25 bg-white/10 hover:bg-white/20 text-white text-[11px] font-bold tracking-[0.2em] uppercase cursor-pointer transition active:scale-95"
              >
                Close
              </button>
            </motion.div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
