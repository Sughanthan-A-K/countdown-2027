import React, { useMemo } from 'react';
import { motion } from 'framer-motion';

/**
 * MANUALLY DEFINED PLANET SEQUENCE (edit this array anytime to change the exploration order!)
 * Intentionally does NOT pick the largest planet first; uses a curated perimeter journey
 * ending at Tiny Pale-Blue Earth (Home).
 */
export const PLANET_ORDER = [
  {
    id: 'terracotta',
    name: 'Terracotta Ember World',
    color: '#fdba74',
    cloudRgb: '249, 115, 22',
    accentRgb: '251, 146, 60',
    glow: 'rgba(249, 115, 22, 0.78)',
    halo: 'rgba(253, 186, 116, 0.42)',
    zoomScale: 1.95,
    curveBend: 0.16,
  },
  {
    id: 'ocean',
    name: 'Emerald Ocean World',
    color: '#5eead4',
    cloudRgb: '45, 212, 191',
    accentRgb: '56, 189, 248',
    glow: 'rgba(45, 212, 191, 0.76)',
    halo: 'rgba(153, 246, 228, 0.40)',
    zoomScale: 2.05,
    curveBend: 0.18,
  },
  {
    id: 'violet',
    name: 'Amethyst Ice Giant',
    color: '#e9d5ff',
    cloudRgb: '168, 85, 247',
    accentRgb: '216, 180, 254',
    glow: 'rgba(192, 132, 252, 0.78)',
    halo: 'rgba(233, 213, 255, 0.42)',
    zoomScale: 2.15,
    curveBend: -0.18,
  },
  {
    id: 'saturn',
    name: 'Golden Ringed Giant',
    color: '#fde68a',
    cloudRgb: '245, 158, 11',
    accentRgb: '254, 240, 138',
    glow: 'rgba(251, 191, 36, 0.76)',
    halo: 'rgba(253, 230, 138, 0.40)',
    zoomScale: 1.75,
    curveBend: 0.16,
  },
  {
    id: 'ruby',
    name: 'Ruby Ringed Dwarf',
    color: '#fda4af',
    cloudRgb: '225, 29, 72',
    accentRgb: '251, 191, 36',
    glow: 'rgba(244, 63, 94, 0.80)',
    halo: 'rgba(254, 205, 211, 0.45)',
    zoomScale: 2.65,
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
    zoomScale: 3.15,
    curveBend: -0.14,
  },
];

export const getPlanetOrderIdx = (id) => PLANET_ORDER.findIndex((p) => p.id === id);

// Deterministic pseudo-random helper so cloud wisps stay organic & never jump on re-render
const hash01 = (n) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
};

// Interpolate RGB triplets for seamless Milky Way gas blending from source planet -> galactic core -> target planet
const parseRgb = (str) => str.split(',').map((v) => Number(v.trim()));
const mixRgb = (a, b, t) => {
  const pa = parseRgb(a);
  const pb = parseRgb(b);
  return `${Math.round(pa[0] + (pb[0] - pa[0]) * t)}, ${Math.round(pa[1] + (pb[1] - pa[1]) * t)}, ${Math.round(pa[2] + (pb[2] - pa[2]) * t)}`;
};

// Build billowing multi-layered cosmic gas puffs + embedded stardust along a curved organic path
function buildNebulaPuffs(p0, p1, fromMeta, toMeta, bend, segSeed, isResidual) {
  const dx = p1.x - p0.x;
  const dy = p1.y - p0.y;
  const len = Math.max(1, Math.hypot(dx, dy));
  const nx = -dy / len;
  const ny = dx / len;
  const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;

  const bendAmt = len * bend;
  const cx = (p0.x + p1.x) * 0.5 + nx * bendAmt;
  const cy = (p0.y + p1.y) * 0.5 + ny * bendAmt;

  const count = Math.max(11, Math.min(18, Math.round(len / 28)));
  const puffs = [];

  for (let i = 0; i < count; i++) {
    const t = i / Math.max(1, count - 1);
    const inv = 1 - t;
    // Quadratic Bezier point + gentle sinusoidal gas drift
    const bx = inv * inv * p0.x + 2 * inv * t * cx + t * t * p1.x;
    const by = inv * inv * p0.y + 2 * inv * t * cy + t * t * p1.y;

    const r1 = hash01(segSeed + i * 3.1);
    const r2 = hash01(segSeed + i * 7.3);
    const r3 = hash01(segSeed + i * 11.9);

    // Natural perpendicular billowing offset so clouds feel wild & swirling, NOT a neat line!
    const swirlOffset = Math.sin(t * Math.PI * 2.4 + segSeed) * 14 + (r1 - 0.5) * 26;
    const x = bx + nx * swirlOffset;
    const y = by + ny * swirlOffset;

    // Gradually grows richer, wider & more luminous as it nears the destination planet
    const energyRamp = 0.55 + t * 0.65;
    const baseW = (52 + r2 * 48) * (0.78 + t * 0.35);
    const baseH = (32 + r3 * 30) * (0.8 + t * 0.3);

    // Blend color seamlessly through soft indigo-ivory galactic gas in the middle
    const midTint = '165, 180, 252';
    const rgb = t < 0.5
      ? mixRgb(fromMeta.cloudRgb, midTint, t * 2)
      : mixRgb(midTint, toMeta.cloudRgb, (t - 0.5) * 2);

    const accentRgb = t < 0.4 ? fromMeta.accentRgb : toMeta.accentRgb;
    const targetOp = isResidual
      ? (0.11 + t * 0.08)
      : (0.20 + energyRamp * 0.24);

    puffs.push({
      id: `p-${segSeed}-${i}`,
      x,
      y,
      w: baseW,
      h: baseH,
      rot: angleDeg + (r1 - 0.5) * 52,
      rgb,
      accentRgb,
      t,
      op: Math.min(0.56, targetOp),
      swirlDur: 9 + r2 * 7,
      swirlDir: r3 > 0.5 ? 1 : -1,
      hasMote: i % 2 === 0 || t > 0.72,
      moteSize: 1.8 + r2 * 2.4,
      moteOx: (r3 - 0.5) * 24,
      moteOy: (r1 - 0.5) * 20,
    });
  }

  return puffs;
}

