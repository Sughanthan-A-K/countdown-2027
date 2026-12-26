import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import GandhiPic from './GandhiPic';
import GalaxyEnergyRayLayer, { PLANET_ORDER, getPlanetOrderIdx } from './GalaxyEnergyRayLayer';
import OrangePlanetLanding from './OrangePlanetLanding';
import SignatureTimeMachine, {
  SHARED_TIMELINE_LABEL,
  CrystalHexIcon,
  CrystalCircleIcon,
  CrystalTriIcon,
} from './SignatureTimeMachine';
import { addDays, formatDate, getDaysRemaining } from '../utils/date';

const PRELOAD_IMAGES = [
  '/Christmas/christmas_tree.png',
  '/Christmas/gift_box.png',
  '/Christmas/gift_box_blue.png',
  '/Christmas/gift_box_gold.png',
  '/Doomsday/DOOMSDAY.jpg',
  '/sughanthan_gold_transparent.png',
  '/Image and Audio/Pooja.png',
  '/Image and Audio/Pooja Dark mode.png',
];

const daysTo2027 = (y, m, d) =>
  Math.round((Date.UTC(2027, 0, 1) - Date.UTC(y, m, d)) / 86400000);

const fmtNum = (n) => n.toLocaleString('en-US');

// Seeded PRNG (Mulberry32) — organic natural star scatter, zero line triplets
const createRng = (seed) => {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const FLY_ORIGINS = [
  { x: '-65vw', y: '95vh',  rotStart: -30, rotLand: -2.0 },
  { x: '70vw',  y: '98vh',  rotStart: 28,  rotLand: 1.7 },
  { x: '-85vw', y: '40vh',  rotStart: -22, rotLand: -1.3 },
  { x: '85vw',  y: '35vh',  rotStart: 24,  rotLand: 2.0 },
  { x: '-35vw', y: '105vh', rotStart: -15, rotLand: 0.8 },
  { x: '40vw',  y: '105vh', rotStart: 17,  rotLand: -1.0 },
];

// Smoothly accelerating per-era speed ramp — builds unmistakable momentum card by card:
const getCardDelayMs = (cardIndex, eraId = 'present') => {
  if (eraId === 'present') {
    if (cardIndex === 1) return 300;
    if (cardIndex === 2) return 235;
    if (cardIndex === 3) return 190;
    if (cardIndex === 4) return 160;
    if (cardIndex === 5) return 138;
    return 122;
  }
  if (eraId === '20c') return Math.max(112, 134 - (cardIndex % 10) * 2);
  if (eraId === 'renaissance') return Math.max(94, 112 - (cardIndex % 10) * 2);
  if (eraId === 'ancient') return Math.max(80, 94 - (cardIndex % 10) * 2);
  if (eraId === 'ice') return 72;
  if (eraId === 'dino') return 60;
  return 52;
};

// Match card fly-in duration smoothly to the gradual speed-up ramp
const getCardFlyDuration = (cardIndex, eraId = 'present') => {
  if (eraId === 'present' || eraId === '20c') return 0.28;
  if (eraId === 'renaissance' || eraId === 'ancient') return 0.22;
  return 0.18;
};

// Historically & scientifically accurate reverse epochs
const ERA_THEMES = {
  present: {
    id: 'present',
    bgPageLight: '#000000',
    bgPageDark: '#000000',
    cardBgLight: '#ffffff',
    cardBgDark: '#171717',
    borderLight: '#262626',
    borderDark: '#d4d4d8',
    textLight: '#262626',
    textDark: '#f5f5f5',
    subLight: '#737373',
    subDark: '#a3a3a3',
    clockLight: '#cbd5e1',
    clockDark: '#cbd5e1',
  },
  // Maximum-separation unique palette per era (NO pink, NO purple clash with deep indigo Cosmos,
  // sunlit Egyptian desert gold for Ancient; Ice/Dino/Earth/Cosmos untouched!):
  '20c': {
    id: '20c',
    bg: '#14171a',
    cardBg: '#23282e',
    cardGradient: 'linear-gradient(160deg, #323942 0%, #1e2328 60%, #101316 100%)',
    border: '#cbd5e1',
    text: '#f1f5f9',
    sub: '#94a3b8',
    clock: '#e2e8f0',
  },
  renaissance: {
    id: 'renaissance',
    bg: '#23080a',
    cardBg: '#3e0e13',
    cardGradient: 'linear-gradient(160deg, #59141b 0%, #310b0f 58%, #1a0507 100%)',
    border: '#dc2626',
    text: '#fef2f2',
    sub: '#f87171',
    clock: '#ef4444',
  },
  ancient: {
    id: 'ancient',
    bg: '#2b1e07',
    cardBg: '#4d360c',
    cardGradient: 'linear-gradient(165deg, #6b4b11 0%, #3f2c09 58%, #211604 100%)',
    border: '#eab308',
    text: '#fef9c3',
    sub: '#fde047',
    clock: '#facc15',
  },
  ice: {
    id: 'ice',
    bg: '#061522',
    cardBg: '#0c2336',
    cardGradient: 'linear-gradient(165deg, #133a57 0%, #0b2234 52%, #06131f 100%)',
    border: '#7dd3fc',
    text: '#e0f2fe',
    sub: '#93c5fd',
    clock: '#bae6fd',
  },
  dino: {
    id: 'dino',
    bg: '#07120c',
    cardBg: '#0e2217',
    cardGradient: 'linear-gradient(165deg, #183825 0%, #0d1f15 58%, #1f1008 100%)',
    border: '#84cc16',
    text: '#ecfccb',
    sub: '#a3e635',
    clock: '#bef264',
  },
  earth: {
    id: 'earth',
    bg: '#120603',
    cardBg: '#240d06',
    cardGradient: 'linear-gradient(170deg, #3b150a 0%, #220b05 55%, #120402 100%)',
    border: '#f97316',
    text: '#ffedd5',
    sub: '#fdba74',
    clock: '#fb923c',
  },
  cosmos: {
    id: 'cosmos',
    bg: '#02030b',
    cardBg: '#06081a',
    cardGradient: 'linear-gradient(165deg, #13163b 0%, #070a1f 55%, #010208 100%)',
    border: '#a5b4fc',
    text: '#fef3c7',
    sub: '#c7d2fe',
    clock: '#c7d2fe',
  },
};

// Graceful continuous feather-glide schedule — Galaxy opens at ~27.7s, curtain exits at ~29.25s (strictly < 30s!)
const WIPE_SCHEDULE = [
  { id: '20c',         startMs: 2800,  durMs: 2650, label: '20th Century',          sub: '1900 – 1999 AD',          isFinal: false },
  { id: 'renaissance', startMs: 6400,  durMs: 2650, label: 'Renaissance',           sub: '14th – 17th Century',     isFinal: false },
  { id: 'ancient',     startMs: 10000, durMs: 2650, label: 'Ancient Civilizations', sub: '3000 BC – 500 AD',        isFinal: false },
  { id: 'ice',         startMs: 13600, durMs: 2650, label: 'Last Ice Age',          sub: '11,700 – 115,000 YA',     isFinal: false },
  { id: 'dino',        startMs: 17200, durMs: 2650, label: 'Age of Dinosaurs',      sub: '66 – 252 Million YA',     isFinal: false },
  { id: 'earth',       startMs: 20800, durMs: 2650, label: 'Formation of Earth',    sub: '4.5 Billion Years Ago',   isFinal: false },
  { id: 'cosmos',      startMs: 24400, durMs: 3100, label: 'Very Very Long Ago…',   sub: 'Before Time',             isFinal: true },
];

const getThemeColors = (eraId, isDarkMode) => {
  const t = ERA_THEMES[eraId] || ERA_THEMES.present;
  if (eraId === 'present') {
    return {
      bg: isDarkMode ? t.bgPageDark : t.bgPageLight,
      cardBg: isDarkMode ? t.cardBgDark : t.cardBgLight,
      cardGradient: null,
      border: isDarkMode ? t.borderDark : t.borderLight,
      text: isDarkMode ? t.textDark : t.textLight,
      sub: isDarkMode ? t.subDark : t.subLight,
      clock: isDarkMode ? t.clockDark : t.clockLight,
    };
  }
  return t;
};

const makeNextCard = (idx, eraId, eraTick) => {
  const fly = FLY_ORIGINS[idx % FLY_ORIGINS.length];

  if (eraId === 'present') {
    const start2026 = new Date(2026, 11, 31);
    start2026.setHours(0, 0, 0, 0);
    const d = addDays(start2026, -idx);
    const m = d.getMonth();
    const day = d.getDate();
    const y = d.getFullYear();

    let special = null;
    if (y === 2026 && m === 11 && day === 25) special = 'christmas';
    else if (y === 2026 && m === 11 && day === 17) special = 'doomsday';
    else if (y === 2026 && m === 10 && day === 8) special = 'diwali';
    else if (y === 2026 && m === 9 && day === 20) special = 'vijayadashami';
    else if (y === 2026 && m === 9 && day === 19) special = 'ayudhapooja';
    else if (y === 2026 && m === 9 && day === 14) special = 'birthday';
    else if (y === 2026 && m === 9 && day === 2) special = 'gandhi';

    return {
      id: `c-${idx}`,
      index: idx,
      eraId,
      fly,
      dateText: formatDate(d),
      displayCount: String(getDaysRemaining(d)),
      unit: 'th day',
      pill: 'To reach 2027',
      special,
    };
  }

  if (eraId === '20c') {
    const yr = Math.max(1900, 1999 - eraTick * 2);
    return {
      id: `c-${idx}`,
      index: idx,
      eraId,
      fly,
      dateText: `20th Century · ${yr}`,
      displayCount: fmtNum(daysTo2027(yr, 0, 1)),
      unit: 'days left',
      pill: '1900 – 1999 AD',
      special: null,
    };
  }

  if (eraId === 'renaissance') {
    const yr = Math.max(1350, 1620 - eraTick * 6);
    return {
      id: `c-${idx}`,
      index: idx,
      eraId,
      fly,
      dateText: `Renaissance · ${yr} AD`,
      displayCount: fmtNum(daysTo2027(yr, 0, 1)),
      unit: 'days ago',
      pill: '14th – 17th Century',
      special: null,
    };
  }

  if (eraId === 'ancient') {
    const yr = 500 - eraTick * 75;
    return {
      id: `c-${idx}`,
      index: idx,
      eraId,
      fly,
      dateText: yr > 0 ? `Antiquity · ${yr} AD` : `Ancient Era · ${fmtNum(Math.abs(yr))} BC`,
      displayCount: fmtNum(557000 + eraTick * 27375),
      unit: 'days ago',
      pill: '3000 BC – 500 AD',
      special: null,
    };
  }

  if (eraId === 'ice') {
    const ya = Math.min(115, 12 + eraTick * 2);
    return {
      id: `c-${idx}`,
      index: idx,
      eraId,
      fly,
      dateText: 'Last Ice Age',
      displayCount: `${ya}K`,
      unit: 'years ago',
      pill: 'Pleistocene',
      special: null,
    };
  }

  if (eraId === 'dino') {
    const mya = Math.min(252, 66 + eraTick * 4);
    return {
      id: `c-${idx}`,
      index: idx,
      eraId,
      fly,
      dateText: 'Age of Dinosaurs',
      displayCount: `${mya}M`,
      unit: 'years ago',
      pill: 'Mesozoic Era',
      special: null,
    };
  }

  const bya = Math.min(13.8, 4.5 + eraTick * 0.22).toFixed(1);
  return {
    id: `c-${idx}`,
    index: idx,
    eraId,
    fly,
    dateText: eraId === 'cosmos' ? 'Before Time' : 'Formation of Earth',
    displayCount: `${bya}B`,
    unit: 'years ago',
    pill: 'Deep Time',
    special: null,
  };
};

// Iconic Bespoke Vector Silhouettes & Atmosphere on every Era Transition Card!
function EraCardArtwork({ id }) {
  if (id === '20c') {
    return (
      <>
        <div className="absolute inset-5 rounded-[28px] border border-amber-200/25 pointer-events-none" />
        {/* Vintage film-strip perforations */}
        <div className="absolute inset-y-10 left-4 w-3.5 flex flex-col justify-between opacity-30 pointer-events-none">
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="w-full h-4 rounded-sm bg-amber-100/70" />
          ))}
        </div>
        <div className="absolute inset-y-10 right-4 w-3.5 flex flex-col justify-between opacity-30 pointer-events-none">
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="w-full h-4 rounded-sm bg-amber-100/70" />
          ))}
        </div>
        {/* Retro rocket & classic skyline silhouette */}
        <svg viewBox="0 0 320 420" className="absolute inset-0 w-full h-full pointer-events-none opacity-25">
          <path d="M0,420 L0,355 L26,355 L26,330 L48,330 L48,355 L74,355 L74,300 L96,300 L96,340 L122,340 L122,285 L146,285 L146,350 L180,350 L180,320 L206,320 L206,348 L236,348 L236,305 L266,305 L266,342 L292,342 L292,325 L320,325 L320,420 Z" fill="#e7d7b9" />
          {/* Rising Apollo-style rocket silhouette */}
          <g transform="translate(232 95) rotate(18)">
            <path d="M0,-28 Q10,-10 10,18 L-10,18 Q-10,-10 0,-28 Z" fill="#f5ebd6" />
            <polygon points="-10,10 -18,22 -10,20" fill="#f5ebd6" />
            <polygon points="10,10 18,22 10,20" fill="#f5ebd6" />
            <path d="M-4,22 L0,46 L4,22 Z" fill="#f59e0b" opacity="0.8" />
          </g>
        </svg>
      </>
    );
  }

  if (id === 'renaissance') {
    return (
      <svg viewBox="0 0 320 420" className="absolute inset-0 w-full h-full opacity-28 pointer-events-none">
        <circle cx="160" cy="185" r="118" fill="none" stroke="#d4a359" strokeWidth="1.3" />
        <circle cx="160" cy="185" r="95" fill="none" stroke="#d4a359" strokeWidth="0.9" strokeDasharray="5 7" />
        <line x1="160" y1="55" x2="160" y2="315" stroke="#d4a359" strokeWidth="0.7" />
        <line x1="35" y1="185" x2="285" y2="185" stroke="#d4a359" strokeWidth="0.7" />
        {/* Classic Age of Discovery sailing caravel silhouette */}
        <g transform="translate(160 330)">
          <path d="M-58,10 Q0,30 58,10 L44,28 L-44,28 Z" fill="#d4a359" />
          <line x1="-22" y1="12" x2="-22" y2="-38" stroke="#d4a359" strokeWidth="2.2" />
          <line x1="8" y1="12" x2="8" y2="-52" stroke="#d4a359" strokeWidth="2.5" />
          <line x1="34" y1="12" x2="34" y2="-28" stroke="#d4a359" strokeWidth="1.8" />
          <path d="M-22,-34 Q-4,-20 -20,2 Z" fill="#f7e9cd" opacity="0.8" />
          <path d="M8,-48 Q34,-26 8,2 Z" fill="#f7e9cd" opacity="0.85" />
          <path d="M34,-24 Q48,-12 34,2 Z" fill="#f7e9cd" opacity="0.75" />
        </g>
        <path d="M0,362 Q80,352 160,362 T320,362 L320,420 L0,420 Z" fill="rgba(212,163,89,0.22)" />
      </svg>
    );
  }

  if (id === 'ancient') {
    return (
      <svg viewBox="0 0 320 420" className="absolute inset-0 w-full h-full pointer-events-none opacity-32">
        {/* Warm desert sun behind pyramids */}
        <circle cx="160" cy="308" r="56" fill="rgba(245,158,11,0.26)" />
        {/* Great Pyramids of Giza silhouettes */}
        <polygon points="18,370 112,248 206,370" fill="#d99b66" opacity="0.55" />
        <polygon points="112,248 206,370 148,370" fill="#451a03" opacity="0.4" />
        <polygon points="154,370 232,272 308,370" fill="#d99b66" opacity="0.42" />
        {/* Fluted classical columns flanking top corners */}
        <rect x="26" y="75" width="12" height="105" fill="#d99b66" opacity="0.35" />
        <rect x="282" y="75" width="12" height="105" fill="#d99b66" opacity="0.35" />
        <path d="M18,75 Q160,26 302,75" fill="none" stroke="#d99b66" strokeWidth="2.2" opacity="0.45" />
        <rect x="0" y="368" width="320" height="52" fill="rgba(41,28,16,0.65)" />
      </svg>
    );
  }

  if (id === 'ice') {
    // Glacial frost + icicles + giant snowflake + unmistakable Woolly Mammoth silhouette!
    return (
      <>
        <div
          className="absolute inset-0 pointer-events-none opacity-65"
          style={{
            background:
              'radial-gradient(circle at 18% 12%, rgba(186,230,253,0.42) 0%, transparent 38%), radial-gradient(circle at 82% 8%, rgba(125,211,252,0.34) 0%, transparent 36%), linear-gradient(180deg, rgba(224,242,254,0.16) 0%, transparent 45%)',
          }}
        />
        <svg viewBox="0 0 320 420" className="absolute inset-0 w-full h-full pointer-events-none">
          {/* Giant delicate crystal snowflake watermark */}
          <g stroke="#bae6fd" strokeWidth="1.4" opacity="0.28" transform="translate(160 142)">
            {[0, 30, 60, 90, 120, 150].map((deg) => (
              <line key={deg} x1="0" y1="-78" x2="0" y2="78" transform={`rotate(${deg})`} />
            ))}
            <circle cx="0" cy="0" r="24" fill="none" />
            <circle cx="0" cy="0" r="48" fill="none" strokeDasharray="6 6" />
          </g>
          {/* Jagged glacier peaks */}
          <polygon points="0,420 0,342 52,285 96,332 152,262 212,326 268,278 320,334 320,420" fill="rgba(186,230,253,0.16)" />
          <polygon points="0,420 0,368 68,322 140,356 208,320 272,348 320,322 320,420" fill="rgba(12,35,54,0.85)" />

          {/* Woolly Mammoth silhouette walking left-to-right across the glacial ridge! */}
          <g transform="translate(115 314) scale(0.95)" fill="#e0f2fe" opacity="0.72">
            {/* Body + shaggy hump + head dome */}
            <path d="M-38,24 Q-44,-8 -14,-18 Q6,-28 24,-14 Q42,-28 58,-12 Q66,-2 62,16 L54,26 Q66,34 64,46 L54,48 L50,28 L34,28 L34,48 L22,48 L22,28 L-6,28 L-8,48 L-20,48 L-18,28 L-28,28 L-30,48 L-40,48 Z" />
            {/* Iconic long curving tusks */}
            <path d="M58,8 Q82,12 94,30 Q98,38 92,42 Q88,28 56,16 Z" />
            <path d="M54,12 Q72,18 82,34 Q80,36 76,34 Q68,22 52,18 Z" opacity="0.7" />
            {/* Curled trunk */}
            <path d="M62,2 Q70,20 68,42 Q66,50 58,48 Q56,42 62,38 Q62,24 54,12 Z" />
            {/* Shaggy tail */}
            <path d="M-38,6 Q-48,18 -46,28" stroke="#e0f2fe" strokeWidth="3" fill="none" strokeLinecap="round" />
          </g>
          {/* Smaller calf mammoth behind */}
          <g transform="translate(226 336) scale(0.5)" fill="#bae6fd" opacity="0.58">
            <path d="M-38,24 Q-44,-8 -14,-18 Q6,-28 24,-14 Q42,-28 58,-12 Q66,-2 62,16 L54,26 L50,28 L34,28 L34,48 L22,48 L22,28 L-6,28 L-8,48 L-20,48 L-18,28 L-28,28 L-30,48 L-40,48 Z" />
            <path d="M60,4 Q68,20 64,38 Q62,44 56,42 Q56,36 60,34 Q60,22 54,12 Z" />
          </g>
        </svg>
        {/* Top icicles */}
        <svg viewBox="0 0 320 46" preserveAspectRatio="none" className="absolute top-0 inset-x-0 w-full h-11 opacity-45 pointer-events-none">
          <polygon points="0,0 320,0 320,10 288,36 268,8 238,28 214,6 184,42 156,12 126,32 98,6 68,38 40,10 16,26 0,8" fill="#e0f2fe" />
        </svg>
      </>
    );
  }

  if (id === 'dino') {
    // Smoking volcano + lava glow + prehistoric ferns + unmistakable T-Rex & Brachiosaurus silhouettes!
    return (
      <>
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(ellipse at 54% 92%, rgba(234,88,12,0.4) 0%, rgba(132,204,22,0.14) 45%, transparent 74%)',
          }}
        />
        <svg viewBox="0 0 320 420" className="absolute inset-0 w-full h-full pointer-events-none">
          {/* Glowing prehistoric volcano & smoke plume */}
          <circle cx="176" cy="242" r="28" fill="rgba(249,115,22,0.42)" />
          <path d="M168,242 Q152,205 178,185 Q202,165 224,182 Q238,170 256,184" fill="none" stroke="rgba(251,146,60,0.22)" strokeWidth="14" strokeLinecap="round" />
          <polygon points="0,420 42,324 108,358 164,244 190,244 238,334 282,296 320,350 320,420" fill="rgba(8,20,13,0.9)" />

          {/* T-Rex silhouette (left foreground!) */}
          <g transform="translate(88 318) scale(0.92)" fill="#bef264" opacity="0.68">
            {/* Heavy tail curving left -> body -> thick hind leg -> upright chest -> iconic jaw */}
            <path d="M-76,22 Q-42,10 -18,12 Q0,-10 18,-12 Q26,-34 38,-46 Q56,-54 68,-44 Q72,-38 64,-34 L46,-32 Q62,-28 60,-20 Q48,-22 36,-24 Q34,-8 32,0 L42,6 L38,10 L28,6 Q22,22 24,42 L32,48 L20,48 L12,30 L4,30 L2,48 L-10,48 L-6,24 Q-32,26 -76,22 Z" />
          </g>

          {/* Towering Brachiosaurus / Long-neck silhouette (right side!) */}
          <g transform="translate(244 294) scale(0.86)" fill="#a3e635" opacity="0.58">
            <path d="M-46,42 Q-26,32 -12,18 Q2,4 16,-40 Q22,-58 34,-58 Q40,-54 36,-46 L26,-44 Q18,-4 24,18 L24,62 L14,62 L12,36 L-8,36 L-12,62 L-22,62 L-20,34 Q-34,42 -46,42 Z" />
          </g>

          {/* Prehistoric jungle fern fronds framing bottom corners */}
          <path d="M0,420 Q42,354 96,338 Q48,378 0,420 Z" fill="rgba(132,204,22,0.3)" />
          <path d="M320,420 Q276,356 226,342 Q268,382 320,420 Z" fill="rgba(132,204,22,0.3)" />
        </svg>
      </>
    );
  }

  if (id === 'earth') {
    return (
      <>
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 50% 92%, rgba(251,146,60,0.48) 0%, rgba(185,28,28,0.28) 42%, transparent 74%)',
          }}
        />
        <svg viewBox="0 0 320 420" className="absolute inset-0 w-full h-full pointer-events-none">
          {/* Glowing proto-Earth molten sphere along bottom */}
          <circle cx="160" cy="400" r="138" fill="url(#magmaGrad)" opacity="0.52" />
          <defs>
            <radialGradient id="magmaGrad" cx="50%" cy="28%" r="70%">
              <stop offset="0%" stopColor="#fde68a" />
              <stop offset="35%" stopColor="#f97316" />
              <stop offset="70%" stopColor="#9a3412" />
              <stop offset="100%" stopColor="#1c0603" />
            </radialGradient>
          </defs>
          <path d="M74,352 L112,318 L142,340 L182,296 L218,332 L254,364" fill="none" stroke="#fed7aa" strokeWidth="2.2" opacity="0.65" />
          <path d="M112,318 L94,282 M182,296 L202,262" fill="none" stroke="#fb923c" strokeWidth="1.5" opacity="0.55" />
        </svg>
      </>
    );
  }

  if (id === 'cosmos') {
    return (
      <>
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 50% 48%, rgba(129,140,248,0.24) 0%, rgba(192,132,252,0.16) 35%, transparent 72%)',
          }}
        />
        <svg viewBox="0 0 320 420" className="absolute inset-0 w-full h-full pointer-events-none opacity-38">
          <ellipse cx="160" cy="210" rx="135" ry="52" fill="none" stroke="#c7d2fe" strokeWidth="1.2" transform="rotate(-24 160 210)" />
          <ellipse cx="160" cy="210" rx="108" ry="38" fill="none" stroke="#fef3c7" strokeWidth="0.9" strokeDasharray="6 10" transform="rotate(18 160 210)" />
        </svg>
      </>
    );
  }

  return null;
}

