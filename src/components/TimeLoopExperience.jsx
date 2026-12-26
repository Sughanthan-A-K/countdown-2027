import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import GandhiPic from './GandhiPic';
import { addDays, formatDate, getDaysRemaining } from '../utils/date';

// Preload special card artwork so fast reverse stacking has zero white flash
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

// Exact Gregorian days to Jan 1, 2027 (UTC avoids DST drift)
const daysTo2027 = (y, m, d) =>
  Math.round((Date.UTC(2027, 0, 1) - Date.UTC(y, m, d)) / 86400000);

const fmtNum = (n) => n.toLocaleString('en-US');

// Build real 100-day reverse stack: Dec 31, 2026 (1) -> Sep 23, 2026 (100) + break past 100 (101, 102, 103)
const buildReverseDeck = () => {
  const deck = [];
  const start = new Date(2026, 11, 31); // Dec 31, 2026
  start.setHours(0, 0, 0, 0);

  // 0..102 => 103 real cards (Day 1 -> Day 103)
  for (let i = 0; i <= 102; i++) {
    const d = addDays(start, -i);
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

    deck.push({
      id: `d-${i}`,
      index: i,
      dateText: formatDate(d),
      year: String(y),
      daysRemaining: getDaysRemaining(d),
      special,
      isPast100: i >= 100,
    });
  }
  return deck;
};

const REVERSE_DECK = buildReverseDeck();

// Exactly 5 slow, cinematic giant object-transition wipes from OUTSIDE LEFT -> RIGHT
// While the giant normal card fills the screen at midpoint, the background era switches cleanly!
const ERA_WIPES = [
  {
    id: 'era-2020',
    wipeLabel: '2020',
    dateText: 'Wed, 14 Oct',
    year: '2020',
    count: fmtNum(daysTo2027(2020, 9, 14)),
    unit: 'th day',
    pill: 'To reach 2027',
    bgClass: 'from-[#0c1424] via-[#0a0f1c] to-black',
    accent: 'text-sky-200 border-sky-400/50',
  },
  {
    id: 'era-2000',
    wipeLabel: '2000',
    dateText: 'Sat, 1 Jan',
    year: '2000',
    count: fmtNum(daysTo2027(2000, 0, 1)),
    unit: 'th day',
    pill: 'Millennium Era',
    bgClass: 'from-[#161029] via-[#0d0a1a] to-black',
    accent: 'text-violet-200 border-violet-400/50',
  },
  {
    id: 'era-1900',
    wipeLabel: '1900',
    dateText: 'Mon, 1 Jan',
    year: '1900',
    count: fmtNum(daysTo2027(1900, 0, 1)),
    unit: 'th day',
    pill: '20th Century Dawn',
    bgClass: 'from-[#1f170f] via-[#120d09] to-black',
    accent: 'text-amber-200 border-amber-400/50',
  },
  {
    id: 'era-2nd',
    wipeLabel: '2nd Century',
    dateText: '150 AD',
    year: 'Ancient Era',
    count: '685,570',
    unit: 'days ago',
    pill: 'Ancient Timeline',
    bgClass: 'from-[#091c1b] via-[#061014] to-black',
    accent: 'text-teal-200 border-teal-400/50',
  },
  {
    id: 'era-space',
    wipeLabel: '14.10B YA',
    isSpaceTarget: true,
    dateText: '14.10 Billion Years Ago',
    year: 'Origin of Time',
    bgClass: 'from-black via-[#040714] to-black',
    accent: 'text-cyan-200 border-cyan-400/40',
  },
];

// Scattered looping reverse-spinning analog clocks for true "time reversing" feel
const FLOATING_CLOCKS = [
  { id: 'clk-1', left: '6%',  top: '10%', size: 84,  opacity: 0.28, dur: 2.2 },
  { id: 'clk-2', left: '78%', top: '14%', size: 66,  opacity: 0.24, dur: 1.6 },
  { id: 'clk-3', left: '10%', top: '72%', size: 96,  opacity: 0.22, dur: 3.1 },
  { id: 'clk-4', left: '80%', top: '68%', size: 78,  opacity: 0.26, dur: 1.9 },
  { id: 'clk-5', left: '46%', top: '6%',  size: 52,  opacity: 0.18, dur: 1.35 },
  { id: 'clk-6', left: '34%', top: '82%', size: 60,  opacity: 0.18, dur: 2.5 },
];

