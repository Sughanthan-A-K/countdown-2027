import React, { useState, useMemo, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const GIFT_SLOTS = [
  { id: 0, left: '22%', bottom: '24%', size: 38, rotate: -6 },
  { id: 1, left: '66%', bottom: '24%', size: 40, rotate: 7 },
  { id: 2, left: '31%', bottom: '21.5%', size: 33, rotate: 4 },
  { id: 3, left: '56%', bottom: '21.5%', size: 34, rotate: -5 },
  { id: 4, left: '44%', bottom: '20%', size: 30, rotate: 2 },
];

export default function ChristmasCard({ isTop }) {
  const [sparkleBurst, setSparkleBurst] = useState(0);
  const [isLit, setIsLit] = useState(false);
  const [activeEvent, setActiveEvent] = useState(null); // null | { id, type, side }
  const eventIdRef = useRef(0);
  const lastEventTypeRef = useRef(null);
  const audioCtxRef = useRef(null);

  // Daily storage keys so snow accumulation & delivered gifts persist across the whole day
  const dateKey = useMemo(() => {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }, []);

  const snowStorageKey = `christmasSnow_${dateKey}`;
  const giftsStorageKey = `christmasGifts_${dateKey}`;

  const [snowLevel, setSnowLevel] = useState(() => {
    try {
      const saved = parseFloat(localStorage.getItem(snowStorageKey));
      if (!isNaN(saved) && saved >= 0 && saved <= 1) return saved;
    } catch (_) {}
    return 0.08;
  });

  const [giftCount, setGiftCount] = useState(() => {
    try {
      const saved = parseInt(localStorage.getItem(giftsStorageKey) || '1', 10);
      if (!isNaN(saved) && saved >= 1 && saved <= GIFT_SLOTS.length) return saved;
    } catch (_) {}
    return 1; // One starter gift waiting under the tree
  });

  // Unlock Web Audio cleanly on tap so sleigh bells & "Ho Ho Ho" chime play smoothly
  const unlockAudio = () => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx();
      }
      if (audioCtxRef.current.state === 'suspended') {
        audioCtxRef.current.resume().catch(() => {});
      }
      return audioCtxRef.current;
    } catch (_) {
      return null;
    }
  };

  // Gentle synthesized sleigh bells + warm low 3-pulse "Ho-Ho-Ho" cadence
  const playSleighAndHoHoHo = () => {
    const ctx = audioCtxRef.current;
    if (!ctx || ctx.state !== 'running') return;
    try {
      const now = ctx.currentTime;

      // Delicate metallic sleigh bell jingles
      const bellOffsets = [0.05, 0.25, 0.45, 0.9, 1.15, 1.35, 1.85, 2.05, 2.45];
      bellOffsets.forEach((offset, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(idx % 2 === 0 ? 3136 : 3951, now + offset);
        gain.gain.setValueAtTime(0.0001, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.025, now + offset + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.22);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + 0.25);
      });

      // Warm cheerful low "Ho - Ho - Ho" formant bounce
      const hoTimes = [0.55, 1.0, 1.48];
      const hoFreqs = [174.6, 155.6, 138.6];
      hoTimes.forEach((tOff, i) => {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(hoFreqs[i], now + tOff);
        osc.frequency.exponentialRampToValueAtTime(hoFreqs[i] * 0.88, now + tOff + 0.28);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(520, now + tOff);

        gain.gain.setValueAtTime(0.0001, now + tOff);
        gain.gain.exponentialRampToValueAtTime(0.07, now + tOff + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + tOff + 0.31);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + tOff);
        osc.stop(now + tOff + 0.34);
      });
    } catch (_) {}
  };

  // Gradual natural snow settling onto the Christmas tree across the day
  useEffect(() => {
    if (!isTop || snowLevel >= 1) return;
    const timer = setInterval(() => {
      setSnowLevel((prev) => {
        if (prev >= 1) return 1;
        const next = Math.min(1, +(prev + 0.015).toFixed(3));
        try {
          localStorage.setItem(snowStorageKey, String(next));
        } catch (_) {}
        return next;
      });
    }, 2000);
    return () => clearInterval(timer);
  }, [isTop, snowLevel >= 1, snowStorageKey]);

  // Preload realistic 3D Christmas PNG assets cleanly
  useEffect(() => {
    const urls = [
      '/Christmas/christmas_tree.png',
      '/Christmas/santa_sleigh.png',
      '/Christmas/santa_peek.png',
      '/Christmas/reindeer_peek.png',
      '/Christmas/santa_gift.png',
      '/Christmas/gift_box.png',
    ];
    urls.forEach((u) => {
      const img = new Image();
      img.src = u;
    });
  }, []);

  // Random cinematic Santa & Reindeer event engine
  useEffect(() => {
    if (!isTop) {
      setActiveEvent(null);
      return;
    }

    let cancelled = false;
    let nextTimer = null;
    let clearTimer = null;
    let giftDropTimer = null;
    let followTimer = null;

    const triggerEvent = () => {
      if (cancelled) return;
      const pool = ['sleigh', 'santa-peek', 'reindeer-peek', 'drop-gift', 'reindeer-then-santa'];
      const candidates = pool.filter((p) => p !== lastEventTypeRef.current);
      const chosen = candidates[Math.floor(Math.random() * candidates.length)];
      lastEventTypeRef.current = chosen;

      const side = Math.random() > 0.5 ? 'left' : 'right';
      eventIdRef.current += 1;
      const id = eventIdRef.current;

      if (chosen === 'sleigh') {
        setActiveEvent({ id, type: 'sleigh', side: 'left' });
        playSleighAndHoHoHo();
        clearTimer = setTimeout(() => {
          if (!cancelled) setActiveEvent(null);
          scheduleNext(7000, 11500);
        }, 6200);
      } else if (chosen === 'santa-peek') {
        setActiveEvent({ id, type: 'santa-peek', side });
        clearTimer = setTimeout(() => {
          if (!cancelled) setActiveEvent(null);
          scheduleNext(6000, 10500);
        }, 3100);
      } else if (chosen === 'reindeer-peek') {
        setActiveEvent({ id, type: 'reindeer-peek', side });
        clearTimer = setTimeout(() => {
          if (!cancelled) setActiveEvent(null);
          scheduleNext(6000, 10000);
        }, 2900);
      } else if (chosen === 'reindeer-then-santa') {
        // Reindeer peeks curiously first from right, slips back, then Santa peeks from left!
        setActiveEvent({ id, type: 'reindeer-peek', side: 'right' });
        followTimer = setTimeout(() => {
          if (cancelled) return;
          eventIdRef.current += 1;
          setActiveEvent({ id: eventIdRef.current, type: 'santa-peek', side: 'left' });
        }, 2600);
        clearTimer = setTimeout(() => {
          if (!cancelled) setActiveEvent(null);
          scheduleNext(7500, 12000);
        }, 5600);
      } else if (chosen === 'drop-gift') {
        setActiveEvent({ id, type: 'drop-gift', side: 'left' });
        // Place a real new 3D gift box under the tree mid-visit when Santa bends down
        giftDropTimer = setTimeout(() => {
          if (cancelled) return;
          setGiftCount((prev) => {
            const next = prev < GIFT_SLOTS.length ? prev + 1 : prev;
            try {
              localStorage.setItem(giftsStorageKey, String(next));
            } catch (_) {}
            return next;
          });
        }, 2350);
        clearTimer = setTimeout(() => {
          if (!cancelled) setActiveEvent(null);
          scheduleNext(8500, 13000);
        }, 4900);
      }
    };

    const scheduleNext = (minMs, maxMs) => {
      clearTimeout(nextTimer);
      const delay = minMs + Math.random() * (maxMs - minMs);
      nextTimer = setTimeout(triggerEvent, delay);
    };

    // Kick off first surprise quickly (~2.6s) so user experiences the live magic right away
    nextTimer = setTimeout(triggerEvent, 2600);

    return () => {
      cancelled = true;
      clearTimeout(nextTimer);
      clearTimeout(clearTimer);
      clearTimeout(giftDropTimer);
      clearTimeout(followTimer);
    };
  }, [isTop, giftsStorageKey]);

  // Subtle twinkling night stars
  const stars = useMemo(
    () =>
      Array.from({ length: 28 }, (_, i) => ({
        id: i,
        left: `${(i * 23 + 11) % 96}%`,
        top: `${4 + ((i * 17) % 44)}%`,
        size: i % 5 === 0 ? 2.5 : 1.5,
        duration: 2.0 + (i % 4) * 0.9,
        delay: (i * 0.35) % 3,
      })),
    []
  );

  // Smooth falling snowflakes across the outdoor winter night
  const snowflakes = useMemo(
    () =>
      Array.from({ length: 26 }, (_, i) => ({
        id: i,
        left: `${(i * 19 + 5) % 98}%`,
        size: 2.2 + (i % 4) * 1.1,
        duration: 5.8 + (i % 5) * 1.2,
        delay: -(i * 0.65),
        drift: i % 2 === 0 ? 11 : -11,
        opacity: 0.42 + (i % 4) * 0.14,
      })),
    []
  );

  const handleCardTap = (e) => {
    e.stopPropagation();
    if (!isTop) return;
    unlockAudio();
    setIsLit((prev) => !prev);
    setSparkleBurst((c) => c + 1);
  };

  return (
    <div
      onClick={handleCardTap}
      className="absolute inset-0 rounded-3xl overflow-hidden cursor-pointer select-none"
      style={{
        background:
          'linear-gradient(180deg, #030916 0%, #07192d 34%, #0b2a3c 64%, #091d24 100%)',
      }}
    >
      {/* Twinkling Winter Night Stars */}
      <div className="absolute inset-0 pointer-events-none z-[1]">
        {stars.map((s) => (
          <motion.div
            key={s.id}
            animate={{ opacity: [0.25, 0.95, 0.25] }}
            transition={{ duration: s.duration, delay: s.delay, repeat: Infinity, ease: 'easeInOut' }}
            style={{
              left: s.left,
              top: s.top,
              width: s.size,
              height: s.size,
            }}
            className="absolute rounded-full bg-amber-50 shadow-[0_0_4px_rgba(255,255,255,0.85)]"
          />
        ))}
      </div>

      {/* Medium-sized realistic glowing Moon in the outdoor night sky */}
      <div className="absolute top-[19%] right-[10%] z-[2] pointer-events-none flex items-center justify-center">
        {/* Soft atmospheric moon halo */}
        <div
          className="absolute w-32 h-32 rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(254,249,195,0.28) 0%, rgba(186,230,253,0.12) 45%, transparent 72%)',
          }}
        />
        {/* Moon disc (medium balanced size: 54px) */}
        <div
          className="relative w-[54px] h-[54px] rounded-full overflow-hidden"
          style={{
            background:
              'radial-gradient(circle at 36% 32%, #fffef5 0%, #fef3c7 52%, #dbeafe 88%, #cbd5e1 100%)',
            boxShadow:
              '0 0 20px rgba(254,243,199,0.55), 0 0 42px rgba(186,230,253,0.25), inset -6px -4px 12px rgba(148,163,184,0.32)',
          }}
        >
          {/* Subtle realistic lunar crater shading */}
          <div className="absolute top-[20%] left-[22%] w-3.5 h-3.5 rounded-full bg-slate-400/20 blur-[1px]" />
          <div className="absolute top-[52%] left-[54%] w-4 h-3 rounded-full bg-slate-400/20 blur-[1px]" />
          <div className="absolute top-[60%] left-[26%] w-2.5 h-2.5 rounded-full bg-slate-400/15 blur-[0.8px]" />
        </div>
      </div>

      {/* Subtle Night Mist Clouds drifting behind the tree */}
      <motion.div
        animate={{ x: [-16, 18, -16] }}
        transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute top-[26%] left-[-10%] w-[120%] h-20 pointer-events-none z-[3] opacity-25"
        style={{
          background:
            'radial-gradient(ellipse at 30% 50%, rgba(186,230,253,0.45) 0%, transparent 65%), radial-gradient(ellipse at 72% 55%, rgba(226,232,240,0.35) 0%, transparent 65%)',
          filter: 'blur(12px)',
        }}
      />

      {/* Distant Outdoor Pine Forest Silhouette (gives unmistakable outdoor night feel) */}
      <svg
        viewBox="0 0 340 120"
        preserveAspectRatio="none"
        className="absolute bottom-[16%] left-0 right-0 w-full h-[110px] pointer-events-none z-[5] opacity-75"
      >
        <path
          d="M0 120 L0 86 L16 60 L28 84 L42 52 L56 82 L72 64 L84 86 L98 46 L114 82 L128 66 L142 84 L162 56 L178 86 L198 54 L214 84 L232 62 L248 86 L264 50 L280 82 L296 64 L310 86 L326 58 L340 84 L340 120 Z"
          fill="#061923"
        />
      </svg>

      {/* Distant Santa Sleigh flying past the moon BEHIND the Christmas Tree */}
      <AnimatePresence>
        {activeEvent?.type === 'sleigh' && (
          <motion.div
            key={`sleigh-${activeEvent.id}`}
            initial={{ x: '-35%', y: '18%', scale: 0.72, opacity: 0 }}
            animate={{
              x: ['-35%', '22%', '62%', '120%'],
              y: ['24%', '15%', '12%', '18%'],
              scale: [0.68, 0.85, 0.78, 0.62],
              opacity: [0, 1, 1, 0],
            }}
            exit={{ opacity: 0 }}
            transition={{ duration: 5.9, times: [0, 0.25, 0.68, 1], ease: 'easeInOut' }}
            className="absolute top-[16%] left-0 z-[6] pointer-events-none flex items-center"
          >
            {/* Golden stardust trail behind sleigh */}
            <div
              className="absolute right-[72%] top-[56%] w-24 h-[3px] rounded-full opacity-75 blur-[1px]"
              style={{
                background:
                  'linear-gradient(90deg, transparent 0%, rgba(251,191,36,0.4) 55%, rgba(254,240,138,0.95) 100%)',
              }}
            />
            <div className="relative">
              {/* Soft Ho Ho Ho sparkle text floating delicately above sleigh */}
              <motion.span
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: [0, 0.95, 0.95, 0], y: [4, -4, -9, -14] }}
                transition={{ duration: 3.4, delay: 0.6, ease: 'easeOut' }}
                className="absolute -top-4 left-2 text-[10px] font-bold tracking-wider italic text-amber-200 whitespace-nowrap drop-shadow-[0_0_6px_rgba(251,191,36,0.85)]"
              >
                Ho! Ho! Ho!
              </motion.span>
              <img
                src="/Christmas/santa_sleigh.png"
                alt="Santa Sleigh"
                loading="eager"
                decoding="async"
                className="w-[122px] h-auto object-contain drop-shadow-[0_0_10px_rgba(254,240,138,0.35)]"
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Outdoor Snowy Rolling Ground Hills */}
      <svg
        viewBox="0 0 340 120"
        preserveAspectRatio="none"
        className="absolute bottom-0 left-0 right-0 w-full h-[126px] pointer-events-none z-[10]"
      >
        <defs>
          <linearGradient id="snowGroundBack" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#94a3b8" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#1e293b" stopOpacity="0.88" />
          </linearGradient>
          <linearGradient id="snowGroundFront" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#dbeafe" stopOpacity="0.82" />
            <stop offset="48%" stopColor="#64748b" stopOpacity="0.58" />
            <stop offset="100%" stopColor="#0f172a" stopOpacity="0.96" />
          </linearGradient>
        </defs>
        <path
          d="M0 44 Q 90 14 190 42 T 340 34 L 340 120 L 0 120 Z"
          fill="url(#snowGroundBack)"
        />
        <path
          d="M0 54 Q 115 26 225 56 T 340 46 L 340 120 L 0 120 Z"
          fill="url(#snowGroundFront)"
        />
      </svg>

      {/* Warm Ambient Halo Behind the Realistic 3D Tree */}
      <motion.div
        animate={{
          opacity: isLit ? [0.6, 0.9, 0.6] : [0.3, 0.48, 0.3],
          scale: isLit ? [1, 1.1, 1] : [1, 1.04, 1],
        }}
        transition={{ duration: isLit ? 1.8 : 3.2, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute left-1/2 top-[48%] -translate-x-1/2 -translate-y-1/2 w-56 h-60 rounded-full pointer-events-none z-[11]"
        style={{
          background:
            'radial-gradient(circle, rgba(251,191,36,0.34) 0%, rgba(16,185,129,0.14) 50%, transparent 74%)',
        }}
      />

      {/* Realistic 3D Outdoor Pine Christmas Tree + Natural Gradual Snow Settling Overlay */}
      <div className="absolute inset-0 flex items-end justify-center pb-[23%] pointer-events-none z-[14]">
        <motion.div
          animate={sparkleBurst > 0 ? { scale: [1, 1.03, 1] } : { scale: 1 }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
          className="relative flex items-center justify-center"
        >
          <img
            src="/Christmas/christmas_tree.png"
            alt="Christmas Tree"
            loading="eager"
            decoding="async"
            className={`w-[186px] sm:w-[198px] h-auto object-contain transition-all duration-700 ${
              isLit
                ? 'brightness-115 contrast-105 drop-shadow-[0_0_22px_rgba(251,191,36,0.42)]'
                : 'drop-shadow-[0_10px_22px_rgba(0,0,0,0.65)]'
            }`}
          />

          {/* Pulsing golden glow around the tree star topper */}
          <motion.div
            animate={{
              opacity: isLit ? [0.7, 1, 0.7] : [0.4, 0.72, 0.4],
              scale: isLit ? [0.95, 1.25, 0.95] : [0.92, 1.12, 0.92],
            }}
            transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute top-[2%] left-1/2 -translate-x-1/2 w-12 h-12 rounded-full pointer-events-none"
            style={{
              background:
                'radial-gradient(circle, rgba(254,240,138,0.85) 0%, rgba(251,191,36,0.32) 45%, transparent 72%)',
            }}
          />

          {/* Subtle natural frost wisps gradually settling on pine boughs across the day (tree stays vivid & clear!) */}
          <svg
            viewBox="0 0 186 300"
            className="absolute inset-0 w-full h-full pointer-events-none"
            style={{
              opacity: Math.min(0.62, snowLevel * 0.65),
              transition: 'opacity 1.6s ease-out',
            }}
          >
            <g fill="rgba(241,245,249,0.88)" style={{ filter: 'blur(0.7px)' }}>
              <path d="M93 38 Q84 52 75 62 Q86 58 93 62 Q100 58 111 62 Q102 52 93 38 Z" />
              <path d="M72 86 Q60 98 52 104 Q66 100 76 104 Q84 96 72 86 Z" />
              <path d="M114 86 Q126 98 134 104 Q120 100 110 104 Q102 96 114 86 Z" />
              <path d="M58 134 Q42 146 34 152 Q52 148 64 150 Q72 142 58 134 Z" />
              <path d="M128 134 Q144 146 152 152 Q134 148 122 150 Q114 142 128 134 Z" />
              <path d="M48 188 Q30 202 22 208 Q42 203 56 206 Q62 197 48 188 Z" />
              <path d="M138 188 Q156 202 164 208 Q144 203 130 206 Q124 197 138 188 Z" />
              <path d="M62 232 Q42 246 30 250 Q52 246 68 248 Q74 239 62 232 Z" />
              <path d="M124 232 Q144 246 156 250 Q134 246 118 248 Q112 239 124 232 Z" />
            </g>
          </svg>
        </motion.div>
      </div>

      {/* Realistic 3D Gift Boxes Delivered & Left Under the Tree */}
      <div className="absolute inset-0 pointer-events-none z-[16]">
        {GIFT_SLOTS.slice(0, giftCount).map((g) => (
          <motion.img
            key={g.id}
            src="/Christmas/gift_box.png"
            alt="Christmas Gift"
            initial={{ scale: 0.2, y: -18, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 260, damping: 18 }}
            style={{
              left: g.left,
              bottom: g.bottom,
              width: g.size,
              transform: `rotate(${g.rotate}deg)`,
            }}
            className="absolute h-auto object-contain drop-shadow-[0_6px_8px_rgba(0,0,0,0.65)]"
          />
        ))}
      </div>

      {/* Random Action: Full-body 3D Santa Sneaks In, Places a Gift Box Under Tree & Disappears */}
      <AnimatePresence>
        {activeEvent?.type === 'drop-gift' && (
          <motion.img
            key={`gift-santa-${activeEvent.id}`}
            src="/Christmas/santa_gift.png"
            alt="Santa delivering gift"
            loading="eager"
            decoding="async"
            initial={{ x: '-115%', y: 0, scaleX: 1, opacity: 1 }}
            animate={{
              x: ['-115%', '12%', '16%', '12%', '-120%'],
              y: [0, 0, 8, 2, 0],
              rotate: [0, 3, 9, 2, -4],
            }}
            exit={{ opacity: 0 }}
            transition={{
              duration: 4.7,
              times: [0, 0.34, 0.5, 0.62, 1],
              ease: 'easeInOut',
            }}
            className="absolute bottom-[22%] left-0 w-[104px] h-auto object-contain z-[18] pointer-events-none drop-shadow-[0_8px_14px_rgba(0,0,0,0.75)]"
          />
        )}
      </AnimatePresence>

      {/* Smooth Falling Snowflakes */}
      <div className="absolute inset-0 pointer-events-none z-[20] overflow-hidden">
        {snowflakes.map((flake) => (
          <motion.div
            key={flake.id}
            initial={{ y: -20, x: 0 }}
            animate={{
              y: ['0vh', '65vh'],
              x: [0, flake.drift, 0],
            }}
            transition={{
              duration: flake.duration,
              delay: flake.delay,
              repeat: Infinity,
              ease: 'linear',
            }}
            style={{
              left: flake.left,
              width: flake.size,
              height: flake.size,
              opacity: flake.opacity,
            }}
            className="absolute -top-3 rounded-full bg-white shadow-[0_0_5px_rgba(255,255,255,0.85)]"
          />
        ))}
      </div>

      {/* Random Action: Realistic 3D Santa Peeks Playfully from Left or Right Edge */}
      <AnimatePresence>
        {activeEvent?.type === 'santa-peek' && (
          <motion.img
            key={`santa-peek-${activeEvent.id}`}
            src="/Christmas/santa_peek.png"
            alt="Santa Peeking"
            loading="eager"
            decoding="async"
            initial={
              activeEvent.side === 'left'
                ? { x: '-96%', rotate: -8 }
                : { x: '96%', rotate: 8, scaleX: -1 }
            }
            animate={
              activeEvent.side === 'left'
                ? { x: ['-96%', '-8%', '-4%', '-12%', '-96%'], rotate: [-8, 2, 0, 3, -8] }
                : { x: ['96%', '8%', '4%', '12%', '96%'], rotate: [8, -2, 0, -3, 8], scaleX: -1 }
            }
            exit={{ opacity: 0 }}
            transition={{
              duration: 2.95,
              times: [0, 0.24, 0.52, 0.78, 1],
              ease: 'easeInOut',
            }}
            className={`absolute bottom-[20%] ${
              activeEvent.side === 'left' ? 'left-0' : 'right-0'
            } w-[132px] h-auto object-contain z-[22] pointer-events-none drop-shadow-[0_10px_18px_rgba(0,0,0,0.75)]`}
          />
        )}
      </AnimatePresence>

      {/* Random Action: Realistic 3D Rudolph Reindeer Peeks Curiously from Side Edge */}
      <AnimatePresence>
        {activeEvent?.type === 'reindeer-peek' && (
          <motion.div
            key={`reindeer-peek-${activeEvent.id}`}
            initial={
              activeEvent.side === 'right'
                ? { x: '98%', rotate: 6 }
                : { x: '-98%', rotate: -6, scaleX: -1 }
            }
            animate={
              activeEvent.side === 'right'
                ? { x: ['98%', '4%', '1%', '6%', '98%'], rotate: [6, -2, 0, -3, 6] }
                : { x: ['-98%', '-4%', '-1%', '-6%', '-98%'], rotate: [-6, 2, 0, 3, -6], scaleX: -1 }
            }
            exit={{ opacity: 0 }}
            transition={{
              duration: 2.75,
              times: [0, 0.25, 0.54, 0.78, 1],
              ease: 'easeInOut',
            }}
            className={`absolute bottom-[24%] ${
              activeEvent.side === 'right' ? 'right-0' : 'left-0'
            } z-[22] pointer-events-none`}
          >
            <img
              src="/Christmas/reindeer_peek.png"
              alt="Rudolph Peeking"
              loading="eager"
              decoding="async"
              className="w-[126px] h-auto object-contain drop-shadow-[0_10px_18px_rgba(0,0,0,0.75)]"
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Tap Sparkle Ripple Feedback */}
      <AnimatePresence>
        {sparkleBurst > 0 && (
          <motion.div
            key={sparkleBurst}
            initial={{ opacity: 0.9, scale: 0.4 }}
            animate={{ opacity: 0, scale: 1.5 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.65, ease: 'easeOut' }}
            className="absolute left-1/2 top-[48%] -translate-x-1/2 -translate-y-1/2 w-40 h-40 rounded-full border-2 border-amber-300/70 pointer-events-none z-[24]"
          />
        )}
      </AnimatePresence>
    </div>
  );
}
