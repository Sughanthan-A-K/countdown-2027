import React, { useState, useMemo, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const GIFT_IMAGES = [
  '/Christmas/gift_box.png',        // 0: Crimson Red + Gold Bow
  '/Christmas/gift_box_blue.png',   // 1: Royal Sapphire Blue + Silver Bow
  '/Christmas/gift_box_green.png',  // 2: Emerald Green + Crimson Bow
  '/Christmas/gift_box_gold.png',   // 3: Champagne Gold + Ruby Bow
  '/Christmas/gift_box_purple.png', // 4: Royal Plum + Champagne Gold Bow
];

// Exact matching Santa holding each gift color
const SANTA_GIFT_IMAGES = [
  '/Christmas/santa_gift.png',        // 0: Red + Gold
  '/Christmas/santa_gift_blue.png',   // 1: Blue + Silver
  '/Christmas/santa_gift_green.png',  // 2: Green + Crimson
  '/Christmas/santa_gift_gold.png',   // 3: Gold + Ruby
  '/Christmas/santa_gift_purple.png', // 4: Purple + Gold
];

// Alternating Left -> Right -> Left -> Right neat grounded slots (max 4, placed clearly IN FRONT of where Santa stops!)
const GIFT_SLOTS = [
  { slot: 0, side: 'left',  left: '19%', bottom: '17%',   size: 36, rotate: -4, santaStopX: '-22%' },
  { slot: 1, side: 'right', left: '69%', bottom: '17%',   size: 37, rotate: 5,  santaStopX: '22%' },
  { slot: 2, side: 'left',  left: '29%', bottom: '15.2%', size: 32, rotate: 3,  santaStopX: '8%' },
  { slot: 3, side: 'right', left: '59%', bottom: '15.2%', size: 33, rotate: -3, santaStopX: '-8%' },
];

// Colors for Tinker Bell / Disney pixie-dust sparkles left behind in place where the sleigh passed
const PIXIE_COLORS = ['#fef08a', '#ffffff', '#fde68a', '#fef9c3', '#fcd34d', '#e0f2fe'];

// Glitter burst particles fanned around the tree when user taps it (never turns lights off!)
const TREE_GLITTER_PARTICLES = Array.from({ length: 24 }, (_, i) => {
  const angle = (i / 24) * Math.PI * 2 + (i % 3) * 0.14;
  const dist = 48 + (i % 4) * 24;
  const palette = ['#fef08a', '#ffffff', '#fcd34d', '#fbbf24', '#fca5a5', '#a7f3d0'];
  return {
    id: i,
    tx: Math.round(Math.cos(angle) * dist),
    ty: Math.round(Math.sin(angle) * dist * 1.15 - 12),
    size: i % 3 === 0 ? 11 : i % 2 === 0 ? 7.5 : 5,
    color: palette[i % palette.length],
    isStar: i % 2 === 0,
    delay: (i % 5) * 0.04,
  };
});

const FOUR_POINT_STAR_CLIP =
  'polygon(50% 0%, 62% 38%, 100% 50%, 62% 62%, 50% 100%, 38% 62%, 0% 50%, 38% 38%)';

export default function ChristmasCard({ isTop }) {
  const [sparkleBurst, setSparkleBurst] = useState(0);
  const [treeVisible, setTreeVisible] = useState(false);
  const [isLit, setIsLit] = useState(false);
  const [isShimmerBoost, setIsShimmerBoost] = useState(false);
  const [activeEvent, setActiveEvent] = useState(null); // null | { id, type, side, dir, slot, imgIdx }
  const [pixieTrail, setPixieTrail] = useState([]);
  const [hoHoPopup, setHoHoPopup] = useState(null); // null | { id, x, y }
  const shimmerTimerRef = useRef(null);
  const eventIdRef = useRef(0);
  const pixieIdRef = useRef(0);
  const cardRef = useRef(null);
  const sleighImgRef = useRef(null);
  const audioCtxRef = useRef(null);
  const bgmAudioRef = useRef(null);
  const santaVoiceBufferRef = useRef(null);
  const santaVoiceSplitRef = useRef(1.88); // Auto-refined to exact silence valley after decode
  const santaVoiceLoadingRef = useRef(false);

  // Daily snow key persists gradual frost across the whole day
  const dateKey = useMemo(() => {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }, []);

  const snowStorageKey = `christmasSnow_${dateKey}`;

  const [snowLevel, setSnowLevel] = useState(() => {
    try {
      const saved = parseFloat(localStorage.getItem(snowStorageKey));
      if (!isNaN(saved) && saved >= 0 && saved <= 1) return saved;
    } catch (_) {}
    return 0.06;
  });

  // Always start with 0 gifts on card open so Santa visibly delivers Gift 1, 2, 3, 4 live!
  const [giftState, setGiftState] = useState({
    items: [],
    nextSlot: 0,
    nextColorIdx: 0,
    nextUid: 1,
  });

  const giftStateRef = useRef(giftState);
  giftStateRef.current = giftState;

  // Natural micro-snow crystal positions resting lightly on pine boughs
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

  // Load & decode ho-ho-ho-merry-christmas-santa-claus.mp3 once, then detect exact pause between "Ho ho ho!" and "Merry Christmas!"
  const loadSantaVoiceBuffer = async () => {
    if (santaVoiceBufferRef.current || santaVoiceLoadingRef.current) return;
    const ctx = audioCtxRef.current;
    if (!ctx) return;
    santaVoiceLoadingRef.current = true;
    try {
      const res = await fetch(encodeURI('/Christmas/ho-ho-ho-merry-christmas-santa-claus.mp3'));
      const arr = await res.arrayBuffer();
      const buf = await ctx.decodeAudioData(arr);
      santaVoiceBufferRef.current = buf;

      // Scan RMS energy in 20ms windows between 1.15s and 2.55s to find the cleanest silence gap
      const sr = buf.sampleRate;
      const ch = buf.getChannelData(0);
      const win = Math.floor(sr * 0.02);
      const startIdx = Math.floor(sr * 1.15);
      const endIdx = Math.min(ch.length - win, Math.floor(sr * 2.55));
      let minEnergy = Infinity;
      let bestSample = Math.floor(sr * 1.88);
      for (let i = startIdx; i < endIdx; i += Math.floor(win / 2)) {
        let sum = 0;
        for (let j = 0; j < win; j++) {
          const s = ch[i + j];
          sum += s * s;
        }
        if (sum < minEnergy) {
          minEnergy = sum;
          bestSample = i + Math.floor(win / 2);
        }
      }
      santaVoiceSplitRef.current = bestSample / sr;
    } catch (_) {
    } finally {
      santaVoiceLoadingRef.current = false;
    }
  };

  const unlockAudio = () => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        if (!audioCtxRef.current) {
          audioCtxRef.current = new AudioCtx();
        }
        if (audioCtxRef.current.state === 'suspended') {
          audioCtxRef.current.resume().catch(() => {});
        }
        loadSantaVoiceBuffer();
      }
      if (bgmAudioRef.current && isTop && bgmAudioRef.current.paused) {
        bgmAudioRef.current.play().catch(() => {});
      }
      return audioCtxRef.current;
    } catch (_) {
      return null;
    }
  };

  // Play cleanly sliced segment from the decoded Santa voice MP3 with soft fade envelope (zero pop!)
  const playSantaVoiceSegment = (part, volume = 0.92) => {
    const ctx = audioCtxRef.current;
    const buf = santaVoiceBufferRef.current;
    if (!ctx || !buf || ctx.state !== 'running') return false;
    try {
      const split = Math.min(buf.duration - 0.3, Math.max(0.8, santaVoiceSplitRef.current));
      const offset = part === 'ho' ? 0 : split;
      const duration = part === 'ho' ? split : Math.max(0.2, buf.duration - split);

      const src = ctx.createBufferSource();
      src.buffer = buf;
      const gain = ctx.createGain();
      const now = ctx.currentTime;
      const fadeIn = 0.025;
      const fadeOut = 0.08;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volume, now + fadeIn);
      gain.gain.setValueAtTime(volume, now + Math.max(fadeIn, duration - fadeOut));
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      src.connect(gain);
      gain.connect(ctx.destination);
      src.start(now, offset, duration);
      return true;
    } catch (_) {
      return false;
    }
  };

  // Play looping background Christmas BGM while on Dec 25 (auto-retries on first user gesture if browser blocks autoplay)
  useEffect(() => {
    if (!isTop) {
      if (bgmAudioRef.current) {
        bgmAudioRef.current.pause();
        bgmAudioRef.current.currentTime = 0;
      }
      return;
    }

    if (!bgmAudioRef.current) {
      const bgm = new Audio(encodeURI('/Christmas/Christmas BGM.mp3'));
      bgm.loop = true;
      bgm.preload = 'auto';
      bgm.volume = 0.82;
      bgmAudioRef.current = bgm;
    }

    const bgm = bgmAudioRef.current;
    bgm.volume = 0.82;
    bgm.play().catch(() => {});

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx && !audioCtxRef.current) {
      try {
        audioCtxRef.current = new AudioCtx();
      } catch (_) {}
    }
    loadSantaVoiceBuffer();

    const handleFirstGesture = () => {
      unlockAudio();
    };
    window.addEventListener('pointerdown', handleFirstGesture, { passive: true });
    window.addEventListener('keydown', handleFirstGesture, { passive: true });

    return () => {
      window.removeEventListener('pointerdown', handleFirstGesture);
      window.removeEventListener('keydown', handleFirstGesture);
      if (bgmAudioRef.current) {
        bgmAudioRef.current.pause();
      }
    };
  }, [isTop]);

  // Real Santa "Ho ho ho!" (1st half of MP3) + soft distant sleigh bells during flight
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
        gain.gain.exponentialRampToValueAtTime(0.015, now + offset + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.22);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + 0.25);
      });

      playSantaVoiceSegment('ho', 0.98);
    } catch (_) {}
  };

  // Real Santa "Merry Christmas!" (2nd half of MP3) when peeking up close from side edge
  const playMerryChristmasVoice = () => {
    playSantaVoiceSegment('merry', 1.0);
  };

  // Soft magical twinkle chime when tapping the Christmas tree for glitter burst
  const playTreeGlitterChime = () => {
    const ctx = audioCtxRef.current;
    if (!ctx || ctx.state !== 'running') return;
    try {
      const now = ctx.currentTime;
      const notes = [1567.98, 2093.0, 2637.02, 3135.96, 3520.0];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        const t = now + idx * 0.055;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.exponentialRampToValueAtTime(0.032, t + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.48);
      });
    } catch (_) {}
  };

  // Gradual natural snow settling onto the tree across the whole day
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

  // Preload realistic 3D assets cleanly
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

  // EXACT Story Circle:
  // Smooth Tree Arrival -> Slow Lights ON ->
  // Repeat Cycle (starts LEFT, alternates RIGHT -> LEFT -> RIGHT...):
  //   1) Sneaky Gift Drop on SIDE (exact matching box color in hand!)
  //   2) Santa peeks from SAME SIDE edge (zero gap!) saying "Merry Christmas!"
  //   3) Rudolph peeks from SAME SIDE edge (zero gap!)
  //   4) Sleigh flies SMOOTHLY & CONTINUOUSLY from SIDE -> opposite side past the moon with trailing stars + "Ho! Ho! Ho!"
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

    const runCycle = () => {
      if (cancelled) return;
      const slot = giftStateRef.current.nextSlot % GIFT_SLOTS.length;
      const imgIdx = giftStateRef.current.nextColorIdx % GIFT_IMAGES.length;
      const slotCfg = GIFT_SLOTS[slot];
      const side = slotCfg.side; // 'left' (slot 0,2) or 'right' (slot 1,3)
      const sleighDir = side === 'left' ? 'ltr' : 'rtl';

      // Step 1: Sneaky Gift Drop on `side`
      eventIdRef.current += 1;
      setActiveEvent({ id: eventIdRef.current, type: 'drop-gift', side, slot, imgIdx });

      after(2150, () => {
        setGiftState((prev) => {
          const uid = prev.nextUid;
          const filtered = prev.items.filter((it) => it.slot !== slot);
          return {
            items: [...filtered, { slot, imgIdx, uid }],
            nextSlot: (slot + 1) % GIFT_SLOTS.length,
            nextColorIdx: (imgIdx + 1) % GIFT_IMAGES.length,
            nextUid: uid + 1,
          };
        });
      });

      // Step 2: Santa peeks from the SAME `side` saying "Merry Christmas!" (real 2nd half audio!)
      after(5100, () => {
        eventIdRef.current += 1;
        setActiveEvent({ id: eventIdRef.current, type: 'santa-peek', side });
        after(620, () => {
          playMerryChristmasVoice();
        });
      });

      // Step 3: Rudolph peeks from the SAME `side`
      after(8900, () => {
        eventIdRef.current += 1;
        setActiveEvent({ id: eventIdRef.current, type: 'reindeer-peek', side });
      });

      // Step 4: Smooth continuous sleigh flight from `side` -> opposite side past moon!
      // Say "Ho ho ho!" (audio + floating text) ONLY when Santa reaches center near the moon (~2.5s in)
      after(12000, () => {
        eventIdRef.current += 1;
        setActiveEvent({ id: eventIdRef.current, type: 'sleigh', dir: sleighDir });
        after(2500, () => {
          playSleighAndHoHoHo();
          let hx = 148;
          let hy = 104;
          if (cardRef.current && sleighImgRef.current) {
            const cRect = cardRef.current.getBoundingClientRect();
            const sRect = sleighImgRef.current.getBoundingClientRect();
            hx = Math.max(46, Math.min(cRect.width - 78, sRect.left - cRect.left + sRect.width * 0.25));
            hy = Math.max(96, sRect.top - cRect.top - 16);
          }
          setHoHoPopup({ id: eventIdRef.current, x: hx, y: hy });
          after(2100, () => setHoHoPopup(null));
        });
      });

      // Step 5: Clear sleigh after exit (~20.2s), wait until 30s AFTER "Merry Christmas!" (~5.7s + 30s = 35.7s) before next cycle!
      after(20200, () => {
        setActiveEvent(null);
      });
      after(35700, () => {
        runCycle();
      });
    };

    // === SMOOTH OPENING INTRO ===
    setGiftState({ items: [], nextSlot: 0, nextColorIdx: 0, nextUid: 1 });
    setTreeVisible(false);
    setIsLit(false);

    // Gentle tree rise/fade (2.2s smooth curve)
    after(180, () => setTreeVisible(true));
    // Warm lights gradually bloom ON (2.6s slow transition)
    after(2100, () => {
      setIsLit(true);
      setSparkleBurst((c) => c + 1);
    });
    // Start Story Cycle 1 on LEFT side after lights gently illuminate!
    after(4600, runCycle);

    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
      if (shimmerTimerRef.current) clearTimeout(shimmerTimerRef.current);
    };
  }, [isTop]);

  // Spawn stationary Tinker Bell / Disney pixie-dust sparkles in CARD coordinates right where the sleigh just flew!
  useEffect(() => {
    if (activeEvent?.type !== 'sleigh') {
      const clearT = setTimeout(() => setPixieTrail([]), 1300);
      return () => clearTimeout(clearT);
    }

    const dir = activeEvent.dir;
    const spawnTimer = setInterval(() => {
      if (!cardRef.current || !sleighImgRef.current) return;
      const cRect = cardRef.current.getBoundingClientRect();
      const sRect = sleighImgRef.current.getBoundingClientRect();
      const tailX =
        dir === 'ltr'
          ? sRect.left - cRect.left + 12
          : sRect.right - cRect.left - 12;
      const tailY = sRect.top - cRect.top + sRect.height * 0.62;

      if (tailX < -12 || tailX > cRect.width + 12) return;

      const batch = [];
      for (let k = 0; k < 2; k++) {
        pixieIdRef.current += 1;
        batch.push({
          id: pixieIdRef.current,
          x: tailX + (Math.random() - 0.5) * 14,
          y: tailY + (Math.random() - 0.5) * 18,
          size: k === 0 ? 5.5 + Math.random() * 3 : 2.5 + Math.random() * 2.5,
          color: PIXIE_COLORS[Math.floor(Math.random() * PIXIE_COLORS.length)],
          isStar: k === 0 && Math.random() > 0.2,
          driftX: (Math.random() - 0.5) * 10,
          driftY: 6 + Math.random() * 12,
          dur: 0.9 + Math.random() * 0.45,
        });
      }

      setPixieTrail((prev) => [...prev.slice(-34), ...batch]);
    }, 85);

    return () => clearInterval(spawnTimer);
  }, [activeEvent?.type, activeEvent?.id, activeEvent?.dir]);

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
    // NEVER turn Christmas tree lights OFF on tap — keep lit & burst bright magical jigina glitter!
    setIsLit(true);
    setSparkleBurst((c) => c + 1);
    setIsShimmerBoost(true);
    playTreeGlitterChime();
    if (shimmerTimerRef.current) clearTimeout(shimmerTimerRef.current);
    shimmerTimerRef.current = setTimeout(() => setIsShimmerBoost(false), 950);
  };

  const activeDropSlot =
    activeEvent?.type === 'drop-gift' ? GIFT_SLOTS[activeEvent.slot] || GIFT_SLOTS[0] : null;

  return (
    <div
      ref={cardRef}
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

      {/* Stationary Tinker Bell pixie-dust sparkles left behind in exact world spot where sleigh flew, twinkling & fading away */}
      <div className="absolute inset-0 pointer-events-none z-[5] overflow-hidden">
        <AnimatePresence>
          {pixieTrail.map((pt) => (
            <motion.div
              key={pt.id}
              initial={{ opacity: 0.98, scale: 0.3, x: 0, y: 0, rotate: 0 }}
              animate={{
                opacity: [0.98, 1, 0.4, 0],
                scale: [0.3, 1.25, 0.85, 0.15],
                x: pt.driftX,
                y: pt.driftY,
                rotate: pt.isStar ? 90 : 0,
              }}
              exit={{ opacity: 0 }}
              transition={{ duration: pt.dur, ease: 'easeOut' }}
              style={{
                left: pt.x - pt.size / 2,
                top: pt.y - pt.size / 2,
                width: pt.size,
                height: pt.size,
                backgroundColor: pt.color,
                clipPath: pt.isStar ? FOUR_POINT_STAR_CLIP : undefined,
                boxShadow: `0 0 ${pt.size + 5}px ${pt.color}`,
              }}
              className={pt.isStar ? 'absolute' : 'absolute rounded-full'}
            />
          ))}
        </AnimatePresence>
      </div>

      {/* Floating "Ho! Ho! Ho!" spawned ONLY at the exact moment & spot Santa says it near center (cleanly below header!) */}
      <AnimatePresence>
        {hoHoPopup && (
          <motion.span
            key={`hoho-popup-${hoHoPopup.id}`}
            initial={{ opacity: 0, scale: 0.75, y: 4 }}
            animate={{ opacity: [0, 1, 1, 0], scale: [0.75, 1.08, 1, 0.92], y: [4, -4, -12, -20] }}
            exit={{ opacity: 0 }}
            transition={{ duration: 2.0, times: [0, 0.18, 0.7, 1], ease: 'easeOut' }}
            style={{ left: hoHoPopup.x, top: hoHoPopup.y }}
            className="absolute z-[15] pointer-events-none text-[11px] font-extrabold tracking-wider italic text-amber-200 whitespace-nowrap drop-shadow-[0_0_8px_rgba(251,191,36,0.95)]"
          >
            Ho! Ho! Ho!
          </motion.span>
        )}
      </AnimatePresence>

      {/* Silky-Smooth Continuous Santa Sleigh Flight INSIDE Card, BEHIND Tree, Past Moon (cleanly below Merry Christmas header!) */}
      <AnimatePresence>
        {activeEvent?.type === 'sleigh' && (
          <motion.div
            key={`sleigh-card-${activeEvent.id}`}
            initial={{
              x: activeEvent.dir === 'ltr' ? '-145px' : '380px',
              y: activeEvent.dir === 'ltr' ? 148 : 134,
            }}
            animate={{
              x: activeEvent.dir === 'ltr' ? '390px' : '-145px',
              y: activeEvent.dir === 'ltr' ? [148, 118, 134] : [134, 114, 148],
            }}
            exit={{ opacity: 0 }}
            transition={{
              x: { duration: 7.4, ease: 'linear' }, // Constant continuous motion — zero pausing!
              y: { duration: 7.4, ease: 'easeInOut' },
            }}
            className="absolute top-0 left-0 z-[6] pointer-events-none"
          >
            <img
              ref={sleighImgRef}
              src="/Christmas/santa_sleigh.png"
              alt="Santa Sleigh"
              loading="eager"
              decoding="async"
              style={{
                transform: activeEvent.dir === 'rtl' ? 'scaleX(-1)' : 'none',
              }}
              className="w-[92px] sm:w-[96px] h-auto object-contain drop-shadow-[0_0_8px_rgba(254,240,138,0.3)]"
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Outdoor Snowy Ground Hills */}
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

      {/* Warm Ambient Halo slowly blooming behind the tree */}
      <motion.div
        animate={{
          opacity: isLit ? 0.72 : 0.05,
          scale: isLit ? 1.06 : 0.9,
        }}
        transition={{ duration: 2.6, ease: 'easeInOut' }}
        className="absolute left-1/2 top-[56%] -translate-x-1/2 -translate-y-1/2 w-52 h-56 rounded-full pointer-events-none z-[11]"
        style={{
          background:
            'radial-gradient(circle, rgba(251,191,36,0.34) 0%, rgba(16,185,129,0.12) 50%, transparent 74%)',
        }}
      />

      {/* Realistic 3D Outdoor Pine Christmas Tree (smooth gentle 2.2s rise + slow 2.6s light bloom!) */}
      <div className="absolute inset-0 flex items-end justify-center pb-[16.5%] pointer-events-none z-[14]">
        <motion.div
          initial={{ opacity: 0, scale: 0.93, y: 12 }}
          animate={{
            opacity: treeVisible ? 1 : 0,
            scale: treeVisible ? 1 : 0.93,
            y: treeVisible ? 0 : 12,
          }}
          transition={{ duration: 2.2, ease: [0.22, 1, 0.36, 1] }}
          className="relative flex items-center justify-center"
        >
          <img
            src="/Christmas/christmas_tree.png"
            alt="Christmas Tree"
            loading="eager"
            decoding="async"
            style={{
              filter: isShimmerBoost
                ? 'brightness(1.38) contrast(1.08) saturate(1.18) drop-shadow(0 0 28px rgba(254,240,138,0.8))'
                : isLit
                  ? 'brightness(1.1) contrast(1.04) drop-shadow(0 0 20px rgba(251,191,36,0.36))'
                  : 'brightness(0.58) contrast(0.95) saturate(0.7) drop-shadow(0 10px 20px rgba(0,0,0,0.75))',
              transition: isShimmerBoost ? 'filter 0.2s ease-out' : 'filter 1.2s ease-in-out',
            }}
            className="w-[162px] sm:w-[172px] h-auto object-contain"
          />

          {/* Star topper halo glows ON slowly */}
          <motion.div
            animate={{
              opacity: isLit ? 0.92 : 0,
              scale: isLit ? 1.08 : 0.72,
            }}
            transition={{ duration: 2.6, ease: 'easeInOut' }}
            className="absolute top-[2%] left-1/2 -translate-x-1/2 w-11 h-11 rounded-full pointer-events-none"
            style={{
              background:
                'radial-gradient(circle, rgba(254,240,138,0.88) 0%, rgba(251,191,36,0.32) 45%, transparent 72%)',
            }}
          />

          {/* Natural micro-crystalline snow flecks gradually resting on pine tips */}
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

      {/* Neat Grounded 4-Slot Gift Boxes (starts empty on open; rendered in front of Santa so never hidden!) */}
      <div className="absolute inset-0 pointer-events-none z-[24]">
        <AnimatePresence>
          {giftState.items.map((item) => {
            const slotCfg = GIFT_SLOTS[item.slot] || GIFT_SLOTS[0];
            const imgSrc = GIFT_IMAGES[item.imgIdx % GIFT_IMAGES.length];
            return (
              <motion.div
                key={`gift-${item.slot}-${item.uid}`}
                initial={{ scale: 0.2, y: -6, opacity: 0 }}
                animate={{ scale: 1, y: 0, opacity: 1 }}
                exit={{ scale: 0.4, opacity: 0 }}
                transition={{ type: 'spring', stiffness: 250, damping: 18 }}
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
                <div className="w-[88%] h-2 -mt-1.5 rounded-full bg-black/55 blur-[2px] relative z-[1]" />
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* Sneaky Santa walking in from exact gift side holding EXACT matching colored gift box, ALWAYS in front of gifts! */}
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
                  ? ['-115%', activeDropSlot.santaStopX, activeDropSlot.santaStopX, activeDropSlot.santaStopX, '-120%']
                  : ['115%', activeDropSlot.santaStopX, activeDropSlot.santaStopX, activeDropSlot.santaStopX, '120%'],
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
            } w-[96px] h-auto object-contain z-[27] pointer-events-none drop-shadow-[0_6px_12px_rgba(0,0,0,0.75)]`}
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

      {/* Playful Tilted Santa Peeking FLUSH to Card Edge (ZERO gap on left OR right! Speech bubble positioned absolutely!) */}
      <AnimatePresence>
        {activeEvent?.type === 'santa-peek' && (
          <motion.div
            key={`santa-peek-${activeEvent.id}`}
            initial={{ x: activeEvent.side === 'left' ? '-100%' : '100%' }}
            animate={{
              x:
                activeEvent.side === 'left'
                  ? ['-100%', '0%', '0%', '-100%']
                  : ['100%', '0%', '0%', '100%'],
            }}
            exit={{ opacity: 0 }}
            transition={{ duration: 3.15, times: [0, 0.24, 0.72, 1], ease: 'easeInOut' }}
            className={`absolute bottom-[10.5%] ${
              activeEvent.side === 'left' ? 'left-0' : 'right-0'
            } w-[126px] z-[25] pointer-events-none`}
          >
            {/* Absolute positioned speech bubble so it NEVER pushes Santa away from the card border! */}
            <motion.div
              initial={{ opacity: 0, scale: 0.65, y: 6 }}
              animate={{
                opacity: [0, 0, 1, 1, 0],
                scale: [0.65, 0.65, 1, 1, 0.75],
                y: [6, 6, 0, 0, 4],
              }}
              transition={{ duration: 3.05, times: [0, 0.18, 0.28, 0.72, 0.88], ease: 'easeOut' }}
              className={`absolute -top-8 ${
                activeEvent.side === 'left' ? 'left-8' : 'right-8'
              } px-2.5 py-1 rounded-xl bg-white/95 text-red-700 text-[10px] font-extrabold tracking-wide shadow-[0_4px_12px_rgba(0,0,0,0.45)] border border-amber-300/80 whitespace-nowrap`}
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
              className="w-[126px] h-auto object-contain block drop-shadow-[0_10px_18px_rgba(0,0,0,0.75)]"
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Soft Foreground Snowdrift Lip on bottom edges so peeking Santa seamlessly emerges from behind snow while staying BELOW all 4 gifts */}
      <svg
        viewBox="0 0 340 80"
        preserveAspectRatio="none"
        className="absolute bottom-0 left-0 right-0 w-full h-[82px] pointer-events-none z-[26]"
      >
        <defs>
          <linearGradient id="frontDriftGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1e3246" stopOpacity="0.96" />
            <stop offset="35%" stopColor="#0e1b2c" stopOpacity="0.98" />
            <stop offset="100%" stopColor="#050c17" stopOpacity="1" />
          </linearGradient>
        </defs>
        <path
          d="M0 14 Q 44 10 88 28 Q 170 40 252 28 Q 296 10 340 14 L 340 80 L 0 80 Z"
          fill="url(#frontDriftGrad)"
        />
        <path
          d="M0 14 Q 44 10 88 28 Q 170 40 252 28 Q 296 10 340 14"
          fill="none"
          stroke="rgba(226,232,240,0.45)"
          strokeWidth="1.4"
        />
      </svg>

      {/* Rudolph Peeking Playfully FLUSH to the SAME edge as Santa! */}
      <AnimatePresence>
        {activeEvent?.type === 'reindeer-peek' && (
          <motion.div
            key={`reindeer-peek-${activeEvent.id}`}
            initial={{ x: activeEvent.side === 'right' ? '100%' : '-100%' }}
            animate={{
              x:
                activeEvent.side === 'right'
                  ? ['100%', '0%', '0%', '100%']
                  : ['-100%', '0%', '0%', '-100%'],
            }}
            exit={{ opacity: 0 }}
            transition={{ duration: 2.55, times: [0, 0.25, 0.72, 1], ease: 'easeInOut' }}
            className={`absolute bottom-[25%] ${
              activeEvent.side === 'right' ? 'right-0' : 'left-0'
            } w-[120px] z-[28] pointer-events-none`}
          >
            <img
              src="/Christmas/reindeer_peek.png"
              alt="Rudolph Peeking"
              loading="eager"
              decoding="async"
              style={{
                transform: activeEvent.side === 'left' ? 'scaleX(-1)' : 'none',
              }}
              className="w-[120px] h-auto object-contain block drop-shadow-[0_10px_18px_rgba(0,0,0,0.75)]"
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Magical Jigina Glitter Burst around the tree when tapped (lights stay brightly ON!) */}
      <AnimatePresence>
        {sparkleBurst > 0 && (
          <div
            key={`glitter-burst-${sparkleBurst}`}
            className="absolute left-1/2 top-[53%] -translate-x-1/2 -translate-y-1/2 w-0 h-0 pointer-events-none z-[29]"
          >
            {/* Soft warm golden glow pulse */}
            <motion.div
              initial={{ opacity: 0.75, scale: 0.35 }}
              animate={{ opacity: 0, scale: 2.0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.95, ease: 'easeOut' }}
              className="absolute -left-16 -top-16 w-32 h-32 rounded-full"
              style={{
                background:
                  'radial-gradient(circle, rgba(254,240,138,0.55) 0%, rgba(251,191,36,0.18) 50%, transparent 75%)',
              }}
            />
            {TREE_GLITTER_PARTICLES.map((p) => (
              <motion.div
                key={p.id}
                initial={{ x: 0, y: 0, opacity: 1, scale: 0.3, rotate: 0 }}
                animate={{
                  x: p.tx,
                  y: p.ty,
                  opacity: [1, 1, 0],
                  scale: [0.3, 1.35, 0.2],
                  rotate: p.isStar ? 180 : 0,
                }}
                exit={{ opacity: 0 }}
                transition={{
                  duration: 0.95,
                  delay: p.delay,
                  ease: [0.16, 1, 0.3, 1],
                }}
                style={{
                  width: p.size,
                  height: p.size,
                  marginLeft: -p.size / 2,
                  marginTop: -p.size / 2,
                  backgroundColor: p.color,
                  clipPath: p.isStar ? FOUR_POINT_STAR_CLIP : undefined,
                  boxShadow: `0 0 ${p.size + 6}px ${p.color}`,
                }}
                className={p.isStar ? 'absolute' : 'absolute rounded-full'}
              />
            ))}
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
