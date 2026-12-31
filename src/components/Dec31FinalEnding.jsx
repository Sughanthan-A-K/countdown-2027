import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import GoldenKey from './GoldenKey';

const playUnlockChord = () => {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    // Warm soft major-9th celebration arpeggio (C4, E4, G4, B4, D5)
    [261.63, 329.63, 392.0, 493.88, 587.33].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.08);
      g.gain.setValueAtTime(0.0001, now + i * 0.08);
      g.gain.linearRampToValueAtTime(0.06, now + i * 0.08 + 0.05);
      g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.08 + 1.6);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + i * 0.08);
      osc.stop(now + i * 0.08 + 1.65);
    });
  } catch {}
};

const fireGoldBurst = () => {
  try {
    confetti({
      particleCount: 85,
      spread: 75,
      startVelocity: 38,
      origin: { y: 0.52 },
      colors: ['#fef08a', '#f59e0b', '#fbbf24', '#ffffff', '#fde68a'],
      zIndex: 620,
    });
    setTimeout(() => {
      confetti({
        particleCount: 50,
        spread: 110,
        startVelocity: 26,
        origin: { y: 0.45 },
        colors: ['#fef9c3', '#f59e0b', '#d97706', '#ffffff'],
        zIndex: 620,
      });
    }, 320);
  } catch {}
};

