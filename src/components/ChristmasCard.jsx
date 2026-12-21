import React, { useState, useMemo, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Share2, Clock, X, Gift, RotateCcw } from 'lucide-react';
import { CHRISTMAS_SURPRISE_GIFTS } from '../utils/christmasGifts';
import { getChristmasSkyTheme, formatHour12 } from '../utils/christmasSky';
import {
  getGiftInteractionKind,
  POSITIVE_2027_LETTERS,
  WISH_BLESSINGS_2027,
} from '../utils/giftInteractions';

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

const PIXIE_COLORS = ['#fef08a', '#ffffff', '#fde68a', '#fef9c3', '#fcd34d', '#e0f2fe'];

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

const getCurrentHourDecimal = () => {
  const now = new Date();
  return now.getHours() + now.getMinutes() / 60 + now.getSeconds() / 3600;
};

export default function ChristmasCard({
  isTop,
  isDevMode = false,
  onShareCard,
  onDaylightChange,
  onSkyTopColorChange,
  onSnowLevelChange,
  onFirstCycleComplete,
  onHeaderTitleReady,
}) {
  const [sparkleBurst, setSparkleBurst] = useState(0);
  const [treeVisible, setTreeVisible] = useState(false);
  const [isLit, setIsLit] = useState(false);
  const [activeEvent, setActiveEvent] = useState(null);
  const [pixieTrail, setPixieTrail] = useState([]);
  const [hoHoWords, setHoHoWords] = useState([]); // [{ id, x, y, text }] spawned sequentially as Santa laughs!
  const [shareReady, setShareReady] = useState(false);

  // Santa swaps from holding-gift sprite -> empty-handed waving sprite right after placing gift down!
  const [santaHandsEmpty, setSantaHandsEmpty] = useState(false);

  // Single-gift unwrap flow: tap box -> colored box wobbles & sparkles open (~760ms) -> modal reveals 1 gift -> close fades box out!
  const [openedGift, setOpenedGift] = useState(null);
  const [openedGiftTarget, setOpenedGiftTarget] = useState(null); // { slot, uid, imgIdx }
  const [openingGiftUid, setOpeningGiftUid] = useState(null);
  const [unwrappingGiftUid, setUnwrappingGiftUid] = useState(null);
  const [openedGiftPulse, setOpenedGiftPulse] = useState(0);
  const [giftExtraOpen, setGiftExtraOpen] = useState(false);
  const [globeShakeCount, setGlobeShakeCount] = useState(0);
  const [selectedLetter, setSelectedLetter] = useState(POSITIVE_2027_LETTERS[0]);
  const [selectedBlessing, setSelectedBlessing] = useState(WISH_BLESSINGS_2027[0]);
  const [isShareTwinkling, setIsShareTwinkling] = useState(false);
  const lastGiftIdRef = useRef(null);
  const hoWordIdRef = useRef(0);
  const hoPeaksRef = useRef([0.05, 0.48, 0.94]);
  const isGiftModalOpenRef = useRef(false);
  const storyResumeAtRef = useRef(0);
  isGiftModalOpenRef.current = Boolean(openingGiftUid !== null || openedGift !== null);

  // Live 24-hour local sky cycle + optional Dev / Shift+C time preview slider
  const [liveHour, setLiveHour] = useState(getCurrentHourDecimal);
  const [previewHour, setPreviewHour] = useState(null); // null = live local clock
  const [showTimeTool, setShowTimeTool] = useState(false);

  const eventIdRef = useRef(0);
  const pixieIdRef = useRef(0);
  const cardRef = useRef(null);
  const sleighImgRef = useRef(null);
  const audioCtxRef = useRef(null);
  const bgmAudioRef = useRef(null);
  const santaVoiceBufferRef = useRef(null);
  const santaVoiceSplitRef = useRef(1.88);
  const santaVoiceLoadingRef = useRef(false);
  const firstCycleDoneRef = useRef(false);

  const displayHour = previewHour !== null ? previewHour : liveHour;
  const sky = useMemo(() => getChristmasSkyTheme(displayHour), [displayHour]);

  // Keep live local clock gently synced every 30s
  useEffect(() => {
    const id = setInterval(() => setLiveHour(getCurrentHourDecimal()), 30000);
    return () => clearInterval(id);
  }, []);

  // Notify parent header/footer contrast & anchor tab sky color whenever time changes
  useEffect(() => {
    if (onDaylightChange) onDaylightChange(sky.daylight);
    if (onSkyTopColorChange) onSkyTopColorChange(sky.skyTopColor);
  }, [sky.daylight, sky.skyTopColor, onDaylightChange, onSkyTopColorChange]);

  // Toggle 24-hour Time Preview Tool via Shift + C anywhere on Dec 25
  useEffect(() => {
    if (!isTop) return;
    const onKey = (e) => {
      if (e.shiftKey && (e.key === 'C' || e.key === 'c')) {
        e.preventDefault();
        setShowTimeTool((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isTop]);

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

  // Always start "7" completely clean on open; snow slowly settles onto it as snow falls during the visit!
  const [textSnowLevel, setTextSnowLevel] = useState(0);
  useEffect(() => {
    if (!isTop) return;
    setTextSnowLevel(0);
    const timer = setInterval(() => {
      if (document.hidden) return;
      setTextSnowLevel((prev) => {
        if (prev >= 1) return 1;
        return Math.min(1, +(prev + 0.008).toFixed(3));
      });
    }, 2000);
    return () => clearInterval(timer);
  }, [isTop]);

  // Share gradual snow level with CalendarPage so snow slowly gathers around/on top of the big "7"
  useEffect(() => {
    if (onSnowLevelChange) onSnowLevelChange(textSnowLevel);
  }, [textSnowLevel, onSnowLevelChange]);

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

  // Load & decode ho-ho-ho-merry-christmas-santa-claus.mp3 once, then detect exact pause between parts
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

      // Auto-detect exact 3 "Ho" burst peaks inside [0, split] so the 3 floating "Ho!" words sync to the real voice!
      const splitSec = bestSample / sr;
      const numBins = Math.floor(splitSec / 0.04);
      const energies = [];
      for (let b = 0; b < numBins; b++) {
        const s0 = Math.floor(b * 0.04 * sr);
        const s1 = Math.min(ch.length, Math.floor((b + 1) * 0.04 * sr));
        let eSum = 0;
        for (let k = s0; k < s1; k++) eSum += ch[k] * ch[k];
        energies.push({ t: b * 0.04, e: eSum / Math.max(1, s1 - s0) });
      }
      const peaks = [];
      for (let b = 1; b < energies.length - 1; b++) {
        if (energies[b].e > energies[b - 1].e && energies[b].e >= energies[b + 1].e) {
          peaks.push(energies[b]);
        }
      }
      peaks.sort((a, b) => b.e - a.e);
      const chosen = [];
      for (const pk of peaks) {
        if (chosen.every((c) => Math.abs(c.t - pk.t) >= 0.24)) {
          chosen.push(pk);
          if (chosen.length === 3) break;
        }
      }
      if (chosen.length === 3) {
        chosen.sort((a, b) => a.t - b.t);
        hoPeaksRef.current = chosen.map((c) => c.t);
      }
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

  const playSantaVoiceSegment = (part, volume = 0.96) => {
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

  // Play looping background Christmas BGM while on Dec 25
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

  const playMerryChristmasVoice = () => {
    playSantaVoiceSegment('merry', 1.0);
  };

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

  const playGiftUnwrapChime = () => {
    const ctx = audioCtxRef.current;
    if (!ctx || ctx.state !== 'running') return;
    try {
      const now = ctx.currentTime;
      const chord = [1046.5, 1318.51, 1567.98, 2093.0];
      chord.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        const t = now + idx * 0.045;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.exponentialRampToValueAtTime(0.045, t + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.52);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.55);
      });
    } catch (_) {}
  };

  // Sweet short Jingle Bells chime melody for music gifts (music box, vinyl, ukulele, earbuds, speaker)
  const playMiniJingleMelody = () => {
    unlockAudio();
    const ctx = audioCtxRef.current;
    if (!ctx || ctx.state !== 'running') return;
    try {
      const now = ctx.currentTime;
      const notes = [
        [659.25, 0.0, 0.22], [659.25, 0.24, 0.22], [659.25, 0.48, 0.42],
        [659.25, 0.96, 0.22], [659.25, 1.2, 0.22], [659.25, 1.44, 0.42],
        [659.25, 1.92, 0.22], [783.99, 2.16, 0.22], [523.25, 2.4, 0.3], [587.33, 2.72, 0.2], [659.25, 2.94, 0.65],
      ];
      notes.forEach(([freq, tOff, dur]) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + tOff);
        gain.gain.setValueAtTime(0.0001, now + tOff);
        gain.gain.exponentialRampToValueAtTime(0.06, now + tOff + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + tOff + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + tOff);
        osc.stop(now + tOff + dur + 0.04);
      });
    } catch (_) {}
  };

  const pickRandomSurpriseGift = () => {
    let idx = Math.floor(Math.random() * CHRISTMAS_SURPRISE_GIFTS.length);
    if (CHRISTMAS_SURPRISE_GIFTS[idx].id === lastGiftIdRef.current) {
      idx = (idx + 1) % CHRISTMAS_SURPRISE_GIFTS.length;
    }
    const chosen = CHRISTMAS_SURPRISE_GIFTS[idx];
    lastGiftIdRef.current = chosen.id;
    return chosen;
  };

  const handleGiftBoxTap = (e, item) => {
    e.stopPropagation();
    if (!isTop || openedGift || openingGiftUid !== null || unwrappingGiftUid === item.uid) return;
    unlockAudio();
    playGiftUnwrapChime();
    // Phase 1: Play visible opening wobble & sparkle burst right on that exact colored gift box (~760ms)
    setOpeningGiftUid(item.uid);
    const chosen = pickRandomSurpriseGift();
    setGiftExtraOpen(false);
    setSelectedLetter(POSITIVE_2027_LETTERS[Math.floor(Math.random() * POSITIVE_2027_LETTERS.length)]);
    setSelectedBlessing(WISH_BLESSINGS_2027[Math.floor(Math.random() * WISH_BLESSINGS_2027.length)]);
    setTimeout(() => {
      setOpeningGiftUid(null);
      setOpenedGiftTarget({ slot: item.slot, uid: item.uid, imgIdx: item.imgIdx });
      setOpenedGift(chosen);
      setOpenedGiftPulse((c) => c + 1);
    }, 760);
  };

  const handleCloseGiftModal = () => {
    const target = openedGiftTarget;
    setOpenedGift(null);
    setOpenedGiftTarget(null);
    setGiftExtraOpen(false);
    // Resume paused story smoothly 1 full second AFTER closing the gift modal!
    storyResumeAtRef.current = Date.now() + 1000;
    if (!target) return;
    // Phase 2: Gently pop & fade away ONLY that opened gift box!
    setUnwrappingGiftUid(target.uid);
    setTimeout(() => {
      setGiftState((prev) => ({
        ...prev,
        items: prev.items.filter((it) => it.uid !== target.uid),
      }));
      setUnwrappingGiftUid((cur) => (cur === target.uid ? null : cur));
    }, 850);
  };

  const handleSantaHatShareTap = (e) => {
    e.stopPropagation();
    if (isShareTwinkling || !onShareCard) return;
    unlockAudio();
    playTreeGlitterChime();
    setIsShareTwinkling(true);
    setTimeout(() => {
      setIsShareTwinkling(false);
      onShareCard();
    }, 780);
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
      '/Christmas/santa_peek_full.png',
      '/Christmas/reindeer_peek.png',
      ...GIFT_IMAGES,
      ...SANTA_GIFT_IMAGES,
    ].forEach((u) => {
      const img = new Image();
      img.src = u;
    });
  }, []);

  // PAUSE-AWARE Story Circle (freezes upcoming events while gift popup is open, resumes 1s after close!)
  useEffect(() => {
    if (!isTop) {
      setActiveEvent(null);
      return;
    }

    let cancelled = false;
    const fxTimers = [];
    const afterFx = (ms, fn) => {
      const t = setTimeout(() => {
        if (!cancelled) fn();
      }, ms);
      fxTimers.push(t);
    };

    // === SMOOTH OPENING INTRO ===
    setGiftState({ items: [], nextSlot: 0, nextColorIdx: 0, nextUid: 1 });
    setTreeVisible(false);
    setIsLit(false);
    setShareReady(false);
    firstCycleDoneRef.current = false;
    storyResumeAtRef.current = 0;

    let phase = 'intro'; // 'intro' | 'cycle'
    let elapsed = 0;
    let flags = {};
    let curSlot = 0;
    let curImgIdx = 0;
    let curSide = 'left';
    let curSleighDir = 'ltr';

    const resetCycleMeta = () => {
      curSlot = giftStateRef.current.nextSlot % GIFT_SLOTS.length;
      curImgIdx = giftStateRef.current.nextColorIdx % GIFT_IMAGES.length;
      curSide = GIFT_SLOTS[curSlot].side;
      curSleighDir = curSide === 'left' ? 'ltr' : 'rtl';
      elapsed = 0;
      flags = {};
    };

    const spawnHoWord = (text, fallbackIdx) => {
      let hx = 112 + fallbackIdx * 38;
      let hy = 112;
      if (cardRef.current && sleighImgRef.current) {
        const cRect = cardRef.current.getBoundingClientRect();
        const sRect = sleighImgRef.current.getBoundingClientRect();
        const centerSleighX = sRect.left - cRect.left + sRect.width * 0.34;
        hx = Math.max(22, Math.min(cRect.width - 56, centerSleighX));
        hy = Math.max(96, sRect.top - cRect.top - 12);
      }
      hoWordIdRef.current += 1;
      const wid = hoWordIdRef.current;
      setHoHoWords((prev) => [...prev, { id: wid, x: hx, y: hy, text }]);
      afterFx(1750, () => {
        setHoHoWords((prev) => prev.filter((w) => w.id !== wid));
      });
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        // Immediately clear active visuals when leaving the tab so nothing queues or stacks behind the scenes
        setActiveEvent(null);
        setHoHoWords([]);
        setPixieTrail([]);
        setSantaHandsEmpty(false);
      } else {
        // Returning to tab: keep everything calm for 0.8s, then cleanly restart ONLY the current calm flow step
        setActiveEvent(null);
        setHoHoWords([]);
        setPixieTrail([]);
        setSantaHandsEmpty(false);
        storyResumeAtRef.current = Date.now() + 800;
        if (phase === 'cycle') {
          resetCycleMeta();
        }
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const tickTimer = setInterval(() => {
      if (cancelled || document.hidden) return;
      // Hold story progression completely while a gift is opening / popup is open, or during the 1s post-close grace period!
      if (isGiftModalOpenRef.current) return;
      if (Date.now() < storyResumeAtRef.current) return;

      elapsed += 100;

      if (phase === 'intro') {
        if (!flags.tree && elapsed >= 180) {
          flags.tree = true;
          setTreeVisible(true);
        }
        if (!flags.lit && elapsed >= 2100) {
          flags.lit = true;
          setIsLit(true);
          setSparkleBurst((c) => c + 1);
        }
        // Reveal top "Merry Christmas" title smoothly ~0.6s earlier (right as tree lights come ON!)
        if (!flags.titleReady && elapsed >= 2750) {
          flags.titleReady = true;
          if (onHeaderTitleReady) onHeaderTitleReady();
        }
        if (elapsed >= 5200) {
          phase = 'cycle';
          resetCycleMeta();
        }
        return;
      }

      // === CYCLE PHASE (pauses naturally if user taps a gift between steps!) ===
      if (!flags.dropStart && elapsed >= 0) {
        flags.dropStart = true;
        eventIdRef.current += 1;
        setSantaHandsEmpty(false);
        setActiveEvent({ id: eventIdRef.current, type: 'drop-gift', side: curSide, slot: curSlot, imgIdx: curImgIdx });
      }
      if (!flags.dropPlace && elapsed >= 2150) {
        flags.dropPlace = true;
        setSantaHandsEmpty(true);
        setGiftState((prev) => {
          const uid = prev.nextUid;
          const filtered = prev.items.filter((it) => it.slot !== curSlot);
          return {
            items: [...filtered, { slot: curSlot, imgIdx: curImgIdx, uid }],
            nextSlot: (curSlot + 1) % GIFT_SLOTS.length,
            nextColorIdx: (curImgIdx + 1) % GIFT_IMAGES.length,
            nextUid: uid + 1,
          };
        });
      }
      if (!flags.santaPeek && elapsed >= 5100) {
        flags.santaPeek = true;
        setSantaHandsEmpty(false);
        eventIdRef.current += 1;
        setActiveEvent({ id: eventIdRef.current, type: 'santa-peek', side: curSide });
      }
      if (!flags.merryVoice && elapsed >= 5720) {
        flags.merryVoice = true;
        playMerryChristmasVoice();
      }
      if (!flags.reindeerPeek && elapsed >= 8900) {
        flags.reindeerPeek = true;
        eventIdRef.current += 1;
        setActiveEvent({ id: eventIdRef.current, type: 'reindeer-peek', side: curSide });
      }
      if (!flags.sleighStart && elapsed >= 12000) {
        flags.sleighStart = true;
        eventIdRef.current += 1;
        setActiveEvent({ id: eventIdRef.current, type: 'sleigh', dir: curSleighDir });
      }
      if (!flags.ho1 && elapsed >= 14350) {
        flags.ho1 = true;
        playSleighAndHoHoHo();
        spawnHoWord('Ho!', 0);
      }
      if (!flags.ho2 && elapsed >= 14870) {
        flags.ho2 = true;
        spawnHoWord('Hoo!', 1);
      }
      if (!flags.ho3 && elapsed >= 15390) {
        flags.ho3 = true;
        spawnHoWord('Hooo!', 2);
      }
      if (!flags.clearEvent && elapsed >= 20200) {
        flags.clearEvent = true;
        setActiveEvent(null);
        if (!firstCycleDoneRef.current) {
          firstCycleDoneRef.current = true;
          setShareReady(true);
          if (onFirstCycleComplete) onFirstCycleComplete();
        }
      }
      // Wait exact 30s AFTER "Merry Christmas!" (~5.72s + 30s = 35.72s) before next cycle
      if (elapsed >= 35700) {
        resetCycleMeta();
      }
    }, 100);

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisibilityChange);
      clearInterval(tickTimer);
      fxTimers.forEach(clearTimeout);
    };
  }, [isTop]);

  // Stationary Tinker Bell pixie-dust trail spawned in exact card coordinates
  useEffect(() => {
    if (activeEvent?.type !== 'sleigh') {
      const clearT = setTimeout(() => setPixieTrail([]), 1300);
      return () => clearTimeout(clearT);
    }

    const dir = activeEvent.dir;
    const spawnTimer = setInterval(() => {
      if (document.hidden || !cardRef.current || !sleighImgRef.current) return;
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

  const snowflakes = useMemo(
    () =>
      Array.from({ length: 30 }, (_, i) => {
        const layer = i % 3; // 0 = tiny distant snow dot, 1 = delicate small crystal snowflake, 2 = natural foreground crystal snowflake
        return {
          id: i,
          layer,
          left: `${(i * 19 + 5) % 98}%`,
          size: layer === 2 ? 7 + (i % 3) * 1.0 : layer === 1 ? 4.5 + (i % 2) * 1.0 : 1.7,
          duration: layer === 2 ? 6.4 + (i % 3) * 1.1 : layer === 1 ? 7.8 + (i % 4) * 1.2 : 9.6 + (i % 3) * 1.4,
          delay: -(i * 0.65),
          drift: i % 2 === 0 ? 11 + layer * 3 : -(11 + layer * 3),
          spinDir: i % 2 === 0 ? 360 : -360,
          opacity: layer === 2 ? 0.8 : layer === 1 ? 0.62 : 0.4,
        };
      }),
    []
  );

  const handleCardTap = (e) => {
    e.stopPropagation();
    if (!isTop) return;
    unlockAudio();
    // NEVER turn lights off — flash bright smoothly & melt seamlessly back into normal lit tree!
    setIsLit(true);
    setSparkleBurst((c) => c + 1);
    playTreeGlitterChime();
  };

  const activeDropSlot =
    activeEvent?.type === 'drop-gift' ? GIFT_SLOTS[activeEvent.slot] || GIFT_SLOTS[0] : null;

  // Secret Single-Gift Surprise Popup Portal (closes -> tapped box opens & softly fades away!)
  const giftPopupPortal =
    typeof document !== 'undefined'
      ? createPortal(
          <AnimatePresence>
            {openedGift && (
              <motion.div
                key="xmas-gift-backdrop"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={handleCloseGiftModal}
                className="fixed inset-0 z-[320] bg-black/65 backdrop-blur-sm flex items-center justify-center p-5"
              >
                <motion.div
                  key={`xmas-gift-modal-${openedGiftPulse}`}
                  initial={{ opacity: 0, scale: 0.72, y: 24, rotate: -2 }}
                  animate={{ opacity: 1, scale: 1, y: 0, rotate: 0 }}
                  exit={{ opacity: 0, scale: 0.8, y: 16 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 22 }}
                  onClick={(e) => e.stopPropagation()}
                  className="relative w-full max-w-[300px] rounded-3xl overflow-hidden bg-gradient-to-b from-slate-900 via-slate-950 to-black border border-amber-300/50 shadow-[0_24px_60px_rgba(0,0,0,0.75),0_0_32px_rgba(251,191,36,0.25)] p-6 text-center text-white"
                >
                  <button
                    type="button"
                    onClick={handleCloseGiftModal}
                    className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/80 cursor-pointer transition"
                    aria-label="Close gift"
                  >
                    <X size={16} />
                  </button>

                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/15 border border-amber-300/40 text-amber-200 text-[10px] font-bold tracking-widest uppercase mb-4">
                    {openedGiftTarget ? (
                      <img
                        src={GIFT_IMAGES[openedGiftTarget.imgIdx % GIFT_IMAGES.length]}
                        alt=""
                        className="w-4 h-4 object-contain"
                      />
                    ) : (
                      <Gift size={12} />
                    )}
                    <span>{openedGift.tag}</span>
                  </div>

                  {/* Glowing Icon Emblem (interactive shake on Snow Globe!) */}
                  <motion.div
                    key={`icon-${globeShakeCount}`}
                    initial={{ scale: 0.4, rotate: -18 }}
                    animate={
                      globeShakeCount > 0 && getGiftInteractionKind(openedGift.id) === 'snowglobe'
                        ? { scale: [1, 1.12, 1], rotate: [0, -14, 14, -10, 10, 0] }
                        : { scale: 1, rotate: 0 }
                    }
                    transition={
                      globeShakeCount > 0 && getGiftInteractionKind(openedGift.id) === 'snowglobe'
                        ? { duration: 0.65, ease: 'easeInOut' }
                        : { type: 'spring', stiffness: 260, damping: 14, delay: 0.05 }
                    }
                    className="mx-auto w-24 h-24 rounded-full flex items-center justify-center mb-3.5 relative overflow-hidden"
                    style={{
                      background: `radial-gradient(circle, ${openedGift.color}66 0%, ${openedGift.color}22 55%, transparent 75%)`,
                      boxShadow: `0 0 36px ${openedGift.color}55`,
                    }}
                  >
                    <span className="text-5xl select-none drop-shadow-lg relative z-10">{openedGift.icon}</span>
                    {globeShakeCount > 0 && getGiftInteractionKind(openedGift.id) === 'snowglobe' && (
                      <div className="absolute inset-0 pointer-events-none z-20">
                        {[
                          { l: '22%', d: 0 }, { l: '42%', d: 0.1 }, { l: '64%', d: 0.05 },
                          { l: '78%', d: 0.15 }, { l: '32%', d: 0.2 }, { l: '54%', d: 0.12 },
                        ].map((fl, i) => (
                          <motion.span
                            key={i}
                            initial={{ y: -6, opacity: 1 }}
                            animate={{ y: 88, opacity: [1, 1, 0] }}
                            transition={{ duration: 1.1, delay: fl.d, ease: 'easeIn' }}
                            style={{ left: fl.l }}
                            className="absolute top-0 w-1.5 h-1.5 rounded-full bg-white shadow-[0_0_4px_#fff]"
                          />
                        ))}
                      </div>
                    )}
                  </motion.div>

                  <h3 className="text-lg font-black tracking-wide text-amber-100 mb-1">
                    {openedGift.name}
                  </h3>
                  <p className="text-xs leading-relaxed text-slate-300 mb-3.5 px-2">
                    {openedGift.note}
                  </p>

                  {/* Gift-Specific Interactive Action (Open Letter / Shake Globe / Play Melody / Golden Pass / Blessing!) */}
                  {(() => {
                    const kind = getGiftInteractionKind(openedGift.id);
                    if (kind === 'snowglobe') {
                      return (
                        <button
                          type="button"
                          onClick={() => {
                            playTreeGlitterChime();
                            setGlobeShakeCount((c) => c + 1);
                          }}
                          className="w-full mb-2.5 py-2 px-3 rounded-xl bg-sky-500/20 hover:bg-sky-500/35 border border-sky-300/45 text-sky-100 text-xs font-bold cursor-pointer transition active:scale-95"
                        >
                          Shake Snow Globe
                        </button>
                      );
                    }
                    if (kind === 'music') {
                      return (
                        <button
                          type="button"
                          onClick={playMiniJingleMelody}
                          className="w-full mb-2.5 py-2 px-3 rounded-xl bg-violet-500/25 hover:bg-violet-500/40 border border-violet-300/45 text-violet-100 text-xs font-bold cursor-pointer transition active:scale-95"
                        >
                          Play Jingle Melody
                        </button>
                      );
                    }
                    return (
                      <div className="mb-3">
                        {!giftExtraOpen ? (
                          <button
                            type="button"
                            onClick={() => {
                              playTreeGlitterChime();
                              setGiftExtraOpen(true);
                            }}
                            className="w-full py-2 px-3 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 border border-amber-300/50 text-amber-100 text-xs font-bold cursor-pointer transition active:scale-95"
                          >
                            {kind === 'letter'
                              ? 'Open & Read Letter'
                              : kind === 'ticket'
                                ? 'Open Golden 2027 Pass'
                                : kind === 'wish'
                                  ? 'Reveal 2027 Blessing'
                                  : "Read Santa's 2027 Note"}
                          </button>
                        ) : kind === 'ticket' ? (
                          <motion.div
                            initial={{ opacity: 0, scaleY: 0.6 }}
                            animate={{ opacity: 1, scaleY: 1 }}
                            className="rounded-xl bg-gradient-to-br from-amber-300 via-yellow-200 to-amber-400 text-slate-900 p-3 text-left border-2 border-dashed border-amber-800/50 shadow-inner"
                          >
                            <div className="text-[9px] font-black tracking-[0.2em] uppercase text-amber-900">
                              Admit One · 2027 Special
                            </div>
                            <div className="text-xs font-black mt-0.5">{openedGift.name}</div>
                            <div className="text-[11px] leading-snug text-amber-950/90 mt-1">
                              {selectedBlessing}
                            </div>
                          </motion.div>
                        ) : (
                          <motion.div
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="rounded-xl bg-gradient-to-b from-amber-50 to-orange-50 text-slate-800 p-3.5 text-left border border-amber-300/80 shadow-inner"
                          >
                            <div className="text-[11px] font-black text-red-700 mb-1">
                              {kind === 'wish' ? 'Your 2027 Blessing' : selectedLetter.title}
                            </div>
                            <p className="text-[11px] leading-relaxed text-slate-700">
                              {kind === 'wish' ? selectedBlessing : selectedLetter.body}
                            </p>
                            <div className="text-[10px] font-bold italic text-amber-800 mt-1.5 text-right">
                              — {selectedLetter.sign}
                            </div>
                          </motion.div>
                        )}
                      </div>
                    );
                  })()}

                  <button
                    type="button"
                    onClick={handleCloseGiftModal}
                    className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-red-600 to-amber-600 hover:from-red-500 hover:to-amber-500 text-white text-xs font-extrabold tracking-wide shadow-lg cursor-pointer transition active:scale-95"
                  >
                    Awesome! Close
                  </button>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )
      : null;

  // 24-Hour Sky Time Preview Tool Portal (visible toggle button in Dev Mode OR toggled anywhere via Shift + C!)
  const timeToolPortal =
    typeof document !== 'undefined' && isTop
      ? createPortal(
          <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[260] flex flex-col items-center gap-2 pointer-events-none">
            <AnimatePresence>
              {showTimeTool && (
                <motion.div
                  initial={{ opacity: 0, y: 12, scale: 0.94 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 12, scale: 0.94 }}
                  className="pointer-events-auto w-[300px] sm:w-[330px] rounded-2xl bg-slate-950/90 backdrop-blur-md border border-sky-300/35 shadow-2xl p-3.5 text-white"
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <Clock size={14} className="text-amber-300" />
                      <span className="text-xs font-bold tracking-wide text-amber-100">
                        {formatHour12(displayHour)}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-white/10 text-[10px] font-semibold text-sky-200">
                        {sky.phaseLabel}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowTimeTool(false)}
                      className="text-slate-400 hover:text-white cursor-pointer"
                      aria-label="Close time tool"
                    >
                      <X size={14} />
                    </button>
                  </div>

                  <input
                    type="range"
                    min={0}
                    max={23.98}
                    step={0.05}
                    value={displayHour}
                    onChange={(e) => setPreviewHour(parseFloat(e.target.value))}
                    className="w-full accent-amber-400 cursor-pointer"
                  />

                  <div className="flex items-center justify-between gap-1 mt-2">
                    {[
                      { label: '12 AM', h: 0 },
                      { label: '6 AM', h: 6 },
                      { label: '12 PM', h: 12 },
                      { label: '6 PM', h: 18 },
                      { label: '9 PM', h: 21.5 },
                    ].map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => setPreviewHour(preset.h)}
                        className="px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[10px] font-semibold text-slate-200 cursor-pointer"
                      >
                        {preset.label}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        setPreviewHour(null);
                        setLiveHour(getCurrentHourDecimal());
                      }}
                      title="Back to Live Clock"
                      className={`px-2 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 cursor-pointer ${
                        previewHour === null
                          ? 'bg-emerald-500/30 text-emerald-200 border border-emerald-400/50'
                          : 'bg-amber-500/25 text-amber-200 hover:bg-amber-500/40'
                      }`}
                    >
                      <RotateCcw size={10} />
                      Live
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>,
          document.body
        )
      : null;

  return (
    <>
      <div
        ref={cardRef}
        onClick={handleCardTap}
        className="absolute inset-0 rounded-3xl overflow-hidden cursor-pointer select-none"
        style={{ background: sky.skyGradient }}
      >
        {/* Festive Santa Hat Share Button (appears top-left after Cycle 1; mini stars twinkle tightly around hat before sharing!) */}
        <AnimatePresence>
          {shareReady && onShareCard && (
            <motion.button
              key="xmas-share-btn"
              type="button"
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.6 }}
              transition={{ duration: 0.55, ease: 'easeOut' }}
              onClick={handleSantaHatShareTap}
              title="Share Christmas Card"
              aria-label="Share Christmas Card"
              className="absolute top-3 left-3 z-[35] w-9 h-9 rounded-full flex items-center justify-center cursor-pointer transition active:scale-90 bg-transparent border-0 p-0 focus:outline-none"
            >
              {/* Compact delicate mini twinkling stars hugging the Santa hat button */}
              {isShareTwinkling && (
                <div className="absolute inset-0 pointer-events-none">
                  {[
                    { tx: -16, ty: -12, s: 6, d: 0.0,  c: '#fef08a' },
                    { tx: 16,  ty: -13, s: 5, d: 0.06, c: '#ffffff' },
                    { tx: -19, ty: 4,   s: 4.5, d: 0.12, c: '#fde68a' },
                    { tx: 19,  ty: 3,   s: 5.5, d: 0.08, c: '#fef9c3' },
                    { tx: -11, ty: 17,  s: 5, d: 0.14, c: '#ffffff' },
                    { tx: 12,  ty: 16,  s: 4.5, d: 0.18, c: '#fef08a' },
                    { tx: 0,   ty: -19, s: 5.5, d: 0.04, c: '#fca5a5' },
                    { tx: 1,   ty: 19,  s: 4, d: 0.2,  c: '#fcd34d' },
                  ].map((st, idx) => (
                    <motion.span
                      key={idx}
                      initial={{ x: 0, y: 0, opacity: 0, scale: 0.2, rotate: 0 }}
                      animate={{
                        x: st.tx,
                        y: st.ty,
                        opacity: [0, 1, 1, 0],
                        scale: [0.2, 1.2, 0.9, 0.2],
                        rotate: 90,
                      }}
                      transition={{ duration: 0.65, delay: st.d, ease: 'easeOut' }}
                      style={{
                        left: '50%',
                        top: '50%',
                        width: st.s,
                        height: st.s,
                        marginLeft: -st.s / 2,
                        marginTop: -st.s / 2,
                        backgroundColor: st.c,
                        clipPath: FOUR_POINT_STAR_CLIP,
                        boxShadow: `0 0 6px ${st.c}`,
                      }}
                      className="absolute"
                    />
                  ))}
                </div>
              )}

              {/* Crisp Custom 3D-Shaded Santa Hat SVG */}
              <motion.svg
                viewBox="0 0 48 48"
                animate={
                  isShareTwinkling
                    ? { rotate: [0, -14, 12, -8, 4, 0], scale: [1, 1.15, 1.05, 1] }
                    : { rotate: [0, -3, 0, 3, 0] }
                }
                transition={
                  isShareTwinkling
                    ? { duration: 0.68, ease: 'easeInOut' }
                    : { duration: 3.8, repeat: Infinity, ease: 'easeInOut' }
                }
                className="w-8 h-8 relative z-10 drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)]"
              >
                <defs>
                  <linearGradient id="santaHatRed" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#ef4444" />
                    <stop offset="60%" stopColor="#b91c1c" />
                    <stop offset="100%" stopColor="#7f1d1d" />
                  </linearGradient>
                  <linearGradient id="santaHatFur" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#ffffff" />
                    <stop offset="100%" stopColor="#e2e8f0" />
                  </linearGradient>
                </defs>
                {/* Curving crimson velvet hat cone */}
                <path
                  d="M9 31 C11 16, 22 9, 34 12 C38 13, 41 16, 40 21 C38 19, 35 18, 33 21 C32 24, 34 28, 35 31 Z"
                  fill="url(#santaHatRed)"
                  stroke="#7f1d1d"
                  strokeWidth="0.6"
                />
                {/* Soft highlight arc on hat */}
                <path
                  d="M14 25 C17 16, 24 13, 31 14"
                  fill="none"
                  stroke="rgba(254,202,202,0.55)"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
                {/* Fluffy white fur brim */}
                <rect x="6" y="29" width="31" height="9" rx="4.5" fill="url(#santaHatFur)" />
                {/* Glowing pom-pom ball */}
                <circle cx="40.5" cy="22" r="4.6" fill="url(#santaHatFur)" />
                <circle cx="39.2" cy="20.7" r="1.4" fill="rgba(255,255,255,0.9)" />
              </motion.svg>
            </motion.button>
          )}
        </AnimatePresence>

        {/* Twinkling Winter Night Stars (smoothly fade out by sunrise, return at dusk!) */}
        <div
          className="absolute inset-0 pointer-events-none z-[1]"
          style={{ opacity: sky.starOpacity, transition: 'opacity 0.6s linear' }}
        >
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

        {/* Dynamic Glowing Sun (rises 6 AM left -> dead center 12 PM noon -> sets 6 PM right!) */}
        {sky.sun.opacity > 0.01 && (
          <div
            style={{
              left: `${sky.sun.x}%`,
              top: `${sky.sun.y}%`,
              opacity: sky.sun.opacity,
            }}
            className="absolute -translate-x-1/2 -translate-y-1/2 z-[2] pointer-events-none flex items-center justify-center"
          >
            <div
              className="absolute w-36 h-36 rounded-full"
              style={{
                background:
                  'radial-gradient(circle, rgba(254,240,138,0.6) 0%, rgba(251,191,36,0.22) 42%, transparent 72%)',
              }}
            />
            <div
              className="relative w-[50px] h-[50px] rounded-full"
              style={{
                background:
                  'radial-gradient(circle at 38% 35%, #ffffff 0%, #fef08a 42%, #fbbf24 85%, #f59e0b 100%)',
                boxShadow:
                  '0 0 28px rgba(254,240,138,0.88), 0 0 60px rgba(251,191,36,0.45)',
              }}
            />
          </div>
        )}

        {/* Medium-sized realistic glowing Moon (peaks at night ~right-[10%] top-[20%], disappears cleanly at 12:00 AM midnight!) */}
        {sky.moon.opacity > 0.01 && (
          <div
            style={{
              left: `${sky.moon.x}%`,
              top: `${sky.moon.y}%`,
              opacity: sky.moon.opacity,
            }}
            className="absolute -translate-x-1/2 -translate-y-1/2 z-[2] pointer-events-none flex items-center justify-center"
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
        )}

        {/* Drifting Daytime Winter Clouds / Night Mist */}
        <motion.div
          animate={{ x: [-18, 20, -18] }}
          transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute top-[25%] left-[-12%] w-[124%] h-24 pointer-events-none z-[3]"
          style={{
            opacity: Math.max(0.22, sky.cloudOpacity),
            background:
              sky.daylight > 0.35
                ? 'radial-gradient(ellipse at 26% 48%, rgba(255,255,255,0.78) 0%, transparent 62%), radial-gradient(ellipse at 74% 58%, rgba(240,249,255,0.68) 0%, transparent 64%)'
                : 'radial-gradient(ellipse at 30% 50%, rgba(186,230,253,0.42) 0%, transparent 65%), radial-gradient(ellipse at 72% 55%, rgba(226,232,240,0.32) 0%, transparent 65%)',
            filter: sky.daylight > 0.35 ? 'blur(9px)' : 'blur(12px)',
          }}
        />

        {/* Two-Layer Natural Evergreen Pine Forest (lush green conifers in daylight, serene misty pine at night!) */}
        <svg
          viewBox="0 0 340 120"
          preserveAspectRatio="none"
          className="absolute bottom-[15.5%] left-0 right-0 w-full h-[116px] pointer-events-none z-[5]"
        >
          {/* Far misty evergreen pine row */}
          <g fill={sky.forestFar} opacity={sky.daylight > 0.3 ? 0.85 : 0.72}>
            {[
              { x: 18,  y: 44, s: 0.78 },
              { x: 56,  y: 38, s: 0.86 },
              { x: 96,  y: 42, s: 0.8  },
              { x: 138, y: 34, s: 0.92 },
              { x: 186, y: 38, s: 0.86 },
              { x: 228, y: 34, s: 0.94 },
              { x: 274, y: 40, s: 0.84 },
              { x: 318, y: 44, s: 0.78 },
            ].map((t, i) => (
              <g key={`far-${i}`} transform={`translate(${t.x}, ${t.y}) scale(${t.s})`}>
                <polygon points="0,0 -11,22 11,22" />
                <polygon points="0,12 -15,40 15,40" />
                <polygon points="0,28 -19,62 19,62" />
                <polygon points="0,46 -22,88 22,88" />
              </g>
            ))}
            <rect x="0" y="92" width="340" height="30" />
          </g>

          {/* Closer lush detailed evergreen pine trees with sunlit green & faint frosted upper tips */}
          <g>
            {[
              { x: 6,   y: 46, s: 0.88 },
              { x: 40,  y: 52, s: 0.8  },
              { x: 78,  y: 42, s: 0.95 },
              { x: 118, y: 54, s: 0.78 },
              { x: 222, y: 52, s: 0.8  },
              { x: 262, y: 42, s: 0.95 },
              { x: 300, y: 50, s: 0.84 },
              { x: 334, y: 44, s: 0.9  },
            ].map((t, i) => (
              <g key={`near-${i}`} transform={`translate(${t.x}, ${t.y}) scale(${t.s})`}>
                {/* Deep lush pine body */}
                <g fill={sky.forestNear}>
                  <polygon points="0,0 -10,20 10,20" />
                  <polygon points="0,12 -15,36 15,36" />
                  <polygon points="0,26 -19,54 19,54" />
                  <polygon points="0,42 -23,78 23,78" />
                </g>
                {/* Natural lighter evergreen bough highlight edge (reads super lush in daytime!) */}
                <g fill={sky.forestHighlight} opacity={0.42 + sky.daylight * 0.45}>
                  <polygon points="0,0 -9,18 -1,14" />
                  <polygon points="0,12 -14,32 -2,28" />
                  <polygon points="0,26 -17,49 -3,44" />
                  <polygon points="0,42 -21,70 -4,63" />
                </g>
                {/* Subtle powdery snow edge tips */}
                <g fill="rgba(241,245,249,0.55)" opacity={0.22 + sky.daylight * 0.25}>
                  <polygon points="0,0 -6,11 0,9 5,11" />
                  <polygon points="-4,16 -12,26 -3,23" />
                  <polygon points="4,16 12,26 3,23" />
                </g>
              </g>
            ))}
            <rect x="0" y="96" width="340" height="26" fill={sky.forestNear} />
          </g>
        </svg>

        {/* Stationary Tinker Bell pixie-dust sparkles left behind in exact card spot */}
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

        {/* 3 Sequential Plain-Text "Ho!" -> "Ho!" -> "Ho!" words left behind in the sky (NO pill badge!) */}
        <AnimatePresence>
          {hoHoWords.map((w) => (
            <motion.span
              key={`ho-word-${w.id}`}
              initial={{ opacity: 0, scale: 0.72, y: 4 }}
              animate={{ opacity: [0, 1, 0.95, 0], scale: [0.72, 1.12, 1.0, 0.9], y: [4, -4, -14, -24] }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1.75, times: [0, 0.16, 0.62, 1], ease: 'easeOut' }}
              style={{
                left: w.x,
                top: w.y,
                textShadow:
                  '0 1px 3px rgba(15,23,42,0.95), 0 0 8px rgba(185,28,28,0.85), 0 0 2px rgba(0,0,0,0.95)',
              }}
              className="absolute z-[15] pointer-events-none text-[12px] font-black tracking-wide italic text-white whitespace-nowrap"
            >
              {w.text}
            </motion.span>
          ))}
        </AnimatePresence>

        {/* Silky-Smooth Continuous Santa Sleigh Flight INSIDE Card, BEHIND Tree */}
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
                x: { duration: 7.4, ease: 'linear' },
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
              <stop offset="0%" stopColor={sky.hillBack} stopOpacity={0.45 + snowLevel * 0.16} />
              <stop offset="100%" stopColor={sky.driftTop} stopOpacity="0.92" />
            </linearGradient>
            <linearGradient id="snowGroundFront" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={sky.hillFront} stopOpacity={0.82 + snowLevel * 0.12} />
              <stop offset="32%" stopColor="#64748b" stopOpacity="0.58" />
              <stop offset="62%" stopColor={sky.driftTop} stopOpacity="0.94" />
              <stop offset="100%" stopColor={sky.driftBot} stopOpacity="0.99" />
            </linearGradient>
          </defs>
          <path d="M0 38 Q 90 12 190 36 T 340 28 L 340 120 L 0 120 Z" fill="url(#snowGroundBack)" />
          <path d="M0 44 Q 115 24 225 46 T 340 38 L 340 120 L 0 120 Z" fill="url(#snowGroundFront)" />
        </svg>

        {/* Warm Ambient Halo slowly blooming behind the tree */}
        <motion.div
          animate={{ opacity: isLit ? (sky.daylight > 0.6 ? 0.35 : 0.72) : 0.05, scale: isLit ? 1.06 : 0.9 }}
          transition={{ duration: 2.6, ease: 'easeInOut' }}
          className="absolute left-1/2 top-[56%] -translate-x-1/2 -translate-y-1/2 w-52 h-56 rounded-full pointer-events-none z-[11]"
          style={{
            background:
              'radial-gradient(circle, rgba(251,191,36,0.34) 0%, rgba(16,185,129,0.12) 50%, transparent 74%)',
          }}
        />

        {/* Realistic 3D Outdoor Pine Christmas Tree + Silky-Smooth Zero-Cut Tap Flare! */}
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
                filter: isLit
                  ? 'brightness(1.1) contrast(1.04) drop-shadow(0 0 20px rgba(251,191,36,0.34))'
                  : 'brightness(0.58) contrast(0.95) saturate(0.7) drop-shadow(0 10px 20px rgba(0,0,0,0.75))',
                transition: 'filter 2.4s ease-in-out',
              }}
              className="w-[162px] sm:w-[172px] h-auto object-contain"
            />

            {/* Single-keyframe additive golden flash on tap -> flashes instantly bright, melts smoothly back with ZERO hard cut! */}
            {sparkleBurst > 0 && (
              <motion.img
                key={`tree-flare-${sparkleBurst}`}
                src="/Christmas/christmas_tree.png"
                alt=""
                aria-hidden="true"
                initial={{ opacity: 0 }}
                animate={{ opacity: [0, 0.85, 0] }}
                transition={{ duration: 1.55, times: [0, 0.08, 1], ease: [0.16, 1, 0.3, 1] }}
                style={{
                  filter: 'brightness(1.75) saturate(1.3) drop-shadow(0 0 26px rgba(254,240,138,0.95))',
                  mixBlendMode: 'screen',
                }}
                className="absolute inset-0 w-[162px] sm:w-[172px] h-auto object-contain pointer-events-none"
              />
            )}

            {/* Star topper halo glows ON slowly */}
            <motion.div
              animate={{ opacity: isLit ? 0.92 : 0, scale: isLit ? 1.08 : 0.72 }}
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

        {/* Neat Grounded 4-Slot Gift Boxes — Tap ONE gift: exact colored box shakes/sparkles open -> modal -> closes & fades away! */}
        <div className="absolute inset-0 pointer-events-none z-[24]">
          <AnimatePresence>
            {giftState.items.map((item) => {
              const slotCfg = GIFT_SLOTS[item.slot] || GIFT_SLOTS[0];
              const imgSrc = GIFT_IMAGES[item.imgIdx % GIFT_IMAGES.length];
              const isOpening = openingGiftUid === item.uid;
              const isUnwrapping = unwrappingGiftUid === item.uid;
              return (
                <motion.button
                  key={`gift-${item.slot}-${item.uid}`}
                  type="button"
                  onClick={(e) => handleGiftBoxTap(e, item)}
                  whileHover={isOpening || isUnwrapping ? undefined : { scale: 1.09, y: -2 }}
                  whileTap={isOpening || isUnwrapping ? undefined : { scale: 0.9 }}
                  initial={{ scale: 0.2, y: -6, opacity: 0 }}
                  animate={
                    isOpening
                      ? {
                          scale: [1, 1.18, 1.12, 1.32, 1.4],
                          rotate: [slotCfg.rotate, slotCfg.rotate - 10, slotCfg.rotate + 10, slotCfg.rotate - 8, 0],
                          y: [0, -5, -8, -14, -18],
                          opacity: 1,
                        }
                      : isUnwrapping
                        ? { scale: [1.1, 1.32, 0.35], y: [0, -14, -24], opacity: [1, 0.85, 0], rotate: slotCfg.rotate + 16 }
                        : { scale: 1, y: 0, opacity: 1, rotate: slotCfg.rotate }
                  }
                  exit={{ scale: 0.4, opacity: 0 }}
                  transition={
                    isOpening
                      ? { duration: 0.74, ease: 'easeInOut' }
                      : isUnwrapping
                        ? { duration: 0.82, ease: 'easeOut' }
                        : { type: 'spring', stiffness: 250, damping: 18 }
                  }
                  style={{
                    left: slotCfg.left,
                    bottom: slotCfg.bottom,
                    width: slotCfg.size,
                    pointerEvents: isOpening || isUnwrapping ? 'none' : 'auto',
                  }}
                  aria-label="Open gift"
                  className="absolute flex flex-col items-center cursor-pointer bg-transparent border-0 p-0 focus:outline-none"
                >
                  {/* Golden sparkle pop right around the tapped colored box while opening */}
                  {isOpening && (
                    <div className="absolute inset-0 pointer-events-none z-[5]">
                      {[
                        { tx: -18, ty: -22, s: 7, c: '#fef08a' },
                        { tx: 18,  ty: -20, s: 6, c: '#ffffff' },
                        { tx: -22, ty: -4,  s: 5, c: '#fcd34d' },
                        { tx: 22,  ty: -2,  s: 6, c: '#fde68a' },
                        { tx: 0,   ty: -28, s: 8, c: '#ffffff' },
                        { tx: -10, ty: -26, s: 5, c: '#fca5a5' },
                        { tx: 12,  ty: -24, s: 5, c: '#a7f3d0' },
                      ].map((sp, i) => (
                        <motion.span
                          key={i}
                          initial={{ x: 0, y: 0, opacity: 0, scale: 0.2 }}
                          animate={{ x: sp.tx, y: sp.ty, opacity: [0, 1, 1, 0], scale: [0.2, 1.3, 0.9, 0.2], rotate: 90 }}
                          transition={{ duration: 0.72, delay: i * 0.04, ease: 'easeOut' }}
                          style={{
                            left: '50%',
                            top: '40%',
                            width: sp.s,
                            height: sp.s,
                            marginLeft: -sp.s / 2,
                            marginTop: -sp.s / 2,
                            backgroundColor: sp.c,
                            clipPath: FOUR_POINT_STAR_CLIP,
                            boxShadow: `0 0 8px ${sp.c}`,
                          }}
                          className="absolute"
                        />
                      ))}
                    </div>
                  )}
                  <img
                    src={imgSrc}
                    alt="Christmas Gift"
                    style={
                      isOpening
                        ? { filter: 'brightness(1.32) drop-shadow(0 0 14px rgba(254,240,138,0.9))' }
                        : undefined
                    }
                    className="w-full h-auto object-contain relative z-[2] drop-shadow-[0_3px_5px_rgba(0,0,0,0.6)]"
                  />
                  <div className="w-[88%] h-2 -mt-1.5 rounded-full bg-black/55 blur-[2px] relative z-[1]" />
                </motion.button>
              );
            })}
          </AnimatePresence>
        </div>

        {/* Sneaky Santa carries matching gift in -> once placed, swaps smoothly to EMPTY-HANDED WAVING Santa saying bye! */}
        <AnimatePresence>
          {activeEvent?.type === 'drop-gift' && activeDropSlot && (
            <motion.img
              key={`gift-santa-${activeEvent.id}`}
              src={
                santaHandsEmpty
                  ? '/Christmas/santa_peek_full.png'
                  : SANTA_GIFT_IMAGES[activeEvent.imgIdx % SANTA_GIFT_IMAGES.length]
              }
              alt={santaHandsEmpty ? 'Santa waving goodbye' : 'Santa delivering gift'}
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
                y: [0, 0, 7, 1, 0],
                rotate:
                  activeDropSlot.side === 'left'
                    ? [0, 2, 7, 0, -4]
                    : [0, -2, -7, 0, 4],
                scaleX: activeDropSlot.side === 'left' ? 1 : -1,
              }}
              exit={{ opacity: 0 }}
              transition={{ duration: 4.5, times: [0, 0.34, 0.5, 0.64, 1], ease: 'easeInOut' }}
              className={`absolute bottom-[14.5%] ${
                activeDropSlot.side === 'left' ? 'left-0' : 'right-0'
              } ${santaHandsEmpty ? 'w-[86px]' : 'w-[96px]'} h-auto object-contain z-[27] pointer-events-none drop-shadow-[0_6px_12px_rgba(0,0,0,0.75)]`}
            />
          )}
        </AnimatePresence>

        {/* Natural Multi-Depth Falling 6-Point Crystal Snowflakes (kid-friendly classic winter star design!) */}
        <div className="absolute inset-0 pointer-events-none z-[20] overflow-hidden">
          {snowflakes.map((flake) =>
            flake.layer === 0 ? (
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
                  filter: 'blur(0.6px)',
                }}
                className="absolute -top-3 rounded-full bg-white"
              />
            ) : (
              <motion.svg
                key={flake.id}
                viewBox="0 0 24 24"
                initial={{ y: -24, x: 0, rotate: 0 }}
                animate={{
                  y: ['0vh', '66vh'],
                  x: [0, flake.drift, 0],
                  rotate: [0, flake.spinDir],
                }}
                transition={{
                  y: { duration: flake.duration, delay: flake.delay, repeat: Infinity, ease: 'linear' },
                  x: { duration: flake.duration, delay: flake.delay, repeat: Infinity, ease: 'easeInOut' },
                  rotate: { duration: flake.duration * 1.1, delay: flake.delay, repeat: Infinity, ease: 'linear' },
                }}
                style={{
                  left: flake.left,
                  width: flake.size,
                  height: flake.size,
                  opacity: flake.opacity,
                  filter: flake.layer === 2 ? 'drop-shadow(0 0 3px rgba(255,255,255,0.85))' : 'none',
                }}
                className="absolute -top-4"
              >
                <g
                  stroke="#ffffff"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                >
                  {[0, 60, 120].map((deg) => (
                    <g key={deg} transform={`rotate(${deg} 12 12)`}>
                      <line x1="12" y1="2.5" x2="12" y2="21.5" />
                      <polyline points="9.2,6.2 12,8.8 14.8,6.2" />
                      <polyline points="9.2,17.8 12,15.2 14.8,17.8" />
                    </g>
                  ))}
                  <circle cx="12" cy="12" r="1.1" fill="#ffffff" />
                </g>
              </motion.svg>
            )
          )}
        </div>

        {/* Playful Tilted Santa Peeking FLUSH to Card Edge, ALWAYS in front of gifts */}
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
                style={{ transform: activeEvent.side === 'right' ? 'scaleX(-1)' : 'none' }}
                className="w-[126px] h-auto object-contain block drop-shadow-[0_10px_18px_rgba(0,0,0,0.75)]"
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Soft Foreground Snowdrift Lip */}
        <svg
          viewBox="0 0 340 80"
          preserveAspectRatio="none"
          className="absolute bottom-0 left-0 right-0 w-full h-[82px] pointer-events-none z-[26]"
        >
          <defs>
            <linearGradient id="frontDriftGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={sky.driftTop} stopOpacity="0.96" />
              <stop offset="35%" stopColor={sky.driftBot} stopOpacity="0.98" />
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
            stroke="rgba(226,232,240,0.48)"
            strokeWidth="1.4"
          />
        </svg>

        {/* Rudolph Peeking Playfully FLUSH to the SAME edge as Santa */}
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
                style={{ transform: activeEvent.side === 'left' ? 'scaleX(-1)' : 'none' }}
                className="w-[120px] h-auto object-contain block drop-shadow-[0_10px_18px_rgba(0,0,0,0.75)]"
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Magical Jigina Glitter Burst around the tree when tapped */}
        <AnimatePresence>
          {sparkleBurst > 0 && (
            <div
              key={`glitter-burst-${sparkleBurst}`}
              className="absolute left-1/2 top-[53%] -translate-x-1/2 -translate-y-1/2 w-0 h-0 pointer-events-none z-[29]"
            >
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
                  transition={{ duration: 0.95, delay: p.delay, ease: [0.16, 1, 0.3, 1] }}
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

      {giftPopupPortal}
      {timeToolPortal}
    </>
  );
}
