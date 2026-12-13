import React, { useRef, useState, useMemo, useEffect, useLayoutEffect, useCallback, memo } from 'react';
import { motion } from 'framer-motion';
import { cosmicFilaments } from './cosmicFilamentsData';

// ============================================================================
// Pure CSS Keyframes for branch & filament wind breathing (runs on GPU
// compositor thread off the JS main thread — zero Framer Motion ticker load)
// ============================================================================
const LOKI_WIND_CSS = `
@keyframes lokiWindBranch1 {
  0%, 100% { transform: translate3d(12px, -18px, 0) rotate(-1.2deg); }
  50% { transform: translate3d(-12px, 18px, 0) rotate(1.2deg); }
}
@keyframes lokiWindBranch2 {
  0%, 100% { transform: translate3d(8px, 16px, 0) rotate(1.2deg); }
  50% { transform: translate3d(-8px, -16px, 0) rotate(-1.2deg); }
}
@keyframes lokiWindBranch3 {
  0%, 100% { transform: translate3d(-6px, -12px, 0) rotate(-0.8deg); }
  50% { transform: translate3d(6px, 12px, 0) rotate(0.8deg); }
}
@keyframes lokiWindBranch4 {
  0%, 100% { transform: translate3d(-8px, 6px, 0) rotate(-0.5deg); }
  50% { transform: translate3d(8px, -6px, 0) rotate(0.5deg); }
}
@keyframes lokiWindBranch5 {
  0%, 100% { transform: translate3d(8px, 12px, 0) rotate(0.8deg); }
  50% { transform: translate3d(-8px, -12px, 0) rotate(-0.8deg); }
}
@keyframes lokiWindFilamentEven {
  0%, 100% { transform: translate3d(0, 5px, 0); }
  50% { transform: translate3d(0, -5px, 0); }
}
@keyframes lokiWindFilamentOdd {
  0%, 100% { transform: translate3d(0, -5px, 0); }
  50% { transform: translate3d(0, 5px, 0); }
}
`;

const LIFE_EASING = 'cubic-bezier(0.18, 0.8, 0.25, 1)';
const LIFE_DURATION_MS = 16000;

// Pre-parse two SVG path strings with identical token structure into reusable interpolator
function parseMorphPair(pathA, pathB) {
  const tokensA = pathA.match(/[a-df-z]|[-+]?\d*\.?\d+(?:e[-+]?\d+)?/gi);
  const tokensB = pathB.match(/[a-df-z]|[-+]?\d*\.?\d+(?:e[-+]?\d+)?/gi);
  if (!tokensA || !tokensB || tokensA.length !== tokensB.length) {
    return null;
  }
  const len = tokensA.length;
  const staticTokens = [];
  const numPairs = [];
  for (let i = 0; i < len; i++) {
    const nA = parseFloat(tokensA[i]);
    const nB = parseFloat(tokensB[i]);
    if (!isNaN(nA) && !isNaN(nB)) {
      numPairs.push({ idx: i, nA, diff: nB - nA });
    } else {
      staticTokens.push({ idx: i, char: tokensA[i] });
    }
  }
  return { len, staticTokens, numPairs, parts: new Array(len) };
}

function evalMorphPair(parsed, t) {
  const { staticTokens, numPairs, parts } = parsed;
  for (let i = 0; i < staticTokens.length; i++) {
    parts[staticTokens[i].idx] = staticTokens[i].char;
  }
  for (let i = 0; i < numPairs.length; i++) {
    const n = numPairs[i];
    parts[n.idx] = (n.nA + n.diff * t).toFixed(1);
  }
  return parts.join(' ');
}

function getBundlePath(baseD, branchId) {
  const cx = 500;
  const cy = 462;

  if (branchId === 'branch-1') return `M -380 160 Q 200 390, ${cx} ${cy} T 1420 780`;
  if (branchId === 'branch-2') return `M 160 -250 Q 280 180, ${cx} ${cy - 4} T 1350 1150`;
  if (branchId === 'branch-3') return `M -320 980 Q 180 720, ${cx} ${cy + 8} T 1360 -120`;
  if (branchId === 'branch-4') return `M 880 -250 Q 720 190, ${cx} ${cy - 8} T -220 1180`;
  if (branchId === 'branch-5') return `M 1320 1060 Q 780 720, ${cx} ${cy + 4} T -280 -100`;

  if (typeof branchId === 'string' && branchId.startsWith('filament-')) {
    const idx = parseInt(branchId.replace('filament-', ''), 10) || 0;
    const baseTokens = baseD.match(/[a-df-z]|[-+]?\d*\.?\d+(?:e[-+]?\d+)?/gi);
    if (!baseTokens || baseTokens.length < 11) return baseD;
    const startX = baseTokens[1];
    const startY = baseTokens[2];
    const endX = baseTokens[9];
    const endY = baseTokens[10];
    const waistY = (cy + ((idx % 7) - 3) * 2.5).toFixed(1);
    const ctrlX = (parseFloat(startX) + cx) * 0.5;
    return `M ${startX} ${startY} Q ${ctrlX.toFixed(1)} ${waistY}, ${cx} ${waistY} T ${endX} ${endY}`;
  }

  return baseD;
}

