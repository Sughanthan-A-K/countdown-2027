import React, { useMemo } from 'react';
import { motion } from 'framer-motion';

/**
 * MANUALLY DEFINED PLANET SEQUENCE (edit this array anytime to change the order!)
 * Orange -> Green -> Violet -> Yellow Ring -> Red Ring -> Blue (Home)
 * `smokeRadius` sets the half-width (px) of the continuous tapered smoke stream at each planet
 * so the wisp gracefully narrows down smaller than tiny destinations like Pale Blue Earth!
 */
export const PLANET_ORDER = [
  {
    id: 'terracotta',
    name: 'Terracotta Ember World',
    color: '#fdba74',
    cloudRgb: '249, 115, 22',
    accentRgb: '254, 215, 170',
    glow: 'rgba(249, 115, 22, 0.78)',
    halo: 'rgba(253, 186, 116, 0.42)',
    zoomScale: 1.95,
    smokeRadius: 24,
    curveBend: 0.16,
  },
  {
    id: 'ocean',
    name: 'Emerald Ocean World',
    color: '#5eead4',
    cloudRgb: '45, 212, 191',
    accentRgb: '153, 246, 228',
    glow: 'rgba(45, 212, 191, 0.76)',
    halo: 'rgba(153, 246, 228, 0.40)',
    zoomScale: 2.05,
    smokeRadius: 19,
    curveBend: 0.18,
  },
  {
    id: 'violet',
    name: 'Amethyst Ice Giant',
    color: '#e9d5ff',
    cloudRgb: '168, 85, 247',
    accentRgb: '245, 208, 254',
    glow: 'rgba(192, 132, 252, 0.78)',
    halo: 'rgba(233, 213, 255, 0.42)',
    zoomScale: 2.15,
    smokeRadius: 16,
    curveBend: -0.18,
  },
  {
    id: 'saturn',
    name: 'Golden Ringed Giant',
    color: '#fde68a',
    cloudRgb: '245, 158, 11',
    accentRgb: '254, 249, 195',
    glow: 'rgba(251, 191, 36, 0.76)',
    halo: 'rgba(253, 230, 138, 0.40)',
    zoomScale: 1.75,
    smokeRadius: 20,
    curveBend: 0.16,
  },
  {
    id: 'ruby',
    name: 'Ruby Ringed Dwarf',
    color: '#fda4af',
    cloudRgb: '225, 29, 72',
    accentRgb: '254, 205, 211',
    glow: 'rgba(244, 63, 94, 0.80)',
    halo: 'rgba(254, 205, 211, 0.45)',
    zoomScale: 2.55,
    smokeRadius: 9,
    curveBend: -0.26, // arcs softly above Tiny Blue Earth so Earth stays untouched until last
  },
  {
    id: 'earth',
    name: 'Pale Blue Home',
    color: '#e0f2fe',
    cloudRgb: '56, 189, 248',
    accentRgb: '224, 242, 254',
    glow: 'rgba(125, 211, 252, 0.90)',
    halo: 'rgba(186, 230, 253, 0.56)',
    zoomScale: 2.95,
    smokeRadius: 4.5, // whisper-fine wisp narrower than the 18px Pale Blue Earth!
    curveBend: -0.14,
  },
];

export const getPlanetOrderIdx = (id) => PLANET_ORDER.findIndex((p) => p.id === id);

/**
 * Generates a single continuous closed tapered smoke-ribbon SVG path between p0 and p1,
 * plus the smooth centerline path used for the continuous liquid mask reveal!
 */
