import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import GandhiPic from './GandhiPic';
import { addDays, formatDate, getDaysRemaining } from '../utils/date';

// Preload special card artwork so reverse refill has zero white flash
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

// Seeded PRNG (Mulberry32) so star positions are genuinely organic — ZERO grid/line triplets!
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

// Deterministic fly-in origins so cards fall naturally onto the pile in reverse
const FLY_ORIGINS = [
  { x: '-65vw', y: '95vh',  rotStart: -32, rotLand: -2.0 },
  { x: '70vw',  y: '98vh',  rotStart: 30,  rotLand: 1.7 },
  { x: '-85vw', y: '40vh',  rotStart: -24, rotLand: -1.3 },
  { x: '85vw',  y: '35vh',  rotStart: 26,  rotLand: 2.0 },
  { x: '-35vw', y: '105vh', rotStart: -16, rotLand: 0.8 },
  { x: '40vw',  y: '105vh', rotStart: 18,  rotLand: -1.0 },
];

// Single UNINTERRUPTED continuous reverse deck:
// 0..99    -> real Dec 31, 2026 .. Sep 23, 2026 (with real Special Card final faces!)
// 100..343 -> continuous unbroken refill flowing past 2020 -> 2000 -> 1900 -> 2nd Century -> Very Very Long Ago / 14B YA!
const buildContinuousDeck = () => {
  const deck = [];
  const pushCard = (data) => {
    const idx = deck.length;
    deck.push({
      id: `d-${idx}`,
      index: idx,
      fly: FLY_ORIGINS[idx % FLY_ORIGINS.length],
      ...data,
    });
  };

  // Segment 0: Real 100 days (Dec 31 -> Sep 23, 2026)
  const start2026 = new Date(2026, 11, 31);
  start2026.setHours(0, 0, 0, 0);
  for (let i = 0; i < 100; i++) {
    const d = addDays(start2026, -i);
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

    pushCard({
      dateText: formatDate(d),
      displayCount: String(getDaysRemaining(d)),
      unit: 'th day',
      pill: 'To reach 2027',
      special,
      eraLevel: 0,
    });
  }

  // Segment 1: Past Day 100 -> 2020 (48 continuous cards)
  for (let i = 0; i < 14; i++) {
    const d = addDays(start2026, -(100 + i));
    pushCard({
      dateText: formatDate(d),
      displayCount: String(getDaysRemaining(d)),
      unit: 'th day',
      pill: 'To reach 2027',
      special: null,
      eraLevel: 0.14,
    });
  }
  const base2020 = new Date(2020, 9, 14);
  for (let i = 0; i < 34; i++) {
    const d = addDays(base2020, -i);
    pushCard({
      dateText: `${formatDate(d)} · ${d.getFullYear()}`,
      displayCount: fmtNum(daysTo2027(d.getFullYear(), d.getMonth(), d.getDate())),
      unit: 'days left',
      pill: '2020 Timeline',
      special: null,
      eraLevel: 0.25,
    });
  }

  // Segment 2: 2000 Millennium Era (48 continuous cards)
  const base2000 = new Date(2000, 0, 1);
  for (let i = 0; i < 48; i++) {
    const d = addDays(base2000, -i);
    pushCard({
      dateText: `${formatDate(d)} · ${d.getFullYear()}`,
      displayCount: fmtNum(daysTo2027(d.getFullYear(), d.getMonth(), d.getDate())),
      unit: 'days left',
      pill: '2000 Timeline',
      special: null,
      eraLevel: 0.46,
    });
  }

  // Segment 3: 1900s Era (48 continuous cards)
  const base1900 = new Date(1900, 0, 1);
  for (let i = 0; i < 48; i++) {
    const d = addDays(base1900, -i);
    pushCard({
      dateText: `${formatDate(d)} · ${d.getFullYear()}`,
      displayCount: fmtNum(daysTo2027(d.getFullYear(), d.getMonth(), d.getDate())),
      unit: 'days left',
      pill: '1900s Timeline',
      special: null,
      eraLevel: 0.66,
    });
  }

  // Segment 4: 2nd Century / 150 AD (48 continuous cards)
  for (let i = 0; i < 48; i++) {
    const yr = 150 - i;
    pushCard({
      dateText: `2nd Century · ${yr} AD`,
      displayCount: fmtNum(685570 + i * 365),
      unit: 'days ago',
      pill: 'Ancient Timeline',
      special: null,
      eraLevel: 0.84,
    });
  }

  // Segment 5: Deep Time -> 14 Billion Years Ago (52 continuous cards under final rotating card)
  const cosmicLabels = [
    '65M YA', '120M YA', '250M YA', '450M YA', '800M YA', '1.5B YA',
    '2.8B YA', '4.6B YA', '6.2B YA', '8.4B YA', '10.1B YA', '12.5B YA',
  ];
  for (let i = 0; i < 52; i++) {
    const frac = i / 51;
    const yearsVal = (0.065 + frac * 13.935).toFixed(1);
    const label = i < 12 ? cosmicLabels[i] : `${yearsVal}B YA`;
    pushCard({
      dateText: i >= 42 ? 'Origin of Time' : 'Deep Time',
      displayCount: i >= 48 ? '14B' : label.replace(' YA', ''),
      unit: i >= 48 ? 'years ago' : 'ago',
      pill: '14 Billion Years Ago',
      special: null,
      eraLevel: 0.88 + frac * 0.12,
    });
  }

  return deck;
};