const FLOATING_CLOCKS = [
  { id: 'clk-1', left: '5%',  top: '8%',  size: 88, opacity: 0.36, dur: 2.4 },
  { id: 'clk-2', left: '76%', top: '12%', size: 70, opacity: 0.32, dur: 1.8 },
  { id: 'clk-3', left: '7%',  top: '70%', size: 96, opacity: 0.30, dur: 3.1 },
  { id: 'clk-4', left: '78%', top: '67%', size: 80, opacity: 0.34, dur: 2.1 },
  { id: 'clk-5', left: '44%', top: '5%',  size: 54, opacity: 0.26, dur: 1.5 },
  { id: 'clk-6', left: '32%', top: '81%', size: 62, opacity: 0.26, dur: 2.7 },
];

const REVERSE_TICK_MARKS = Array.from({ length: 12 }, (_, i) => i * 30);

function ReverseClock({ size, dur, opacity, color }) {
  return (
    <div style={{ width: size, height: size, opacity }} className="relative pointer-events-none select-none">
      <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full">
        <circle cx="50" cy="50" r="45" fill="none" stroke={color} strokeWidth="2.4" />
        <circle cx="50" cy="50" r="40" fill="none" stroke={color} strokeWidth="0.9" strokeDasharray="3 5" opacity="0.7" />
        {REVERSE_TICK_MARKS.map((deg) => (
          <line
            key={deg}
            x1="50"
            y1="9"
            x2="50"
            y2={deg % 90 === 0 ? '17' : '13'}
            stroke={color}
            strokeWidth={deg % 90 === 0 ? '2.5' : '1.4'}
            transform={`rotate(${deg} 50 50)`}
          />
        ))}
        <circle cx="50" cy="50" r="3.4" fill={color} />
      </svg>

      <motion.div
        animate={{ rotate: [0, -360] }}
        transition={{ duration: dur * 12, repeat: Infinity, ease: 'linear' }}
        style={{ transformOrigin: '50% 50%', willChange: 'transform', backfaceVisibility: 'hidden' }}
        className="absolute inset-0"
      >
        <svg viewBox="0 0 100 100" className="w-full h-full">
          <line x1="50" y1="50" x2="50" y2="27" stroke={color} strokeWidth="3.5" strokeLinecap="round" />
        </svg>
      </motion.div>

      <motion.div
        animate={{ rotate: [0, -360] }}
        transition={{ duration: dur, repeat: Infinity, ease: 'linear' }}
        style={{ transformOrigin: '50% 50%', willChange: 'transform', backfaceVisibility: 'hidden' }}
        className="absolute inset-0"
      >
        <svg viewBox="0 0 100 100" className="w-full h-full">
          <line x1="50" y1="50" x2="50" y2="15" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      </motion.div>
    </div>
  );
}