function buildTaperedSmokeRibbon(p0, p1, r0, r1, bend, waveAmp = 0, wavePhase = 0) {
  const dx = p1.x - p0.x;
  const dy = p1.y - p0.y;
  const len = Math.max(1, Math.hypot(dx, dy));
  const nx = -dy / len;
  const ny = dx / len;

  const cx = (p0.x + p1.x) * 0.5 + nx * (len * bend);
  const cy = (p0.y + p1.y) * 0.5 + ny * (len * bend);

  const steps = 28;
  const centerPts = [];
  const leftEdge = [];
  const rightEdge = [];

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const inv = 1 - t;
    let x = inv * inv * p0.x + 2 * inv * t * cx + t * t * p1.x;
    let y = inv * inv * p0.y + 2 * inv * t * cy + t * t * p1.y;

    // Gentle organic S-wave drift in the middle (pinned cleanly to 0 at both planet ends)
    const envelope = Math.sin(t * Math.PI);
    const wave = Math.sin(t * Math.PI * 2 + wavePhase) * waveAmp * envelope;
    x += nx * wave;
    y += ny * wave;

    centerPts.push({ x, y });

    // Local tangent normal for smooth perpendicular width taper
    const tx = 2 * inv * (cx - p0.x) + 2 * t * (p1.x - cx);
    const ty = 2 * inv * (cy - p0.y) + 2 * t * (p1.y - cy);
    const tLen = Math.max(1, Math.hypot(tx, ty));
    const pnx = -ty / tLen;
    const pny = tx / tLen;

    // Smoothly taper from source planet's smokeRadius -> destination planet's smokeRadius
    // with a gentle airy swell in the middle (unless destination is tiny!)
    const baseR = r0 + (r1 - r0) * t;
    const swell = Math.min(r0, r1) < 8 ? 0 : Math.sin(t * Math.PI) * 5;
    const r = Math.max(1.8, baseR + swell);

    leftEdge.push(`${(x + pnx * r).toFixed(1)} ${(y + pny * r).toFixed(1)}`);
    rightEdge.unshift(`${(x - pnx * r).toFixed(1)} ${(y - pny * r).toFixed(1)}`);
  }

  const ribbonD = `M ${leftEdge[0]} L ${leftEdge.slice(1).join(' L ')} L ${rightEdge.join(' L ')} Z`;
  const centerD = centerPts
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ');

  return { ribbonD, centerD, maxR: Math.max(r0, r1) + 18 };
}

/**
 * Continuous Flowing Cosmic Smoke Trail (ZERO dots, ZERO dashes, ZERO puff steps!).
 * Uses tapered closed SVG smoke ribbons revealed continuously through an animated solid mask
 * so it flows like silky glowing galaxy smoke from one planet and narrows cleanly to the next!
 */
