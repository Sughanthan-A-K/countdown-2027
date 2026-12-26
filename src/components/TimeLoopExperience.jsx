import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import GandhiPic from './GandhiPic';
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
  { x: '-65vw', y: '95vh',  rotStart: -32, rotLand: -2.0 },
  { x: '70vw',  y: '98vh',  rotStart: 30,  rotLand: 1.7 },
  { x: '-85vw', y: '40vh',  rotStart: -24, rotLand: -1.3 },
  { x: '85vw',  y: '35vh',  rotStart: 26,  rotLand: 2.0 },
  { x: '-35vw', y: '105vh', rotStart: -16, rotLand: 0.8 },
  { x: '40vw',  y: '105vh', rotStart: 18,  rotLand: -1.0 },
];

// Each Era has its own distinct authentic palette, background, clock color, and bespoke card motif!
const ERA_THEMES = {
  present: {
    id: 'present',
    bgPageLight: '#f5f5f5',
    bgPageDark: '#000000',
    cardBgLight: '#ffffff',
    cardBgDark: '#171717',
    borderLight: '#262626',
    borderDark: '#d4d4d8',
    textLight: '#262626',
    textDark: '#f5f5f5',
    subLight: '#737373',
    subDark: '#a3a3a3',
    clockLight: '#334155',
    clockDark: '#cbd5e1',
  },
  '20c': {
    id: '20c',
    bg: '#1c1712',
    cardBg: '#272019',
    cardGradient: 'linear-gradient(160deg, #332920 0%, #1c1610 60%, #120e0a 100%)',
    border: '#c2a26d',
    text: '#f5ebd6',
    sub: '#cbb082',
    clock: '#d6be96',
  },
  renaissance: {
    id: 'renaissance',
    bg: '#170d0c',
    cardBg: '#241412',
    cardGradient: 'linear-gradient(160deg, #361d19 0%, #20110f 58%, #120908 100%)',
    border: '#d4a359',
    text: '#f7e9cd',
    sub: '#d9b57c',
    clock: '#deb97c',
  },
  ancient: {
    id: 'ancient',
    bg: '#19130c',
    cardBg: '#291f15',
    cardGradient: 'linear-gradient(165deg, #3b2c1e 0%, #241b12 58%, #140f0a 100%)',
    border: '#d99b66',
    text: '#f5e6cf',
    sub: '#d7a97e',
    clock: '#dfb284',
  },
  ice: {
    id: 'ice',
    bg: '#061522',
    cardBg: '#0c2336',
    cardGradient: 'linear-gradient(165deg, #133852 0%, #0b2234 52%, #06131f 100%)',
    border: '#7dd3fc',
    text: '#e0f2fe',
    sub: '#93c5fd',
    clock: '#bae6fd',
  },
  dino: {
    id: 'dino',
    bg: '#07120c',
    cardBg: '#0e2217',
    cardGradient: 'linear-gradient(165deg, #163322 0%, #0d1f15 58%, #1c100a 100%)',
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

// Explicit timeline schedule:
// First transition fires at 3.5s (within user's 3-5s window!)
// Exact ~2.9s breathing gap between EVERY transition card!
const WIPE_SCHEDULE = [
  { id: '20c',         startMs: 3500,  durMs: 2600, label: '20th Century',        sub: '1900 – 1999',       isFinal: false },
  { id: 'renaissance', startMs: 9000,  durMs: 2600, label: 'Renaissance',         sub: '15th Century',      isFinal: false },
  { id: 'ancient',     startMs: 14500, durMs: 2600, label: 'Ancient World',       sub: '2nd Century',       isFinal: false },
  { id: 'ice',         startMs: 20000, durMs: 2600, label: 'Ice Age',             sub: '20,000 Years Ago',  isFinal: false },
  { id: 'dino',        startMs: 25500, durMs: 2600, label: 'Age of Dinosaurs',    sub: '65 Million Years',  isFinal: false },
  { id: 'earth',       startMs: 31000, durMs: 2600, label: 'Birth of Earth',      sub: '4.5 Billion Years', isFinal: false },
  { id: 'cosmos',      startMs: 36500, durMs: 3400, label: 'Very Very Long Ago…', sub: 'Before Time',       isFinal: true },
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

// Build next reverse card dynamically for the currently active era!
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
    const yr = Math.max(1900, 1998 - eraTick);
    return {
      id: `c-${idx}`,
      index: idx,
      eraId,
      fly,
      dateText: `20th Century · ${yr}`,
      displayCount: fmtNum(daysTo2027(yr, 0, 1)),
      unit: 'days left',
      pill: '1900 – 1999',
      special: null,
    };
  }

  if (eraId === 'renaissance') {
    const yr = Math.max(1350, 1492 - eraTick * 2);
    return {
      id: `c-${idx}`,
      index: idx,
      eraId,
      fly,
      dateText: `Renaissance · ${yr} AD`,
      displayCount: fmtNum(daysTo2027(yr, 0, 1)),
      unit: 'days ago',
      pill: '15th Century',
      special: null,
    };
  }

  if (eraId === 'ancient') {
    const yr = 180 - eraTick * 6;
    return {
      id: `c-${idx}`,
      index: idx,
      eraId,
      fly,
      dateText: yr > 0 ? `Ancient Era · ${yr} AD` : `Ancient Era · ${Math.abs(yr)} BC`,
      displayCount: fmtNum(675000 + eraTick * 2200),
      unit: 'days ago',
      pill: 'Ancient World',
      special: null,
    };
  }

  if (eraId === 'ice') {
    const ya = 20 + eraTick * 4;
    return {
      id: `c-${idx}`,
      index: idx,
      eraId,
      fly,
      dateText: 'Ice Age',
      displayCount: `${ya}K`,
      unit: 'years ago',
      pill: 'Glacial Era',
      special: null,
    };
  }

  if (eraId === 'dino') {
    const mya = 65 + eraTick * 3;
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

  const bya = Math.min(14.0, 4.5 + eraTick * 0.14).toFixed(1);
  return {
    id: `c-${idx}`,
    index: idx,
    eraId,
    fly,
    dateText: eraId === 'cosmos' ? 'Before Time' : 'Birth of Earth',
    displayCount: `${bya}B`,
    unit: 'years ago',
    pill: 'Deep Time',
    special: null,
  };
};

// Bespoke subtle vector artwork drawn inside each Era's big transition card!
function EraCardArtwork({ id }) {
  if (id === '20c') {
    // Vintage film-strip perforations & art-deco inner frame
    return (
      <>
        <div className="absolute inset-5 rounded-[28px] border border-amber-200/25 pointer-events-none" />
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
      </>
    );
  }

  if (id === 'renaissance') {
    // Subtle Da Vinci concentric geometry rings & compass lines
    return (
      <svg viewBox="0 0 300 400" className="absolute inset-0 w-full h-full opacity-25 pointer-events-none">
        <circle cx="150" cy="200" r="118" fill="none" stroke="#d4a359" strokeWidth="1.2" />
        <circle cx="150" cy="200" r="96" fill="none" stroke="#d4a359" strokeWidth="0.9" strokeDasharray="5 7" />
        <rect x="65" y="115" width="170" height="170" fill="none" stroke="#d4a359" strokeWidth="0.9" />
        <line x1="150" y1="60" x2="150" y2="340" stroke="#d4a359" strokeWidth="0.7" />
        <line x1="25" y1="200" x2="275" y2="200" stroke="#d4a359" strokeWidth="0.7" />
      </svg>
    );
  }

  if (id === 'ancient') {
    // Classical arch & subtle fluted column lines
    return (
      <svg viewBox="0 0 300 400" className="absolute inset-0 w-full h-full opacity-25 pointer-events-none">
        <path d="M40 360 L40 140 Q150 35 260 140 L260 360" fill="none" stroke="#d99b66" strokeWidth="2.2" />
        <line x1="60" y1="155" x2="60" y2="360" stroke="#d99b66" strokeWidth="1.2" />
        <line x1="76" y1="145" x2="76" y2="360" stroke="#d99b66" strokeWidth="0.8" />
        <line x1="240" y1="155" x2="240" y2="360" stroke="#d99b66" strokeWidth="1.2" />
        <line x1="224" y1="145" x2="224" y2="360" stroke="#d99b66" strokeWidth="0.8" />
        <line x1="24" y1="360" x2="276" y2="360" stroke="#d99b66" strokeWidth="2.5" />
      </svg>
    );
  }

  if (id === 'ice') {
    // Glacial frost crystals, snowflake geometry & sharp ice mountain silhouettes!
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
          <g stroke="#bae6fd" strokeWidth="1.4" opacity="0.28" transform="translate(160 155)">
            {[0, 30, 60, 90, 120, 150].map((deg) => (
              <line key={deg} x1="0" y1="-84" x2="0" y2="84" transform={`rotate(${deg})`} />
            ))}
            <circle cx="0" cy="0" r="26" fill="none" />
            <circle cx="0" cy="0" r="52" fill="none" strokeDasharray="6 6" />
          </g>
          {/* Jagged glacier peaks along bottom */}
          <polygon points="0,420 0,340 52,285 96,332 152,262 212,326 268,278 320,334 320,420" fill="rgba(186,230,253,0.16)" />
          <polygon points="0,420 0,368 68,318 128,360 198,298 258,348 320,312 320,420" fill="rgba(224,242,254,0.18)" />
        </svg>
        {/* Top icicle shimmer */}
        <svg viewBox="0 0 320 46" preserveAspectRatio="none" className="absolute top-0 inset-x-0 w-full h-11 opacity-45 pointer-events-none">
          <polygon points="0,0 320,0 320,10 288,36 268,8 238,28 214,6 184,42 156,12 126,32 98,6 68,38 40,10 16,26 0,8" fill="#e0f2fe" />
        </svg>
      </>
    );
  }

  if (id === 'dino') {
    // Volcanic mountain silhouette + prehistoric jungle fern accents + subtle ember glow
    return (
      <>
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(ellipse at 50% 96%, rgba(234,88,12,0.34) 0%, rgba(132,204,22,0.12) 45%, transparent 72%)',
          }}
        />
        <svg viewBox="0 0 320 420" className="absolute inset-0 w-full h-full pointer-events-none">
          <polygon points="0,420 45,320 110,360 175,260 220,335 280,295 320,355 320,420" fill="rgba(10,24,15,0.75)" />
          {/* Rising volcanic ember haze at volcano peak */}
          <circle cx="175" cy="256" r="22" fill="rgba(249,115,22,0.38)" />
          {/* Prehistoric fern silhouettes on corners */}
          <path d="M0,420 Q42,350 96,332 Q50,375 0,420 Z" fill="rgba(132,204,22,0.22)" />
          <path d="M320,420 Q275,355 225,342 Q268,380 320,420 Z" fill="rgba(132,204,22,0.22)" />
        </svg>
      </>
    );
  }

  if (id === 'earth') {
    // Glowing molten magma veins & fiery planetary horizon arc
    return (
      <>
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 50% 92%, rgba(251,146,60,0.48) 0%, rgba(185,28,28,0.28) 42%, transparent 74%)',
          }}
        />
        <svg viewBox="0 0 320 420" className="absolute inset-0 w-full h-full pointer-events-none opacity-65">
          <path d="M40,420 L95,335 L138,370 L186,292 L222,350 L278,420" fill="none" stroke="#fdba74" strokeWidth="2" opacity="0.55" />
          <path d="M95,335 L68,280 M186,292 L205,240" fill="none" stroke="#fb923c" strokeWidth="1.4" opacity="0.45" />
          <circle cx="160" cy="490" r="190" fill="none" stroke="#fdba74" strokeWidth="2.5" opacity="0.35" />
        </svg>
      </>
    );
  }

  if (id === 'cosmos') {
    // Delicate swirling stardust arcs for the final "Very Very Long Ago…" curtain
    return (
      <>
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 50% 48%, rgba(129,140,248,0.24) 0%, rgba(192,132,252,0.16) 35%, transparent 72%)',
          }}
        />
        <svg viewBox="0 0 320 420" className="absolute inset-0 w-full h-full pointer-events-none opacity-35">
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
        style={{ transformOrigin: '50% 50%' }}
        className="absolute inset-0"
      >
        <svg viewBox="0 0 100 100" className="w-full h-full">
          <line x1="50" y1="50" x2="50" y2="27" stroke={color} strokeWidth="3.5" strokeLinecap="round" />
        </svg>
      </motion.div>

      <motion.div
        animate={{ rotate: [0, -360] }}
        transition={{ duration: dur, repeat: Infinity, ease: 'linear' }}
        style={{ transformOrigin: '50% 50%' }}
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
      <div className="relative w-full h-full">
        <div className="absolute -top-3 left-[15%] w-12 h-4 rounded-t-lg border-t-2 border-l-2 border-r-2 border-slate-400/50 bg-[#040d21]" />
        <div className="absolute -top-3 right-[15%] w-12 h-4 rounded-t-lg border-t-2 border-l-2 border-r-2 border-slate-400/50 bg-[#040d21]" />
        <div className="relative w-full h-full rounded-3xl border-2 border-amber-300/60 overflow-hidden flex flex-col items-center justify-between bg-gradient-to-b from-[#040d21] via-[#0b2042] to-[#153152] shadow-[0_18px_42px_rgba(0,0,0,0.42)]">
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
      <div className="relative w-full h-full">
        <div className="absolute -top-3 left-[15%] w-12 h-4 rounded-t-lg border-t-2 border-l-2 border-r-2 border-emerald-400/80 bg-neutral-950" />
        <div className="absolute -top-3 right-[15%] w-12 h-4 rounded-t-lg border-t-2 border-l-2 border-r-2 border-emerald-400/80 bg-neutral-950" />
        <div className="relative w-full h-full rounded-3xl border-2 border-emerald-400/80 overflow-hidden flex flex-col items-center justify-between bg-black shadow-[0_18px_42px_rgba(0,0,0,0.5)]">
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
      <div className="relative w-full h-full">
        <div className="absolute -top-3 left-[15%] w-12 h-4 rounded-t-lg border-t-2 border-l-2 border-r-2 border-neutral-300 bg-neutral-900" />
        <div className="absolute -top-3 right-[15%] w-12 h-4 rounded-t-lg border-t-2 border-l-2 border-r-2 border-neutral-300 bg-neutral-900" />
        <div className="relative w-full h-full rounded-3xl border-2 border-neutral-300 overflow-hidden flex flex-col items-center justify-between bg-neutral-900 shadow-[0_18px_42px_rgba(0,0,0,0.45)]">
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
      <div className="relative w-full h-full">
        <div className={`absolute -top-3 left-[15%] w-12 h-4 rounded-t-lg border-t-2 border-l-2 border-r-2 ${bg}`} />
        <div className={`absolute -top-3 right-[15%] w-12 h-4 rounded-t-lg border-t-2 border-l-2 border-r-2 ${bg}`} />
        <div className={`relative w-full h-full rounded-3xl border-2 overflow-hidden flex flex-col items-center justify-between p-6 ${bg} shadow-[0_18px_40px_rgba(0,0,0,0.3)]`}>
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
      <div className="relative w-full h-full">
        <div className={`absolute -top-3 left-[15%] w-12 h-4 rounded-t-lg border-t-2 border-l-2 border-r-2 ${bg}`} />
        <div className={`absolute -top-3 right-[15%] w-12 h-4 rounded-t-lg border-t-2 border-l-2 border-r-2 ${bg}`} />
        <div className={`relative w-full h-full rounded-3xl border-2 overflow-hidden flex flex-col items-center justify-between p-5 ${bg} shadow-[0_18px_40px_rgba(0,0,0,0.3)]`}>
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
      <div className="relative w-full h-full">
        <div className={`absolute -top-3 left-[15%] w-12 h-4 rounded-t-lg border-t-2 border-l-2 border-r-2 ${cls}`} />
        <div className={`absolute -top-3 right-[15%] w-12 h-4 rounded-t-lg border-t-2 border-l-2 border-r-2 ${cls}`} />
        <div className={`relative w-full h-full rounded-3xl border-2 flex flex-col items-center justify-between p-6 shadow-[0_18px_40px_rgba(0,0,0,0.28)] ${cls}`}>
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
      <div className="relative w-full h-full">
        <div className={`absolute -top-3 left-[15%] w-12 h-4 rounded-t-lg border-t-2 border-l-2 border-r-2 ${cls}`} />
        <div className={`absolute -top-3 right-[15%] w-12 h-4 rounded-t-lg border-t-2 border-l-2 border-r-2 ${cls}`} />
        <div className={`relative w-full h-full rounded-3xl border-2 flex flex-col items-center justify-between p-6 shadow-[0_18px_40px_rgba(0,0,0,0.28)] ${cls}`}>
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

  return (
    <div className="relative w-full h-full">
      <div
        style={{ backgroundColor: th.cardBg, borderColor: th.border }}
        className="absolute -top-3 left-[15%] w-12 h-4 rounded-t-lg border-t-2 border-l-2 border-r-2 transition-colors duration-700"
      />
      <div
        style={{ backgroundColor: th.cardBg, borderColor: th.border }}
        className="absolute -top-3 right-[15%] w-12 h-4 rounded-t-lg border-t-2 border-l-2 border-r-2 transition-colors duration-700"
      />
      <div
        style={{
          background: th.cardGradient || th.cardBg,
          borderColor: th.border,
          color: th.text,
        }}
        className="relative w-full h-full rounded-3xl border-2 flex flex-col justify-between items-center overflow-hidden shadow-[0_18px_42px_rgba(0,0,0,0.34)] transition-colors duration-700"
      >
        <div className="pt-8 sm:pt-10 px-6 flex flex-col items-center w-full text-center relative z-10">
          <h2 className="text-base sm:text-lg font-black tracking-widest uppercase">{card.dateText}</h2>
        </div>

        <div className="flex-1 flex flex-col items-center justify-center relative z-10 w-full mt-2 px-4">
          <div className="w-full flex justify-start pl-4 mb-[-0.5rem]">
            <span style={{ color: th.sub }} className="font-bold text-xs sm:text-sm tracking-widest uppercase">
              {card.eraId === 'present' ? 'Today' : 'Era'}
            </span>
          </div>
          <h1 className={`${numClass} font-black leading-none tracking-tighter text-center select-none`}>
            {card.displayCount}
          </h1>
          <div className="w-full flex justify-end pr-4 mt-[-0.4rem]">
            <span style={{ color: th.sub }} className="font-bold text-base sm:text-lg italic">
              {card.unit}
            </span>
          </div>
        </div>

        <div className="pb-6 sm:pb-8 flex justify-center w-full relative z-10">
          <div
            style={{ backgroundColor: th.cardBg, borderColor: th.border, color: th.text }}
            className="px-6 py-2 rounded-full border-2"
          >
            <span className="text-[10px] sm:text-xs font-bold tracking-[0.2em] uppercase">{card.pill}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function TimeLoopExperience({ active, isDarkMode = true }) {
  const [eraId, setEraId] = useState('present');
  const [cards, setCards] = useState(() => [makeNextCard(0, 'present', 0)]);
  const [activeWipe, setActiveWipe] = useState(null);
  // Instant hidden cut behind the full-screen final card curtain!
  const [galaxyCutReady, setGalaxyCutReady] = useState(false);
  const [galaxyTextPhase, setGalaxyTextPhase] = useState('hidden');

  const audioCtxRef = useRef(null);
  const eraIdRef = useRef('present');
  const cardIdxRef = useRef(0);
  const eraTickRef = useRef(0);
  const deckIntervalRef = useRef(null);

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
      img.src = encodeURI(src);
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

  useEffect(() => {
    if (!active) return;

    eraIdRef.current = 'present';
    cardIdxRef.current = 0;
    eraTickRef.current = 0;
    setEraId('present');
    setCards([makeNextCard(0, 'present', 0)]);
    setActiveWipe(null);
    setGalaxyCutReady(false);
    setGalaxyTextPhase('hidden');

    let cancelled = false;
    const timers = [];
    const schedule = (ms, fn) => {
      const t = setTimeout(() => {
        if (!cancelled) fn();
      }, ms);
      timers.push(t);
    };

    // Continuous smooth card-pouring interval (stops cleanly right behind the final curtain card!)
    deckIntervalRef.current = setInterval(() => {
      if (cancelled) return;
      cardIdxRef.current += 1;
      eraTickRef.current += 1;
      const next = makeNextCard(cardIdxRef.current, eraIdRef.current, eraTickRef.current);
      setCards((prev) => [...prev.slice(-8), next]);
    }, 64);

    // Schedule each themed era transition card with generous ~2.9s breathing gaps!
    WIPE_SCHEDULE.forEach((wipe) => {
      schedule(wipe.startMs, () => {
        setActiveWipe(wipe);
        playTransitionWhoosh(wipe.isFinal ? 2.4 : 1.75);

        const midpointMs = Math.round(wipe.durMs * 0.49);

        if (wipe.isFinal) {
          // Exact midpoint when the oversized final curtain card covers 100% of the screen:
          // 1) STOP background card-pouring timer immediately
          // 2) Instant swap behind the curtain -> pure Milky Way Galaxy only!
          schedule(midpointMs, () => {
            if (deckIntervalRef.current) {
              clearInterval(deckIntervalRef.current);
              deckIntervalRef.current = null;
            }
            setGalaxyCutReady(true);
            setEraId('cosmos');
          });
          // 3) After the final curtain drifts cleanly off-screen right, dissolve "14 Billion Years Ago" IN -> hold -> OUT
          schedule(wipe.durMs + 1200, () => setGalaxyTextPhase('in'));
          schedule(wipe.durMs + 1200 + 3600, () => setGalaxyTextPhase('out'));
        } else {
          // Exactly as each era card covers center, shift entire page + upcoming card deck to that era's theme!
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
      timers.forEach(clearTimeout);
      if (deckIntervalRef.current) {
        clearInterval(deckIntervalRef.current);
        deckIntervalRef.current = null;
      }
    };
  }, [active]);

  if (!active) return null;

  const activeTheme = getThemeColors(eraId, isDarkMode);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      style={{
        perspective: '1300px',
        backgroundColor: galaxyCutReady ? '#010208' : activeTheme.bg,
        transition: galaxyCutReady ? 'none' : 'background-color 0.85s ease-in-out',
      }}
      className="fixed inset-0 z-[400] overflow-hidden select-none touch-none flex items-center justify-center"
    >
      {/* Pure Approved Milky Way Galaxy & 6 Distinct Planets — mounted at full opacity BEHIND the final curtain card! */}
      {galaxyCutReady && (
        <div
          className="absolute inset-0 pointer-events-none overflow-hidden"
          style={{
            background:
              'radial-gradient(ellipse at 52% 48%, rgba(30,27,75,0.65) 0%, rgba(7,10,28,0.96) 55%, #010208 100%)',
          }}
        >
          <div
            className="absolute -left-[25%] top-[16%] w-[155vw] h-[48vh] -rotate-[26deg] opacity-75"
            style={{
              background:
                'linear-gradient(90deg, transparent 0%, rgba(56,189,248,0.16) 14%, rgba(129,140,248,0.28) 32%, rgba(251,191,36,0.28) 48%, rgba(244,114,182,0.26) 58%, rgba(99,102,241,0.25) 74%, rgba(14,165,233,0.14) 88%, transparent 100%)',
              filter: 'blur(38px)',
            }}
          />
          <div
            className="absolute left-[22%] top-[28%] w-[58vw] max-w-[440px] h-[28vh] -rotate-[26deg] opacity-65"
            style={{
              background:
                'radial-gradient(ellipse at center, rgba(254,243,199,0.42) 0%, rgba(245,158,11,0.22) 30%, rgba(192,132,252,0.16) 58%, transparent 82%)',
              filter: 'blur(30px)',
            }}
          />
          <div
            className="absolute -left-[10%] top-[36%] w-[125vw] h-[8vh] -rotate-[26deg] opacity-55"
            style={{
              background:
                'linear-gradient(90deg, transparent 5%, rgba(2,3,12,0.85) 30%, rgba(5,4,18,0.9) 52%, rgba(2,3,12,0.8) 76%, transparent 95%)',
              filter: 'blur(14px)',
            }}
          />

          {stars.map((s) => (
            <motion.div
              key={s.id}
              animate={{ opacity: [s.minOp, s.maxOp, s.minOp] }}
              transition={{ duration: s.dur, delay: s.delay, repeat: Infinity, ease: 'easeInOut' }}
              style={{
                left: s.left,
                top: s.top,
                width: s.size,
                height: s.size,
                backgroundColor: s.color,
                boxShadow: s.size >= 2.1 ? `0 0 ${s.size * 3}px ${s.color}` : undefined,
              }}
              className="absolute rounded-full"
            />
          ))}

          {/* Planet 6: Ultra-Far Pale Blue Dot */}
          <motion.div
            animate={{ x: [0, 3, 0], y: [0, -2, 0] }}
            transition={{ duration: 40, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute left-[46%] top-[16%] w-[18px] h-[18px] rounded-full opacity-80"
            style={{
              background: 'radial-gradient(circle at 30% 30%, #e0f2fe 0%, #38bdf8 48%, #0c4a6e 88%, #020617 100%)',
              boxShadow: '0 0 10px rgba(125,211,252,0.45)',
            }}
          />

          {/* Planet 5: Far Ruby-Gold Ringed Dwarf */}
          <motion.div
            animate={{ x: [0, 5, 0], y: [0, -4, 0], rotate: [12, 16, 12] }}
            transition={{ duration: 34, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute left-[11%] top-[12%] w-[58px] h-[58px] flex items-center justify-center opacity-90"
          >
            <div
              className="absolute w-[68px] h-[15px] rounded-[50%] border-[2.5px] border-rose-200/55"
              style={{ transform: 'rotate(20deg)', boxShadow: '0 0 8px rgba(251,113,133,0.35)' }}
            />
            <div
              className="w-[30px] h-[30px] rounded-full"
              style={{
                background: 'radial-gradient(circle at 32% 28%, #fecdd3 0%, #e11d48 45%, #4c0519 88%)',
                boxShadow: '0 0 16px rgba(244,63,94,0.38)',
              }}
            />
          </motion.div>

          {/* Planet 3: Vivid Amethyst-Violet Ice Giant */}
          <motion.div
            animate={{ x: [0, 11, 0], y: [0, -8, 0] }}
            transition={{ duration: 26, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute left-[6%] sm:left-[12%] top-[36%] w-[68px] sm:w-[82px] h-[68px] sm:h-[82px] rounded-full overflow-hidden"
            style={{
              background: 'radial-gradient(circle at 28% 26%, #f5d0fe 0%, #a855f7 32%, #4c1d95 68%, #0f0722 95%)',
              boxShadow: '0 0 28px rgba(192,132,252,0.42), inset -12px -12px 22px rgba(0,0,0,0.82)',
            }}
          >
            <div className="absolute inset-x-[-10%] top-[36%] h-3 bg-fuchsia-200/20 blur-[2.5px] rotate-[10deg]" />
            <div className="absolute inset-x-[-10%] top-[62%] h-2.5 bg-purple-100/18 blur-[2px] rotate-[10deg]" />
          </motion.div>

          {/* Planet 2: Radiant Emerald-Turquoise & Azure Ocean World */}
          <motion.div
            animate={{ x: [0, -10, 0], y: [0, 11, 0] }}
            transition={{ duration: 24, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute right-[8%] sm:right-[14%] bottom-[16%] w-[82px] sm:w-[98px] h-[82px] sm:h-[98px] rounded-full overflow-hidden"
            style={{
              background: 'radial-gradient(circle at 30% 28%, #a7f3d0 0%, #14b8a6 30%, #0369a1 64%, #082f49 92%)',
              boxShadow: '0 0 34px rgba(45,212,191,0.45), inset -14px -15px 26px rgba(0,0,0,0.80)',
            }}
          >
            <div className="absolute left-[14%] top-[24%] w-10 h-3 rounded-full bg-white/30 blur-[2.5px] -rotate-[12deg]" />
            <div className="absolute right-[10%] top-[54%] w-12 h-3.5 rounded-full bg-cyan-100/25 blur-[3px] rotate-[8deg]" />
          </motion.div>

          {/* Planet 1: Golden Honey Saturn-Style Ringed Gas Giant */}
          <motion.div
            animate={{ x: [-10, 14, -10], y: [-7, 9, -7], rotate: [-15, -10, -15] }}
            transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute right-[-4%] sm:right-[6%] top-[9%] sm:top-[11%] w-[210px] sm:w-[255px] h-[210px] sm:h-[255px] flex items-center justify-center"
          >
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
                boxShadow:
                  '0 0 46px rgba(251,191,36,0.38), inset -20px -22px 36px rgba(0,0,0,0.82), inset 8px 6px 20px rgba(254,249,199,0.5)',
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

          {/* Planet 4: Fiery Terracotta / Coral World */}
          <motion.div
            animate={{ x: [-5, 7, -5], y: [5, -6, 5] }}
            transition={{ duration: 30, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute -left-10 -bottom-8 sm:left-[3%] sm:bottom-[5%] w-[112px] sm:w-[138px] h-[112px] sm:h-[138px] rounded-full overflow-hidden"
            style={{
              background: 'radial-gradient(circle at 68% 26%, #fed7aa 0%, #f97316 28%, #be123c 62%, #2e0712 92%)',
              boxShadow: '0 0 38px rgba(249,115,22,0.34), inset 16px -18px 32px rgba(0,0,0,0.85)',
            }}
          />

          {/* "14 Billion Years Ago" dissolves IN after wipe clears, holds, then dissolves smoothly OUT */}
          <motion.div
            initial={false}
            animate={
              galaxyTextPhase === 'in'
                ? { opacity: 0.92, filter: 'blur(0px)', scale: 1 }
                : galaxyTextPhase === 'out'
                  ? { opacity: 0, filter: 'blur(10px)', scale: 1.04 }
                  : { opacity: 0, filter: 'blur(8px)', scale: 0.96 }
            }
            transition={{ duration: galaxyTextPhase === 'out' ? 1.8 : 1.6, ease: 'easeInOut' }}
            className="absolute inset-0 flex items-center justify-center px-6"
          >
            <span className="text-base sm:text-xl font-bold tracking-[0.38em] uppercase text-amber-100/90 drop-shadow-[0_0_24px_rgba(251,191,36,0.45)] text-center">
              14 Billion Years Ago
            </span>
          </motion.div>
        </div>
      )}

      {/* Time Loop Clocks & Orbiting Dial — UNMOUNTED immediately behind final curtain card! */}
      {!galaxyCutReady && (
        <div className="absolute inset-0 pointer-events-none">
          {FLOATING_CLOCKS.map((clk) => (
            <div key={clk.id} style={{ left: clk.left, top: clk.top }} className="absolute">
              <ReverseClock size={clk.size} dur={clk.dur} opacity={clk.opacity} color={activeTheme.clock} />
            </div>
          ))}

          <div className="absolute inset-0 flex items-center justify-center">
            <motion.svg
              viewBox="0 0 420 420"
              animate={{ rotate: -360 }}
              transition={{ duration: 7.5, repeat: Infinity, ease: 'linear' }}
              style={{ transformOrigin: '50% 50%' }}
              className="w-[96vw] max-w-[460px] h-auto opacity-30"
            >
              <circle cx="210" cy="210" r="196" fill="none" stroke={activeTheme.clock} strokeWidth="1.2" strokeDasharray="8 14" />
              <circle cx="210" cy="210" r="176" fill="none" stroke={activeTheme.clock} strokeWidth="1.6" strokeDasharray="48 16 12 16" />
            </motion.svg>
          </div>
        </div>
      )}

      {/* Continuous Pouring Card Stack — UNMOUNTED immediately behind final curtain card! */}
      {!galaxyCutReady && (
        <div className="relative z-10 w-[85vw] max-w-[340px] aspect-[3/4] max-h-[450px]">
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
                transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
                style={{ zIndex: 10 + i }}
                className="absolute inset-0"
              >
                <RealDeckCard card={card} isDarkMode={isDarkMode} />
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Themed Zero-G Transition Cards + Full-Screen Final "Very Very Long Ago…" Curtain Wipe */}
      <AnimatePresence>
        {activeWipe && (() => {
          const wt = ERA_THEMES[activeWipe.id] || ERA_THEMES.cosmos;
          const isFinal = activeWipe.isFinal;
          return (
            <motion.div
              key={activeWipe.id}
              initial={{
                x: isFinal ? '-155vw' : '-132vw',
                y: isFinal ? 0 : 42,
                rotateZ: isFinal ? -16 : -13,
                rotateY: isFinal ? 12 : 20,
                scale: isFinal ? 1 : 0.98,
                opacity: 1,
              }}
              animate={
                isFinal
                  ? {
                      x: ['-155vw', '-22vw', '0vw', '22vw', '155vw'],
                      y: [0, -10, 0, 10, 0],
                      rotateZ: [-16, -5, 0, 6, 16],
                      rotateY: [12, 4, 0, -4, -12],
                      scale: [1, 1.04, 1.08, 1.04, 1],
                      opacity: 1,
                    }
                  : {
                      x: ['-132vw', '-22vw', '0vw', '22vw', '132vw'],
                      y: [42, -18, 6, -12, 30],
                      rotateZ: [-13, -5, -2, 5, 11],
                      rotateY: [20, 6, 0, -6, -20],
                      scale: [0.98, 1.06, 1.1, 1.06, 0.96],
                      opacity: 1,
                    }
              }
              exit={{ opacity: 0 }}
              transition={{
                duration: activeWipe.durMs / 1000,
                times: [0, 0.28, 0.5, 0.72, 1],
                ease: [0.37, 0, 0.63, 1],
              }}
              style={{ transformStyle: 'preserve-3d' }}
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
                {/* Bespoke Era Artwork (Ice Age crystals, Dinosaurs volcano, Earth magma, etc.) */}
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