function RealDeckCard({ card, isDarkMode }) {
  const th = getThemeColors(card.eraId, isDarkMode);

  if (card.special === 'christmas') {
    return (
      <div className="relative pt-4 w-full flex justify-center">
        <div className="absolute top-1 left-[15%] w-12 h-4 rounded-t-lg border-t-2 border-l-2 border-r-2 border-slate-400/50 bg-[#040d21] z-10" />
        <div className="absolute top-1 right-[15%] w-12 h-4 rounded-t-lg border-t-2 border-l-2 border-r-2 border-slate-400/50 bg-[#040d21] z-10" />
        <div className="relative w-[85vw] max-w-[340px] aspect-[3/4] max-h-[450px] rounded-3xl border-2 border-amber-300/60 overflow-hidden flex flex-col items-center justify-between bg-gradient-to-b from-[#040d21] via-[#0b2042] to-[#153152] shadow-[0_18px_42px_rgba(0,0,0,0.42)] z-20">
          <img src="/Christmas/christmas_tree.png" alt="" className="absolute bottom-[14%] left-1/2 -translate-x-1/2 w-[78%] h-auto object-contain pointer-events-none" />
          <img src="/Christmas/gift_box.png" alt="" className="absolute bottom-[16%] left-[19%] w-9 h-9 object-contain" />
          <img src="/Christmas/gift_box_blue.png" alt="" className="absolute bottom-[16%] right-[19%] w-9 h-9 object-contain" />
          <img src="/Christmas/gift_box_gold.png" alt="" className="absolute bottom-[14.5%] left-[32%] w-8 h-8 object-contain" />
          <div className="pt-5 px-6 flex flex-col items-center z-10 relative">
            <h2 className="text-base sm:text-lg font-black tracking-[0.18em] uppercase text-slate-100">{card.dateText}</h2>
            <span className="mt-1 text-sm font-black tracking-wider bg-gradient-to-r from-amber-200 via-yellow-300 to-red-300 bg-clip-text text-transparent">
              Merry Christmas
            </span>
          </div>
          <div className="pb-6 flex flex-col items-center z-10 relative">
            <span className="font-bold text-[10px] tracking-[0.22em] uppercase text-amber-200">Today</span>
            <div className="flex items-baseline gap-1">
              <span className="text-5xl font-black leading-none tracking-tighter text-white">{card.displayCount}</span>
              <span className="font-bold text-sm italic text-amber-300">th day</span>
            </div>
            <div className="px-5 py-1.5 rounded-full border border-amber-400/75 bg-red-950/75 mt-3">
              <span className="text-[9px] font-bold tracking-[0.2em] uppercase text-amber-200">To reach 2027</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (card.special === 'doomsday') {
    return (
      <div className="relative pt-4 w-full flex justify-center">
        <div className="absolute top-1 left-[15%] w-12 h-4 rounded-t-lg border-t-2 border-l-2 border-r-2 border-emerald-400/80 bg-neutral-950 z-10" />
        <div className="absolute top-1 right-[15%] w-12 h-4 rounded-t-lg border-t-2 border-l-2 border-r-2 border-emerald-400/80 bg-neutral-950 z-10" />
        <div className="relative w-[85vw] max-w-[340px] aspect-[3/4] max-h-[450px] rounded-3xl border-2 border-emerald-400/80 overflow-hidden flex flex-col items-center justify-between bg-black shadow-[0_18px_42px_rgba(0,0,0,0.5)] z-20">
          <img src="/Doomsday/DOOMSDAY.jpg" alt="" className="absolute inset-0 w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-transparent to-black/75" />
          <div className="pt-6 px-6 z-10 relative">
            <h2 className="text-lg font-black tracking-widest uppercase text-white">{card.dateText}</h2>
          </div>
          <div className="pb-6 flex flex-col items-center z-10 relative">
            <span className="font-bold text-[10px] tracking-[0.22em] uppercase text-emerald-300 mb-0.5">Today</span>
            <div className="flex items-baseline gap-1">
              <span className="text-5xl font-black leading-none tracking-tighter text-white">{card.displayCount}</span>
              <span className="font-bold text-sm italic text-emerald-200">th day</span>
            </div>
            <div className="px-5 py-1.5 rounded-full border-2 border-emerald-400/80 bg-black/90 mt-3">
              <span className="text-[9px] font-bold tracking-[0.2em] uppercase text-emerald-300">To reach 2027</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (card.special === 'diwali') {
    return (
      <div className="relative pt-4 w-full flex justify-center">
        <div className="absolute top-1 left-[15%] w-12 h-4 rounded-t-lg border-t-2 border-l-2 border-r-2 border-neutral-300 bg-neutral-900 z-10" />
        <div className="absolute top-1 right-[15%] w-12 h-4 rounded-t-lg border-t-2 border-l-2 border-r-2 border-neutral-300 bg-neutral-900 z-10" />
        <div className="relative w-[85vw] max-w-[340px] aspect-[3/4] max-h-[450px] rounded-3xl border-2 border-neutral-300 overflow-hidden flex flex-col items-center justify-between bg-neutral-900 shadow-[0_18px_42px_rgba(0,0,0,0.45)] z-20">
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'radial-gradient(circle at 25% 32%, rgba(251,191,36,0.42) 0%, transparent 32%), radial-gradient(circle at 78% 28%, rgba(249,115,22,0.42) 0%, transparent 30%), radial-gradient(circle at 52% 62%, rgba(234,179,8,0.26) 0%, transparent 45%)',
            }}
          />
          <div className="pt-6 px-6 z-10">
            <h2 className="text-lg font-black tracking-widest uppercase text-neutral-100">{card.dateText}</h2>
          </div>
          <div className="flex flex-col items-center z-10 mt-[-16px]">
            <h3 className="font-black text-4xl tracking-widest uppercase text-center leading-tight text-transparent bg-clip-text bg-gradient-to-r from-yellow-300 via-yellow-400 to-orange-400">
              Happy<br />Diwali
            </h3>
            <span className="mt-2 font-bold text-[10px] tracking-[0.2em] uppercase text-yellow-300">
              To you &amp; your family
            </span>
          </div>
          <div className="pb-6 flex flex-col items-center z-10">
            <div className="flex items-baseline gap-1">
              <span className="text-5xl font-black leading-none tracking-tighter text-neutral-100">{card.displayCount}</span>
              <span className="font-bold text-sm italic text-neutral-400">th day</span>
            </div>
            <div className="px-5 py-1.5 rounded-full border-2 border-neutral-300 bg-neutral-900 mt-3">
              <span className="text-[9px] font-bold tracking-[0.2em] uppercase text-neutral-200">To reach 2027</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (card.special === 'vijayadashami') {
    const bg = isDarkMode ? 'bg-[#181818] border-amber-800/70' : 'bg-[#e6decc] border-amber-800/40';
    const txt = isDarkMode ? 'text-amber-100' : 'text-[#3d2e1e]';
    const sub = isDarkMode ? 'text-amber-300/80' : 'text-[#7d654c]';
    return (
      <div className="relative pt-4 w-full flex justify-center">
        <div className={`absolute top-1 left-[15%] w-12 h-4 rounded-t-lg border-t-2 border-l-2 border-r-2 z-10 ${bg}`} />
        <div className={`absolute top-1 right-[15%] w-12 h-4 rounded-t-lg border-t-2 border-l-2 border-r-2 z-10 ${bg}`} />
        <div className={`relative w-[85vw] max-w-[340px] aspect-[3/4] max-h-[450px] rounded-3xl border-2 overflow-hidden flex flex-col items-center justify-between p-6 z-20 ${bg} shadow-[0_18px_40px_rgba(0,0,0,0.3)]`}>
          <h2 className={`text-lg font-black tracking-widest uppercase pt-2 ${txt}`}>{card.dateText}</h2>
          <div className="flex flex-col items-center text-center">
            <span className={`text-[10px] font-bold tracking-[0.25em] uppercase ${sub} mb-1`}>Vijayadashami</span>
            <span className="text-3xl font-black tracking-wide text-amber-500 leading-tight">Happy<br />Vijayadashami</span>
          </div>
          <div className="pb-1 flex flex-col items-center">
            <div className="flex items-baseline gap-1">
              <span className={`text-5xl font-black leading-none tracking-tighter ${txt}`}>{card.displayCount}</span>
              <span className={`font-bold text-sm italic ${sub}`}>th day</span>
            </div>
            <div className={`px-5 py-1.5 rounded-full border-2 mt-3 ${bg}`}>
              <span className={`text-[9px] font-bold tracking-[0.2em] uppercase ${txt}`}>To reach 2027</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (card.special === 'ayudhapooja') {
    const bg = isDarkMode ? 'bg-[#0f0f0f] border-amber-800/70' : 'bg-[#e4dbce] border-amber-800/40';
    const txt = isDarkMode ? 'text-amber-100' : 'text-[#3d2e1e]';
    const sub = isDarkMode ? 'text-amber-300/80' : 'text-[#7d654c]';
    const poojaImg = isDarkMode ? '/Image and Audio/Pooja Dark mode.png' : '/Image and Audio/Pooja.png';
    return (
      <div className="relative pt-4 w-full flex justify-center">
        <div className={`absolute top-1 left-[15%] w-12 h-4 rounded-t-lg border-t-2 border-l-2 border-r-2 z-10 ${bg}`} />
        <div className={`absolute top-1 right-[15%] w-12 h-4 rounded-t-lg border-t-2 border-l-2 border-r-2 z-10 ${bg}`} />
        <div className={`relative w-[85vw] max-w-[340px] aspect-[3/4] max-h-[450px] rounded-3xl border-2 overflow-hidden flex flex-col items-center justify-between p-5 z-20 ${bg} shadow-[0_18px_40px_rgba(0,0,0,0.3)]`}>
          <h2 className={`text-lg font-black tracking-widest uppercase pt-2 ${txt}`}>{card.dateText}</h2>
          <div className="flex-1 flex flex-col items-center justify-center w-full overflow-hidden my-2">
            <img src={poojaImg} alt="" className="w-[74%] max-h-[210px] object-contain rounded-xl" />
            <span className="mt-2 text-xs font-black tracking-[0.2em] uppercase text-amber-500">Ayudha Pooja</span>
          </div>
          <div className="pb-1 flex flex-col items-center">
            <div className="flex items-baseline gap-1">
              <span className={`text-5xl font-black leading-none tracking-tighter ${txt}`}>{card.displayCount}</span>
              <span className={`font-bold text-sm italic ${sub}`}>th day</span>
            </div>
            <div className={`px-5 py-1.5 rounded-full border-2 mt-2 ${bg}`}>
              <span className={`text-[9px] font-bold tracking-[0.2em] uppercase ${txt}`}>To reach 2027</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (card.special === 'birthday') {
    const cls = isDarkMode ? 'bg-neutral-900 border-neutral-300 text-neutral-100' : 'bg-white border-neutral-800 text-neutral-800';
    return (
      <div className="relative pt-4 w-full flex justify-center">
        <div className={`absolute top-1 left-[15%] w-12 h-4 rounded-t-lg border-t-2 border-l-2 border-r-2 z-10 ${cls}`} />
        <div className={`absolute top-1 right-[15%] w-12 h-4 rounded-t-lg border-t-2 border-l-2 border-r-2 z-10 ${cls}`} />
        <div className={`relative w-[85vw] max-w-[340px] aspect-[3/4] max-h-[450px] rounded-3xl border-2 flex flex-col items-center justify-between p-6 shadow-[0_18px_40px_rgba(0,0,0,0.28)] z-20 ${cls}`}>
          <div className="flex flex-col items-center pt-1">
            <h2 className="text-lg font-black tracking-widest uppercase">{card.dateText}</h2>
            <span className="text-amber-500 font-bold text-xs tracking-wider mt-1">Hey, It&apos;s My Birthday!</span>
          </div>
          <img src="/sughanthan_gold_transparent.png" alt="" className="w-[72%] h-auto max-h-[190px] object-contain" />
          <div className="pb-1 flex flex-col items-center">
            <div className="flex items-baseline gap-1">
              <span className="text-5xl font-black leading-none tracking-tighter">{card.displayCount}</span>
              <span className="font-bold text-sm italic opacity-70">th day</span>
            </div>
            <div className={`px-5 py-1.5 rounded-full border-2 mt-3 ${cls}`}>
              <span className="text-[9px] font-bold tracking-[0.2em] uppercase">To reach 2027</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (card.special === 'gandhi') {
    const cls = isDarkMode ? 'bg-neutral-900 border-neutral-300 text-neutral-100' : 'bg-white border-neutral-800 text-neutral-800';
    return (
      <div className="relative pt-4 w-full flex justify-center">
        <div className={`absolute top-1 left-[15%] w-12 h-4 rounded-t-lg border-t-2 border-l-2 border-r-2 z-10 ${cls}`} />
        <div className={`absolute top-1 right-[15%] w-12 h-4 rounded-t-lg border-t-2 border-l-2 border-r-2 z-10 ${cls}`} />
        <div className={`relative w-[85vw] max-w-[340px] aspect-[3/4] max-h-[450px] rounded-3xl border-2 flex flex-col items-center justify-between p-6 shadow-[0_18px_40px_rgba(0,0,0,0.28)] z-20 ${cls}`}>
          <div className="flex flex-col items-center pt-1">
            <h2 className="text-lg font-black tracking-widest uppercase">{card.dateText}</h2>
            <span className="text-[#f7d13d] font-black text-xs tracking-widest uppercase mt-1">Happy Gandhi Jayanti</span>
          </div>
          <div className="flex-1 flex items-center justify-center">
            <GandhiPic isDarkMode={isDarkMode} hasKey={true} />
          </div>
          <div className="pb-1 flex flex-col items-center">
            <div className="flex items-baseline gap-1">
              <span className="text-5xl font-black leading-none tracking-tighter">{card.displayCount}</span>
              <span className="font-bold text-sm italic opacity-70">th day</span>
            </div>
            <div className={`px-5 py-1.5 rounded-full border-2 mt-3 ${cls}`}>
              <span className="text-[9px] font-bold tracking-[0.2em] uppercase">To reach 2027</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const numLen = card.displayCount.length;
  const numClass =
    numLen >= 8
      ? 'text-[3.0rem] sm:text-[3.6rem]'
      : numLen >= 6
        ? 'text-[3.8rem] sm:text-[4.6rem]'
        : numLen >= 4
          ? 'text-[5.0rem] sm:text-[6.0rem]'
          : 'text-[7.5rem] sm:text-[9.5rem]';

  // Byte-for-byte identical structure, spacing, anchor positions (top-1 left-[15%] right-[15%] on 400px wrapper),
  // and font sizes as CalendarPage.jsx!
  return (
    <div className="relative pt-4 w-full flex justify-center">
      <div
        style={{ backgroundColor: th.cardBg, borderColor: th.border }}
        className="absolute top-1 left-[15%] w-12 h-4 rounded-t-lg border-t-2 border-l-2 border-r-2 z-10 transition-colors duration-700"
      />
      <div
        style={{ backgroundColor: th.cardBg, borderColor: th.border }}
        className="absolute top-1 right-[15%] w-12 h-4 rounded-t-lg border-t-2 border-l-2 border-r-2 z-10 transition-colors duration-700"
      />
      <div
        style={{
          background: th.cardGradient || th.cardBg,
          borderColor: th.border,
          color: th.text,
          boxShadow: '0 20px 40px -10px rgba(0,0,0,0.1)',
        }}
        className="w-[85vw] max-w-[340px] aspect-[3/4] max-h-[450px] rounded-3xl flex flex-col relative overflow-visible border-2 z-20 transition-colors duration-700"
      >
        <div className="pt-8 sm:pt-10 px-8 flex flex-col items-center w-full z-10 relative">
          <h2 className="text-lg sm:text-xl font-black tracking-widest uppercase">
            {card.dateText}
          </h2>
        </div>

        <div className="flex-1 flex flex-col items-center justify-center relative w-full mt-2 z-10">
          <div className="w-full flex justify-start pl-8 z-20 mb-[-1rem]">
            <span style={{ color: th.sub }} className="font-bold text-xs sm:text-sm tracking-widest uppercase">
              {card.eraId === 'present' ? 'Today' : 'Era'}
            </span>
          </div>
          <h1 className={`${numClass} font-black leading-none tracking-tighter text-center select-none`}>
            {card.displayCount}
          </h1>
          <div className="w-full flex justify-end pr-8 z-20 mt-[-1rem]">
            <span style={{ color: th.sub }} className="font-bold text-lg sm:text-xl italic">
              {card.unit}
            </span>
          </div>
        </div>

        <div className="pb-6 sm:pb-8 flex justify-center w-full relative z-10">
          <div
            style={{ backgroundColor: th.cardBg, borderColor: th.border, color: th.text }}
            className="px-6 py-2 rounded-full border-2 cursor-default select-none"
          >
            <span className="text-[10px] sm:text-xs font-bold tracking-[0.2em] uppercase">
              {card.pill}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function TimeLoopExperience({
  active,
  isDarkMode = true,
  initialStage = 'rewind',
  stageJumpNonce = 0,
  devPlanetJump = null, // null | { idx: 0..5, nonce: number }
}) {
  const [eraId, setEraId] = useState('present');
  const [cards, setCards] = useState(() => [makeNextCard(0, 'present', 0)]);
  const [activeWipe, setActiveWipe] = useState(null);
  const [galaxyCutReady, setGalaxyCutReady] = useState(false);
  const [galaxyTextPhase, setGalaxyTextPhase] = useState('hidden');

  // Stage 1 — Cosmic Nebula Trail Galaxy Navigation State
  const [galaxyInteractive, setGalaxyInteractive] = useState(false);
  const [navStarted, setNavStarted] = useState(false);
  const [activePlanetIdx, setActivePlanetIdx] = useState(0); // Orange -> Green -> Violet -> Yellow Ring -> Red Ring -> Blue
  const [completedCount, setCompletedCount] = useState(0);
  const [planetReady, setPlanetReady] = useState(false);
  const [enteredPlanetIdx, setEnteredPlanetIdx] = useState(null);
  const [rayVisible, setRayVisible] = useState(false);
  const [rayFading, setRayFading] = useState(false);
  const [galaxySize, setGalaxySize] = useState({ width: 0, height: 0 });
  const [planetPoints, setPlanetPoints] = useState([]);

  // Stage 1 — Dec 31 Disturbance (front/back flash + lever DOWN->UP) -> Time Machine Activation -> Sudden Reverse Launch
  const [introPhase, setIntroPhase] = useState('glitch'); // 'glitch' | 'activate' | 'reversing'
  const [tmInFront, setTmInFront] = useState(false); // micro-second front/back glitch swap over Dec 31 card
  const [tmLeverDown, setTmLeverDown] = useState(true); // starts DOWN, snaps UP when Time Machine engages!

  // Stage 1 — Time Machine Full-Scale Entry, Zero-G Feather Drift, 1-by-1 Planet Attraction, Clock Shutdown & Orange Crash
  const [machinePhase, setMachinePhase] = useState('arriving'); // 'arriving' | 'receding' | 'separating' | 'powerless' | 'falling' | 'crashed'
  const [installedCrystals, setInstalledCrystals] = useState({ hex: true, circle: true, tri: true });
  const [chargingCrystal, setChargingCrystal] = useState(null); // null | 'hex' | 'circle' | 'tri'
  const [attractingPlanetId, setAttractingPlanetId] = useState(null); // null | 'saturn' | 'ocean' | 'violet' | 'terracotta'
  const [clocksRunning, setClocksRunning] = useState({ left: true, right: true, outer: true });
  const [machinePower, setMachinePower] = useState('full'); // 'full' | 'weak' | 'critical' | 'off'
  const [machineFlicker, setMachineFlicker] = useState(false);
  const [flyingCrystals, setFlyingCrystals] = useState([]);
  const [orangeEntryFlash, setOrangeEntryFlash] = useState(false);
  const [galaxyShake, setGalaxyShake] = useState(false);
  const [fallArc, setFallArc] = useState({
    x: [-14, -54, -108, -148, -165],
    y: [52, 86, 150, 236, 308],
    scale: [0.51, 0.43, 0.30, 0.16, 0.06],
    rotate: [-9.5, -16, -24, -30, -34],
    rotateY: [-7, -10, -13, -16, -18],
  });
  const [tmScales, setTmScales] = useState(() => {
    const w = typeof window !== 'undefined' ? window.innerWidth : 390;
    return {
      backdrop: w >= 768 ? 1.72 : w >= 640 ? 1.62 : 1.46,
      galaxy: w >= 640 ? 0.68 : 0.58,
      driftY: Math.round((typeof window !== 'undefined' ? window.innerHeight : 844) * 0.04),
    };
  });
  const tmScalesRef = useRef(tmScales);

  useEffect(() => {
    const updateScales = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const next = {
        backdrop: w >= 768 ? 1.72 : w >= 640 ? 1.62 : 1.46,
        galaxy: w >= 640 ? 0.68 : 0.58,
        driftY: Math.round(h * 0.04),
      };
      tmScalesRef.current = next;
      setTmScales(next);
    };
    updateScales();
    window.addEventListener('resize', updateScales);
    return () => window.removeEventListener('resize', updateScales);
  }, []);

  const galaxyBoxRef = useRef(null);
  const planetRefs = useRef([]);
  const planetPointsRef = useRef([]);
  const galaxySizeRef = useRef({ width: 0, height: 0 });
  const rayArrivalTimerRef = useRef(null);
  const rayFadeTimerRef = useRef(null);
  const crashTimersRef = useRef([]);

  const audioCtxRef = useRef(null);
  const eraIdRef = useRef('present');
  const cardIdxRef = useRef(0);
  const eraTickRef = useRef(0);
  const deckStopRef = useRef(false);
  const deckTimerRef = useRef(null);

  const stars = useMemo(() => {
    const rng = createRng(20271231);
    const palette = ['#ffffff', '#e0f2fe', '#fef3c7', '#fde68a', '#ddd6fe', '#ffffff', '#ffffff'];
    const list = [];

    for (let i = 0; i < 115; i++) {
      const r = rng();
      const size = r > 0.94 ? 3.0 : r > 0.78 ? 2.1 : r > 0.45 ? 1.4 : 0.9;
      list.push({
        id: `sky-${i}`,
        left: `${(rng() * 100).toFixed(2)}%`,
        top: `${(rng() * 100).toFixed(2)}%`,
        size,
        color: palette[Math.floor(rng() * palette.length)],
        dur: 2.2 + rng() * 4.2,
        delay: rng() * 4.0,
        minOp: 0.18 + rng() * 0.25,
        maxOp: 0.7 + rng() * 0.3,
      });
    }

    for (let i = 0; i < 65; i++) {
      const u = rng();
      const spread = (rng() + rng() + rng() - 1.5) * 18;
      const x = u * 110 - 5 + spread * 0.5;
      const y = 18 + u * 62 + spread;
      if (x < 0 || x > 100 || y < 0 || y > 100) continue;
      list.push({
        id: `mw-${i}`,
        left: `${x.toFixed(2)}%`,
        top: `${y.toFixed(2)}%`,
        size: rng() > 0.8 ? 1.8 : 0.95,
        color: rng() > 0.45 ? '#fffbeb' : '#e0f2fe',
        dur: 3.0 + rng() * 3.5,
        delay: rng() * 3.5,
        minOp: 0.25,
        maxOp: 0.95,
      });
    }

    return list;
  }, []);

  useEffect(() => {
    PRELOAD_IMAGES.forEach((src) => {
      const img = new Image();
      img.decoding = 'async';
      img.src = encodeURI(src);
      if (img.decode) img.decode().catch(() => {});
    });
  }, []);

  const playTransitionWhoosh = (dur = 1.8) => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtxRef.current) audioCtxRef.current = new AudioCtx();
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});

      const now = ctx.currentTime;
      const bufSize = Math.floor(ctx.sampleRate * dur);
      const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource();
      src.buffer = buf;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(160, now);
      filter.frequency.exponentialRampToValueAtTime(640, now + dur * 0.48);
      filter.frequency.exponentialRampToValueAtTime(140, now + dur);
      filter.Q.setValueAtTime(1.5, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.085, now + dur * 0.42);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
    } catch (_) {}
  };

  const playCosmicChime = (freq = 330, dur = 1.1, vol = 0.045) => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtxRef.current) audioCtxRef.current = new AudioCtx();
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.05);
    } catch (_) {}
  };

  // Delicate crystalline pull sweep when each crystal detaches toward its planet
  const playCrystalDetach = (startFreq = 520) => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtxRef.current) audioCtxRef.current = new AudioCtx();
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(startFreq, now);
      osc.frequency.exponentialRampToValueAtTime(startFreq * 1.45, now + 0.25);
      osc.frequency.exponentialRampToValueAtTime(startFreq * 0.72, now + 0.95);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.045, now + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.98);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 1.0);
    } catch (_) {}
  };

  // Soft descending power-loss hum after the 3rd crystal leaves the machine
  const playPowerDownHum = () => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtxRef.current) audioCtxRef.current = new AudioCtx();
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(165, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 1.15);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(320, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.055, now + 0.12);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.18);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 1.2);
    } catch (_) {}
  };

  // Brief subtle reality-disturbance crackle when Dec 31 is first tapped
  const playGlitchDisturbance = () => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtxRef.current) audioCtxRef.current = new AudioCtx();
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      const now = ctx.currentTime;

      const dur = 0.28;
      const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) * (i % 900 < 220 ? 1 : 0.25);
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1150, now);
      filter.frequency.exponentialRampToValueAtTime(340, now + dur);
      filter.Q.setValueAtTime(2.2, now);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.065, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      src.connect(filter);
      filter.connect(g);
      g.connect(ctx.destination);
      src.start(now);

      const osc = ctx.createOscillator();
      const og = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(145, now);
      osc.frequency.exponentialRampToValueAtTime(52, now + 0.22);
      og.gain.setValueAtTime(0.0001, now);
      og.gain.linearRampToValueAtTime(0.04, now + 0.02);
      og.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
      osc.connect(og);
      og.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.27);
    } catch (_) {}
  };

  // Warm rising ignition hum when the Time Machine activates behind Dec 31
  const playMachineActivate = () => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtxRef.current) audioCtxRef.current = new AudioCtx();
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(74, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.85);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(420, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.06, now + 0.25);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 1.05);
      osc.connect(filter);
      filter.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 1.08);
    } catch (_) {}
  };

  // Very mild, deep, mysterious cinematic "thump" when the machine lands on the Orange planet
  const playLandingThump = () => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtxRef.current) audioCtxRef.current = new AudioCtx();
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(112, now);
      osc.frequency.exponentialRampToValueAtTime(36, now + 0.42);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(165, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.15, now + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.52);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.55);
    } catch (_) {}
  };

  const clearCrashTimers = () => {
    crashTimersRef.current.forEach(clearTimeout);
    crashTimersRef.current = [];
  };

  // Gentle single-arc zero-G pull from a crystal slot toward its attracting planet's distant direction.
  // NO straight lines, NO dotted/dashed beams, NO zigzags, NO dramatic spinning, NO landing markers!
  const buildCrystalFlight = (id, targetId, slotOffsetY, gentleRotDeg, color, glow, curveOffsetX = 0, curveOffsetY = 0) => {
    const box = galaxyBoxRef.current;
    const br = box ? box.getBoundingClientRect() : null;
    const w = galaxySizeRef.current.width || br?.width || window.innerWidth || 390;
    const h = galaxySizeRef.current.height || br?.height || window.innerHeight || 844;
    const gScale = tmScalesRef.current.galaxy || 0.58;
    const cx = w * 0.5;
    const cy = h * 0.5 + (tmScalesRef.current.driftY || 0) + 6;
    const sx = cx;
    const sy = cy + slotOffsetY * gScale;

    const fallbacks = {
      saturn: { x: w * 0.78, y: h * 0.21 },
      ocean: { x: w * 0.80, y: h * 0.78 },
      violet: { x: w * 0.16, y: h * 0.40 },
    };
    const tIdx = getPlanetOrderIdx(targetId);
    const pt = planetPointsRef.current[tIdx] || fallbacks[targetId] || { x: w * 0.5, y: h * 0.2 };

    // Stop naturally just short of the distant planet silhouette as it shrinks into tiny space dust
    const ex = sx + (pt.x - sx) * 0.90;
    const ey = sy + (pt.y - sy) * 0.90;
    const ctrlX = (sx + ex) * 0.5 + curveOffsetX * w;
    const ctrlY = (sy + ey) * 0.5 + curveOffsetY * h;

    const pathX = [];
    const pathY = [];
    const rotArr = [];
    for (let i = 0; i <= 8; i++) {
      const t = i / 8;
      const u = 1 - t;
      pathX.push(u * u * sx + 2 * u * t * ctrlX + t * t * ex);
      pathY.push(u * u * sy + 2 * u * t * ctrlY + t * t * ey);
      rotArr.push(gentleRotDeg * t);
    }

    return { id, pathX, pathY, rotArr, color, glow };
  };

  // Full Automatic Stage 1 Galaxy Sequence (ZERO taps required!):
  // Foreground Time Machine (in front of all 6 planets) floats backward like a feather ->
  // 1 planet glows -> its crystal glows & drifts out into distance -> 1 clock coasts to stop -> natural pause ->
  // repeat for all 3 crystals -> ALL clocks dead stop & power fades -> Orange pulls it down sideways ->
  // mild deep "thump" -> Orange planet ONLY clickable!
  const startCrashSequence = (delayOffsetMs = 0) => {
    clearCrashTimers();
    const q = (ms, fn) => {
      crashTimersRef.current.push(setTimeout(fn, ms + delayOffsetMs));
    };

    setMachinePhase('arriving');
    setInstalledCrystals({ hex: true, circle: true, tri: true });
    setChargingCrystal(null);
    setAttractingPlanetId(null);
    setClocksRunning({ left: true, right: true, outer: true });
    setMachinePower('full');
    setMachineFlicker(false);
    setFlyingCrystals([]);
    setOrangeEntryFlash(false);
    setGalaxyShake(false);

    // 1. Gentle weightless feather-like drift backward, slightly downward & sideways (from FULL Dec 31 scale!)
    q(500, () => {
      measurePlanets();
      setMachinePhase('receding');
    });

    // 2. Slow continuous drift while planets individually pull crystals out one after another
    q(4450, () => {
      measurePlanets();
      setMachinePhase('separating');
    });

    // --- CRYSTAL 1: Golden Saturn glows -> Hexagon crystal glows & drifts away -> Left Clock stops ---
    q(4750, () => {
      measurePlanets();
      setAttractingPlanetId('saturn');
    });
    q(5400, () => {
      setChargingCrystal('hex');
      playCosmicChime(293.66, 0.9, 0.028);
    });
    q(6100, () => {
      measurePlanets();
      const fl = buildCrystalFlight('hex', 'saturn', -68, 24, '#fbbf24', 'rgba(251,191,36,0.72)', -0.05, -0.05);
      setInstalledCrystals((p) => ({ ...p, hex: false }));
      setChargingCrystal(null);
      setClocksRunning((c) => ({ ...c, left: false }));
      setMachinePower('weak');
      setFlyingCrystals((prev) => [...prev, fl]);
      playCrystalDetach(523.25);
    });
    q(7550, () => {
      setAttractingPlanetId(null);
    });

    // --- NATURAL PAUSE, THEN CRYSTAL 2: Emerald Ocean glows -> Circle crystal glows & drifts away -> Right Clock stops ---
    q(8250, () => {
      measurePlanets();
      setAttractingPlanetId('ocean');
    });
    q(8900, () => {
      setChargingCrystal('circle');
      playCosmicChime(261.63, 0.9, 0.028);
    });
    q(9600, () => {
      measurePlanets();
      const fl = buildCrystalFlight('circle', 'ocean', 2, -20, '#2dd4bf', 'rgba(45,212,191,0.72)', 0.05, 0.04);
      setInstalledCrystals((p) => ({ ...p, circle: false }));
      setChargingCrystal(null);
      setClocksRunning((c) => ({ ...c, right: false }));
      setMachinePower('critical');
      setMachineFlicker(true);
      setFlyingCrystals((prev) => [...prev, fl]);
      playCrystalDetach(440);
      q(9780, () => setMachineFlicker(false));
    });
    q(11050, () => {
      setAttractingPlanetId(null);
    });

    // --- NATURAL PAUSE, THEN CRYSTAL 3: Amethyst Violet glows -> Triangle crystal glows & drifts away -> ALL remaining clocks stop ---
    q(11750, () => {
      measurePlanets();
      setAttractingPlanetId('violet');
    });
    q(12400, () => {
      setChargingCrystal('tri');
      playCosmicChime(220.0, 0.9, 0.028);
    });
    q(13100, () => {
      measurePlanets();
      const fl = buildCrystalFlight('tri', 'violet', 72, 26, '#c084fc', 'rgba(192,132,252,0.74)', -0.04, 0.05);
      setInstalledCrystals({ hex: false, circle: false, tri: false });
      setChargingCrystal(null);
      setClocksRunning({ left: false, right: false, outer: false });
      setMachineFlicker(true);
      setFlyingCrystals((prev) => [...prev, fl]);
      playCrystalDetach(392);
      q(13300, () => setMachineFlicker(false));
    });
    q(14550, () => {
      setAttractingPlanetId(null);
    });

    // 3. Complete progressive shutdown — all clocks dead stopped, core/tubes dull, gentle zero-G inertia drift
    q(14900, () => {
      setMachinePhase('powerless');
      setMachinePower('off');
      setMachineFlicker(true);
      playPowerDownHum();
      q(15090, () => setMachineFlicker(false));
      q(15270, () => setMachineFlicker(true));
      q(15420, () => setMachineFlicker(false));
      setFlyingCrystals([]);
    });

    // 4. Orange / Terracotta planet's gravity softly awakens right before pulling the powerless machine down
    q(16150, () => {
      measurePlanets();
      setAttractingPlanetId('terracotta');
    });

    // 5. Natural curved gravitational descent into the Orange planet (sideways & downward angle)
    q(16900, () => {
      measurePlanets();
      const box = galaxyBoxRef.current;
      const br = box ? box.getBoundingClientRect() : null;
      const w = galaxySizeRef.current.width || br?.width || window.innerWidth || 390;
      const h = galaxySizeRef.current.height || br?.height || window.innerHeight || 844;
      const driftY = tmScalesRef.current.driftY || 0;
      const gScale = tmScalesRef.current.galaxy || 0.58;
      const cx = w * 0.5;
      const cy = h * 0.5;
      const orangeIdx = getPlanetOrderIdx('terracotta');
      const orangePt = planetPointsRef.current[orangeIdx] || { x: w * 0.08, y: h * 0.94 };
      const sx = -14;
      const sy = driftY + 28;
      const tx = orangePt.x - cx;
      const ty = orangePt.y - cy;

      const ctrlX = sx + (tx - sx) * 0.62 - 22;
      const ctrlY = sy + (ty - sy) * 0.34;
      const sampleQuad = (t) => {
        const u = 1 - t;
        return {
          x: u * u * sx + 2 * u * t * ctrlX + t * t * tx,
          y: u * u * sy + 2 * u * t * ctrlY + t * t * ty,
        };
      };
      const p1 = sampleQuad(0.25);
      const p2 = sampleQuad(0.55);
      const p3 = sampleQuad(0.82);

      setFallArc({
        x: [sx, p1.x, p2.x, p3.x, tx],
        y: [sy, p1.y, p2.y, p3.y, ty],
        scale: [gScale * 0.88, gScale * 0.74, gScale * 0.52, gScale * 0.28, 0.06],
        rotate: [-9.5, -15, -22, -29, -34],
        rotateY: [-7, -10, -13, -16, -18],
      });
      setMachinePhase('falling');
      playTransitionWhoosh(2.0);
    });

    // 6. Mild warm atmospheric entry haze (NO fire/explosion!)
    q(18650, () => {
      setOrangeEntryFlash(true);
    });

    // 7. Landing — ONE mild deep cinematic "thump" + tiny vibration -> Orange planet ONLY clickable!
    q(19750, () => {
      setMachinePhase('crashed');
      setOrangeEntryFlash(false);
      setAttractingPlanetId(null);
      setFlyingCrystals([]);
      playLandingThump();
      setGalaxyShake(true);
      if (navigator.vibrate) navigator.vibrate([22]);
      setNavStarted(true);
      setActivePlanetIdx(0);
      setCompletedCount(0);
      setPlanetReady(true);
      setGalaxyInteractive(true);
      q(20050, () => setGalaxyShake(false));
    });
  };

  // Measure live unscaled planet centers inside the galaxy container
  const measurePlanets = () => {
    const box = galaxyBoxRef.current;
    if (!box) return;
    const br = box.getBoundingClientRect();
    if (!br.width || !br.height) return;
    // Also read camera div's current live scale so coordinates stay accurate even at progressive zoom > 1!
    const camEl = box.firstElementChild;
    let curScale = 1;
    let camCenterX = br.left + br.width * 0.5;
    let camCenterY = br.top + br.height * 0.5;
    if (camEl) {
      const cr = camEl.getBoundingClientRect();
      if (cr.width > 0) curScale = cr.width / br.width;
      camCenterX = cr.left + cr.width * 0.5;
      camCenterY = cr.top + cr.height * 0.5;
    }
    const pts = PLANET_ORDER.map((_, idx) => {
      const el = planetRefs.current[idx];
      if (!el) return null;
      const r = el.getBoundingClientRect();
      const sx = r.left + r.width * 0.5;
      const sy = r.top + r.height * 0.5;
      const cx = (sx - camCenterX) / curScale + br.width * 0.5;
      const cy = (sy - camCenterY) / curScale + br.height * 0.5;
      return {
        x: Math.max(26, Math.min(br.width - 26, cx)),
        y: Math.max(26, Math.min(br.height - 26, cy)),
      };
    });
    if (pts.every(Boolean)) {
      const sz = { width: br.width, height: br.height };
      galaxySizeRef.current = sz;
      planetPointsRef.current = pts;
      setGalaxySize(sz);
      setPlanetPoints(pts);
    }
  };

  // Keep live energy ray anchored cleanly to slowly drifting planets while camera is idle at scale 1
  useEffect(() => {
    if (!galaxyCutReady || enteredPlanetIdx !== null) return;
    let id = null;
    const isFirstMount = completedCount === 0 && !navStarted;
    const delay = isFirstMount ? 50 : 1200; // Wait for zoom-out transition to settle before re-measuring
    const starter = setTimeout(() => {
      measurePlanets();
      id = setInterval(measurePlanets, 260);
    }, delay);
    const onResize = () => measurePlanets();
    window.addEventListener('resize', onResize);
    return () => {
      clearTimeout(starter);
      if (id) clearInterval(id);
      window.removeEventListener('resize', onResize);
    };
  }, [galaxyCutReady, enteredPlanetIdx, completedCount, navStarted]);

  useEffect(() => {
    if (!active) return;

    const clearRayTimers = () => {
      if (rayArrivalTimerRef.current) { clearTimeout(rayArrivalTimerRef.current); rayArrivalTimerRef.current = null; }
      if (rayFadeTimerRef.current) { clearTimeout(rayFadeTimerRef.current); rayFadeTimerRef.current = null; }
    };
    clearRayTimers();
    clearCrashTimers();

    // Shift + N Direct Galaxy jump: start at FULL Dec 31 scale & run entire automatic arc!
    if (initialStage === 'galaxy') {
      deckStopRef.current = true;
      if (deckTimerRef.current) { clearTimeout(deckTimerRef.current); deckTimerRef.current = null; }
      setActiveWipe(null);
      setEraId('cosmos');
      setGalaxyCutReady(true);
      setGalaxyTextPhase('in');
      setGalaxyInteractive(false);
      setNavStarted(false);
      setActivePlanetIdx(0);
      setCompletedCount(0);
      setPlanetReady(false);
      setEnteredPlanetIdx(null);
      setRayVisible(false);
      setRayFading(false);
      setIntroPhase('reversing');
      setTmInFront(false);
      setTmLeverDown(false);
      const t = setTimeout(() => {
        measurePlanets();
        startCrashSequence(0);
      }, 60);
      const tTextOut = setTimeout(() => setGalaxyTextPhase('out'), 3000);
      const tTextDone = setTimeout(() => setGalaxyTextPhase('done'), 4800);
      return () => {
        clearTimeout(t);
        clearTimeout(tTextOut);
        clearTimeout(tTextDone);
        clearRayTimers();
        clearCrashTimers();
      };
    }

    eraIdRef.current = 'present';
    cardIdxRef.current = 0;
    eraTickRef.current = 0;
    deckStopRef.current = false;
    setEraId('present');
    setCards([makeNextCard(0, 'present', 0)]);
    setActiveWipe(null);
    setGalaxyCutReady(false);
    setGalaxyTextPhase('hidden');
    setGalaxyInteractive(false);
    setNavStarted(false);
    setActivePlanetIdx(0);
    setCompletedCount(0);
    setPlanetReady(false);
    setEnteredPlanetIdx(null);
    setRayVisible(false);
    setRayFading(false);
    setIntroPhase('glitch');
    setTmInFront(false);
    setTmLeverDown(true); // Lever starts DOWN initially
    setMachinePhase('arriving');
    setInstalledCrystals({ hex: true, circle: true, tri: true });
    setChargingCrystal(null);
    setAttractingPlanetId(null);
    setClocksRunning({ left: true, right: true, outer: true });
    setMachinePower('full');
    setMachineFlicker(false);
    setFlyingCrystals([]);
    setOrangeEntryFlash(false);
    setGalaxyShake(false);

    let cancelled = false;
    const timers = [];
    const schedule = (ms, fn) => {
      const t = setTimeout(() => {
        if (!cancelled) fn();
      }, ms);
      timers.push(t);
    };

    // Beat 1 (0ms -> 990ms): Micro-second front <-> behind Z-glitch over Dec 31 + red lever snaps DOWN -> UP!
    playGlitchDisturbance();
    if (navigator.vibrate) navigator.vibrate([16, 26, 14]);
    schedule(140, () => setTmInFront(true));
    schedule(250, () => setTmInFront(false));
    schedule(370, () => setTmInFront(true));
    schedule(470, () => setTmInFront(false));
    schedule(590, () => {
      setTmInFront(true);
      setTmLeverDown(false); // Red lever springs UP right in front of the user!
      if (navigator.vibrate) navigator.vibrate([22]);
    });
    schedule(780, () => setTmInFront(false));
    schedule(890, () => setTmInFront(true));

    // Beat 2 (990ms -> 1750ms): Locks permanently BEHIND card & surges awake!
    schedule(990, () => {
      setTmInFront(false);
      setIntroPhase('activate');
      playMachineActivate();
      if (navigator.vibrate) navigator.vibrate([26]);
    });

    // Progressive accelerating recursive deck spawner:
    // Dec 30 drops snappy & crisp right as activation finishes (<2s!), then accelerates smoothly!
    const LAUNCH_DELAY_MS = 1750;
    const spawnNextCard = (firstImmediate = false) => {
      if (cancelled || deckStopRef.current) return;
      const nextIdx = cardIdxRef.current + 1;
      const delay = firstImmediate ? 60 : getCardDelayMs(nextIdx, eraIdRef.current);
      deckTimerRef.current = setTimeout(() => {
        if (cancelled || deckStopRef.current) return;
        cardIdxRef.current = nextIdx;
        eraTickRef.current += 1;
        const next = makeNextCard(nextIdx, eraIdRef.current, eraTickRef.current);
        setCards((prev) => [...prev.slice(-8), next]);
        spawnNextCard(false);
      }, delay);
    };

    // Beat 3 (1880ms): Sudden snappy reverse-time launch!
    schedule(LAUNCH_DELAY_MS, () => {
      setIntroPhase('reversing');
      playTransitionWhoosh(1.0);
      spawnNextCard(true);
    });

    WIPE_SCHEDULE.forEach((wipe) => {
      schedule(LAUNCH_DELAY_MS + wipe.startMs, () => {
        setActiveWipe(wipe);
        playTransitionWhoosh(wipe.isFinal ? 2.4 : 1.75);

        const midpointMs = Math.round(wipe.durMs * 0.49);

        if (wipe.isFinal) {
          schedule(midpointMs, () => {
            deckStopRef.current = true;
            if (deckTimerRef.current) {
              clearTimeout(deckTimerRef.current);
              deckTimerRef.current = null;
            }
            setGalaxyCutReady(true);
            setEraId('cosmos');
            setMachinePhase('arriving');
            setInstalledCrystals({ hex: true, circle: true, tri: true });
            setMachinePower('full');
          });
          // Automatically begin receding, crystal separation, power loss & Orange fall the instant Galaxy opens!
          schedule(wipe.durMs + 80, () => {
            measurePlanets();
            startCrashSequence(0);
          });
          schedule(wipe.durMs + 600, () => setGalaxyTextPhase('in'));
          schedule(wipe.durMs + 3800, () => setGalaxyTextPhase('out'));
          schedule(wipe.durMs + 5650, () => setGalaxyTextPhase('done'));
        } else {
          schedule(midpointMs, () => {
            eraIdRef.current = wipe.id;
            eraTickRef.current = 0;
            setEraId(wipe.id);
          });
        }

        schedule(wipe.durMs + 80, () => {
          setActiveWipe((cur) => (cur?.id === wipe.id ? null : cur));
        });
      });
    });

    return () => {
      cancelled = true;
      deckStopRef.current = true;
      timers.forEach(clearTimeout);
      if (deckTimerRef.current) {
        clearTimeout(deckTimerRef.current);
        deckTimerRef.current = null;
      }
      if (rayArrivalTimerRef.current) {
        clearTimeout(rayArrivalTimerRef.current);
        rayArrivalTimerRef.current = null;
      }
      if (rayFadeTimerRef.current) {
        clearTimeout(rayFadeTimerRef.current);
        rayFadeTimerRef.current = null;
      }
      clearCrashTimers();
    };
  }, [active, initialStage, stageJumpNonce]);

  // Dev Toolbox (Shift + N) 1-click jump straight to any planet's crashed/glow state
  useEffect(() => {
    if (!active || !devPlanetJump) return;
    if (rayArrivalTimerRef.current) { clearTimeout(rayArrivalTimerRef.current); rayArrivalTimerRef.current = null; }
    if (rayFadeTimerRef.current) { clearTimeout(rayFadeTimerRef.current); rayFadeTimerRef.current = null; }
    clearCrashTimers();
    const targetIdx = Math.max(0, Math.min(PLANET_ORDER.length - 1, devPlanetJump.idx));
    deckStopRef.current = true;
    setActiveWipe(null);
    setEraId('cosmos');
    setGalaxyCutReady(true);
    setGalaxyTextPhase('done');
    setMachinePhase('crashed');
    setInstalledCrystals({ hex: false, circle: false, tri: false });
    setChargingCrystal(null);
    setAttractingPlanetId(null);
    setClocksRunning({ left: false, right: false, outer: false });
    setMachinePower('off');
    setFlyingCrystals([]);
    setOrangeEntryFlash(false);
    setGalaxyInteractive(true);
    setNavStarted(true);
    setEnteredPlanetIdx(null);
    setCompletedCount(targetIdx);
    setActivePlanetIdx(targetIdx);
    setPlanetReady(true);
    setRayVisible(false);
    setRayFading(false);
    const t = setTimeout(measurePlanets, 100);
    return () => clearTimeout(t);
  }, [active, devPlanetJump]);

  // Stage 1 Handlers
  const handleGalaxyFirstTap = () => {
    if (machinePhase !== 'crashed' || !galaxyInteractive || navStarted || enteredPlanetIdx !== null) return;
    measurePlanets();
    setNavStarted(true);
    setActivePlanetIdx(0);
    setPlanetReady(true);
    setRayVisible(false);
    setRayFading(false);
    if (navigator.vibrate) navigator.vibrate(18);
    playCosmicChime(293.66, 1.5, 0.05);
  };

  const handlePlanetTap = (idx, e) => {
    e.stopPropagation();
    // Strict Stage 1 rule: ONLY the currently glowing & ready planet is clickable (Orange after crash!)
    if (machinePhase !== 'crashed' || !galaxyInteractive || !navStarted || !planetReady || enteredPlanetIdx !== null) return;
    if (idx !== activePlanetIdx || idx < completedCount) return;
    measurePlanets();
    if (navigator.vibrate) navigator.vibrate(28);
    playCosmicChime(392 + idx * 45, 1.4, 0.055);
    setEnteredPlanetIdx(idx);
  };

  const handleReturnToGalaxy = (e) => {
    e.stopPropagation();
    const justDoneIdx = enteredPlanetIdx;
    if (justDoneIdx === null) return;

    setEnteredPlanetIdx(null);

    // Stage 1 scope guard: returning from Orange planet keeps it crashed & active without starting Stage 2 puzzles/trails!
    if (justDoneIdx === 0 && completedCount === 0) {
      setActivePlanetIdx(0);
      setPlanetReady(true);
      setRayVisible(false);
      setRayFading(false);
      return;
    }

    const nextCompleted = Math.max(completedCount, justDoneIdx + 1);
    setCompletedCount(nextCompleted);

    if (rayArrivalTimerRef.current) clearTimeout(rayArrivalTimerRef.current);
    if (rayFadeTimerRef.current) clearTimeout(rayFadeTimerRef.current);

    if (nextCompleted < PLANET_ORDER.length) {
      // Show single guiding nebula cloud trail -> next planet, zoom smoothly deeper,
      // ignite next planet on arrival, then FADE OUT the trail cleanly!
      setActivePlanetIdx(nextCompleted);
      setPlanetReady(false);
      setRayVisible(true);
      setRayFading(false);
      playCosmicChime(246.94, 1.8, 0.04);

      rayArrivalTimerRef.current = setTimeout(() => {
        setPlanetReady(true);
        setRayFading(true); // Smoothly fade the nebula trail away now that it guided the user!
        if (navigator.vibrate) navigator.vibrate(15);
        playCosmicChime(440 + nextCompleted * 52, 1.2, 0.045);

        rayFadeTimerRef.current = setTimeout(() => {
          setRayVisible(false);
          setRayFading(false);
        }, 1450);
      }, 2350);
    } else {
      // Returned from Pale Blue Home (all 6 visited)
      setPlanetReady(false);
      setRayVisible(false);
      setRayFading(false);
      playCosmicChime(523.25, 2.2, 0.055);
    }
  };

  // Single temporary guiding nebula cloud trail (fades away cleanly after arrival!)
  const raySegments = useMemo(() => {
    if (!navStarted || !rayVisible || completedCount <= 0 || completedCount >= PLANET_ORDER.length) {
      return [];
    }
    return [
      {
        key: `ray-guide-${completedCount - 1}-${completedCount}`,
        fromIdx: completedCount - 1,
        toIdx: completedCount,
        duration: 2.3,
        fading: rayFading,
      },
    ];
  }, [navStarted, rayVisible, rayFading, completedCount]);

  // Keep ALL 6 planets 100% visible in overview mode (scale: 1)!
  // Only zoom the camera smoothly when the user taps into a specific planet.
  const cameraTarget = useMemo(() => {
    if (enteredPlanetIdx === null || !galaxySize.width || !galaxySize.height || !planetPoints[enteredPlanetIdx]) {
      return { scale: 1, x: 0, y: 0 };
    }
    const p = planetPoints[enteredPlanetIdx];
    const scale = PLANET_ORDER[enteredPlanetIdx].zoomScale;
    const cx = galaxySize.width * 0.5;
    const cy = galaxySize.height * 0.5;
    return {
      scale,
      x: (cx - p.x) * scale,
      y: (cy - p.y) * scale,
    };
  }, [enteredPlanetIdx, galaxySize, planetPoints]);

  if (!active) return null;

  const activeTheme = getThemeColors(eraId, isDarkMode);
  const latestCardIdx = cards.length > 0 ? cards[cards.length - 1].index : 0;
  // Stage 1: Full-screen Time Machine gradually emerges behind the Dec 31 card stack
  // Starts very faint (0.04) and rises steadily toward 0.96 as card reversal accelerates through eras
  const eraProgressMap = {
    present: 0,
    '20c': 0.28,
    renaissance: 0.48,
    ancient: 0.64,
    ice: 0.78,
    dino: 0.89,
    earth: 0.96,
    cosmos: 1,
  };
  const baseCardReveal = Math.min(0.32, Math.max(0, (latestCardIdx - 2) / 34) * 0.32);
  const machineRevealOpacity =
    introPhase === 'glitch'
      ? tmInFront
        ? 0.88
        : 0.36
      : introPhase === 'activate'
        ? 0.78
        : Math.min(0.96, 0.78 + baseCardReveal * 0.25 + (eraProgressMap[eraId] || 0) * 0.18);

  return (
    <motion.div
      initial={false}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      style={{
        perspective: '1300px',
        backgroundColor: galaxyCutReady ? '#010208' : activeTheme.bg,
        transition: galaxyCutReady ? 'none' : 'background-color 0.85s ease-in-out',
      }}
      className="fixed inset-0 z-[400] overflow-hidden select-none touch-none flex items-center justify-center"
    >
      {/* GPU-composited pure CSS star twinkle + subtle crash impact micro-shake */}
      <style>{`
        @keyframes tl-twinkle {
          0%, 100% { opacity: var(--tl-min, 0.25); }
          50% { opacity: var(--tl-max, 0.95); }
        }
        @keyframes tl-impact-shake {
          0% { transform: translate3d(0, 0, 0); }
          22% { transform: translate3d(-2.5px, 2px, 0); }
          48% { transform: translate3d(2.5px, -2px, 0); }
          74% { transform: translate3d(-1.5px, 1px, 0); }
          100% { transform: translate3d(0, 0, 0); }
        }
        @keyframes tl-dec31-disturb {
          0%   { transform: translate3d(0, 0, 0) rotate(0deg); filter: brightness(1); }
          14%  { transform: translate3d(-4px, 1px, 0) rotate(-1.2deg); filter: brightness(1.18) contrast(1.12); }
          28%  { transform: translate3d(5px, -2px, 0) rotate(1.4deg); filter: brightness(0.82) contrast(1.22); }
          44%  { transform: translate3d(-3px, 2px, 0) rotate(-0.8deg); filter: brightness(1.15); }
          60%  { transform: translate3d(3px, -1px, 0) rotate(0.9deg); filter: brightness(0.9); }
          76%  { transform: translate3d(-2px, 0, 0) rotate(-0.4deg); filter: brightness(1.12); }
          100% { transform: translate3d(0, 0, 0) rotate(0deg); filter: brightness(1); }
        }
        @keyframes tl-scan-sweep {
          0%   { transform: translateY(-100%); opacity: 0; }
          20%  { opacity: 0.42; }
          80%  { opacity: 0.28; }
          100% { transform: translateY(100vh); opacity: 0; }
        }
        @keyframes tl-timeline-glitch-loop {
          0%, 82%, 100% { transform: translate3d(0, 0, 0); filter: brightness(1) contrast(1); }
          84% { transform: translate3d(-4px, 1px, 0); filter: brightness(1.22) contrast(1.18); }
          86% { transform: translate3d(4px, -1px, 0); filter: brightness(0.86) contrast(1.24); }
          88% { transform: translate3d(-2px, 0, 0); filter: brightness(1.14) contrast(1.1); }
          90% { transform: translate3d(0, 0, 0); filter: brightness(1) contrast(1); }
          95% { transform: translate3d(2px, -1px, 0); filter: brightness(1.12); }
          97% { transform: translate3d(-1px, 0, 0); filter: brightness(0.94); }
        }
      `}</style>

      {/* Stage 1 Galaxy Scene: exact preserved Milky Way + 6 Planets + Crystal Separation + Fall into Orange */}
      {galaxyCutReady && (
        <div
          ref={galaxyBoxRef}
          onClick={handleGalaxyFirstTap}
          className={`absolute inset-0 overflow-hidden ${galaxyInteractive ? 'pointer-events-auto' : 'pointer-events-none'}`}
          style={{
            contain: 'layout style paint',
            animation: galaxyShake ? 'tl-impact-shake 0.3s ease-out' : undefined,
            background:
              'radial-gradient(ellipse at 52% 48%, rgba(30,27,75,0.65) 0%, rgba(7,10,28,0.96) 55%, #010208 100%)',
          }}
        >
          {/* GPU-Accelerated Camera Zoom Wrapper */}
          <motion.div
            animate={cameraTarget}
            transition={{ duration: 1.15, ease: [0.22, 1, 0.36, 1] }}
            style={{ transformOrigin: '50% 50%', willChange: 'transform', backfaceVisibility: 'hidden' }}
            className="absolute inset-0 w-full h-full"
          >
            <div
              className="absolute -left-[25%] top-[16%] w-[155vw] h-[48vh] -rotate-[26deg] opacity-75 pointer-events-none"
              style={{
                background:
                  'linear-gradient(90deg, transparent 0%, rgba(56,189,248,0.16) 14%, rgba(129,140,248,0.28) 32%, rgba(251,191,36,0.28) 48%, rgba(244,114,182,0.26) 58%, rgba(99,102,241,0.25) 74%, rgba(14,165,233,0.14) 88%, transparent 100%)',
                filter: 'blur(38px)',
                transform: 'rotate(-26deg) translateZ(0)',
                willChange: 'transform',
              }}
            />
            <div
              className="absolute left-[22%] top-[28%] w-[58vw] max-w-[440px] h-[28vh] -rotate-[26deg] opacity-65 pointer-events-none"
              style={{
                background:
                  'radial-gradient(ellipse at center, rgba(254,243,199,0.42) 0%, rgba(245,158,11,0.22) 30%, rgba(192,132,252,0.16) 58%, transparent 82%)',
                filter: 'blur(30px)',
                transform: 'rotate(-26deg) translateZ(0)',
                willChange: 'transform',
              }}
            />
            <div
              className="absolute -left-[10%] top-[36%] w-[125vw] h-[8vh] -rotate-[26deg] opacity-55 pointer-events-none"
              style={{
                background:
                  'linear-gradient(90deg, transparent 5%, rgba(2,3,12,0.85) 30%, rgba(5,4,18,0.9) 52%, rgba(2,3,12,0.8) 76%, transparent 95%)',
                filter: 'blur(14px)',
                transform: 'rotate(-26deg) translateZ(0)',
                willChange: 'transform',
              }}
            />

            {stars.map((s) => (
              <div
                key={s.id}
                style={{
                  left: s.left,
                  top: s.top,
                  width: s.size,
                  height: s.size,
                  backgroundColor: s.color,
                  boxShadow: s.size >= 2.1 ? `0 0 ${s.size * 3}px ${s.color}` : undefined,
                  '--tl-min': s.minOp,
                  '--tl-max': s.maxOp,
                  animation: `tl-twinkle ${s.dur}s ease-in-out ${s.delay}s infinite`,
                  willChange: 'opacity',
                }}
                className="absolute rounded-full pointer-events-none"
              />
            ))}

            {/* Signature Time Machine IN FRONT of all 6 distant planets (z-30 > planets z-20)!
                Natural continuous feather-like zero-G drift: no oscillations, no repetitive dancing! */}
            {machinePhase !== 'crashed' && (
              <div
                style={{ perspective: '1100px' }}
                className="absolute inset-0 flex items-center justify-center z-30 pointer-events-none"
              >
                <motion.div
                  initial={{
                    x: 0,
                    y: 0,
                    scale: tmScales.backdrop,
                    rotate: 0,
                    rotateY: 0,
                    opacity: 1,
                    filter: 'blur(0px)',
                  }}
                  animate={
                    machinePhase === 'arriving'
                      ? {
                          x: 0,
                          y: 0,
                          scale: tmScales.backdrop,
                          rotate: 0,
                          rotateY: 0,
                          opacity: 1,
                          filter: 'blur(0px)',
                        }
                      : machinePhase === 'receding'
                        ? {
                            x: -10,
                            y: tmScales.driftY,
                            scale: tmScales.galaxy,
                            rotate: -4.5,
                            rotateY: -6,
                            opacity: 1,
                            filter: 'blur(0px)',
                          }
                        : machinePhase === 'separating'
                          ? {
                              x: 6,
                              y: tmScales.driftY + 12,
                              scale: tmScales.galaxy * 0.94,
                              rotate: -1.4,
                              rotateY: -2,
                              opacity: 1,
                              filter: 'blur(0px)',
                            }
                          : machinePhase === 'powerless'
                            ? {
                                x: -14,
                                y: tmScales.driftY + 28,
                                scale: tmScales.galaxy * 0.88,
                                rotate: -9.5,
                                rotateY: -7,
                                opacity: 0.94,
                                filter: 'blur(0px)',
                              }
                            : {
                                x: fallArc.x,
                                y: fallArc.y,
                                scale: fallArc.scale,
                                rotate: fallArc.rotate,
                                rotateY: fallArc.rotateY,
                                opacity: [0.94, 0.92, 0.82, 0.50, 0],
                                filter: ['blur(0px)', 'blur(0.2px)', 'blur(0.7px)', 'blur(1.4px)', 'blur(2.0px)'],
                              }
                  }
                  transition={
                    machinePhase === 'arriving'
                      ? { duration: 0.5, ease: 'easeOut' }
                      : machinePhase === 'receding'
                        ? { duration: 4.0, ease: [0.25, 0.85, 0.35, 1] }
                        : machinePhase === 'separating'
                          ? { duration: 10.4, ease: 'easeInOut' }
                          : machinePhase === 'powerless'
                            ? { duration: 2.0, ease: 'easeInOut' }
                            : { duration: 2.85, ease: [0.38, 0.04, 0.72, 0.62] }
                  }
                  style={{ transformStyle: 'preserve-3d', willChange: 'transform, opacity, filter' }}
                  className="flex items-center justify-center pointer-events-none"
                >
                  <SignatureTimeMachine
                    mode="galaxy"
                    externalScaled
                    revealOpacity={1}
                    eraPalette={ERA_THEMES.cosmos}
                    accentColor={ERA_THEMES.cosmos.clock}
                    installedCrystals={installedCrystals}
                    chargingCrystal={chargingCrystal}
                    clocksRunning={clocksRunning}
                    powerTier={machinePower}
                    dimFlicker={machineFlicker}
                    timelineLabel={SHARED_TIMELINE_LABEL}
                  />
                </motion.div>
              </div>
            )}

            {/* Natural Zero-G Crystal Extraction (z-[32] — no beams, no lines, no zigzags, no spin dance!) */}
            {flyingCrystals.length > 0 && (
              <div className="absolute inset-0 pointer-events-none z-[32] overflow-hidden">
                {flyingCrystals.map((fc) => (
                  <motion.div
                    key={`sprite-${fc.id}`}
                    initial={{ x: fc.pathX[0], y: fc.pathY[0], scale: 0.74, rotate: 0, opacity: 1 }}
                    animate={{
                      x: fc.pathX,
                      y: fc.pathY,
                      scale: [0.74, 0.70, 0.60, 0.48, 0.36, 0.24, 0.14, 0.08, 0.04],
                      rotate: fc.rotArr,
                      opacity: [1, 0.96, 0.90, 0.80, 0.64, 0.46, 0.28, 0.12, 0],
                    }}
                    transition={{ duration: 2.25, ease: [0.22, 0.45, 0.35, 1] }}
                    style={{ left: -20, top: -20, willChange: 'transform, opacity' }}
                    className="absolute flex items-center justify-center w-10 h-10"
                  >
                    {/* Soft subtle gravitational halo around the drifting crystal */}
                    <div
                      className="absolute inset-0 rounded-full"
                      style={{
                        mixBlendMode: 'screen',
                        background: `radial-gradient(circle, ${fc.glow} 0%, ${fc.color}28 48%, transparent 75%)`,
                        transform: 'scale(1.85)',
                      }}
                    />
                    {fc.id === 'hex' && <CrystalHexIcon className="relative z-10 w-8 h-8" glow idSuffix="fly-hex" />}
                    {fc.id === 'circle' && <CrystalCircleIcon className="relative z-10 w-7 h-7" glow />}
                    {fc.id === 'tri' && <CrystalTriIcon className="relative z-10 w-8 h-8" glow idSuffix="fly-tri" />}
                  </motion.div>
                ))}
              </div>
            )}

            {/* Continuous Natural Cosmic Energy Rays connecting planets in sequence */}
            <GalaxyEnergyRayLayer
              size={galaxySize}
              points={planetPoints}
              raySegments={raySegments}
            />

            {/* Planet 6: Ultra-Far Pale Blue Dot (Earth / Home) */}
            {(() => {
              const idx = getPlanetOrderIdx('earth');
              const meta = PLANET_ORDER[idx];
              const isCompleted = idx < completedCount && completedCount < PLANET_ORDER.length;
              const isActiveReady = navStarted && planetReady && idx === activePlanetIdx && idx >= completedCount;
              const isAllDoneHome = completedCount >= PLANET_ORDER.length;
              return (
                <motion.div
                  ref={(el) => { planetRefs.current[idx] = el; }}
                  animate={{ x: [0, 3, 0], y: [0, -2, 0] }}
                  transition={{ duration: 40, repeat: Infinity, ease: 'easeInOut' }}
                  onClick={(e) => handlePlanetTap(idx, e)}
                  className="absolute left-[46%] top-[16%] w-[18px] h-[18px] rounded-full flex items-center justify-center z-20"
                  style={{
                    willChange: 'transform, opacity',
                    backfaceVisibility: 'hidden',
                    opacity: isAllDoneHome ? 1 : 0.85,
                    cursor: isActiveReady ? 'pointer' : 'default',
                    pointerEvents: isActiveReady ? 'auto' : 'none',
                    transition: 'opacity 1.1s ease, filter 1.1s ease',
                    background: 'radial-gradient(circle at 30% 30%, #e0f2fe 0%, #38bdf8 48%, #0c4a6e 88%, #020617 100%)',
                    boxShadow: isActiveReady || isAllDoneHome
                      ? `0 0 22px ${meta.glow}, 0 0 46px ${meta.halo}`
                      : '0 0 10px rgba(125,211,252,0.45)',
                  }}
                >
                  {(isActiveReady || isAllDoneHome) && (
                    <motion.div
                      animate={{ scale: [1.3, 2.6, 1.3], opacity: [0.85, 0.2, 0.85] }}
                      transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                      style={{ background: `radial-gradient(circle, ${meta.glow} 0%, transparent 72%)` }}
                      className="absolute w-10 h-10 rounded-full pointer-events-none"
                    />
                  )}
                  {/* Generous invisible mobile tap target when active */}
                  {isActiveReady && <div className="absolute w-14 h-14 rounded-full" />}
                </motion.div>
              );
            })()}

            {/* Planet 5: Far Ruby-Gold Ringed Dwarf (exact 3-layer back-ring -> planet -> front-ring wrap!) */}
            {(() => {
              const idx = getPlanetOrderIdx('ruby');
              const meta = PLANET_ORDER[idx];
              const isCompleted = idx < completedCount;
              const isActiveReady = navStarted && planetReady && idx === activePlanetIdx && !isCompleted;
              return (
                <motion.div
                  ref={(el) => { planetRefs.current[idx] = el; }}
                  animate={{ x: [0, 5, 0], y: [0, -4, 0], rotate: [12, 16, 12] }}
                  transition={{ duration: 34, repeat: Infinity, ease: 'easeInOut' }}
                  onClick={(e) => handlePlanetTap(idx, e)}
                  style={{
                    willChange: 'transform, opacity',
                    backfaceVisibility: 'hidden',
                    opacity: 0.92,
                    cursor: isActiveReady ? 'pointer' : 'default',
                    pointerEvents: isActiveReady ? 'auto' : 'none',
                    transition: 'opacity 1.1s ease, filter 1.1s ease',
                  }}
                  className="absolute left-[11%] top-[12%] w-[72px] h-[58px] flex items-center justify-center z-20"
                >
                  {isActiveReady && (
                    <motion.div
                      animate={{ scale: [0.95, 1.4, 0.95], opacity: [0.75, 0.25, 0.75] }}
                      transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
                      style={{ background: `radial-gradient(circle, ${meta.glow} 0%, transparent 70%)` }}
                      className="absolute w-20 h-20 rounded-full pointer-events-none"
                    />
                  )}
                  <div
                    className="absolute z-0 w-[68px] h-[16px] rounded-[50%] border-[2.5px] border-rose-200/45"
                    style={{ transform: 'rotate(20deg)', boxShadow: '0 0 8px rgba(251,113,133,0.3)' }}
                  />
                  <div
                    className="relative z-10 w-[30px] h-[30px] rounded-full"
                    style={{
                      background: 'radial-gradient(circle at 32% 28%, #fecdd3 0%, #e11d48 45%, #4c0519 88%)',
                      boxShadow: isActiveReady
                        ? `0 0 28px ${meta.glow}, inset -5px -6px 10px rgba(0,0,0,0.7)`
                        : '0 0 16px rgba(244,63,94,0.38), inset -5px -6px 10px rgba(0,0,0,0.75)',
                    }}
                  />
                  <div
                    className="absolute z-20 w-[68px] h-[16px] rounded-[50%] border-b-[2.5px] border-l-[2px] border-r-[2px] border-rose-100/75 border-t-transparent"
                    style={{ transform: 'rotate(20deg)', filter: 'drop-shadow(0 0 4px rgba(251,113,133,0.4))' }}
                  />
                </motion.div>
              );
            })()}

            {/* Planet 3: Vivid Amethyst-Violet Ice Giant */}
            {(() => {
              const idx = getPlanetOrderIdx('violet');
              const meta = PLANET_ORDER[idx];
              const isCompleted = idx < completedCount;
              const isActiveReady = navStarted && planetReady && idx === activePlanetIdx && !isCompleted;
              return (
                <motion.div
                  ref={(el) => { planetRefs.current[idx] = el; }}
                  animate={{ x: [0, 11, 0], y: [0, -8, 0] }}
                  transition={{ duration: 26, repeat: Infinity, ease: 'easeInOut' }}
                  onClick={(e) => handlePlanetTap(idx, e)}
                  className="absolute left-[6%] sm:left-[12%] top-[36%] w-[68px] sm:w-[82px] h-[68px] sm:h-[82px] rounded-full flex items-center justify-center z-20"
                  style={{
                    willChange: 'transform, opacity',
                    backfaceVisibility: 'hidden',
                    opacity: 1,
                    cursor: isActiveReady ? 'pointer' : 'default',
                    pointerEvents: isActiveReady ? 'auto' : 'none',
                    transition: 'opacity 1.1s ease, filter 1.1s ease',
                  }}
                >
                  {(isActiveReady || attractingPlanetId === 'violet') && (
                    <motion.div
                      initial={{ scale: 0.9, opacity: 0 }}
                      animate={{ scale: attractingPlanetId === 'violet' ? 1.55 : [0.95, 1.38, 0.95], opacity: attractingPlanetId === 'violet' ? 0.85 : [0.8, 0.25, 0.8] }}
                      transition={{ duration: attractingPlanetId === 'violet' ? 0.9 : 2.3, repeat: attractingPlanetId === 'violet' ? 0 : Infinity, ease: 'easeInOut' }}
                      style={{ background: `radial-gradient(circle, ${meta.glow} 0%, transparent 72%)` }}
                      className="absolute -inset-6 rounded-full pointer-events-none"
                    />
                  )}
                  <div
                    className="relative w-full h-full rounded-full overflow-hidden"
                    style={{
                      background: 'radial-gradient(circle at 28% 26%, #f5d0fe 0%, #a855f7 32%, #4c1d95 68%, #0f0722 95%)',
                      boxShadow: isActiveReady || attractingPlanetId === 'violet'
                        ? `0 0 54px ${meta.glow}, inset -12px -12px 22px rgba(0,0,0,0.76)`
                        : '0 0 28px rgba(192,132,252,0.42), inset -12px -12px 22px rgba(0,0,0,0.82)',
                      transition: 'box-shadow 0.85s ease-in-out',
                    }}
                  >
                    <div className="absolute inset-x-[-10%] top-[36%] h-3 bg-fuchsia-200/20 blur-[2.5px] rotate-[10deg]" />
                    <div className="absolute inset-x-[-10%] top-[62%] h-2.5 bg-purple-100/18 blur-[2px] rotate-[10deg]" />
                  </div>
                </motion.div>
              );
            })()}

            {/* Planet 2: Radiant Emerald-Turquoise & Azure Ocean World */}
            {(() => {
              const idx = getPlanetOrderIdx('ocean');
              const meta = PLANET_ORDER[idx];
              const isCompleted = idx < completedCount;
              const isActiveReady = navStarted && planetReady && idx === activePlanetIdx && !isCompleted;
              return (
                <motion.div
                  ref={(el) => { planetRefs.current[idx] = el; }}
                  animate={{ x: [0, -10, 0], y: [0, 11, 0] }}
                  transition={{ duration: 24, repeat: Infinity, ease: 'easeInOut' }}
                  onClick={(e) => handlePlanetTap(idx, e)}
                  className="absolute right-[8%] sm:right-[14%] bottom-[16%] w-[82px] sm:w-[98px] h-[82px] sm:h-[98px] rounded-full flex items-center justify-center z-20"
                  style={{
                    willChange: 'transform, opacity',
                    backfaceVisibility: 'hidden',
                    opacity: 1,
                    cursor: isActiveReady ? 'pointer' : 'default',
                    pointerEvents: isActiveReady ? 'auto' : 'none',
                    transition: 'opacity 1.1s ease, filter 1.1s ease',
                  }}
                >
                  {(isActiveReady || attractingPlanetId === 'ocean') && (
                    <motion.div
                      initial={{ scale: 0.9, opacity: 0 }}
                      animate={{ scale: attractingPlanetId === 'ocean' ? 1.55 : [0.95, 1.38, 0.95], opacity: attractingPlanetId === 'ocean' ? 0.85 : [0.8, 0.25, 0.8] }}
                      transition={{ duration: attractingPlanetId === 'ocean' ? 0.9 : 2.3, repeat: attractingPlanetId === 'ocean' ? 0 : Infinity, ease: 'easeInOut' }}
                      style={{ background: `radial-gradient(circle, ${meta.glow} 0%, transparent 72%)` }}
                      className="absolute -inset-6 rounded-full pointer-events-none"
                    />
                  )}
                  <div
                    className="relative w-full h-full rounded-full overflow-hidden"
                    style={{
                      background: 'radial-gradient(circle at 30% 28%, #a7f3d0 0%, #14b8a6 30%, #0369a1 64%, #082f49 92%)',
                      boxShadow: isActiveReady || attractingPlanetId === 'ocean'
                        ? `0 0 56px ${meta.glow}, inset -14px -15px 26px rgba(0,0,0,0.74)`
                        : '0 0 34px rgba(45,212,191,0.45), inset -14px -15px 26px rgba(0,0,0,0.80)',
                      transition: 'box-shadow 0.85s ease-in-out',
                    }}
                  >
                    <div className="absolute left-[14%] top-[24%] w-10 h-3 rounded-full bg-white/30 blur-[2.5px] -rotate-[12deg]" />
                    <div className="absolute right-[10%] top-[54%] w-12 h-3.5 rounded-full bg-cyan-100/25 blur-[3px] rotate-[8deg]" />
                  </div>
                </motion.div>
              );
            })()}

            {/* Planet 1: Golden Honey Saturn-Style Ringed Gas Giant */}
            {(() => {
              const idx = getPlanetOrderIdx('saturn');
              const meta = PLANET_ORDER[idx];
              const isCompleted = idx < completedCount;
              const isActiveReady = navStarted && planetReady && idx === activePlanetIdx && !isCompleted;
              return (
                <motion.div
                  ref={(el) => { planetRefs.current[idx] = el; }}
                  animate={{ x: [-10, 14, -10], y: [-7, 9, -7], rotate: [-15, -10, -15] }}
                  transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
                  onClick={(e) => handlePlanetTap(idx, e)}
                  style={{
                    willChange: 'transform, opacity',
                    backfaceVisibility: 'hidden',
                    opacity: 1,
                    cursor: isActiveReady ? 'pointer' : 'default',
                    pointerEvents: isActiveReady ? 'auto' : 'none',
                    transition: 'opacity 1.1s ease, filter 1.1s ease',
                  }}
                  className="absolute right-[-4%] sm:right-[6%] top-[9%] sm:top-[11%] w-[210px] sm:w-[255px] h-[210px] sm:h-[255px] flex items-center justify-center z-20"
                >
                  {(isActiveReady || attractingPlanetId === 'saturn') && (
                    <motion.div
                      initial={{ scale: 0.92, opacity: 0 }}
                      animate={{ scale: attractingPlanetId === 'saturn' ? 1.42 : [0.95, 1.32, 0.95], opacity: attractingPlanetId === 'saturn' ? 0.84 : [0.78, 0.22, 0.78] }}
                      transition={{ duration: attractingPlanetId === 'saturn' ? 0.9 : 2.5, repeat: attractingPlanetId === 'saturn' ? 0 : Infinity, ease: 'easeInOut' }}
                      style={{ background: `radial-gradient(circle, ${meta.glow} 0%, transparent 72%)` }}
                      className="absolute inset-0 rounded-full pointer-events-none"
                    />
                  )}
                  <div
                    className="absolute w-[250px] sm:w-[310px] h-[62px] sm:h-[76px] rounded-[50%] border-[10px] border-amber-100/32"
                    style={{ transform: 'rotate(-16deg)', boxShadow: '0 0 24px rgba(251,191,36,0.22)' }}
                  />
                  <div
                    className="absolute w-[215px] sm:w-[266px] h-[48px] sm:h-[58px] rounded-[50%] border-[4px] border-orange-200/30"
                    style={{ transform: 'rotate(-16deg)' }}
                  />
                  <div
                    className="relative w-[124px] sm:w-[154px] h-[124px] sm:h-[154px] rounded-full overflow-hidden"
                    style={{
                      background:
                        'radial-gradient(circle at 28% 26%, #fef9c3 0%, #f59e0b 28%, #b45309 58%, #451a03 86%, #120602 100%)',
                      boxShadow: isActiveReady || attractingPlanetId === 'saturn'
                        ? `0 0 72px ${meta.glow}, inset -20px -22px 36px rgba(0,0,0,0.78), inset 8px 6px 20px rgba(254,249,199,0.62)`
                        : '0 0 46px rgba(251,191,36,0.38), inset -20px -22px 36px rgba(0,0,0,0.82), inset 8px 6px 20px rgba(254,249,199,0.5)',
                      transition: 'box-shadow 0.85s ease-in-out',
                    }}
                  >
                    <div className="absolute inset-x-[-20%] top-[24%] h-4 bg-amber-100/24 blur-[2px] -rotate-[7deg]" />
                    <div className="absolute inset-x-[-20%] top-[46%] h-6 bg-orange-950/32 blur-[3px] -rotate-[7deg]" />
                    <div className="absolute inset-x-[-20%] top-[68%] h-3.5 bg-yellow-100/20 blur-[2px] -rotate-[7deg]" />
                  </div>
                  <div
                    className="absolute w-[250px] sm:w-[310px] h-[62px] sm:h-[76px] rounded-[50%] border-b-[11px] border-l-[6px] border-r-[6px] border-amber-100/48 border-t-transparent"
                    style={{ transform: 'rotate(-16deg)' }}
                  />
                </motion.div>
              );
            })()}

            {/* Planet 4: Fiery Terracotta / Coral World */}
            {(() => {
              const idx = getPlanetOrderIdx('terracotta');
              const meta = PLANET_ORDER[idx];
              const isCompleted = idx < completedCount;
              const isActiveReady = navStarted && planetReady && idx === activePlanetIdx && !isCompleted;
              return (
                <motion.div
                  ref={(el) => { planetRefs.current[idx] = el; }}
                  animate={{ x: [-5, 7, -5], y: [5, -6, 5] }}
                  transition={{ duration: 30, repeat: Infinity, ease: 'easeInOut' }}
                  onClick={(e) => handlePlanetTap(idx, e)}
                  className="absolute -left-10 -bottom-8 sm:left-[3%] sm:bottom-[5%] w-[112px] sm:w-[138px] h-[112px] sm:h-[138px] rounded-full flex items-center justify-center z-20"
                  style={{
                    willChange: 'transform, opacity',
                    backfaceVisibility: 'hidden',
                    opacity: 1,
                    cursor: isActiveReady ? 'pointer' : 'default',
                    pointerEvents: isActiveReady ? 'auto' : 'none',
                    transition: 'opacity 1.1s ease, filter 1.1s ease',
                  }}
                >
                  {orangeEntryFlash && (
                    <motion.div
                      initial={{ scale: 0.75, opacity: 0 }}
                      animate={{ scale: [0.75, 1.85, 1.2], opacity: [0, 0.92, 0] }}
                      transition={{ duration: 0.85, ease: 'easeOut' }}
                      style={{ background: 'radial-gradient(circle, rgba(254,215,170,0.92) 0%, rgba(249,115,22,0.55) 45%, transparent 74%)' }}
                      className="absolute -inset-10 rounded-full pointer-events-none"
                    />
                  )}
                  {(isActiveReady || attractingPlanetId === 'terracotta') && (
                    <motion.div
                      animate={{ scale: [0.95, 1.38, 0.95], opacity: [0.8, 0.28, 0.8] }}
                      transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
                      style={{ background: `radial-gradient(circle, ${meta.glow} 0%, transparent 72%)` }}
                      className="absolute -inset-6 rounded-full pointer-events-none"
                    />
                  )}
                  <div
                    className="relative w-full h-full rounded-full overflow-hidden"
                    style={{
                      background: 'radial-gradient(circle at 68% 26%, #fed7aa 0%, #f97316 28%, #be123c 62%, #2e0712 92%)',
                      boxShadow: isActiveReady || attractingPlanetId === 'terracotta'
                        ? `0 0 54px ${meta.glow}, inset 16px -18px 32px rgba(0,0,0,0.82)`
                        : '0 0 38px rgba(249,115,22,0.34), inset 16px -18px 32px rgba(0,0,0,0.85)',
                      transition: 'box-shadow 0.85s ease-in-out',
                    }}
                  />
                </motion.div>
              );
            })()}
          </motion.div>

          {/* Existing "14 Billion Years Ago" dissolve (untouched!) */}
          <motion.div
            initial={false}
            animate={
              galaxyTextPhase === 'in'
                ? { opacity: 0.92, filter: 'blur(0px)', scale: 1 }
                : galaxyTextPhase === 'out' || galaxyTextPhase === 'done'
                  ? { opacity: 0, filter: 'blur(10px)', scale: 1.04 }
                  : { opacity: 0, filter: 'blur(8px)', scale: 0.96 }
            }
            transition={{ duration: galaxyTextPhase === 'out' ? 1.8 : 1.6, ease: 'easeInOut' }}
            className="absolute inset-0 z-[35] flex items-center justify-center px-6 pointer-events-none"
          >
            <span className="text-base sm:text-xl font-bold tracking-[0.38em] uppercase text-amber-100/90 drop-shadow-[0_0_24px_rgba(251,191,36,0.45)] text-center">
              14 Billion Years Ago
            </span>
          </motion.div>

          {/* Planet Entry: Orange Planet gets Stage 2 full-screen surface + lever slot machine; others keep Stage 1 placeholder */}
          <AnimatePresence>
            {enteredPlanetIdx !== null && PLANET_ORDER[enteredPlanetIdx] && (() => {
              const meta = PLANET_ORDER[enteredPlanetIdx];
              if (meta.id === 'terracotta') {
                return (
                  <OrangePlanetLanding
                    key="orange-planet-landing"
                    timelineLabel={SHARED_TIMELINE_LABEL}
                    onCompleteAndReturn={handleReturnToGalaxy}
                  />
                );
              }
              return (
                <motion.div
                  key={`stage1-placeholder-${meta.id}`}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.65, delay: 0.35, ease: 'easeOut' }}
                  style={{
                    background: `radial-gradient(circle at 50% 45%, ${meta.halo} 0%, rgba(4,6,18,0.82) 55%, rgba(1,2,8,0.92) 100%)`,
                  }}
                  className="absolute inset-0 z-40 flex flex-col items-center justify-center px-8 text-center backdrop-blur-[2px]"
                >
                  <motion.div
                    initial={{ opacity: 0, y: 12, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ duration: 0.6, delay: 0.45 }}
                    className="flex flex-col items-center"
                  >
                    <div
                      style={{ color: meta.color, textShadow: `0 0 24px ${meta.glow}` }}
                      className="text-2xl sm:text-3xl font-black tracking-[0.22em] uppercase"
                    >
                      {meta.name}
                    </div>
                    <button
                      type="button"
                      onClick={handleReturnToGalaxy}
                      style={{
                        borderColor: meta.color,
                        color: meta.color,
                        boxShadow: `0 0 22px ${meta.halo}`,
                      }}
                      className="mt-10 px-6 py-2.5 rounded-full border bg-black/45 hover:bg-white/10 text-xs font-bold tracking-[0.25em] uppercase backdrop-blur-md cursor-pointer transition active:scale-95"
                    >
                      Return to Galaxy
                    </button>
                  </motion.div>
                </motion.div>
              );
            })()}
          </AnimatePresence>
        </div>
      )}

      {/* Signature Time Machine behind Dec 31 card stack — flashes IN FRONT <-> BEHIND during initial <2s glitch, then stays behind! */}
      {!galaxyCutReady && (
        <div
          style={{
            animation: 'tl-timeline-glitch-loop 2.1s steps(1, end) infinite',
            willChange: 'transform, filter',
          }}
          className={`absolute inset-0 flex items-center justify-center pointer-events-none overflow-hidden ${
            tmInFront && introPhase === 'glitch' ? 'z-20' : 'z-0'
          }`}
        >
          {introPhase === 'activate' && (
            <motion.div
              initial={{ scale: 0.28, opacity: 0.85 }}
              animate={{ scale: 2.35, opacity: 0 }}
              transition={{ duration: 0.75, ease: [0.22, 0.9, 0.32, 1] }}
              style={{
                border: '2px solid rgba(253, 230, 138, 0.72)',
                boxShadow: '0 0 42px rgba(251, 191, 36, 0.42), inset 0 0 36px rgba(147, 197, 253, 0.28)',
                willChange: 'transform, opacity',
              }}
              className="absolute w-[260px] h-[260px] rounded-full pointer-events-none"
            />
          )}
          <motion.div
            animate={{
              scale:
                introPhase === 'glitch'
                  ? tmInFront
                    ? tmScales.backdrop * 0.98
                    : tmScales.backdrop * 0.94
                  : introPhase === 'activate'
                    ? tmScales.backdrop * 1.03
                    : tmScales.backdrop,
            }}
            transition={{
              duration: introPhase === 'activate' ? 0.7 : 0.14,
              ease: [0.22, 1, 0.36, 1],
            }}
            style={{
              transformOrigin: '50% 50%',
              willChange: 'transform',
            }}
            className="flex items-center justify-center pointer-events-none"
          >
            <SignatureTimeMachine
              mode="backdrop"
              externalScaled
              eraPalette={activeTheme}
              leverPulled={tmLeverDown}
              clocksRunning={
                introPhase === 'glitch' && tmLeverDown
                  ? { left: false, right: false, outer: false }
                  : { left: true, right: true, outer: true }
              }
              revealOpacity={machineRevealOpacity}
              accentColor={activeTheme.clock}
              dimFlicker={introPhase === 'glitch' && !tmInFront}
            />
          </motion.div>
        </div>
      )}

      {/* Continuous subtle chromatic scanline glitch during reverse time travel (stops cleanly when Galaxy opens!) */}
      {!galaxyCutReady && (
        <div className="fixed inset-0 z-[410] pointer-events-none overflow-hidden">
          <div
            style={{
              animation: introPhase === 'glitch' ? 'tl-scan-sweep 0.52s ease-out forwards' : 'tl-scan-sweep 2.6s linear infinite',
              opacity: introPhase === 'glitch' ? 1 : 0.48,
              background:
                'linear-gradient(180deg, transparent 0%, rgba(165,243,252,0.18) 38%, rgba(254,243,199,0.28) 50%, rgba(251,113,133,0.14) 62%, transparent 100%)',
            }}
            className="w-full h-24"
          />
        </div>
      )}

      {/* Progressive Accelerating Pouring Card Stack — exact CalendarPage outer frame for 0px shift! */}
      {!galaxyCutReady && (
        <div
          style={{
            animation: introPhase === 'glitch' ? 'tl-dec31-disturb 0.62s ease-in-out' : undefined,
          }}
          className="relative z-10 w-full max-w-[400px] h-[60vh] min-h-[450px] flex items-center justify-center"
        >
          {cards.map((card, i) => {
            const isFirstBase = card.index === 0;
            return (
              <motion.div
                key={card.id}
                initial={
                  isFirstBase
                    ? { x: 0, y: 0, rotateZ: 0, scale: 1, opacity: 1 }
                    : {
                        x: card.fly.x,
                        y: card.fly.y,
                        rotateZ: card.fly.rotStart,
                        scale: 1.1,
                        opacity: 0.96,
                      }
                }
                animate={{
                  x: 0,
                  y: 0,
                  rotateZ: isFirstBase ? 0 : card.fly.rotLand,
                  scale: 1,
                  opacity: 1,
                }}
                transition={{ duration: getCardFlyDuration(card.index, card.eraId), ease: [0.22, 1, 0.36, 1] }}
                style={{ zIndex: 10 + i, transformOrigin: 'top center', willChange: 'transform', backfaceVisibility: 'hidden' }}
                className="absolute inset-0 flex items-center justify-center"
              >
                <RealDeckCard card={card} isDarkMode={isDarkMode} />
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Themed Zero-G Transition Cards w/ Iconic Silhouettes + Full-Screen Final Curtain */}
      <AnimatePresence>
        {activeWipe && (() => {
          const wt = ERA_THEMES[activeWipe.id] || ERA_THEMES.cosmos;
          const isFinal = activeWipe.isFinal;
          return (
            <motion.div
              key={activeWipe.id}
              initial={{
                x: isFinal ? '-152vw' : '-128vw',
                y: isFinal ? '2vh' : '3vh',
                rotateZ: isFinal ? -12 : -14,
                rotateY: isFinal ? 14 : 18,
                scale: isFinal ? 1.0 : 0.96,
                opacity: 1,
              }}
              animate={
                isFinal
                  ? {
                      x: ['-152vw', '-44vw', '0vw', '44vw', '152vw'],
                      y: ['2vh', '-1vh', '0vh', '1vh', '3vh'],
                      rotateZ: [-12, -4, 0, 4, 12],
                      rotateY: [14, 5, 0, -5, -14],
                      scale: [1.0, 1.02, 1.05, 1.02, 1.0],
                      opacity: 1,
                    }
                  : {
                      x: ['-128vw', '-38vw', '0vw', '38vw', '128vw'],
                      y: ['3vh', '-1.5vh', '0vh', '1.5vh', '4vh'],
                      rotateZ: [-14, -5, 0, 5, 14],
                      rotateY: [18, 6, 0, -6, -18],
                      scale: [0.96, 1.02, 1.04, 1.02, 0.95],
                      opacity: 1,
                    }
              }
              exit={{ opacity: 0 }}
              transition={{
                duration: activeWipe.durMs / 1000,
                times: [0, 0.28, 0.5, 0.72, 1],
                ease: 'easeInOut',
              }}
              style={{ transformStyle: 'preserve-3d', willChange: 'transform', backfaceVisibility: 'hidden' }}
              className="fixed inset-0 z-[430] pointer-events-none flex items-center justify-center"
            >
              <div
                style={{
                  background: wt.cardGradient || wt.cardBg,
                  borderColor: wt.border,
                  color: wt.text,
                }}
                className={
                  isFinal
                    ? 'relative w-[138vw] min-w-[138vw] h-[138vh] min-h-[138vh] rounded-[48px] border-[3px] flex flex-col items-center justify-center overflow-hidden shadow-[0_0_120px_rgba(0,0,0,0.95)]'
                    : 'relative w-[104vw] max-w-[540px] h-[82vh] max-h-[710px] rounded-[42px] border-[2.5px] flex flex-col items-center justify-center overflow-hidden shadow-[0_38px_90px_rgba(0,0,0,0.62)]'
                }
              >
                <EraCardArtwork id={activeWipe.id} />

                {!isFinal && (
                  <>
                    <div
                      style={{ backgroundColor: wt.cardBg, borderColor: wt.border }}
                      className="absolute -top-5 left-[16%] w-24 h-6 rounded-t-xl border-t-[2.5px] border-l-[2.5px] border-r-[2.5px]"
                    />
                    <div
                      style={{ backgroundColor: wt.cardBg, borderColor: wt.border }}
                      className="absolute -top-5 right-[16%] w-24 h-6 rounded-t-xl border-t-[2.5px] border-l-[2.5px] border-r-[2.5px]"
                    />
                  </>
                )}

                <div className="relative z-10 text-center px-8">
                  <div
                    style={{ color: wt.sub }}
                    className="text-xs sm:text-sm font-bold tracking-[0.38em] uppercase mb-3"
                  >
                    {activeWipe.sub}
                  </div>
                  <div
                    className={`font-black tracking-tight leading-tight drop-shadow-[0_4px_20px_rgba(0,0,0,0.55)] ${
                      isFinal ? 'text-4xl sm:text-6xl' : 'text-5xl sm:text-7xl'
                    }`}
                  >
                    {activeWipe.label}
                  </div>
                </div>
              </div>
            </motion.div>
          );
        })()}
      </AnimatePresence>
    </motion.div>
  );
}