const REVERSE_DECK = buildContinuousDeck();

// Larger, clearly readable (~3.1s) zero-G transition cards + Final rotating "Very Very Long Ago..." card (~3.9s)
const FLOATING_WIPES = [
  { id: 'w-2020', triggerAt: 100, label: '2020',                 sub: 'Rewinding Era',   tone: 0.18, dur: 3.1,  isFinal: false },
  { id: 'w-2000', triggerAt: 148, label: '2000',                 sub: 'Millennium Back', tone: 0.40, dur: 3.1,  isFinal: false },
  { id: 'w-1900', triggerAt: 196, label: '1900',                 sub: 'Century Back',    tone: 0.62, dur: 3.1,  isFinal: false },
  { id: 'w-2nd',  triggerAt: 244, label: '2nd Century',          sub: '150 AD',          tone: 0.80, dur: 3.1,  isFinal: false },
  { id: 'w-very', triggerAt: 292, label: 'Very Very Long Ago…',  sub: 'Before Time',     tone: 1.0,  dur: 3.9,  isFinal: true },
];

// Interpolate natural RGB color toward deep midnight cosmic indigo-slate (#060919)
const lerp = (a, b, t) => Math.round(a + (b - a) * t);
const getCardSurfaceStyle = (t, isDarkMode) => {
  const c = Math.max(0, Math.min(1, t));
  if (isDarkMode) {
    const bg = `rgb(${lerp(23, 6, c)}, ${lerp(23, 9, c)}, ${lerp(23, 28, c)})`;
    const border = `rgba(${lerp(212, 165, c)}, ${lerp(212, 210, c)}, ${lerp(216, 255, c)}, ${(0.88 - c * 0.36).toFixed(2)})`;
    const text = `rgb(${lerp(245, 240, c)}, ${lerp(245, 245, c)}, ${lerp(245, 255, c)})`;
    const sub = `rgb(${lerp(163, 165, c)}, ${lerp(163, 195, c)}, ${lerp(163, 238, c)})`;
    return { bg, border, text, sub };
  }
  const bg = `rgb(${lerp(255, 6, c)}, ${lerp(255, 9, c)}, ${lerp(255, 28, c)})`;
  const border = `rgba(${lerp(38, 165, c)}, ${lerp(38, 210, c)}, ${lerp(38, 255, c)}, ${(0.95 - c * 0.42).toFixed(2)})`;
  const text = `rgb(${lerp(38, 240, c)}, ${lerp(38, 245, c)}, ${lerp(38, 255, c)})`;
  const sub = `rgb(${lerp(115, 165, c)}, ${lerp(115, 195, c)}, ${lerp(115, 238, c)})`;
  return { bg, border, text, sub };
};

