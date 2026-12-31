import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import GoldenKey from './GoldenKey';

const playForgeShimmer = () => {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 1.55);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.045, now + 0.5);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 1.75);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 1.8);
  } catch {}
};

const playUnlockSound = () => {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    [330, 440, 554.37, 659.25].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.085);
      g.gain.setValueAtTime(0.0001, now + i * 0.085);
      g.gain.linearRampToValueAtTime(0.055, now + i * 0.085 + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.085 + 1.15);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + i * 0.085);
      osc.stop(now + i * 0.085 + 1.2);
    });
  } catch {}
};

const playDoorBurst = () => {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    [261.63, 329.63, 392.0, 523.25, 659.25, 783.99].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.075);
      g.gain.setValueAtTime(0.0001, now + i * 0.075);
      g.gain.linearRampToValueAtTime(0.06, now + i * 0.075 + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.075 + 1.9);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + i * 0.075);
      osc.stop(now + i * 0.075 + 1.95);
    });
  } catch {}
};

const fireDiscoConfetti = () => {
  try {
    const colors = ['#fef08a', '#f59e0b', '#ec4899', '#38bdf8', '#a855f7', '#ffffff'];
    confetti({ particleCount: 95, spread: 84, startVelocity: 42, origin: { y: 0.52 }, colors, zIndex: 640 });
    setTimeout(() => {
      confetti({ particleCount: 55, angle: 60, spread: 70, origin: { x: 0, y: 0.6 }, colors, zIndex: 640 });
      confetti({ particleCount: 55, angle: 120, spread: 70, origin: { x: 1, y: 0.6 }, colors, zIndex: 640 });
    }, 340);
  } catch {}
};

const SIDE_BARS = [
  { h: 38, col: '#f59e0b', dur: '0.68s', delay: '0s' },
  { h: 64, col: '#ec4899', dur: '0.52s', delay: '0.12s' },
  { h: 48, col: '#38bdf8', dur: '0.74s', delay: '0.24s' },
  { h: 72, col: '#a855f7', dur: '0.58s', delay: '0.08s' },
  { h: 42, col: '#fde047', dur: '0.64s', delay: '0.18s' },
];