// ============================================================================
// Native WAAPI SVG Stroke Animator (Zero Framer Motion JS loop, Zero CSS
// filter thrashing -> Zero blinking / flickering during life power travel)
// ============================================================================
const VenomWaveArm = memo(function VenomWaveArm({ pathD, distance, headLen, strokeScale }) {
  const groupRef = useRef(null);
  const trailRefs = useRef([]);
  const headRefs = useRef([]);

  useLayoutEffect(() => {
    const anims = [];
    const firstTrail = trailRefs.current[0];
    if (!firstTrail) return;

    const len = firstTrail.getTotalLength ? firstTrail.getTotalLength() : distance;
    if (!len || len <= 1) return;

    // 1. Dark awakened living body behind the wave (exact sync with pulse head)
    const trailDash = `${len.toFixed(1)} ${(len + 4).toFixed(1)}`;
    trailRefs.current.forEach((el) => {
      if (!el) return;
      el.style.strokeDasharray = trailDash;
      el.style.strokeDashoffset = `${len}`;
      anims.push(
        el.animate(
          [{ strokeDashoffset: len }, { strokeDashoffset: 0 }],
          { duration: LIFE_DURATION_MS, easing: LIFE_EASING, fill: 'forwards' }
        )
      );
    });

    // 2. Creeping bright green pulse head & electric spark tip
    const headSpecs = [
      headLen + 6,        // soft emerald outer halo
      headLen,            // #008f4c
      headLen - 12,       // #00c853
      headLen * 0.65 + 4, // neon halo
      headLen * 0.65,     // #39ff14
      headLen * 0.4 + 2,  // white halo
      headLen * 0.4,      // #ffffff
    ];

    headRefs.current.forEach((el, idx) => {
      if (!el) return;
      const seg = Math.max(8, headSpecs[idx] ?? headLen);
      el.style.strokeDasharray = `${seg.toFixed(1)} ${(len + seg + 200).toFixed(1)}`;
      el.style.strokeDashoffset = `${seg}`;
      anims.push(
        el.animate(
          [{ strokeDashoffset: seg }, { strokeDashoffset: -(len + 80) }],
          { duration: LIFE_DURATION_MS, easing: LIFE_EASING, fill: 'forwards' }
        )
      );
    });

    return () => {
      anims.forEach((a) => {
        try { a.cancel(); } catch (_) {}
      });
    };
  }, [pathD, distance, headLen]);

  if (distance <= 5) return null;

  return (
    <g ref={groupRef}>
      {/* Awakened dark green living body behind the wave */}
      <path
        ref={(el) => { trailRefs.current[0] = el; }}
        d={pathD}
        fill="none"
        stroke="#01140b"
        strokeWidth={16 * strokeScale}
        strokeLinecap="round"
        opacity={0.42}
      />
      <path
        ref={(el) => { trailRefs.current[1] = el; }}
        d={pathD}
        fill="none"
        stroke="#01140b"
        strokeWidth={13 * strokeScale}
        strokeLinecap="round"
        opacity={0.8}
      />
      <path
        ref={(el) => { trailRefs.current[2] = el; }}
        d={pathD}
        fill="none"
        stroke="#022114"
        strokeWidth={8 * strokeScale}
        strokeLinecap="round"
        opacity={0.85}
      />
      <path
        ref={(el) => { trailRefs.current[3] = el; }}
        d={pathD}
        fill="none"
        stroke="#03301c"
        strokeWidth={5 * strokeScale}
        strokeLinecap="round"
        opacity={0.88}
      />
      <path
        ref={(el) => { trailRefs.current[4] = el; }}
        d={pathD}
        fill="none"
        stroke="#054528"
        strokeWidth={Math.max(0.6, 1.5 * strokeScale)}
        strokeLinecap="round"
        opacity={0.65}
      />

      {/* Crawling living venom head & electric neon spark tip (soft translucent glow strokes instead of per-path CSS filters) */}
      <path
        ref={(el) => { headRefs.current[0] = el; }}
        d={pathD}
        fill="none"
        stroke="#008f4c"
        strokeWidth={17 * strokeScale}
        strokeLinecap="round"
        opacity={0.35}
      />
      <path
        ref={(el) => { headRefs.current[1] = el; }}
        d={pathD}
        fill="none"
        stroke="#008f4c"
        strokeWidth={13 * strokeScale}
        strokeLinecap="round"
        opacity={0.9}
      />
      <path
        ref={(el) => { headRefs.current[2] = el; }}
        d={pathD}
        fill="none"
        stroke="#00c853"
        strokeWidth={8 * strokeScale}
        strokeLinecap="round"
        opacity={0.95}
      />
      <path
        ref={(el) => { headRefs.current[3] = el; }}
        d={pathD}
        fill="none"
        stroke="#39ff14"
        strokeWidth={Math.max(2.4, 7.2 * strokeScale)}
        strokeLinecap="round"
        opacity={0.35}
      />
      <path
        ref={(el) => { headRefs.current[4] = el; }}
        d={pathD}
        fill="none"
        stroke="#39ff14"
        strokeWidth={Math.max(1.2, 3.8 * strokeScale)}
        strokeLinecap="round"
        opacity={1}
      />
      <path
        ref={(el) => { headRefs.current[5] = el; }}
        d={pathD}
        fill="none"
        stroke="#ffffff"
        strokeWidth={Math.max(1.4, 3.4 * strokeScale)}
        strokeLinecap="round"
        opacity={0.38}
      />
      <path
        ref={(el) => { headRefs.current[6] = el; }}
        d={pathD}
        fill="none"
        stroke="#ffffff"
        strokeWidth={Math.max(0.8, 1.8 * strokeScale)}
        strokeLinecap="round"
        opacity={1}
      />
    </g>
  );
});

