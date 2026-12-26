import React, { useMemo } from 'react';
import { motion } from 'framer-motion';

/**
 * MANUALLY DEFINED PLANET SEQUENCE (edit this array anytime to change the order!)
 * Orange -> Green -> Violet -> Yellow Ring -> Red Ring -> Blue (Home)
 * `fogRadius` keeps the soft cosmic fog naturally proportioned to each planet's visual size!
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
    fogRadius: 42,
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
    fogRadius: 38,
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
    fogRadius: 34,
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
    fogRadius: 40,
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
    fogRadius: 20,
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
    fogRadius: 11, // soft delicate mist sized to tiny 18px Pale Blue Earth!
    curveBend: -0.14,
  },
];

export const getPlanetOrderIdx = (id) => PLANET_ORDER.findIndex((p) => p.id === id);

const hash01 = (n) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
};

const parseRgb = (str) => str.split(',').map((v) => Number(v.trim()));
const mixRgb = (a, b, t) => {
  const pa = parseRgb(a);
  const pb = parseRgb(b);
  return `${Math.round(pa[0] + (pb[0] - pa[0]) * t)}, ${Math.round(pa[1] + (pb[1] - pa[1]) * t)}, ${Math.round(pa[2] + (pb[2] - pa[2]) * t)}`;
};

/**
 * Dense, heavily overlapping pure cosmic fog clouds along a curved organic path.
 * 36–44 tightly packed wispy radial-gradient clouds melt seamlessly together so there are
 * ZERO visible steps, ZERO dots, ZERO hard lines — pure luminous X-ray space fog!
 */
function buildSeamlessFogClouds(p0, p1, fromMeta, toMeta, bend, segSeed) {
  const dx = p1.x - p0.x;
  const dy = p1.y - p0.y;
  const len = Math.max(1, Math.hypot(dx, dy));
  const nx = -dy / len;
  const ny = dx / len;
  const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;

  const cx = (p0.x + p1.x) * 0.5 + nx * (len * bend);
  const cy = (p0.y + p1.y) * 0.5 + ny * (len * bend);

  // Tightly overlapped count (~1 cloud every ~8-11px!) creates 100% seamless continuous fog
  const count = Math.max(32, Math.min(46, Math.round(len / 9.5)));
  const r0 = fromMeta.fogRadius;
  const r1 = toMeta.fogRadius;
  const clouds = [];

  for (let i = 0; i < count; i++) {
    const t = i / Math.max(1, count - 1);
    const inv = 1 - t;
    const bx = inv * inv * p0.x + 2 * inv * t * cx + t * t * p1.x;
    const by = inv * inv * p0.y + 2 * inv * t * cy + t * t * p1.y;

    const rA = hash01(segSeed + i * 2.7);
    const rB = hash01(segSeed + i * 6.3);
    const rC = hash01(segSeed + i * 11.1);

    // Smooth tapering radius from source planet -> destination planet size!
    const radius = r0 + (r1 - r0) * t;
    // Soft sinusoidal fog sway (pinned strictly to 0 at both endpoints)
    const env = Math.sin(t * Math.PI);
    const sway = (Math.sin(t * Math.PI * 2.2 + segSeed) * 8 + (rA - 0.5) * (radius * 0.48)) * env;
    const x = bx + nx * sway;
    const y = by + ny * sway;

    // Elongated overlapping fog wisps aligned smoothly along the direction of travel
    const w = radius * (2.35 + rB * 0.75);
    const h = radius * (1.45 + rC * 0.55);

    const midTint = '186, 200, 255';
    const rgb = t < 0.5
      ? mixRgb(fromMeta.cloudRgb, midTint, t * 2)
      : mixRgb(midTint, toMeta.cloudRgb, (t - 0.5) * 2);
    const accentRgb = t < 0.45 ? fromMeta.accentRgb : toMeta.accentRgb;

    // Balanced soft opacity so overlapping fog layers glow luminously without washing out into a hard line
    const op = Math.min(0.28, 0.13 + t * 0.12);

    clouds.push({
      id: `fg-${segSeed}-${i}`,
      x,
      y,
      w,
      h,
      rot: angleDeg + (rA - 0.5) * 24,
      rgb,
      accentRgb,
      t,
      op,
      swirlDur: 10 + rB * 6,
      swirlDir: rC > 0.5 ? 1 : -1,
      hasMote: i % 5 === 0 || (t > 0.8 && i % 3 === 0),
      moteSize: 1.4 + rB * 1.8,
      moteOx: (rC - 0.5) * radius * 0.9,
      moteOy: (rA - 0.5) * radius * 0.7,
    });
  }

  return clouds;
}

