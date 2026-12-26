import React from 'react';
import { motion } from 'framer-motion';

// Ordered planet metadata matching user's exact Stage 1 progression
export const PLANET_ORDER = [
  {
    id: 'saturn',
    name: 'Golden Ringed Giant',
    color: '#fde68a',
    glow: 'rgba(251, 191, 36, 0.72)',
    halo: 'rgba(253, 230, 138, 0.42)',
    zoomScale: 1.75,
    curveBend: 0.14,
  },
  {
    id: 'ocean',
    name: 'Emerald Ocean World',
    color: '#99f6e4',
    glow: 'rgba(45, 212, 191, 0.78)',
    halo: 'rgba(153, 246, 228, 0.44)',
    zoomScale: 2.05,
    curveBend: 0.16,
  },
  {
    id: 'terracotta',
    name: 'Terracotta Ember World',
    color: '#fed7aa',
    glow: 'rgba(249, 115, 22, 0.80)',
    halo: 'rgba(253, 186, 116, 0.44)',
    zoomScale: 1.95,
    curveBend: -0.15,
  },
  {
    id: 'violet',
    name: 'Amethyst Ice Giant',
    color: '#f5d0fe',
    glow: 'rgba(192, 132, 252, 0.80)',
    halo: 'rgba(233, 213, 255, 0.45)',
    zoomScale: 2.15,
    curveBend: -0.18,
  },
  {
    id: 'ruby',
    name: 'Ruby Ringed Dwarf',
    color: '#fecdd3',
    glow: 'rgba(244, 63, 94, 0.82)',
    halo: 'rgba(254, 205, 211, 0.48)',
    zoomScale: 2.65,
    curveBend: -0.16,
  },
  {
    id: 'earth',
    name: 'Pale Blue Home',
    color: '#e0f2fe',
    glow: 'rgba(125, 211, 252, 0.90)',
    halo: 'rgba(186, 230, 253, 0.58)',
    zoomScale: 3.15,
    curveBend: -0.12,
  },
];

