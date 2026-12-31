import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import GoldenKey from './GoldenKey';

const playUnlockSound = () => {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    // Crisp mechanical click + warm glowing door chime
    [330, 440, 554.37, 659.25].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.09);
      g.gain.setValueAtTime(0.0001, now + i * 0.09);
      g.gain.linearRampToValueAtTime(0.055, now + i * 0.09 + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.09 + 1.1);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + i * 0.09);
      osc.stop(now + i * 0.09 + 1.15);
    });
  } catch {}
};

const playCelebrationFanfare = () => {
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
      g.gain.linearRampToValueAtTime(0.065, now + i * 0.075 + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.075 + 1.8);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + i * 0.075);
      osc.stop(now + i * 0.075 + 1.85);
    });
  } catch {}
};

const fireDiscoConfetti = () => {
  try {
    const colors = ['#fef08a', '#f59e0b', '#ec4899', '#38bdf8', '#a855f7', '#ffffff'];
    confetti({ particleCount: 95, spread: 80, startVelocity: 42, origin: { y: 0.52 }, colors, zIndex: 620 });
    setTimeout(() => {
      confetti({ particleCount: 55, angle: 60, spread: 68, origin: { x: 0, y: 0.62 }, colors, zIndex: 620 });
      confetti({ particleCount: 55, angle: 120, spread: 68, origin: { x: 1, y: 0.62 }, colors, zIndex: 620 });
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
  // Stages: 'door_closed' -> 'unlocking' -> 'door_opening' -> 'disco_card'
  const [stage, setStage] = useState('door_closed');
  const timersRef = useRef([]);
  const lastTapRef = useRef(0);
  const isTanglish = globalLang !== 'english';

  const clearTimers = () => {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
  };

  const triggerDoorOpenSequence = (withKeyAnim) => {
    clearTimers();
    const queue = (ms, fn) => timersRef.current.push(setTimeout(fn, ms));

    if (withKeyAnim) {
      setStage('unlocking');
      playUnlockSound();
      if (navigator.vibrate) navigator.vibrate([24, 22]);
      queue(950, () => {
        setStage('door_opening');
      });
      queue(2550, () => {
        setStage('disco_card');
        playCelebrationFanfare();
        fireDiscoConfetti();
        if (navigator.vibrate) navigator.vibrate([32, 24, 42]);
      });
    } else {
      setStage('door_opening');
      playUnlockSound();
      queue(1550, () => {
        setStage('disco_card');
        playCelebrationFanfare();
        fireDiscoConfetti();
      });
    }
  };

  useEffect(() => {
    if (!isOpen) {
      clearTimers();
      return;
    }
    if (hasKey) {
      setStage('door_closed');
    } else {
      // No key needed -> Golden Door smoothly opens right away and zooms in!
      setStage('door_closed');
      timersRef.current.push(setTimeout(() => triggerDoorOpenSequence(false), 450));
    }
    return clearTimers;
  }, [isOpen, hasKey]);

  const handleDoorTap = () => {
    if (!hasKey || stage !== 'door_closed') return;
    const now = performance.now();
    // Double-tap (or double-click) within 420ms unlocks the Golden Door!
    if (now - lastTapRef.current < 420) {
      lastTapRef.current = 0;
      triggerDoorOpenSequence(true);
    } else {
      lastTapRef.current = now;
      if (navigator.vibrate) navigator.vibrate(10);
    }
  };

  const handleReplay = () => {
    clearTimers();
    if (hasKey) setStage('door_closed');
    else {
      setStage('door_closed');
      timersRef.current.push(setTimeout(() => triggerDoorOpenSequence(false), 380));
    }
  };

  const sparkles = useMemo(
    () =>
      Array.from({ length: 26 }, (_, i) => ({
        id: i,
        left: `${6 + ((i * 37) % 88)}%`,
        top: `${6 + ((i * 29) % 86)}%`,
        size: i % 4 === 0 ? 4 : i % 2 === 0 ? 2.6 : 1.8,
        delay: `${(i * 0.28).toFixed(2)}s`,
        dur: `${2.2 + (i % 4) * 0.65}s`,
        color: i % 3 === 0 ? '#fef08a' : i % 3 === 1 ? '#f9a8d4' : '#7dd3fc',
      })),
    []
  );

  const isDoorOpen = stage === 'door_opening';

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.4, ease: 'easeOut' }}
          className="fixed inset-0 z-[520] overflow-hidden select-none flex items-center justify-center bg-[#06040b]"
        >
          <style>{`
            @keyframes d31-sparkle {
              0%, 100% { transform: scale(0.7) translate3d(0, 0, 0); opacity: 0.2; }
              50%      { transform: scale(1.3) translate3d(0, -8px, 0); opacity: 0.95; }
            }
            @keyframes d31-key-hover {
              0%, 100% { transform: translate3d(0, 0, 0) rotate(-4deg); }
              50%      { transform: translate3d(0, -9px, 0) rotate(4deg); }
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
              0%, 100% { transform: scaleY(0.32); }
              50%      { transform: scaleY(1); }
            }
            @keyframes d31-card-dance {
              0%, 100% { transform: rotate(-1.2deg) translateY(0px); }
              50%      { transform: rotate(1.2deg) translateY(-4px); }
            }
            @keyframes d31-hue-text {
              0%   { background-position: 0% 50%; }
              100% { background-position: 200% 50%; }
            }
          `}</style>

          {/* ==================== STAGE 1 & 2: GOLDEN DOOR + ZOOM-IN ==================== */}
          {stage !== 'disco_card' && (
            <motion.div
              onClick={handleDoorTap}
              onDoubleClick={() => hasKey && stage === 'door_closed' && triggerDoorOpenSequence(true)}
              animate={isDoorOpen ? { scale: 3.15, opacity: [1, 1, 0.92] } : { scale: 1, opacity: 1 }}
              transition={isDoorOpen ? { duration: 1.55, ease: [0.42, 0, 0.25, 1] } : { duration: 0.4 }}
              style={{
                perspective: '1100px',
                background:
                  'radial-gradient(ellipse at 50% 48%, rgba(120, 76, 16, 0.45) 0%, rgba(18, 12, 8, 0.96) 58%, #040307 100%)',
              }}
              className={`absolute inset-0 flex flex-col items-center justify-center px-6 ${
                hasKey && stage === 'door_closed' ? 'cursor-pointer' : 'pointer-events-none'
              }`}
            >
              {/* Subtle reminder above the Golden Door (Key holders only!) */}
              {hasKey && stage === 'door_closed' && (
                <motion.div
                  initial={{ opacity: 0, y: -12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.25, duration: 0.45 }}
                  className="mb-5 text-center z-20"
                >
                  <p className="text-[15px] font-bold tracking-wide text-amber-100 drop-shadow-[0_2px_12px_rgba(251,191,36,0.4)]">
                    I think you need key, right?
                  </p>
                  <p className="mt-1 text-[11px] font-semibold tracking-[0.18em] uppercase text-amber-300/80">
                    Double-tap the door to unlock
                  </p>
                </motion.div>
              )}

              {/* Ornate Golden Door Frame */}
              <div
                className="relative w-[248px] sm:w-[276px] h-[396px] sm:h-[430px] rounded-t-[130px] p-[10px]"
                style={{
                  background:
                    'linear-gradient(155deg, #fef08a 0%, #d97706 32%, #78350f 65%, #f59e0b 100%)',
                  boxShadow:
                    '0 0 65px rgba(245, 158, 11, 0.35), 0 28px 64px rgba(0, 0, 0, 0.85)',
                }}
              >
                {/* Blinding Warm Golden New Year Light Inside the Doorway */}
                <div
                  className="relative w-full h-full rounded-t-[120px] overflow-hidden flex"
                  style={{
                    background:
                      'radial-gradient(circle at 50% 48%, #ffffff 0%, #fef08a 26%, #fb923c 54%, #ec4899 78%, #3b0764 100%)',
                  }}
                >
                  {/* Left Golden Door Panel */}
                  <motion.div
                    initial={{ rotateY: 0 }}
                    animate={isDoorOpen ? { rotateY: -108 } : { rotateY: 0 }}
                    transition={{ duration: 1.2, ease: [0.22, 0.85, 0.32, 1] }}
                    style={{
                      transformOrigin: 'left center',
                      background:
                        'linear-gradient(180deg, #92400e 0%, #b45309 18%, #78350f 55%, #451a03 100%)',
                      borderRight: '2px solid rgba(254, 240, 138, 0.65)',
                    }}
                    className="w-1/2 h-full relative flex flex-col items-center justify-center p-3 shadow-inner"
                  >
                    <div className="w-full h-[38%] rounded-t-[44px] border-2 border-amber-300/45 mb-3 bg-gradient-to-b from-amber-500/20 to-transparent" />
                    <div className="w-full h-[42%] rounded-md border-2 border-amber-300/45 bg-gradient-to-b from-amber-500/15 to-transparent" />
                    {/* Left brass handle */}
                    <div className="absolute right-2.5 top-[52%] w-2.5 h-8 rounded-full bg-gradient-to-b from-yellow-200 via-amber-400 to-amber-700 shadow-md" />
                  </motion.div>

                  {/* Right Golden Door Panel */}
                  <motion.div
                    initial={{ rotateY: 0 }}
                    animate={isDoorOpen ? { rotateY: 108 } : { rotateY: 0 }}
                    transition={{ duration: 1.2, ease: [0.22, 0.85, 0.32, 1] }}
                    style={{
                      transformOrigin: 'right center',
                      background:
                        'linear-gradient(180deg, #92400e 0%, #b45309 18%, #78350f 55%, #451a03 100%)',
                      borderLeft: '2px solid rgba(254, 240, 138, 0.65)',
                    }}
                    className="w-1/2 h-full relative flex flex-col items-center justify-center p-3 shadow-inner"
                  >
                    <div className="w-full h-[38%] rounded-t-[44px] border-2 border-amber-300/45 mb-3 bg-gradient-to-b from-amber-500/20 to-transparent" />
                    <div className="w-full h-[42%] rounded-md border-2 border-amber-300/45 bg-gradient-to-b from-amber-500/15 to-transparent" />
                    {/* Right brass handle */}
                    <div className="absolute left-2.5 top-[52%] w-2.5 h-8 rounded-full bg-gradient-to-b from-yellow-200 via-amber-400 to-amber-700 shadow-md" />
                  </motion.div>

                  {/* Center Glowing Keyhole Emblem */}
                  {!isDoorOpen && (
                    <div className="pointer-events-none absolute left-1/2 top-[52%] -translate-x-1/2 -translate-y-1/2 w-10 h-14 rounded-full border-2 border-amber-200/80 bg-neutral-950/90 flex flex-col items-center justify-center shadow-[0_0_24px_rgba(253,224,71,0.55)]">
                      <div className="w-3.5 h-3.5 rounded-full bg-amber-300/90 shadow-[0_0_10px_#fde047]" />
                      <div className="w-2 h-4 -mt-0.5 bg-amber-300/85 clip-path-key" style={{ clipPath: 'polygon(15% 0%, 85% 0%, 100% 100%, 0% 100%)' }} />
                    </div>
                  )}

                  {/* Golden Key flies in and turns on double-tap unlock! */}
                  {hasKey && stage === 'unlocking' && (
                    <motion.div
                      initial={{ y: 120, scale: 1.05, rotate: 0, opacity: 1 }}
                      animate={{ y: 6, scale: 0.9, rotate: 90, opacity: 1 }}
                      transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
                      className="pointer-events-none absolute left-1/2 top-[52%] -translate-x-1/2 -translate-y-1/2 z-30"
                    >
                      <GoldenKey size={78} />
                    </motion.div>
                  )}
                </div>
              </div>

              {/* Floating Gandhi / Golden Key button below door for effortless mobile tap too! */}
              {hasKey && stage === 'door_closed' && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    triggerDoorOpenSequence(true);
                  }}
                  className="mt-6 flex items-center gap-2.5 px-5 py-2.5 rounded-full border border-amber-300/55 bg-amber-500/15 hover:bg-amber-500/25 text-amber-100 text-[12px] font-bold tracking-[0.16em] uppercase backdrop-blur-sm shadow-[0_0_26px_rgba(251,191,36,0.3)] cursor-pointer transition active:scale-95"
                >
                  <span style={{ animation: 'd31-key-hover 2.8s ease-in-out infinite' }} className="inline-flex">
                    <GoldenKey size={26} />
                  </span>
                  Open with Golden Key
                </button>
              )}
            </motion.div>
          )}

          {/* ==================== STAGE 3: DISCO HAPPY NEW YEAR 2027 CARD ==================== */}
          {stage === 'disco_card' && (
            <motion.div
              initial={{ opacity: 0, scale: 0.88 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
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
                  animation: 'd31-beam-sweep-l 3.6s ease-in-out infinite',
                  background:
                    'linear-gradient(180deg, rgba(250, 204, 21, 0.45) 0%, rgba(236, 72, 153, 0.22) 48%, transparent 100%)',
                  clipPath: 'polygon(42% 0%, 58% 0%, 100% 100%, 0% 100%)',
                }}
                className="pointer-events-none absolute -top-6 left-[12%] w-64 h-[110vh]"
              />
              <div
                style={{
                  transformOrigin: 'top center',
                  animation: 'd31-beam-sweep-r 3.1s ease-in-out infinite',
                  background:
                    'linear-gradient(180deg, rgba(56, 189, 248, 0.42) 0%, rgba(168, 85, 247, 0.22) 48%, transparent 100%)',
                  clipPath: 'polygon(42% 0%, 58% 0%, 100% 100%, 0% 100%)',
                }}
                className="pointer-events-none absolute -top-6 right-[12%] w-64 h-[110vh]"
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

              {/* Spinning Mini Disco Ball Hanging from Top */}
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

              {/* Side Dancing Disco Light Equalizer Bars */}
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

              {/* Special Dancing New Year 2027 Card */}
              <div
                style={{ animation: 'd31-card-dance 2.6s ease-in-out infinite' }}
                className="relative z-20 w-full max-w-[356px] rounded-3xl p-[2.5px] shadow-[0_24px_70px_rgba(0,0,0,0.8)]"
              >
                <div
                  className="rounded-3xl p-[2px]"
                  style={{
                    backgroundImage:
                      'linear-gradient(120deg, #fde047, #ec4899, #38bdf8, #a855f7, #fde047)',
                    backgroundSize: '200% 100%',
                    animation: 'd31-disco-spin 3.4s linear infinite',
                  }}
                >
                  <div
                    className="rounded-[22px] px-6 py-7 text-center backdrop-blur-md"
                    style={{
                      background:
                        'linear-gradient(165deg, rgba(24, 14, 46, 0.94) 0%, rgba(11, 7, 22, 0.97) 100%)',
                    }}
                  >
                    <span className="inline-block text-[10px] font-black tracking-[0.3em] uppercase text-amber-300 mb-2">
                      Special New Year Card
                    </span>

                    <h1
                      style={{
                        backgroundImage:
                          'linear-gradient(90deg, #fef08a, #f472b6, #38bdf8, #fef08a)',
                        backgroundSize: '200% 100%',
                        animation: 'd31-hue-text 2.8s linear infinite',
                      }}
                      className="text-4xl font-black tracking-tight bg-clip-text text-transparent leading-tight"
                    >
                      Happy New Year
                    </h1>
                    <p className="mt-1 text-3xl font-black tracking-[0.18em] text-amber-200 drop-shadow-[0_0_20px_rgba(251,191,36,0.55)]">
                      2027
                    </p>

                    <p className="mt-4 text-[13.5px] font-medium text-amber-50/92 leading-relaxed">
                      Thank you for successfully completing this 100 Days Calendar journey!
                    </p>
                    {isTanglish && (
                      <p className="mt-2 text-[12.5px] font-medium text-pink-200/90 leading-relaxed">
                        Indha 100 days calendar-a December 31 varaikkum successfully use pannadhuku romba nandri!
                      </p>
                    )}

                    <div className="my-4 h-px w-20 mx-auto bg-gradient-to-r from-transparent via-amber-300/70 to-transparent" />

                    <p className="text-[17px] font-black tracking-wide text-amber-300 drop-shadow-[0_0_16px_rgba(251,191,36,0.45)]">
                      You are the final touch.
                    </p>

                    <div className="mt-6 flex items-center justify-center gap-2.5">
                      <button
                        type="button"
                        onClick={handleReplay}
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