/**
 * Pure Seamless Cosmic Fog Stream (NO hard lines, NO SVG strokes, NO steps/dots!).
 * Heavy radial-gradient fog overlap + mix-blend-mode: screen melts seamlessly into the Milky Way.
 */
export default function GalaxyEnergyRayLayer({
  size,
  points,
  raySegments, // [{ fromIdx, toIdx, key, duration, fading }]
}) {
  const renderedSegments = useMemo(() => {
    if (!size.width || !size.height || !points || points.length < 6) return [];
    return raySegments.map((seg, sIdx) => {
      const p0 = points[seg.fromIdx];
      const p1 = points[seg.toIdx];
      const fromMeta = PLANET_ORDER[seg.fromIdx];
      const toMeta = PLANET_ORDER[seg.toIdx];
      if (!p0 || !p1 || !fromMeta || !toMeta) return null;

      const clouds = buildSeamlessFogClouds(
        p0,
        p1,
        fromMeta,
        toMeta,
        toMeta.curveBend,
        (seg.fromIdx + 1) * 19 + (seg.toIdx + 1) * 37 + sIdx
      );
      return { ...seg, clouds };
    }).filter(Boolean);
  }, [size.width, size.height, points, raySegments]);

  if (!renderedSegments.length) return null;

  return (
    <div
      className="absolute inset-0 w-full h-full pointer-events-none z-[5] overflow-hidden"
      style={{ contain: 'layout style', willChange: 'opacity' }}
    >
      <style>{`
        @keyframes fog-breathe {
          0%, 100% { transform: rotate(var(--fog-rot, 0deg)) scale(1); }
          50% { transform: rotate(calc(var(--fog-rot, 0deg) + var(--fog-spin, 10deg))) scale(1.12); }
        }
        @keyframes fog-mote {
          0%, 100% { opacity: 0.2; transform: scale(0.8); }
          50% { opacity: 0.9; transform: scale(1.25); }
        }
      `}</style>

      {renderedSegments.map((seg) => {
        const dur = seg.duration || 2.3;

        return (
          <div
            key={seg.key}
            style={{
              opacity: seg.fading ? 0 : 1,
              transition: seg.fading ? 'opacity 1.35s ease-out' : 'opacity 0.25s ease-in',
            }}
            className="absolute inset-0"
          >
            {seg.clouds.map((c) => {
              // Overlapping silky delay + soft fade-in so fog literally flows forward with zero breaks
              const delay = c.t * dur * 0.88;

              return (
                <motion.div
                  key={c.id}
                  initial={{ opacity: 0, scale: 0.55 }}
                  animate={{ opacity: c.op, scale: 1 }}
                  transition={{
                    duration: 1.05,
                    delay,
                    ease: [0.22, 0.9, 0.32, 1],
                  }}
                  style={{
                    left: `${c.x - c.w * 0.5}px`,
                    top: `${c.y - c.h * 0.5}px`,
                    width: `${c.w}px`,
                    height: `${c.h}px`,
                    mixBlendMode: 'screen',
                    willChange: 'transform, opacity',
                  }}
                  className="absolute pointer-events-none"
                >
                  <div
                    style={{
                      '--fog-rot': `${c.rot.toFixed(1)}deg`,
                      '--fog-spin': `${(c.swirlDir * 10).toFixed(1)}deg`,
                      animation: `fog-breathe ${c.swirlDur.toFixed(1)}s ease-in-out infinite`,
                      willChange: 'transform',
                      // Ultra-soft feathery multi-stop radial fog (zero hard edges!)
                      background: `radial-gradient(ellipse at center, rgba(${c.accentRgb}, 0.52) 0%, rgba(${c.rgb}, 0.34) 28%, rgba(${c.rgb}, 0.16) 54%, rgba(${c.rgb}, 0.04) 76%, rgba(${c.rgb}, 0) 100%)`,
                    }}
                    className="relative w-full h-full rounded-full"
                  >
                    {c.hasMote && (
                      <div
                        style={{
                          left: `calc(50% + ${c.moteOx.toFixed(1)}px)`,
                          top: `calc(50% + ${c.moteOy.toFixed(1)}px)`,
                          width: `${c.moteSize}px`,
                          height: `${c.moteSize}px`,
                          backgroundColor: `rgb(${c.accentRgb})`,
                          boxShadow: `0 0 ${c.moteSize * 3}px rgb(${c.accentRgb})`,
                          animation: `fog-mote ${(2.6 + c.t * 1.4).toFixed(1)}s ease-in-out ${(c.t * 1.1).toFixed(2)}s infinite`,
                        }}
                        className="absolute rounded-full"
                      />
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}
