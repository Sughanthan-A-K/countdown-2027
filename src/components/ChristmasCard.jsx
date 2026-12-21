import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export default function ChristmasCard({ isTop }) {
  const [sparkleBurst, setSparkleBurst] = useState(0);
  const [isLit, setIsLit] = useState(false);
  const [activeEvent, setActiveEvent] = useState(null); // null | 'sleigh' | 'santaPeekLeft' | 'santaPeekRight' | 'reindeerPeek' | 'giftDrop'
  const [eventTick, setEventTick] = useState(0);
  const [extraGifts, setExtraGifts] = useState(0); // max 3 extra dropped gifts around tree

  // Persist gradual snow accumulation per day so it builds up naturally and lasts the whole day
  const snowStorageKey = useMemo(() => {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `christmasSnow_${y}-${m}-${day}`;
  }, []);

  const [snowLevel, setSnowLevel] = useState(() => {
    try {
      const saved = parseFloat(localStorage.getItem(snowStorageKey));
      if (!isNaN(saved) && saved >= 0 && saved <= 1) return saved;
    } catch (_) {}
    return 0.06; // subtle initial dusting as snow begins to fall
  });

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

  // Random playful Santa & Reindeer events every 6-10 seconds
  useEffect(() => {
    if (!isTop) {
      setActiveEvent(null);
      return;
    }
    const events = ['sleigh', 'santaPeekLeft', 'santaPeekRight', 'reindeerPeek', 'giftDrop'];
    let active = true;
    let nextTimer = null;
    let endTimer = null;

    const scheduleNext = (initialDelay = null) => {
      const delay = initialDelay ?? (5500 + Math.random() * 4500);
      nextTimer = setTimeout(() => {
        if (!active) return;
        const pick = events[Math.floor(Math.random() * events.length)];
        setActiveEvent(pick);
        setEventTick((t) => t + 1);

        if (pick === 'giftDrop') {
          setTimeout(() => {
            if (!active) return;
            setExtraGifts((g) => (g < 3 ? g + 1 : 3));
          }, 950);
        }

        const durMap = {
          sleigh: 5200,
          santaPeekLeft: 2800,
          santaPeekRight: 2800,
          reindeerPeek: 3000,
          giftDrop: 2600,
        };
        endTimer = setTimeout(() => {
          if (!active) return;
          setActiveEvent(null);
          scheduleNext();
        }, durMap[pick] || 3000);
      }, delay);
    };

    // Trigger first surprise quickly so user immediately sees it
    scheduleNext(2600);

    return () => {
      active = false;
      clearTimeout(nextTimer);
      clearTimeout(endTimer);
    };
  }, [isTop]);

  // Precompute snowflakes once so zero jitter across re-renders
  const snowflakes = useMemo(
    () =>
      Array.from({ length: 24 }, (_, i) => ({
        id: i,
        left: `${(i * 19 + 7) % 98}%`,
        size: 3 + (i % 4) * 1.5,
        duration: 5.5 + (i % 5) * 1.3,
        delay: -(i * 0.65),
        drift: i % 2 === 0 ? 12 : -12,
        opacity: 0.45 + (i % 4) * 0.14,
      })),
    []
  );

  // Precompute top garland lights
  const lights = useMemo(
    () => [
      { x: 10, y: 12, color: '#fbbf24' },
      { x: 24, y: 20, color: '#f87171' },
      { x: 38, y: 23, color: '#34d399' },
      { x: 50, y: 24, color: '#fef08a' },
      { x: 62, y: 23, color: '#f87171' },
      { x: 76, y: 20, color: '#34d399' },
      { x: 90, y: 12, color: '#fbbf24' },
    ],
    []
  );

  // Ornaments placed harmoniously on the tree SVG
  const ornaments = useMemo(
    () => [
      { cx: 92, cy: 84, r: 4.5, fill: '#f87171', delay: 0.1 },
      { cx: 112, cy: 96, r: 4, fill: '#fbbf24', delay: 0.5 },
      { cx: 82, cy: 116, r: 5, fill: '#60a5fa', delay: 0.9 },
      { cx: 106, cy: 126, r: 4.5, fill: '#f87171', delay: 0.3 },
      { cx: 124, cy: 132, r: 4, fill: '#fef08a', delay: 0.7 },
      { cx: 70, cy: 148, r: 5.5, fill: '#fbbf24', delay: 0.4 },
      { cx: 96, cy: 158, r: 5, fill: '#f87171', delay: 0.8 },
      { cx: 128, cy: 162, r: 5, fill: '#34d399', delay: 0.2 },
      { cx: 114, cy: 176, r: 4.5, fill: '#60a5fa', delay: 0.6 },
      { cx: 80, cy: 178, r: 4.5, fill: '#fef08a', delay: 1.0 },
    ],
    []
  );

  const handleTreeTap = (e) => {
    e.stopPropagation();
    if (!isTop) return;
    setIsLit((prev) => !prev);
    setSparkleBurst((c) => c + 1);
  };

  return (
    <div
      onClick={handleTreeTap}
      className="absolute inset-0 rounded-3xl overflow-hidden cursor-pointer select-none"
      style={{
        background:
          'radial-gradient(circle at 50% 42%, #134e3e 0%, #0a2920 55%, #05130f 100%)',
      }}
    >
      {/* Soft Full Moon in night sky behind tree */}
      <div
        className="absolute top-[15%] right-[13%] w-14 h-14 rounded-full pointer-events-none z-[2]"
        style={{
          background:
            'radial-gradient(circle at 38% 35%, #fffef2 0%, #fde68a 58%, rgba(253,230,138,0.18) 100%)',
          boxShadow: '0 0 28px rgba(254,240,138,0.45), 0 0 60px rgba(254,240,138,0.18)',
        }}
      />

      {/* Distant Santa Sleigh Flyby behind the tree */}
      <AnimatePresence>
        {activeEvent === 'sleigh' && (
          <motion.div
            key={`sleigh-${eventTick}`}
            initial={{ x: '-35%', y: 8, opacity: 0 }}
            animate={{ x: '135%', y: -12, opacity: [0, 0.92, 0.92, 0] }}
            exit={{ opacity: 0 }}
            transition={{ duration: 5.0, ease: 'linear' }}
            className="absolute top-[24%] left-0 pointer-events-none z-[4] flex flex-col items-center"
          >
            <span className="text-[9px] font-bold tracking-wider text-amber-200/90 drop-shadow mb-0.5 whitespace-nowrap">
              Ho! Ho! Ho!
            </span>
            <svg viewBox="0 0 110 28" className="w-24 h-7 fill-neutral-950/90 drop-shadow-[0_0_6px_rgba(254,240,138,0.55)]">
              {/* Sleigh */}
              <path d="M6 20 Q12 25 28 24 L36 22 Q40 21 38 17 L34 17 L32 20 L16 20 L14 14 L8 14 Z" />
              <circle cx="20" cy="11" r="3.5" />
              <polygon points="18,8 22,8 20,4" fill="#dc2626" />
              {/* Harness line */}
              <line x1="36" y1="16" x2="92" y2="16" stroke="rgba(253,230,138,0.75)" strokeWidth="0.9" />
              {/* Two tiny reindeer silhouettes */}
              <ellipse cx="64" cy="16" rx="6" ry="3.2" />
              <line x1="60" y1="19" x2="59" y2="24" stroke="#09090b" strokeWidth="1.4" />
              <line x1="67" y1="19" x2="68" y2="24" stroke="#09090b" strokeWidth="1.4" />
              <circle cx="71" cy="12" r="2.2" />
              <ellipse cx="86" cy="15" rx="6" ry="3.2" />
              <line x1="82" y1="18" x2="81" y2="23" stroke="#09090b" strokeWidth="1.4" />
              <line x1="89" y1="18" x2="90" y2="23" stroke="#09090b" strokeWidth="1.4" />
              <circle cx="93" cy="11" r="2.2" />
              {/* Rudolph glowing red nose */}
              <circle cx="96" cy="11.5" r="1.4" fill="#ef4444" style={{ filter: 'drop-shadow(0 0 3px #ef4444)' }} />
            </svg>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Subtle warm ambient halo behind the tree */}
      <motion.div
        animate={{
          opacity: isLit ? [0.55, 0.85, 0.55] : [0.28, 0.45, 0.28],
          scale: isLit ? [1, 1.12, 1] : [1, 1.05, 1],
        }}
        transition={{ duration: isLit ? 2.2 : 3.6, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute left-1/2 top-[44%] -translate-x-1/2 -translate-y-1/2 w-56 h-56 rounded-full pointer-events-none"
        style={{
          background:
            'radial-gradient(circle, rgba(251,191,36,0.35) 0%, rgba(248,113,113,0.12) 45%, transparent 72%)',
        }}
      />

      {/* Twinkling top fairy lights garland */}
      <svg
        viewBox="0 0 100 32"
        preserveAspectRatio="none"
        className="absolute top-0 left-0 right-0 w-full h-14 pointer-events-none z-10"
      >
        <path
          d="M 0 6 Q 50 32 100 6"
          fill="none"
          stroke="rgba(255,255,255,0.22)"
          strokeWidth="0.6"
        />
        {lights.map((light, i) => (
          <motion.g key={i}>
            <motion.circle
              cx={light.x}
              cy={light.y}
              r={isLit ? 2.7 : 2.1}
              fill={light.color}
              animate={{ opacity: [0.5, 1, 0.5] }}
              transition={{
                duration: isLit ? 1.1 : 1.8,
                repeat: Infinity,
                delay: i * 0.22,
                ease: 'easeInOut',
              }}
              style={{
                filter: `drop-shadow(0 0 ${isLit ? 5 : 3}px ${light.color})`,
              }}
            />
          </motion.g>
        ))}
      </svg>

      {/* Falling Snowflakes */}
      <div className="absolute inset-0 pointer-events-none z-20 overflow-hidden">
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
            }}
            className="absolute -top-3 rounded-full bg-white shadow-[0_0_6px_rgba(255,255,255,0.8)]"
          />
        ))}
      </div>

      {/* Center Stylized Christmas Tree */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10 pb-8">
        <motion.svg
          viewBox="0 0 200 220"
          className="w-[215px] h-[235px] sm:w-[235px] sm:h-[255px]"
          animate={
            sparkleBurst > 0
              ? { scale: [1, 1.05, 1] }
              : { scale: 1 }
          }
          transition={{ duration: 0.45, ease: 'easeOut' }}
        >
          <defs>
            <linearGradient id="treeGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1f7a5c" />
              <stop offset="55%" stopColor="#11543f" />
              <stop offset="100%" stopColor="#092d22" />
            </linearGradient>
            <linearGradient id="goldStar" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="100%" stopColor="#f59e0b" />
            </linearGradient>
          </defs>

          {/* Soft snow hill at base (gradually thickens lightly over the day) */}
          <ellipse
            cx="100"
            cy="206"
            rx={68 + snowLevel * 12}
            ry={10 + snowLevel * 4}
            fill={`rgba(241,245,249,${(0.18 + snowLevel * 0.42).toFixed(2)})`}
            style={{ transition: 'all 1.6s ease-out' }}
          />

          {/* Tree Trunk */}
          <rect x="89" y="182" width="22" height="24" rx="3" fill="#5c3a21" />

          {/* Tree Tiers */}
          <polygon
            points="100,98 34,186 166,186"
            fill="url(#treeGrad)"
            stroke="rgba(255,255,255,0.12)"
            strokeWidth="1"
          />
          <polygon
            points="100,66 48,144 152,144"
            fill="url(#treeGrad)"
            stroke="rgba(255,255,255,0.14)"
            strokeWidth="1"
          />
          <polygon
            points="100,36 62,100 138,100"
            fill="url(#treeGrad)"
            stroke="rgba(255,255,255,0.16)"
            strokeWidth="1"
          />

          {/* Natural light snow caps accumulating on branch tips (never hides tree/ornaments) */}
          <g
            style={{
              opacity: Math.min(0.86, snowLevel * 0.9),
              transition: 'opacity 1.6s ease-out',
            }}
          >
            {/* Top tier gentle snow cap */}
            <path
              d="M 100 36 L 69 88 Q 76 81 84 89 Q 92 80 100 88 Q 108 80 116 89 Q 124 81 131 88 Z"
              fill="rgba(248,250,252,0.82)"
              style={{
                transformOrigin: '100px 36px',
                transform: `scaleY(${(0.32 + snowLevel * 0.58).toFixed(3)})`,
                transition: 'transform 1.6s ease-out',
              }}
            />
            {/* Middle tier sloped snow shoulders */}
            <path
              d="M 71 107 L 48 144 Q 58 135 67 143 Q 75 134 83 141 L 78 124 Z"
              fill="rgba(241,245,249,0.75)"
              style={{
                transformOrigin: '62px 124px',
                transform: `scaleY(${(0.3 + snowLevel * 0.55).toFixed(3)})`,
                transition: 'transform 1.6s ease-out',
              }}
            />
            <path
              d="M 129 107 L 152 144 Q 142 135 133 143 Q 125 134 117 141 L 122 124 Z"
              fill="rgba(241,245,249,0.75)"
              style={{
                transformOrigin: '138px 124px',
                transform: `scaleY(${(0.3 + snowLevel * 0.55).toFixed(3)})`,
                transition: 'transform 1.6s ease-out',
              }}
            />
            {/* Bottom tier light powdery branch tips */}
            <path
              d="M 56 156 L 34 186 Q 46 177 58 186 Q 68 176 78 184 L 68 166 Z"
              fill="rgba(241,245,249,0.7)"
              style={{
                transformOrigin: '50px 170px',
                transform: `scaleY(${(0.28 + snowLevel * 0.55).toFixed(3)})`,
                transition: 'transform 1.6s ease-out',
              }}
            />
            <path
              d="M 144 156 L 166 186 Q 154 177 142 186 Q 132 176 122 184 L 132 166 Z"
              fill="rgba(241,245,249,0.7)"
              style={{
                transformOrigin: '150px 170px',
                transform: `scaleY(${(0.28 + snowLevel * 0.55).toFixed(3)})`,
                transition: 'transform 1.6s ease-out',
              }}
            />
          </g>

          {/* Subtle gold tinsel garlands */}
          <path
            d="M 74 86 Q 100 98 126 86"
            fill="none"
            stroke="rgba(251,191,36,0.65)"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path
            d="M 60 124 Q 100 140 140 124"
            fill="none"
            stroke="rgba(251,191,36,0.6)"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M 46 164 Q 100 182 154 164"
            fill="none"
            stroke="rgba(251,191,36,0.55)"
            strokeWidth="2.2"
            strokeLinecap="round"
          />

          {/* Ornaments */}
          {ornaments.map((o, idx) => (
            <motion.circle
              key={idx}
              cx={o.cx}
              cy={o.cy}
              r={o.r}
              fill={o.fill}
              animate={{ opacity: isLit ? [0.7, 1, 0.7] : [0.55, 0.9, 0.55] }}
              transition={{
                duration: isLit ? 0.9 : 1.9,
                repeat: Infinity,
                delay: o.delay,
              }}
              style={{
                filter: `drop-shadow(0 0 ${isLit ? 6 : 3}px ${o.fill})`,
              }}
            />
          ))}

          {/* Glowing Star Topper */}
          <motion.polygon
            points="100,12 104,24 117,24 106.5,31.5 110.5,43.5 100,36 89.5,43.5 93.5,31.5 83,24 96,24"
            fill="url(#goldStar)"
            animate={{
              scale: isLit ? [1, 1.18, 1] : [1, 1.08, 1],
              opacity: [0.9, 1, 0.9],
            }}
            transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
            style={{
              transformOrigin: '100px 28px',
              filter: `drop-shadow(0 0 ${isLit ? 14 : 8}px #fbbf24)`,
            }}
          />

          {/* Little gift boxes under tree with light snow dusting */}
          <rect x="64" y="188" width="18" height="16" rx="2" fill="#dc2626" />
          <rect x="71" y="188" width="4" height="16" fill="#fbbf24" />
          <rect
            x="63"
            y="186"
            width="20"
            height={1 + snowLevel * 2.4}
            rx="1.5"
            fill={`rgba(248,250,252,${(snowLevel * 0.8).toFixed(2)})`}
            style={{ transition: 'all 1.6s ease-out' }}
          />
          <rect x="118" y="190" width="20" height="14" rx="2" fill="#fbbf24" />
          <rect x="126" y="190" width="4" height="14" fill="#dc2626" />
          <rect
            x="117"
            y="188"
            width="22"
            height={1 + snowLevel * 2.2}
            rx="1.5"
            fill={`rgba(248,250,252,${(snowLevel * 0.8).toFixed(2)})`}
            style={{ transition: 'all 1.6s ease-out' }}
          />

          {/* Extra gifts dropped randomly by Santa */}
          {extraGifts >= 1 && (
            <g>
              <rect x="44" y="193" width="14" height="12" rx="1.8" fill="#2563eb" />
              <rect x="49.5" y="193" width="3" height="12" fill="#fde047" />
            </g>
          )}
          {extraGifts >= 2 && (
            <g>
              <rect x="142" y="194" width="15" height="11" rx="1.8" fill="#16a34a" />
              <rect x="148" y="194" width="3" height="11" fill="#f87171" />
            </g>
          )}
          {extraGifts >= 3 && (
            <g>
              <rect x="88" y="195" width="13" height="10" rx="1.8" fill="#9333ea" />
              <rect x="93" y="195" width="3" height="10" fill="#fef08a" />
            </g>
          )}
        </motion.svg>
      </div>

      {/* Santa Peeking from Left Edge */}
      <AnimatePresence>
        {activeEvent === 'santaPeekLeft' && (
          <motion.div
            key={`santaL-${eventTick}`}
            initial={{ x: -56, rotate: -12 }}
            animate={{ x: [-56, -6, -6, -56], rotate: [-12, 8, 4, -12] }}
            exit={{ x: -56 }}
            transition={{ duration: 2.6, times: [0, 0.28, 0.72, 1], ease: 'easeInOut' }}
            className="absolute left-0 top-[56%] pointer-events-none z-25"
          >
            <svg viewBox="0 0 60 64" className="w-14 h-16 drop-shadow-[0_4px_10px_rgba(0,0,0,0.6)]">
              <circle cx="28" cy="36" r="15" fill="#fde6d2" />
              <path d="M13 38 Q28 58 43 38 Q36 44 28 42 Q20 44 13 38 Z" fill="#f8fafc" />
              <circle cx="23" cy="32" r="1.8" fill="#1f2937" />
              <circle cx="33" cy="32" r="1.8" fill="#1f2937" />
              <circle cx="28" cy="37" r="2.6" fill="#f87171" />
              <path d="M13 26 Q26 4 45 22 Z" fill="#dc2626" />
              <rect x="11" y="24" width="34" height="6" rx="3" fill="#f8fafc" />
              <circle cx="46" cy="22" r="4" fill="#f8fafc" />
            </svg>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Santa Peeking from Right Edge */}
      <AnimatePresence>
        {activeEvent === 'santaPeekRight' && (
          <motion.div
            key={`santaR-${eventTick}`}
            initial={{ x: 56, rotate: 12 }}
            animate={{ x: [56, 6, 6, 56], rotate: [12, -8, -4, 12] }}
            exit={{ x: 56 }}
            transition={{ duration: 2.6, times: [0, 0.28, 0.72, 1], ease: 'easeInOut' }}
            className="absolute right-0 top-[52%] pointer-events-none z-25"
          >
            <svg viewBox="0 0 60 64" className="w-14 h-16 -scale-x-100 drop-shadow-[0_4px_10px_rgba(0,0,0,0.6)]">
              <circle cx="28" cy="36" r="15" fill="#fde6d2" />
              <path d="M13 38 Q28 58 43 38 Q36 44 28 42 Q20 44 13 38 Z" fill="#f8fafc" />
              <circle cx="23" cy="32" r="1.8" fill="#1f2937" />
              <circle cx="33" cy="32" r="1.8" fill="#1f2937" />
              <circle cx="28" cy="37" r="2.6" fill="#f87171" />
              <path d="M13 26 Q26 4 45 22 Z" fill="#dc2626" />
              <rect x="11" y="24" width="34" height="6" rx="3" fill="#f8fafc" />
              <circle cx="46" cy="22" r="4" fill="#f8fafc" />
            </svg>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Rudolph Reindeer Peeking from Right Edge with Glowing Red Nose */}
      <AnimatePresence>
        {activeEvent === 'reindeerPeek' && (
          <motion.div
            key={`deer-${eventTick}`}
            initial={{ x: 64, rotate: 10 }}
            animate={{ x: [64, 4, 4, 64], rotate: [10, -6, -4, 10] }}
            exit={{ x: 64 }}
            transition={{ duration: 2.8, times: [0, 0.28, 0.72, 1], ease: 'easeInOut' }}
            className="absolute right-0 top-[62%] pointer-events-none z-25"
          >
            <svg viewBox="0 0 64 64" className="w-15 h-15 drop-shadow-[0_4px_10px_rgba(0,0,0,0.6)]">
              {/* Antlers */}
              <path d="M26 20 L20 6 M22 12 L15 10 M38 20 L44 6 M42 12 L49 10" stroke="#78350f" strokeWidth="3" strokeLinecap="round" fill="none" />
              {/* Head */}
              <ellipse cx="32" cy="36" rx="14" ry="16" fill="#92400e" />
              <ellipse cx="26" cy="40" rx="8" ry="6" fill="#b45309" />
              {/* Eye */}
              <circle cx="28" cy="30" r="2.2" fill="#09090b" />
              {/* Glowing Red Nose */}
              <motion.circle
                cx="18"
                cy="40"
                r="4.2"
                fill="#ef4444"
                animate={{ opacity: [0.85, 1, 0.85], scale: [1, 1.2, 1] }}
                transition={{ duration: 0.6, repeat: Infinity }}
                style={{ transformOrigin: '18px 40px', filter: 'drop-shadow(0 0 8px #ef4444)' }}
              />
            </svg>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Quick Santa Gift Drop Darting Across Bottom */}
      <AnimatePresence>
        {activeEvent === 'giftDrop' && (
          <motion.div
            key={`drop-${eventTick}`}
            initial={{ x: '-30%', opacity: 0 }}
            animate={{ x: ['0%', '48%', '120%'], opacity: [0, 1, 1, 0] }}
            exit={{ opacity: 0 }}
            transition={{ duration: 2.4, times: [0, 0.42, 0.58, 1], ease: 'easeInOut' }}
            className="absolute bottom-[18%] left-0 pointer-events-none z-25 flex items-end gap-1"
          >
            <svg viewBox="0 0 40 44" className="w-10 h-11 drop-shadow-[0_4px_8px_rgba(0,0,0,0.65)]">
              <circle cx="20" cy="14" r="8" fill="#fde6d2" />
              <path d="M12 10 Q20 -2 29 10 Z" fill="#dc2626" />
              <rect x="11" y="9" width="18" height="3.5" rx="1.8" fill="#f8fafc" />
              <rect x="10" y="21" width="20" height="17" rx="5" fill="#dc2626" />
              <rect x="18" y="21" width="4" height="17" fill="#fbbf24" />
            </svg>
            <span className="text-[10px] font-bold text-amber-200 drop-shadow mb-4">🎁</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Tap Sparkle Burst Feedback */}
      <AnimatePresence>
        {sparkleBurst > 0 && (
          <motion.div
            key={sparkleBurst}
            initial={{ opacity: 0.9, scale: 0.4 }}
            animate={{ opacity: 0, scale: 1.6 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.7, ease: 'easeOut' }}
            className="absolute left-1/2 top-[44%] -translate-x-1/2 -translate-y-1/2 w-40 h-40 rounded-full border-2 border-amber-300/70 pointer-events-none z-20"
          />
        )}
      </AnimatePresence>
    </div>
  );
}