// Clearly visible scattered reverse-spinning analog clocks
const FLOATING_CLOCKS = [
  { id: 'clk-1', left: '5%',  top: '8%',  size: 88, opacity: 0.38, dur: 2.1 },
  { id: 'clk-2', left: '76%', top: '12%', size: 70, opacity: 0.34, dur: 1.55 },
  { id: 'clk-3', left: '7%',  top: '70%', size: 96, opacity: 0.32, dur: 2.9 },
  { id: 'clk-4', left: '78%', top: '67%', size: 80, opacity: 0.36, dur: 1.85 },
  { id: 'clk-5', left: '44%', top: '5%',  size: 54, opacity: 0.28, dur: 1.3 },
  { id: 'clk-6', left: '32%', top: '81%', size: 62, opacity: 0.28, dur: 2.4 },
];

const REVERSE_TICK_MARKS = Array.from({ length: 12 }, (_, i) => i * 30);

function ReverseClock({ size, dur, opacity, color }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" style={{ opacity }} className="pointer-events-none select-none">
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
      <motion.line
        x1="50"
        y1="50"
        x2="50"
        y2="28"
        stroke={color}
        strokeWidth="3.4"
        strokeLinecap="round"
        style={{ originX: '50px', originY: '50px' }}
        animate={{ rotate: [0, -360] }}
        transition={{ duration: dur * 3.2, repeat: Infinity, ease: 'linear' }}
      />
      <motion.line
        x1="50"
        y1="50"
        x2="50"
        y2="15"
        stroke={color}
        strokeWidth="2.2"
        strokeLinecap="round"
        style={{ originX: '50px', originY: '50px' }}
        animate={{ rotate: [0, -360] }}
        transition={{ duration: dur, repeat: Infinity, ease: 'linear' }}
      />
      <circle cx="50" cy="50" r="3.4" fill={color} />
    </svg>
  );
}