const REVERSE_TICK_MARKS = Array.from({ length: 12 }, (_, i) => i * 30);

function ReverseClock({ size, dur, opacity, color = '#94a3b8' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      style={{ opacity }}
      className="pointer-events-none select-none"
    >
      <circle cx="50" cy="50" r="45" fill="none" stroke={color} strokeWidth="2.2" />
      <circle cx="50" cy="50" r="40" fill="none" stroke={color} strokeWidth="0.7" strokeDasharray="3 5" opacity="0.65" />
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
      {/* Hour hand spinning backward */}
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
      {/* Minute hand spinning fast backward */}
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

// Renders an exact mini-replica of each real calendar card (normal OR special final face!)
function RealDeckCard({ card, isDarkMode }) {
  const cardBg = isDarkMode ? 'bg-neutral-900' : 'bg-white';
  const cardBorder = isDarkMode ? 'border-neutral-300' : 'border-neutral-800';
  const textPrimary = isDarkMode ? 'text-neutral-100' : 'text-neutral-800';
  const textSecondary = isDarkMode ? 'text-neutral-400' : 'text-neutral-500';
  const pillOutline = isDarkMode
    ? 'bg-neutral-900 border-neutral-300 text-neutral-200'
    : 'bg-white border-neutral-800 text-neutral-800';

  if (card.special === 'christmas') {
    return (
      <div className="relative w-full h-full">
        <div className="absolute -top-3 left-[15%] w-12 h-4 rounded-t-lg border-t-2 border-l-2 border-r-2 border-slate-400/50 bg-[#040d21]" />
        <div className="absolute -top-3 right-[15%] w-12 h-4 rounded-t-lg border-t-2 border-l-2 border-r-2 border-slate-400/50 bg-[#040d21]" />
        <div className="relative w-full h-full rounded-3xl border-2 border-amber-300/60 overflow-hidden flex flex-col items-center justify-between bg-gradient-to-b from-[#040d21] via-[#0b2042] to-[#153152] shadow-[0_20px_50px_rgba(0,0,0,0.45)]">
          {/* Glowing tree + gifts final scene */}
          <img
            src="/Christmas/christmas_tree.png"
            alt=""
            className="absolute bottom-[14%] left-1/2 -translate-x-1/2 w-[78%] h-auto object-contain pointer-events-none drop-shadow-[0_0_24px_rgba(253,224,71,0.45)]"
          />
          <img src="/Christmas/gift_box.png" alt="" className="absolute bottom-[16%] left-[19%] w-9 h-9 object-contain" />
          <img src="/Christmas/gift_box_blue.png" alt="" className="absolute bottom-[16%] right-[19%] w-9 h-9 object-contain" />
          <img src="/Christmas/gift_box_gold.png" alt="" className="absolute bottom-[14.5%] left-[32%] w-8 h-8 object-contain" />
          <div className="pt-5 px-6 flex flex-col items-center z-10 relative">
            <h2 className="text-base sm:text-lg font-black tracking-[0.18em] uppercase text-slate-100 drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]">
              {card.dateText}
            </h2>
            <span className="mt-1 text-sm font-black tracking-wider bg-gradient-to-r from-amber-200 via-yellow-300 to-red-300 bg-clip-text text-transparent drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)]">
              Merry Christmas
            </span>
          </div>
          <div className="pb-6 flex flex-col items-center z-10 relative">
            <span className="font-bold text-[10px] tracking-[0.22em] uppercase text-amber-200 drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)]">
              Today
            </span>
            <div className="flex items-baseline gap-1">
              <span className="text-5xl font-black leading-none tracking-tighter text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)]">
                {card.daysRemaining}
              </span>
              <span className="font-bold text-sm italic text-amber-300">th day</span>
            </div>
            <div className="px-5 py-1.5 rounded-full border border-amber-400/75 bg-red-950/75 mt-3">
              <span className="text-[9px] font-bold tracking-[0.2em] uppercase text-amber-200">
                To reach 2027
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (card.special === 'doomsday') {
    return (
      <div className="relative w-full h-full">
        <div className="absolute -top-3 left-[15%] w-12 h-4 rounded-t-lg border-t-2 border-l-2 border-r-2 border-emerald-400/80 bg-neutral-950 shadow-[0_-2px_10px_rgba(16,185,129,0.5)]" />
        <div className="absolute -top-3 right-[15%] w-12 h-4 rounded-t-lg border-t-2 border-l-2 border-r-2 border-emerald-400/80 bg-neutral-950 shadow-[0_-2px_10px_rgba(16,185,129,0.5)]" />
        <div className="relative w-full h-full rounded-3xl border-2 border-emerald-400/80 overflow-hidden flex flex-col items-center justify-between bg-black shadow-[0_0_32px_rgba(16,185,129,0.35)]">
          <img
            src="/Doomsday/DOOMSDAY.jpg"
            alt=""
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-transparent to-black/75" />
          <div className="pt-6 px-6 z-10 relative">
            <h2 className="text-lg font-black tracking-widest uppercase text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)]">
              {card.dateText}
            </h2>
          </div>
          <div className="pb-6 flex flex-col items-center z-10 relative">
            <span className="font-bold text-[10px] tracking-[0.22em] uppercase text-emerald-300 mb-0.5">
              Today
            </span>
            <div className="flex items-baseline gap-1">
              <span className="text-5xl font-black leading-none tracking-tighter text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)]">
                {card.daysRemaining}
              </span>
              <span className="font-bold text-sm italic text-emerald-200">th day</span>
            </div>
            <div className="px-5 py-1.5 rounded-full border-2 border-emerald-400/80 bg-black/90 mt-3">
              <span className="text-[9px] font-bold tracking-[0.2em] uppercase text-emerald-300">
                To reach 2027
              </span>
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
        <div className="relative w-full h-full rounded-3xl border-2 border-neutral-300 overflow-hidden flex flex-col items-center justify-between bg-neutral-900 shadow-[0_20px_50px_rgba(0,0,0,0.45)]">
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'radial-gradient(circle at 25% 32%, rgba(251,191,36,0.45) 0%, transparent 32%), radial-gradient(circle at 78% 28%, rgba(249,115,22,0.45) 0%, transparent 30%), radial-gradient(circle at 52% 62%, rgba(234,179,8,0.28) 0%, transparent 45%)',
            }}
          />
          <div className="pt-6 px-6 z-10">
            <h2 className="text-lg font-black tracking-widest uppercase text-neutral-100">{card.dateText}</h2>
          </div>
          <div className="flex flex-col items-center z-10 mt-[-16px]">
            <h3 className="font-black text-4xl tracking-widest uppercase text-center leading-tight text-transparent bg-clip-text bg-gradient-to-r from-yellow-300 via-yellow-400 to-orange-400 drop-shadow-[0_2px_8px_rgba(0,0,0,0.85)]">
              Happy<br />Diwali
            </h3>
            <span className="mt-2 font-bold text-[10px] tracking-[0.2em] uppercase text-yellow-300">
              To you &amp; your family
            </span>
          </div>
          <div className="pb-6 flex flex-col items-center z-10">
            <div className="flex items-baseline gap-1">
              <span className="text-5xl font-black leading-none tracking-tighter text-neutral-100">
                {card.daysRemaining}
              </span>
              <span className="font-bold text-sm italic text-neutral-400">th day</span>
            </div>
            <div className="px-5 py-1.5 rounded-full border-2 border-neutral-300 bg-neutral-900 mt-3">
              <span className="text-[9px] font-bold tracking-[0.2em] uppercase text-neutral-200">
                To reach 2027
              </span>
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
        <div className={`relative w-full h-full rounded-3xl border-2 overflow-hidden flex flex-col items-center justify-between p-6 ${bg} shadow-[0_20px_45px_rgba(0,0,0,0.3)]`}>
          <h2 className={`text-lg font-black tracking-widest uppercase pt-2 ${txt}`}>{card.dateText}</h2>
          <div className="flex flex-col items-center text-center">
            <span className={`text-[10px] font-bold tracking-[0.25em] uppercase ${sub} mb-1`}>Vijayadashami</span>
            <span className="text-3xl font-black tracking-wide text-amber-500 drop-shadow-sm leading-tight">
              Happy<br />Vijayadashami
            </span>
          </div>
          <div className="pb-1 flex flex-col items-center">
            <div className="flex items-baseline gap-1">
              <span className={`text-5xl font-black leading-none tracking-tighter ${txt}`}>{card.daysRemaining}</span>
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
        <div className={`relative w-full h-full rounded-3xl border-2 overflow-hidden flex flex-col items-center justify-between p-5 ${bg} shadow-[0_20px_45px_rgba(0,0,0,0.3)]`}>
          <h2 className={`text-lg font-black tracking-widest uppercase pt-2 ${txt}`}>{card.dateText}</h2>
          <div className="flex-1 flex flex-col items-center justify-center w-full overflow-hidden my-2">
            <img src={poojaImg} alt="" className="w-[74%] max-h-[210px] object-contain rounded-xl" />
            <span className="mt-2 text-xs font-black tracking-[0.2em] uppercase text-amber-500">Ayudha Pooja</span>
          </div>
          <div className="pb-1 flex flex-col items-center">
            <div className="flex items-baseline gap-1">
              <span className={`text-5xl font-black leading-none tracking-tighter ${txt}`}>{card.daysRemaining}</span>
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
    return (
      <div className="relative w-full h-full">
        <div className={`absolute -top-3 left-[15%] w-12 h-4 rounded-t-lg border-t-2 border-l-2 border-r-2 ${cardBg} ${cardBorder}`} />
        <div className={`absolute -top-3 right-[15%] w-12 h-4 rounded-t-lg border-t-2 border-l-2 border-r-2 ${cardBg} ${cardBorder}`} />
        <div className={`relative w-full h-full rounded-3xl border-2 flex flex-col items-center justify-between p-6 ${cardBg} ${cardBorder} shadow-[0_20px_45px_rgba(0,0,0,0.28)]`}>
          <div className="flex flex-col items-center pt-1">
            <h2 className={`text-lg font-black tracking-widest uppercase ${textPrimary}`}>{card.dateText}</h2>
            <span className="text-amber-500 font-bold text-xs tracking-wider mt-1">Hey, It&apos;s My Birthday!</span>
          </div>
          <img
            src="/sughanthan_gold_transparent.png"
            alt=""
            className="w-[72%] h-auto max-h-[190px] object-contain drop-shadow-[0_4px_14px_rgba(245,158,11,0.35)]"
          />
          <div className="pb-1 flex flex-col items-center">
            <div className="flex items-baseline gap-1">
              <span className={`text-5xl font-black leading-none tracking-tighter ${textPrimary}`}>{card.daysRemaining}</span>
              <span className={`font-bold text-sm italic ${textSecondary}`}>th day</span>
            </div>
            <div className={`px-5 py-1.5 rounded-full border-2 mt-3 ${pillOutline}`}>
              <span className="text-[9px] font-bold tracking-[0.2em] uppercase">To reach 2027</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (card.special === 'gandhi') {
    return (
      <div className="relative w-full h-full">
        <div className={`absolute -top-3 left-[15%] w-12 h-4 rounded-t-lg border-t-2 border-l-2 border-r-2 ${cardBg} ${cardBorder}`} />
        <div className={`absolute -top-3 right-[15%] w-12 h-4 rounded-t-lg border-t-2 border-l-2 border-r-2 ${cardBg} ${cardBorder}`} />
        <div className={`relative w-full h-full rounded-3xl border-2 flex flex-col items-center justify-between p-6 ${cardBg} ${cardBorder} shadow-[0_20px_45px_rgba(0,0,0,0.28)]`}>
          <div className="flex flex-col items-center pt-1">
            <h2 className={`text-lg font-black tracking-widest uppercase ${textPrimary}`}>{card.dateText}</h2>
            <span className="text-[#f7d13d] font-black text-xs tracking-widest uppercase mt-1">Happy Gandhi Jayanti</span>
          </div>
          <div className="flex-1 flex items-center justify-center">
            <GandhiPic isDarkMode={isDarkMode} hasKey={true} />
          </div>
          <div className="pb-1 flex flex-col items-center">
            <div className="flex items-baseline gap-1">
              <span className={`text-5xl font-black leading-none tracking-tighter ${textPrimary}`}>{card.daysRemaining}</span>
              <span className={`font-bold text-sm italic ${textSecondary}`}>th day</span>
            </div>
            <div className={`px-5 py-1.5 rounded-full border-2 mt-3 ${pillOutline}`}>
              <span className="text-[9px] font-bold tracking-[0.2em] uppercase">To reach 2027</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Exact replica of the NORMAL Countdown 2027 CalendarPage card!
  return (
    <div className="relative w-full h-full">
      <div className={`absolute -top-3 left-[15%] w-12 h-4 rounded-t-lg border-t-2 border-l-2 border-r-2 ${cardBg} ${cardBorder}`} />
      <div className={`absolute -top-3 right-[15%] w-12 h-4 rounded-t-lg border-t-2 border-l-2 border-r-2 ${cardBg} ${cardBorder}`} />
      <div
        className={`relative w-full h-full rounded-3xl border-2 flex flex-col justify-between items-center overflow-hidden shadow-[0_18px_40px_rgba(0,0,0,0.22)] ${cardBg} ${cardBorder} ${
          card.isPast100 ? 'border-cyan-400/70' : ''
        }`}
      >
        <div className="pt-8 sm:pt-10 px-8 flex flex-col items-center w-full">
          <h2 className={`text-lg sm:text-xl font-black tracking-widest uppercase ${textPrimary}`}>
            {card.dateText}
          </h2>
        </div>

        <div className="flex-1 flex flex-col items-center justify-center relative w-full mt-2">
          <div className="w-full flex justify-start pl-8 mb-[-1rem]">
            <span className={`font-bold text-xs sm:text-sm tracking-widest uppercase ${textSecondary}`}>
              Today
            </span>
          </div>
          <h1 className={`text-[7.5rem] sm:text-[9.5rem] font-black leading-none tracking-tighter text-center select-none ${textPrimary}`}>
            {card.daysRemaining}
          </h1>
          <div className="w-full flex justify-end pr-8 mt-[-1rem]">
            <span className={`font-bold text-lg sm:text-xl italic ${textSecondary}`}>
              th day
            </span>
          </div>
        </div>

        <div className="pb-6 sm:pb-8 flex justify-center w-full">
          <div className={`px-6 py-2 rounded-full border-2 ${pillOutline}`}>
            <span className="text-[10px] sm:text-xs font-bold tracking-[0.2em] uppercase">
              To reach 2027
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function TimeLoopExperience({ active, isDarkMode = true }) {
  // Phases: 'refill' (100 cards + 101..103) -> 'eras' (5 giant left->right object-transition wipes) -> 'space' (14.10B YA pure dark space)
  const [phase, setPhase] = useState('refill');
  const [deckIndex, setDeckIndex] = useState(0); // 0..102
  const [currentEraIdx, setCurrentEraIdx] = useState(-1); // -1 = day 103 bg, 0..3 = era bg, 4 = space
  const [wipeIdx, setWipeIdx] = useState(null); // active giant card wipe (0..4)

  const audioCtxRef = useRef(null);
  const droneNodesRef = useRef(null);

  // Lightweight starfield for final dark space
  const stars = useMemo(
    () =>
      Array.from({ length: 72 }, (_, i) => ({
        id: i,
        left: `${(i * 19.7 + 7) % 98}%`,
        top: `${(i * 31.3 + 5) % 96}%`,
        size: i % 8 === 0 ? 2.6 : i % 3 === 0 ? 1.7 : 1.1,
        dur: 2.6 + (i % 5) * 0.8,
        delay: (i * 0.25) % 3,
      })),
    []
  );

  // Preload all special card artwork immediately
  useEffect(() => {
    PRELOAD_IMAGES.forEach((src) => {
      const img = new Image();
      img.src = encodeURI(src);
    });
  }, []);

  // Subtle Web Audio API deep-space drone + crisp reverse card-flip ticks (zero visible controls)
  const ensureAudio = () => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!audioCtxRef.current) audioCtxRef.current = new AudioCtx();
      if (audioCtxRef.current.state === 'suspended') {
        audioCtxRef.current.resume().catch(() => {});
      }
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
      master.gain.linearRampToValueAtTime(0.065, ctx.currentTime + 1.8);
      master.connect(ctx.destination);

      const osc1 = ctx.createOscillator();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(55, ctx.currentTime);
      const osc2 = ctx.createOscillator();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(82.4, ctx.currentTime);

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(190, ctx.currentTime);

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

  const playFlipTick = (isSpecial = false) => {
    const ctx = audioCtxRef.current;
    if (!ctx || ctx.state !== 'running') return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = isSpecial ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(isSpecial ? 280 : 185 + Math.random() * 60, now);
      osc.frequency.exponentialRampToValueAtTime(isSpecial ? 110 : 75, now + 0.045);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(isSpecial ? 0.055 : 0.022, now + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.055);
    } catch (_) {}
  };

  const playEraSwoosh = () => {
    const ctx = audioCtxRef.current;
    if (!ctx || ctx.state !== 'running') return;
    try {
      const now = ctx.currentTime;
      const dur = 1.1;
      const bufSize = Math.floor(ctx.sampleRate * dur);
      const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource();
      src.buffer = buf;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(160, now);
      filter.frequency.exponentialRampToValueAtTime(720, now + dur * 0.48);
      filter.frequency.exponentialRampToValueAtTime(140, now + dur);
      filter.Q.setValueAtTime(1.6, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.055, now + dur * 0.45);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
    } catch (_) {}
  };

  // Master timeline
  useEffect(() => {
    if (!active) {
      stopDrone();
      return;
    }

    startDrone();
    setPhase('refill');
    setDeckIndex(0);
    setCurrentEraIdx(-1);
    setWipeIdx(null);

    let cancelled = false;
    const timers = [];
    const schedule = (ms, fn) => {
      const t = setTimeout(() => {
        if (!cancelled) fn();
      }, ms);
      timers.push(t);
    };

    // Part 1: Kadakada fast reverse refill of ALL 100 real cards (+ 101, 102, 103)
    // Special cards pause slightly longer (320ms) so their real final faces register clearly!
    let elapsed = 60;
    REVERSE_DECK.forEach((card, idx) => {
      schedule(elapsed, () => {
        setDeckIndex(idx);
        // Play tick on every 2nd normal card (prevents clipping) and always on special cards
        if (card.special || card.isPast100 || idx % 2 === 0) {
          playFlipTick(Boolean(card.special));
        }
      });
      if (card.special) elapsed += 320;
      else if (card.isPast100) elapsed += 200;
      else elapsed += 38;
    });

    // Part 2: Exactly 5 slow, smooth GIANT object-transition wipes from outside LEFT -> RIGHT
    const WIPE_DURATION = 1650; // smooth full-screen glide left -> right
    const ERA_HOLD = 900;       // calm pause so user clearly sees each era background

    schedule(elapsed + 180, () => setPhase('eras'));

    let eraCursor = elapsed + 180;
    ERA_WIPES.forEach((era, idx) => {
      schedule(eraCursor, () => {
        setWipeIdx(idx);
        playEraSwoosh();
        if (droneNodesRef.current && audioCtxRef.current) {
          try {
            droneNodesRef.current.lp.frequency.setTargetAtTime(
              190 + idx * 95,
              audioCtxRef.current.currentTime,
              0.7
            );
          } catch (_) {}
        }
      });

      // Exactly at midpoint (card completely covers viewport), swap background timeline!
      schedule(eraCursor + Math.round(WIPE_DURATION * 0.48), () => {
        setCurrentEraIdx(idx);
        if (era.isSpaceTarget) {
          setPhase('space');
        }
      });

      // Clear finished wipe after it glides completely off-screen right
      schedule(eraCursor + WIPE_DURATION + 40, () => {
        setWipeIdx((cur) => (cur === idx ? null : cur));
      });

      eraCursor += WIPE_DURATION + (era.isSpaceTarget ? 0 : ERA_HOLD);
    });

    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
      stopDrone();
    };
  }, [active]);

  if (!active) return null;

  const activeDeckCard = REVERSE_DECK[deckIndex] || REVERSE_DECK[0];
  const prevDeckCard = deckIndex > 0 ? REVERSE_DECK[deckIndex - 1] : null;
  const activeEra = currentEraIdx >= 0 ? ERA_WIPES[currentEraIdx] : null;
  const clockColor = phase === 'refill' && !isDarkMode ? '#334155' : '#94a3b8';

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      className={`fixed inset-0 z-[400] overflow-hidden select-none touch-none flex items-center justify-center transition-colors duration-1000 ${
        phase === 'space'
          ? 'bg-black'
          : phase === 'eras' && activeEra
            ? `bg-gradient-to-b ${activeEra.bgClass}`
            : isDarkMode
              ? 'bg-black'
              : 'bg-neutral-100'
      }`}
    >
      {/* Background: Pure Deep Space (fades in smoothly after the 5th giant wipe) */}
      <div
        className="absolute inset-0 pointer-events-none transition-opacity duration-[1400ms]"
        style={{
          opacity: phase === 'space' ? 1 : 0,
          background:
            'radial-gradient(circle at 74% 32%, rgba(56,189,248,0.16) 0%, rgba(88,28,135,0.2) 28%, rgba(6,10,28,0.95) 60%, #000000 100%)',
        }}
      >
        {stars.map((s) => (
          <motion.div
            key={s.id}
            animate={{ opacity: [0.2, 1, 0.2] }}
            transition={{ duration: s.dur, delay: s.delay, repeat: Infinity, ease: 'easeInOut' }}
            style={{ left: s.left, top: s.top, width: s.size, height: s.size }}
            className="absolute rounded-full bg-white shadow-[0_0_5px_rgba(186,230,253,0.7)]"
          />
        ))}

        {/* Slowly drifting distant ringed planet */}
        <motion.div
          animate={{ x: [-8, 12, -8], y: [-6, 8, -6], rotate: [-14, -11, -14] }}
          transition={{ duration: 24, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute right-[6%] top-[14%] w-[180px] sm:w-[220px] h-[180px] sm:h-[220px] flex items-center justify-center opacity-85"
        >
          <div
            className="absolute w-[225px] sm:w-[270px] h-[56px] sm:h-[68px] rounded-[50%] border-[9px] border-cyan-200/18"
            style={{ transform: 'rotate(-16deg)' }}
          />
          <div
            className="relative w-[120px] sm:w-[144px] h-[120px] sm:h-[144px] rounded-full"
            style={{
              background:
                'radial-gradient(circle at 30% 28%, #93c5fd 0%, #3b82f6 22%, #312e81 56%, #090b1a 88%, #000000 100%)',
              boxShadow:
                '0 0 38px rgba(56,189,248,0.28), inset -16px -18px 32px rgba(0,0,0,0.85), inset 6px 5px 18px rgba(186,230,253,0.4)',
            }}
          />
          <div
            className="absolute w-[225px] sm:w-[270px] h-[56px] sm:h-[68px] rounded-[50%] border-b-[10px] border-l-[5px] border-r-[5px] border-cyan-100/30 border-t-transparent"
            style={{ transform: 'rotate(-16deg)' }}
          />
        </motion.div>

        {/* Minimal cosmic era whisper — NO card, NO buttons, NO mic, NO exit */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: phase === 'space' ? 0.72 : 0 }}
          transition={{ duration: 1.8, delay: 0.6 }}
          className="absolute bottom-[12%] inset-x-0 text-center px-6"
        >
          <span className="text-[11px] sm:text-xs font-bold tracking-[0.38em] uppercase text-cyan-100/75">
            14.10 Billion Years Ago
          </span>
        </motion.div>
      </div>

      {/* Scattered Looping Reverse-Spinning Clocks (time-lapse rewind feeling!) */}
      <div
        className="absolute inset-0 pointer-events-none transition-opacity duration-1000"
        style={{ opacity: phase === 'space' ? 0.14 : 1 }}
      >
        {FLOATING_CLOCKS.map((clk) => (
          <div
            key={clk.id}
            style={{ left: clk.left, top: clk.top }}
            className="absolute"
          >
            <ReverseClock
              size={clk.size}
              dur={clk.dur}
              opacity={clk.opacity}
              color={clockColor}
            />
          </div>
        ))}
      </div>

      {/* Stage 1: Real Normal Card Stack Refilling Fast in Reverse (100 days + real Special Final Faces + 101..103) */}
      {phase === 'refill' && (
        <div className="relative z-10 w-[85vw] max-w-[340px] aspect-[3/4] max-h-[450px]">
          {prevDeckCard && (
            <div className="absolute inset-0 opacity-65 scale-[0.985]">
              <RealDeckCard card={prevDeckCard} isDarkMode={isDarkMode} />
            </div>
          )}
          <div key={activeDeckCard.id} className="absolute inset-0">
            <RealDeckCard card={activeDeckCard} isDarkMode={isDarkMode} />
          </div>
        </div>
      )}

      {/* Stage 2: Era Background Timeline (swaps invisibly behind each giant passing card!) */}
      {phase === 'eras' && (
        <div className="relative z-10 w-[85vw] max-w-[340px] aspect-[3/4] max-h-[450px]">
          {!activeEra ? (
            <RealDeckCard card={REVERSE_DECK[REVERSE_DECK.length - 1]} isDarkMode={isDarkMode} />
          ) : !activeEra.isSpaceTarget ? (
            <div className="relative w-full h-full">
              <div className={`absolute -top-3 left-[15%] w-12 h-4 rounded-t-lg border-t-2 border-l-2 border-r-2 bg-black/80 ${activeEra.accent}`} />
              <div className={`absolute -top-3 right-[15%] w-12 h-4 rounded-t-lg border-t-2 border-l-2 border-r-2 bg-black/80 ${activeEra.accent}`} />
              <div className={`relative w-full h-full rounded-3xl border-2 bg-black/65 backdrop-blur-sm flex flex-col items-center justify-between p-6 text-center shadow-[0_24px_60px_rgba(0,0,0,0.6)] ${activeEra.accent}`}>
                <div className="pt-4">
                  <div className="text-lg font-black tracking-[0.2em] uppercase">{activeEra.dateText}</div>
                  <div className="text-xs font-bold tracking-[0.3em] uppercase opacity-65 mt-1">{activeEra.year}</div>
                </div>
                <div className="flex flex-col items-center">
                  <div className={`font-black leading-none tracking-tighter ${activeEra.count.length > 5 ? 'text-5xl' : 'text-6xl'}`}>
                    {activeEra.count}
                  </div>
                  <span className="text-sm font-bold italic opacity-70 mt-2">{activeEra.unit}</span>
                </div>
                <div className={`mb-2 px-5 py-1.5 rounded-full border text-[10px] font-bold tracking-[0.22em] uppercase ${activeEra.accent}`}>
                  {activeEra.pill}
                </div>
              </div>
            </div>
          ) : null}
        </div>
      )}

      {/* GIANT Full-Screen Object-Transition Card Wipes (5 slow smooth passes from OUTSIDE LEFT -> RIGHT!) */}
      <AnimatePresence>
        {wipeIdx !== null && ERA_WIPES[wipeIdx] && (
          <motion.div
            key={ERA_WIPES[wipeIdx].id}
            initial={{ x: '-145vw', rotate: -3 }}
            animate={{ x: '145vw', rotate: 3 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.65, ease: [0.42, 0, 0.2, 1] }}
            className="fixed inset-0 z-[430] pointer-events-none flex items-center justify-center"
          >
            {/* Scaled-up Normal Calendar Card acting as the cinematic physical transition object */}
            <div
              className={`relative w-[132vw] min-w-[480px] h-[126vh] rounded-[48px] border-[4px] flex flex-col items-center justify-center shadow-[0_0_90px_rgba(0,0,0,0.85)] ${
                isDarkMode || wipeIdx >= 2
                  ? 'bg-neutral-950 border-neutral-400/70 text-white'
                  : 'bg-white border-neutral-800 text-neutral-900'
              }`}
            >
              {/* Giant Top Calendar Binder Rings silhouette */}
              <div
                className={`absolute -top-10 left-[18%] w-32 h-12 rounded-t-3xl border-t-4 border-l-4 border-r-4 ${
                  isDarkMode || wipeIdx >= 2
                    ? 'bg-neutral-950 border-neutral-400/70'
                    : 'bg-white border-neutral-800'
                }`}
              />
              <div
                className={`absolute -top-10 right-[18%] w-32 h-12 rounded-t-3xl border-t-4 border-l-4 border-r-4 ${
                  isDarkMode || wipeIdx >= 2
                    ? 'bg-neutral-950 border-neutral-400/70'
                    : 'bg-white border-neutral-800'
                }`}
              />

              {/* Background faint spinning clock etched on the giant passing card */}
              <div className="absolute inset-0 flex items-center justify-center opacity-10">
                <ReverseClock
                  size={340}
                  dur={1.8}
                  opacity={1}
                  color={isDarkMode || wipeIdx >= 2 ? '#e2e8f0' : '#0f172a'}
                />
              </div>

              <div className="relative z-10 text-center px-8">
                <div className="text-xs sm:text-sm font-bold tracking-[0.45em] uppercase opacity-55 mb-3">
                  Rewinding Through Time
                </div>
                <div className="text-6xl sm:text-8xl font-black tracking-tighter leading-none">
                  {ERA_WIPES[wipeIdx].wipeLabel}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