export default function Dec31FinalEnding({ isOpen, hasKey = false, globalLang = 'english', onClose }) {
  // Stages: 'forming_door' -> 'door_flash' -> 'door_locked' -> 'unlocking' -> 'door_opening' -> 'gold_card' -> 'disco_card'
  const [stage, setStage] = useState('forming_door');
  const [showKeyHint, setShowKeyHint] = useState(false);
  const [doorShake, setDoorShake] = useState(false);
  const [whiteVeil, setWhiteVeil] = useState(0);

  const timersRef = useRef([]);
  const lastTapRef = useRef(0);
  const isTanglish = globalLang !== 'english';

  const clearTimers = () => {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
  };

  const startOpeningFlow = (withKey) => {
    clearTimers();
    const q = (ms, fn) => timersRef.current.push(setTimeout(fn, ms));

    const openAndZoom = () => {
      setStage('door_opening');
      playDoorBurst();
      // Gradually wash the entire screen pure glowing white as we fly straight through the doorway!
      q(520, () => setWhiteVeil(1));
      q(1750, () => {
        setStage('gold_card');
        setWhiteVeil(0);
      });
      // Golden New Year card shimmers cleanly, then bursts into vibrant Disco celebration!
      q(3950, () => {
        setStage('disco_card');
        fireDiscoConfetti();
        if (navigator.vibrate) navigator.vibrate([32, 22, 40]);
      });
    };

    if (withKey) {
      setShowKeyHint(false);
      setStage('unlocking');
      playUnlockSound();
      if (navigator.vibrate) navigator.vibrate([22, 24]);
      q(980, openAndZoom);
    } else {
      openAndZoom();
    }
  };

  const beginSequence = () => {
    clearTimers();
    setStage('forming_door');
    setShowKeyHint(false);
    setDoorShake(false);
    setWhiteVeil(0);
    playForgeShimmer();

    const q = (ms, fn) => timersRef.current.push(setTimeout(fn, ms));
    // Golden lines converge from all 4 edges -> bright flash reveal -> locked door!
    q(1850, () => {
      setStage('door_flash');
      if (navigator.vibrate) navigator.vibrate([18, 22]);
    });
    q(2300, () => {
      if (hasKey) {
        setStage('door_locked');
      } else {
        // Non-key holders: Golden Door smoothly opens automatically — no key barrier!
        setStage('door_locked');
        q(420, () => startOpeningFlow(false));
      }
    });
  };

  useEffect(() => {
    if (!isOpen) {
      clearTimers();
      return;
    }
    beginSequence();
    return clearTimers;
  }, [isOpen, hasKey]);

  const handleLockedDoorTap = () => {
    if (!hasKey || stage !== 'door_locked') return;
    const now = performance.now();
    if (now - lastTapRef.current < 420) {
      lastTapRef.current = 0;
      startOpeningFlow(true);
    } else {
      lastTapRef.current = now;
      setShowKeyHint(true);
      setDoorShake(true);
      setTimeout(() => setDoorShake(false), 320);
      if (navigator.vibrate) navigator.vibrate(14);
    }
  };

  const sparkles = useMemo(
    () =>
      Array.from({ length: 28 }, (_, i) => ({
        id: i,
        left: `${5 + ((i * 37) % 90)}%`,
        top: `${6 + ((i * 29) % 86)}%`,
        size: i % 4 === 0 ? 4 : i % 2 === 0 ? 2.6 : 1.8,
        delay: `${(i * 0.25).toFixed(2)}s`,
        dur: `${2.2 + (i % 4) * 0.65}s`,
        color: i % 3 === 0 ? '#fef08a' : i % 3 === 1 ? '#f9a8d4' : '#7dd3fc',
      })),
    []
  );

  const isDoorOpen = stage === 'door_opening';
  const showDoorScene =
    stage === 'forming_door' ||
    stage === 'door_flash' ||
    stage === 'door_locked' ||
    stage === 'unlocking' ||
    stage === 'door_opening';
  const isSolidDoor = stage !== 'forming_door';

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35 }}
          className="fixed inset-0 z-[520] overflow-hidden select-none flex items-center justify-center bg-black"
        >
          <style>{`
            @keyframes d31-sparkle {
              0%, 100% { transform: scale(0.7); opacity: 0.2; }
              50%      { transform: scale(1.3) translate3d(0, -8px, 0); opacity: 0.95; }
            }
            @keyframes d31-lock-shake {
              0%, 100% { transform: translate3d(0, 0, 0); }
              20%      { transform: translate3d(-5px, 0, 0); }
              45%      { transform: translate3d(5px, 0, 0); }
              70%      { transform: translate3d(-3px, 0, 0); }
            }
            @keyframes d31-gold-sheen {
              0%   { background-position: -180% 50%; }
              100% { background-position: 220% 50%; }
            }
            @keyframes d31-beam-sweep-l {
              0%, 100% { transform: rotate(-28deg); opacity: 0.42; }
              50%      { transform: rotate(18deg); opacity: 0.72; }
            }
            @keyframes d31-beam-sweep-r {
              0%, 100% { transform: rotate(28deg); opacity: 0.42; }
              50%      { transform: rotate(-18deg); opacity: 0.72; }
            }
            @keyframes d31-disco-spin {
              0%   { background-position: 0% 50%; }
              100% { background-position: 200% 50%; }
            }
            @keyframes d31-eq-bounce {
              0%, 100% { transform: scaleY(0.3); }
              50%      { transform: scaleY(1); }
            }
            @keyframes d31-card-dance {
              0%, 100% { transform: rotate(-1deg) translateY(0px); }
              50%      { transform: rotate(1deg) translateY(-4px); }
            }
          `}</style>

          {/* ==================== STAGE 1–4: BLACK SCREEN -> GOLDEN LINES FORGE DOOR -> FLASH -> LOCK -> WHITE ZOOM ==================== */}
          {showDoorScene && (
            <motion.div
              onClick={handleLockedDoorTap}
              onDoubleClick={() => hasKey && stage === 'door_locked' && startOpeningFlow(true)}
              animate={isDoorOpen ? { scale: 4.1 } : { scale: 1 }}
              transition={isDoorOpen ? { duration: 1.55, ease: [0.46, 0.02, 0.25, 1] } : { duration: 0.2 }}
              style={{ perspective: '1100px', transformOrigin: '50% 52%' }}
              className={`absolute inset-0 bg-black flex flex-col items-center justify-center overflow-hidden ${
                hasKey && stage === 'door_locked' ? 'cursor-pointer' : 'pointer-events-none'
              }`}
            >
              {/* Golden light lines sweeping IN from all 4 outer edges of the screen! */}
              {stage === 'forming_door' && (
                <div className="absolute inset-0 pointer-events-none overflow-hidden">
                  {/* Top edge beam -> door top */}
                  <motion.div
                    initial={{ scaleY: 0, opacity: 0.9 }}
                    animate={{ scaleY: [0, 1, 0], opacity: [0.2, 1, 0] }}
                    transition={{ duration: 1.65, times: [0, 0.6, 1], ease: [0.22, 1, 0.36, 1] }}
                    style={{
                      transformOrigin: 'top center',
                      background: 'linear-gradient(180deg, #fef08a 0%, #f59e0b 65%, transparent 100%)',
                      boxShadow: '0 0 18px #fbbf24',
                    }}
                    className="absolute top-0 left-1/2 -translate-x-1/2 w-[3px] h-[34vh]"
                  />
                  {/* Bottom edge beam -> door bottom */}
                  <motion.div
                    initial={{ scaleY: 0, opacity: 0.9 }}
                    animate={{ scaleY: [0, 1, 0], opacity: [0.2, 1, 0] }}
                    transition={{ duration: 1.65, times: [0, 0.6, 1], ease: [0.22, 1, 0.36, 1] }}
                    style={{
                      transformOrigin: 'bottom center',
                      background: 'linear-gradient(0deg, #fef08a 0%, #f59e0b 65%, transparent 100%)',
                      boxShadow: '0 0 18px #fbbf24',
                    }}
                    className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[3px] h-[32vh]"
                  />
                  {/* Left edge beam -> door left */}
                  <motion.div
                    initial={{ scaleX: 0, opacity: 0.9 }}
                    animate={{ scaleX: [0, 1, 0], opacity: [0.2, 1, 0] }}
                    transition={{ duration: 1.65, times: [0, 0.6, 1], ease: [0.22, 1, 0.36, 1] }}
                    style={{
                      transformOrigin: 'left center',
                      background: 'linear-gradient(90deg, #fef08a 0%, #f59e0b 65%, transparent 100%)',
                      boxShadow: '0 0 18px #fbbf24',
                    }}
                    className="absolute left-0 top-1/2 -translate-y-1/2 h-[3px] w-[42vw]"
                  />
                  {/* Right edge beam -> door right */}
                  <motion.div
                    initial={{ scaleX: 0, opacity: 0.9 }}
                    animate={{ scaleX: [0, 1, 0], opacity: [0.2, 1, 0] }}
                    transition={{ duration: 1.65, times: [0, 0.6, 1], ease: [0.22, 1, 0.36, 1] }}
                    style={{
                      transformOrigin: 'right center',
                      background: 'linear-gradient(270deg, #fef08a 0%, #f59e0b 65%, transparent 100%)',
                      boxShadow: '0 0 18px #fbbf24',
                    }}
                    className="absolute right-0 top-1/2 -translate-y-1/2 h-[3px] w-[42vw]"
                  />
                </div>
              )}

              {/* Subtle "I think you need key, right?" reminder when user taps the locked door */}
              <div className="h-14 mb-3 flex flex-col items-center justify-end text-center z-20">
                {hasKey && stage === 'door_locked' && showKeyHint && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3 }}
                  >
                    <p className="text-[15px] font-bold tracking-wide text-amber-100 drop-shadow-[0_0_12px_rgba(251,191,36,0.5)]">
                      I think you need key, right?
                    </p>
                    <p className="mt-0.5 text-[10.5px] font-semibold tracking-[0.2em] uppercase text-amber-300/80">
                      Double-tap the door
                    </p>
                  </motion.div>
                )}
              </div>

              {/* Forged Arched Golden Double Door */}
              <div
                style={{
                  animation: doorShake ? 'd31-lock-shake 0.3s ease-in-out' : undefined,
                }}
                className="relative w-[248px] sm:w-[276px] h-[396px] sm:h-[430px] flex items-center justify-center"
              >
                {/* SVG Golden Outline Sketch that draws the door from golden light lines! */}
                <svg
                  viewBox="0 0 260 410"
                  className="pointer-events-none absolute inset-0 w-full h-full z-30 overflow-visible"
                >
                  <defs>
                    <linearGradient id="d31GoldLine" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#fef9c3" />
                      <stop offset="50%" stopColor="#f59e0b" />
                      <stop offset="100%" stopColor="#fde047" />
                    </linearGradient>
                  </defs>
                  {/* Outer arched door frame drawn smoothly by golden light */}
                  <motion.path
                    d="M 10,400 L 10,140 A 120,120 0 0,1 250,140 L 250,400 Z"
                    fill="none"
                    stroke="url(#d31GoldLine)"
                    strokeWidth="4.5"
                    strokeLinejoin="round"
                    initial={{ pathLength: 0, opacity: 0.9 }}
                    animate={{ pathLength: 1, opacity: isDoorOpen ? 0 : 1 }}
                    transition={{ duration: 1.55, ease: [0.35, 0, 0.25, 1] }}
                    style={{ filter: 'drop-shadow(0 0 12px rgba(251,191,36,0.9))' }}
                  />
                  {/* Center dividing golden line */}
                  <motion.line
                    x1="130"
                    y1="20"
                    x2="130"
                    y2="400"
                    stroke="url(#d31GoldLine)"
                    strokeWidth="3"
                    initial={{ pathLength: 0, opacity: 0.9 }}
                    animate={{ pathLength: 1, opacity: isDoorOpen ? 0 : 0.95 }}
                    transition={{ duration: 1.1, delay: 0.55, ease: 'easeOut' }}
                    style={{ filter: 'drop-shadow(0 0 8px rgba(253,224,71,0.85))' }}
                  />
                </svg>

                {/* Solid Ornate Golden Double Door (fades in with bright golden flash!) */}
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: isSolidDoor ? 1 : 0 }}
                  transition={{ duration: 0.35 }}
                  className="relative w-full h-full rounded-t-[130px] p-[9px]"
                  style={{
                    background:
                      'linear-gradient(155deg, #fef08a 0%, #d97706 32%, #78350f 68%, #f59e0b 100%)',
                    boxShadow:
                      stage === 'door_flash'
                        ? '0 0 110px rgba(254, 240, 138, 0.95), 0 0 45px rgba(255, 255, 255, 0.9)'
                        : '0 0 56px rgba(245, 158, 11, 0.42), 0 28px 64px rgba(0, 0, 0, 0.9)',
                  }}
                >
                  {/* PURE BLINDING WHITE LIGHT INSIDE THE DOORWAY */}
                  <div className="relative w-full h-full rounded-t-[121px] overflow-hidden flex bg-white">
                    {/* Left Golden Panel */}
                    <motion.div
                      initial={{ rotateY: 0 }}
                      animate={isDoorOpen ? { rotateY: -108 } : { rotateY: 0 }}
                      transition={{ duration: 1.15, ease: [0.22, 0.85, 0.32, 1] }}
                      style={{
                        transformOrigin: 'left center',
                        background:
                          'linear-gradient(180deg, #92400e 0%, #b45309 22%, #78350f 60%, #451a03 100%)',
                        borderRight: '2px solid rgba(254, 240, 138, 0.72)',
                      }}
                      className="w-1/2 h-full relative flex flex-col items-center justify-center p-3"
                    >
                      <div className="w-full h-[38%] rounded-t-[44px] border-2 border-amber-300/45 mb-3" />
                      <div className="w-full h-[42%] rounded-md border-2 border-amber-300/45" />
                      <div className="absolute right-2.5 top-[52%] w-2.5 h-8 rounded-full bg-gradient-to-b from-yellow-200 via-amber-400 to-amber-700 shadow-md" />
                    </motion.div>

                    {/* Right Golden Panel */}
                    <motion.div
                      initial={{ rotateY: 0 }}
                      animate={isDoorOpen ? { rotateY: 108 } : { rotateY: 0 }}
                      transition={{ duration: 1.15, ease: [0.22, 0.85, 0.32, 1] }}
                      style={{
                        transformOrigin: 'right center',
                        background:
                          'linear-gradient(180deg, #92400e 0%, #b45309 22%, #78350f 60%, #451a03 100%)',
                        borderLeft: '2px solid rgba(254, 240, 138, 0.72)',
                      }}
                      className="w-1/2 h-full relative flex flex-col items-center justify-center p-3"
                    >
                      <div className="w-full h-[38%] rounded-t-[44px] border-2 border-amber-300/45 mb-3" />
                      <div className="w-full h-[42%] rounded-md border-2 border-amber-300/45" />
                      <div className="absolute left-2.5 top-[52%] w-2.5 h-8 rounded-full bg-gradient-to-b from-yellow-200 via-amber-400 to-amber-700 shadow-md" />
                    </motion.div>

                    {/* Center Glowing Keyhole */}
                    {!isDoorOpen && (
                      <div className="pointer-events-none absolute left-1/2 top-[52%] -translate-x-1/2 -translate-y-1/2 w-10 h-14 rounded-full border-2 border-amber-200/85 bg-neutral-950/90 flex flex-col items-center justify-center shadow-[0_0_24px_rgba(253,224,71,0.65)]">
                        <div className="w-3.5 h-3.5 rounded-full bg-amber-300 shadow-[0_0_10px_#fde047]" />
                        <div className="w-2 h-4 -mt-0.5 bg-amber-300" style={{ clipPath: 'polygon(15% 0%, 85% 0%, 100% 100%, 0% 100%)' }} />
                      </div>
                    )}

                    {/* Summoned Golden Key flies in and turns on double-tap! */}
                    {hasKey && stage === 'unlocking' && (
                      <motion.div
                        initial={{ y: 120, scale: 1.15, rotate: 0, opacity: 0 }}
                        animate={{ y: 6, scale: 0.92, rotate: 90, opacity: 1 }}
                        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                        className="pointer-events-none absolute left-1/2 top-[52%] -translate-x-1/2 -translate-y-1/2 z-30"
                      >
                        <GoldenKey size={80} />
                      </motion.div>
                    )}
                  </div>
                </motion.div>
              </div>

              {/* Bright Golden Flash Burst right when the forged lines snap into the solid door */}
              {stage === 'door_flash' && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: [0, 0.85, 0] }}
                  transition={{ duration: 0.45, ease: 'easeOut' }}
                  className="fixed inset-0 z-40 pointer-events-none"
                  style={{
                    background:
                      'radial-gradient(circle at 50% 52%, rgba(255,255,255,0.95) 0%, rgba(254,240,138,0.65) 36%, transparent 72%)',
                  }}
                />
              )}
            </motion.div>
          )}

          {/* Pure Blinding White Screen Transition as we pass through the Open Golden Door */}
          <motion.div
            initial={false}
            animate={{ opacity: whiteVeil }}
            transition={{ duration: 0.72, ease: 'easeInOut' }}
            className="fixed inset-0 z-[530] bg-white pointer-events-none"
          />

          {/* ==================== STAGE 5: SHIMMERING PURE GOLD NEW YEAR 2027 CARD ==================== */}
          {stage === 'gold_card' && (
            <motion.div
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.08 }}
              transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
              style={{
                background:
                  'radial-gradient(ellipse at 50% 45%, rgba(120, 82, 14, 0.55) 0%, rgba(16, 10, 4, 0.98) 64%, #050302 100%)',
              }}
              className="absolute inset-0 flex items-center justify-center px-6"
            >
              <div
                className="relative w-[82vw] max-w-[330px] aspect-[3/4] max-h-[440px] rounded-3xl p-[3px] shadow-[0_0_85px_rgba(251,191,36,0.5)]"
                style={{
                  background: 'linear-gradient(145deg, #fef9c3, #f59e0b, #78350f, #fde047)',
                }}
              >
                <div
                  className="relative w-full h-full rounded-[21px] flex flex-col items-center justify-center px-6 text-center overflow-hidden"
                  style={{
                    background:
                      'linear-gradient(160deg, #fde68a 0%, #f59e0b 38%, #b45309 74%, #78350f 100%)',
                  }}
                >
                  {/* Animated sweeping foil gleam */}
                  <div
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(115deg, transparent 30%, rgba(255,255,255,0.55) 50%, transparent 70%)',
                      backgroundSize: '200% 100%',
                      animation: 'd31-gold-sheen 2.1s ease-in-out infinite',
                    }}
                  />
                  <span className="relative z-10 text-[10px] font-black tracking-[0.34em] uppercase text-amber-950/80 mb-2">
                    January 1
                  </span>
                  <h1 className="relative z-10 text-4xl font-black tracking-tight text-white drop-shadow-[0_4px_18px_rgba(120,53,15,0.75)] leading-tight">
                    Happy<br />New Year
                  </h1>
                  <p className="relative z-10 mt-2 text-3xl font-black tracking-[0.2em] text-amber-50 drop-shadow-[0_2px_12px_rgba(120,53,15,0.75)]">
                    2027
                  </p>
                </div>
              </div>
            </motion.div>
          )}

          {/* ==================== STAGE 6: DISCO HAPPY NEW YEAR 2027 CARD ==================== */}
          {stage === 'disco_card' && (
            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              style={{
                background:
                  'radial-gradient(ellipse at 50% 28%, #2e1065 0%, #110726 52%, #05020d 100%)',
              }}
              className="absolute inset-0 flex flex-col items-center justify-center px-5 overflow-hidden"
            >
              {/* Sweeping Disco Spotlights */}
              <div
                style={{
                  transformOrigin: 'top center',
                  animation: 'd31-beam-sweep-l 3.5s ease-in-out infinite',
                  background:
                    'linear-gradient(180deg, rgba(250, 204, 21, 0.45) 0%, rgba(236, 72, 153, 0.22) 48%, transparent 100%)',
                  clipPath: 'polygon(42% 0%, 58% 0%, 100% 100%, 0% 100%)',
                }}
                className="pointer-events-none absolute -top-6 left-[10%] w-64 h-[110vh]"
              />
              <div
                style={{
                  transformOrigin: 'top center',
                  animation: 'd31-beam-sweep-r 3.1s ease-in-out infinite',
                  background:
                    'linear-gradient(180deg, rgba(56, 189, 248, 0.42) 0%, rgba(168, 85, 247, 0.22) 48%, transparent 100%)',
                  clipPath: 'polygon(42% 0%, 58% 0%, 100% 100%, 0% 100%)',
                }}
                className="pointer-events-none absolute -top-6 right-[10%] w-64 h-[110vh]"
              />

              {/* Glittering Disco Sparkles */}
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

              {/* Spinning Mini Disco Ball */}
              <div className="relative z-10 flex flex-col items-center -mt-4 mb-4">
                <div className="w-[2px] h-8 bg-gradient-to-b from-white/10 to-amber-200/80" />
                <div
                  className="w-12 h-12 rounded-full border border-white/60 shadow-[0_0_28px_rgba(253,224,71,0.65),0_0_52px_rgba(236,72,153,0.45)]"
                  style={{
                    backgroundImage:
                      'repeating-linear-gradient(90deg, #fff 0 6px, #cbd5e1 6px 12px, #fde047 12px 18px, #e879f9 18px 24px, #38bdf8 24px 30px)',
                    backgroundSize: '200% 100%',
                    animation: 'd31-disco-spin 2.2s linear infinite',
                  }}
                />
              </div>

              {/* Side Dancing Disco Equalizer Light Bars */}
              <div className="pointer-events-none fixed left-3 bottom-16 z-10 flex items-end gap-1.5 opacity-85">
                {SIDE_BARS.map((b, i) => (
                  <span
                    key={`l-${i}`}
                    style={{
                      height: b.h,
                      backgroundColor: b.col,
                      boxShadow: `0 0 10px ${b.col}`,
                      transformOrigin: 'bottom center',
                      animation: `d31-eq-bounce ${b.dur} ease-in-out ${b.delay} infinite`,
                    }}
                    className="w-1.5 rounded-full"
                  />
                ))}
              </div>
              <div className="pointer-events-none fixed right-3 bottom-16 z-10 flex items-end gap-1.5 opacity-85">
                {[...SIDE_BARS].reverse().map((b, i) => (
                  <span
                    key={`r-${i}`}
                    style={{
                      height: b.h,
                      backgroundColor: b.col,
                      boxShadow: `0 0 10px ${b.col}`,
                      transformOrigin: 'bottom center',
                      animation: `d31-eq-bounce ${b.dur} ease-in-out ${b.delay} infinite`,
                    }}
                    className="w-1.5 rounded-full"
                  />
                ))}
              </div>

              {/* Normal Dancing Disco Happy New Year 2027 Card (Fresh, non-repetitive motivation!) */}
              <div
                style={{ animation: 'd31-card-dance 2.6s ease-in-out infinite' }}
                className="relative z-20 w-full max-w-[354px] rounded-3xl p-[2px] shadow-[0_24px_70px_rgba(0,0,0,0.82)]"
              >
                <div
                  className="rounded-3xl p-[2px]"
                  style={{
                    backgroundImage:
                      'linear-gradient(120deg, #fde047, #ec4899, #38bdf8, #a855f7, #fde047)',
                    backgroundSize: '200% 100%',
                    animation: 'd31-disco-spin 3.2s linear infinite',
                  }}
                >
                  <div
                    className="rounded-[22px] px-6 py-7 text-center backdrop-blur-md"
                    style={{
                      background:
                        'linear-gradient(165deg, rgba(24, 14, 46, 0.94) 0%, rgba(11, 7, 22, 0.97) 100%)',
                    }}
                  >
                    <span className="inline-block text-[10px] font-black tracking-[0.28em] uppercase text-amber-300 mb-2">
                      100 Days Complete · 2027
                    </span>

                    <h1
                      style={{
                        backgroundImage:
                          'linear-gradient(90deg, #fef08a, #f472b6, #38bdf8, #fef08a)',
                        backgroundSize: '200% 100%',
                        animation: 'd31-disco-spin 2.8s linear infinite',
                      }}
                      className="text-4xl font-black tracking-tight bg-clip-text text-transparent leading-tight"
                    >
                      Happy New Year
                    </h1>
                    <p className="mt-1 text-3xl font-black tracking-[0.18em] text-amber-200 drop-shadow-[0_0_20px_rgba(251,191,36,0.55)]">
                      2027
                    </p>

                    <p className="mt-4 text-[13.5px] font-medium text-amber-50/92 leading-relaxed">
                      Every page brought you here. Step into 2027 boldly — make it your best year yet.
                    </p>
                    {isTanglish && (
                      <p className="mt-2 text-[12.5px] font-medium text-pink-200/90 leading-relaxed">
                        100 days mudichiteenga! Puthiya nambikkaiyoda 2027-la kalakkuvanga!
                      </p>
                    )}

                    <div className="my-4 h-px w-20 mx-auto bg-gradient-to-r from-transparent via-amber-300/70 to-transparent" />

                    <p className="text-[16.5px] font-black tracking-wide text-amber-300 drop-shadow-[0_0_16px_rgba(251,191,36,0.45)]">
                      You are the final touch.
                    </p>

                    <div className="mt-6 flex items-center justify-center gap-2.5">
                      <button
                        type="button"
                        onClick={beginSequence}
                        className="px-5 py-2 rounded-full bg-gradient-to-r from-amber-300 via-pink-400 to-sky-300 text-neutral-950 font-black text-[11px] tracking-[0.18em] uppercase cursor-pointer transition active:scale-95"
                      >
                        Replay
                      </button>
                      <button
                        type="button"
                        onClick={onClose}
                        className="px-5 py-2 rounded-full border border-white/30 bg-white/10 hover:bg-white/20 text-white text-[11px] font-bold tracking-[0.18em] uppercase cursor-pointer transition active:scale-95"
                      >
                        Close
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
