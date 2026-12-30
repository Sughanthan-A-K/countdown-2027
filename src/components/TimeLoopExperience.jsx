import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import GandhiPic from './GandhiPic';
import GalaxyEnergyRayLayer, { PLANET_ORDER, getPlanetOrderIdx } from './GalaxyEnergyRayLayer';
import OrangePlanetLanding from './OrangePlanetLanding';
import GalaxySky from './GalaxySky';
import SignatureTimeMachine, {
  SHARED_TIMELINE_LABEL,
  CrystalHexIcon,
  CrystalCircleIcon,
  CrystalTriIcon,
} from './SignatureTimeMachine';
import { addDays, formatDate, getDaysRemaining } from '../utils/date';
import {
  unlockSpaceAudio,
  playCardSnap,
  playClockTick,
  playThunderFlash,
  playMachineSpinUp,
  setSpaceAmbience,
} from '../utils/spaceSoundEngine';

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

const FLY_ORIGINS = [
  { x: '-65vw', y: '95vh',  rotStart: -30, rotLand: -2.0 },
  { x: '70vw',  y: '98vh',  rotStart: 28,  rotLand: 1.7 },
  { x: '-85vw', y: '40vh',  rotStart: -22, rotLand: -1.3 },
  { x: '85vw',  y: '35vh',  rotStart: 24,  rotLand: 2.0 },
  { x: '-35vw', y: '105vh', rotStart: -15, rotLand: 0.8 },
  { x: '40vw',  y: '105vh', rotStart: 17,  rotLand: -1.0 },
];

// Stable object reference so React.memo(SignatureTimeMachine) skips re-renders during rapid pouring cards!
const CLOCKS_ALL_ON = { left: true, right: true, outer: true };

