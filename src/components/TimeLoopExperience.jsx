import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import GandhiPic from './GandhiPic';
import { addDays, formatDate, getDaysRemaining } from '../utils/date';

// Preload special card artwork so fast reverse refill has zero white flash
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
// 0..99   -> real Dec 31, 2026 .. Sep 23, 2026 (with real Special Card final faces!)
// 100..end -> continuous unbroken refill flowing past 2020 -> 2000 -> 1900 -> 2nd Century -> 14.10B YA!
// ZERO stalls! Even while a zero-G transition card drifts across, cards keep stacking underneath!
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

  // Segment 1: Break right past Day 100 -> into 2020 (34 continuous cards)
  for (let i = 0; i < 12; i++) {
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
  for (let i = 0; i < 22; i++) {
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

  // Segment 2: 2000 Millennium Era (34 continuous cards)
  const base2000 = new Date(2000, 0, 1);
  for (let i = 0; i < 34; i++) {
    const d = addDays(base2000, -i);
    pushCard({
      dateText: `${formatDate(d)} · ${d.getFullYear()}`,
      displayCount: fmtNum(daysTo2027(d.getFullYear(), d.getMonth(), d.getDate())),
      unit: 'days left',
      pill: '2000 Timeline',
      special: null,
      eraLevel: 0.45,
    });
  }

  // Segment 3: 1900s Era (34 continuous cards)
  const base1900 = new Date(1900, 0, 1);
  for (let i = 0; i < 34; i++) {
    const d = addDays(base1900, -i);
    pushCard({
      dateText: `${formatDate(d)} · ${d.getFullYear()}`,
      displayCount: fmtNum(daysTo2027(d.getFullYear(), d.getMonth(), d.getDate())),
      unit: 'days left',
      pill: '1900s Timeline',
      special: null,
      eraLevel: 0.65,
    });
  }

  // Segment 4: 2nd Century / 150 AD (34 continuous cards)
  for (let i = 0; i < 34; i++) {
    const yr = 150 - i;
    pushCard({
      dateText: `2nd Century · ${yr} AD`,
      displayCount: fmtNum(685570 + i * 365),
      unit: 'days ago',
      pill: 'Ancient Timeline',
      special: null,
      eraLevel: 0.82,
    });
  }

  // Segment 5: Deep Cosmic Time -> 14.10B YA (34 continuous cards fading into galaxy!)
  const cosmicLabels = [
    '65M YA', '120M YA', '250M YA', '450M YA', '800M YA', '1.5B YA',
    '2.8B YA', '4.6B YA', '6.2B YA', '8.4B YA', '10.1B YA', '12.5B YA',
  ];
  for (let i = 0; i < 34; i++) {
    const frac = i / 33;
    const yearsVal = (0.065 + frac * 14.035).toFixed(2);
    const label = i < 12 ? cosmicLabels[i] : `${yearsVal}B YA`;
    pushCard({
      dateText: i >= 28 ? 'Origin of Time' : 'Deep Time',
      displayCount: i >= 32 ? '14.10B' : label.replace(' YA', ''),
      unit: i >= 32 ? 'years ago' : 'ago',
      pill: '14.10B YA',
      special: null,
      eraLevel: 0.86 + frac * 0.14,
    });
  }

  return deck;
};

const REVERSE_DECK = buildContinuousDeck();

// Zero-gravity floating transition cards triggered SEAMLESSLY along the unbroken deck index!
const FLOATING_WIPES = [
  { id: 'w-2020',   triggerAt: 100, label: '2020',        sub: 'Era Shift',     tone: 0.18 },
  { id: 'w-2000',   triggerAt: 134, label: '2000',        sub: 'Millennium',    tone: 0.40 },
  { id: 'w-1900',   triggerAt: 168, label: '1900',        sub: 'Century Back',  tone: 0.62 },
  { id: 'w-2nd',    triggerAt: 202, label: '2nd Century', sub: '150 AD',        tone: 0.80 },
  { id: 'w-cosmic', triggerAt: 236, label: '14.10B YA',   sub: 'Origin of Time', tone: 1.0 },
];

// Interpolate natural RGB color toward deep galaxy indigo-slate (#0b1026) as spaceProgress goes 0 -> 1
const lerp = (a, b, t) => Math.round(a + (b - a) * t);
const getCardSurfaceStyle = (t, isDarkMode) => {
  const c = Math.max(0, Math.min(1, t));
  if (isDarkMode) {
    const bg = `rgb(${lerp(23, 8, c)}, ${lerp(23, 12, c)}, ${lerp(23, 34, c)})`;
    const border = `rgba(${lerp(212, 125, c)}, ${lerp(212, 211, c)}, ${lerp(216, 252, c)}, ${(0.88 - c * 0.42).toFixed(2)})`;
    const text = `rgb(${lerp(245, 224, c)}, ${lerp(245, 242, c)}, ${lerp(245, 254, c)})`;
    const sub = `rgb(${lerp(163, 148, c)}, ${lerp(163, 184, c)}, ${lerp(163, 230, c)})`;
    return { bg, border, text, sub };
  }
  const bg = `rgb(${lerp(255, 8, c)}, ${lerp(255, 12, c)}, ${lerp(255, 34, c)})`;
  const border = `rgba(${lerp(38, 125, c)}, ${lerp(38, 211, c)}, ${lerp(38, 252, c)}, ${(0.95 - c * 0.48).toFixed(2)})`;
  const text = `rgb(${lerp(38, 224, c)}, ${lerp(38, 242, c)}, ${lerp(38, 254, c)})`;
  const sub = `rgb(${lerp(115, 148, c)}, ${lerp(115, 184, c)}, ${lerp(115, 230, c)})`;
  return { bg, border, text, sub };
};

// Scattered looping reverse-spinning analog clocks
const FLOATING_CLOCKS = [
  { id: 'clk-1', left: '6%',  top: '10%', size: 80, opacity: 0.24, dur: 2.3 },
  { id: 'clk-2', left: '78%', top: '13%', size: 64, opacity: 0.20, dur: 1.7 },
  { id: 'clk-3', left: '9%',  top: '72%', size: 90, opacity: 0.19, dur: 3.1 },
  { id: 'clk-4', left: '79%', top: '69%', size: 74, opacity: 0.22, dur: 2.0 },
  { id: 'clk-5', left: '46%', top: '6%',  size: 48, opacity: 0.15, dur: 1.4 },
  { id: 'clk-6', left: '34%', top: '83%', size: 56, opacity: 0.15, dur: 2.6 },
];

const REVERSE_TICK_MARKS = Array.from({ length: 12 }, (_, i) => i * 30);

function ReverseClock({ size, dur, opacity, color }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" style={{ opacity }} className="pointer-events-none select-none">
      <circle cx="50" cy="50" r="45" fill="none" stroke={color} strokeWidth="2.2" />
      <circle cx="50" cy="50" r="40" fill="none" stroke={color} strokeWidth="0.7" strokeDasharray="3 5" opacity="0.6" />
      {REVERSE_TICK_MARKS.map((deg) => (
        <line
          key={deg}
          x1="50"
          y1="9"
          x2="50"
          y2={deg % 90 === 0 ? '17' : '13'}
          stroke={color}
          strokeWidth={deg % 90 === 0 ? '2.4' : '1.3'}
          transform={`rotate(${deg} 50 50)`}
        />
      ))}
      <motion.line
        x1="50"
        y1="50"
        x2="50"
        y2="29"
        stroke={color}
        strokeWidth="3.2"
        strokeLinecap="round"
        style={{ originX: '50px', originY: '50px' }}
        animate={{ rotate: [0, -360] }}
        transition={{ duration: dur * 3.2, repeat: Infinity, ease: 'linear' }}
      />
      <motion.line
        x1="50"
        y1="50"
        x2="50"
        y2="16"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        style={{ originX: '50px', originY: '50px' }}
        animate={{ rotate: [0, -360] }}
        transition={{ duration: dur, repeat: Infinity, ease: 'linear' }}
      />
      <circle cx="50" cy="50" r="3" fill={color} />
    </svg>
  );
}