// Build an organic curved quadratic Bezier beam between two planet points
function buildCurveGeometry(p0, p1, bend = 0.14) {
  const dx = p1.x - p0.x;
  const dy = p1.y - p0.y;
  const len = Math.max(1, Math.hypot(dx, dy));
  // Perpendicular unit vector for natural gravitational bend
  const nx = -dy / len;
  const ny = dx / len;
  const offset = len * bend;
  const cx = (p0.x + p1.x) * 0.5 + nx * offset;
  const cy = (p0.y + p1.y) * 0.5 + ny * offset;
  const d = `M ${p0.x.toFixed(1)} ${p0.y.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;

  // Sample smooth path points so the glowing leading pulse rides strictly on the curve on every mobile browser
  const steps = 16;
  const xs = [];
  const ys = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const inv = 1 - t;
    xs.push(inv * inv * p0.x + 2 * inv * t * cx + t * t * p1.x);
    ys.push(inv * inv * p0.y + 2 * inv * t * cy + t * t * p1.y);
  }

  return { d, xs, ys };
}

/**
 * Natural continuous cosmic energy rays (NO dots, NO dashes, NO arrows).
 * Renders:
 *  - Completed segments as calm, thin residual light filaments
 *  - Active ray travelling from `fromIdx` -> `toIdx` with volumetric glow,
 *    crisp X-ray core filament, and a bright leading energy pulse that grows stronger as it arrives.
 */
export default function GalaxyEnergyRayLayer({
  size,
  points,
  raySegments, // [{ fromIdx, toIdx, key, intensity: 'tease' | 'power', duration, isResidual }]
}) {
  if (!size.width || !size.height || !points || points.length < 6) return null;

  return (
    <svg
      width={size.width}
      height={size.height}
      viewBox={`0 0 ${size.width} ${size.height}`}
      className="absolute inset-0 w-full h-full pointer-events-none z-[15]"
      style={{ overflow: 'visible', willChange: 'opacity' }}
    >
      <defs>
        <filter id="cosmic-ray-blur-wide" x="-25%" y="-25%" width="150%" height="150%">
          <feGaussianBlur stdDeviation="5.5" />
        </filter>
        <filter id="cosmic-ray-blur-soft" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="2.1" />
        </filter>

        {/* Continuous optical plasma shimmer keyframes (no dashed/dotted look!) */}
        {raySegments.map((seg) => {
          const p0 = points[seg.fromIdx];
          const p1 = points[seg.toIdx];
          const fromMeta = PLANET_ORDER[seg.fromIdx];
          const toMeta = PLANET_ORDER[seg.toIdx];
          if (!p0 || !p1 || !fromMeta || !toMeta) return null;

          return (
            <linearGradient
              key={`grad-${seg.key}`}
              id={`cosmic-grad-${seg.key}`}
              gradientUnits="userSpaceOnUse"
              x1={p0.x}
              y1={p0.y}
              x2={p1.x}
              y2={p1.y}
            >
              <stop offset="0%" stopColor={fromMeta.color} stopOpacity={seg.isResidual ? 0.25 : 0.45} />
              <stop offset="52%" stopColor="#ffffff" stopOpacity={seg.isResidual ? 0.4 : 0.95} />
              <stop offset="100%" stopColor={toMeta.color} stopOpacity={seg.isResidual ? 0.35 : 1} />
            </linearGradient>
          );
        })}

        <radialGradient id="cosmic-pulse-head" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
          <stop offset="40%" stopColor="#e0f2fe" stopOpacity="0.88" />
          <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
        </radialGradient>
      </defs>

      {raySegments.map((seg) => {
        const p0 = points[seg.fromIdx];
        const p1 = points[seg.toIdx];
        const meta = PLANET_ORDER[seg.toIdx];
        if (!p0 || !p1 || !meta) return null;

        const { d, xs, ys } = buildCurveGeometry(p0, p1, meta.curveBend);
        const gradUrl = `url(#cosmic-grad-${seg.key})`;
        const isResidual = Boolean(seg.isResidual);
        const isTease = seg.intensity === 'tease';

        const outerWidth = isResidual ? 5.5 : isTease ? 8.5 : 13;
        const midWidth = isResidual ? 2.2 : isTease ? 3.2 : 4.8;
        const coreWidth = isResidual ? 0.75 : isTease ? 1.1 : 1.75;

        const targetOuterOp = isResidual ? 0.14 : isTease ? 0.28 : 0.48;
        const targetMidOp = isResidual ? 0.30 : isTease ? 0.56 : 0.88;
        const targetCoreOp = isResidual ? 0.46 : isTease ? 0.80 : 1.0;

        return (
          <g key={seg.key}>
            {/* Volumetric wide cosmic light haze */}
            <motion.path
              d={d}
              fill="none"
              stroke={gradUrl}
              strokeWidth={outerWidth}
              strokeLinecap="round"
              filter="url(#cosmic-ray-blur-wide)"
              initial={isResidual ? { pathLength: 1, opacity: targetOuterOp } : { pathLength: 0, opacity: 0.08 }}
              animate={
                isResidual
                  ? { pathLength: 1, opacity: targetOuterOp }
                  : { pathLength: 1, opacity: [0.08, targetOuterOp * 0.65, targetOuterOp] }
              }
              transition={
                isResidual
                  ? { duration: 1.0, ease: 'easeOut' }
                  : { duration: seg.duration, ease: [0.22, 0.85, 0.32, 1] }
              }
            />

            {/* Focused energy aura */}
            <motion.path
              d={d}
              fill="none"
              stroke={gradUrl}
              strokeWidth={midWidth}
              strokeLinecap="round"
              filter="url(#cosmic-ray-blur-soft)"
              initial={isResidual ? { pathLength: 1, opacity: targetMidOp } : { pathLength: 0, opacity: 0.18 }}
              animate={
                isResidual
                  ? { pathLength: 1, opacity: [targetMidOp * 0.75, targetMidOp, targetMidOp * 0.75] }
                  : { pathLength: 1, opacity: [0.18, targetMidOp * 0.75, targetMidOp] }
              }
              transition={
                isResidual
                  ? { duration: 3.6, repeat: Infinity, ease: 'easeInOut' }
                  : { duration: seg.duration, ease: [0.22, 0.85, 0.32, 1] }
              }
            />

            {/* Razor-thin pure X-ray filament core */}
            <motion.path
              d={d}
              fill="none"
              stroke="#ffffff"
              strokeWidth={coreWidth}
              strokeLinecap="round"
              initial={isResidual ? { pathLength: 1, opacity: targetCoreOp } : { pathLength: 0, opacity: 0.32 }}
              animate={
                isResidual
                  ? { pathLength: 1, opacity: targetCoreOp }
                  : { pathLength: 1, opacity: [0.32, 0.78, targetCoreOp] }
              }
              transition={
                isResidual
                  ? { duration: 0.9, ease: 'easeOut' }
                  : { duration: seg.duration, ease: [0.22, 0.85, 0.32, 1] }
              }
            />

            {/* Travelling luminous energy pulse bead moving along the ray */}
            {!isResidual && (
              <motion.circle
                r={isTease ? 7 : 10.5}
                fill="url(#cosmic-pulse-head)"
                initial={{ cx: xs[0], cy: ys[0], opacity: 0, scale: 0.5 }}
                animate={{
                  cx: xs,
                  cy: ys,
                  opacity: [0, 0.95, 1, 0.92, 0.35],
                  scale: [0.5, 0.9, 1.15, 1.35, 1.0],
                }}
                transition={{
                  duration: seg.duration,
                  ease: [0.22, 0.85, 0.32, 1],
                }}
              />
            )}

            {/* Subtle continuous energy ripple drifting from source -> destination even after arrival */}
            {!isResidual && (
              <motion.circle
                r={isTease ? 4.2 : 5.5}
                fill={meta.color}
                style={{ filter: 'blur(1.2px)' }}
                initial={{ cx: xs[0], cy: ys[0], opacity: 0 }}
                animate={{
                  cx: xs,
                  cy: ys,
                  opacity: [0, 0.75, 0.85, 0.7, 0],
                }}
                transition={{
                  duration: isTease ? 3.2 : 2.6,
                  delay: seg.duration * 0.85,
                  repeat: Infinity,
                  repeatDelay: 0.8,
                  ease: 'easeInOut',
                }}
              />
            )}
          </g>
        );
      })}
    </svg>
  );
}