// Renders each real calendar card (normal with smooth color shift OR real special final face!)
function RealDeckCard({ card, isDarkMode }) {
  const s = getCardSurfaceStyle(card.eraLevel || 0, isDarkMode);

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
    numLen >= 7
      ? 'text-[3.4rem] sm:text-[4.2rem]'
      : numLen >= 5
        ? 'text-[4.2rem] sm:text-[5rem]'
        : numLen >= 4
          ? 'text-[5.2rem] sm:text-[6.2rem]'
          : 'text-[7.5rem] sm:text-[9.5rem]';

  return (
    <div className="relative w-full h-full">
      <div
        style={{ backgroundColor: s.bg, borderColor: s.border }}
        className="absolute -top-3 left-[15%] w-12 h-4 rounded-t-lg border-t-2 border-l-2 border-r-2 transition-colors duration-300"
      />
      <div
        style={{ backgroundColor: s.bg, borderColor: s.border }}
        className="absolute -top-3 right-[15%] w-12 h-4 rounded-t-lg border-t-2 border-l-2 border-r-2 transition-colors duration-300"
      />
      <div
        style={{ backgroundColor: s.bg, borderColor: s.border, color: s.text }}
        className="relative w-full h-full rounded-3xl border-2 flex flex-col justify-between items-center overflow-hidden shadow-[0_16px_38px_rgba(0,0,0,0.28)] transition-colors duration-300"
      >
        <div className="pt-8 sm:pt-10 px-6 flex flex-col items-center w-full text-center">
          <h2 className="text-base sm:text-lg font-black tracking-widest uppercase">{card.dateText}</h2>
        </div>

        <div className="flex-1 flex flex-col items-center justify-center relative w-full mt-2 px-4">
          <div className="w-full flex justify-start pl-4 mb-[-0.5rem]">
            <span style={{ color: s.sub }} className="font-bold text-xs sm:text-sm tracking-widest uppercase">
              {card.eraLevel > 0.2 ? 'Era' : 'Today'}
            </span>
          </div>
          <h1 className={`${numClass} font-black leading-none tracking-tighter text-center select-none`}>
            {card.displayCount}
          </h1>
          <div className="w-full flex justify-end pr-4 mt-[-0.4rem]">
            <span style={{ color: s.sub }} className="font-bold text-base sm:text-lg italic">
              {card.unit}
            </span>
          </div>
        </div>

        <div className="pb-6 sm:pb-8 flex justify-center w-full">
          <div
            style={{ backgroundColor: s.bg, borderColor: s.border, color: s.text }}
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
  const [landedCount, setLandedCount] = useState(1);
  const [activeWipe, setActiveWipe] = useState(null);
  const [galaxyOpen, setGalaxyOpen] = useState(false); // ONLY blooms open when final "Very Very Long Ago..." card passes!

  const audioCtxRef = useRef(null);
  const droneNodesRef = useRef(null);

  // Truly organic, randomly scattered stars (Mulberry32 PRNG — ZERO lined-up rows!)
  const stars = useMemo(() => {
    const rng = createRng(20271231);
    const palette = ['#ffffff', '#e0f2fe', '#fef3c7', '#fde68a', '#ddd6fe', '#ffffff', '#ffffff'];
    const list = [];

    // 115 full-sky random stars with natural size distribution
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

    // 65 extra fine dust stars clustered naturally along the diagonal Milky Way ribbon!
    for (let i = 0; i < 65; i++) {
      const u = rng(); // along the ribbon (top-left -> bottom-right)
      const spread = (rng() + rng() + rng() - 1.5) * 18; // Gaussian-like scatter perpendicular to band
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

  const ensureAudio = () => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!audioCtxRef.current) audioCtxRef.current = new AudioCtx();
      if (audioCtxRef.current.state === 'suspended') audioCtxRef.current.resume().catch(() => {});
      return audioCtxRef.current;
    } catch (_) {
      return null;
    }
  };

  const startDrone = () => {
    const ctx = ensureAudio();
    if (!ctx || droneNodesRef.current) return;
    try {
      const master = ctx.createGain();
      master.gain.setValueAtTime(0.0001, ctx.currentTime);
      master.gain.linearRampToValueAtTime(0.06, ctx.currentTime + 2.2);
      master.connect(ctx.destination);

      const osc1 = ctx.createOscillator();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(55, ctx.currentTime);
      const osc2 = ctx.createOscillator();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(82.4, ctx.currentTime);

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(180, ctx.currentTime);

      osc1.connect(lp);
      osc2.connect(lp);
      lp.connect(master);

      osc1.start();
      osc2.start();
      droneNodesRef.current = { osc1, osc2, lp, master };
    } catch (_) {}
  };

  const stopDrone = () => {
    const n = droneNodesRef.current;
    if (!n) return;
    try {
      n.osc1.stop();
      n.osc2.stop();
    } catch (_) {}
    droneNodesRef.current = null;
  };

  const playCardLandTick = (isSpecial = false) => {
    const ctx = audioCtxRef.current;
    if (!ctx || ctx.state !== 'running') return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = isSpecial ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(isSpecial ? 240 : 170 + Math.random() * 40, now);
      osc.frequency.exponentialRampToValueAtTime(isSpecial ? 95 : 68, now + 0.045);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(isSpecial ? 0.045 : 0.018, now + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.055);
    } catch (_) {}
  };

  const playZeroGSwoosh = (dur = 1.9) => {
    const ctx = audioCtxRef.current;
    if (!ctx || ctx.state !== 'running') return;
    try {
      const now = ctx.currentTime;
      const bufSize = Math.floor(ctx.sampleRate * dur);
      const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource();
      src.buffer = buf;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(140, now);
      filter.frequency.exponentialRampToValueAtTime(520, now + dur * 0.5);
      filter.frequency.exponentialRampToValueAtTime(120, now + dur);
      filter.Q.setValueAtTime(1.5, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.045, now + dur * 0.45);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
    } catch (_) {}
  };

  useEffect(() => {
    if (!active) {
      stopDrone();
      return;
    }

    startDrone();
    setLandedCount(1);
    setActiveWipe(null);
    setGalaxyOpen(false);

    let cancelled = false;
    const timers = [];
    const schedule = (ms, fn) => {
      const t = setTimeout(() => {
        if (!cancelled) fn();
      }, ms);
      timers.push(t);
    };

    const CARD_INTERVAL = 68;
    const wipeMap = new Map(FLOATING_WIPES.map((w) => [w.triggerAt, w]));

    for (let i = 1; i < REVERSE_DECK.length; i++) {
      schedule(i * CARD_INTERVAL, () => {
        setLandedCount(i + 1);
        const card = REVERSE_DECK[i];
        if (card.special || i % 2 === 0) {
          playCardLandTick(Boolean(card.special));
        }

        const wipe = wipeMap.get(i);
        if (wipe) {
          setActiveWipe(wipe);
          playZeroGSwoosh(wipe.isFinal ? 2.4 : 1.9);
          if (droneNodesRef.current && audioCtxRef.current) {
            try {
              droneNodesRef.current.lp.frequency.setTargetAtTime(
                180 + wipe.tone * 280,
                audioCtxRef.current.currentTime,
                1.2
              );
            } catch (_) {}
          }

          // Only OPEN the full Milky Way Galaxy when the final "Very Very Long Ago..." rotating card sweeps across center!
          if (wipe.isFinal) {
            schedule(1850, () => setGalaxyOpen(true));
          }

          schedule(Math.round(wipe.dur * 1000) + 120, () => {
            setActiveWipe((cur) => (cur?.id === wipe.id ? null : cur));
          });
        }
      });
    }

    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
      stopDrone();
    };
  }, [active]);

  if (!active) return null;

  // Smooth darkness/indigo color shift behind cards from Day 100 -> final card (NO planets revealed yet!)
  const darkShift = Math.max(0, Math.min(1, (landedCount - 100) / 192));
  const bgStyle = isDarkMode
    ? `rgb(${lerp(0, 2, darkShift)}, ${lerp(0, 3, darkShift)}, ${lerp(0, 12, darkShift)})`
    : `rgb(${lerp(245, 2, darkShift)}, ${lerp(245, 3, darkShift)}, ${lerp(245, 12, darkShift)})`;

  const visibleStack = REVERSE_DECK.slice(Math.max(0, landedCount - 9), landedCount);
  const clockColor = isDarkMode || darkShift > 0.35 ? '#cbd5e1' : '#334155';
  const showInitialRewindCue = landedCount <= 42;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      style={{ perspective: '1300px', backgroundColor: bgStyle, transition: 'background-color 0.55s linear' }}
      className="fixed inset-0 z-[400] overflow-hidden select-none touch-none flex items-center justify-center"
    >
      {/* Full Milky Way Galaxy & Unique Multi-Distance Planets — opens ONLY when "Very Very Long Ago..." card passes! */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: galaxyOpen ? 1 : 0 }}
        transition={{ duration: 2.2, ease: 'easeInOut' }}
        className="absolute inset-0 pointer-events-none overflow-hidden"
        style={{
          background:
            'radial-gradient(ellipse at 52% 48%, rgba(30,27,75,0.65) 0%, rgba(7,10,28,0.96) 55%, #010208 100%)',
        }}
      >
        {/* Realistic Diagonal Milky Way Galaxy Ribbon (warm golden core + violet/blue outer arms + dust rift!) */}
        <div
          className="absolute -left-[25%] top-[16%] w-[155vw] h-[48vh] -rotate-[26deg] opacity-75"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, rgba(56,189,248,0.16) 14%, rgba(129,140,248,0.28) 32%, rgba(251,191,36,0.28) 48%, rgba(244,114,182,0.26) 58%, rgba(99,102,241,0.25) 74%, rgba(14,165,233,0.14) 88%, transparent 100%)',
            filter: 'blur(38px)',
          }}
        />
        {/* Luminous Milky Way Core Bulge */}
        <div
          className="absolute left-[22%] top-[28%] w-[58vw] max-w-[440px] h-[28vh] -rotate-[26deg] opacity-65"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(254,243,199,0.42) 0%, rgba(245,158,11,0.22) 30%, rgba(192,132,252,0.16) 58%, transparent 82%)',
            filter: 'blur(30px)',
          }}
        />
        {/* Subtle Dark Cosmic Dust Lane running along the Milky Way center */}
        <div
          className="absolute -left-[10%] top-[36%] w-[125vw] h-[8vh] -rotate-[26deg] opacity-55"
          style={{
            background:
              'linear-gradient(90deg, transparent 5%, rgba(2,3,12,0.85) 30%, rgba(5,4,18,0.9) 52%, rgba(2,3,12,0.8) 76%, transparent 95%)',
            filter: 'blur(14px)',
          }}
        />

        {/* Truly Organic Randomly Scattered Multi-Size & Multi-Color Stars (ZERO grid lines!) */}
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

        {/* Ultra-Far Planet 6: Tiny Pale Blue Dot / Distant Pearl Moon (farthest depth) */}
        <motion.div
          animate={{ x: [0, 3, 0], y: [0, -2, 0] }}
          transition={{ duration: 40, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute left-[46%] top-[16%] w-[18px] h-[18px] rounded-full opacity-80"
          style={{
            background: 'radial-gradient(circle at 30% 30%, #e0f2fe 0%, #38bdf8 48%, #0c4a6e 88%, #020617 100%)',
            boxShadow: '0 0 10px rgba(125,211,252,0.45)',
          }}
        />

        {/* Far Distance Planet 5: Bright Ruby-Gold Ringed Dwarf (upper-left far back) */}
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

        {/* Mid-Distance Planet 3: Vivid Amethyst-Violet Ice Giant (mid-left) */}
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

        {/* Mid-Ground Planet 2: Radiant Emerald-Turquoise & Azure Ocean World (lower-right) */}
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

        {/* Foreground Giant Planet 1: Golden Honey Saturn-Style Ringed Gas Giant (upper-right) */}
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

        {/* Close Edge Accent Planet 4: Fiery Terracotta / Coral Sunlit World (lower-left corner) */}
        <motion.div
          animate={{ x: [-5, 7, -5], y: [5, -6, 5] }}
          transition={{ duration: 30, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -left-10 -bottom-8 sm:left-[3%] sm:bottom-[5%] w-[112px] sm:w-[138px] h-[112px] sm:h-[138px] rounded-full overflow-hidden"
          style={{
            background: 'radial-gradient(circle at 68% 26%, #fed7aa 0%, #f97316 28%, #be123c 62%, #2e0712 92%)',
            boxShadow: '0 0 38px rgba(249,115,22,0.34), inset 16px -18px 32px rgba(0,0,0,0.85)',
          }}
        />

        {/* Quiet cosmic label after full galaxy opens */}
        <motion.div
          animate={{ opacity: galaxyOpen ? 0.85 : 0 }}
          transition={{ duration: 1.6, delay: 0.9 }}
          className="absolute bottom-[9%] inset-x-0 text-center px-6"
        >
          <span className="text-[11px] sm:text-xs font-bold tracking-[0.38em] uppercase text-amber-100/85 drop-shadow-[0_0_12px_rgba(251,191,36,0.4)]">
            14 Billion Years Ago
          </span>
        </motion.div>
      </motion.div>

      {/* Clearly Visible Looping Reverse-Spinning Clocks + Orbiting Reverse Dial Ring */}
      <div
        className="absolute inset-0 pointer-events-none transition-opacity duration-1000"
        style={{ opacity: galaxyOpen ? 0.1 : 1 }}
      >
        {FLOATING_CLOCKS.map((clk) => (
          <div key={clk.id} style={{ left: clk.left, top: clk.top }} className="absolute">
            <ReverseClock size={clk.size} dur={clk.dur} opacity={clk.opacity} color={clockColor} />
          </div>
        ))}

        {/* Orbiting counter-clockwise rewind dial behind the center stack so reverse-time feels instant */}
        <div className="absolute inset-0 flex items-center justify-center">
          <motion.svg
            viewBox="0 0 420 420"
            animate={{ rotate: -360 }}
            transition={{ duration: 7.5, repeat: Infinity, ease: 'linear' }}
            className="w-[96vw] max-w-[460px] h-auto opacity-30"
          >
            <circle cx="210" cy="210" r="196" fill="none" stroke={clockColor} strokeWidth="1.2" strokeDasharray="8 14" />
            <circle cx="210" cy="210" r="176" fill="none" stroke={clockColor} strokeWidth="1.6" strokeDasharray="48 16 12 16" />
          </motion.svg>
        </div>
      </div>

      {/* Early Rewind Cue Whisper (first ~2.8s only, disappears cleanly!) */}
      <AnimatePresence>
        {showInitialRewindCue && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: [0.35, 0.9, 0.35], y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 1.1, repeat: Infinity, ease: 'easeInOut' }}
            style={{ color: clockColor }}
            className="fixed top-[9%] inset-x-0 z-[420] text-center pointer-events-none"
          >
            <span className="text-[11px] font-black tracking-[0.34em] uppercase">
              ◀◀ Rewinding Time
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Continuous Unbroken Reverse Card Stack — softly dissolves right as "Very Very Long Ago..." opens the galaxy! */}
      <motion.div
        animate={{
          opacity: galaxyOpen ? 0 : 1,
          scale: galaxyOpen ? 0.84 : 1,
        }}
        transition={{ duration: 1.6, ease: 'easeOut' }}
        className="relative z-10 w-[85vw] max-w-[340px] aspect-[3/4] max-h-[450px]"
      >
        {visibleStack.map((card, i) => {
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
              transition={{
                duration: 0.38,
                ease: [0.22, 1, 0.36, 1],
              }}
              style={{ zIndex: 10 + i }}
              className="absolute inset-0"
            >
              <RealDeckCard card={card} isDarkMode={isDarkMode} />
            </motion.div>
          );
        })}
      </motion.div>

      {/* Bigger, Clearer, Slower (~3.1s) Zero-G Floating Transition Cards + Rotating Final "Very Very Long Ago..." (~3.9s) */}
      <AnimatePresence>
        {activeWipe && (() => {
          const ws = getCardSurfaceStyle(activeWipe.tone, isDarkMode);
          const isFinal = activeWipe.isFinal;
          return (
            <motion.div
              key={activeWipe.id}
              initial={{
                x: '-128vw',
                y: 44,
                rotateZ: isFinal ? -24 : -14,
                rotateY: 20,
                scale: 0.95,
                opacity: 0.92,
              }}
              animate={
                isFinal
                  ? {
                      x: ['-128vw', '-32vw', '0vw', '34vw', '128vw'],
                      y: [44, -26, 8, -22, 34],
                      rotateZ: [-24, -10, 4, 20, 38],
                      rotateY: [22, 10, 0, -14, -28],
                      scale: [0.95, 1.02, 1.06, 1.0, 0.9],
                      opacity: [0.88, 1, 1, 0.96, 0.72],
                    }
                  : {
                      x: ['-128vw', '-24vw', '0vw', '22vw', '128vw'],
                      y: [44, -18, 6, -12, 30],
                      rotateZ: [-14, -6, -2, 5, 12],
                      rotateY: [20, 6, 0, -6, -20],
                      scale: [0.95, 1.02, 1.05, 1.02, 0.93],
                      opacity: [0.86, 1, 1, 1, 0.82],
                    }
              }
              exit={{ opacity: 0 }}
              transition={{
                duration: activeWipe.dur,
                times: isFinal ? [0, 0.28, 0.5, 0.74, 1] : [0, 0.26, 0.5, 0.74, 1],
                ease: [0.37, 0, 0.63, 1],
              }}
              style={{ transformStyle: 'preserve-3d' }}
              className="fixed inset-0 z-[430] pointer-events-none flex items-center justify-center"
            >
              <div
                style={{ backgroundColor: ws.bg, borderColor: ws.border, color: ws.text }}
                className="relative w-[92vw] max-w-[460px] h-[75vh] max-h-[630px] rounded-[38px] border-[2.5px] flex flex-col items-center justify-center shadow-[0_34px_80px_rgba(0,0,0,0.52)]"
              >
                <div
                  style={{ backgroundColor: ws.bg, borderColor: ws.border }}
                  className="absolute -top-5 left-[16%] w-20 h-6 rounded-t-xl border-t-[2.5px] border-l-[2.5px] border-r-[2.5px]"
                />
                <div
                  style={{ backgroundColor: ws.bg, borderColor: ws.border }}
                  className="absolute -top-5 right-[16%] w-20 h-6 rounded-t-xl border-t-[2.5px] border-l-[2.5px] border-r-[2.5px]"
                />

                <div className="relative z-10 text-center px-8">
                  <div
                    style={{ color: ws.sub }}
                    className="text-xs sm:text-sm font-bold tracking-[0.38em] uppercase mb-3"
                  >
                    {activeWipe.sub}
                  </div>
                  <div
                    className={`font-black tracking-tight leading-tight ${
                      isFinal ? 'text-4xl sm:text-6xl' : 'text-6xl sm:text-8xl'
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