// Renders each real calendar card (normal with smooth color interpolation OR real special final face!)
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

  // Normal Calendar Card with smooth natural-to-galaxy color interpolation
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
          <h2 className="text-base sm:text-lg font-black tracking-widest uppercase">
            {card.dateText}
          </h2>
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
            <span className="text-[10px] sm:text-xs font-bold tracking-[0.2em] uppercase">
              {card.pill}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function TimeLoopExperience({ active, isDarkMode = true }) {
  const [landedCount, setLandedCount] = useState(1);
  const [activeWipe, setActiveWipe] = useState(null);
  const [stackReleased, setStackReleased] = useState(false); // gently dissolves final card into full multi-planet galaxy!

  const audioCtxRef = useRef(null);
  const droneNodesRef = useRef(null);

  // Rich starfield (110 multi-depth stars)
  const stars = useMemo(
    () =>
      Array.from({ length: 110 }, (_, i) => ({
        id: i,
        left: `${(i * 17.3 + 5) % 98}%`,
        top: `${(i * 29.1 + 3) % 97}%`,
        size: i % 11 === 0 ? 3.1 : i % 4 === 0 ? 2.0 : 1.15,
        dur: 2.4 + (i % 6) * 0.75,
        delay: (i * 0.21) % 3.5,
      })),
    []
  );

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
      master.gain.linearRampToValueAtTime(0.06, ctx.currentTime + 2.4);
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

  const playZeroGSwoosh = () => {
    const ctx = audioCtxRef.current;
    if (!ctx || ctx.state !== 'running') return;
    try {
      const now = ctx.currentTime;
      const dur = 1.6;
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
      gain.gain.linearRampToValueAtTime(0.042, now + dur * 0.45);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
    } catch (_) {}
  };

  // Single unbroken continuous timeline (NO pauses, NO stalls at 100, smooth color & galaxy bloom!)
  useEffect(() => {
    if (!active) {
      stopDrone();
      return;
    }

    startDrone();
    setLandedCount(1);
    setActiveWipe(null);
    setStackReleased(false);

    let cancelled = false;
    const timers = [];
    const schedule = (ms, fn) => {
      const t = setTimeout(() => {
        if (!cancelled) fn();
      }, ms);
      timers.push(t);
    };

    // Mildly slower, silky continuous refill: 68ms per card ALL THE WAY from Day 1 -> 14.10B YA!
    const CARD_INTERVAL = 68;
    const wipeMap = new Map(FLOATING_WIPES.map((w) => [w.triggerAt, w]));

    for (let i = 1; i < REVERSE_DECK.length; i++) {
      schedule(i * CARD_INTERVAL, () => {
        setLandedCount(i + 1);
        const card = REVERSE_DECK[i];
        if (card.special || i % 2 === 0) {
          playCardLandTick(Boolean(card.special));
        }

        // Launch zero-G floating transition card smoothly right OVER the still-refilling stack!
        const wipe = wipeMap.get(i);
        if (wipe) {
          setActiveWipe(wipe);
          playZeroGSwoosh();
          if (droneNodesRef.current && audioCtxRef.current) {
            try {
              droneNodesRef.current.lp.frequency.setTargetAtTime(
                180 + wipe.tone * 280,
                audioCtxRef.current.currentTime,
                1.0
              );
            } catch (_) {}
          }
          schedule(2250, () => {
            setActiveWipe((cur) => (cur?.id === wipe.id ? null : cur));
          });
        }
      });
    }

    // After the final card lands & final zero-G wipe drifts away, smoothly dissolve the stack into full galaxy!
    const endMs = REVERSE_DECK.length * CARD_INTERVAL;
    schedule(endMs + 450, () => setStackReleased(true));

    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
      stopDrone();
    };
  }, [active]);

  if (!active) return null;

  // Smooth continuous progress from 0 (natural normal app color) -> 1 (full multi-planet galaxy!)
  const spaceProgress = Math.max(
    0,
    Math.min(1, (landedCount - 100) / Math.max(1, REVERSE_DECK.length - 100))
  );

  // Only keep the top 9 cards in DOM so the stack physically thickens at silky 60fps
  const visibleStack = REVERSE_DECK.slice(Math.max(0, landedCount - 9), landedCount);
  const clockColor = isDarkMode || spaceProgress > 0.35 ? '#cbd5e1' : '#475569';

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      style={{ perspective: '1200px' }}
      className={`fixed inset-0 z-[400] overflow-hidden select-none touch-none flex items-center justify-center ${
        isDarkMode ? 'bg-black' : 'bg-neutral-100'
      }`}
    >
      {/* Rich Multi-Planet Galaxy Backdrop — smoothly fades in from 0 -> 1 behind cards from Day 100 onward! */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          opacity: spaceProgress,
          transition: 'opacity 0.55s linear',
          background:
            'radial-gradient(ellipse at 72% 28%, rgba(56,189,248,0.20) 0%, rgba(88,28,135,0.28) 32%, rgba(8,12,34,0.96) 66%, #02030a 100%)',
        }}
      >
        {/* Diagonal Milky Way Galactic Band & Nebula Dust */}
        <div
          className="absolute -left-[25%] top-[18%] w-[150vw] h-[44vh] -rotate-[22deg] opacity-40"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, rgba(99,102,241,0.28) 25%, rgba(56,189,248,0.34) 50%, rgba(192,132,252,0.26) 75%, transparent 100%)',
            filter: 'blur(46px)',
          }}
        />
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 110, repeat: Infinity, ease: 'linear' }}
          className="absolute left-[14%] top-[8%] w-[70vw] max-w-[460px] h-[70vw] max-h-[460px] rounded-full opacity-28"
          style={{
            background:
              'conic-gradient(from 0deg, rgba(14,165,233,0.22), rgba(139,92,246,0.34), rgba(236,72,153,0.18), rgba(16,185,129,0.16), rgba(14,165,233,0.22))',
            filter: 'blur(44px)',
          }}
        />

        {/* Multi-depth twinkling starfield */}
        {stars.map((s) => (
          <motion.div
            key={s.id}
            animate={{ opacity: [0.22, 1, 0.22] }}
            transition={{ duration: s.dur, delay: s.delay, repeat: Infinity, ease: 'easeInOut' }}
            style={{ left: s.left, top: s.top, width: s.size, height: s.size }}
            className="absolute rounded-full bg-white shadow-[0_0_5px_rgba(186,230,253,0.75)]"
          />
        ))}

        {/* Planet 1: Main Gas Giant with Double Tilted Rings (Upper Right) */}
        <motion.div
          animate={{ x: [-8, 12, -8], y: [-6, 8, -6], rotate: [-15, -11, -15] }}
          transition={{ duration: 24, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute right-[4%] sm:right-[8%] top-[10%] sm:top-[12%] w-[180px] sm:w-[230px] h-[180px] sm:h-[230px] flex items-center justify-center"
        >
          <div
            className="absolute w-[235px] sm:w-[295px] h-[56px] sm:h-[72px] rounded-[50%] border-[9px] border-cyan-200/20"
            style={{ transform: 'rotate(-16deg)' }}
          />
          <div
            className="absolute w-[205px] sm:w-[258px] h-[44px] sm:h-[56px] rounded-[50%] border-[3px] border-violet-200/22"
            style={{ transform: 'rotate(-16deg)' }}
          />
          <div
            className="relative w-[116px] sm:w-[148px] h-[116px] sm:h-[148px] rounded-full overflow-hidden"
            style={{
              background:
                'radial-gradient(circle at 30% 28%, #93c5fd 0%, #3b82f6 24%, #312e81 58%, #090b1a 88%, #000000 100%)',
              boxShadow:
                '0 0 42px rgba(56,189,248,0.32), inset -18px -20px 34px rgba(0,0,0,0.85), inset 6px 5px 18px rgba(186,230,253,0.42)',
            }}
          >
            <div className="absolute inset-x-[-20%] top-[28%] h-4 bg-cyan-200/15 blur-[3px] -rotate-[8deg]" />
            <div className="absolute inset-x-[-20%] top-[54%] h-5 bg-violet-300/15 blur-[4px] -rotate-[8deg]" />
          </div>
          <div
            className="absolute w-[235px] sm:w-[295px] h-[56px] sm:h-[72px] rounded-[50%] border-b-[10px] border-l-[5px] border-r-[5px] border-cyan-100/32 border-t-transparent"
            style={{ transform: 'rotate(-16deg)' }}
          />
        </motion.div>

        {/* Planet 2: Crimson / Amber Rocky World (Mid Left) */}
        <motion.div
          animate={{ x: [0, 10, 0], y: [0, -9, 0] }}
          transition={{ duration: 28, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute left-[6%] sm:left-[12%] top-[34%] w-[64px] sm:w-[82px] h-[64px] sm:h-[82px] rounded-full"
          style={{
            background:
              'radial-gradient(circle at 34% 30%, #fdba74 0%, #c2410c 36%, #451a03 78%, #0b0402 100%)',
            boxShadow:
              '0 0 24px rgba(249,115,22,0.28), inset -10px -12px 18px rgba(0,0,0,0.85)',
          }}
        />

        {/* Planet 3: Teal / Emerald Ice-Ocean Planet (Lower Right) */}
        <motion.div
          animate={{ x: [0, -8, 0], y: [0, 10, 0] }}
          transition={{ duration: 32, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute right-[10%] sm:right-[16%] bottom-[16%] w-[52px] sm:w-[68px] h-[52px] sm:h-[68px] rounded-full"
          style={{
            background:
              'radial-gradient(circle at 30% 26%, #99f6e4 0%, #0d9488 38%, #082f49 78%, #020617 100%)',
            boxShadow:
              '0 0 26px rgba(45,212,191,0.3), inset -9px -10px 18px rgba(0,0,0,0.82)',
          }}
        />

        {/* Planet 4: Distant Pale Ringed Moon (Upper Left) */}
        <motion.div
          animate={{ y: [0, -6, 0], rotate: [10, 15, 10] }}
          transition={{ duration: 20, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute left-[14%] top-[14%] w-[46px] h-[46px] flex items-center justify-center opacity-85"
        >
          <div
            className="absolute w-[64px] h-[14px] rounded-[50%] border-[2px] border-slate-200/35"
            style={{ transform: 'rotate(18deg)' }}
          />
          <div
            className="w-[26px] h-[26px] rounded-full"
            style={{
              background: 'radial-gradient(circle at 32% 30%, #f1f5f9 0%, #64748b 62%, #0f172a 100%)',
              boxShadow: '0 0 12px rgba(226,232,240,0.28)',
            }}
          />
        </motion.div>

        {/* Planet 5: Warm Golden Horizon Giant (Lower Left edge) */}
        <motion.div
          animate={{ x: [-4, 6, -4], y: [4, -5, 4] }}
          transition={{ duration: 36, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -left-10 bottom-[-28px] sm:left-[4%] sm:bottom-[6%] w-[124px] sm:w-[150px] h-[124px] sm:h-[150px] rounded-full opacity-85"
          style={{
            background:
              'radial-gradient(circle at 66% 24%, #fde68a 0%, #b45309 34%, #3b1d0c 70%, #050205 100%)',
            boxShadow:
              '0 0 36px rgba(251,191,36,0.24), inset 14px -18px 34px rgba(0,0,0,0.9)',
          }}
        />

        {/* Minimal cosmic whisper once galaxy takes over */}
        <motion.div
          animate={{ opacity: stackReleased ? 0.78 : spaceProgress > 0.85 ? 0.4 : 0 }}
          transition={{ duration: 1.5 }}
          className="absolute bottom-[9%] inset-x-0 text-center px-6"
        >
          <span className="text-[11px] sm:text-xs font-bold tracking-[0.38em] uppercase text-cyan-100/80">
            14.10 Billion Years Ago
          </span>
        </motion.div>
      </div>

      {/* Scattered Looping Reverse-Spinning Clocks (softly fade into the deep galaxy) */}
      <div
        className="absolute inset-0 pointer-events-none transition-opacity duration-1000"
        style={{ opacity: stackReleased ? 0.12 : 1 }}
      >
        {FLOATING_CLOCKS.map((clk) => (
          <div key={clk.id} style={{ left: clk.left, top: clk.top }} className="absolute">
            <ReverseClock size={clk.size} dur={clk.dur} opacity={clk.opacity} color={clockColor} />
          </div>
        ))}
      </div>

      {/* Continuous Unbroken Reverse Card Stack — NEVER stops pouring until full galaxy! */}
      <motion.div
        animate={{
          opacity: stackReleased ? 0 : 1,
          scale: stackReleased ? 0.88 : 1,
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

      {/* Zero-Gravity Weightless Floating Era Transition Cards — drift slowly Left -> Right RIGHT OVER the pouring stack! */}
      <AnimatePresence>
        {activeWipe && (() => {
          const ws = getCardSurfaceStyle(activeWipe.tone, isDarkMode);
          return (
            <motion.div
              key={activeWipe.id}
              initial={{ x: '-125vw', y: 38, rotateZ: -15, rotateY: 20, scale: 0.94, opacity: 0.92 }}
              animate={{
                x: ['-125vw', '-35vw', '0vw', '35vw', '125vw'],
                y: [38, -22, 12, -14, 28],
                rotateZ: [-15, -8, -3, 5, 13],
                rotateY: [20, 8, 0, -10, -22],
                scale: [0.94, 1.02, 1.05, 1.0, 0.92],
                opacity: [0.85, 0.98, 1, 0.96, 0.8],
              }}
              exit={{ opacity: 0 }}
              transition={{
                duration: 2.2,
                times: [0, 0.25, 0.5, 0.75, 1],
                ease: [0.37, 0, 0.63, 1],
              }}
              style={{ transformStyle: 'preserve-3d' }}
              className="fixed inset-0 z-[430] pointer-events-none flex items-center justify-center"
            >
              <div
                style={{ backgroundColor: ws.bg, borderColor: ws.border, color: ws.text }}
                className="relative w-[84vw] max-w-[400px] h-[66vh] max-h-[540px] rounded-[34px] border-2 flex flex-col items-center justify-center shadow-[0_28px_68px_rgba(0,0,0,0.48)]"
              >
                <div
                  style={{ backgroundColor: ws.bg, borderColor: ws.border }}
                  className="absolute -top-4 left-[16%] w-16 h-5 rounded-t-xl border-t-2 border-l-2 border-r-2"
                />
                <div
                  style={{ backgroundColor: ws.bg, borderColor: ws.border }}
                  className="absolute -top-4 right-[16%] w-16 h-5 rounded-t-xl border-t-2 border-l-2 border-r-2"
                />

                <div className="relative z-10 text-center px-6">
                  <div
                    style={{ color: ws.sub }}
                    className="text-[11px] font-bold tracking-[0.35em] uppercase mb-2"
                  >
                    {activeWipe.sub}
                  </div>
                  <div className="text-5xl sm:text-7xl font-black tracking-tighter leading-none">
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