// Slow-to-fast card speed ramp — first cards visibly land one-by-one, then accelerate smoothly!
const getCardDelayMs = (cardIndex, eraId = 'present') => {
  if (eraId === 'present') {
    if (cardIndex === 1) return 950;
    if (cardIndex === 2) return 680;
    if (cardIndex === 3) return 480;
    if (cardIndex === 4) return 330;
    if (cardIndex === 5) return 220;
    return 155;
  }
  if (eraId === '20c') return Math.max(125, 150 - (cardIndex % 8) * 3);
  if (eraId === 'renaissance') return Math.max(106, 125 - (cardIndex % 8) * 3);
  if (eraId === 'ancient') return Math.max(96, 110 - (cardIndex % 8) * 2);
  if (eraId === 'ice') return 90;
  if (eraId === 'dino') return 82;
  return 78;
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

  // Cap reverse refill strictly below 4.0B (0.5B -> 3.9B) so it flows logically INTO the 4B Years Ago card!
  const bya = eraId === 'cosmos' ? '4.0' : Math.min(3.9, 0.5 + eraTick * 0.17).toFixed(1);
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

const RealDeckCard = React.memo(function RealDeckCard({ card, isDarkMode }) {
  const th = getThemeColors(card.eraId, isDarkMode);

  if (card.special === 'christmas') {
    return (
      <div className="relative pt-4 w-full flex justify-center">
        <div className="absolute top-1 left-[15%] w-12 h-4 rounded-t-lg border-t-2 border-l-2 border-r-2 border-slate-400/50 bg-[#040d21] z-10" />
        <div className="absolute top-1 right-[15%] w-12 h-4 rounded-t-lg border-t-2 border-l-2 border-r-2 border-slate-400/50 bg-[#040d21] z-10" />
        <div className="relative w-[85vw] max-w-[340px] aspect-[3/4] max-h-[450px] rounded-3xl border-2 border-amber-300/60 overflow-hidden flex flex-col items-center justify-between bg-gradient-to-b from-[#040d21] via-[#0b2042] to-[#153152] shadow-[0_18px_42px_rgba(0,0,0,0.42)] z-20">
          <img src="/Christmas/christmas_tree.png" alt="" decoding="async" className="absolute bottom-[14%] left-1/2 -translate-x-1/2 w-[78%] h-auto object-contain pointer-events-none" />
          <img src="/Christmas/gift_box.png" alt="" decoding="async" className="absolute bottom-[16%] left-[19%] w-9 h-9 object-contain" />
          <img src="/Christmas/gift_box_blue.png" alt="" decoding="async" className="absolute bottom-[16%] right-[19%] w-9 h-9 object-contain" />
          <img src="/Christmas/gift_box_gold.png" alt="" decoding="async" className="absolute bottom-[14.5%] left-[32%] w-8 h-8 object-contain" />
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
          <img src="/Doomsday/DOOMSDAY.jpg" alt="" decoding="async" className="absolute inset-0 w-full h-full object-cover" />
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
});

export default function TimeLoopExperience({
  active,
  isDarkMode = true,
  initialStage = 'rewind',
  stageJumpNonce = 0,
  devPlanetJump = null, // null | { idx: 0..5, nonce: number }
}) {
  const [eraId, setEraId] = useState('present');
  const [cards, setCards] = useState(() => [makeNextCard(0, 'present', 0)]);
  const [reverseSub, setReverseSub] = useState(null); // null | { en, ta }
  const [galaxySub, setGalaxySub] = useState(null);   // null | { en, ta }
  const [blackoutOhNo, setBlackoutOhNo] = useState(false); // Shows "Oh, oh no!" right on the final black screen before 4B card!
  const [blackoutFlash, setBlackoutFlash] = useState(false); // Continuous Time Machine continuity flashes during final blackout!
  const [galaxyFlash, setGalaxyFlash] = useState(0); // Soft dying flash pulses behind the Time Machine on Galaxy open
  const [blinkCut, setBlinkCut] = useState(false); // rapid blink-to-black handoff straight into Galaxy!
  const [lightningOn, setLightningOn] = useState(false); // electric arc storm crackling around the Time Machine!
  const [floating4BCard, setFloating4BCard] = useState('idle'); // 'idle' | 'floating' | 'gone'
  const [galaxyCutReady, setGalaxyCutReady] = useState(false);

  // Stage 1 — Cosmic Nebula Trail Galaxy Navigation State
  const [galaxyInteractive, setGalaxyInteractive] = useState(false);
  const [navStarted, setNavStarted] = useState(false);
  const [activePlanetIdx, setActivePlanetIdx] = useState(0); // Orange -> Green -> Violet -> Yellow Ring -> Red Ring -> Blue
  const [completedCount, setCompletedCount] = useState(0);
  const [planetReady, setPlanetReady] = useState(false);
  const [enteredPlanetIdx, setEnteredPlanetIdx] = useState(null);
  const [galaxyOccluded, setGalaxyOccluded] = useState(false);
  const [rayVisible, setRayVisible] = useState(false);
  const [rayFading, setRayFading] = useState(false);
  const [galaxySize, setGalaxySize] = useState({ width: 0, height: 0 });
  const [planetPoints, setPlanetPoints] = useState([]);

  // Stage 1 — Dec 31 Disturbance -> Background Flash Reveal (Machine STILL) -> Clocks Ramp Up -> Reverse Launch
  const [introPhase, setIntroPhase] = useState('glitch'); // 'glitch' | 'activate' | 'reversing'
  const [showBackdropMachine, setShowBackdropMachine] = useState(false);
  const [tmClockSpeed, setTmClockSpeed] = useState(0);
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
  const tmWrapRef = useRef(null);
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

  // Helper: sample ONE unbroken, C1-smooth zero-G curved path from center (0,0,bScale) -> Orange planet (tx,ty,0.06)
  // Zero pauses, zero direction snaps — mild left/down drift while receding, bending seamlessly into Orange gravity!
  const buildZeroGCruiseCurve = (bScale, tx, ty) => {
    const N = 8;
    const x = [];
    const y = [];
    const scale = [];
    const rotate = [];
    const rotateY = [];
    const rotateX = [];
    const opacity = [];
    const times = [];
    for (let i = 0; i <= N; i += 1) {
      const u = i / N;
      times.push(Number(u.toFixed(4)));
      x.push(Number((tx * Math.pow(u, 2.2)).toFixed(2)));
      y.push(Number((ty * Math.pow(u, 2.55) + Math.sin(u * Math.PI) * 18).toFixed(2)));
      const s = bScale * (0.04 + 0.96 * Math.pow(1 - u, 1.65));
      scale.push(Number(Math.max(0.06, s).toFixed(4)));
      rotate.push(Number((-36 * Math.pow(u, 1.35)).toFixed(2)));
      rotateY.push(Number((-22 * Math.pow(u, 1.3)).toFixed(2)));
      rotateX.push(Number((12 * Math.pow(u, 1.5)).toFixed(2)));
      opacity.push(u <= 0.87 ? 1 : Number(Math.max(0, 1 - (u - 0.87) / 0.13).toFixed(3)));
    }
    return { x, y, scale, rotate, rotateY, rotateX, opacity, times };
  };

  // Unbroken continuous falling/rotating trajectory — started ONCE with exact measured coordinates (ZERO double jerk!)
  const [flightReady, setFlightReady] = useState(false);
  const [continuousFlight, setContinuousFlight] = useState(() => {
    const w = typeof window !== 'undefined' ? window.innerWidth : 390;
    const h = typeof window !== 'undefined' ? window.innerHeight : 844;
    const bScale = w >= 768 ? 1.72 : w >= 640 ? 1.62 : 1.46;
    return buildZeroGCruiseCurve(bScale, -w * 0.42, h * 0.44);
  });

  // Silky 2-point single-curve crystal launch straight from the moving machine (ZERO keyframe stutter!)
  const buildCrystalFlight = (id, targetId, slotOffsetY, gentleRotDeg, color, glow) => {
    const box = galaxyBoxRef.current;
    const br = box ? box.getBoundingClientRect() : null;
    const w = galaxySizeRef.current.width || br?.width || window.innerWidth || 390;
    const h = galaxySizeRef.current.height || br?.height || window.innerHeight || 844;

    // Read live center & scale of the continuously falling machine
    let sx = w * 0.5;
    let sy = h * 0.54;
    let liveScale = tmScalesRef.current.galaxy || 0.58;
    if (tmWrapRef.current && br) {
      const tr = tmWrapRef.current.getBoundingClientRect();
      sx = tr.left - br.left + tr.width * 0.5;
      sy = tr.top - br.top + tr.height * 0.5;
      if (tr.height > 0) liveScale = Math.min(1.5, Math.max(0.25, tr.height / 420));
    }
    sy += slotOffsetY * liveScale;

    const fallbacks = {
      saturn: { x: w * 0.78, y: h * 0.21 },
      ocean: { x: w * 0.80, y: h * 0.78 },
      violet: { x: w * 0.16, y: h * 0.40 },
    };
    const tIdx = getPlanetOrderIdx(targetId);
    const pt = planetPointsRef.current[tIdx] || fallbacks[targetId] || { x: w * 0.5, y: h * 0.2 };

    const ex = sx + (pt.x - sx) * 0.92;
    const ey = sy + (pt.y - sy) * 0.92;

    return { id, sx, sy, ex, ey, rotTo: gentleRotDeg, color, glow };
  };

  // ONE Unbroken Zero-Gravity Galaxy Sequence (27.0s total — cinematic breathing room!):
  // Every subtitle appears strictly +0.6–0.7s AFTER the visual event, and stays 3.6–4.2s so BOTH EN & Tanglish are effortlessly readable!
  const startCrashSequence = (delayOffsetMs = 0) => {
    clearCrashTimers();
    const q = (ms, fn) => {
      crashTimersRef.current.push(setTimeout(fn, ms + delayOffsetMs));
    };

    const box = galaxyBoxRef.current;
    const br = box ? box.getBoundingClientRect() : null;
    const w = galaxySizeRef.current.width || br?.width || window.innerWidth || 390;
    const h = galaxySizeRef.current.height || br?.height || window.innerHeight || 844;
    const bScale = tmScalesRef.current.backdrop || 1.46;
    const orangeIdx = getPlanetOrderIdx('terracotta');
    const orangePt = planetPointsRef.current[orangeIdx] || { x: w * 0.08, y: h * 0.94 };
    const curve = buildZeroGCruiseCurve(bScale, orangePt.x - w * 0.5, orangePt.y - h * 0.5);

    setContinuousFlight(curve);
    setFlightReady(true); // Start drifting weightlessly RIGHT AWAY with the 4B card!
    setMachinePhase('receding');
    setInstalledCrystals({ hex: true, circle: true, tri: true });
    setChargingCrystal(null);
    setAttractingPlanetId(null);
    setClocksRunning({ left: true, right: true, outer: true });
    setMachinePower('full');
    setMachineFlicker(false);
    setFlyingCrystals([]);
    setOrangeEntryFlash(false);
    setGalaxyShake(false);
    setGalaxySub(null);
    setGalaxyFlash(0);

    // Gentle dying background flashes on arrival (light -> lighter -> faint -> OFF)
    q(260,  () => setGalaxyFlash(0.62));
    q(480,  () => setGalaxyFlash(0));
    q(1020, () => setGalaxyFlash(0.42));
    q(1240, () => setGalaxyFlash(0));
    q(1820, () => setGalaxyFlash(0.24));
    q(2040, () => setGalaxyFlash(0));
    q(2680, () => setGalaxyFlash(0.12));
    q(2920, () => setGalaxyFlash(0));

    // Line 9 (+0.7s after 4B card appears -> 3.8s read window)
    q(700,  () => setGalaxySub({ en: 'Oh no! What is this? Four billion years ago?!', ta: 'Oh no! Idhu enna? Four billion years ago-va?!' }));
    q(4500, () => setGalaxySub(null));

    // Line 10 (right as machine pulls back revealing all 6 planets -> 3.6s read window)
    q(4800, () => setGalaxySub({ en: 'Where am I now? Am I in a galaxy?', ta: 'Naan ippo enga irukken? Oru galaxy-la irukkena?' }));
    q(8400, () => setGalaxySub(null));

    // Soft power flicker while smoothly curving backward
    q(6800, () => { setMachineFlicker(true); playPowerDownHum(); });
    q(7000, () => setMachineFlicker(false));
    q(7450, () => { setMachineFlicker(true); setMachinePower('weak'); });
    q(7650, () => setMachineFlicker(false));

    // Crystal 1 (Hex) -> Saturn: visibly detaches at 9.0s, reaction line at 9.7s (+0.7s AFTER leaving!)
    q(8000, () => setAttractingPlanetId('saturn'));
    q(8450, () => { setChargingCrystal('hex'); playCosmicChime(293.66, 0.9, 0.028); });
    q(9000, () => {
      const fl = buildCrystalFlight('hex', 'saturn', -68, 28, '#fbbf24', 'rgba(251,191,36,0.72)');
      setInstalledCrystals((p) => ({ ...p, hex: false }));
      setChargingCrystal(null);
      setClocksRunning((c) => ({ ...c, left: false }));
      setFlyingCrystals((prev) => [...prev, fl]);
      playCrystalDetach(523.25);
    });
    q(9700, () => setGalaxySub({ en: 'What?! Those crystals are flying away!', ta: 'Ennadhu?! Andha crystals parandhu pogudhu!' }));
    q(10800, () => setAttractingPlanetId(null));

    // Crystal 2 (Circle) -> Ocean: visibly detaches at 13.0s, reaction line at 13.7s (+0.7s AFTER leaving!)
    q(11900, () => setAttractingPlanetId('ocean'));
    q(12450, () => { setChargingCrystal('circle'); playCosmicChime(261.63, 0.9, 0.028); });
    q(13000, () => {
      const fl = buildCrystalFlight('circle', 'ocean', 2, -24, '#2dd4bf', 'rgba(45,212,191,0.72)');
      setInstalledCrystals((p) => ({ ...p, circle: false }));
      setChargingCrystal(null);
      setClocksRunning((c) => ({ ...c, right: false }));
      setFlyingCrystals((prev) => [...prev, fl]);
      playCrystalDetach(440);
    });
    q(13700, () => setGalaxySub({ en: 'Where did they all go?', ta: 'Avai ellam enga poiduchu?' }));
    q(14800, () => setAttractingPlanetId(null));

    // Crystal 3 (Tri) -> Violet: visibly detaches at 17.0s, reaction line at 17.7s (+0.7s AFTER all 3 are gone!)
    q(15900, () => setAttractingPlanetId('violet'));
    q(16450, () => { setChargingCrystal('tri'); playCosmicChime(220.0, 0.9, 0.028); });
    q(17000, () => {
      const fl = buildCrystalFlight('tri', 'violet', 72, 30, '#c084fc', 'rgba(192,132,252,0.74)');
      setInstalledCrystals({ hex: false, circle: false, tri: false });
      setChargingCrystal(null);
      setClocksRunning({ left: false, right: false, outer: false });
      setMachinePower('critical');
      setFlyingCrystals((prev) => [...prev, fl]);
      playCrystalDetach(392);
    });
    q(17700, () => setGalaxySub({ en: 'Oh no! All the crystals are gone!', ta: 'Oh no! Ella crystals-um poiduchu!' }));

    // Power cuts OFF & smooth Orange gravity zoom begins along the EXACT unbroken curve
    q(19200, () => {
      setAttractingPlanetId('terracotta');
      setFlyingCrystals([]);
      setMachinePower('off');
      setMachineFlicker(true);
      playPowerDownHum();
      setMachinePhase('falling'); // ONLY triggers camera zoom; machine keeps moving on its unbroken curve!
    });
    q(19420, () => setMachineFlicker(false));

    // Line 17 (+2.4s into visible gravity pull -> 4.2s comfortable read window)
    q(21600, () => setGalaxySub({ en: 'Oh my God! Something… the gravity of this planet is pulling us in!', ta: 'Oh my God! Edho… indha planet gravity nammala ilukkudhu!' }));

    q(25800, () => setGalaxySub(null));
    q(26200, () => setOrangeEntryFlash(true));
    q(27000, () => {
      setMachinePhase('crashed');
      setAttractingPlanetId(null);
      setFlyingCrystals([]);
      setOrangeEntryFlash(false);
      setGalaxySub(null);
      setActivePlanetIdx(0);
      setCompletedCount(0);
      setEnteredPlanetIdx(orangeIdx); // AUTOMATIC free-fall INTO the Orange planet WITH the Time Machine!
      if (navigator.vibrate) navigator.vibrate([26, 20]);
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

  // Keep live energy ray anchored cleanly ONLY when camera is idle at scale 1 (NEVER re-measure mid-zoom!)
  useEffect(() => {
    if (!galaxyCutReady || enteredPlanetIdx !== null || machinePhase === 'falling') return;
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
  }, [galaxyCutReady, enteredPlanetIdx, machinePhase, completedCount, navStarted]);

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
      unlockSpaceAudio();
      setSpaceAmbience('galaxy');
      deckStopRef.current = true;
      if (deckTimerRef.current) { clearTimeout(deckTimerRef.current); deckTimerRef.current = null; }
      setReverseSub(null);
      setGalaxySub(null);
      setBlackoutOhNo(false);
      setBlackoutFlash(false);
      setGalaxyFlash(0);
      setFloating4BCard('gone');
      setBlinkCut(false);
      setEraId('cosmos');
      setGalaxyCutReady(true);
      setGalaxyInteractive(false);
      setNavStarted(false);
      setActivePlanetIdx(0);
      setCompletedCount(0);
      setPlanetReady(false);
      setEnteredPlanetIdx(null);
      setGalaxyOccluded(false);
      setRayVisible(false);
      setRayFading(false);
      setIntroPhase('reversing');
      setTmLeverDown(false);
      setFlightReady(false);
      setMachinePhase('arriving');
      const t = setTimeout(() => {
        measurePlanets();
        startCrashSequence(0);
      }, 45);
      return () => {
        clearTimeout(t);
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
    setReverseSub(null); // No subtitle right away — let the backlight reveal speak first!
    setGalaxySub(null);
    setBlackoutOhNo(false);
    setBlackoutFlash(false);
    setGalaxyFlash(0);
    setBlinkCut(false);
    setLightningOn(false);
    setFloating4BCard('idle');
    setGalaxyCutReady(false);
    setGalaxyInteractive(false);
    setNavStarted(false);
    setActivePlanetIdx(0);
    setCompletedCount(0);
    setPlanetReady(false);
    setEnteredPlanetIdx(null);
    setGalaxyOccluded(false);
    setRayVisible(false);
    setRayFading(false);
    setIntroPhase('glitch');
    setShowBackdropMachine(false);
    setTmClockSpeed(0);
    setTmLeverDown(true); // Lever starts DOWN initially
    setFlightReady(false);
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
    // Pauseable absolute-timestamp timeline scheduler:
    // Prevents tab-switch / background-app throttling from firing multiple transition cards on top of each other!
    const events = [];
    let nextEventTimer = null;
    let paused = Boolean(typeof document !== 'undefined' && document.hidden);
    let elapsedMs = 0;
    let resumedAt = performance.now();

    const getElapsed = () => (paused ? elapsedMs : elapsedMs + (performance.now() - resumedAt));

    const pumpEvents = () => {
      if (cancelled || paused) return;
      const nowElapsed = getElapsed();
      let nextEvt = null;
      for (let i = 0; i < events.length; i += 1) {
        const ev = events[i];
        if (ev.done) continue;
        if (ev.atMs <= nowElapsed + 8) {
          ev.done = true;
          ev.fn();
        } else if (!nextEvt || ev.atMs < nextEvt.atMs) {
          nextEvt = ev;
        }
      }
      if (cancelled || paused || !nextEvt) return;
      const waitMs = Math.max(0, nextEvt.atMs - getElapsed());
      nextEventTimer = setTimeout(() => {
        nextEventTimer = null;
        pumpEvents();
      }, waitMs);
    };

    const schedule = (ms, fn) => {
      events.push({ atMs: ms, fn, done: false });
    };

    // 0.0s -> 2.8s: ONLY Dec 31 card (NO Time Machine yet!).
    // Initial bright thunder flash lights up BEHIND the Dec 31 card -> +0.5s reaction!
    unlockSpaceAudio();
    setSpaceAmbience('off');
    playGlitchDisturbance();
    playThunderFlash(false);
    setShowBackdropMachine(false);
    setTmClockSpeed(0);
    setTmLeverDown(true);
    setLightningOn(true);
    if (navigator.vibrate) navigator.vibrate([16, 22]);
    schedule(380, () => setLightningOn(false));
    schedule(520, () => setReverseSub({ en: "What's happening here?", ta: 'Inga enna nadakkudhu?' }));

    // 2.8s -> 4.0s: Second background flash reveals the STILL Time Machine behind the card (clockSpeed = 0!)
    schedule(2800, () => {
      setShowBackdropMachine(true);
      setTmClockSpeed(0);
      setLightningOn(true);
      playThunderFlash(false);
    });
    schedule(3160, () => setLightningOn(false));
    // +0.7s AFTER Time Machine reveals! (3.5s -> 6.5s = 3.0s reading room!)
    schedule(3500, () => setReverseSub({ en: 'What is this machine?', ta: 'Idhu enna machine?' }));

    // 4.0s -> 6.8s: Third flash snaps lever UP and clocks ramp SLOW -> FASTER
    schedule(4000, () => {
      setTmLeverDown(false);
      setIntroPhase('activate');
      setTmClockSpeed(0.25);
      setLightningOn(true);
      playThunderFlash(false);
      playMachineActivate();
      playMachineSpinUp();
    });
    schedule(4300, () => setLightningOn(false));
    schedule(5000, () => setTmClockSpeed(0.85));
    schedule(5600, () => {
      setLightningOn(true);
      playThunderFlash(false);
    });
    schedule(5830, () => setLightningOn(false));
    schedule(6100, () => setTmClockSpeed(1.8));

    // 6.8s -> 20.8s: Very fast clocks + slow-to-fast card refill (14s breathable cinema!)
    const LAUNCH_DELAY_MS = 6800;
    const spawnNextCard = (firstImmediate = false) => {
      if (cancelled || paused || deckStopRef.current) return;
      const nextIdx = cardIdxRef.current + 1;
      const delay = firstImmediate ? 680 : getCardDelayMs(nextIdx, eraIdRef.current);
      deckTimerRef.current = setTimeout(() => {
        if (cancelled || paused || deckStopRef.current) return;
        cardIdxRef.current = nextIdx;
        eraTickRef.current += 1;
        const next = makeNextCard(nextIdx, eraIdRef.current, eraTickRef.current);
        setCards((prev) => [...prev.slice(-2), next]);
        playCardSnap(Math.min(1, nextIdx / 60));
        spawnNextCard(false);
      }, delay);
    };

    schedule(LAUNCH_DELAY_MS, () => {
      setIntroPhase('reversing');
      setTmClockSpeed(3.2);
      playTransitionWhoosh(1.0);
      spawnNextCard(true);
    });

    // Crisp, breathable verbatim lines paced 3.4–3.6s each, reacting AFTER clocks & cards visibly reverse!
    schedule(7000,  () => setReverseSub({ en: "Wait… it's going backwards!", ta: 'Wait… idhu reverse-la pogudhu!' }));
    schedule(10400, () => setReverseSub({ en: 'Is this… time travel?', ta: 'Idhu… time travel-aa?' }));
    schedule(13900, () => setReverseSub({ en: "No, no, no! This shouldn't be happening!", ta: 'Vendaam, vendaam! Idhu nadakka koodaadhu!' }));
    schedule(17700, () => setReverseSub({ en: 'No, no… hold on!', ta: 'Vendaam… pidichuko!' }));

    // Smooth era progression across the 14s refill
    const FAST_ERAS = [
      { id: '20c',         atMs: 10500 },
      { id: 'renaissance', atMs: 12400 },
      { id: 'ancient',     atMs: 14200 },
      { id: 'ice',         atMs: 15900 },
      { id: 'dino',        atMs: 17500 },
      { id: 'earth',       atMs: 19100 },
    ];
    FAST_ERAS.forEach(({ id, atMs }) => {
      schedule(atMs, () => {
        eraIdRef.current = id;
        eraTickRef.current = 0;
        setEraId(id);
        playTransitionWhoosh(1.2);
      });
    });

    // 7 background thunder flashes spread evenly throughout the 14s refill
    const thunderPulses = [7800, 9900, 12000, 14100, 16200, 18200, 19900];
    thunderPulses.forEach((ms) => {
      schedule(ms, () => {
        setLightningOn(true);
        playThunderFlash(false);
      });
      schedule(ms + 210, () => setLightningOn(false));
    });

    // 6 quick black blinks spread evenly throughout the 14s refill
    const blinkPulses = [8800, 10900, 13100, 15200, 17200, 19200];
    blinkPulses.forEach((ms) => {
      schedule(ms, () => setBlinkCut(true));
      schedule(ms + 120, () => setBlinkCut(false));
    });

    // Final bright thunder flash -> 3.6s FULL BLACK SCREEN with "Oh, oh no!" -> Galaxy!
    schedule(20800, () => {
      setLightningOn(true);
      playThunderFlash(true);
      setTmClockSpeed(0);
      deckStopRef.current = true;
      if (deckTimerRef.current) {
        clearTimeout(deckTimerRef.current);
        deckTimerRef.current = null;
      }
      setReverseSub(null);
    });
    schedule(21200, () => {
      setLightningOn(false);
      setBlinkCut(true);
      setBlackoutFlash(true); // Continuous pulsing flashes through final blackout into Galaxy!
    });
    schedule(21700, () => setBlackoutOhNo(true));
    schedule(24600, () => setBlackoutOhNo(false));
    schedule(24800, () => {
      setBlackoutOhNo(false);
      setBlackoutFlash(false);
      setGalaxyCutReady(true);
      setSpaceAmbience('galaxy');
      setEraId('cosmos');
      setFlightReady(false);
      setMachinePhase('arriving');
      setInstalledCrystals({ hex: true, circle: true, tri: true });
      setMachinePower('full');
      setFloating4BCard('idle');
      setGalaxySub(null);
      setGalaxyFlash(0);
      setBlinkCut(false);
    });
    schedule(24930, () => {
      measurePlanets();
      setFloating4BCard('floating'); // Drift 4B card AND Time Machine together in zero gravity!
      startCrashSequence(0);
    });
    schedule(31950, () => setFloating4BCard('gone'));

    const handleVisibilityChange = () => {
      if (cancelled) return;
      if (document.hidden) {
        if (!paused) {
          elapsedMs = getElapsed();
          paused = true;
          if (nextEventTimer) {
            clearTimeout(nextEventTimer);
            nextEventTimer = null;
          }
          if (deckTimerRef.current) {
            clearTimeout(deckTimerRef.current);
            deckTimerRef.current = null;
          }
        }
      } else if (paused) {
        paused = false;
        resumedAt = performance.now();
        pumpEvents();
        if (!deckStopRef.current && getElapsed() >= LAUNCH_DELAY_MS) {
          spawnNextCard(false);
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    pumpEvents();

    return () => {
      cancelled = true;
      deckStopRef.current = true;
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (nextEventTimer) {
        clearTimeout(nextEventTimer);
        nextEventTimer = null;
      }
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
      setSpaceAmbience('off');
    };
  }, [active, initialStage, stageJumpNonce]);

  // Precision mechanical clockwork tick synced live to Time Machine clockSpeed during intro
  useEffect(() => {
    if (!active || galaxyCutReady || !showBackdropMachine || tmClockSpeed <= 0 || blinkCut) return undefined;
    const intervalMs = Math.max(115, Math.round(720 / Math.max(0.25, tmClockSpeed * 2.1)));
    const id = setInterval(() => {
      if (!document.hidden) playClockTick(tmClockSpeed);
    }, intervalMs);
    return () => clearInterval(id);
  }, [active, galaxyCutReady, showBackdropMachine, tmClockSpeed, blinkCut]);

  // Dev Toolbox (Shift + N) 1-click jump straight to any planet's crashed/glow state
  useEffect(() => {
    if (!active || !devPlanetJump) return;
    if (rayArrivalTimerRef.current) { clearTimeout(rayArrivalTimerRef.current); rayArrivalTimerRef.current = null; }
    if (rayFadeTimerRef.current) { clearTimeout(rayFadeTimerRef.current); rayFadeTimerRef.current = null; }
    clearCrashTimers();
    const targetIdx = Math.max(0, Math.min(PLANET_ORDER.length - 1, devPlanetJump.idx));
    deckStopRef.current = true;
    setReverseSub(null);
    setGalaxySub(null);
    setBlackoutOhNo(false);
    setBlackoutFlash(false);
    setBlinkCut(false);
    setEraId('cosmos');
    setGalaxyCutReady(true);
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
    setGalaxyOccluded(false);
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
    setGalaxyOccluded(false);
    setTimeout(measurePlanets, 50);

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

  // Exact transformOrigin:'0 0' math so the camera pulls straight INTO the Orange planet WITH the falling Time Machine!
  const cameraTarget = useMemo(() => {
    const orangeIdx = getPlanetOrderIdx('terracotta');
    const zoomIdx = enteredPlanetIdx !== null ? enteredPlanetIdx : machinePhase === 'falling' ? orangeIdx : null;
    if (zoomIdx === null || !galaxySize.width || !galaxySize.height || !planetPoints[zoomIdx]) {
      return { scale: 1, x: 0, y: 0 };
    }
    const p = planetPoints[zoomIdx];
    const scale = enteredPlanetIdx !== null ? PLANET_ORDER[zoomIdx].zoomScale : 3.4;
    const cx = galaxySize.width * 0.5;
    const cy = galaxySize.height * 0.5;
    return {
      scale,
      x: cx - p.x * scale,
      y: cy - p.y * scale,
    };
  }, [enteredPlanetIdx, machinePhase, galaxySize, planetPoints]);

  if (!active) return null;

  const activeTheme = useMemo(() => getThemeColors(eraId, isDarkMode), [eraId, isDarkMode]);
  const galaxyPaused = enteredPlanetIdx !== null;
  const latestCard = cards.length > 0 ? cards[cards.length - 1] : null;
  const latestCardIdx = latestCard ? latestCard.index : 0;
  // Throttled monitor timeline readout (~every 2–3 cards / instant on era change) so SignatureTimeMachine stays memoized!
  const dec31TimelineLabel = useMemo(() => {
    if (!latestCard) return 'Dec 31, 2026';
    if (eraId === 'present' || eraId === '20c' || eraId === 'renaissance' || eraId === 'ancient') {
      return latestCard.dateText;
    }
    if (eraId === 'ice') return `Ice Age · ${latestCard.displayCount} YA`;
    if (eraId === 'dino') return `Dinosaurs · ${latestCard.displayCount} YA`;
    if (eraId === 'earth') return `Earth · ${latestCard.displayCount} YA`;
    return SHARED_TIMELINE_LABEL;
  }, [eraId, Math.floor(latestCardIdx / 3)]);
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
  // Exact 6-layer battery drain across reverse eras: 6-5 GREEN -> 4-3 YELLOW -> 2-1 RED (last 1 RED cell on Galaxy/Orange!)
  const eraBatteryMap = {
    present: 100,
    '20c': 83,
    renaissance: 66,
    ancient: 50,
    ice: 33,
    dino: 22,
    earth: 16,
    cosmos: 16,
  };
  const dec31BatteryLevel = introPhase === 'glitch' ? 100 : (eraBatteryMap[eraId] ?? 0);
  const baseCardReveal = Math.min(0.32, Math.max(0, (Math.floor(latestCardIdx / 6) * 6 - 2) / 34) * 0.32);
  const machineRevealOpacity =
    introPhase === 'glitch'
      ? 0.72
      : introPhase === 'activate'
        ? 0.80
        : Math.min(0.96, 0.80 + baseCardReveal * 0.25 + (eraProgressMap[eraId] || 0) * 0.16);

  return (
    <motion.div
      initial={false}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      style={{
        backgroundColor: galaxyCutReady ? '#010208' : activeTheme.bg,
        transition: galaxyCutReady ? 'none' : 'background-color 0.3s ease-out',
      }}
      className="fixed inset-0 z-[400] overflow-hidden select-none touch-none flex items-center justify-center"
    >
      {/* GPU-composited micro-shake, card glitch & scanline sweep */}
      <style>{`
        @keyframes tl-impact-shake {
          0% { transform: translate3d(0, 0, 0); }
          22% { transform: translate3d(-2.5px, 2px, 0); }
          48% { transform: translate3d(2.5px, -2px, 0); }
          74% { transform: translate3d(-1.5px, 1px, 0); }
          100% { transform: translate3d(0, 0, 0); }
        }
        @keyframes tl-scan-sweep {
          0%   { transform: translate3d(0, -100%, 0); opacity: 0; }
          20%  { opacity: 0.42; }
          80%  { opacity: 0.28; }
          100% { transform: translate3d(0, 100vh, 0); opacity: 0; }
        }
        .tl-galaxy-paused,
        .tl-galaxy-paused * {
          animation-play-state: paused !important;
        }
        @keyframes tl-timeline-glitch-loop {
          0%, 82%, 100% { transform: translate3d(0, 0, 0); }
          84% { transform: translate3d(-4px, 1px, 0); }
          86% { transform: translate3d(4px, -1px, 0); }
          88% { transform: translate3d(-2px, 0, 0); }
          90% { transform: translate3d(0, 0, 0); }
          95% { transform: translate3d(2px, -1px, 0); }
          97% { transform: translate3d(-1px, 0, 0); }
        }
        @keyframes tl-card-fly {
          from {
            transform: translate3d(var(--cx, 0px), var(--cy, 0px), 0) rotate(var(--cr0, 0deg)) scale(1.08);
          }
          to {
            transform: translate3d(0, 0, 0) rotate(var(--cr1, 0deg)) scale(1);
          }
        }
        @keyframes tl-earthquake {
          0%, 100% { transform: translate3d(0, 0, 0) rotate(0deg); }
          14%      { transform: translate3d(-3px, 1.5px, 0) rotate(-0.5deg); }
          28%      { transform: translate3d(3.5px, -2px, 0) rotate(0.6deg); }
          44%      { transform: translate3d(-2.5px, -1.5px, 0) rotate(-0.4deg); }
          60%      { transform: translate3d(3px, 2px, 0) rotate(0.5deg); }
          78%      { transform: translate3d(-2.5px, 1px, 0) rotate(-0.4deg); }
        }
        @keyframes tl-blackout-flash {
          0%   { opacity: 0.14; }
          14%  { opacity: 0.56; }
          28%  { opacity: 0.12; }
          44%  { opacity: 0.46; }
          58%  { opacity: 0.08; }
          74%  { opacity: 0.62; }
          88%  { opacity: 0.24; }
          100% { opacity: 0.86; }
        }
      `}</style>

      {/* Stage 1 Galaxy Scene: completely UNMOUNTED once occluded by opaque Orange Planet (zero background DOM/GPU/work!) */}
      {galaxyCutReady && !galaxyOccluded && (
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
          {/* Full-bleed viewport Galaxy Sky stays OUTSIDE the zoom wrapper so zooming NEVER cuts off the sky edge! */}
          <GalaxySky paused={galaxyPaused} />

          {/* Soft dying background flash pulses when arriving in Galaxy (behind Time Machine & planets!) */}
          {galaxyFlash > 0 && (
            <div
              className="absolute inset-0 z-[15] pointer-events-none transition-opacity duration-200"
              style={{
                opacity: galaxyFlash,
                background:
                  'radial-gradient(circle at 50% 48%, rgba(255,255,255,0.92) 0%, rgba(224,231,255,0.58) 32%, rgba(99,102,241,0.22) 64%, transparent 100%)',
              }}
            />
          )}

          {/* GPU-Accelerated Camera Zoom Wrapper — stays completely UNZOOMED (scale: 1) until all 3 crystals leave & gravity pulls! */}
          <motion.div
            animate={cameraTarget}
            transition={{
              duration: enteredPlanetIdx !== null ? 1.15 : machinePhase === 'falling' ? 7.6 : 0.9,
              ease: machinePhase === 'falling' && enteredPlanetIdx === null ? [0.42, 0, 0.85, 0.65] : [0.22, 1, 0.36, 1],
            }}
            style={{
              transformOrigin: '0px 0px',
              willChange: 'transform',
              backfaceVisibility: 'hidden',
              visibility: galaxyOccluded ? 'hidden' : 'visible',
            }}
            className={`absolute inset-0 w-full h-full ${galaxyPaused ? 'tl-galaxy-paused' : ''}`}
          >

            {/* Signature Time Machine IN FRONT of all 6 distant planets (z-30 > planets z-20)!
                ONE unbroken continuous rotating fall from full Dec 31 scale straight into Orange — crystals pull out MID-MOTION! */}
            {machinePhase !== 'crashed' && (
              <div
                style={{ perspective: '1100px' }}
                className="absolute inset-0 flex items-center justify-center z-30 pointer-events-none"
              >
                <motion.div
                  ref={tmWrapRef}
                  initial={false}
                  animate={
                    flightReady
                      ? {
                          x: continuousFlight.x,
                          y: continuousFlight.y,
                          scale: continuousFlight.scale,
                          rotate: continuousFlight.rotate,
                          rotateY: continuousFlight.rotateY,
                          rotateX: continuousFlight.rotateX,
                          opacity: continuousFlight.opacity,
                        }
                      : {
                          x: 0,
                          y: 0,
                          scale: tmScales.backdrop,
                          rotate: 0,
                          rotateY: 0,
                          rotateX: 0,
                          opacity: 1,
                        }
                  }
                  transition={
                    flightReady
                      ? {
                          duration: 27.0,
                          times: continuousFlight.times,
                          ease: 'linear',
                        }
                      : { duration: 0 }
                  }
                  style={{ transformStyle: 'preserve-3d', willChange: 'transform, opacity' }}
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
                    batteryLevel={16}
                    powerTier={machinePower}
                    dimFlicker={machineFlicker}
                    timelineLabel={SHARED_TIMELINE_LABEL}
                  />
                </motion.div>
              </div>
            )}

            {/* Silky 2-Point Crystal Extraction (ZERO keyframe stutter, pure 60fps GPU glide!) */}
            {flyingCrystals.length > 0 && (
              <div className="absolute inset-0 pointer-events-none z-[32] overflow-hidden">
                {flyingCrystals.map((fc) => (
                  <motion.div
                    key={`sprite-${fc.id}`}
                    initial={{ x: fc.sx, y: fc.sy, scale: 0.72, rotate: 0, opacity: 1 }}
                    animate={{ x: fc.ex, y: fc.ey, scale: 0.04, rotate: fc.rotTo, opacity: 0 }}
                    transition={{ duration: 2.35, ease: [0.22, 0.42, 0.35, 1] }}
                    style={{ left: -20, top: -20, willChange: 'transform, opacity', backfaceVisibility: 'hidden', transform: 'translateZ(0)' }}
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
                  animate={galaxyPaused ? undefined : { x: [0, 3, 0], y: [0, -2, 0] }}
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
                  animate={galaxyPaused ? undefined : { x: [0, 5, 0], y: [0, -4, 0], rotate: [12, 16, 12] }}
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
                  animate={galaxyPaused ? undefined : { x: [0, 11, 0], y: [0, -8, 0] }}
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
                  animate={galaxyPaused ? undefined : { x: [0, -10, 0], y: [0, 11, 0] }}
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
                  animate={galaxyPaused ? undefined : { x: [-10, 14, -10], y: [-7, 9, -7], rotate: [-15, -10, -15] }}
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
                  animate={galaxyPaused ? undefined : { x: [-5, 7, -5], y: [5, -6, 5] }}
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

          {/* "4 Billion Years Ago" Cosmic Calendar Card — exact natural RealDeckCard layout in cosmic violet/indigo!
              max-w-[400px] wrapper keeps both top anchors pixel-locked to the card corners on ALL screen widths! */}
          {floating4BCard !== 'gone' && (
            <motion.div
              initial={{ x: 0, y: 0, rotate: -1.5, scale: 1, opacity: 1 }}
              animate={
                floating4BCard === 'floating'
                  ? { x: '150vw', y: '-34vh', rotate: 38, scale: 0.72, opacity: 1 }
                  : { x: 0, y: 0, rotate: -1.5, scale: 1, opacity: 1 }
              }
              transition={{ duration: 6.8, ease: [0.32, 0.08, 0.56, 1] }}
              className="absolute inset-0 z-[36] flex items-center justify-center pointer-events-none"
            >
              <div className="relative pt-4 w-full max-w-[400px] flex justify-center">
                <div
                  style={{ backgroundColor: ERA_THEMES.cosmos.cardBg, borderColor: ERA_THEMES.cosmos.border }}
                  className="absolute top-1 left-[15%] w-12 h-4 rounded-t-lg border-t-2 border-l-2 border-r-2 z-10"
                />
                <div
                  style={{ backgroundColor: ERA_THEMES.cosmos.cardBg, borderColor: ERA_THEMES.cosmos.border }}
                  className="absolute top-1 right-[15%] w-12 h-4 rounded-t-lg border-t-2 border-l-2 border-r-2 z-10"
                />
                <div
                  style={{
                    background: ERA_THEMES.cosmos.cardGradient,
                    borderColor: ERA_THEMES.cosmos.border,
                    color: ERA_THEMES.cosmos.text,
                    boxShadow: '0 24px 60px rgba(0,0,0,0.82), 0 0 38px rgba(129,140,248,0.22)',
                  }}
                  className="w-[85vw] max-w-[340px] aspect-[3/4] max-h-[450px] rounded-3xl flex flex-col relative overflow-visible border-2 z-20"
                >
                  <div className="pt-8 sm:pt-10 px-8 flex flex-col items-center w-full z-10 relative">
                    <h2 className="text-lg sm:text-xl font-black tracking-widest uppercase">
                      Before Time
                    </h2>
                  </div>

                  <div className="flex-1 flex flex-col items-center justify-center relative w-full mt-2 z-10">
                    <div className="w-full flex justify-start pl-8 z-20 mb-[-0.75rem]">
                      <span style={{ color: ERA_THEMES.cosmos.sub }} className="font-bold text-xs sm:text-sm tracking-widest uppercase">
                        Era
                      </span>
                    </div>
                    <h1 className="text-[5.8rem] sm:text-[7.2rem] font-black leading-none tracking-tighter text-center select-none drop-shadow-[0_0_24px_rgba(251,191,36,0.38)]">
                      4B
                    </h1>
                    <div className="w-full flex justify-end pr-8 z-20 mt-[-0.75rem]">
                      <span style={{ color: ERA_THEMES.cosmos.sub }} className="font-bold text-lg sm:text-xl italic">
                        years ago
                      </span>
                    </div>
                  </div>

                  <div className="pb-6 sm:pb-8 flex justify-center w-full relative z-10">
                    <div
                      style={{ backgroundColor: ERA_THEMES.cosmos.cardBg, borderColor: ERA_THEMES.cosmos.border, color: ERA_THEMES.cosmos.text }}
                      className="px-6 py-2 rounded-full border-2 cursor-default select-none"
                    >
                      <span className="text-[10px] sm:text-xs font-bold tracking-[0.2em] uppercase">
                        4 Billion Years Ago
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

        </div>
      )}

      {/* Active Planet Layer: mounted strictly when a planet is entered (independent from Galaxy so Galaxy can unmount cleanly!) */}
      <AnimatePresence>
        {galaxyCutReady && enteredPlanetIdx !== null && PLANET_ORDER[enteredPlanetIdx] && (() => {
          const meta = PLANET_ORDER[enteredPlanetIdx];
          if (meta.id === 'terracotta') {
            return (
              <OrangePlanetLanding
                key="orange-planet-landing"
                timelineLabel={SHARED_TIMELINE_LABEL}
                onLanded={() => setGalaxyOccluded(true)}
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
              className="absolute inset-0 z-[450] flex flex-col items-center justify-center px-8 text-center backdrop-blur-[2px]"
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

      {/* Real Bright Thunder Light Flash STRICTLY BEHIND the Dec 31 card (z-[1] < card stack z-10) */}
      {lightningOn && !galaxyCutReady && (
        <div
          className="absolute inset-0 z-[1] pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 50% 44%, rgba(255,255,255,0.96) 0%, rgba(254,243,199,0.78) 32%, rgba(191,219,254,0.44) 64%, rgba(255,255,255,0.16) 100%)',
          }}
        />
      )}

      {/* Signature Time Machine behind Dec 31 card (revealed ONLY on the 2nd flash, z-[2] < card stack z-10!) */}
      {!galaxyCutReady && showBackdropMachine && (
        <div
          style={{
            animation: 'tl-timeline-glitch-loop 2.1s steps(1, end) infinite',
            willChange: 'transform',
          }}
          className="absolute inset-0 z-[2] flex items-center justify-center pointer-events-none overflow-hidden"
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
                  ? tmScales.backdrop * 0.96
                  : introPhase === 'activate'
                    ? tmScales.backdrop * 1.03
                    : tmScales.backdrop,
            }}
            transition={{
              duration: introPhase === 'activate' ? 0.7 : 0.18,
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
              batteryLevel={dec31BatteryLevel}
              timelineLabel={dec31TimelineLabel}
              leverPulled={tmLeverDown}
              clocksRunning={CLOCKS_ALL_ON}
              clockSpeed={tmClockSpeed}
              revealOpacity={machineRevealOpacity}
              accentColor={activeTheme.clock}
              dimFlicker={false}
            />
          </motion.div>
        </div>
      )}

      {/* Subtle chromatic scanline sweep behind the Dec 31 card (z-[3] < card stack z-10) */}
      {!galaxyCutReady && showBackdropMachine && (
        <div className="absolute inset-0 z-[3] pointer-events-none overflow-hidden">
          <div
            style={{
              animation: introPhase === 'glitch' ? 'tl-scan-sweep 0.52s ease-out forwards' : 'tl-scan-sweep 2.6s linear infinite',
              opacity: introPhase === 'glitch' ? 1 : 0.48,
              willChange: 'transform, opacity',
              background:
                'linear-gradient(180deg, transparent 0%, rgba(165,243,252,0.18) 38%, rgba(254,243,199,0.28) 50%, rgba(251,113,133,0.14) 62%, transparent 100%)',
            }}
            className="w-full h-24"
          />
        </div>
      )}

      {/* Earthquake-Shaking Rapid Pouring Card Stack */}
      {!galaxyCutReady && (
        <div
          style={{
            animation:
              introPhase === 'reversing'
                ? 'tl-earthquake 0.28s linear infinite'
                : undefined,
          }}
          className="relative z-10 w-full max-w-[400px] h-[60vh] min-h-[450px] flex items-center justify-center"
        >
          {cards.map((card, i) => {
            const isFirstBase = card.index === 0;
            const flyDur = getCardFlyDuration(card.index, card.eraId);
            return (
              <div
                key={card.id}
                style={
                  isFirstBase
                    ? { zIndex: 10 + i, transformOrigin: 'top center', backfaceVisibility: 'hidden' }
                    : {
                        zIndex: 10 + i,
                        transformOrigin: 'top center',
                        backfaceVisibility: 'hidden',
                        willChange: 'transform',
                        '--cx': card.fly.x,
                        '--cy': card.fly.y,
                        '--cr0': `${card.fly.rotStart}deg`,
                        '--cr1': `${card.fly.rotLand}deg`,
                        animation: `tl-card-fly ${flyDur}s cubic-bezier(0.22, 1, 0.36, 1) forwards`,
                      }
                }
                className="absolute inset-0 flex items-center justify-center"
              >
                <RealDeckCard card={card} isDarkMode={isDarkMode} />
              </div>
            );
          })}
        </div>
      )}

      {/* Live Reverse Time Travel Subtitle (English + Tanglish — EXACT SAME font size!) */}
      {!galaxyCutReady && reverseSub && (
        <div className="fixed bottom-12 inset-x-5 z-[435] flex justify-center pointer-events-none">
          <div className="px-4 py-2.5 rounded-2xl bg-black/82 border border-amber-200/35 text-center shadow-xl max-w-[360px] backdrop-blur-sm">
            <p className="text-amber-50 text-[13px] font-semibold tracking-wide leading-snug">
              {reverseSub.en}
            </p>
            {reverseSub.ta && (
              <p className="text-amber-200/90 text-[13px] font-semibold tracking-wide leading-snug mt-1">
                {reverseSub.ta}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Live Galaxy Hero Subtitle (English + Tanglish — EXACT SAME font size, outside galaxyBoxRef!) */}
      {galaxyCutReady && galaxySub && enteredPlanetIdx === null && (
        <div className="fixed bottom-12 inset-x-5 z-[435] flex justify-center pointer-events-none">
          <div className="px-4 py-2.5 rounded-2xl bg-black/82 border border-indigo-200/35 text-center shadow-xl max-w-[360px] backdrop-blur-sm">
            <p className="text-amber-50 text-[13px] font-semibold tracking-wide leading-snug">
              {galaxySub.en}
            </p>
            {galaxySub.ta && (
              <p className="text-indigo-200/95 text-[13px] font-semibold tracking-wide leading-snug mt-1">
                {galaxySub.ta}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Rapid Blink-to-Black Cut straight into Galaxy */}
      {blinkCut && (
        <div className="fixed inset-0 z-[445] bg-black pointer-events-none" />
      )}

      {/* Continuous pulsing continuity flash over the final black screen straight into Galaxy! */}
      {blinkCut && blackoutFlash && (
        <div
          className="fixed inset-0 z-[448] pointer-events-none"
          style={{
            animation: 'tl-blackout-flash 3.6s ease-in-out forwards',
            willChange: 'opacity',
            background:
              'radial-gradient(circle at 50% 48%, rgba(255,255,255,0.92) 0%, rgba(224,231,255,0.58) 32%, rgba(99,102,241,0.24) 64%, rgba(2,3,11,0.08) 100%)',
          }}
        />
      )}

      {/* "Oh no" rendered as the EXACT same bottom subtitle pill over the final black screen before 4B card! */}
      {blackoutOhNo && (
        <div className="fixed bottom-12 inset-x-5 z-[450] flex justify-center pointer-events-none">
          <div className="px-5 py-2 rounded-2xl bg-black/82 border border-amber-200/35 text-center shadow-xl max-w-[350px] backdrop-blur-sm">
            <p className="text-amber-50 text-[13px] font-semibold tracking-wide leading-snug">
              Oh, oh no!
            </p>
          </div>
        </div>
      )}
    </motion.div>
  );
}