/**
 * Natural Milky Way–style Cosmic Nebula Cloud Trail.
 * Pure GPU radial-gradient gas clouds + mix-blend-mode: screen (ZERO lines, ZERO beams, ZERO dashes!).
 * Mounted BELOW the planets so planets naturally float inside/above the swirling cosmic clouds.
 */
export default function GalaxyEnergyRayLayer({
  size,
  points,
  raySegments, // [{ fromIdx, toIdx, key, intensity: 'tease' | 'power', duration, isResidual }]
}) {
  const renderedSegments = useMemo(() => {
    if (!size.width || !size.height || !points || points.length < 6) return [];
    return raySegments.map((seg, sIdx) => {
      const p0 = points[seg.fromIdx];
      const p1 = points[seg.toIdx];
      const fromMeta = PLANET_ORDER[seg.fromIdx];
      const toMeta = PLANET_ORDER[seg.toIdx];
      if (!p0 || !p1 || !fromMeta || !toMeta) return null;

      const puffs = buildNebulaPuffs(
        p0,
        p1,
        fromMeta,
        toMeta,
        toMeta.curveBend,
        (seg.fromIdx + 1) * 19 + (seg.toIdx + 1) * 37 + sIdx,
        Boolean(seg.isResidual)
      );
      return { ...seg, puffs, toMeta };
    }).filter(Boolean);
  }, [size.width, size.height, points, raySegments]);

  if (!renderedSegments.length) return null;

  return (
    <div
      className="absolute inset-0 w-full h-full pointer-events-none z-[5] overflow-hidden"
      style={{ contain: 'layout style', willChange: 'opacity' }}
    >
      <style>{`
        @keyframes neb-drift {
          0%, 100% { transform: rotate(var(--neb-rot, 0deg)) scale(1); }
          50% { transform: rotate(calc(var(--neb-rot, 0deg) + var(--neb-spin, 14deg))) scale(1.1); }
        }
        @keyframes neb-mote {
          0%, 100% { opacity: 0.25; transform: scale(0.8); }
          50% { opacity: 0.95; transform: scale(1.25); }
        }
      `}</style>

      {renderedSegments.map((seg) => {
        const isResidual = Boolean(seg.isResidual);
        const isTease = seg.intensity === 'tease';
        const dur = seg.duration || 2.5;

        return (
          <div key={seg.key} className="absolute inset-0">
            {seg.puffs.map((puff) => {
              // Stagger puffs organically along the path so gas clouds visibly swirl & spread toward the next planet!
              const delay = isResidual ? 0 : puff.t * dur * 0.86;
              const opScale = isTease ? 0.82 : 1.0;

              return (
                <motion.div
                  key={puff.id}
                  initial={
                    isResidual
                      ? { opacity: puff.op, scale: 1 }
                      : { opacity: 0, scale: 0.28 }
                  }
                  animate={
                    isResidual
                      ? { opacity: puff.op, scale: 1 }
                      : {
                          opacity: [0, puff.op * opScale * 1.15, puff.op * opScale],
                          scale: [0.28, 1.08, 1],
                        }
                  }
                  transition={
                    isResidual
                      ? { duration: 1.0, ease: 'easeOut' }
                      : {
                          duration: 0.95,
                          delay,
                          ease: [0.22, 0.9, 0.32, 1],
                        }
                  }
                  style={{
                    left: `${puff.x - puff.w * 0.5}px`,
                    top: `${puff.y - puff.h * 0.5}px`,
                    width: `${puff.w}px`,
                    height: `${puff.h}px`,
                    mixBlendMode: 'screen',
                    willChange: 'transform, opacity',
                  }}
                  className="absolute pointer-events-none"
                >
                  {/* Inner swirling gas cloud (separate layer so CSS transform never conflicts with Framer Motion scale!) */}
                  <div
                    style={{
                      '--neb-rot': `${puff.rot.toFixed(1)}deg`,
                      '--neb-spin': `${(puff.swirlDir * 16).toFixed(1)}deg`,
                      animation: `neb-drift ${puff.swirlDur.toFixed(1)}s ease-in-out infinite`,
                      willChange: 'transform',
                      background: `radial-gradient(ellipse at center, rgba(${puff.accentRgb}, 0.58) 0%, rgba(${puff.rgb}, 0.36) 38%, rgba(${puff.rgb}, 0.14) 64%, rgba(${puff.rgb}, 0) 100%)`,
                    }}
                    className="relative w-full h-full rounded-full"
                  >
                    {/* Soft nested stardust speck inside the swirling cosmic gas */}
                    {puff.hasMote && (
                      <div
                        style={{
                          left: `calc(50% + ${puff.moteOx.toFixed(1)}px)`,
                          top: `calc(50% + ${puff.moteOy.toFixed(1)}px)`,
                          width: `${puff.moteSize}px`,
                          height: `${puff.moteSize}px`,
                          backgroundColor: `rgb(${puff.accentRgb})`,
                          boxShadow: `0 0 ${puff.moteSize * 3}px rgb(${puff.accentRgb})`,
                          animation: `neb-mote ${(2.6 + (puff.t * 1.4)).toFixed(1)}s ease-in-out ${(puff.t * 1.2).toFixed(2)}s infinite`,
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