export default function GalaxyEnergyRayLayer({
  size,
  points,
  raySegments, // [{ fromIdx, toIdx, key, duration, fading }]
}) {
  const renderedSegments = useMemo(() => {
    if (!size.width || !size.height || !points || points.length < 6) return [];
    return raySegments.map((seg) => {
      const p0 = points[seg.fromIdx];
      const p1 = points[seg.toIdx];
      const fromMeta = PLANET_ORDER[seg.fromIdx];
      const toMeta = PLANET_ORDER[seg.toIdx];
      if (!p0 || !p1 || !fromMeta || !toMeta) return null;

      const r0 = fromMeta.smokeRadius;
      const r1 = toMeta.smokeRadius;
      const outer = buildTaperedSmokeRibbon(p0, p1, r0 * 1.45, r1 * 1.4, toMeta.curveBend, 10, 0);
      const swirl = buildTaperedSmokeRibbon(p0, p1, r0 * 0.9, r1 * 0.85, toMeta.curveBend, -12, 1.1);
      const core = buildTaperedSmokeRibbon(p0, p1, r0 * 0.42, r1 * 0.42, toMeta.curveBend, 4, 0.4);

      return { ...seg, p0, p1, fromMeta, toMeta, outer, swirl, core };
    }).filter(Boolean);
  }, [size.width, size.height, points, raySegments]);

  if (!renderedSegments.length) return null;

  return (
    <svg
      width={size.width}
      height={size.height}
      viewBox={`0 0 ${size.width} ${size.height}`}
      className="absolute inset-0 w-full h-full pointer-events-none z-[5]"
      style={{ overflow: 'visible', mixBlendMode: 'screen', willChange: 'opacity' }}
    >
      <defs>
        <filter id="smoke-blur-outer" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="12" />
        </filter>
        <filter id="smoke-blur-mid" x="-25%" y="-25%" width="150%" height="150%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
        <filter id="smoke-blur-core" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="2.5" />
        </filter>

        {renderedSegments.map((seg) => (
          <React.Fragment key={`defs-${seg.key}`}>
            {/* Natural color gradient blending from source planet -> soft galactic haze -> destination planet */}
            <linearGradient
              id={`smoke-grad-${seg.key}`}
              gradientUnits="userSpaceOnUse"
              x1={seg.p0.x}
              y1={seg.p0.y}
              x2={seg.p1.x}
              y2={seg.p1.y}
            >
              <stop offset="0%" stopColor={`rgb(${seg.fromMeta.cloudRgb})`} stopOpacity="0.65" />
              <stop offset="48%" stopColor="#c7d2fe" stopOpacity="0.58" />
              <stop offset="100%" stopColor={`rgb(${seg.toMeta.cloudRgb})`} stopOpacity="0.92" />
            </linearGradient>

            <linearGradient
              id={`smoke-core-grad-${seg.key}`}
              gradientUnits="userSpaceOnUse"
              x1={seg.p0.x}
              y1={seg.p0.y}
              x2={seg.p1.x}
              y2={seg.p1.y}
            >
              <stop offset="0%" stopColor={`rgb(${seg.fromMeta.accentRgb})`} stopOpacity="0.5" />
              <stop offset="55%" stopColor="#ffffff" stopOpacity="0.65" />
              <stop offset="100%" stopColor={`rgb(${seg.toMeta.accentRgb})`} stopOpacity="0.95" />
            </linearGradient>

            {/* Continuous liquid sweep mask — reveals the ENTIRE smoke ribbon seamlessly with ZERO steps! */}
            <mask
              id={`smoke-mask-${seg.key}`}
              maskUnits="userSpaceOnUse"
              x="0"
              y="0"
              width={size.width}
              height={size.height}
            >
              <rect x="0" y="0" width={size.width} height={size.height} fill="black" />
              <motion.path
                d={seg.outer.centerD}
                fill="none"
                stroke="white"
                strokeWidth={Math.max(40, seg.outer.maxR * 3.2)}
                strokeLinecap="round"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{
                  duration: seg.duration || 2.3,
                  ease: [0.32, 0, 0.25, 1],
                }}
              />
            </mask>
          </React.Fragment>
        ))}
      </defs>

      {renderedSegments.map((seg) => (
        <g
          key={seg.key}
          mask={`url(#smoke-mask-${seg.key})`}
          style={{
            opacity: seg.fading ? 0 : 1,
            transition: seg.fading ? 'opacity 1.35s ease-out' : 'opacity 0.25s ease-in',
          }}
        >
          {/* Layer 1: Wide billowing atmospheric interstellar smoke */}
          <path
            d={seg.outer.ribbonD}
            fill={`url(#smoke-grad-${seg.key})`}
            filter="url(#smoke-blur-outer)"
            opacity="0.52"
          />
          {/* Layer 2: Soft counter-swirling wispy gas ribbon */}
          <path
            d={seg.swirl.ribbonD}
            fill={`url(#smoke-grad-${seg.key})`}
            filter="url(#smoke-blur-mid)"
            opacity="0.62"
          />
          {/* Layer 3: Delicate glowing misty core tapering cleanly into the target planet */}
          <path
            d={seg.core.ribbonD}
            fill={`url(#smoke-core-grad-${seg.key})`}
            filter="url(#smoke-blur-core)"
            opacity="0.72"
          />
        </g>
      ))}
    </svg>
  );
}