export default function Dec31FinalEnding({ isOpen, hasKey = false, globalLang = 'english', onClose }) {
  const [unlocked, setUnlocked] = useState(!hasKey);

  const sparkles = useMemo(
    () =>
      Array.from({ length: 28 }, (_, i) => ({
        id: i,
        left: `${6 + ((i * 37) % 88)}%`,
        top: `${8 + ((i * 29) % 84)}%`,
        size: i % 4 === 0 ? 3.5 : i % 2 === 0 ? 2.5 : 1.8,
        delay: `${(i * 0.35).toFixed(2)}s`,
        dur: `${3.2 + (i % 5) * 0.7}s`,
      })),
    []
  );

  // Sync initial lock state whenever modal reopens
  React.useEffect(() => {
    if (isOpen) {
      setUnlocked(!hasKey);
      if (!hasKey) {
        playUnlockChord();
        fireGoldBurst();
      }
    }
  }, [isOpen, hasKey]);

  const handleUnlock = () => {
    if (unlocked) return;
    setUnlocked(true);
    playUnlockChord();
    fireGoldBurst();
    if (navigator.vibrate) navigator.vibrate([22, 30, 18]);
  };

  const isTanglish = globalLang !== 'english';

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
          style={{
            background:
              'radial-gradient(ellipse at 50% 38%, rgba(45, 30, 14, 0.96) 0%, rgba(12, 10, 18, 0.98) 55%, #050408 100%)',
          }}
          className="fixed inset-0 z-[520] flex flex-col items-center justify-center px-6 overflow-hidden select-none"
        >
          <style>{`
            @keyframes d31-sparkle {
              0%, 100% { transform: scale(0.75) translate3d(0, 0, 0); opacity: 0.18; }
              50%      { transform: scale(1.25) translate3d(0, -10px, 0); opacity: 0.9; }
            }
            @keyframes d31-key-float {
              0%, 100% { transform: translate3d(0, 0, 0) rotate(-3deg); }
              50%      { transform: translate3d(0, -10px, 0) rotate(3deg); }
            }
          `}</style>

          {/* Soft golden drifting night sparkles */}
          <div className="absolute inset-0 pointer-events-none overflow-hidden">
            {sparkles.map((sp) => (
              <span
                key={sp.id}
                style={{
                  left: sp.left,
                  top: sp.top,
                  width: sp.size,
                  height: sp.size,
                  animation: `d31-sparkle ${sp.dur} ease-in-out ${sp.delay} infinite`,
                  boxShadow: '0 0 8px rgba(253, 224, 71, 0.65)',
                }}
                className="absolute rounded-full bg-amber-200"
              />
            ))}
          </div>

          <AnimatePresence mode="wait">
            {!unlocked ? (
              <motion.div
                key="key-stage"
                initial={{ opacity: 0, scale: 0.94, y: 16 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 1.08, y: -12 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                className="relative z-10 flex flex-col items-center text-center max-w-[340px]"
              >
                <span className="text-[10px] font-bold tracking-[0.28em] uppercase text-amber-300/80 mb-6">
                  December 31 · 2026
                </span>

                <button
                  type="button"
                  onClick={handleUnlock}
                  aria-label="Tap Golden Key to unlock final message"
                  className="group relative flex items-center justify-center w-36 h-36 rounded-full border border-amber-300/35 bg-amber-500/10 cursor-pointer transition active:scale-95 focus:outline-none"
                  style={{
                    boxShadow:
                      '0 0 55px rgba(251, 191, 36, 0.25), inset 0 0 28px rgba(251, 191, 36, 0.14)',
                  }}
                >
                  <div
                    style={{ animation: 'd31-key-float 3.2s ease-in-out infinite' }}
                    className="flex items-center justify-center"
                  >
                    <GoldenKey size={92} />
                  </div>
                </button>

                <h2 className="mt-8 text-2xl font-black tracking-tight text-amber-50">
                  The Final Page
                </h2>
                <p className="mt-2.5 text-[13.5px] font-medium text-amber-100/85 leading-relaxed">
                  {isTanglish
                    ? 'Indha Golden Key-a 100 days safe-aa vachirundheenga… tap panni final message-a open pannunga.'
                    : 'You kept the Golden Key safe all the way to the very last page.'}
                </p>

                <button
                  type="button"
                  onClick={handleUnlock}
                  className="mt-7 px-7 py-2.5 rounded-full bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 text-neutral-950 font-black text-[11.5px] tracking-[0.2em] uppercase shadow-[0_0_28px_rgba(251,191,36,0.45)] cursor-pointer transition active:scale-95"
                >
                  Unlock Key
                </button>
              </motion.div>
            ) : (
              <motion.div
                key="message-stage"
                initial={{ opacity: 0, scale: 0.92, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                className="relative z-10 w-full max-w-[360px] rounded-3xl border border-amber-300/45 px-7 py-8 text-center backdrop-blur-md"
                style={{
                  background:
                    'linear-gradient(165deg, rgba(38, 28, 16, 0.92) 0%, rgba(16, 13, 20, 0.96) 65%, rgba(8, 7, 12, 0.98) 100%)',
                  boxShadow:
                    '0 28px 70px rgba(0, 0, 0, 0.78), 0 0 42px rgba(251, 191, 36, 0.16)',
                }}
              >
                {hasKey && (
                  <div className="mx-auto mb-4 w-12 h-12 rounded-full bg-amber-400/15 border border-amber-300/45 flex items-center justify-center">
                    <GoldenKey size={30} />
                  </div>
                )}

                <span className="inline-block text-[10px] font-bold tracking-[0.28em] uppercase text-amber-300/85 mb-2">
                  December 31, 2026
                </span>

                <h1 className="text-3xl font-black tracking-tight bg-gradient-to-b from-amber-50 via-amber-200 to-amber-400 bg-clip-text text-transparent leading-tight">
                  Thank You
                </h1>

                <p className="mt-4 text-[14px] font-medium text-amber-50/90 leading-relaxed">
                  Thank you for successfully completing this 100 Days Calendar journey all the way to December 31.
                </p>

                {isTanglish && (
                  <p className="mt-2.5 text-[13px] font-medium text-amber-200/85 leading-relaxed">
                    Indha 100 days calendar-a December 31 varaikkum successfully use pannadhuku romba romba nandri.
                  </p>
                )}

                <div className="my-5 h-px w-20 mx-auto bg-gradient-to-r from-transparent via-amber-300/60 to-transparent" />

                <p className="text-lg font-black tracking-wide text-amber-300 drop-shadow-[0_0_18px_rgba(251,191,36,0.4)]">
                  You are the final touch.
                </p>

                <p className="mt-3 text-[12px] font-semibold tracking-[0.22em] uppercase text-amber-100/70">
                  Happy New Year 2027
                </p>

                <button
                  type="button"
                  onClick={onClose}
                  className="mt-7 px-6 py-2 rounded-full border border-amber-300/45 bg-amber-400/10 hover:bg-amber-400/20 text-amber-100 text-[11px] font-bold tracking-[0.2em] uppercase cursor-pointer transition active:scale-95"
                >
                  Close
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
