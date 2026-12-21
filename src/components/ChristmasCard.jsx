import React, { useState, useMemo, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const GIFT_IMAGES = [
  '/Christmas/gift_box.png',        // 0: Crimson Red + Gold Bow
  '/Christmas/gift_box_blue.png',   // 1: Royal Sapphire Blue + Silver Bow
  '/Christmas/gift_box_green.png',  // 2: Emerald Green + Crimson Bow
  '/Christmas/gift_box_gold.png',   // 3: Champagne Gold + Ruby Bow
  '/Christmas/gift_box_purple.png', // 4: Royal Plum + Champagne Gold Bow
];

// Matching held-gift Santa images so Santa ALWAYS drops the exact color gift he holds!
const SANTA_GIFT_IMAGES = [
  '/Christmas/santa_gift.png',        // 0: Red + Gold
  '/Christmas/santa_gift_blue.png',   // 1: Blue + Silver
  '/Christmas/santa_gift_green.png',  // 2: Green + Crimson
  '/Christmas/santa_gift_gold.png',   // 3: Gold + Ruby
  '/Christmas/santa_gift_purple.png', // 4: Purple + Gold
];

// Max 4 roomy grounded slots resting firmly ON the snowy ground mound (2 left, 2 right)
const GIFT_SLOTS = [
  { slot: 0, side: 'left',  left: '14%', bottom: '17%',   size: 36, rotate: -4 },
  { slot: 1, side: 'right', left: '72%', bottom: '17%',   size: 37, rotate: 5 },
  { slot: 2, side: 'left',  left: '26%', bottom: '15.2%', size: 32, rotate: 3 },
  { slot: 3, side: 'right', left: '61%', bottom: '15.2%', size: 33, rotate: -3 },
];

export default function ChristmasCard({ isTop }) {
  const [sparkleBurst, setSparkleBurst] = useState(0);
  const [treeVisible, setTreeVisible] = useState(false);
  const [isLit, setIsLit] = useState(false);
  const [activeEvent, setActiveEvent] = useState(null); // null | { id, type, side, dir, slot, imgIdx }
  const eventIdRef = useRef(0);
  const lastEventTypeRef = useRef(null);
  const lastSleighDirRef = useRef('ltr');
  const lastPeekSideRef = useRef('left');
  const audioCtxRef = useRef(null);

  // Daily storage keys so snow accumulation persists across the whole day
  const dateKey = useMemo(() => {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }, []);

  const snowStorageKey = `christmasSnow_${dateKey}`;
  const giftsStorageKey = `christmasGiftsV3_${dateKey}`;

  const [snowLevel, setSnowLevel] = useState(() => {
    try {
      const saved = parseFloat(localStorage.getItem(snowStorageKey));
      if (!isNaN(saved) && saved >= 0 && saved <= 1) return saved;
    } catch (_) {}
    return 0.08;
  });

  // Start clean so the opening intro drops the very first gift right before your eyes!
  const [giftState, setGiftState] = useState(() => {
    try {
      const raw = localStorage.getItem(giftsStorageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.items)) return parsed;
      }
    } catch (_) {}
    return { items: [], nextSlot: 0, nextColorIdx: 0, nextUid: 1 };
  });

  const giftStateRef = useRef(giftState);
  giftStateRef.current = giftState;

  // Natural micro-snow crystal positions scattered lightly across pine boughs
  const treeFrostSpecs = useMemo(() => {
    const specs = [];
    for (let i = 0; i < 42; i++) {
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
        threshold: i / 42,
      });
    }
    return specs;
  }, []);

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
        gain.gain.exponentialRampToValueAtTime(0.02, now + offset + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.22);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + 0.25);
      });

      const hoTimes = [0.7, 1.15, 1.62];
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
        gain.gain.exponentialRampToValueAtTime(0.065, now + tOff + 0.05);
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

  // Preload all realistic 3D assets cleanly
  useEffect(() => {
    [
      '/Christmas/christmas_tree.png',
      '/Christmas/santa_sleigh.png',
      '/Christmas/santa_peek.png',
      '/Christmas/reindeer_peek.png',
      ...GIFT_IMAGES,
      ...SANTA_GIFT_IMAGES,
    ].forEach((u) => {
      const img = new Image();
      img.src = u;
    });
  }, []);

  // Choreographed Opening Intro + Natural Random Story Loop
  useEffect(() => {
    if (!isTop) {
      setActiveEvent(null);
      return;
    }

    let cancelled = false;
    const timers = [];
    const after = (ms, fn) => {
      const t = setTimeout(() => {
        if (!cancelled) fn();
      }, ms);
      timers.push(t);
      return t;
    };

    const dropGiftNow = (onDone) => {
      const slot = giftStateRef.current.nextSlot % GIFT_SLOTS.length;
      const imgIdx = giftStateRef.current.nextColorIdx % GIFT_IMAGES.length;
      const slotCfg = GIFT_SLOTS[slot];
      eventIdRef.current += 1;
      setActiveEvent({
        id: eventIdRef.current,
        type: 'drop-gift',
        side: slotCfg.side,
        slot,
        imgIdx,
      });

      // Place the EXACT matching color gift box onto the EXACT same side slot mid-visit!
      after(2150, () => {
        setGiftState((prev) => {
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
      });

      after(4700, () => {
        setActiveEvent(null);
        if (onDone) onDone();
      });
    };

    const santaPeekNow = (side, onDone) => {
      lastPeekSideRef.current = side;
      eventIdRef.current += 1;
      setActiveEvent({ id: eventIdRef.current, type: 'santa-peek', side });
      after(3300, () => {
        setActiveEvent(null);
        if (onDone) onDone();
      });
    };

    const reindeerPeekNow = (side, onDone) => {
      eventIdRef.current += 1;
      setActiveEvent({ id: eventIdRef.current, type: 'reindeer-peek', side });
      after(2700, () => {
        setActiveEvent(null);
        if (onDone) onDone();
      });
    };

    const sleighFlyNow = (dir, onDone) => {
      lastSleighDirRef.current = dir;
      eventIdRef.current += 1;
      setActiveEvent({ id: eventIdRef.current, type: 'sleigh', dir });
      playSleighAndHoHoHo();
      after(6400, () => {
        setActiveEvent(null);
        if (onDone) onDone();
      });
    };

    const scheduleRandomNext = () => {
      const delay = 5200 + Math.random() * 4800;
      after(delay, runRandomEvent);
    };

    const runRandomEvent = () => {
      const pool = ['drop-gift', 'santa-peek', 'reindeer-peek', 'santa-then-reindeer', 'sleigh'];
      const candidates = pool.filter((p) => p !== lastEventTypeRef.current);
      const chosen = candidates[Math.floor(Math.random() * candidates.length)];
      lastEventTypeRef.current = chosen;

      if (chosen === 'drop-gift') {
        dropGiftNow(scheduleRandomNext);
      } else if (chosen === 'santa-peek') {
        const side = Math.random() > 0.5 ? 'left' : 'right';
        santaPeekNow(side, scheduleRandomNext);
      } else if (chosen === 'reindeer-peek') {
        // Reindeer naturally pops up on the OPPOSITE side from where Santa last peeked!
        const oppositeSide = lastPeekSideRef.current === 'left' ? 'right' : 'left';
        reindeerPeekNow(oppositeSide, scheduleRandomNext);
      } else if (chosen === 'santa-then-reindeer') {
        const santaSide = Math.random() > 0.5 ? 'left' : 'right';
        const deerSide = santaSide === 'left' ? 'right' : 'left';
        santaPeekNow(santaSide, () => {
          after(350, () => {
            reindeerPeekNow(deerSide, scheduleRandomNext);
          });
        });
      } else if (chosen === 'sleigh') {
        // Alternate Left->Right and Right->Left naturally across the moon behind the tree!
        const nextDir = lastSleighDirRef.current === 'ltr' ? 'rtl' : 'ltr';
        sleighFlyNow(nextDir, scheduleRandomNext);
      }
    };

    // === OPENING CINEMATIC INTRO ===
    // 1. Tree appears gracefully onto the snowy hill (lights dim)
    setTreeVisible(false);
    setIsLit(false);
    after(250, () => setTreeVisible(true));
    // 2. Warm fairy lights flick ON with golden glow!
    after(1200, () => {
      setIsLit(true);
      setSparkleBurst((c) => c + 1);
    });
    // 3. Santa sneaks in quietly & drops the first gift -> peeks back saying "Merry Christmas!" ->
    //    Rudolph peeks from the OPPOSITE side -> Santa flies his sleigh Left->Right behind the tree!
    after(2100, () => {
      lastEventTypeRef.current = 'drop-gift';
      dropGiftNow(() => {
        after(350, () => {
          santaPeekNow('left', () => {
            after(350, () => {
              reindeerPeekNow('right', () => {
                after(450, () => {
                  sleighFlyNow('ltr', scheduleRandomNext);
                });
              });
            });
          });
        });
      });
    });

    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
    };
  }, [isTop, giftsStorageKey]);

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

  // Natural 3-depth-layer falling winter snow
  const snowflakes = useMemo(
    () =>
      Array.from({ length: 32 }, (_, i) => {
        const layer = i % 3;
        return {
          id: i,
          layer,
          left: `${(i * 19 + 5) % 98}%`,
          size: layer === 2 ? 3.6 + (i % 2) * 1.1 : layer === 1 ? 2.5 + (i % 2) * 0.6 : 1.8,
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

  const activeDropSlot =
    activeEvent?.type === 'drop-gift' ? GIFT_SLOTS[activeEvent.slot] || GIFT_SLOTS[0] : null;

  return (
    <div
      onClick={handleCardTap}
      className="absolute inset-0 rounded-3xl overflow-hidden cursor-pointer select-none"
      style={{
        background:
          'linear-gradient(180deg, #030916 0%, #07192d 34%, #0b2a3c 64%, #071722 100%)',
      }}
    >
      {/* Twinkling Winter Night Stars */}
      <div className="absolute inset-0 pointer-events-none z-[1]">
        {stars.map((s) => (
          <motion.div
            key={s.id}
            animate={{ opacity: [0.25, 0.95, 0.25] }}
            transition={{ duration: s.duration, delay: s.delay, repeat: Infinity, ease: 'easeInOut' }}
            style={{ left: s.left, top: s.top, width: s.size, height: s.size }}
            className="absolute rounded-full bg-amber-50 shadow-[0_0_4px_rgba(255,255,255,0.85)]"
          />
        ))}
      </div>

      {/* Medium-sized realistic glowing Moon */}
      <div className="absolute top-[20%] right-[10%] z-[2] pointer-events-none flex items-center justify-center">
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
        className="absolute top-[27%] left-[-10%] w-[120%] h-20 pointer-events-none z-[3] opacity-25"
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
        className="absolute bottom-[16%] left-0 right-0 w-full h-[108px] pointer-events-none z-[5] opacity-75"
      >
        <path
          d="M0 120 L0 86 L16 60 L28 84 L42 52 L56 82 L72 64 L84 86 L98 46 L114 82 L128 66 L142 84 L162 56 L178 86 L198 54 L214 84 L232 62 L248 86 L264 50 L280 82 L296 64 L310 86 L326 58 L340 84 L340 120 Z"
          fill="#061923"
        />
      </svg>

      {/* Small Distant Santa Sleigh flying strictly INSIDE the card, BEHIND the Christmas tree, crossing Left->Right OR Right->Left! */}
      <AnimatePresence>
        {activeEvent?.type === 'sleigh' && (
          <motion.div
            key={`sleigh-card-${activeEvent.id}`}
            initial={{
              left: activeEvent.dir === 'ltr' ? '-38%' : '105%',
              top: activeEvent.dir === 'ltr' ? '31%' : '25%',
              scale: 0.72,
              opacity: 0,
            }}
            animate={{
              left:
                activeEvent.dir === 'ltr'
                  ? ['-38%', '12%', '52%', '108%']
                  : ['108%', '56%', '12%', '-38%'],
              top:
                activeEvent.dir === 'ltr'
                  ? ['32%', '24%', '18%', '22%']
                  : ['24%', '19%', '23%', '30%'],
              scale: [0.68, 0.85, 0.82, 0.65],
              opacity: [0, 1, 1, 0],
            }}
            exit={{ opacity: 0 }}
            transition={{ duration: 6.2, times: [0, 0.25, 0.72, 1], ease: 'easeInOut' }}
            className="absolute z-[6] pointer-events-none flex items-center"
          >
            <div className="relative">
              {/* Soft un-mirrored Ho! Ho! Ho! sparkle above distant sleigh */}
              <motion.span
                initial={{ opacity: 0, y: 3 }}
                animate={{ opacity: [0, 0.95, 0.95, 0], y: [3, -4, -8, -12] }}
                transition={{ duration: 3.6, delay: 0.8, ease: 'easeOut' }}
                className="absolute -top-4 left-2 text-[9px] font-bold tracking-wider italic text-amber-200 whitespace-nowrap drop-shadow-[0_0_6px_rgba(251,191,36,0.9)]"
              >
                Ho! Ho! Ho!
              </motion.span>
              {/* Soft golden stardust trail */}
              <div
                className={`absolute top-[56%] w-20 h-[2.5px] rounded-full opacity-75 blur-[0.8px] ${
                  activeEvent.dir === 'ltr' ? 'right-[82%]' : 'left-[82%] rotate-180'
                }`}
                style={{
                  background:
                    'linear-gradient(90deg, transparent 0%, rgba(251,191,36,0.35) 50%, rgba(254,240,138,0.95) 100%)',
                }}
              />
              <img
                src="/Christmas/santa_sleigh.png"
                alt="Santa Sleigh"
                loading="eager"
                decoding="async"
                style={{
                  transform: activeEvent.dir === 'rtl' ? 'scaleX(-1)' : 'none',
                }}
                className="w-[92px] sm:w-[98px] h-auto object-contain drop-shadow-[0_0_8px_rgba(254,240,138,0.3)]"
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Outdoor Snowy Ground Hills (moonlit snowy ridge where tree/gifts/Santa firmly stand + deep dark bottom for ultra-crisp text!) */}
      <svg
        viewBox="0 0 340 120"
        preserveAspectRatio="none"
        className="absolute bottom-0 left-0 right-0 w-full h-[132px] pointer-events-none z-[10]"
      >
        <defs>
          <linearGradient id="snowGroundBack" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#cbd5e1" stopOpacity={0.34 + snowLevel * 0.14} />
            <stop offset="100%" stopColor="#0f172a" stopOpacity="0.92" />
          </linearGradient>
          <linearGradient id="snowGroundFront" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#e2e8f0" stopOpacity={0.72 + snowLevel * 0.14} />
            <stop offset="28%" stopColor="#64748b" stopOpacity="0.65" />
            <stop offset="56%" stopColor="#1e293b" stopOpacity="0.94" />
            <stop offset="100%" stopColor="#050c17" stopOpacity="0.99" />
          </linearGradient>
        </defs>
        <path
          d="M0 38 Q 90 12 190 36 T 340 28 L 340 120 L 0 120 Z"
          fill="url(#snowGroundBack)"
        />
        <path
          d="M0 44 Q 115 24 225 46 T 340 38 L 340 120 L 0 120 Z"
          fill="url(#snowGroundFront)"
        />
      </svg>

      {/* Warm Ambient Halo Behind the Tree */}
      <motion.div
        animate={{
          opacity: isLit ? [0.58, 0.88, 0.58] : [0.08, 0.14, 0.08],
          scale: isLit ? [1, 1.1, 1] : [0.95, 1, 0.95],
        }}
        transition={{ duration: isLit ? 1.8 : 3.2, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute left-1/2 top-[56%] -translate-x-1/2 -translate-y-1/2 w-52 h-56 rounded-full pointer-events-none z-[11]"
        style={{
          background:
            'radial-gradient(circle, rgba(251,191,36,0.34) 0%, rgba(16,185,129,0.12) 50%, transparent 74%)',
        }}
      />

      {/* Realistic 3D Outdoor Pine Christmas Tree (pops up in intro, then warm lights flick ON!) */}
      <div className="absolute inset-0 flex items-end justify-center pb-[16.5%] pointer-events-none z-[14]">
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 18 }}
          animate={{
            opacity: treeVisible ? 1 : 0,
            scale: treeVisible ? (sparkleBurst > 0 ? [1, 1.03, 1] : 1) : 0.9,
            y: treeVisible ? 0 : 18,
          }}
          transition={{ duration: treeVisible && sparkleBurst === 0 ? 0.85 : 0.45, ease: 'easeOut' }}
          className="relative flex items-center justify-center"
        >
          <img
            src="/Christmas/christmas_tree.png"
            alt="Christmas Tree"
            loading="eager"
            decoding="async"
            className={`w-[162px] sm:w-[172px] h-auto object-contain transition-all duration-1000 ${
              isLit
                ? 'brightness-110 contrast-105 drop-shadow-[0_0_20px_rgba(251,191,36,0.38)]'
                : 'brightness-75 contrast-95 saturate-75 drop-shadow-[0_10px_20px_rgba(0,0,0,0.75)]'
            }`}
          />

          {/* Star topper halo glows bright once lights turn ON */}
          <motion.div
            animate={{
              opacity: isLit ? [0.65, 1, 0.65] : 0,
              scale: isLit ? [0.92, 1.22, 0.92] : 0.7,
            }}
            transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute top-[2%] left-1/2 -translate-x-1/2 w-11 h-11 rounded-full pointer-events-none"
            style={{
              background:
                'radial-gradient(circle, rgba(254,240,138,0.88) 0%, rgba(251,191,36,0.32) 45%, transparent 72%)',
            }}
          />

          {/* Natural micro-crystalline snow flecks gradually resting on pine tips over the whole day */}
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

      {/* Neat Grounded 4-Slot Gift Boxes (resting firmly ON the snow ground above the lower dark ridge!) */}
      <div className="absolute inset-0 pointer-events-none z-[23]">
        <AnimatePresence>
          {giftState.items.map((item) => {
            const slotCfg = GIFT_SLOTS[item.slot] || GIFT_SLOTS[0];
            const imgSrc = GIFT_IMAGES[item.imgIdx % GIFT_IMAGES.length];
            return (
              <motion.div
                key={`gift-${item.slot}-${item.uid}`}
                initial={{ scale: 0.2, y: -8, opacity: 0 }}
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
                  className="w-full h-auto object-contain relative z-[2] drop-shadow-[0_3px_5px_rgba(0,0,0,0.6)]"
                />
                {/* Crisp snow-ground contact shadow directly under box base */}
                <div className="w-[88%] h-2 -mt-1.5 rounded-full bg-black/55 blur-[2px] relative z-[1]" />
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* Random Action: Full-body Santa Sneaks In on the EXACT side of the gift slot holding the EXACT matching colored gift box! */}
      <AnimatePresence>
        {activeEvent?.type === 'drop-gift' && activeDropSlot && (
          <motion.img
            key={`gift-santa-${activeEvent.id}`}
            src={SANTA_GIFT_IMAGES[activeEvent.imgIdx % SANTA_GIFT_IMAGES.length]}
            alt="Santa delivering gift"
            loading="eager"
            decoding="async"
            initial={{
              x: activeDropSlot.side === 'left' ? '-115%' : '115%',
              y: 0,
              scaleX: activeDropSlot.side === 'left' ? 1 : -1,
              opacity: 1,
            }}
            animate={{
              x:
                activeDropSlot.side === 'left'
                  ? ['-115%', '2%', '8%', '2%', '-120%']
                  : ['115%', '-2%', '-8%', '-2%', '120%'],
              y: [0, 0, 7, 2, 0],
              rotate:
                activeDropSlot.side === 'left'
                  ? [0, 2, 7, 2, -4]
                  : [0, -2, -7, -2, 4],
              scaleX: activeDropSlot.side === 'left' ? 1 : -1,
            }}
            exit={{ opacity: 0 }}
            transition={{ duration: 4.5, times: [0, 0.34, 0.5, 0.64, 1], ease: 'easeInOut' }}
            className={`absolute bottom-[14.5%] ${
              activeDropSlot.side === 'left' ? 'left-0' : 'right-0'
            } w-[98px] h-auto object-contain z-[23] pointer-events-none drop-shadow-[0_6px_12px_rgba(0,0,0,0.75)]`}
          />
        )}
      </AnimatePresence>

      {/* Natural Multi-Depth Falling Snowflakes */}
      <div className="absolute inset-0 pointer-events-none z-[20] overflow-hidden">
        {snowflakes.map((flake) => (
          <motion.div
            key={flake.id}
            initial={{ y: -20, x: 0 }}
            animate={{ y: ['0vh', '65vh'], x: [0, flake.drift, 0] }}
            transition={{ duration: flake.duration, delay: flake.delay, repeat: Infinity, ease: 'linear' }}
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

      {/* Playful Tilted Santa Peeking from Card Edge (tucked behind front snowdrift lip so ZERO cut-off edge shows!) + "Merry Christmas!" */}
      <AnimatePresence>
        {activeEvent?.type === 'santa-peek' && (
          <motion.div
            key={`santa-peek-${activeEvent.id}`}
            initial={{ x: activeEvent.side === 'left' ? '-100%' : '100%' }}
            animate={{
              x:
                activeEvent.side === 'left'
                  ? ['-100%', '-4%', '-2%', '-6%', '-100%']
                  : ['100%', '4%', '2%', '6%', '100%'],
            }}
            exit={{ opacity: 0 }}
            transition={{ duration: 3.15, times: [0, 0.24, 0.56, 0.78, 1], ease: 'easeInOut' }}
            className={`absolute bottom-[10.5%] ${
              activeEvent.side === 'left' ? 'left-0' : 'right-0'
            } z-[21] pointer-events-none flex flex-col`}
          >
            {/* Un-mirrored festive "Merry Christmas!" bubble right beside Santa's smile */}
            <motion.div
              initial={{ opacity: 0, scale: 0.65, y: 6 }}
              animate={{
                opacity: [0, 0, 1, 1, 0],
                scale: [0.65, 0.65, 1, 1, 0.75],
                y: [6, 6, 0, 0, 4],
              }}
              transition={{ duration: 3.05, times: [0, 0.18, 0.28, 0.72, 0.88], ease: 'easeOut' }}
              className={`mb-1 px-2.5 py-1 rounded-xl bg-white/95 text-red-700 text-[10px] font-extrabold tracking-wide shadow-[0_4px_12px_rgba(0,0,0,0.45)] border border-amber-300/80 whitespace-nowrap relative ${
                activeEvent.side === 'left' ? 'ml-8 self-start' : 'mr-8 self-end'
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
              src="/Christmas/santa_peek.png"
              alt="Santa peeking"
              loading="eager"
              decoding="async"
              style={{
                transform: activeEvent.side === 'right' ? 'scaleX(-1)' : 'none',
              }}
              className="w-[126px] h-auto object-contain drop-shadow-[0_10px_18px_rgba(0,0,0,0.75)]"
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Soft Foreground Snowdrift Lip on bottom edges so peeking Santa seamlessly emerges from behind snow (ZERO cut-off!) */}
      <svg
        viewBox="0 0 340 80"
        preserveAspectRatio="none"
        className="absolute bottom-0 left-0 right-0 w-full h-[86px] pointer-events-none z-[22]"
      >
        <defs>
          <linearGradient id="frontDriftGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1e3246" stopOpacity="0.96" />
            <stop offset="35%" stopColor="#0e1b2c" stopOpacity="0.98" />
            <stop offset="100%" stopColor="#050c17" stopOpacity="1" />
          </linearGradient>
        </defs>
        {/* Higher snowbank lip on outer corners hides peeking Santa's bottom edge; dips cleanly in center for gifts & boots */}
        <path
          d="M0 4 Q 44 0 88 18 Q 170 30 252 18 Q 296 0 340 4 L 340 80 L 0 80 Z"
          fill="url(#frontDriftGrad)"
        />
        {/* Crisp pale moonlight snow highlight rim */}
        <path
          d="M0 4 Q 44 0 88 18 Q 170 30 252 18 Q 296 0 340 4"
          fill="none"
          stroke="rgba(226,232,240,0.45)"
          strokeWidth="1.4"
        />
      </svg>

      {/* Rudolph Peeking Playfully from the OPPOSITE side edge */}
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
            transition={{ duration: 2.6, times: [0, 0.25, 0.54, 0.78, 1], ease: 'easeInOut' }}
            className={`absolute bottom-[25%] ${
              activeEvent.side === 'right' ? 'right-0' : 'left-0'
            } z-[23] pointer-events-none`}
          >
            <img
              src="/Christmas/reindeer_peek.png"
              alt="Rudolph Peeking"
              loading="eager"
              decoding="async"
              className="w-[120px] h-auto object-contain drop-shadow-[0_10px_18px_rgba(0,0,0,0.75)]"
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
            className="absolute left-1/2 top-[55%] -translate-x-1/2 -translate-y-1/2 w-40 h-40 rounded-full border-2 border-amber-300/70 pointer-events-none z-[24]"
          />
        )}
      </AnimatePresence>
    </div>
  );
}
