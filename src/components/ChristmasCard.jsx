import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export default function ChristmasCard({ isTop }) {
  const [sparkleBurst, setSparkleBurst] = useState(0);
  const [isLit, setIsLit] = useState(false);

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
        </motion.svg>
      </div>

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
