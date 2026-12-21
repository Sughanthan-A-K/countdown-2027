import React, { useState, useMemo, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';

const GIFT_IMAGES = [
  '/Christmas/gift_box.png',        // Crimson Red + Gold Bow
  '/Christmas/gift_box_blue.png',   // Royal Sapphire Blue + Silver Bow
  '/Christmas/gift_box_green.png',  // Emerald Green + Crimson Bow
  '/Christmas/gift_box_gold.png',   // Champagne Gold + Ruby Bow
  '/Christmas/gift_box_purple.png', // Royal Plum + Champagne Gold Bow
];

// Strictly max 4 balanced, roomy non-overlapping spots around the tree base (2 left, 2 right)
const GIFT_SLOTS = [
  { slot: 0, left: '15%', bottom: '22%', size: 37, rotate: -5 },
  { slot: 1, left: '70%', bottom: '22%', size: 39, rotate: 6 },
  { slot: 2, left: '26%', bottom: '19.5%', size: 32, rotate: 3 },
  { slot: 3, left: '60%', bottom: '19.5%', size: 33, rotate: -4 },
];

export default function ChristmasCard({ isTop }) {
  const [sparkleBurst, setSparkleBurst] = useState(0);
  const [isLit, setIsLit] = useState(false);
  const [activeEvent, setActiveEvent] = useState(null); // null | { id, type, side, moonY, screenW, dropImgIdx }
  const eventIdRef = useRef(0);
  const lastEventTypeRef = useRef(null);
  const audioCtxRef = useRef(null);
  const moonRef = useRef(null);

  // Daily storage keys so snow & delivered gift variety persist across the whole day
  const dateKey = useMemo(() => {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }, []);

  const snowStorageKey = `christmasSnow_${dateKey}`;
  const giftsStorageKey = `christmasGiftsV2_${dateKey}`;

  const [snowLevel, setSnowLevel] = useState(() => {
    try {
      const saved = parseFloat(localStorage.getItem(snowStorageKey));
      if (!isNaN(saved) && saved >= 0 && saved <= 1) return saved;
    } catch (_) {}
    return 0.08;
  });

  // Anti-clutter rolling gift state: max 4 neat slots; after 4 gifts, Santa swaps oldest slot with a new color!
  const [giftState, setGiftState] = useState(() => {
    try {
      const raw = localStorage.getItem(giftsStorageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.items) && parsed.items.length > 0) {
          return parsed;
        }
      }
    } catch (_) {}
    return {
      items: [{ slot: 0, imgIdx: 0, uid: 1 }],
      nextSlot: 1,
      nextColorIdx: 1,
      nextUid: 2,
    };
  });

  const giftStateRef = useRef(giftState);
  giftStateRef.current = giftState;

  // Natural scattered micro-snow crystal positions across the realistic pine boughs
  const treeFrostSpecs = useMemo(() => {
    const specs = [];
    for (let i = 0; i < 42; i++) {
      // Triangular pine silhouette band distribution (top y=14% -> base y=84%)
      const t = (i * 0.6180339887) % 1;
      const y = 14 + t * 68;
      const halfSpan = 6 + t * 34;
      const xOffset = (((i * 37) % 100) / 100 - 0.5) * 2 * halfSpan;
      const x = 50 + xOffset;
      specs.push({
        id: i,
        left: `${x.toFixed(1)}%`,
        top: `${y.toFixed(1)}%`,
        size: i % 5 === 0 ? 3 : i % 2 === 0 ? 2 : 1.5,
        threshold: i / 42, // Appears gradually one by one as snowLevel builds up
      });
    }
    return specs;
  }, []);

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
      const bellOffsets = [0.05, 0.25, 0.45, 0.9, 1.15, 1.35, 1.85, 2.05, 2.45, 3.0, 3.3, 3.7];
      bellOffsets.forEach((offset, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(idx % 2 === 0 ? 3136 : 3951, now + offset);
        gain.gain.setValueAtTime(0.0001, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.022, now + offset + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.22);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + 0.25);
      });

      const hoTimes = [0.75, 1.2, 1.68];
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
        gain.gain.exponentialRampToValueAtTime(0.068, now + tOff + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + tOff + 0.31);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + tOff);
        osc.stop(now + tOff + 0.34);
      });
    } catch (_) {}
  };

  // Gradual natural snow settling onto the Christmas tree across the whole day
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
      '/Christmas/santa_peek_full.png',
      '/Christmas/reindeer_peek.png',
      '/Christmas/santa_gift.png',
      ...GIFT_IMAGES,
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
        // Measure live moon vertical center so sleigh flies straight across the moon from screen edge to screen edge (E.T. style!)
        let moonY = window.innerHeight * 0.34;
        if (moonRef.current) {
          const rect = moonRef.current.getBoundingClientRect();
          if (rect.height > 0) {
            moonY = rect.top + rect.height / 2;
          }
        }
        const screenW = window.innerWidth || 1200;
        setActiveEvent({ id, type: 'sleigh', side: 'left', moonY, screenW });
        playSleighAndHoHoHo();
        clearTimer = setTimeout(() => {
          if (!cancelled) setActiveEvent(null);
          scheduleNext(7000, 11500);
        }, 7200);
      } else if (chosen === 'santa-peek') {
        setActiveEvent({ id, type: 'santa-peek', side });
        clearTimer = setTimeout(() => {
          if (!cancelled) setActiveEvent(null);
          scheduleNext(6000, 10000);
        }, 3800);
      } else if (chosen === 'reindeer-peek') {
        setActiveEvent({ id, type: 'reindeer-peek', side });
        clearTimer = setTimeout(() => {
          if (!cancelled) setActiveEvent(null);
          scheduleNext(5800, 9500);
        }, 3000);
      } else if (chosen === 'reindeer-then-santa') {
        setActiveEvent({ id, type: 'reindeer-peek', side: 'right' });
        followTimer = setTimeout(() => {
          if (cancelled) return;
          eventIdRef.current += 1;
          setActiveEvent({ id: eventIdRef.current, type: 'santa-peek', side: 'left' });
        }, 2700);
        clearTimer = setTimeout(() => {
          if (!cancelled) setActiveEvent(null);
          scheduleNext(7500, 11500);
        }, 6500);
      } else if (chosen === 'drop-gift') {
        const currentColor = giftStateRef.current.nextColorIdx % GIFT_IMAGES.length;
        setActiveEvent({ id, type: 'drop-gift', side: 'left', dropImgIdx: currentColor });
        // Drop a fresh colored gift box under the tree into one of the 4 neat slots (replaces oldest slot once full -> zero clutter!)
        giftDropTimer = setTimeout(() => {
          if (cancelled) return;
          setGiftState((prev) => {
            const slot = prev.nextSlot % GIFT_SLOTS.length;
            const imgIdx = prev.nextColorIdx % GIFT_IMAGES.length;
            const uid = prev.nextUid;
            const filtered = prev.items.filter((it) => it.slot !== slot);
            const nextState = {
              items: [...filtered, { slot, imgIdx, uid }],
              nextSlot: (slot + 1) % GIFT_SLOTS.length,
              nextColorIdx: (imgIdx + 1) % GIFT_IMAGES.length,
              nextUid: uid + 1,
            };
            try {
              localStorage.setItem(giftsStorageKey, JSON.stringify(nextState));
            } catch (_) {}
            return nextState;
          });
        }, 2300);
        clearTimer = setTimeout(() => {
          if (!cancelled) setActiveEvent(null);
          scheduleNext(8500, 12500);
        }, 4900);
      }
    };

    const scheduleNext = (minMs, maxMs) => {
      clearTimeout(nextTimer);
      const delay = minMs + Math.random() * (maxMs - minMs);
      nextTimer = setTimeout(triggerEvent, delay);
    };

    // Kick off first surprise quickly (~2.2s)
    nextTimer = setTimeout(triggerEvent, 2200);

    return () => {
      cancelled = true;
      clearTimeout(nextTimer);
      clearTimeout(clearTimer);
      clearTimeout(giftDropTimer);
      clearTimeout(followTimer);
    };
  }, [isTop, giftsStorageKey]);

  // Subtle twinkling winter stars
  const stars = useMemo(
    () =>
      Array.from({ length: 30 }, (_, i) => ({
        id: i,
        left: `${(i * 23 + 11) % 96}%`,
        top: `${4 + ((i * 17) % 44)}%`,
        size: i % 5 === 0 ? 2.5 : 1.5,
        duration: 2.0 + (i % 4) * 0.9,
        delay: (i * 0.35) % 3,
      })),
    []
  );

  // Natural 3-layer falling snow (distant soft mist flakes + mid flakes + crisp bright foreground flakes)
  const snowflakes = useMemo(
    () =>
      Array.from({ length: 32 }, (_, i) => {
        const layer = i % 3; // 0 = distant blurred, 1 = mid, 2 = bright crisp foreground
        return {
          id: i,
          layer,
          left: `${(i * 19 + 5) % 98}%`,
          size: layer === 2 ? 3.8 + (i % 2) * 1.1 : layer === 1 ? 2.6 + (i % 2) * 0.6 : 1.8,
          duration: layer === 2 ? 4.8 + (i % 3) * 0.9 : layer === 1 ? 6.6 + (i % 4) * 1.0 : 9.2 + (i % 3) * 1.4,
          delay: -(i * 0.55),
          drift: i % 2 === 0 ? 12 + layer * 4 : -(12 + layer * 4),
          opacity: layer === 2 ? 0.92 : layer === 1 ? 0.68 : 0.42,
        };
      }),
    []
  );

  const handleCardTap = (e) => {
    e.stopPropagation();
    if (!isTop) return;
    unlockAudio();
    setIsLit((prev) => !prev);
    setSparkleBurst((c) => c + 1);
  };

  // Full-screen E.T.-style sleigh crossing rendered via portal so it enters far outside left screen, crosses the moon, and flies completely off right screen!
  const sleighPortal =
    typeof document !== 'undefined'
      ? createPortal(
          <AnimatePresence>
            {isTop && activeEvent?.type === 'sleigh' && (
              <motion.div
                key={`sleigh-portal-${activeEvent.id}`}
                initial={{
                  x: -240,
                  y: activeEvent.moonY + 28,
                  scale: 0.78,
                  rotate: -5,
                }}
                animate={{
                  x: [
                    -240,
                    activeEvent.screenW * 0.28,
                    activeEvent.screenW * 0.52,
                    activeEvent.screenW * 0.78,
                    activeEvent.screenW + 260,
                  ],
                  y: [
                    activeEvent.moonY + 34,
                    activeEvent.moonY + 6,
                    activeEvent.moonY - 28,
                    activeEvent.moonY - 46,
                    activeEvent.moonY - 26,
                  ],
                  scale: [0.76, 0.9, 0.95, 0.88, 0.72],
                  rotate: [-5, -7, -4, 0, 5],
                }}
                exit={{ opacity: 0 }}
                transition={{
                  duration: 6.8,
                  times: [0, 0.28, 0.52, 0.76, 1],
                  ease: 'linear',
                }}
                className="fixed top-0 left-0 z-[130] pointer-events-none flex items-center"
              >
                {/* Delicate golden stardust wake trailing behind the sleigh */}
                <div
                  className="absolute right-[78%] top-[58%] w-32 h-[3px] rounded-full opacity-80 blur-[1px]"
                  style={{
                    background:
                      'linear-gradient(90deg, transparent 0%, rgba(251,191,36,0.35) 45%, rgba(254,240,138,0.95) 100%)',
                  }}
                />
                <div className="relative">
                  <motion.span
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: [0, 0.95, 0.95, 0], y: [4, -5, -10, -16] }}
                    transition={{ duration: 4.0, delay: 1.1, ease: 'easeOut' }}
                    className="absolute -top-5 left-2 text-xs font-bold tracking-wider italic text-amber-200 whitespace-nowrap drop-shadow-[0_0_8px_rgba(251,191,36,0.95)]"
                  >
                    Ho! Ho! Ho!
                  </motion.span>
                  <img
                    src="/Christmas/santa_sleigh.png"
                    alt="Santa Sleigh"
                    loading="eager"
                    decoding="async"
                    className="w-[155px] sm:w-[180px] h-auto object-contain drop-shadow-[0_6px_16px_rgba(0,0,0,0.45)]"
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )
      : null;

  return (
    <>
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
        <div
          ref={moonRef}
          className="absolute top-[20%] right-[10%] z-[2] pointer-events-none flex items-center justify-center"
        >
          <div
            className="absolute w-32 h-32 rounded-full"
            style={{
              background:
                'radial-gradient(circle, rgba(254,249,195,0.3) 0%, rgba(186,230,253,0.14) 46%, transparent 74%)',
            }}
          />
          <div
            className="relative w-[54px] h-[54px] rounded-full overflow-hidden"
            style={{
              background:
                'radial-gradient(circle at 36% 32%, #fffef5 0%, #fef3c7 52%, #dbeafe 88%, #cbd5e1 100%)',
              boxShadow:
                '0 0 22px rgba(254,243,199,0.58), 0 0 44px rgba(186,230,253,0.28), inset -6px -4px 12px rgba(148,163,184,0.3)',
            }}
          >
            <div className="absolute top-[20%] left-[22%] w-3.5 h-3.5 rounded-full bg-slate-400/20 blur-[1px]" />
            <div className="absolute top-[52%] left-[54%] w-4 h-3 rounded-full bg-slate-400/20 blur-[1px]" />
            <div className="absolute top-[60%] left-[26%] w-2.5 h-2.5 rounded-full bg-slate-400/15 blur-[0.8px]" />
          </div>
        </div>

        {/* Subtle Night Mist Clouds drifting behind the tree */}
        <motion.div
          animate={{ x: [-16, 18, -16] }}
          transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute top-[28%] left-[-10%] w-[120%] h-20 pointer-events-none z-[3] opacity-25"
          style={{
            background:
              'radial-gradient(ellipse at 30% 50%, rgba(186,230,253,0.45) 0%, transparent 65%), radial-gradient(ellipse at 72% 55%, rgba(226,232,240,0.35) 0%, transparent 65%)',
            filter: 'blur(12px)',
          }}
        />

        {/* Distant Outdoor Pine Forest Silhouette */}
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

        {/* Outdoor Snowy Rolling Ground Hills (softly brightens slightly as snow builds up across the day) */}
        <svg
          viewBox="0 0 340 120"
          preserveAspectRatio="none"
          className="absolute bottom-0 left-0 right-0 w-full h-[126px] pointer-events-none z-[10]"
        >
          <defs>
            <linearGradient id="snowGroundBack" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#cbd5e1" stopOpacity={0.38 + snowLevel * 0.16} />
              <stop offset="100%" stopColor="#1e293b" stopOpacity="0.88" />
            </linearGradient>
            <linearGradient id="snowGroundFront" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f1f5f9" stopOpacity={0.78 + snowLevel * 0.14} />
              <stop offset="48%" stopColor="#64748b" stopOpacity="0.56" />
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
            opacity: isLit ? [0.6, 0.9, 0.6] : [0.28, 0.45, 0.28],
            scale: isLit ? [1, 1.1, 1] : [1, 1.04, 1],
          }}
          transition={{ duration: isLit ? 1.8 : 3.2, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute left-1/2 top-[53%] -translate-x-1/2 -translate-y-1/2 w-52 h-56 rounded-full pointer-events-none z-[11]"
          style={{
            background:
              'radial-gradient(circle, rgba(251,191,36,0.3) 0%, rgba(16,185,129,0.12) 50%, transparent 74%)',
          }}
        />

        {/* Realistic 3D Outdoor Pine Christmas Tree (lowered below header text for clean sky breathing room!) */}
        <div className="absolute inset-0 flex items-end justify-center pb-[20%] pointer-events-none z-[14]">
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
              className={`w-[162px] sm:w-[172px] h-auto object-contain transition-all duration-700 ${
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
              className="absolute top-[2%] left-1/2 -translate-x-1/2 w-11 h-11 rounded-full pointer-events-none"
              style={{
                background:
                  'radial-gradient(circle, rgba(254,240,138,0.85) 0%, rgba(251,191,36,0.3) 45%, transparent 72%)',
              }}
            />

            {/* Natural micro-crystalline snow flecks gradually resting on pine tips over the whole day (zero artificial blobs!) */}
            <div className="absolute inset-0 pointer-events-none">
              {treeFrostSpecs.map((sp) => {
                const visible = snowLevel >= sp.threshold;
                return (
                  <div
                    key={sp.id}
                    style={{
                      left: sp.left,
                      top: sp.top,
                      width: sp.size,
                      height: sp.size,
                      opacity: visible ? 0.48 : 0,
                      transition: 'opacity 1.8s ease-out',
                      filter: 'blur(0.4px)',
                    }}
                    className="absolute rounded-full bg-white shadow-[0_0_3px_rgba(255,255,255,0.75)]"
                  />
                );
              })}
            </div>
          </motion.div>
        </div>

        {/* Neat Anti-Clutter 4-Slot Gift Boxes (distinct colors, swaps oldest slot smoothly once full!) */}
        <div className="absolute inset-0 pointer-events-none z-[16]">
          <AnimatePresence>
            {giftState.items.map((item) => {
              const slotCfg = GIFT_SLOTS[item.slot] || GIFT_SLOTS[0];
              const imgSrc = GIFT_IMAGES[item.imgIdx % GIFT_IMAGES.length];
              return (
                <motion.div
                  key={`gift-${item.slot}-${item.uid}`}
                  initial={{ scale: 0.15, y: -14, opacity: 0 }}
                  animate={{ scale: 1, y: 0, opacity: 1 }}
                  exit={{ scale: 0.4, opacity: 0 }}
                  transition={{ type: 'spring', stiffness: 260, damping: 18 }}
                  style={{
                    left: slotCfg.left,
                    bottom: slotCfg.bottom,
                    width: slotCfg.size,
                    transform: `rotate(${slotCfg.rotate}deg)`,
                  }}
                  className="absolute flex flex-col items-center"
                >
                  <img
                    src={imgSrc}
                    alt="Christmas Gift"
                    className="w-full h-auto object-contain drop-shadow-[0_6px_8px_rgba(0,0,0,0.68)]"
                  />
                  {/* Soft contact shadow on the snow */}
                  <div className="w-[80%] h-1.5 -mt-1 rounded-full bg-black/40 blur-[2px]" />
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>

        {/* Random Action: Full-body 3D Santa Sneaks In, Places a Colored Gift Box Under Tree & Disappears */}
        <AnimatePresence>
          {activeEvent?.type === 'drop-gift' && (
            <motion.img
              key={`gift-santa-${activeEvent.id}`}
              src="/Christmas/santa_gift.png"
              alt="Santa delivering gift"
              loading="eager"
              decoding="async"
              initial={{ x: '-115%', y: 0, opacity: 1 }}
              animate={{
                x: ['-115%', '10%', '15%', '10%', '-120%'],
                y: [0, 0, 7, 2, 0],
                rotate: [0, 3, 9, 2, -4],
              }}
              exit={{ opacity: 0 }}
              transition={{
                duration: 4.7,
                times: [0, 0.34, 0.5, 0.62, 1],
                ease: 'easeInOut',
              }}
              className="absolute bottom-[19.5%] left-0 w-[104px] h-auto object-contain z-[18] pointer-events-none drop-shadow-[0_8px_14px_rgba(0,0,0,0.75)]"
            />
          )}
        </AnimatePresence>

        {/* Natural Multi-Depth Falling Snowflakes */}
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
                filter: flake.layer === 0 ? 'blur(0.7px)' : 'none',
              }}
              className="absolute -top-3 rounded-full bg-white shadow-[0_0_5px_rgba(255,255,255,0.85)]"
            />
          ))}
        </div>

        {/* Random Action: Full-Body Standing 3D Santa Peeks In on the Snow & Says "Merry Christmas!" (ZERO cut-off!) */}
        <AnimatePresence>
          {activeEvent?.type === 'santa-peek' && (
            <motion.div
              key={`santa-peek-full-${activeEvent.id}`}
              initial={{
                x: activeEvent.side === 'left' ? '-105%' : '105%',
              }}
              animate={{
                x:
                  activeEvent.side === 'left'
                    ? ['-105%', '4%', '4%', '2%', '-105%']
                    : ['105%', '-4%', '-4%', '-2%', '105%'],
              }}
              exit={{ opacity: 0 }}
              transition={{
                duration: 3.6,
                times: [0, 0.22, 0.56, 0.78, 1],
                ease: 'easeInOut',
              }}
              className={`absolute bottom-[17%] ${
                activeEvent.side === 'left' ? 'left-1' : 'right-1'
              } z-[22] pointer-events-none flex flex-col items-center`}
            >
              {/* Festive "Merry Christmas!" Speech Bubble next to Santa's face */}
              <motion.div
                initial={{ opacity: 0, scale: 0.65, y: 6 }}
                animate={{
                  opacity: [0, 0, 1, 1, 0],
                  scale: [0.65, 0.65, 1, 1, 0.75],
                  y: [6, 6, 0, 0, 4],
                }}
                transition={{
                  duration: 3.5,
                  times: [0, 0.18, 0.28, 0.72, 0.86],
                  ease: 'easeOut',
                }}
                className={`mb-1 px-2.5 py-1 rounded-xl bg-white/95 text-red-700 text-[10px] font-extrabold tracking-wide shadow-[0_4px_12px_rgba(0,0,0,0.4)] border border-amber-300/80 whitespace-nowrap relative ${
                  activeEvent.side === 'left' ? 'self-end mr-0' : 'self-start ml-0'
                }`}
              >
                Merry Christmas! 🎄
                <span
                  className={`absolute -bottom-1 w-2 h-2 bg-white/95 border-r border-b border-amber-300/80 rotate-45 ${
                    activeEvent.side === 'left' ? 'left-4' : 'right-4'
                  }`}
                />
              </motion.div>

              <img
                src="/Christmas/santa_peek_full.png"
                alt="Santa wishing Merry Christmas"
                loading="eager"
                decoding="async"
                style={{
                  transform: activeEvent.side === 'right' ? 'scaleX(-1)' : 'none',
                }}
                className="w-[100px] h-auto object-contain drop-shadow-[0_10px_18px_rgba(0,0,0,0.75)]"
              />
              {/* Soft ground contact shadow so Santa stands firmly on the snow hill */}
              <div className="w-16 h-2 -mt-1.5 rounded-full bg-black/45 blur-[2.5px]" />
            </motion.div>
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
                duration: 2.85,
                times: [0, 0.25, 0.54, 0.78, 1],
                ease: 'easeInOut',
              }}
              className={`absolute bottom-[25%] ${
                activeEvent.side === 'right' ? 'right-0' : 'left-0'
              } z-[22] pointer-events-none`}
            >
              <img
                src="/Christmas/reindeer_peek.png"
                alt="Rudolph Peeking"
                loading="eager"
                decoding="async"
                className="w-[122px] h-auto object-contain drop-shadow-[0_10px_18px_rgba(0,0,0,0.75)]"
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
              className="absolute left-1/2 top-[53%] -translate-x-1/2 -translate-y-1/2 w-40 h-40 rounded-full border-2 border-amber-300/70 pointer-events-none z-[24]"
            />
          )}
        </AnimatePresence>
      </div>

      {/* Full-Screen E.T.-Style Santa Sleigh Portal */}
      {sleighPortal}
    </>
  );
}
