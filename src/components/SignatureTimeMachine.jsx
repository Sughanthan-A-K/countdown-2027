import React, { useEffect, useMemo, useRef } from 'react';
import { motion } from 'framer-motion';

const CLOCK_TICKS = Array.from({ length: 12 }, (_, i) => i * 30);

export const SHARED_TIMELINE_LABEL = '4 Billion Years Ago';

// Reusable faceted crystal visuals exported so Galaxy gravitational extraction matches 1:1
export function CrystalHexIcon({ className = 'w-10 h-10', glow = true, idSuffix = 'stm' }) {
  return (
    <svg
      viewBox="0 0 60 60"
      className={className}
      style={glow ? { filter: 'drop-shadow(0 0 11px rgba(251,191,36,0.92))' } : undefined}
    >
      <defs>
        <linearGradient id={`sigHex-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fef9c3" />
          <stop offset="48%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#92400e" />
        </linearGradient>
      </defs>
      <polygon
        points="30,5 52,17.5 52,42.5 30,55 8,42.5 8,17.5"
        fill={`url(#sigHex-${idSuffix})`}
        stroke="#fef3c7"
        strokeWidth="1.5"
      />
      <polygon points="30,5 52,17.5 30,29 8,17.5" fill="rgba(255,255,255,0.32)" />
    </svg>
  );
}

export function CrystalCircleIcon({ className = 'w-9 h-9', glow = true }) {
  return (
    <div
      className={`${className} rounded-full border border-teal-100/85`}
      style={{
        background: 'radial-gradient(circle at 32% 28%, #ecfeff 0%, #2dd4bf 36%, #0e7490 78%, #083344 100%)',
        boxShadow: glow
          ? '0 0 16px rgba(45,212,191,0.9), inset 0 0 8px rgba(255,255,255,0.55)'
          : 'inset 0 0 6px rgba(255,255,255,0.45)',
      }}
    />
  );
}

export function CrystalTriIcon({ className = 'w-10 h-10', glow = true, idSuffix = 'stm' }) {
  return (
    <svg
      viewBox="0 0 60 60"
      className={className}
      style={glow ? { filter: 'drop-shadow(0 0 12px rgba(192,132,252,0.94))' } : undefined}
    >
      <defs>
        <linearGradient id={`sigTri-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fdf4ff" />
          <stop offset="48%" stopColor="#c084fc" />
          <stop offset="100%" stopColor="#581c87" />
        </linearGradient>
      </defs>
      <polygon
        points="30,6 54,50 6,50"
        fill={`url(#sigTri-${idSuffix})`}
        stroke="#f5d0fe"
        strokeWidth="1.5"
      />
      <polygon points="30,6 42,28 30,36 18,28" fill="rgba(255,255,255,0.28)" />
    </svg>
  );
}

// Converts #rrggbb hex string into "r, g, b" for smooth synchronized rgba() glow colors
function hexToRgb(hex, fallback = '253, 230, 138') {
  if (!hex || typeof hex !== 'string') return fallback;
  const clean = hex.trim().replace('#', '');
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    return Number.isNaN(r) ? fallback : `${r}, ${g}, ${b}`;
  }
  if (clean.length !== 6) return fallback;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return Number.isNaN(r) ? fallback : `${r}, ${g}, ${b}`;
}

/**
 * 100%-centered reverse-spinning analog clock pod integrated directly onto the Time Machine.
 * Rotates backwards smoothly via parent-driven inertia refs so each clock can gradually
 * decelerate and coast to a COMPLETE stop when its crystal is extracted!
 */
function IntegratedClock({
  size,
  color = '#cbd5e1',
  faceBg = 'rgba(8,11,22,0.90)',
  borderColor = 'rgba(253,230,138,0.45)',
  glowShadow = '0 0 12px rgba(0,0,0,0.65)',
  stopped = false,
  hourRef = null,
  minRef = null,
  initialHourDeg = -38,
  initialMinDeg = -142,
}) {
  return (
    <div
      style={{
        width: size,
        height: size,
        backgroundColor: faceBg,
        borderColor,
        boxShadow: glowShadow,
        opacity: stopped ? 0.68 : 1,
        transition: 'opacity 1.2s ease-out',
      }}
      className="stm-sync-box relative rounded-full border pointer-events-none select-none flex items-center justify-center"
    >
      <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full">
        <circle
          cx="50"
          cy="50"
          r="44"
          fill="none"
          stroke={color}
          strokeWidth="2.2"
          opacity={stopped ? '0.45' : '0.82'}
          className="stm-sync-svg"
        />
        {CLOCK_TICKS.map((deg) => (
          <line
            key={deg}
            x1="50"
            y1="10"
            x2="50"
            y2={deg % 90 === 0 ? '18' : '14'}
            stroke={color}
            strokeWidth={deg % 90 === 0 ? '2.6' : '1.4'}
            transform={`rotate(${deg} 50 50)`}
            opacity={stopped ? '0.38' : '0.75'}
            className="stm-sync-svg"
          />
        ))}
        <circle cx="50" cy="50" r="4" fill={color} opacity={stopped ? '0.52' : '1'} className="stm-sync-svg" />
      </svg>

      {/* Hour hand spinning backward (1:12 ratio) — coasts to dead stop via hourRef */}
      <div
        ref={hourRef}
        style={{
          transform: `rotate(${initialHourDeg}deg)`,
          transformOrigin: '50% 50%',
          willChange: stopped ? undefined : 'transform',
        }}
        className="absolute inset-0"
      >
        <svg viewBox="0 0 100 100" className="w-full h-full">
          <line
            x1="50"
            y1="50"
            x2="50"
            y2="27"
            stroke={color}
            strokeWidth="3.8"
            strokeLinecap="round"
            className="stm-sync-svg"
          />
        </svg>
      </div>

      {/* Minute hand spinning backward — coasts to dead stop via minRef */}
      <div
        ref={minRef}
        style={{
          transform: `rotate(${initialMinDeg}deg)`,
          transformOrigin: '50% 50%',
          willChange: stopped ? undefined : 'transform',
        }}
        className="absolute inset-0"
      >
        <svg viewBox="0 0 100 100" className="w-full h-full">
          <line
            x1="50"
            y1="50"
            x2="50"
            y2="15"
            stroke={color}
            strokeWidth="2.4"
            strokeLinecap="round"
            className="stm-sync-svg"
          />
        </svg>
      </div>
    </div>
  );
}

// Precision centered mechanical gear SVG driven by inertia ref (coasts smoothly to stop!)
function MachineGear({
  size,
  teeth = 10,
  color = '#9a7b56',
  strokeColor = '#1f1712',
  innerBg = '#0f0b0b',
  gearRef = null,
  initialDeg = 0,
  stopped = false,
}) {
  const pts = useMemo(() => {
    const out = [];
    const rOuter = 46;
    const rInner = 37;
    const step = (Math.PI * 2) / teeth;
    for (let i = 0; i < teeth; i++) {
      const a0 = i * step;
      const a1 = a0 + step * 0.22;
      const a2 = a0 + step * 0.48;
      const a3 = a0 + step * 0.7;
      out.push(`${(50 + Math.cos(a0) * rInner).toFixed(1)},${(50 + Math.sin(a0) * rInner).toFixed(1)}`);
      out.push(`${(50 + Math.cos(a1) * rOuter).toFixed(1)},${(50 + Math.sin(a1) * rOuter).toFixed(1)}`);
      out.push(`${(50 + Math.cos(a2) * rOuter).toFixed(1)},${(50 + Math.sin(a2) * rOuter).toFixed(1)}`);
      out.push(`${(50 + Math.cos(a3) * rInner).toFixed(1)},${(50 + Math.sin(a3) * rInner).toFixed(1)}`);
    }
    return out.join(' ');
  }, [teeth]);

  return (
    <div
      ref={gearRef}
      style={{
        width: size,
        height: size,
        transform: `rotate(${initialDeg}deg)`,
        transformOrigin: '50% 50%',
        willChange: stopped ? undefined : 'transform',
      }}
      className="pointer-events-none select-none"
    >
      <svg viewBox="0 0 100 100" className="w-full h-full">
        <polygon points={pts} fill={color} stroke={strokeColor} strokeWidth="1.5" className="stm-sync-svg" />
        <circle cx="50" cy="50" r="23" fill={innerBg} stroke={color} strokeWidth="3" className="stm-sync-svg" />
        <circle cx="50" cy="50" r="7" fill={color} className="stm-sync-svg" />
      </svg>
    </div>
  );
}

// Empty damaged scorched socket rendered when a crystal has been pulled away
function EmptyCrystalSocket({ shape, dimFlicker, signalGlitch, sparkBurst, seedOffset = 0 }) {
  const strokeCol = signalGlitch ? '#ef4444' : '#7f1d1d';
  return (
    <div className="relative w-12 h-12 flex items-center justify-center">
      <svg
        viewBox="0 0 60 60"
        className="w-11 h-11 transition-opacity duration-300"
        style={{
          opacity: signalGlitch ? 0.92 : dimFlicker ? 0.2 : 0.62,
        }}
      >
        {shape === 'hex' && (
          <>
            <polygon
              points="30,5 52,17.5 52,42.5 30,55 8,42.5 8,17.5"
              fill="rgba(8,4,4,0.96)"
              stroke={strokeCol}
              strokeWidth="1.6"
              strokeDasharray="6 4"
            />
            <path d="M30,11 L26,23 L33,28" fill="none" stroke="#991b1b" strokeWidth="0.9" opacity="0.52" />
            <path d="M16,42 L23,36" fill="none" stroke="#57534e" strokeWidth="1" opacity="0.6" />
          </>
        )}
        {shape === 'circle' && (
          <>
            <circle
              cx="30"
              cy="30"
              r="21"
              fill="rgba(8,4,4,0.96)"
              stroke={strokeCol}
              strokeWidth="1.6"
              strokeDasharray="6 4"
            />
            <path d="M21,18 L27,28 L23,36" fill="none" stroke="#991b1b" strokeWidth="0.9" opacity="0.52" />
            <path d="M40,39 L34,33" fill="none" stroke="#57534e" strokeWidth="1" opacity="0.6" />
          </>
        )}
        {shape === 'tri' && (
          <>
            <polygon
              points="30,6 54,48 6,48"
              fill="rgba(8,4,4,0.96)"
              stroke={strokeCol}
              strokeWidth="1.6"
              strokeDasharray="6 4"
            />
            <path d="M30,14 L26,26 L34,30" fill="none" stroke="#991b1b" strokeWidth="0.9" opacity="0.55" />
            <path d="M16,44 L23,36" fill="none" stroke="#57534e" strokeWidth="1" opacity="0.6" />
            <path d="M44,44 L38,37" fill="none" stroke="#57534e" strokeWidth="1" opacity="0.6" />
          </>
        )}
      </svg>

      {sparkBurst > 0 && (
        <div key={`${shape}-${sparkBurst}`} className="absolute inset-0 pointer-events-none z-20">
          {[0, 1, 2, 3].map((i) => {
            const angle = ((i + seedOffset) / 4) * Math.PI * 2 + (sparkBurst % 3) * 0.45;
            const dx = Math.cos(angle) * (18 + (i % 2) * 12);
            const dy = Math.sin(angle) * (16 + (i % 2) * 10);
            return (
              <motion.div
                key={i}
                initial={{ x: 0, y: 0, opacity: 0.95, scale: 1 }}
                animate={{ x: dx, y: dy, opacity: 0, scale: 0.2 }}
                transition={{ duration: 0.34 + (i % 2) * 0.08, ease: 'easeOut' }}
                style={{
                  left: '50%',
                  top: '50%',
                  backgroundColor: i % 2 === 0 ? '#fde68a' : '#fb923c',
                  boxShadow: '0 0 6px #f97316',
                }}
                className="absolute w-1.5 h-1.5 rounded-full"
              />
            );
          })}
        </div>
      )}
    </div>
  );
}

/**
 * ONE Identical Signature Ancient-Alien + Futuristic Time Machine used EVERYWHERE:
 *  - `mode="backdrop"`: Full-screen cinematic backdrop behind Dec 31 card stack (ALL elements synced to `eraPalette`)
 *  - `mode="galaxy"`:   Foreground hero IN FRONT of all 6 distant planets; clocks smoothly coast to dead stop ONE BY ONE as crystals leave!
 *  - `mode="orange"`:   Crashed sideways & partially embedded on Orange Planet (all 3 crystal slots empty, ALL clocks stopped,
 *                       dull powerless conduits & core, interactive RED lever preserved!)
 */
const DEFAULT_CRYSTALS = { hex: true, circle: true, tri: true };

function SignatureTimeMachine({
  mode = 'backdrop',
  revealOpacity = 1,
  accentColor = '#fde68a',
  eraPalette = null,
  installedCrystals = DEFAULT_CRYSTALS,
  chargingCrystal = null, // null | 'hex' | 'circle' | 'tri' — highlights crystal currently answering a planet's pull!
  clocksRunning = null,   // optional override { left: bool, right: bool, outer: bool }; defaults to crystal state!
  batteryLevel = null,    // optional 0..100 electrical battery override (independent from cosmic crystals!)
  powerTier = 'full',     // 'full' | 'weak' | 'critical' | 'off'
  ambientTint = 'cosmic', // 'cosmic' | 'orange'
  timelineLabel = SHARED_TIMELINE_LABEL,
  crashedTilt = false,
  crashedAngle = -15,
  dimFlicker = false,
  signalGlitch = false,
  sparkBurst = 0,
  leverPulled = false,
  isAttempting = false,
  onLeverPull = null,
  externalScaled = false,
}) {
  const isGalaxy = mode === 'galaxy';
  const isOrange = mode === 'orange' || ambientTint === 'orange';
  const isBackdrop = mode === 'backdrop';
  const hasEraSync = Boolean(eraPalette) && !isOrange;

  const hasHex = Boolean(installedCrystals.hex);
  const hasCircle = Boolean(installedCrystals.circle);
  const hasTri = Boolean(installedCrystals.tri);
  const installedCount = (hasHex ? 1 : 0) + (hasCircle ? 1 : 0) + (hasTri ? 1 : 0);

  // Per-clock running state connected directly to crystal extraction!
  // On Orange planet (or after all 3 crystals leave), ALL clocks are completely stopped.
  const leftClockOn = isOrange ? false : (clocksRunning ? Boolean(clocksRunning.left) : hasHex);
  const rightClockOn = isOrange ? false : (clocksRunning ? Boolean(clocksRunning.right) : hasCircle);
  const outerClockOn = isOrange ? false : (clocksRunning ? Boolean(clocksRunning.outer) : hasTri);
  const allStopped = !leftClockOn && !rightClockOn && !outerClockOn;

  // Refs for smooth mechanical inertia deceleration (zero React re-renders per frame!)
  const leftClockOnRef = useRef(leftClockOn);
  const rightClockOnRef = useRef(rightClockOn);
  const outerClockOnRef = useRef(outerClockOn);
  leftClockOnRef.current = leftClockOn;
  rightClockOnRef.current = rightClockOn;
  outerClockOnRef.current = outerClockOn;

  const outerRingElRef = useRef(null);
  const innerHaloElRef = useRef(null);
  const outerClockAElRef = useRef(null);
  const outerClockAHourRef = useRef(null);
  const outerClockBElRef = useRef(null);
  const outerClockBHourRef = useRef(null);
  const leftClockMinRef = useRef(null);
  const leftClockHourRef = useRef(null);
  const shoulderMinRef = useRef(null);
  const shoulderHourRef = useRef(null);
  const rightClockMinRef = useRef(null);
  const rightClockHourRef = useRef(null);
  const gearAElRef = useRef(null);
  const gearBElRef = useRef(null);
  const gearCElRef = useRef(null);
  const slotHexRingRef = useRef(null);
  const slotCircleRingRef = useRef(null);
  const slotTriRingRef = useRef(null);

  // Single lightweight inertia animation loop:
  // Active clocks/rings/gears spin backward smoothly; when a crystal is removed,
  // its corresponding clock group gently coasts down to an EXACT dead stop!
  useEffect(() => {
    // On crashed Orange surface, leave all clocks & gears completely frozen immediately
    if (isOrange) return undefined;

    let rafId = 0;
    let lastTs = performance.now();

    const angles = {
      outer: 0,
      inner: 0,
      outerAMin: -142,
      outerAHour: -38,
      outerBMin: -210,
      outerBHour: -95,
      leftMin: -65,
      leftHour: -15,
      shoulderMin: -245,
      shoulderHour: -120,
      rightMin: -180,
      rightHour: -52,
      gearA: 0,
      gearB: 0,
      gearC: 0,
      slotHex: 0,
      slotCircle: 0,
      slotTri: 0,
    };

    // Velocity multipliers (1 = full normal speed, smoothly coasts -> 0 when turned off)
    const speeds = {
      left: leftClockOnRef.current ? 1 : 0,
      right: rightClockOnRef.current ? 1 : 0,
      outer: outerClockOnRef.current ? 1 : 0,
    };

    const FRAME_MS = 32; // ~30 FPS clock updates — silky smooth backward spin & 50-75% less mobile main-thread churn!
    const tick = (now) => {
      if (now - lastTs < FRAME_MS) {
        rafId = requestAnimationFrame(tick);
        return;
      }
      const dt = Math.min(0.08, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      // Smooth mechanical coast-down (~1.8–2.3s deceleration) when each clock shuts off
      const approach = (cur, target, rate) => {
        const next = cur + (target - cur) * Math.min(1, dt * rate);
        return Math.abs(next - target) < 0.004 ? target : next;
      };

      speeds.left = approach(speeds.left, leftClockOnRef.current ? 1 : 0, leftClockOnRef.current ? 3.5 : 1.75);
      speeds.right = approach(speeds.right, rightClockOnRef.current ? 1 : 0, rightClockOnRef.current ? 3.5 : 1.75);
      speeds.outer = approach(speeds.outer, outerClockOnRef.current ? 1 : 0, outerClockOnRef.current ? 3.5 : 1.45);

      const sL = speeds.left;
      const sR = speeds.right;
      const sO = speeds.outer;

      // Clock group 1 (tied to Hexagon crystal): Left Arm Clock + Gear A + Hex slot collar
      if (sL > 0) {
        angles.leftMin -= 156 * dt * sL;
        angles.leftHour -= 13 * dt * sL;
        angles.gearA += 22.5 * dt * sL;
        angles.slotHex += 27.6 * dt * sL;
        if (leftClockMinRef.current) leftClockMinRef.current.style.transform = `rotate(${angles.leftMin.toFixed(1)}deg)`;
        if (leftClockHourRef.current) leftClockHourRef.current.style.transform = `rotate(${angles.leftHour.toFixed(1)}deg)`;
        if (gearAElRef.current) gearAElRef.current.style.transform = `rotate(${angles.gearA.toFixed(1)}deg)`;
        if (slotHexRingRef.current) slotHexRingRef.current.style.transform = `rotate(${angles.slotHex.toFixed(1)}deg)`;
      }

      // Clock group 2 (tied to Circle crystal): Right Arm Clock + Gear B + Circle slot collar
      if (sR > 0) {
        angles.rightMin -= 180 * dt * sR;
        angles.rightHour -= 15 * dt * sR;
        angles.gearB -= 19 * dt * sR;
        angles.slotCircle -= 36 * dt * sR;
        if (rightClockMinRef.current) rightClockMinRef.current.style.transform = `rotate(${angles.rightMin.toFixed(1)}deg)`;
        if (rightClockHourRef.current) rightClockHourRef.current.style.transform = `rotate(${angles.rightHour.toFixed(1)}deg)`;
        if (gearBElRef.current) gearBElRef.current.style.transform = `rotate(${angles.gearB.toFixed(1)}deg)`;
        if (slotCircleRingRef.current) slotCircleRingRef.current.style.transform = `rotate(${angles.slotCircle.toFixed(1)}deg)`;
      }

      // Clock group 3 (tied to Triangle crystal): Outer Chronometer Ring + 2 Orbiting Clocks + Shoulder Clock + Inner Halo + Gear C + Tri collar
      if (sO > 0) {
        angles.outer -= 12.8 * dt * sO;
        angles.inner += 16.4 * dt * sO;
        angles.outerAMin -= 163 * dt * sO;
        angles.outerAHour -= 13.6 * dt * sO;
        angles.outerBMin -= 200 * dt * sO;
        angles.outerBHour -= 16.6 * dt * sO;
        angles.shoulderMin -= 218 * dt * sO;
        angles.shoulderHour -= 18.2 * dt * sO;
        angles.gearC -= 30 * dt * sO;
        angles.slotTri += 30 * dt * sO;
        if (outerRingElRef.current) outerRingElRef.current.style.transform = `rotate(${angles.outer.toFixed(1)}deg)`;
        if (innerHaloElRef.current) innerHaloElRef.current.style.transform = `rotate(${angles.inner.toFixed(1)}deg)`;
        if (outerClockAElRef.current) outerClockAElRef.current.style.transform = `rotate(${angles.outerAMin.toFixed(1)}deg)`;
        if (outerClockAHourRef.current) outerClockAHourRef.current.style.transform = `rotate(${angles.outerAHour.toFixed(1)}deg)`;
        if (outerClockBElRef.current) outerClockBElRef.current.style.transform = `rotate(${angles.outerBMin.toFixed(1)}deg)`;
        if (outerClockBHourRef.current) outerClockBHourRef.current.style.transform = `rotate(${angles.outerBHour.toFixed(1)}deg)`;
        if (shoulderMinRef.current) shoulderMinRef.current.style.transform = `rotate(${angles.shoulderMin.toFixed(1)}deg)`;
        if (shoulderHourRef.current) shoulderHourRef.current.style.transform = `rotate(${angles.shoulderHour.toFixed(1)}deg)`;
        if (gearCElRef.current) gearCElRef.current.style.transform = `rotate(${angles.gearC.toFixed(1)}deg)`;
        if (slotTriRingRef.current) slotTriRingRef.current.style.transform = `rotate(${angles.slotTri.toFixed(1)}deg)`;
      }

      // Stop RAF completely once all 3 clock groups reach exact 0 velocity (zero idle battery drain!)
      if (sL > 0 || sR > 0 || sO > 0 || leftClockOnRef.current || rightClockOnRef.current || outerClockOnRef.current) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isOrange, leftClockOn, rightClockOn, outerClockOn]);

  // Power multipliers — progressive dulling until completely powerless when all 3 crystals leave!
  const powerOpacityMap = {
    full: 1,
    weak: 0.62,
    critical: 0.30,
    off: isAttempting ? 0.24 : 0.08,
  };
  const baseEnergy = dimFlicker ? 0.05 : powerOpacityMap[powerTier] ?? 1;
  const isLowPower = powerTier === 'critical' || powerTier === 'off';

  // Derived synchronised timeline palette (EVERY border, ring, circle, clock & energy tube reads from this!)
  const syncBorder = hasEraSync ? eraPalette.border || accentColor : accentColor;
  const syncSub = hasEraSync ? eraPalette.sub || eraPalette.clock || accentColor : '#93c5fd';
  const syncClock = hasEraSync ? eraPalette.clock || eraPalette.border || accentColor : accentColor;
  const syncBg = hasEraSync ? eraPalette.bg || '#07070e' : '#07070e';
  const syncCardBg = hasEraSync ? eraPalette.cardBg || '#15141e' : '#15141e';

  const borderRgb = hexToRgb(syncBorder, '253, 230, 138');
  const subRgb = hexToRgb(syncSub, '147, 197, 253');
  const clockRgb = hexToRgb(syncClock, '253, 230, 138');

  // Environmental lighting / tint adaptation (geometry stays 100% identical!)
  const chassisBg = isOrange
    ? 'linear-gradient(180deg, #341d15 0%, #1d110d 46%, #110907 82%, #090404 100%)'
    : hasEraSync
      ? `linear-gradient(180deg, ${syncCardBg} 0%, ${syncBg} 68%, #04050a 100%)`
      : 'linear-gradient(180deg, #272226 0%, #15141e 42%, #0e0e18 78%, #07070e 100%)';

  const chassisBorder = isOrange
    ? 'rgba(217,119,6,0.42)'
    : `rgba(${borderRgb}, ${allStopped ? 0.26 : isLowPower ? 0.36 : 0.62})`;
  const outerRingColA = isOrange ? '#c27a4c' : syncBorder;
  const outerRingColB = isOrange ? '#a1623b' : syncSub;
  const innerHaloColA = isOrange ? '#b46e42' : syncClock;
  const innerHaloColB = isOrange ? '#9a5b32' : syncSub;

  const gearColorA = isOrange ? '#6e3d24' : hasEraSync ? `rgba(${borderRgb}, 0.56)` : '#8c6d4f';
  const gearColorB = isOrange ? '#5c341f' : hasEraSync ? `rgba(${subRgb}, 0.48)` : '#786359';
  const gearColorC = isOrange ? '#4f3a32' : hasEraSync ? `rgba(${clockRgb}, 0.44)` : '#64748b';
  const gearStroke = isOrange ? '#1f120b' : syncBg;
  const gearInnerBg = isOrange ? '#140804' : syncBg;

  const clockFaceBg = isOrange ? 'rgba(20,10,6,0.94)' : hasEraSync ? `rgba(${hexToRgb(syncBg, '8, 11, 22')}, 0.90)` : 'rgba(8,11,22,0.88)';
  const clockBorder = isOrange ? 'rgba(217,140,86,0.34)' : `rgba(${borderRgb}, ${allStopped ? 0.30 : 0.58})`;
  const clockGlow = isOrange || allStopped
    ? '0 0 8px rgba(0,0,0,0.7)'
    : `0 0 14px rgba(${borderRgb}, ${(0.22 * Math.max(0.25, baseEnergy)).toFixed(2)}), 0 0 12px rgba(0,0,0,0.65)`;

  const clockColorOuterA = isOrange ? '#c9936d' : syncClock;
  const clockColorOuterB = isOrange ? '#b37a52' : syncSub;
  const clockColorLeft = isOrange ? '#d6a47e' : syncClock;
  const clockColorShoulder = isOrange ? '#c28d66' : syncSub;
  const clockColorRight = isOrange ? '#c47b6a' : syncBorder;

  const armStroke = isOrange ? '#4e3528' : hasEraSync ? `rgba(${borderRgb}, 0.48)` : '#475569';
  const cableStrokeA = isOrange ? '#7c2d12' : hasEraSync ? `rgba(${borderRgb}, 0.62)` : '#854d0e';
  const cableStrokeB = isOrange ? '#331b11' : hasEraSync ? `rgba(${subRgb}, 0.45)` : '#334155';
  const cableStrokeC = isOrange ? '#9a3412' : hasEraSync ? `rgba(${clockRgb}, 0.58)` : '#0f766e';

  const monitorBorder = isOrange
    ? signalGlitch
      ? 'rgba(239,68,68,0.58)'
      : 'rgba(180,83,9,0.32)'
    : `rgba(${borderRgb}, ${allStopped ? 0.22 : isLowPower ? 0.28 : 0.48})`;
  const monitorTextColor = isOrange ? 'rgba(214,175,142,0.56)' : `rgba(${clockRgb}, ${allStopped ? 0.46 : 0.90})`;
  const waveStroke = isOrange ? '#b45309' : isLowPower ? '#92400e' : syncClock;

  // Dull powerless conduits after all 3 crystals leave (NO bright neon glow!)
  const conduitGradient =
    installedCount === 0
      ? 'linear-gradient(180deg, rgba(127,29,29,0.42) 0%, rgba(69,10,10,0.2) 100%)'
      : hasEraSync
        ? `linear-gradient(180deg, rgba(${clockRgb}, 0.95) 0%, rgba(${borderRgb}, 0.90) 52%, rgba(${subRgb}, 0.92) 100%)`
        : 'linear-gradient(180deg, rgba(252,211,77,0.92) 0%, rgba(94,234,212,0.88) 50%, rgba(192,132,252,0.92) 100%)';

  const conduitShadow =
    installedCount > 0 && !allStopped
      ? `0 0 10px rgba(${borderRgb}, ${(0.72 * Math.max(0.2, baseEnergy)).toFixed(2)})`
      : 'none';

  const idSuffix = isOrange ? 'org' : isGalaxy ? 'gal' : 'bkd';

  const auraBg = isOrange
    ? 'radial-gradient(circle, rgba(194,65,12,0.12) 0%, rgba(67,20,7,0.06) 44%, transparent 72%)'
    : `radial-gradient(circle, rgba(${borderRgb}, ${(0.24 * Math.max(0.06, baseEnergy)).toFixed(2)}) 0%, rgba(${subRgb}, ${(0.16 * Math.max(0.04, baseEnergy)).toFixed(2)}) 40%, rgba(${clockRgb}, ${(0.08 * Math.max(0.03, baseEnergy)).toFixed(2)}) 64%, transparent 78%)`;

  const hexRingOuter = isBackdrop && hasEraSync ? syncBorder : '#f59e0b';
  const hexRingInner = isBackdrop && hasEraSync ? syncClock : '#fde68a';
  const hexRingFill = isBackdrop && hasEraSync ? `rgba(${borderRgb}, 0.14)` : 'rgba(245,158,11,0.12)';
  const circleRingOuter = isBackdrop && hasEraSync ? syncSub : '#14b8a6';
  const circleRingInner = isBackdrop && hasEraSync ? syncBorder : '#99f6e4';
  const circleRingFill = isBackdrop && hasEraSync ? `rgba(${subRgb}, 0.14)` : 'rgba(45,212,191,0.12)';
  const triRingOuter = isBackdrop && hasEraSync ? syncClock : '#a855f7';
  const triRingInner = isBackdrop && hasEraSync ? syncSub : '#e9d5ff';
  const triRingFill = isBackdrop && hasEraSync ? `rgba(${clockRgb}, 0.14)` : 'rgba(168,85,247,0.12)';

  const handlePointerDown = (e) => {
    if (!onLeverPull) return;
    e.stopPropagation();
    onLeverPull();
  };

  const scaleClass = externalScaled
    ? ''
    : isGalaxy
      ? 'scale-[0.58] sm:scale-[0.68]'
      : isOrange
        ? 'scale-[0.80] sm:scale-[0.94]'
        : 'scale-[1.46] sm:scale-[1.62] md:scale-[1.72]';

  const machineBody = (
    <div
      style={{
        opacity: revealOpacity,
        transition: isGalaxy ? 'opacity 0.9s ease-out' : isBackdrop ? 'opacity 0.85s ease-out' : undefined,
        transformStyle: isGalaxy ? 'preserve-3d' : undefined,
        willChange: isOrange ? undefined : 'transform, opacity',
      }}
      className={`relative flex items-center justify-center select-none ${
        onLeverPull ? 'pointer-events-auto' : 'pointer-events-none'
      } ${scaleClass}`}
    >
      <div
        style={{
          transformStyle: isGalaxy ? 'preserve-3d' : undefined,
          transform: crashedTilt ? `rotate(${crashedAngle}deg)` : undefined,
        }}
        className="relative flex items-center justify-center"
      >
        <style>{`
          @keyframes stm-float-bkd {
            0%, 100% { transform: translateY(-2px) rotate(-0.5deg); }
            50% { transform: translateY(2px) rotate(0.5deg); }
          }
          @keyframes stm-wave-pulse {
            0%, 100% { opacity: 0.45; }
            50% { opacity: 1; }
          }
          .stm-sync-svg {
            transition: stroke 0.85s ease-in-out, fill 0.85s ease-in-out, opacity 0.6s ease-out;
          }
          .stm-sync-box {
            transition: background-color 0.85s ease-in-out, border-color 0.85s ease-in-out, color 0.85s ease-in-out;
          }
        `}</style>

        {/* Full-viewport atmospheric energy aura ONLY as ambient light field behind Dec 31 */}
        {isBackdrop && (
          <div
            className="stm-sync-box absolute w-[640px] h-[640px] rounded-full pointer-events-none"
            style={{
              background: `radial-gradient(circle, rgba(${borderRgb}, 0.14) 0%, rgba(${subRgb}, 0.10) 34%, rgba(${clockRgb}, 0.06) 56%, transparent 74%)`,
            }}
          />
        )}

        {/* Ambient soft reactor aura behind the machine (fades away when powerless!) */}
        <div
          className="stm-sync-box absolute w-[360px] h-[400px] rounded-full pointer-events-none transition-opacity duration-700"
          style={{ background: auraBg, opacity: allStopped ? 0.35 : 1 }}
        />

        {/* Outer Orbiting Chronometer Ring — stops smoothly when Crystal 3 leaves! */}
        <div
          ref={outerRingElRef}
          style={{
            transform: isOrange ? 'rotate(-14deg)' : 'rotate(0deg)',
            transformOrigin: '50% 50%',
            willChange: outerClockOn && !isOrange ? 'transform' : undefined,
          }}
          className="absolute w-[400px] h-[400px] flex items-center justify-center pointer-events-none"
        >
          <svg viewBox="0 0 420 420" className="w-full h-full">
            <circle
              cx="210"
              cy="210"
              r="196"
              fill="none"
              stroke={outerRingColA}
              strokeWidth="1.4"
              strokeDasharray="10 14"
              opacity={isOrange ? 0.24 : outerClockOn ? Math.max(0.24, 0.50 * baseEnergy) : 0.20}
              className="stm-sync-svg"
            />
            <circle
              cx="210"
              cy="210"
              r="180"
              fill="none"
              stroke={outerRingColB}
              strokeWidth="1.4"
              strokeDasharray="48 20 12 20"
              opacity={isOrange ? 0.20 : outerClockOn ? Math.max(0.2, 0.44 * baseEnergy) : 0.16}
              className="stm-sync-svg"
            />
          </svg>
          {/* Two small counter-orbiting chronometer clocks attached directly to the outer ring */}
          <div className="absolute -top-3">
            <IntegratedClock
              size={34}
              color={clockColorOuterA}
              faceBg={clockFaceBg}
              borderColor={clockBorder}
              glowShadow={clockGlow}
              stopped={!outerClockOn}
              minRef={outerClockAElRef}
              hourRef={outerClockAHourRef}
              initialMinDeg={-142}
              initialHourDeg={-38}
            />
          </div>
          <div className="absolute -bottom-3">
            <IntegratedClock
              size={30}
              color={clockColorOuterB}
              faceBg={clockFaceBg}
              borderColor={clockBorder}
              glowShadow={clockGlow}
              stopped={!outerClockOn}
              minRef={outerClockBElRef}
              hourRef={outerClockBHourRef}
              initialMinDeg={-210}
              initialHourDeg={-95}
            />
          </div>
        </div>

        {/* Secondary Counter-Rotating Inner Mechanical Halo */}
        <div
          ref={innerHaloElRef}
          style={{
            transform: isOrange ? 'rotate(18deg)' : 'rotate(0deg)',
            transformOrigin: '50% 50%',
            willChange: outerClockOn && !isOrange ? 'transform' : undefined,
            opacity: isOrange ? 0.22 : outerClockOn ? Math.max(0.2, 0.54 * baseEnergy + 0.14) : 0.18,
          }}
          className="absolute w-[312px] h-[312px] pointer-events-none transition-opacity duration-700"
        >
          <svg viewBox="0 0 320 320" className="w-full h-full">
            <circle
              cx="160"
              cy="160"
              r="150"
              fill="none"
              stroke={innerHaloColA}
              strokeWidth="1.4"
              strokeDasharray="24 12"
              className="stm-sync-svg"
            />
            <circle
              cx="160"
              cy="160"
              r="136"
              fill="none"
              stroke={innerHaloColB}
              strokeWidth="1.0"
              strokeDasharray="4 8"
              className="stm-sync-svg"
            />
          </svg>
        </div>

        {/* Rear Rotating Mechanical Gears (coast to stop progressively with each crystal!) */}
        <div className="absolute -left-[62px] top-[56px] opacity-85 pointer-events-none">
          <MachineGear
            size={62}
            teeth={10}
            color={gearColorA}
            strokeColor={gearStroke}
            innerBg={gearInnerBg}
            gearRef={gearAElRef}
            initialDeg={12}
            stopped={!leftClockOn}
          />
        </div>
        <div className="absolute -right-[56px] bottom-[56px] opacity-80 pointer-events-none">
          <MachineGear
            size={54}
            teeth={9}
            color={gearColorB}
            strokeColor={gearStroke}
            innerBg={gearInnerBg}
            gearRef={gearBElRef}
            initialDeg={-18}
            stopped={!rightClockOn}
          />
        </div>
        <div className="absolute -left-[46px] bottom-[44px] opacity-75 pointer-events-none">
          <MachineGear
            size={44}
            teeth={8}
            color={gearColorC}
            strokeColor={gearStroke}
            innerBg={gearInnerBg}
            gearRef={gearCElRef}
            initialDeg={24}
            stopped={!outerClockOn}
          />
        </div>

        {/* Left & Right Mechanical Clock Arms + Rich Exposed Wiring & Braided Hydraulic Hoses */}
        <svg
          viewBox="0 0 360 360"
          className="absolute w-[360px] h-[360px] pointer-events-none z-10"
        >
          <path d="M108,148 L36,120" stroke={armStroke} strokeWidth="5.5" strokeLinecap="round" className="stm-sync-svg" />
          <path d="M106,162 C68,162 56,142 40,126" fill="none" stroke={cableStrokeB} strokeWidth="2.8" strokeLinecap="round" className="stm-sync-svg" />
          <path
            d="M110,185 C62,195 44,232 62,272"
            fill="none"
            stroke={cableStrokeA}
            strokeWidth="3.2"
            strokeLinecap="round"
            opacity="0.82"
            className="stm-sync-svg"
          />
          <path
            d="M108,200 C54,218 46,260 76,296"
            fill="none"
            stroke={isOrange ? '#5c321c' : '#64748b'}
            strokeWidth="2.2"
            strokeDasharray="5 4"
            strokeLinecap="round"
            opacity="0.7"
          />
          <path d="M108,210 C72,226 60,262 84,300" fill="none" stroke={cableStrokeB} strokeWidth="4.2" strokeLinecap="round" className="stm-sync-svg" />
          <path d="M114,244 C82,262 78,290 108,314" fill="none" stroke={isOrange ? '#7c2d12' : '#475569'} strokeWidth="3.2" strokeLinecap="round" opacity="0.72" />

          <path d="M252,148 L324,120" stroke={armStroke} strokeWidth="5.5" strokeLinecap="round" className="stm-sync-svg" />
          <path d="M254,162 C292,162 304,142 320,126" fill="none" stroke={cableStrokeB} strokeWidth="2.8" strokeLinecap="round" className="stm-sync-svg" />
          <path d="M250,210 C288,226 300,262 276,300" fill="none" stroke={cableStrokeB} strokeWidth="4.2" strokeLinecap="round" className="stm-sync-svg" />
          <path
            d="M248,186 C296,196 312,228 292,268"
            fill="none"
            stroke={cableStrokeC}
            strokeWidth="2.8"
            strokeLinecap="round"
            opacity="0.78"
            className="stm-sync-svg"
          />
          <path
            d="M252,202 C304,218 312,258 282,294"
            fill="none"
            stroke={isOrange ? '#5c321c' : '#64748b'}
            strokeWidth="2.2"
            strokeDasharray="5 4"
            strokeLinecap="round"
            opacity="0.68"
          />
          <path d="M246,244 C278,262 282,290 252,314" fill="none" stroke={isOrange ? '#7c2d12' : '#475569'} strokeWidth="3.2" strokeLinecap="round" opacity="0.72" />
        </svg>

        {/* Left Side Integrated Clock Arm Pod — stops when Crystal 1 (Hexagon) leaves! */}
        <div className="absolute -left-[86px] top-[76px] z-20 pointer-events-none">
          <IntegratedClock
            size={62}
            color={clockColorLeft}
            faceBg={clockFaceBg}
            borderColor={clockBorder}
            glowShadow={clockGlow}
            stopped={!leftClockOn}
            minRef={leftClockMinRef}
            hourRef={leftClockHourRef}
            initialMinDeg={-65}
            initialHourDeg={-15}
          />
        </div>
        {/* Left Lower Shoulder Satellite Clock — stops with outer clocks when Crystal 3 leaves! */}
        <div className="absolute -left-[58px] bottom-[88px] z-20 opacity-90 pointer-events-none">
          <IntegratedClock
            size={42}
            color={clockColorShoulder}
            faceBg={clockFaceBg}
            borderColor={clockBorder}
            glowShadow={clockGlow}
            stopped={!outerClockOn}
            minRef={shoulderMinRef}
            hourRef={shoulderHourRef}
            initialMinDeg={-245}
            initialHourDeg={-120}
          />
        </div>
        {/* Right Side Integrated Clock Arm Pod — stops when Crystal 2 (Circle) leaves! */}
        <div className="absolute -right-[86px] top-[76px] z-20 pointer-events-none">
          <IntegratedClock
            size={58}
            color={clockColorRight}
            faceBg={clockFaceBg}
            borderColor={clockBorder}
            glowShadow={clockGlow}
            stopped={!rightClockOn}
            minRef={rightClockMinRef}
            hourRef={rightClockHourRef}
            initialMinDeg={-180}
            initialHourDeg={-52}
          />
        </div>

        {/* MAIN ANCIENT-ALIEN + FUTURISTIC 3D REACTOR CHASSIS (Solid thick 3D depth body — never looks like a flat 2D card!) */}
        <div
          className={`stm-sync-box relative z-20 w-[198px] rounded-t-[42px] rounded-b-[28px] border-2 px-3.5 pt-4 pb-4 flex flex-col items-center ${
            signalGlitch ? 'translate-x-[1.5px]' : ''
          }`}
          style={{
            transformStyle: isGalaxy ? 'preserve-3d' : undefined,
            borderColor: chassisBorder,
            background: chassisBg,
            boxShadow: isOrange
              ? '0 24px 65px rgba(0,0,0,0.92), inset 0 2px 14px rgba(217,119,6,0.12)'
              : allStopped
                ? '0 24px 65px rgba(0,0,0,0.92), inset 0 2px 10px rgba(255,255,255,0.05)'
                : `0 24px 65px rgba(0,0,0,0.85), inset 0 2px 18px rgba(${borderRgb}, ${(0.22 * Math.max(0.25, baseEnergy)).toFixed(2)}), 0 0 34px rgba(${borderRgb}, ${(0.18 * Math.max(0.15, baseEnergy)).toFixed(2)})`,
          }}
        >
          {/* True CSS 3D Metallic Side Walls + Rear Backplate (rendered ONLY in Galaxy where machine rotates in 3D!) */}
          {isGalaxy && (
            <>
              <div
                className="pointer-events-none absolute inset-0 rounded-t-[42px] rounded-b-[28px] border border-white/10"
                style={{
                  transform: 'translateZ(-24px)',
                  background: isOrange
                    ? 'linear-gradient(180deg, #1a0c07 0%, #0d0503 100%)'
                    : 'linear-gradient(180deg, #0d1018 0%, #040509 100%)',
                }}
              />
              <div
                className="pointer-events-none absolute top-[34px] bottom-[24px] -left-[12px] w-[24px] border-y border-white/10"
                style={{
                  transform: 'rotateY(-90deg) translateZ(0px)',
                  background: isOrange
                    ? 'repeating-linear-gradient(180deg, #2d160c 0px, #2d160c 10px, #160905 10px, #160905 14px)'
                    : 'repeating-linear-gradient(180deg, #1e2433 0px, #1e2433 10px, #0b0e16 10px, #0b0e16 14px)',
                }}
              />
              <div
                className="pointer-events-none absolute top-[34px] bottom-[24px] -right-[12px] w-[24px] border-y border-white/10"
                style={{
                  transform: 'rotateY(90deg) translateZ(0px)',
                  background: isOrange
                    ? 'repeating-linear-gradient(180deg, #2d160c 0px, #2d160c 10px, #160905 10px, #160905 14px)'
                    : 'repeating-linear-gradient(180deg, #1e2433 0px, #1e2433 10px, #0b0e16 10px, #0b0e16 14px)',
                }}
              />
            </>
          )}
          {/* Corner Armored Bolts/Rivets */}
          <div className="absolute top-[24px] left-[18px] w-[4px] h-[4px] rounded-full bg-white/25 pointer-events-none" />
          <div className="absolute top-[24px] right-[18px] w-[4px] h-[4px] rounded-full bg-white/25 pointer-events-none" />
          <div className="absolute bottom-[14px] left-[22px] w-[4px] h-[4px] rounded-full bg-white/20 pointer-events-none" />
          <div className="absolute bottom-[14px] right-[22px] w-[4px] h-[4px] rounded-full bg-white/20 pointer-events-none" />
          {/* Top Crest Finial */}
          <div
            className="stm-sync-box absolute -top-3 left-1/2 -translate-x-1/2 w-12 h-3 rounded-t-lg border"
            style={{
              borderColor: chassisBorder,
              background: isOrange
                ? 'linear-gradient(0deg, #341d15 0%, #9a5b32 100%)'
                : `linear-gradient(0deg, ${syncCardBg} 0%, rgba(${clockRgb}, ${allStopped ? 0.3 : 0.78}) 100%)`,
            }}
          />

          {/* CLEAN MECHANICAL CHASSIS DECK — ZERO motherboard lines! Clear recessed armor & curved side hoses ONLY */}
          <svg
            viewBox="0 0 198 308"
            className="absolute inset-0 w-full h-full pointer-events-none rounded-t-[40px] rounded-b-[26px] overflow-hidden"
          >
            {/* Sculpted armor panel seam lines nudged cleanly outside the 3 crystal rings (zero height change!) */}
            <path d="M18,58 L180,58" stroke={isOrange ? '#5c321c' : `rgba(${borderRgb}, 0.28)`} strokeWidth="1.4" className="stm-sync-svg" />
            <path d="M22,292 L176,292" stroke={isOrange ? '#5c321c' : `rgba(${borderRgb}, 0.22)`} strokeWidth="1.2" className="stm-sync-svg" />

            {/* Left & Right chamfered vertical steel armor framing ribs (leaving ALL 3 crystal slots 100% clear!) */}
            <path
              d="M36,74 L24,88 L24,264 L36,278"
              fill="none"
              stroke={isOrange ? '#5a311c' : `rgba(${borderRgb}, 0.24)`}
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="stm-sync-svg"
            />
            <path
              d="M162,74 L174,88 L174,264 L162,278"
              fill="none"
              stroke={isOrange ? '#5a311c' : `rgba(${borderRgb}, 0.24)`}
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="stm-sync-svg"
            />

            {/* Thick organic curved mechanical cables tucked strictly along LEFT edge (from Battery Canister to chassis) */}
            <path
              d="M2,130 C16,130 14,104 28,96"
              fill="none"
              stroke={isOrange ? '#3b2013' : '#1e293b'}
              strokeWidth="4.2"
              strokeLinecap="round"
            />
            <path
              d="M2,130 C16,130 14,104 28,96"
              fill="none"
              stroke={isOrange ? '#8c4b22' : `rgba(${borderRgb}, 0.36)`}
              strokeWidth="1.2"
              strokeDasharray="4 4"
            />
            <path
              d="M2,204 C18,204 16,246 34,268"
              fill="none"
              stroke={isOrange ? '#3b2013' : '#1e293b'}
              strokeWidth="4.2"
              strokeLinecap="round"
            />
            <path
              d="M2,204 C18,204 16,246 34,268"
              fill="none"
              stroke={isOrange ? '#7c3f22' : `rgba(${subRgb}, 0.34)`}
              strokeWidth="1.2"
              strokeDasharray="4 4"
            />

            {/* Thick organic curved mechanical cables tucked strictly along RIGHT edge (from Lever Bay to chassis) */}
            <path
              d="M196,132 C180,132 184,104 170,96"
              fill="none"
              stroke={isOrange ? '#3b2013' : '#1e293b'}
              strokeWidth="4"
              strokeLinecap="round"
            />
            <path
              d="M196,196 C180,196 184,244 164,268"
              fill="none"
              stroke={isOrange ? '#3b2013' : '#1e293b'}
              strokeWidth="4"
              strokeLinecap="round"
            />

            {/* Tiny industrial corner bolt/vent dots matching Lunar canister aesthetic */}
            <g fill="rgba(0,0,0,0.78)" stroke={isOrange ? '#5c321c' : `rgba(${borderRgb}, 0.16)`} strokeWidth="0.6">
              <circle cx="30" cy="252" r="2.1" />
              <circle cx="36" cy="252" r="2.1" />
              <circle cx="33" cy="257" r="2.1" />
              <circle cx="162" cy="252" r="2.1" />
              <circle cx="168" cy="252" r="2.1" />
              <circle cx="165" cy="257" r="2.1" />
            </g>

            {/* Heavy lower chassis cooling-vent grille slots */}
            <g fill="rgba(0,0,0,0.82)">
              <rect x="64" y="296" width="11" height="4.5" rx="1" />
              <rect x="79" y="296" width="11" height="4.5" rx="1" />
              <rect x="94" y="296" width="11" height="4.5" rx="1" />
              <rect x="109" y="296" width="11" height="4.5" rx="1" />
              <rect x="124" y="296" width="11" height="4.5" rx="1" />
            </g>
          </svg>

          {/* ICONIC LUNAR-STYLE INDUSTRIAL BATTERY CANISTER POD (Left flank — roll-cage handle, 6 stacked glowing ribbed cells, heavy base & CAUTION tag!) */}
          {(() => {
            const batteryPct =
              batteryLevel !== null
                ? Math.max(0, Math.min(100, batteryLevel))
                : isOrange
                  ? 0
                  : powerTier === 'off'
                    ? 0
                    : powerTier === 'critical'
                      ? 24
                      : powerTier === 'weak'
                        ? 58
                        : 100;
            const activeCells = batteryPct <= 0 ? 0 : Math.ceil((batteryPct / 100) * 6);
            // Exact 6-layer rule: 6-5 = GREEN, 4-3 = YELLOW, 2-1 = RED, 0 = BURNT OUT
            const isCrit = activeCells >= 1 && activeCells <= 2;
            const isMid = activeCells >= 3 && activeCells <= 4;
            const isBurnt = activeCells === 0;
            const cellColorOn = isCrit
              ? 'linear-gradient(90deg, #991b1b 0%, #ef4444 35%, #fca5a5 52%, #dc2626 78%, #7f1d1d 100%)'
              : isMid
                ? 'linear-gradient(90deg, #b45309 0%, #f59e0b 32%, #fef08a 52%, #eab308 78%, #78350f 100%)'
                : 'linear-gradient(90deg, #166534 0%, #22c55e 34%, #bbf7d0 52%, #16a34a 78%, #052e16 100%)';
            const cellGlow = isCrit
              ? '0 0 8px rgba(239,68,68,0.85)'
              : isMid
                ? '0 0 8px rgba(250,204,21,0.82)'
                : '0 0 8px rgba(74,222,128,0.85)';
            const frameTrim = isBurnt
              ? '#5c321c'
              : isCrit
                ? '#ef4444'
                : isMid
                  ? '#f59e0b'
                  : '#22c55e';
            return (
              <div className="absolute -left-[42px] top-[106px] w-[38px] h-[126px] flex flex-col items-center z-30 pointer-events-none">
                {/* Heavy Beveled Roll-Cage Carry Handle Arch on Top */}
                <div
                  className="w-[30px] h-[11px] rounded-t-[7px] border-x-[3.5px] border-t-[3.5px] -mb-[1px]"
                  style={{
                    borderColor: isOrange ? '#6e3d24' : '#94a3b8',
                    background: 'transparent',
                    boxShadow: 'inset 0 1px 2px rgba(255,255,255,0.2)',
                  }}
                />

                {/* Main Cylindrical Ribbed Canister Housing with Clamping Side Struts */}
                <div
                  className="relative w-[34px] flex-1 rounded-t-[6px] rounded-b-[4px] border-[2px] px-[4px] py-[4px] flex flex-col items-center justify-between"
                  style={{
                    borderColor: isOrange ? '#6e3d24' : '#64748b',
                    background: isOrange
                      ? 'linear-gradient(90deg, #1b0b06 0%, #3d2115 45%, #24120b 100%)'
                      : 'linear-gradient(90deg, #1e2430 0%, #475569 44%, #1e293b 100%)',
                    boxShadow: '0 6px 16px rgba(0,0,0,0.82), inset 0 1px 3px rgba(255,255,255,0.16)',
                  }}
                >
                  {/* Side Orange/Trim Clamping Brackets (mirrors Lunar canister!) */}
                  <div
                    className="absolute -left-[3px] top-[14px] bottom-[10px] w-[3px] rounded-l-sm"
                    style={{ backgroundColor: frameTrim, opacity: isBurnt ? 0.45 : 0.92, transition: 'background-color 0.6s ease' }}
                  />
                  <div
                    className="absolute -right-[3px] top-[14px] bottom-[10px] w-[3px] rounded-r-sm"
                    style={{ backgroundColor: frameTrim, opacity: isBurnt ? 0.45 : 0.92, transition: 'background-color 0.6s ease' }}
                  />

                  {/* 6 Stacked Chunky Horizontal Ribbed Glowing Fuel Cells (top drains first!) */}
                  <div className="relative w-full flex-1 flex flex-col justify-between gap-[2.5px] py-[1px]">
                    {[5, 4, 3, 2, 1, 0].map((idx) => {
                      const isOn = idx < activeCells && !dimFlicker;
                      return (
                        <div
                          key={idx}
                          className="relative w-full flex-1 rounded-[3px] border overflow-hidden"
                          style={{
                            borderColor: isOn ? 'rgba(255,255,255,0.32)' : 'rgba(20,12,10,0.85)',
                            background: isOn
                              ? cellColorOn
                              : isBurnt
                                ? 'linear-gradient(90deg, #0b0403 0%, #24100b 48%, #090302 100%)'
                                : 'linear-gradient(90deg, #0b0f16 0%, #1c2432 50%, #090c12 100%)',
                            boxShadow: isOn ? cellGlow : 'inset 0 1px 3px rgba(0,0,0,0.9)',
                            transition: 'background 0.55s ease, box-shadow 0.55s ease',
                          }}
                        >
                          {/* Subtle scorched crack line across dead burnt cells */}
                          {isBurnt && (idx === 1 || idx === 3 || idx === 4) && (
                            <div
                              className="absolute inset-0 opacity-70"
                              style={{
                                background: 'linear-gradient(125deg, transparent 42%, #5c2818 48%, #090302 52%, transparent 58%)',
                              }}
                            />
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Heavy Chamfered Industrial Base Pedestal with CAUTION / Lightning Stripe Badge */}
                <div
                  className="relative w-[38px] h-[22px] rounded-b-[6px] rounded-t-[2px] border-[2px] -mt-[1px] flex flex-col items-center justify-center gap-[2px] px-[3px]"
                  style={{
                    borderColor: isOrange ? '#5c321c' : '#475569',
                    background: isOrange
                      ? 'linear-gradient(180deg, #33190f 0%, #1a0b06 100%)'
                      : 'linear-gradient(180deg, #334155 0%, #0f172a 100%)',
                    boxShadow: '0 4px 10px rgba(0,0,0,0.88)',
                  }}
                >
                  {/* Digital LED percentage readout — switches completely OFF when battery dies (0%) */}
                  <div
                    className="w-full h-[9px] rounded-[2px] border border-black/80 flex items-center justify-center overflow-hidden"
                    style={{
                      background: isBurnt
                        ? '#090403'
                        : 'linear-gradient(180deg, #05080f 0%, #0b111c 100%)',
                      boxShadow: 'inset 0 1px 3px rgba(0,0,0,0.95)',
                    }}
                  >
                    {!isBurnt && (
                      <span
                        className="font-mono tabular-nums text-[5.5px] font-bold tracking-[0.06em] leading-none select-none"
                        style={{
                          color: isCrit ? '#f87171' : isMid ? '#fde047' : '#4ade80',
                          textShadow: isCrit
                            ? '0 0 5px rgba(239,68,68,0.9)'
                            : isMid
                              ? '0 0 5px rgba(250,204,21,0.85)'
                              : '0 0 5px rgba(74,222,128,0.9)',
                        }}
                      >
                        {Math.round(batteryPct)}%
                      </span>
                    )}
                  </div>
                  {/* Tiny bottom vent dots */}
                  <div className="flex items-center gap-[2px]">
                    <div className="w-[2px] h-[2px] rounded-full bg-black/80" />
                    <div className="w-[2px] h-[2px] rounded-full bg-black/80" />
                    <div className="w-[2px] h-[2px] rounded-full bg-black/80" />
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Shared Timeline Display Monitor — switches completely OFF (blank dark screen) when electrical battery hits 0% */}
          {(() => {
            const monBatteryPct =
              batteryLevel !== null
                ? Math.max(0, Math.min(100, batteryLevel))
                : isOrange
                  ? 0
                  : powerTier === 'off'
                    ? 0
                    : powerTier === 'critical'
                      ? 24
                      : powerTier === 'weak'
                        ? 58
                        : 100;
            const isMonitorOff = monBatteryPct <= 0;
            return (
          <div
            className="stm-sync-box w-[90%] rounded-xl border px-2 py-1.5 mb-2.5 shadow-inner overflow-hidden"
            style={{
              backgroundColor: isMonitorOff ? '#090403' : 'rgba(0,0,0,0.88)',
              borderColor: isMonitorOff ? '#2c1208' : monitorBorder,
            }}
          >
            <div className="flex items-center justify-between gap-1 mb-0.5" style={{ opacity: isMonitorOff ? 0 : 1 }}>
              <span
                className="stm-sync-box text-[7px] font-extrabold tracking-[0.07em] uppercase truncate leading-none"
                style={{ color: monitorTextColor }}
              >
                {timelineLabel}
              </span>
              <span
                className="stm-sync-box w-1.5 h-1.5 shrink-0 rounded-full transition-opacity duration-300"
                style={{
                  backgroundColor: isOrange || isLowPower ? '#7f1d1d' : hasEraSync ? syncClock : '#34d399',
                  opacity: dimFlicker ? 0.12 : allStopped ? (signalGlitch ? 0.85 : 0.38) : 0.95,
                  boxShadow:
                    isOrange || allStopped
                      ? signalGlitch ? '0 0 6px #ef4444' : 'none'
                      : `0 0 6px ${hasEraSync ? syncClock : '#34d399'}`,
                }}
              />
            </div>
            <svg viewBox="0 0 140 18" className="w-full h-3.5 overflow-visible" style={{ opacity: isMonitorOff ? 0 : 1 }}>
              {allStopped || installedCount === 0 ? (
                <>
                  {/* Dead flat/broken powerless signal */}
                  <line
                    x1="0"
                    y1="9"
                    x2="56"
                    y2="9"
                    stroke={signalGlitch ? '#ef4444' : '#57534e'}
                    strokeWidth="1.4"
                    opacity={signalGlitch ? 0.9 : 0.55}
                  />
                  <line
                    x1="84"
                    y1="9"
                    x2="140"
                    y2="9"
                    stroke={signalGlitch ? '#ef4444' : '#57534e'}
                    strokeWidth="1.4"
                    opacity={signalGlitch ? 0.85 : 0.45}
                  />
                  {signalGlitch && (
                    <path
                      d="M56,9 L64,2 L70,15 L77,4 L84,9"
                      fill="none"
                      stroke="#ef4444"
                      strokeWidth="1.5"
                    />
                  )}
                </>
              ) : isLowPower ? (
                <>
                  <path
                    d="M0,9 L18,9 L26,4 L34,14 L42,9 L56,9"
                    fill="none"
                    stroke="#f59e0b"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    opacity={dimFlicker ? 0.2 : 0.72}
                    className="stm-sync-svg"
                  />
                  <path
                    d="M86,9 L102,9 L110,13 L118,6 L126,9 L140,9"
                    fill="none"
                    stroke="#b91c1c"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    opacity={dimFlicker ? 0.16 : 0.68}
                    className="stm-sync-svg"
                  />
                </>
              ) : (
                <path
                  d="M0,9 L18,9 L26,2.5 L34,15.5 L44,5 L56,13 L68,2 L80,16 L92,6 L106,12 L116,9 L140,9"
                  fill="none"
                  stroke={waveStroke}
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  className="stm-sync-svg"
                  style={{
                    animation: 'stm-wave-pulse 1.9s ease-in-out infinite',
                  }}
                />
              )}
            </svg>
          </div>
            );
          })()}

          {/* Vertical Energy Spine Connecting All 3 Crystal Slots */}
          <div className="relative flex flex-col items-center gap-2.5 py-0.5">
            <div
              className="stm-sync-box absolute inset-y-4 w-1 rounded-full pointer-events-none transition-opacity duration-700"
              style={{
                opacity: installedCount === 0 ? 0.12 : baseEnergy * 0.78,
                background:
                  installedCount === 0
                    ? 'linear-gradient(180deg, rgba(87,83,78,0.4) 0%, rgba(41,37,36,0.2) 100%)'
                    : hasEraSync
                      ? `linear-gradient(180deg, ${syncClock} 0%, ${syncBorder} 50%, ${syncSub} 100%)`
                      : 'linear-gradient(180deg, #fcd34d 0%, #5eead4 50%, #c084fc 100%)',
              }}
            />

            {/* SLOT 1 (Top): HEXAGONAL CRYSTAL */}
            <div className="relative w-[68px] h-[68px] flex items-center justify-center">
              <div
                ref={slotHexRingRef}
                style={{ transformOrigin: '50% 50%', willChange: leftClockOn && !isOrange ? 'transform' : undefined }}
                className="absolute inset-0 pointer-events-none"
              >
                <svg viewBox="0 0 100 100" className="w-full h-full">
                  {hasHex ? (
                    <>
                      <circle cx="50" cy="50" r="46" fill="none" stroke={hexRingOuter} strokeWidth="2.4" strokeDasharray="16 6" opacity={chargingCrystal === 'hex' ? 1 : 0.85} className="stm-sync-svg" />
                      <circle cx="50" cy="50" r="38" fill={hexRingFill} stroke={hexRingInner} strokeWidth="1.1" opacity={chargingCrystal === 'hex' ? 0.95 : 0.65} className="stm-sync-svg" />
                    </>
                  ) : (
                    <>
                      <circle cx="50" cy="50" r="46" fill="none" stroke="#6c2d19" strokeWidth="2.1" strokeDasharray="28 14 16 20" opacity="0.62" />
                      <circle cx="50" cy="50" r="38" fill="rgba(40,18,12,0.22)" stroke="#57534e" strokeWidth="1.1" opacity="0.58" />
                      <path d="M50,4 L50,14" stroke="#78716c" strokeWidth="2" />
                      <path d="M14,72 L23,65" stroke="#57534e" strokeWidth="2" />
                    </>
                  )}
                </svg>
              </div>
              {hasHex ? (
                <motion.div
                  animate={
                    chargingCrystal === 'hex'
                      ? { scale: [1, 1.14, 1.08] }
                      : { scale: 1 }
                  }
                  transition={{ duration: 0.7, ease: 'easeInOut' }}
                  className="relative z-10"
                  style={{ opacity: Math.max(0.45, baseEnergy) }}
                >
                  <CrystalHexIcon className="w-10 h-10" glow={!dimFlicker && !allStopped} idSuffix={idSuffix} />
                </motion.div>
              ) : (
                <EmptyCrystalSocket
                  shape="hex"
                  dimFlicker={dimFlicker}
                  signalGlitch={signalGlitch}
                  sparkBurst={sparkBurst}
                  seedOffset={0}
                />
              )}
            </div>

            {/* SLOT 2 (Middle): CIRCULAR CRYSTAL */}
            <div className="relative w-[68px] h-[68px] flex items-center justify-center">
              <div
                ref={slotCircleRingRef}
                style={{ transformOrigin: '50% 50%', willChange: rightClockOn && !isOrange ? 'transform' : undefined }}
                className="absolute inset-0 pointer-events-none"
              >
                <svg viewBox="0 0 100 100" className="w-full h-full">
                  {hasCircle ? (
                    <>
                      <circle cx="50" cy="50" r="46" fill="none" stroke={circleRingOuter} strokeWidth="2.4" strokeDasharray="12 5 4 5" opacity={chargingCrystal === 'circle' ? 1 : 0.88} className="stm-sync-svg" />
                      <circle cx="50" cy="50" r="38" fill={circleRingFill} stroke={circleRingInner} strokeWidth="1.1" opacity={chargingCrystal === 'circle' ? 0.95 : 0.65} className="stm-sync-svg" />
                    </>
                  ) : (
                    <>
                      <circle cx="50" cy="50" r="46" fill="none" stroke="#6c2323" strokeWidth="2.1" strokeDasharray="24 16 14 22" opacity="0.62" />
                      <circle cx="50" cy="50" r="38" fill="rgba(40,18,12,0.22)" stroke="#57534e" strokeWidth="1.1" opacity="0.58" />
                      <path d="M88,28 L79,34" stroke="#78716c" strokeWidth="2" />
                      <path d="M12,30 L21,35" stroke="#57534e" strokeWidth="2" />
                    </>
                  )}
                </svg>
              </div>
              {hasCircle ? (
                <motion.div
                  animate={
                    chargingCrystal === 'circle'
                      ? { scale: [1, 1.16, 1.1] }
                      : { scale: 1 }
                  }
                  transition={{ duration: 0.7, ease: 'easeInOut' }}
                  className="relative z-10"
                  style={{ opacity: Math.max(0.45, baseEnergy) }}
                >
                  <CrystalCircleIcon className="w-9 h-9" glow={!dimFlicker && !allStopped} />
                </motion.div>
              ) : (
                <EmptyCrystalSocket
                  shape="circle"
                  dimFlicker={dimFlicker}
                  signalGlitch={signalGlitch}
                  sparkBurst={sparkBurst}
                  seedOffset={1.6}
                />
              )}
            </div>

            {/* SLOT 3 (Bottom): TRIANGULAR CRYSTAL */}
            <div className="relative w-[68px] h-[68px] flex items-center justify-center">
              <div
                ref={slotTriRingRef}
                style={{ transformOrigin: '50% 50%', willChange: outerClockOn && !isOrange ? 'transform' : undefined }}
                className="absolute inset-0 pointer-events-none"
              >
                <svg viewBox="0 0 100 100" className="w-full h-full">
                  {hasTri ? (
                    <>
                      <circle cx="50" cy="50" r="46" fill="none" stroke={triRingOuter} strokeWidth="2.4" strokeDasharray="14 6 6 6" opacity={chargingCrystal === 'tri' ? 1 : 0.88} className="stm-sync-svg" />
                      <circle cx="50" cy="50" r="38" fill={triRingFill} stroke={triRingInner} strokeWidth="1.1" opacity={chargingCrystal === 'tri' ? 0.95 : 0.65} className="stm-sync-svg" />
                    </>
                  ) : (
                    <>
                      <circle cx="50" cy="50" r="46" fill="none" stroke="#6c2323" strokeWidth="2.2" strokeDasharray="34 14 18 22" opacity="0.65" />
                      <circle cx="50" cy="50" r="38" fill="rgba(40,18,12,0.22)" stroke="#57534e" strokeWidth="1.2" opacity="0.60" />
                      <path d="M50,4 L50,15" stroke="#78716c" strokeWidth="2.2" />
                      <path d="M12,72 L22,64" stroke="#78716c" strokeWidth="2.2" />
                      <path d="M88,72 L78,64" stroke="#57534e" strokeWidth="2.2" />
                    </>
                  )}
                </svg>
              </div>
              {hasTri ? (
                <motion.div
                  animate={
                    chargingCrystal === 'tri'
                      ? { scale: [1, 1.15, 1.09] }
                      : { scale: 1 }
                  }
                  transition={{ duration: 0.7, ease: 'easeInOut' }}
                  className="relative z-10"
                  style={{ opacity: Math.max(0.45, baseEnergy) }}
                >
                  <CrystalTriIcon className="w-10 h-10" glow={!dimFlicker && !allStopped} idSuffix={idSuffix} />
                </motion.div>
              ) : (
                <EmptyCrystalSocket
                  shape="tri"
                  dimFlicker={dimFlicker}
                  signalGlitch={signalGlitch}
                  sparkBurst={sparkBurst}
                  seedOffset={3.1}
                />
              )}
            </div>
          </div>

          {/* Heavy Recessed Sci-Fi Industrial Pull-Handle Lever Bay (straight UP <-> DOWN everywhere!) */}
          <div
            onPointerDown={handlePointerDown}
            role={onLeverPull ? 'button' : undefined}
            aria-label={onLeverPull ? 'Pull Time Machine Lever' : undefined}
            className={`stm-sync-box absolute -right-[38px] top-[120px] w-[42px] h-[96px] rounded-r-xl border-2 p-[4px] flex flex-col items-center z-30 ${
              onLeverPull ? 'cursor-pointer pointer-events-auto' : 'pointer-events-none'
            }`}
            style={{
              borderColor: isOrange ? 'rgba(154,91,50,0.52)' : `rgba(${borderRgb}, ${allStopped ? 0.32 : 0.56})`,
              background: isOrange
                ? 'linear-gradient(180deg, #3a2015 0%, #24120b 52%, #180b06 100%)'
                : `linear-gradient(180deg, ${syncCardBg} 0%, ${syncBg} 58%, #07080f 100%)`,
              boxShadow: 'inset 0 2px 8px rgba(0,0,0,0.88), 0 6px 18px rgba(0,0,0,0.72)',
            }}
          >
            {/* Corner armor rivets */}
            <div className="absolute top-[3px] right-[3px] w-[3px] h-[3px] rounded-full bg-white/25" />
            <div className="absolute bottom-[3px] right-[3px] w-[3px] h-[3px] rounded-full bg-white/25" />

            {/* Dark Recessed Vertical Handle Bay */}
            <div
              className="relative w-full h-full rounded-lg border overflow-hidden flex flex-col items-center"
              style={{
                borderColor: isOrange ? 'rgba(124,45,18,0.65)' : `rgba(${borderRgb}, 0.24)`,
                background: 'linear-gradient(180deg, #090707 0%, #16100e 52%, #070505 100%)',
                boxShadow: 'inset 0 3px 10px rgba(0,0,0,0.95)',
              }}
            >
              {/* Subtle vertical recessed guide track down the middle */}
              <div
                className="absolute inset-y-[6px] w-[10px] rounded-full border border-white/10"
                style={{
                  background: isOrange
                    ? 'linear-gradient(180deg, #1f0d07 0%, #0d0503 100%)'
                    : 'linear-gradient(180deg, #0f111c 0%, #05060b 100%)',
                }}
              />

              {/* Subtle etched downward chevron arrows + micro hazard strip inside bay */}
              <svg viewBox="0 0 30 42" className="absolute bottom-[6px] w-[22px] h-[30px] opacity-55 pointer-events-none">
                <path
                  d="M6,10 L15,19 L24,10"
                  fill="none"
                  stroke={isOrange ? '#c27a4c' : syncClock}
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="stm-sync-svg"
                />
                <path
                  d="M6,22 L15,31 L24,22"
                  fill="none"
                  stroke={isOrange ? '#b45309' : syncBorder}
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="stm-sync-svg"
                />
              </svg>

              {/* Recessed Horizontal Cylindrical Pull Bar held by Dual Side End-Collars (slides straight UP <-> DOWN!) */}
              <motion.div
                animate={{ y: leverPulled ? 44 : 0 }}
                transition={{ type: 'spring', stiffness: 250, damping: 21 }}
                style={{ willChange: 'transform' }}
                className="relative z-10 mt-[8px] w-[34px] h-[22px] flex items-center justify-center"
              >
                {/* Left heavy yoke end-collar */}
                <div
                  className="stm-sync-box w-[6px] h-[22px] rounded-sm border shrink-0"
                  style={{
                    borderColor: isOrange ? 'rgba(154,91,50,0.48)' : `rgba(${borderRgb}, 0.42)`,
                    background: isOrange
                      ? 'linear-gradient(180deg, #6e3d24 0%, #2c160d 55%, #160a05 100%)'
                      : `linear-gradient(180deg, rgba(${borderRgb}, 0.34) 0%, #1d202d 55%, #0a0c14 100%)`,
                  }}
                />
                {/* Wide Horizontal Cylindrical Pull Bar with weathered diagonal industrial hazard stripes */}
                <div
                  className="relative flex-1 h-[14px] border-y flex items-center justify-center overflow-hidden"
                  style={{
                    borderColor: isOrange ? 'rgba(217,119,6,0.42)' : `rgba(${borderRgb}, 0.42)`,
                    background: isOrange
                      ? 'repeating-linear-gradient(-52deg, #1b0b06 0px, #1b0b06 4px, #8c4b22 4px, #8c4b22 8px)'
                      : `repeating-linear-gradient(-52deg, #0b0d14 0px, #0b0d14 4px, rgba(${borderRgb}, 0.62) 4px, rgba(${borderRgb}, 0.62) 8px)`,
                    boxShadow: 'inset 0 2px 3px rgba(255,255,255,0.16), inset 0 -3px 5px rgba(0,0,0,0.82), 0 4px 8px rgba(0,0,0,0.85)',
                  }}
                >
                  {/* Tiny dark-red indicator cap sheen along top edge to preserve subtle red accent */}
                  <div
                    className="absolute inset-x-0 top-0 h-[3px] opacity-65"
                    style={{
                      background: 'linear-gradient(90deg, transparent 0%, #7f1d1d 22%, #991b1b 50%, #7f1d1d 78%, transparent 100%)',
                    }}
                  />
                </div>
                {/* Right heavy yoke end-collar */}
                <div
                  className="stm-sync-box w-[6px] h-[22px] rounded-sm border shrink-0"
                  style={{
                    borderColor: isOrange ? 'rgba(154,91,50,0.48)' : `rgba(${borderRgb}, 0.42)`,
                    background: isOrange
                      ? 'linear-gradient(180deg, #6e3d24 0%, #2c160d 55%, #160a05 100%)'
                      : `linear-gradient(180deg, rgba(${borderRgb}, 0.34) 0%, #1d202d 55%, #0a0c14 100%)`,
                  }}
                />
              </motion.div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  // Subtle calm zero-G drift ONLY in backdrop mode (Galaxy owns its own continuous feather-like trajectory!)
  if (isBackdrop) {
    return (
      <div
        style={{ animation: 'stm-float-bkd 16s ease-in-out infinite', willChange: 'transform' }}
        className="flex items-center justify-center pointer-events-none"
      >
        {machineBody}
      </div>
    );
  }

  return machineBody;
}

export default React.memo(SignatureTimeMachine);