const LokiLifePowerSpread = memo(function LokiLifePowerSpread({
  branchPathRef,
  tapRatio = 0.5,
  strokeScale = 1.0,
}) {
  const { rightD, rightDist, leftD, leftDist, headLen } = useMemo(() => {
    const pathEl = branchPathRef.current;
    if (!pathEl || !pathEl.getTotalLength) {
      return { rightD: '', rightDist: 0, leftD: '', leftDist: 0, headLen: 120 };
    }
    const totalLen = pathEl.getTotalLength() || 1400;
    const tapLen = totalLen * Math.min(0.95, Math.max(0.05, tapRatio));
    const computedHeadLen = Math.max(90, Math.min(150, totalLen * 0.12));

    const getSubpath = (fromLen, toLen) => {
      const samples = 44;
      let d = '';
      for (let i = 0; i <= samples; i++) {
        const l = fromLen + (i / samples) * (toLen - fromLen);
        const pt = pathEl.getPointAtLength(l);
        d += i === 0 ? `M ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}` : ` L ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
      }
      return d;
    };

    return {
      rightD: getSubpath(tapLen, totalLen),
      rightDist: totalLen - tapLen,
      leftD: getSubpath(tapLen, 0),
      leftDist: tapLen,
      headLen: computedHeadLen,
    };
  }, [branchPathRef, tapRatio]);

  return (
    <g>
      <VenomWaveArm pathD={rightD} distance={rightDist} headLen={headLen} strokeScale={strokeScale} />
      <VenomWaveArm pathD={leftD} distance={leftDist} headLen={headLen} strokeScale={strokeScale} />
    </g>
  );
});

// Isolated memoized filament pulse overlay (animates once cleanly via WAAPI)
const FilamentLifePulse = memo(function FilamentLifePulse({ pathD, width }) {
  const trailRefs = useRef([]);
  const headRefs = useRef([]);

  useLayoutEffect(() => {
    const firstTrail = trailRefs.current[0];
    if (!firstTrail || !firstTrail.getTotalLength) return;
    const len = firstTrail.getTotalLength() || 1400;
    const anims = [];

    const trailDash = `${len.toFixed(1)} ${(len + 4).toFixed(1)}`;
    trailRefs.current.forEach((el) => {
      if (!el) return;
      el.style.strokeDasharray = trailDash;
      el.style.strokeDashoffset = `${len}`;
      anims.push(
        el.animate(
          [{ strokeDashoffset: len }, { strokeDashoffset: 0 }],
          { duration: LIFE_DURATION_MS, easing: LIFE_EASING, fill: 'forwards' }
        )
      );
    });

    const headSpecs = [116, 110, 74, 70, 38, 35];
    headRefs.current.forEach((el, idx) => {
      if (!el) return;
      const seg = headSpecs[idx] ?? 70;
      el.style.strokeDasharray = `${seg} ${(len + seg + 200).toFixed(1)}`;
      el.style.strokeDashoffset = `${seg}`;
      anims.push(
        el.animate(
          [{ strokeDashoffset: seg }, { strokeDashoffset: -(len + 80) }],
          { duration: LIFE_DURATION_MS, easing: LIFE_EASING, fill: 'forwards' }
        )
      );
    });

    return () => {
      anims.forEach((a) => {
        try { a.cancel(); } catch (_) {}
      });
    };
  }, [pathD]);

  return (
    <g>
      <path
        ref={(el) => { trailRefs.current[0] = el; }}
        d={pathD}
        fill="none"
        stroke="#01140b"
        strokeWidth={width * 2.8}
        strokeLinecap="round"
        opacity={0.4}
      />
      <path
        ref={(el) => { trailRefs.current[1] = el; }}
        d={pathD}
        fill="none"
        stroke="#01140b"
        strokeWidth={width * 2.4}
        strokeLinecap="round"
        opacity={0.8}
      />
      <path
        ref={(el) => { trailRefs.current[2] = el; }}
        d={pathD}
        fill="none"
        stroke="#022114"
        strokeWidth={width * 1.6}
        strokeLinecap="round"
        opacity={0.85}
      />
      <path
        ref={(el) => { trailRefs.current[3] = el; }}
        d={pathD}
        fill="none"
        stroke="#03301c"
        strokeWidth={Math.max(0.5, width * 0.95)}
        strokeLinecap="round"
        opacity={0.85}
      />

      {/* Crawling living venom head & spark tip */}
      <path
        ref={(el) => { headRefs.current[0] = el; }}
        d={pathD}
        fill="none"
        stroke="#008f4c"
        strokeWidth={width * 1.8}
        strokeLinecap="round"
        opacity={0.38}
      />
      <path
        ref={(el) => { headRefs.current[1] = el; }}
        d={pathD}
        fill="none"
        stroke="#008f4c"
        strokeWidth={width * 1.3}
        strokeLinecap="round"
        opacity={0.95}
      />
      <path
        ref={(el) => { headRefs.current[2] = el; }}
        d={pathD}
        fill="none"
        stroke="#39FF14"
        strokeWidth={Math.max(1.2, width * 1.4)}
        strokeLinecap="round"
        opacity={0.35}
      />
      <path
        ref={(el) => { headRefs.current[3] = el; }}
        d={pathD}
        fill="none"
        stroke="#39FF14"
        strokeWidth={Math.max(0.6, width * 0.8)}
        strokeLinecap="round"
        opacity={1}
      />
      <path
        ref={(el) => { headRefs.current[4] = el; }}
        d={pathD}
        fill="none"
        stroke="#ffffff"
        strokeWidth={Math.max(0.7, width * 0.85)}
        strokeLinecap="round"
        opacity={0.38}
      />
      <path
        ref={(el) => { headRefs.current[5] = el; }}
        d={pathD}
        fill="none"
        stroke="#ffffff"
        strokeWidth={Math.max(0.35, width * 0.4)}
        strokeLinecap="round"
        opacity={1}
      />
    </g>
  );
});

const CosmicFilamentItem = memo(function CosmicFilamentItem({
  filament,
  index,
  initialD,
  isEnergized,
  registerPath,
}) {
  const animName = index % 2 === 0 ? 'lokiWindFilamentEven' : 'lokiWindFilamentOdd';

  return (
    <g
      style={{
        animation: `${animName} ${filament.windDur}s ease-in-out infinite`,
        willChange: 'transform',
      }}
    >
      <path
        ref={(el) => registerPath(`filament-${index}-0`, el)}
        d={initialD}
        fill="none"
        stroke="#000000"
        strokeWidth={filament.width * 2.0}
        strokeLinecap="round"
        opacity={0.85}
      />
      <path
        ref={(el) => registerPath(`filament-${index}-1`, el)}
        d={initialD}
        fill="none"
        stroke="#050a08"
        strokeWidth={filament.width * 1.4}
        strokeLinecap="round"
      />
      <path
        ref={(el) => registerPath(`filament-${index}-2`, el)}
        d={initialD}
        fill="none"
        stroke="#062d22"
        strokeWidth={Math.max(0.5, filament.width * 0.7)}
        strokeLinecap="round"
        opacity={0.5}
      />

      {isEnergized && (
        <FilamentLifePulse pathD={filament.d} width={filament.width} />
      )}
    </g>
  );
});

const MainBranchItem = memo(function MainBranchItem({
  id,
  baseD,
  glintBaseD,
  initialD,
  initialGlintD,
  origin,
  windAnimName,
  windDuration,
  windDelay,
  strokeScale,
  hitWidth,
  layers,
  isClickable,
  energizedData,
  onEnergize,
  registerPath,
}) {
  const branchPathRef = useRef(null);

  const handlePointerDown = (e) => {
    if (!isClickable) return;
    e.stopPropagation();

    const svg = e.currentTarget.closest('svg');
    let clickX = 500;
    let clickY = 500;
    if (svg) {
      const pt = svg.createSVGPoint();
      pt.x = e.clientX;
      pt.y = e.clientY;
      const svgP = pt.matrixTransform(svg.getScreenCTM().inverse());
      clickX = svgP.x;
      clickY = svgP.y;
    }

    let ratio = 0.5;
    if (branchPathRef.current) {
      const pathEl = branchPathRef.current;
      const totalLen = pathEl.getTotalLength ? pathEl.getTotalLength() : 1400;
      let bestLen = 0;
      let minDistance = Infinity;
      const steps = 50;
      for (let i = 0; i <= steps; i++) {
        const len = (i / steps) * totalLen;
        const p = pathEl.getPointAtLength(len);
        const dist = Math.hypot(p.x - clickX, p.y - clickY);
        if (dist < minDistance) {
          minDistance = dist;
          bestLen = len;
        }
      }
      ratio = bestLen / totalLen;
    }

    if (onEnergize) {
      onEnergize(id, clickX, clickY, ratio);
    }
  };

  return (
    <g
      style={{
        transformOrigin: origin,
        animation: `${windAnimName} ${windDuration}s ease-in-out ${windDelay}s infinite`,
        willChange: 'transform',
      }}
    >
      <g
        onPointerDown={isClickable ? handlePointerDown : undefined}
        className={isClickable ? 'pointer-events-auto cursor-pointer select-none' : 'pointer-events-none select-none'}
      >
        {/* Reference path stays locked to settled baseD for accurate tap & pulse measurement */}
        <path ref={branchPathRef} d={baseD} fill="none" stroke="none" />

        {/* Hit area */}
        <path
          ref={(el) => registerPath(`${id}-hit`, el)}
          d={initialD}
          fill="none"
          stroke="#000000"
          strokeOpacity="0.001"
          strokeWidth={hitWidth}
          strokeLinecap="round"
        />
        {layers.map((layer, idx) => (
          <path
            key={idx}
            ref={(el) => registerPath(`${id}-l${idx}`, el)}
            d={layer.isGlint ? initialGlintD : initialD}
            fill="none"
            stroke={layer.stroke}
            strokeWidth={layer.strokeWidth}
            strokeLinecap="round"
            opacity={layer.opacity}
          />
        ))}

        {energizedData && (
          <LokiLifePowerSpread
            branchPathRef={branchPathRef}
            tapRatio={energizedData.tapRatio ?? 0.5}
            strokeScale={strokeScale}
          />
        )}
      </g>
    </g>
  );
});

// Isolated memoized portal visual so branch/filament state updates never re-render the portal
const SacredPortal = memo(function SacredPortal({
  portalStage,
  portalVoyageStage,
  handlePointerDownGather,
}) {
  return (
    <motion.div
      className="absolute inset-0 flex items-center justify-center pointer-events-none"
      initial={{ opacity: 0 }}
      animate={
        portalVoyageStage === 1
          ? { opacity: 1, scale: 1.15, filter: 'brightness(1.3) contrast(1.2)' }
          : portalVoyageStage === 2
          ? {
              opacity: [1, 1, 0.8, 0],
              scale: [1.15, 3.5, 8.0, 16.0],
              filter: ['brightness(1.3)', 'brightness(1.8)', 'brightness(2.2)', 'brightness(1)'],
            }
          : portalVoyageStage >= 3
          ? { opacity: 0, scale: 25 }
          : portalStage > 0
          ? { opacity: 1, scale: 1 }
          : { opacity: 0, scale: 0.8 }
      }
      transition={
        portalVoyageStage === 1
          ? { duration: 2.0, ease: 'easeOut' }
          : portalVoyageStage === 2
          ? { duration: 2.5, ease: [0.25, 0.1, 0.25, 1] }
          : { duration: 2.0, ease: 'easeOut' }
      }
      style={{ transformOrigin: '50% 50%', willChange: 'transform, opacity' }}
    >
      {/* Layer 1: Slender Cosmic Aurora Halo (Lean vertical ellipse) */}
      <motion.div
        animate={
          portalStage === 2
            ? { opacity: 0.85, scaleY: 1.0, scaleX: 1.0 }
            : { opacity: portalStage === 1 ? 0.25 : 0, scaleY: 0.7, scaleX: 0.2 }
        }
        transition={{ duration: 20.0, ease: [0.16, 1, 0.3, 1] }}
        className="absolute w-[220px] sm:w-[280px] h-[380px] sm:h-[450px] rounded-[50%] pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse at 50% 50%, rgba(0,200,83,0.75) 0%, rgba(0,143,76,0.45) 40%, rgba(0,77,43,0.15) 70%, transparent 90%)',
          filter: 'blur(30px)',
          transform: 'translateZ(0)',
          willChange: 'transform, opacity',
        }}
      />

      {/* Layer 2: Radiant Center Lean Halo Glow */}
      <motion.div
        animate={
          portalStage === 2
            ? { opacity: 0.75, scaleY: 1.0, scaleX: 1.0 }
            : { opacity: portalStage === 1 ? 0.3 : 0, scaleY: 0.6, scaleX: 0.15 }
        }
        transition={{ duration: 20.0, ease: [0.16, 1, 0.3, 1] }}
        className="absolute w-[120px] sm:w-[160px] h-[340px] sm:h-[400px] rounded-[50%] pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse at 50% 50%, rgba(0,255,102,0.7) 0%, rgba(0,200,83,0.4) 45%, rgba(0,107,60,0.15) 75%, transparent 95%)',
          filter: 'blur(22px)',
          transform: 'translateZ(0)',
          willChange: 'transform, opacity',
        }}
      />

      {/* Outer illuminated lean portal slit border */}
      <motion.div
        animate={
          portalStage === 2
            ? { scaleX: 1.0, opacity: 0.95 }
            : { scaleX: 0.03, opacity: portalStage === 1 ? 0.75 : 0 }
        }
        transition={{ duration: 20.0, ease: [0.16, 1, 0.3, 1] }}
        className="absolute h-[320px] sm:h-[380px] w-[70px] sm:w-[95px] pointer-events-none rounded-[50%]"
        style={{
          transformOrigin: '50% 50%',
          background:
            'radial-gradient(ellipse at 50% 50%, rgba(185,255,208,0.75) 0%, rgba(124,255,178,0.45) 35%, rgba(0,200,83,0.2) 65%, transparent 85%)',
          filter: 'blur(12px)',
          willChange: 'transform, opacity',
        }}
      />

      {/* Inner Slender Spacetime Void Tear */}
      <motion.div
        animate={
          portalStage === 2
            ? { scaleX: 1.0, opacity: 1 }
            : { scaleX: 0.02, opacity: portalStage === 1 ? 0.85 : 0 }
        }
        transition={{ duration: 20.0, ease: [0.16, 1, 0.3, 1] }}
        onPointerDown={portalStage >= 2 ? handlePointerDownGather : undefined}
        className={`absolute h-[290px] sm:h-[350px] w-[50px] sm:w-[65px] rounded-[50%] ${
          portalStage >= 2 && portalVoyageStage === 0 ? 'pointer-events-auto cursor-pointer z-30' : 'pointer-events-none'
        }`}
        style={{
          transformOrigin: '50% 50%',
          background: 'radial-gradient(ellipse at 50% 50%, #002213 0%, #004225 50%, #0B1F16 85%, transparent 100%)',
          borderLeft: '2.5px solid #B9FFD0',
          borderRight: '2.5px solid #7CFFB2',
          borderTop: '2px solid #00FF66',
          borderBottom: '2px solid #00C853',
          boxShadow: '0 0 20px #7CFFB2, 0 0 45px #00FF66, 0 0 70px #00C853, inset 0 0 20px rgba(0,0,0,0.95)',
          filter: 'url(#lokiOrganicRiftEdge)',
          willChange: 'transform, opacity',
        }}
      />

      {/* Center Point of Origin Light Star */}
      <motion.div
        animate={
          portalStage > 0
            ? { scale: [0.95, 1.1, 0.95], opacity: [0.65, 0.9, 0.65] }
            : { scale: 0, opacity: 0 }
        }
        transition={
          portalStage > 0
            ? { duration: 5.0, repeat: Infinity, ease: 'easeInOut' }
            : { duration: 2.5, ease: 'easeOut' }
        }
        className="absolute w-5 h-5 rounded-full bg-[#ffffff] blur-[3px] shadow-[0_0_20px_#ffffff,0_0_35px_#B9FFD0,0_0_55px_#00FF66] pointer-events-none"
        style={{ willChange: 'transform, opacity' }}
      />

      {/* Slender White-Mint Core Aperture Spine (animates scaleX instead of width to avoid layout reflow) */}
      <motion.div
        animate={
          portalVoyageStage >= 2
            ? { opacity: 0, scaleX: 0 }
            : portalStage === 2
            ? { scaleX: 1, opacity: 0.9 }
            : { scaleX: portalStage === 1 ? 0.22 : 0, opacity: portalStage === 1 ? 0.75 : 0 }
        }
        transition={{ duration: portalVoyageStage >= 2 ? 0.4 : 20.0, ease: [0.16, 1, 0.3, 1] }}
        className="absolute w-[7px] h-[270px] sm:h-[330px] pointer-events-none rounded-[50%]"
        style={{
          transformOrigin: '50% 50%',
          background:
            'linear-gradient(180deg, transparent 0%, rgba(185,255,208,0.85) 15%, rgba(255,255,255,0.95) 50%, rgba(124,255,178,0.85) 85%, transparent 100%)',
          boxShadow: '0 0 15px rgba(255,255,255,0.8), 0 0 30px #B9FFD0, 0 0 50px #00FF66',
          filter: 'url(#lokiOrganicRiftEdge) blur(0.8px)',
          willChange: 'transform, opacity',
        }}
      />
    </motion.div>
  );
});

const MAIN_BRANCH_CONFIGS = [
  {
    id: 'branch-4',
    baseD: 'M 880 -250 Q 660 220, 480 520 T -220 1180',
    glintBaseD: 'M 880 -249 Q 660 219, 480 519 T -220 1179',
    origin: '500px 520px',
    strokeScale: 0.42,
    windAnimName: 'lokiWindBranch4',
    windDuration: 28,
    windDelay: 0.5,
    hitWidth: 160,
    layers: [
      { stroke: '#000000', strokeWidth: 8.0, opacity: 0.8 },
      { stroke: '#050a08', strokeWidth: 5.0 },
      { stroke: '#062d22', strokeWidth: 2.5, opacity: 0.45, isGlint: true },
    ],
  },
  {
    id: 'branch-3',
    baseD: 'M -320 980 Q 260 740, 580 510 T 1360 -120',
    glintBaseD: 'M -320 979 Q 260 739, 580 509 T 1360 -121',
    origin: '500px 720px',
    strokeScale: 0.58,
    windAnimName: 'lokiWindBranch3',
    windDuration: 25,
    windDelay: 2,
    hitWidth: 160,
    layers: [
      { stroke: '#000000', strokeWidth: 9.0, opacity: 0.85 },
      { stroke: '#050a08', strokeWidth: 5.5 },
      { stroke: '#062d22', strokeWidth: 2.8, opacity: 0.48, isGlint: true },
    ],
  },
  {
    id: 'branch-5',
    baseD: 'M 1320 1060 Q 780 720, 460 450 T -280 -100',
    glintBaseD: 'M 1320 1059 Q 780 719, 460 449 T -280 -101',
    origin: '500px 540px',
    strokeScale: 0.75,
    windAnimName: 'lokiWindBranch5',
    windDuration: 22,
    windDelay: 2.5,
    hitWidth: 160,
    layers: [
      { stroke: '#000000', strokeWidth: 11.0, opacity: 0.9 },
      { stroke: '#050a08', strokeWidth: 7.0 },
      { stroke: '#062d22', strokeWidth: 3.2, opacity: 0.52, isGlint: true },
    ],
  },
  {
    id: 'branch-2',
    baseD: 'M 160 -250 Q 380 210, 560 490 T 1350 1150',
    glintBaseD: 'M 160 -249 Q 380 209, 560 489 T 1350 1149',
    origin: '500px 160px',
    strokeScale: 0.88,
    windAnimName: 'lokiWindBranch2',
    windDuration: 24,
    windDelay: 1,
    hitWidth: 160,
    layers: [
      { stroke: '#000000', strokeWidth: 13.0, opacity: 0.92 },
      { stroke: '#050a08', strokeWidth: 8.0 },
      { stroke: '#062d22', strokeWidth: 3.6, opacity: 0.55, isGlint: true },
    ],
  },
  {
    id: 'branch-1',
    baseD: 'M -380 260 Q 180 490, 540 430 T 1420 540',
    glintBaseD: 'M -380 259 Q 180 489, 540 429 T 1420 539',
    origin: '500px 440px',
    strokeScale: 1.0,
    windAnimName: 'lokiWindBranch1',
    windDuration: 22,
    windDelay: 0,
    hitWidth: 140,
    layers: [
      { stroke: '#000000', strokeWidth: 16, opacity: 0.8 },
      { stroke: '#000000', strokeWidth: 13, opacity: 0.95 },
      { stroke: '#050a08', strokeWidth: 8.5 },
      { stroke: '#062d22', strokeWidth: 3.5, opacity: 0.55, isGlint: true },
    ],
  },
];

export default function LokiTimelinePortal({ crackStage = 5 }) {
  const [energizedBranches, setEnergizedBranches] = useState({});
  const [replayKey, setReplayKey] = useState(0);
  const [loomExplodePhase, setLoomExplodePhase] = useState(() => (crackStage >= 5 ? 1 : 0));
  const [portalStage, setPortalStage] = useState(0);
  const [gripPoint, setGripPoint] = useState(null);
  const [isGatheringHand, setIsGatheringHand] = useState(false);
  const [portalVoyageStage, setPortalVoyageStage] = useState(0);

  // Refs for zero-re-render unbundling & clean timer management
  const energizedRef = useRef({});
  const cascadeTriggeredRef = useRef(false);
  const timeoutsRef = useRef([]);
  const pathDomMapRef = useRef({});

  const clearAllTimeouts = useCallback(() => {
    timeoutsRef.current.forEach((id) => clearTimeout(id));
    timeoutsRef.current = [];
  }, []);

  const scheduleTimeout = useCallback((fn, delay) => {
    const id = setTimeout(fn, delay);
    timeoutsRef.current.push(id);
    return id;
  }, []);

  useEffect(() => {
    return () => clearAllTimeouts();
  }, [clearAllTimeouts]);

  // Precompute bundle paths & morph pairs ONCE
  const morphDescriptors = useMemo(() => {
    const map = {};
    MAIN_BRANCH_CONFIGS.forEach((b) => {
      const bundleD = getBundlePath(b.baseD, b.id);
      const mainPair = parseMorphPair(bundleD, b.baseD);
      const glintPair = parseMorphPair(bundleD, b.glintBaseD);
      map[`${b.id}-hit`] = { bundleD, baseD: b.baseD, pair: mainPair };
      b.layers.forEach((layer, idx) => {
        map[`${b.id}-l${idx}`] = {
          bundleD,
          baseD: layer.isGlint ? b.glintBaseD : b.baseD,
          pair: layer.isGlint ? glintPair : mainPair,
        };
      });
    });
    cosmicFilaments.forEach((f, i) => {
      const bundleD = getBundlePath(f.d, `filament-${i}`);
      const pair = parseMorphPair(bundleD, f.d);
      for (let k = 0; k < 3; k++) {
        map[`filament-${i}-${k}`] = { bundleD, baseD: f.d, pair };
      }
    });
    return map;
  }, []);

  const registerPath = useCallback((key, el) => {
    if (el) {
      pathDomMapRef.current[key] = el;
    } else {
      delete pathDomMapRef.current[key];
    }
  }, []);

  // Unbundle morph animation: updates SVG `d` directly via DOM refs at 60fps with 0 React re-renders
  useEffect(() => {
    if (crackStage >= 5) {
      setLoomExplodePhase(1);
      let startTime = null;
      let animFrameId = null;
      const duration = 7000;
      const entries = Object.entries(morphDescriptors);

      const applyProgress = (t) => {
        for (let i = 0; i < entries.length; i++) {
          const [key, desc] = entries[i];
          const el = pathDomMapRef.current[key];
          if (!el) continue;
          if (t <= 0) {
            el.setAttribute('d', desc.bundleD);
          } else if (t >= 1 || !desc.pair) {
            el.setAttribute('d', desc.baseD);
          } else {
            el.setAttribute('d', evalMorphPair(desc.pair, t));
          }
        }
      };

      applyProgress(0);

      const step = (timestamp) => {
        if (!startTime) startTime = timestamp;
        const elapsed = timestamp - startTime;
        const rawProgress = Math.min(1, elapsed / duration);
        const eased = 1 - Math.pow(1 - rawProgress, 2.5);
        applyProgress(eased);

        if (rawProgress < 1) {
          animFrameId = requestAnimationFrame(step);
        } else {
          applyProgress(1);
          setLoomExplodePhase(2);
        }
      };

      animFrameId = requestAnimationFrame(step);

      return () => {
        if (animFrameId) cancelAnimationFrame(animFrameId);
      };
    } else {
      setLoomExplodePhase(0);
      Object.entries(morphDescriptors).forEach(([key, desc]) => {
        const el = pathDomMapRef.current[key];
        if (el) el.setAttribute('d', desc.bundleD);
      });
    }
  }, [crackStage, replayKey, morphDescriptors]);

  // Dev Shortcut: Shift + R to replay/reset portal scene cleanly
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.shiftKey && (e.key === 'R' || e.key === 'r')) {
        e.preventDefault();
        clearAllTimeouts();
        energizedRef.current = {};
        cascadeTriggeredRef.current = false;
        setEnergizedBranches({});
        setPortalStage(0);
        setGripPoint(null);
        setIsGatheringHand(false);
        setPortalVoyageStage(0);
        setLoomExplodePhase(1);
        setReplayKey((k) => k + 1);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [clearAllTimeouts]);

  // Pure event handler — NO setTimeout or setState inside state updaters
  const handleBranchEnergize = useCallback(
    (id, clickX, clickY, tapRatio = 0.5) => {
      if (loomExplodePhase < 2) return;
      if (energizedRef.current[id]?.active) return;

      const nextEnergized = {
        ...energizedRef.current,
        [id]: {
          active: true,
          x: clickX,
          y: clickY,
          tapRatio,
          timestamp: Date.now(),
        },
      };
      energizedRef.current = nextEnergized;
      setEnergizedBranches(nextEnergized);

      const allMainBranchIds = ['branch-1', 'branch-2', 'branch-3', 'branch-4', 'branch-5'];
      const tappedCount = allMainBranchIds.filter((bId) => nextEnergized[bId]?.active).length;

      if (tappedCount >= 3 && !cascadeTriggeredRef.current) {
        cascadeTriggeredRef.current = true;

        const untappedMainBranches = allMainBranchIds.filter((bId) => !nextEnergized[bId]?.active);
        const filamentOrder = [22, 4, 9, 15, 3, 5, 2, 14, 0, 24, 21, 16, 17, 18, 23, 7, 12, 25, 1, 10, 19, 13, 20, 11, 8, 26, 6];
        const allRemaining = [...untappedMainBranches, ...filamentOrder.map((idx) => `filament-${idx}`)];

        let cumulativeDelay = 1200;
        let i = 0;

        while (i < allRemaining.length) {
          const clusterSize = i + 1 < allRemaining.length && i % 3 !== 1 ? 2 : 1;
          const currentCluster = allRemaining.slice(i, i + clusterSize);

          currentCluster.forEach((branchKey, subIdx) => {
            const microOffset = subIdx * 100;
            const fireTime = cumulativeDelay + microOffset;
            const ratio = (i + subIdx) % 2 === 0 ? 0.02 : 0.98;

            scheduleTimeout(() => {
              if (energizedRef.current[branchKey]?.active) return;
              const updated = {
                ...energizedRef.current,
                [branchKey]: {
                  active: true,
                  tapRatio: ratio,
                  timestamp: Date.now(),
                },
              };
              energizedRef.current = updated;
              setEnergizedBranches(updated);
            }, fireTime);
          });

          i += clusterSize;
          const nextGap = 850 + ((i * 277) % 550);
          cumulativeDelay += nextGap;
        }

        // Stage 1: Hairline spacetime tear appears gently midway
        scheduleTimeout(() => {
          setPortalStage(1);
        }, cumulativeDelay * 0.5);

        // Stage 2: Spacetime portal organically opens wide after timelines finish spreading
        scheduleTimeout(() => {
          setPortalStage(2);
        }, cumulativeDelay + 2200);
      }
    },
    [loomExplodePhase, scheduleTimeout]
  );

  const getSvgCoordinates = useCallback((e) => {
    const svg = e.currentTarget.closest('svg') || document.querySelector('svg#loki-timeline-svg');
    if (!svg) return { x: 500, y: 500 };
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const svgP = pt.matrixTransform(svg.getScreenCTM().inverse());
    return { x: svgP.x, y: svgP.y };
  }, []);

  const handlePointerDownGather = useCallback(
    (e) => {
      if (portalStage < 2 || portalVoyageStage > 0) return;
      const coords = getSvgCoordinates(e);
      setGripPoint(coords);
      setIsGatheringHand(true);
      setPortalVoyageStage(1);

      scheduleTimeout(() => setPortalVoyageStage(2), 2000);
      scheduleTimeout(() => setPortalVoyageStage(3), 4500);
      scheduleTimeout(() => setPortalVoyageStage(4), 8000);
      scheduleTimeout(() => setPortalVoyageStage(5), 8400);
    },
    [portalStage, portalVoyageStage, getSvgCoordinates, scheduleTimeout]
  );

  const handlePointerMoveGather = useCallback(
    (e) => {
      if (!isGatheringHand || portalVoyageStage >= 5) return;
      setGripPoint(getSvgCoordinates(e));
    },
    [isGatheringHand, portalVoyageStage, getSvgCoordinates]
  );

  const handlePointerUpGather = useCallback(() => {
    setIsGatheringHand(false);
  }, []);

  const isBundled = crackStage < 5 && loomExplodePhase === 0;
  const foregroundBranch = MAIN_BRANCH_CONFIGS[4]; // branch-1
  const backgroundBranches = MAIN_BRANCH_CONFIGS.slice(0, 4);

  return (
    <div key={replayKey} className={`fixed inset-0 flex items-center justify-center pointer-events-none overflow-hidden ${crackStage >= 5 ? 'z-[80]' : 'z-[10]'}`}>
      <style>{LOKI_WIND_CSS}</style>

      {/* 0. Full Page Darkness Background */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: crackStage >= 5 ? 1 : 0 }}
        transition={{ duration: 1.5 }}
        className="absolute inset-0 bg-[#000403]"
        style={{ willChange: 'opacity' }}
      />

      {/* STEP 1: THE TEMPORAL LOOM EXPLOSION: 7.0-SECOND COHESIVE COSMIC LIGHT */}
      {loomExplodePhase === 1 && (
        <motion.div
          key="loom-explosion-aurora"
          className="absolute inset-0 pointer-events-none overflow-hidden z-0"
          initial={{ opacity: 1 }}
          animate={{ opacity: [1, 1, 0.9, 0] }}
          transition={{ duration: 7.0, times: [0, 0.1, 0.88, 1], ease: 'linear' }}
          style={{ willChange: 'opacity', transform: 'translateZ(0)' }}
        >
          <motion.div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse at 50% 46%, rgba(16, 185, 129, 0.85) 0%, rgba(5, 150, 105, 0.65) 30%, rgba(6, 78, 59, 0.5) 60%, rgba(0, 4, 3, 0.95) 90%)',
              filter: 'brightness(1.2) contrast(1.15)',
              willChange: 'opacity',
              transform: 'translateZ(0)',
            }}
            animate={{ opacity: [1, 1, 0.85, 0] }}
            transition={{ duration: 7.0, times: [0, 0.1, 0.88, 1], ease: 'easeOut' }}
          />

          <motion.div
            className="absolute top-[10%] -left-[10%] w-[650px] h-[650px] rounded-full"
            style={{
              background:
                'radial-gradient(circle at 50% 50%, rgba(255, 204, 102, 0.7) 0%, rgba(52, 211, 153, 0.4) 45%, transparent 75%)',
              filter: 'blur(50px)',
              mixBlendMode: 'screen',
              willChange: 'transform, opacity',
              transform: 'translateZ(0)',
            }}
            animate={{ scale: [0.9, 1.3, 1.6], opacity: [1, 1, 0.7, 0] }}
            transition={{ duration: 7.0, times: [0, 0.15, 0.85, 1], ease: 'easeOut' }}
          />

          <motion.div
            className="absolute top-[15%] -right-[10%] w-[650px] h-[650px] rounded-full"
            style={{
              background:
                'radial-gradient(circle at 50% 50%, rgba(102, 255, 255, 0.65) 0%, rgba(16, 185, 129, 0.45) 50%, transparent 80%)',
              filter: 'blur(50px)',
              mixBlendMode: 'screen',
              willChange: 'transform, opacity',
              transform: 'translateZ(0)',
            }}
            animate={{ scale: [0.9, 1.3, 1.6], opacity: [1, 1, 0.7, 0] }}
            transition={{ duration: 7.0, times: [0, 0.15, 0.85, 1], ease: 'easeOut' }}
          />

          <motion.div
            className="absolute inset-0 flex items-center justify-center pointer-events-none"
            style={{ transform: 'translateY(-4%)' }}
          >
            <motion.div
              className="w-[800px] h-[800px] rounded-full"
              style={{
                background:
                  'radial-gradient(circle at 50% 50%, rgba(255,255,255,0.7) 0%, rgba(167,243,208,0.55) 25%, rgba(16,185,129,0.35) 50%, transparent 75%)',
                filter: 'blur(45px)',
                mixBlendMode: 'screen',
                willChange: 'transform, opacity',
                transform: 'translateZ(0)',
              }}
              animate={{ scale: [0.4, 1.4, 2.2], opacity: [0.9, 0.7, 0.35, 0] }}
              transition={{ duration: 7.0, times: [0, 0.12, 0.75, 1], ease: 'easeOut' }}
            />
          </motion.div>
        </motion.div>
      )}

      {/* Organic Distortion Filter for the irregular jagged portal border */}
      <svg className="absolute w-0 h-0 pointer-events-none">
        <defs>
          <filter id="lokiOrganicRiftEdge" x="-30%" y="-30%" width="160%" height="160%">
            <feTurbulence type="fractalNoise" baseFrequency="0.012 0.03" numOctaves="2" result="noise" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="32" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </defs>
      </svg>

      {/* 2. DISTANT DEEP SPACE BACKGROUND: THE SACRED PORTAL (THE LOOM) */}
      <SacredPortal
        portalStage={portalStage}
        portalVoyageStage={portalVoyageStage}
        handlePointerDownGather={handlePointerDownGather}
      />

      {/* 3. MULTIVERSE TIMELINE BRANCHES: UNIFIED PERSPECTIVE DEPTH STACK */}
      <svg
        id="loki-timeline-svg"
        viewBox="0 0 1000 1000"
        preserveAspectRatio="none"
        onPointerDown={portalVoyageStage > 0 ? handlePointerDownGather : undefined}
        onPointerMove={portalVoyageStage > 0 ? handlePointerMoveGather : undefined}
        onPointerUp={portalVoyageStage > 0 ? handlePointerUpGather : undefined}
        onPointerLeave={portalVoyageStage > 0 ? handlePointerUpGather : undefined}
        className="absolute inset-0 w-full h-full overflow-visible z-10 select-none pointer-events-none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <g
          style={{
            opacity: loomExplodePhase === 0 ? 0.95 : 1,
            transition: 'opacity 1.2s ease-out',
            transformOrigin: portalVoyageStage > 0 ? `${gripPoint?.x || 500}px ${gripPoint?.y || 500}px` : '500px 462px',
          }}
        >
          {/* MULTIVERSE TAPESTRY FILAMENTS */}
          <g style={{ opacity: 1, pointerEvents: 'none' }}>
            {cosmicFilaments.map((f, i) => {
              const filamentId = `filament-${i}`;
              const initialD = isBundled ? getBundlePath(f.d, filamentId) : f.d;
              return (
                <CosmicFilamentItem
                  key={filamentId}
                  filament={f}
                  index={i}
                  initialD={initialD}
                  isEnergized={!!energizedBranches[filamentId]?.active}
                  registerPath={registerPath}
                />
              );
            })}
          </g>

          {/* DEPTH LAYERS 5 -> 2: Branch 4, Branch 3, Branch 5, Branch 2 */}
          <g style={{ opacity: 1, pointerEvents: loomExplodePhase >= 2 ? 'auto' : 'none' }}>
            {backgroundBranches.map((b) => {
              const initialD = isBundled ? getBundlePath(b.baseD, b.id) : b.baseD;
              return (
                <MainBranchItem
                  key={b.id}
                  id={b.id}
                  baseD={b.baseD}
                  glintBaseD={b.glintBaseD}
                  initialD={initialD}
                  initialGlintD={isBundled ? initialD : b.glintBaseD}
                  origin={b.origin}
                  windAnimName={b.windAnimName}
                  windDuration={b.windDuration}
                  windDelay={b.windDelay}
                  strokeScale={b.strokeScale}
                  hitWidth={b.hitWidth}
                  layers={b.layers}
                  isClickable={loomExplodePhase >= 2 && !energizedBranches[b.id]?.active}
                  energizedData={energizedBranches[b.id]}
                  onEnergize={handleBranchEnergize}
                  registerPath={registerPath}
                />
              );
            })}
          </g>

          {/* DEPTH LAYER 1: FOREFRONT MAIN TIMELINE (Branch 1) */}
          <MainBranchItem
            id={foregroundBranch.id}
            baseD={foregroundBranch.baseD}
            glintBaseD={foregroundBranch.glintBaseD}
            initialD={isBundled ? getBundlePath(foregroundBranch.baseD, foregroundBranch.id) : foregroundBranch.baseD}
            initialGlintD={
              isBundled
                ? getBundlePath(foregroundBranch.baseD, foregroundBranch.id)
                : foregroundBranch.glintBaseD
            }
            origin={foregroundBranch.origin}
            windAnimName={foregroundBranch.windAnimName}
            windDuration={foregroundBranch.windDuration}
            windDelay={foregroundBranch.windDelay}
            strokeScale={foregroundBranch.strokeScale}
            hitWidth={foregroundBranch.hitWidth}
            layers={foregroundBranch.layers}
            isClickable={loomExplodePhase >= 2 && !energizedBranches[foregroundBranch.id]?.active}
            energizedData={energizedBranches[foregroundBranch.id]}
            onEnergize={handleBranchEnergize}
            registerPath={registerPath}
          />
        </g>
      </svg>

      {/* 4. TRAVELING INSIDE THE PORTAL: HEIMDALL / BIFROST MULTIVERSE WARP */}
      {portalVoyageStage >= 3 && portalVoyageStage < 5 && (
        <motion.div
          className="absolute inset-0 pointer-events-none flex items-center justify-center overflow-hidden z-20"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
        >
          <div className="absolute inset-0 bg-[#000403]" />

          <motion.div
            className="absolute w-[1100px] h-[1100px] rounded-full"
            style={{
              background:
                'radial-gradient(circle at 50% 50%, rgba(0,255,102,0.18) 0%, rgba(0,77,43,0.3) 35%, rgba(0,26,14,0.65) 65%, transparent 85%)',
              filter: 'blur(45px)',
            }}
            animate={{ rotate: [0, 180, 360], scale: [0.8, 1.4, 2.2] }}
            transition={{
              rotate: { duration: 6.0, repeat: Infinity, ease: 'linear' },
              scale: { duration: 3.8, ease: 'easeInOut' },
            }}
          />

          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            {[...Array(40)].map((_, i) => {
              const angle = (i / 40) * Math.PI * 2;
              const radius = 60 + (i % 6) * 70;
              const startX = Math.cos(angle) * (radius * 0.2);
              const startY = Math.sin(angle) * (radius * 0.2);
              const endX = Math.cos(angle) * (radius * 3.5);
              const endY = Math.sin(angle) * (radius * 3.5);
              const size = (i % 3) + 1.5;
              const isGreen = i % 3 === 0;

              return (
                <motion.div
                  key={`star-${i}`}
                  className="absolute rounded-full"
                  style={{
                    width: `${size}px`,
                    height: `${size * 3}px`,
                    backgroundColor: isGreen ? '#B9FFD0' : '#ffffff',
                    boxShadow: isGreen ? '0 0 6px #00FF66' : '0 0 4px #ffffff',
                    left: '50%',
                    top: '50%',
                  }}
                  animate={{
                    x: [startX, endX],
                    y: [startY, endY],
                    scale: [0.2, 2.8],
                    opacity: [0, 1, 0],
                  }}
                  transition={{
                    duration: 1.2 + (i % 4) * 0.25,
                    repeat: Infinity,
                    delay: (i % 8) * 0.12,
                    ease: 'easeIn',
                  }}
                />
              );
            })}
          </div>

          {[
            { angle: 30, dist: 280, color: 'rgba(0, 255, 102, 0.4)', size: 240, dur: 2.8 },
            { angle: 140, dist: 340, color: 'rgba(57, 255, 20, 0.35)', size: 300, dur: 3.2 },
            { angle: 230, dist: 290, color: 'rgba(185, 255, 208, 0.3)', size: 220, dur: 3.5 },
            { angle: 310, dist: 350, color: 'rgba(0, 200, 83, 0.4)', size: 260, dur: 3.0 },
          ].map((gal, idx) => {
            const rad = (gal.angle * Math.PI) / 180;
            const x1 = Math.cos(rad) * (gal.dist * 0.2);
            const y1 = Math.sin(rad) * (gal.dist * 0.2);
            const x2 = Math.cos(rad) * gal.dist;
            const y2 = Math.sin(rad) * gal.dist;

            return (
              <motion.div
                key={`gal-${idx}`}
                className="absolute rounded-full pointer-events-none"
                style={{
                  width: gal.size,
                  height: gal.size * 0.55,
                  transform: `rotate(${gal.angle}deg)`,
                  background: `radial-gradient(ellipse at 50% 50%, ${gal.color} 0%, rgba(0,77,43,0.2) 45%, transparent 75%)`,
                  filter: 'blur(25px)',
                }}
                animate={{
                  x: [x1, x2],
                  y: [y1, y2],
                  scale: [0.3, 2.2],
                  opacity: [0, 0.85, 0],
                }}
                transition={{
                  duration: gal.dur,
                  ease: 'easeIn',
                  repeat: Infinity,
                  delay: idx * 0.4,
                }}
              />
            );
          })}

          <div className="absolute inset-0 flex items-center justify-center">
            {[...Array(20)].map((_, i) => (
              <motion.div
                key={`ray-${i}`}
                className="absolute w-[2px] bg-gradient-to-t from-transparent via-[#00FF66] to-[#ffffff] rounded-full"
                style={{
                  height: '130vh',
                  transform: `rotate(${i * 18}deg)`,
                  transformOrigin: '50% 50%',
                  filter: 'blur(0.6px)',
                }}
                animate={{
                  scaleY: [0.1, 1.8, 2.8],
                  opacity: [0.1, 0.9, 0.15],
                }}
                transition={{
                  duration: 0.9,
                  repeat: Infinity,
                  delay: (i % 5) * 0.12,
                  ease: 'easeInOut',
                }}
              />
            ))}
          </div>

          <motion.div
            className="absolute w-16 h-16 rounded-full bg-[#ffffff] blur-[12px] shadow-[0_0_60px_#B9FFD0,0_0_120px_#00FF66,0_0_200px_#008F4C]"
            animate={{ scale: [0.6, 2.2, 7.5] }}
            transition={{ duration: 3.7, ease: 'easeIn' }}
          />
        </motion.div>
      )}
    </div>
  );
}
