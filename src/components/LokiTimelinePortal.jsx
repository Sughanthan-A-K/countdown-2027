import React, { useRef, useState, useMemo, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { cosmicFilaments } from './cosmicFilamentsData';

/**
 * LokiLifePowerSpread
 *
 * Symmetrical bi-directional organic venom life pulse spreading outward from user tap point:
 * - Uses normalized pathLength="1000" + pure CSS compositor keyframes (zero Framer Motion JS overhead)
 * - Uses layered halo strokes instead of expensive per-path CSS blur/drop-shadow filters
 */
const LokiLifePowerSpread = React.memo(function LokiLifePowerSpread({
  branchPathRef,
  tapRatio = 0.5,
  isEnergized,
  strokeScale = 1.0
}) {
  const pathEl = isEnergized ? branchPathRef.current : null;
  const totalLen = pathEl && pathEl.getTotalLength ? pathEl.getTotalLength() : 1400;
  const tapLen = totalLen * Math.min(0.95, Math.max(0.05, tapRatio));
  const headLen = Math.max(90, Math.min(150, totalLen * 0.12));

  const rightDist = totalLen - tapLen;
  const leftDist = tapLen;

  const { rightD, leftD } = useMemo(() => {
    if (!pathEl || !pathEl.getPointAtLength) {
      return { rightD: '', leftD: '' };
    }
    const buildSubpath = (fromLen, toLen) => {
      const samples = 32;
      let d = '';
      for (let i = 0; i <= samples; i++) {
        const l = fromLen + (i / samples) * (toLen - fromLen);
        const pt = pathEl.getPointAtLength(l);
        d += i === 0 ? `M ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}` : ` L ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
      }
      return d;
    };
    return {
      rightD: rightDist > 5 ? buildSubpath(tapLen, totalLen) : '',
      leftD: leftDist > 5 ? buildSubpath(tapLen, 0) : ''
    };
  }, [pathEl, tapLen, totalLen, rightDist, leftDist]);

  if (!isEnergized || !pathEl) return null;

  const renderVenomPulseFull = (pathD, distance, key) => {
    if (!pathD || distance <= 5) return null;

    // Normalized dash lengths on pathLength="1000" so pulses never wrap/blink or cut early
    const normHead = Math.min(240, Math.max(55, (headLen / Math.max(100, distance)) * 1000));
    const normHeadMid = Math.max(45, normHead * 0.88);
    const normSpark = Math.max(32, normHead * 0.65);
    const normCore = Math.max(18, normHead * 0.4);

    return (
      <g key={key}>
        {/* 1. Awakened living body trail */}
        <path
          d={pathD}
          pathLength="1000"
          fill="none"
          stroke="#01140b"
          strokeWidth={14 * strokeScale}
          strokeLinecap="round"
          className="loki-trail-anim"
          opacity={0.55}
        />
        <path
          d={pathD}
          pathLength="1000"
          fill="none"
          stroke="#022114"
          strokeWidth={8 * strokeScale}
          strokeLinecap="round"
          className="loki-trail-anim"
          opacity={0.85}
        />
        <path
          d={pathD}
          pathLength="1000"
          fill="none"
          stroke="#03301c"
          strokeWidth={5 * strokeScale}
          strokeLinecap="round"
          className="loki-trail-anim"
          opacity={0.88}
        />
        <path
          d={pathD}
          pathLength="1000"
          fill="none"
          stroke="#054528"
          strokeWidth={Math.max(0.6, 1.5 * strokeScale)}
          strokeLinecap="round"
          className="loki-trail-anim"
          opacity={0.65}
        />

        {/* 2. Crawling Living Venom Head (soft outer halo + crisp core, zero blur filter) */}
        <path
          d={pathD}
          pathLength="1000"
          fill="none"
          stroke="#008f4c"
          strokeWidth={14 * strokeScale}
          strokeLinecap="round"
          strokeDasharray={`${normHead.toFixed(1)} 1200`}
          className="loki-head-anim"
          style={{ '--dash-start': `${normHead.toFixed(1)}`, '--dash-end': '-1040', opacity: 0.45 }}
        />
        <path
          d={pathD}
          pathLength="1000"
          fill="none"
          stroke="#00c853"
          strokeWidth={8 * strokeScale}
          strokeLinecap="round"
          strokeDasharray={`${normHeadMid.toFixed(1)} 1200`}
          className="loki-head-anim"
          style={{ '--dash-start': `${normHeadMid.toFixed(1)}`, '--dash-end': '-1040', opacity: 0.92 }}
        />

        {/* 3. Electric neon spark & white filament at creeping tip (halo + core) */}
        <path
          d={pathD}
          pathLength="1000"
          fill="none"
          stroke="#39ff14"
          strokeWidth={Math.max(2.2, 6.2 * strokeScale)}
          strokeLinecap="round"
          strokeDasharray={`${normSpark.toFixed(1)} 1200`}
          className="loki-head-anim"
          style={{ '--dash-start': `${normSpark.toFixed(1)}`, '--dash-end': '-1040', opacity: 0.35 }}
        />
        <path
          d={pathD}
          pathLength="1000"
          fill="none"
          stroke="#39ff14"
          strokeWidth={Math.max(1.2, 3.8 * strokeScale)}
          strokeLinecap="round"
          strokeDasharray={`${normSpark.toFixed(1)} 1200`}
          className="loki-head-anim"
          style={{ '--dash-start': `${normSpark.toFixed(1)}`, '--dash-end': '-1040', opacity: 1 }}
        />
        <path
          d={pathD}
          pathLength="1000"
          fill="none"
          stroke="#ffffff"
          strokeWidth={Math.max(0.8, 1.8 * strokeScale)}
          strokeLinecap="round"
          strokeDasharray={`${normCore.toFixed(1)} 1200`}
          className="loki-head-anim"
          style={{ '--dash-start': `${normCore.toFixed(1)}`, '--dash-end': '-1040', opacity: 1 }}
        />
      </g>
    );
  };

  return (
    <g>
      {renderVenomPulseFull(rightD, rightDist, 'pulse-right')}
      {renderVenomPulseFull(leftD, leftDist, 'pulse-left')}
    </g>
  );
});

const DraggableBranch = React.memo(function DraggableBranch({
  id,
  origin = '500px 300px',
  windConfig,
  pathData,
  onEnergize,
  energizedData,
  isClickable = false,
  strokeScale = 1.0,
  layers,
  registerRef
}) {
  const branchPathRef = useRef(null);
  const hitRef = useRef(null);
  const shadowRef = useRef(null);
  const bodyRef = useRef(null);
  const innerRef = useRef(null);
  const glintRef = useRef(null);
  const [tapRatio, setTapRatio] = useState(0.5);

  useEffect(() => {
    if (registerRef) {
      registerRef(id, [branchPathRef.current, hitRef.current, shadowRef.current, bodyRef.current, innerRef.current, glintRef.current]);
      return () => registerRef(id, null);
    }
  }, [id, registerRef]);

  useEffect(() => {
    if (energizedData?.tapRatio !== undefined) {
      setTapRatio(energizedData.tapRatio);
    }
  }, [energizedData?.tapRatio]);

  const handlePointerDown = useCallback((e) => {
    if (!isClickable) return;
    e.stopPropagation();

    const svg = e.currentTarget.closest('svg');
    let clickX = 500;
    let clickY = 500;
    if (svg) {
      const pt = svg.createSVGPoint();
      pt.x = e.clientX;
      pt.y = e.clientY;
      const ctm = svg.getScreenCTM();
      if (ctm) {
        const svgP = pt.matrixTransform(ctm.inverse());
        clickX = svgP.x;
        clickY = svgP.y;
      }
    }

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
      setTapRatio(bestLen / totalLen);
    }

    if (onEnergize) {
      onEnergize(id, clickX, clickY);
    }
  }, [isClickable, onEnergize, id]);

  const windStyle = useMemo(() => ({
    transformOrigin: origin,
    '--wx-a': `${windConfig.x[0]}px`,
    '--wx-b': `${windConfig.x[1]}px`,
    '--wy-a': `${windConfig.y[0]}px`,
    '--wy-b': `${windConfig.y[1]}px`,
    '--wr-a': `${windConfig.rotate[0]}deg`,
    '--wr-b': `${windConfig.rotate[1]}deg`,
    '--wd': `${windConfig.duration}s`,
    '--wdelay': `${windConfig.delay || 0}s`
  }), [origin, windConfig]);

  return (
    <g className="loki-wind-sway" style={windStyle}>
      <g
        onPointerDown={isClickable ? handlePointerDown : undefined}
        className={isClickable ? 'pointer-events-auto cursor-pointer select-none' : 'pointer-events-none select-none'}
      >
        <path ref={branchPathRef} d={pathData} fill="none" stroke="none" />

        {/* Invisible extra-wide hit-area stroke */}
        <path
          ref={hitRef}
          d={pathData}
          fill="none"
          stroke="#000000"
          strokeOpacity="0.001"
          strokeWidth={layers.hitWidth}
          strokeLinecap="round"
        />
        {layers.ambientWidth && (
          <path
            ref={shadowRef}
            d={pathData}
            fill="none"
            stroke="#000000"
            strokeWidth={layers.ambientWidth}
            strokeLinecap="round"
            opacity={layers.ambientOpacity}
          />
        )}
        <path
          ref={bodyRef}
          d={pathData}
          fill="none"
          stroke="#000000"
          strokeWidth={layers.bodyWidth}
          strokeLinecap="round"
          opacity={layers.bodyOpacity}
        />
        <path
          ref={innerRef}
          d={pathData}
          fill="none"
          stroke="#050a08"
          strokeWidth={layers.innerWidth}
          strokeLinecap="round"
        />
        <path
          ref={glintRef}
          d={pathData}
          transform="translate(0, -1)"
          fill="none"
          stroke="#062d22"
          strokeWidth={layers.glintWidth}
          strokeLinecap="round"
          opacity={layers.glintOpacity}
        />

        {energizedData && (
          <LokiLifePowerSpread
            branchPathRef={branchPathRef}
            tapRatio={tapRatio}
            isEnergized={true}
            strokeScale={strokeScale}
          />
        )}
      </g>
    </g>
  );
});

const FilamentItem = React.memo(function FilamentItem({
  f,
  index,
  initialD,
  isEnergized,
  registerRef
}) {
  const p1Ref = useRef(null);
  const p2Ref = useRef(null);
  const p3Ref = useRef(null);

  useEffect(() => {
    registerRef(`filament-${index}`, [p1Ref.current, p2Ref.current, p3Ref.current]);
    return () => registerRef(`filament-${index}`, null);
  }, [index, registerRef]);

  const windStyle = useMemo(() => ({
    '--wx-a': '0px',
    '--wx-b': '0px',
    '--wy-a': `${index % 2 === 0 ? 5 : -5}px`,
    '--wy-b': `${index % 2 === 0 ? -5 : 5}px`,
    '--wr-a': '0deg',
    '--wr-b': '0deg',
    '--wd': `${f.windDur}s`,
    '--wdelay': '0s'
  }), [index, f.windDur]);

  return (
    <g className="loki-wind-sway" style={windStyle}>
      <path
        ref={p1Ref}
        d={initialD}
        fill="none"
        stroke="#000000"
        strokeWidth={f.width * 2.0}
        strokeLinecap="round"
        opacity={0.85}
      />
      <path
        ref={p2Ref}
        d={initialD}
        fill="none"
        stroke="#050a08"
        strokeWidth={f.width * 1.4}
        strokeLinecap="round"
      />
      <path
        ref={p3Ref}
        d={initialD}
        fill="none"
        stroke="#062d22"
        strokeWidth={Math.max(0.5, f.width * 0.7)}
        strokeLinecap="round"
        opacity={0.5}
      />

      {isEnergized && (
        <g>
          <path
            d={initialD}
            pathLength="1000"
            fill="none"
            stroke="#01140b"
            strokeWidth={f.width * 2.5}
            strokeLinecap="round"
            className="loki-trail-anim"
            opacity={0.55}
          />
          <path
            d={initialD}
            pathLength="1000"
            fill="none"
            stroke="#022114"
            strokeWidth={f.width * 1.6}
            strokeLinecap="round"
            className="loki-trail-anim"
            opacity={0.85}
          />
          <path
            d={initialD}
            pathLength="1000"
            fill="none"
            stroke="#03301c"
            strokeWidth={Math.max(0.5, f.width * 0.95)}
            strokeLinecap="round"
            className="loki-trail-anim"
            opacity={0.85}
          />

          {/* Crawling living venom head (normalized pathLength="1000": never wraps or blinks) */}
          <path
            d={initialD}
            pathLength="1000"
            fill="none"
            stroke="#008f4c"
            strokeWidth={f.width * 1.8}
            strokeLinecap="round"
            strokeDasharray="70 1200"
            className="loki-head-anim"
            style={{ '--dash-start': '70', '--dash-end': '-1040', opacity: 0.45 }}
          />
          <path
            d={initialD}
            pathLength="1000"
            fill="none"
            stroke="#00c853"
            strokeWidth={f.width * 1.2}
            strokeLinecap="round"
            strokeDasharray="62 1200"
            className="loki-head-anim"
            style={{ '--dash-start': '62', '--dash-end': '-1040', opacity: 0.92 }}
          />

          {/* Electric spark tip (halo + core + white filament, zero filter overhead) */}
          <path
            d={initialD}
            pathLength="1000"
            fill="none"
            stroke="#39FF14"
            strokeWidth={Math.max(1.2, f.width * 1.4)}
            strokeLinecap="round"
            strokeDasharray="45 1200"
            className="loki-head-anim"
            style={{ '--dash-start': '45', '--dash-end': '-1040', opacity: 0.35 }}
          />
          <path
            d={initialD}
            pathLength="1000"
            fill="none"
            stroke="#39FF14"
            strokeWidth={Math.max(0.6, f.width * 0.8)}
            strokeLinecap="round"
            strokeDasharray="45 1200"
            className="loki-head-anim"
            style={{ '--dash-start': '45', '--dash-end': '-1040', opacity: 1 }}
          />
          <path
            d={initialD}
            pathLength="1000"
            fill="none"
            stroke="#ffffff"
            strokeWidth={Math.max(0.35, f.width * 0.4)}
            strokeLinecap="round"
            strokeDasharray="24 1200"
            className="loki-head-anim"
            style={{ '--dash-start': '24', '--dash-end': '-1040', opacity: 1 }}
          />
        </g>
      )}
    </g>
  );
});

/**
 * LokiTimelinePortal
 * 
 * Exact 1:1 match with user's reference image:
 * - Screen completely flooded with ethereal, atmospheric emerald aurora glow and reflections.
 * - Central vertical opening is an organic, irregular portal rift with rugged, frayed, torn cloud-like borders
 *   (exactly like the rift in the Loki Season 2 finale screenshot where the loom fabric tears open).
 * - A distant celestial cosmic void visible inside the rift with a soft focal light origin.
 * - Organic dark timeline branches/vines rendered with pure, ultra-smooth SVG curves, perfectly continuous
 *   and naturally swaying via soft rotational/translational transforms without any broken or kinked kinks.
 */
const MAIN_BRANCH_BASE_PATHS = {
  'branch-1': 'M -380 260 Q 180 490, 540 430 T 1420 540',
  'branch-2': 'M 160 -250 Q 380 210, 560 490 T 1350 1150',
  'branch-3': 'M -320 980 Q 260 740, 580 510 T 1360 -120',
  'branch-4': 'M 880 -250 Q 660 220, 480 520 T -220 1180',
  'branch-5': 'M 1320 1060 Q 780 720, 460 450 T -280 -100'
};

const BRANCH_WIND_CONFIGS = {
  'branch-1': { y: [-18, 18], x: [12, -12], rotate: [-1.2, 1.2], duration: 22, delay: 0 },
  'branch-2': { y: [16, -16], x: [8, -8], rotate: [1.2, -1.2], duration: 24, delay: 1 },
  'branch-3': { y: [-12, 12], x: [-6, 6], rotate: [-0.8, 0.8], duration: 25, delay: 2 },
  'branch-4': { x: [-8, 8], y: [6, -6], rotate: [-0.5, 0.5], duration: 28, delay: 0.5 },
  'branch-5': { y: [12, -12], x: [8, -8], rotate: [0.8, -0.8], duration: 22, delay: 2.5 }
};

const BRANCH_LAYER_SPECS = {
  'branch-1': { hitWidth: 140, ambientWidth: 16, ambientOpacity: 0.8, bodyWidth: 13, bodyOpacity: 0.95, innerWidth: 8.5, glintWidth: 3.5, glintOpacity: 0.55 },
  'branch-2': { hitWidth: 160, bodyWidth: 13.0, bodyOpacity: 0.92, innerWidth: 8.0, glintWidth: 3.6, glintOpacity: 0.55 },
  'branch-3': { hitWidth: 160, bodyWidth: 9.0, bodyOpacity: 0.85, innerWidth: 5.5, glintWidth: 2.8, glintOpacity: 0.48 },
  'branch-4': { hitWidth: 160, bodyWidth: 8.0, bodyOpacity: 0.8, innerWidth: 5.0, glintWidth: 2.5, glintOpacity: 0.45 },
  'branch-5': { hitWidth: 160, bodyWidth: 11.0, bodyOpacity: 0.9, innerWidth: 7.0, glintWidth: 3.2, glintOpacity: 0.52 }
};

function parseMorphPair(pathA, pathB) {
  const tokensA = pathA.match(/[a-df-z]|[-+]?\d*\.?\d+(?:e[-+]?\d+)?/gi);
  const tokensB = pathB.match(/[a-df-z]|[-+]?\d*\.?\d+(?:e[-+]?\d+)?/gi);
  if (!tokensA || !tokensB || tokensA.length !== tokensB.length) return null;

  const staticTokens = [];
  const numPairs = [];
  for (let i = 0; i < tokensA.length; i++) {
    const numA = parseFloat(tokensA[i]);
    const numB = parseFloat(tokensB[i]);
    if (!isNaN(numA) && !isNaN(numB)) {
      numPairs.push({ idx: i, nA: numA, diff: numB - numA });
    } else {
      staticTokens.push({ idx: i, char: tokensA[i] });
    }
  }
  return { len: tokensA.length, staticTokens, numPairs };
}

function evalMorphPair(parsed, t) {
  const parts = new Array(parsed.len);
  for (let i = 0; i < parsed.staticTokens.length; i++) {
    const s = parsed.staticTokens[i];
    parts[s.idx] = s.char;
  }
  for (let i = 0; i < parsed.numPairs.length; i++) {
    const n = parsed.numPairs[i];
    parts[n.idx] = (n.nA + n.diff * t).toFixed(1);
  }
  return parts.join(' ');
}

export default function LokiTimelinePortal({ crackStage = 5 }) {
  const [energizedBranches, setEnergizedBranches] = useState({});
  const [replayKey, setReplayKey] = useState(0);
  const [loomExplodePhase, setLoomExplodePhase] = useState(() => (crackStage >= 5 ? 1 : 0));

  const timersRef = useRef([]);
  const cascadeStartedRef = useRef(false);
  const domPathRefs = useRef({});

  const clearAllTimers = useCallback(() => {
    timersRef.current.forEach(id => clearTimeout(id));
    timersRef.current = [];
  }, []);

  const scheduleTimeout = useCallback((fn, delay) => {
    const id = setTimeout(fn, delay);
    timersRef.current.push(id);
    return id;
  }, []);

  const registerBranchDomPaths = useCallback((key, els) => {
    if (els) {
      domPathRefs.current[key] = els.filter(Boolean);
    } else {
      delete domPathRefs.current[key];
    }
  }, []);

  // Precompute all morph descriptors once so 7s rAF unbundle does ZERO allocations / React renders
  const morphDescriptors = useMemo(() => {
    const cx = 500;
    const cy = 462;
    const getBundle = (baseD, branchId) => {
      if (branchId === 'branch-1') return `M -380 160 Q 200 390, ${cx} ${cy} T 1420 780`;
      if (branchId === 'branch-2') return `M 160 -250 Q 280 180, ${cx} ${cy - 4} T 1350 1150`;
      if (branchId === 'branch-3') return `M -320 980 Q 180 720, ${cx} ${cy + 8} T 1360 -120`;
      if (branchId === 'branch-4') return `M 880 -250 Q 720 190, ${cx} ${cy - 8} T -220 1180`;
      if (branchId === 'branch-5') return `M 1320 1060 Q 780 720, ${cx} ${cy + 4} T -280 -100`;
      if (branchId.startsWith('filament-')) {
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
    };

    const map = {};
    Object.keys(MAIN_BRANCH_BASE_PATHS).forEach(bId => {
      const baseD = MAIN_BRANCH_BASE_PATHS[bId];
      const bundleD = getBundle(baseD, bId);
      map[bId] = { bundleD, baseD, parsed: parseMorphPair(bundleD, baseD) };
    });
    cosmicFilaments.forEach((f, idx) => {
      const fId = `filament-${idx}`;
      const bundleD = getBundle(f.d, fId);
      map[fId] = { bundleD, baseD: f.d, parsed: parseMorphPair(bundleD, f.d) };
    });
    return map;
  }, []);

  useEffect(() => {
    if (crackStage >= 5) {
      setLoomExplodePhase(1);
      let startTime = null;
      let animFrameId = null;
      const duration = 7000;

      const step = (timestamp) => {
        if (!startTime) startTime = timestamp;
        const elapsed = timestamp - startTime;
        const rawProgress = Math.min(1, elapsed / duration);
        const eased = 1 - Math.pow(1 - rawProgress, 2.5);

        // Mutate SVG `d` directly on DOM nodes for 60fps with ZERO React re-renders
        const refs = domPathRefs.current;
        for (const key in refs) {
          const desc = morphDescriptors[key];
          const els = refs[key];
          if (!desc || !els || els.length === 0) continue;
          const nextD = rawProgress >= 1
            ? desc.baseD
            : (desc.parsed ? evalMorphPair(desc.parsed, eased) : (eased < 0.5 ? desc.bundleD : desc.baseD));
          for (let i = 0; i < els.length; i++) {
            els[i].setAttribute('d', nextD);
          }
        }

        if (rawProgress < 1) {
          animFrameId = requestAnimationFrame(step);
        } else {
          setLoomExplodePhase(2);
        }
      };

      animFrameId = requestAnimationFrame(step);
      return () => {
        if (animFrameId) cancelAnimationFrame(animFrameId);
      };
    } else {
      clearAllTimers();
      cascadeStartedRef.current = false;
      setLoomExplodePhase(0);
    }
  }, [crackStage, replayKey, morphDescriptors, clearAllTimers]);

  useEffect(() => () => clearAllTimers(), [clearAllTimers]);

  // Portal opening stage: 0 = hidden, 1 = thin hairline vertical crack, 2 = slowly opening organic portal
  const [portalStage, setPortalStage] = useState(0);

  // Convergence Grip Point: Where all branches get held together by Loki's hand on 2nd tap after portal opened
  const [gripPoint, setGripPoint] = useState(null);
  const [isGatheringHand, setIsGatheringHand] = useState(false);

  const [portalVoyageStage, setPortalVoyageStage] = useState(0);

  // Dev Shortcut: Press "Shift + R" to replay/reset portal scene instantly without tapping 3 times!
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.shiftKey && (e.key === 'R' || e.key === 'r')) {
        e.preventDefault();
        clearAllTimers();
        cascadeStartedRef.current = false;
        setEnergizedBranches({});
        setPortalStage(0);
        setGripPoint(null);
        setIsGatheringHand(false);
        setPortalVoyageStage(0);
        setLoomExplodePhase(1);
        setReplayKey(k => k + 1);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [clearAllTimers]);

  const handleBranchEnergize = useCallback((id, clickX, clickY) => {
    if (loomExplodePhase < 2) return;

    setEnergizedBranches(prev => {
      if (prev[id]?.active) return prev;

      const updated = {
        ...prev,
        [id]: {
          active: true,
          x: clickX,
          y: clickY,
          timestamp: Date.now()
        }
      };

      const allMainBranchIds = ['branch-1', 'branch-2', 'branch-3', 'branch-4', 'branch-5'];
      const tappedCount = allMainBranchIds.filter(bId => updated[bId]?.active).length;

      if (tappedCount >= 3 && !cascadeStartedRef.current) {
        cascadeStartedRef.current = true;
        const untapptMainBranches = allMainBranchIds.filter(bId => !updated[bId]?.active);
        const filamentOrder = [22, 4, 9, 15, 3, 5, 2, 14, 0, 24, 21, 16, 17, 18, 23, 7, 12, 25, 1, 10, 19, 13, 20, 11, 8, 26, 6];
        const allRemaining = [...untapptMainBranches, ...filamentOrder.map(idx => `filament-${idx}`)];
        let cumulativeDelay = 1200;

        let i = 0;
        while (i < allRemaining.length) {
          const clusterSize = (i + 1 < allRemaining.length && (i % 3 !== 1)) ? 2 : 1;
          const currentCluster = allRemaining.slice(i, i + clusterSize);

          currentCluster.forEach((branchKey, subIdx) => {
            const microOffset = subIdx * 100;
            const fireTime = cumulativeDelay + microOffset;
            const ratio = (i + subIdx) % 2 === 0 ? 0.02 : 0.98;

            scheduleTimeout(() => {
              setEnergizedBranches(fPrev => (
                fPrev[branchKey]?.active
                  ? fPrev
                  : {
                      ...fPrev,
                      [branchKey]: {
                        active: true,
                        tapRatio: ratio,
                        timestamp: Date.now()
                      }
                    }
              ));
            }, fireTime);
          });

          i += clusterSize;
          const nextGap = 850 + ((i * 277) % 550);
          cumulativeDelay += nextGap;
        }

        scheduleTimeout(() => {
          setPortalStage(1);
        }, cumulativeDelay * 0.5);

        scheduleTimeout(() => {
          setPortalStage(2);
        }, cumulativeDelay + 2200);
      }

      return updated;
    });
  }, [loomExplodePhase, scheduleTimeout]);

  // 2nd Interaction: When portal has opened (portalStage >= 2), user simply taps / holds anywhere!
  // User hold panni irukkumbothu:
  // 1. Initial 2 to 3 seconds: Portal angaye distant space-la irukkum.
  //    All branches nambha kaiya நோக்கி power-ah tension-oda izhukkappadum (gathering branches in hand).
  // 2. Apdiye branches-ah nambha izhuthukitte irukkum pothu, nambha portal-kulla enter aaguroam!
  //    Portal zoom-aagaama, nambha camera space-la portal kitta travel aagi pora perspective depth.
  // 3. Deep Heimdall / Bifrost wormhole voyage (~3.5s): Multiverse cosmic dust, swirling space nebula,
  //    timeline rays. User hold panna branch bunch continue aagi ulla travel aagudhu!
  // 4. Climax: Sudden blinding destination flash cuts to Pitch Black!
  const getSvgCoordinates = (e) => {
    const svg = e.currentTarget.closest('svg') || document.querySelector('svg#loki-timeline-svg');
    if (!svg) return { x: 500, y: 500 };
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const svgP = pt.matrixTransform(svg.getScreenCTM().inverse());
    return { x: svgP.x, y: svgP.y };
  };

  const handlePointerDownGather = (e) => {
    if (portalStage < 2 || portalVoyageStage > 0) return;
    const coords = getSvgCoordinates(e);
    setGripPoint(coords);
    setIsGatheringHand(true);

    // Phase 1 (0s -> 2.0s): Hold branches, gather into hand, portal in place
    setPortalVoyageStage(1);

    // Phase 2 (2.0s -> 4.5s): REAL PORTAL PASS-THROUGH! We approach and fly through the jagged portal opening!
    setTimeout(() => {
      setPortalVoyageStage(2);
    }, 2000);

    // Phase 3 (4.5s -> 8.0s): Inside the deep Heimdall multiverse warp wormhole!
    setTimeout(() => {
      setPortalVoyageStage(3);
    }, 4500);

    // Phase 4 (8.0s -> 8.4s): Destination arrival blinding white flash!
    setTimeout(() => {
      setPortalVoyageStage(4);
    }, 8000);

    // Phase 5 (8.4s): Sudden dramatic CUT TO PITCH BLACK SCREEN!
    setTimeout(() => {
      setPortalVoyageStage(5);
    }, 8400);
  };

  const handlePointerMoveGather = (e) => {
    if (!isGatheringHand || portalVoyageStage >= 5) return;
    const coords = getSvgCoordinates(e);
    setGripPoint(coords);
  };

  const handlePointerUpGather = () => {
    setIsGatheringHand(false);
  };

  // Resolve initial/settled path for branches & filaments (rAF directly mutates DOM during loomExplodePhase === 1)
  const resolveBranchPath = (baseD, branchId) => {
    if (crackStage < 5 && loomExplodePhase === 0) {
      return morphDescriptors[branchId]?.bundleD || baseD;
    }
    if (loomExplodePhase === 1) {
      return morphDescriptors[branchId]?.bundleD || baseD;
    }
    return baseD;
  };

  return (
    <div key={replayKey} className={`fixed inset-0 flex items-center justify-center pointer-events-none overflow-hidden ${crackStage >= 5 ? 'z-[80]' : 'z-[10]'}`}>
      {/* 0. Full Page Darkness Background (Transparent during Tap 3 so card remains visible, fades to black on stage 5 explosion) */}
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: crackStage >= 5 ? 1 : 0 }}
        transition={{ duration: 1.5 }}
        className="absolute inset-0 bg-[#000403]"
      />

      {/* ========================================================================= */}
      {/* STEP 1: THE TEMPORAL LOOM EXPLOSION: 7.0-SECOND COHESIVE COSMIC LIGHT     */}
      {/* Naturally generated from the card's emerald-mint explosion core,           */}
      {/* physics-based expansion, smooth particle diffusion across 7.0 seconds!     */}
      {/* ========================================================================= */}
      {loomExplodePhase === 1 && (
        <motion.div
          key="loom-explosion-aurora"
          className="absolute inset-0 pointer-events-none overflow-hidden z-0"
          initial={{ opacity: 1 }}
          animate={{ opacity: [1, 1, 0.9, 0] }}
          transition={{ duration: 7.0, times: [0, 0.1, 0.88, 1], ease: "linear" }}
          style={{ willChange: 'opacity' }}
        >
          {/* 1. Cohesive Celestial Atmosphere: Baked luminance into radial gradient (zero filter cost) */}
          <motion.div
            className="absolute inset-0"
            style={{
              background: 'radial-gradient(ellipse at 50% 46%, rgba(52, 211, 153, 0.92) 0%, rgba(16, 185, 129, 0.68) 30%, rgba(6, 78, 59, 0.52) 60%, rgba(0, 4, 3, 0.95) 90%)',
              willChange: 'opacity'
            }}
            animate={{ opacity: [1, 1, 0.85, 0] }}
            transition={{ duration: 7.0, times: [0, 0.1, 0.88, 1], ease: "easeOut" }}
          />

          {/* 2. Natural Loom Flare (Leftward expansion corona - soft radial gradient, zero scaled blur-50px) */}
          <motion.div
            className="absolute top-[10%] -left-[10%] w-[700px] h-[700px] rounded-full"
            style={{
              background: 'radial-gradient(circle at 50% 50%, rgba(255, 204, 102, 0.62) 0%, rgba(52, 211, 153, 0.32) 40%, rgba(16, 185, 129, 0.08) 65%, transparent 82%)',
              mixBlendMode: 'screen',
              transform: 'translateZ(0)',
              willChange: 'transform, opacity'
            }}
            animate={{ scale: [0.9, 1.3, 1.6], opacity: [1, 1, 0.7, 0] }}
            transition={{ duration: 7.0, times: [0, 0.15, 0.85, 1], ease: "easeOut" }}
          />

          {/* 3. Cyan-Mint Multiverse Discharge (Rightward expansion corona) */}
          <motion.div
            className="absolute top-[15%] -right-[10%] w-[700px] h-[700px] rounded-full"
            style={{
              background: 'radial-gradient(circle at 50% 50%, rgba(102, 255, 255, 0.58) 0%, rgba(16, 185, 129, 0.35) 45%, rgba(6, 78, 59, 0.1) 70%, transparent 85%)',
              mixBlendMode: 'screen',
              transform: 'translateZ(0)',
              willChange: 'transform, opacity'
            }}
            animate={{ scale: [0.9, 1.3, 1.6], opacity: [1, 1, 0.7, 0] }}
            transition={{ duration: 7.0, times: [0, 0.15, 0.85, 1], ease: "easeOut" }}
          />

          {/* 4. Center Radiant Loom Core Flash (Anchored at Card Epicenter 50% 46%) */}
          <motion.div
            className="absolute inset-0 flex items-center justify-center pointer-events-none"
            style={{ transform: "translateY(-4%)" }}
          >
            <motion.div
              className="w-[850px] h-[850px] rounded-full"
              style={{
                background: 'radial-gradient(circle at 50% 50%, rgba(255,255,255,0.68) 0%, rgba(167,243,208,0.48) 25%, rgba(16,185,129,0.28) 50%, transparent 78%)',
                mixBlendMode: 'screen',
                transform: 'translateZ(0)',
                willChange: 'transform, opacity'
              }}
              animate={{ scale: [0.4, 1.4, 2.2], opacity: [0.9, 0.7, 0.35, 0] }}
              transition={{ duration: 7.0, times: [0, 0.12, 0.75, 1], ease: "easeOut" }}
            />
          </motion.div>
        </motion.div>
      )}

      {/* SVG Organic Distortion Filter for the irregular jagged portal border */}
      <svg className="absolute w-0 h-0 pointer-events-none">
        <defs>
          <filter id="lokiOrganicRiftEdge" x="-30%" y="-30%" width="160%" height="160%">
            <feTurbulence type="fractalNoise" baseFrequency="0.012 0.03" numOctaves="2" result="noise" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="32" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </defs>
      </svg>

      {/* ========================================================================= */}
      {/* 2. DISTANT DEEP SPACE BACKGROUND: THE SACRED PORTAL (THE LOOM)
          - Exactly Centered Portal (LEAN, SLENDER, SLEEK shape - NO bulky/fat look)
          - Intro opens ultra-slowly across 20.0 seconds!
          - Mystical slender vertical spacetime tear aperture.
          - On 2nd Tap (portalVoyageStage === 1): Portal gently brightens in place.
          - Phase 2 (portalVoyageStage === 2): DRAMATIC 2.5-SECOND PORTAL PASS-THROUGH!
            The camera flies directly towards the glowing portal mouth, expanding past camera
            so user clearly sees and feels entering through the jagged rift aperture!
      */}
      <motion.div
        className="absolute inset-0 flex items-center justify-center pointer-events-none"
        initial={{ opacity: 0 }}
        animate={
          portalVoyageStage === 1
            ? { opacity: 1, scale: 1.15 }
            : portalVoyageStage === 2
            ? { opacity: [1, 1, 0.8, 0], scale: [1.15, 3.5, 8.0, 16.0] }
            : portalVoyageStage >= 3
            ? { opacity: 0, scale: 25 }
            : portalStage > 0
            ? { opacity: 1, scale: 1 }
            : { opacity: 0, scale: 0.8 }
        }
        transition={
          portalVoyageStage === 1
            ? { duration: 2.0, ease: "easeOut" }
            : portalVoyageStage === 2
            ? { duration: 2.5, ease: [0.25, 0.1, 0.25, 1] }
            : { duration: 2.0, ease: "easeOut" }
        }
        style={{ transformOrigin: "50% 50%", willChange: 'transform, opacity' }}
      >
        {/* Layer 1: Slender Cosmic Aurora Halo (Lean vertical ellipse) */}
        <motion.div
          animate={portalStage === 2 ? {
            opacity: 0.85,
            scaleY: 1.0,
            scaleX: 1.0
          } : {
            opacity: portalStage === 1 ? 0.25 : 0,
            scaleY: 0.7,
            scaleX: 0.2
          }}
          transition={{ duration: 20.0, ease: [0.16, 1, 0.3, 1] }}
          className="absolute w-[260px] sm:w-[320px] h-[420px] sm:h-[490px] rounded-[50%] pointer-events-none"
          style={{
            background: 'radial-gradient(ellipse at 50% 50%, rgba(0,200,83,0.68) 0%, rgba(0,143,76,0.38) 38%, rgba(0,77,43,0.12) 66%, transparent 88%)',
            willChange: 'transform, opacity'
          }}
        />

        {/* Layer 2: Radiant Center Lean Halo Glow */}
        <motion.div
          animate={portalStage === 2 ? {
            opacity: 0.75,
            scaleY: 1.0,
            scaleX: 1.0
          } : {
            opacity: portalStage === 1 ? 0.3 : 0,
            scaleY: 0.6,
            scaleX: 0.15
          }}
          transition={{ duration: 20.0, ease: [0.16, 1, 0.3, 1] }}
          className="absolute w-[150px] sm:w-[190px] h-[360px] sm:h-[430px] rounded-[50%] pointer-events-none"
          style={{
            background: 'radial-gradient(ellipse at 50% 50%, rgba(0,255,102,0.65) 0%, rgba(0,200,83,0.35) 45%, rgba(0,107,60,0.12) 72%, transparent 92%)',
            willChange: 'transform, opacity'
          }}
        />

        {/* Outer illuminated lean portal slit border - 20s ultra-slow opening */}
        <motion.div
          animate={portalStage === 2 ? {
            scaleX: 1.0,
            opacity: 0.95
          } : {
            scaleX: 0.03,
            opacity: portalStage === 1 ? 0.75 : 0
          }}
          transition={{ duration: 20.0, ease: [0.16, 1, 0.3, 1] }}
          className="absolute h-[330px] sm:h-[395px] w-[85px] sm:w-[110px] pointer-events-none rounded-[50%]"
          style={{
            transformOrigin: "50% 50%",
            background: 'radial-gradient(ellipse at 50% 50%, rgba(185,255,208,0.7) 0%, rgba(124,255,178,0.4) 36%, rgba(0,200,83,0.16) 65%, transparent 86%)',
            willChange: 'transform, opacity'
          }}
        />

        {/* Inner Slender Spacetime Void Tear - Clean, lean vertical aperture (NOT bulky) */}
        <motion.div
          animate={portalStage === 2 ? {
            scaleX: 1.0,
            opacity: 1
          } : {
            scaleX: 0.02,
            opacity: portalStage === 1 ? 0.85 : 0
          }}
          transition={{ duration: 20.0, ease: [0.16, 1, 0.3, 1] }}
          onPointerDown={portalStage >= 2 ? handlePointerDownGather : undefined}
          className={`absolute h-[290px] sm:h-[350px] w-[50px] sm:w-[65px] rounded-[50%] ${
            portalStage >= 2 && portalVoyageStage === 0 ? 'pointer-events-auto cursor-pointer z-30' : 'pointer-events-none'
          }`}
          style={{
            transformOrigin: "50% 50%",
            background: 'radial-gradient(ellipse at 50% 50%, #002213 0%, #004225 50%, #0B1F16 85%, transparent 100%)',
            borderLeft: '2.5px solid #B9FFD0',
            borderRight: '2.5px solid #7CFFB2',
            borderTop: '2px solid #00FF66',
            borderBottom: '2px solid #00C853',
            boxShadow: '0 0 20px #7CFFB2, 0 0 45px #00FF66, 0 0 70px #00C853, inset 0 0 20px rgba(0,0,0,0.95)',
            filter: 'url(#lokiOrganicRiftEdge)',
            willChange: 'transform, opacity'
          }}
        />

        {/* Center Point of Origin Light Star - Gentle, smooth breathing glow */}
        <motion.div
          animate={portalStage > 0 ? {
            scale: [0.95, 1.1, 0.95],
            opacity: [0.65, 0.9, 0.65]
          } : {
            scale: 0,
            opacity: 0
          }}
          transition={portalStage > 0 ? {
            duration: 5.0,
            repeat: Infinity,
            ease: "easeInOut"
          } : {
            duration: 2.5,
            ease: "easeOut"
          }}
          className="absolute w-5 h-5 rounded-full bg-[#ffffff] blur-[3px] shadow-[0_0_20px_#ffffff,0_0_35px_#B9FFD0,0_0_55px_#00FF66] pointer-events-none"
          style={{ willChange: 'transform, opacity' }}
        />

        {/* Slender White-Mint Core Aperture Spine - Uses GPU scaleX (zero layout/SVG filter recompute) */}
        <motion.div
          animate={
            portalVoyageStage >= 2 ? {
              opacity: 0,
              scaleX: 0
            } : portalStage === 2 ? {
              scaleX: 1,
              opacity: 0.9
            } : {
              scaleX: portalStage === 1 ? 0.22 : 0,
              opacity: portalStage === 1 ? 0.75 : 0
            }
          }
          transition={{ duration: portalVoyageStage >= 2 ? 0.4 : 20.0, ease: [0.16, 1, 0.3, 1] }}
          className="absolute w-[7px] h-[270px] sm:h-[330px] pointer-events-none rounded-[50%]"
          style={{
            transformOrigin: '50% 50%',
            background: 'linear-gradient(180deg, transparent 0%, rgba(185,255,208,0.85) 15%, rgba(255,255,255,0.95) 50%, rgba(124,255,178,0.85) 85%, transparent 100%)',
            boxShadow: '0 0 15px rgba(255,255,255,0.8), 0 0 30px #B9FFD0, 0 0 50px #00FF66',
            filter: 'url(#lokiOrganicRiftEdge)',
            willChange: 'transform, opacity'
          }}
        />
      </motion.div>

      {/* ========================================================================= */}
      {/* 3. MULTIVERSE TIMELINE BRANCHES: UNIFIED PERSPECTIVE DEPTH STACK          */}
      {/* ========================================================================= */}
      {/* 
        CORRECT REAL-WORLD Z-STACKING ORDER (from back/deep to front/camera):
        1. Deepest Background: Branch 4 (~1px near portal)
        2. Far-Mid Depth:      Branch 3 (~2-3px)
        3. Mid Depth:          Branch 5 (~3-4px)
        4. Near Depth:         Branch 2 (~5px)
        5. FOREGROUND (TOP):   Branch 1 (~8px, User Grab/Tap Vine)
        
        Because of this, thin distant branches will NEVER paint over or overlap on 
        top of the thick foreground branches!
        
        SYNCHRONIZED PULL (All elements locked to one shared continuous timeline):
        Total synchronized camera travel = 24.0s (ease: [0.25, 0.1, 0.25, 1.0]).
        - Layer 1 (Nearest, 8px): Passes camera first (0s -> 9s)
        - Layer 2 (5px): Enters near focus, passes camera (5s -> 14s)
        - Layer 3 (4px): Follows in line, passes camera (9s -> 18s)
        - Layer 4 (2.5px): Follows in line, passes camera (13s -> 22s)
        - Layer 5 (1px near portal): Sweeps past camera (17s -> 24s)
        - Portal: Approaches from depth simultaneously and locks into full bloom (0s -> 24s)!
      */}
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
        {/* SVG Container wrapping all branches: */}
        <motion.g
          initial={{ opacity: 0.9 }}
          animate={
            loomExplodePhase === 0
              ? {
                  opacity: 0.95,
                  transition: { duration: 1.2, ease: "easeOut" }
                }
              : {
                  opacity: 1.0,
                  transition: { duration: 0.5, ease: "easeOut" }
                }
          }
          style={{ transformOrigin: portalVoyageStage > 0 ? `${gripPoint?.x || 500}px ${gripPoint?.y || 500}px` : "500px 462px" }}
        >
        {/* ------------------------------------------------------------- */}
        {/* MULTIVERSE TAPESTRY FILAMENTS (LOKI YGGDRASIL WORLD TREE)     */}
        {/* ------------------------------------------------------------- */}
        <g style={{ opacity: 1, pointerEvents: 'none' }}>
          {cosmicFilaments.map((f, i) => {
            const filamentId = `filament-${i}`;
            return (
              <FilamentItem
                key={filamentId}
                f={f}
                index={i}
                initialD={resolveBranchPath(f.d, filamentId)}
                isEnergized={Boolean(energizedBranches[filamentId]?.active)}
                registerRef={registerBranchDomPaths}
              />
            );
          })}
        </g>

        {/* ------------------------------------------------------------- */}
        {/* DEPTH LAYERS 5 -> 2: Branch 4, 3, 5, 2                        */}
        {/* ------------------------------------------------------------- */}
        <g style={{ opacity: 1, pointerEvents: loomExplodePhase >= 2 ? 'auto' : 'none' }}>
          <DraggableBranch
            id="branch-4"
            pathData={resolveBranchPath(MAIN_BRANCH_BASE_PATHS['branch-4'], 'branch-4')}
            origin="500px 520px"
            strokeScale={0.42}
            onEnergize={handleBranchEnergize}
            energizedData={energizedBranches['branch-4']}
            isClickable={loomExplodePhase >= 2 && !energizedBranches['branch-4']?.active}
            windConfig={BRANCH_WIND_CONFIGS['branch-4']}
            layers={BRANCH_LAYER_SPECS['branch-4']}
            registerRef={registerBranchDomPaths}
          />
          <DraggableBranch
            id="branch-3"
            pathData={resolveBranchPath(MAIN_BRANCH_BASE_PATHS['branch-3'], 'branch-3')}
            origin="500px 720px"
            strokeScale={0.58}
            onEnergize={handleBranchEnergize}
            energizedData={energizedBranches['branch-3']}
            isClickable={loomExplodePhase >= 2 && !energizedBranches['branch-3']?.active}
            windConfig={BRANCH_WIND_CONFIGS['branch-3']}
            layers={BRANCH_LAYER_SPECS['branch-3']}
            registerRef={registerBranchDomPaths}
          />
          <DraggableBranch
            id="branch-5"
            pathData={resolveBranchPath(MAIN_BRANCH_BASE_PATHS['branch-5'], 'branch-5')}
            origin="500px 540px"
            strokeScale={0.75}
            onEnergize={handleBranchEnergize}
            energizedData={energizedBranches['branch-5']}
            isClickable={loomExplodePhase >= 2 && !energizedBranches['branch-5']?.active}
            windConfig={BRANCH_WIND_CONFIGS['branch-5']}
            layers={BRANCH_LAYER_SPECS['branch-5']}
            registerRef={registerBranchDomPaths}
          />
          <DraggableBranch
            id="branch-2"
            pathData={resolveBranchPath(MAIN_BRANCH_BASE_PATHS['branch-2'], 'branch-2')}
            origin="500px 160px"
            strokeScale={0.88}
            onEnergize={handleBranchEnergize}
            energizedData={energizedBranches['branch-2']}
            isClickable={loomExplodePhase >= 2 && !energizedBranches['branch-2']?.active}
            windConfig={BRANCH_WIND_CONFIGS['branch-2']}
            layers={BRANCH_LAYER_SPECS['branch-2']}
            registerRef={registerBranchDomPaths}
          />
        </g>

        {/* ------------------------------------------------------------- */}
        {/* DEPTH LAYER 1: FOREFRONT MAIN TIMELINE (Branch 1 - Forefront) */}
        {/* ------------------------------------------------------------- */}
        <DraggableBranch
          id="branch-1"
          pathData={resolveBranchPath(MAIN_BRANCH_BASE_PATHS['branch-1'], 'branch-1')}
          origin="500px 440px"
          onEnergize={handleBranchEnergize}
          energizedData={energizedBranches['branch-1']}
          isClickable={loomExplodePhase >= 2 && !energizedBranches['branch-1']?.active}
          windConfig={BRANCH_WIND_CONFIGS['branch-1']}
          layers={BRANCH_LAYER_SPECS['branch-1']}
          registerRef={registerBranchDomPaths}
        />
        </motion.g>

        {/* ========================================================================= */}
        {/* LOKI GOD OF STORIES: THE SACRED HAND GRIP KNOT                           */}
        {/* Visual tension knot/fist where all cosmic timelines converge in user's touch */}
        {/* ========================================================================= */}
        {/* User requested: antha hold panda edathula irukura effect vena -> clean convergence only */}
      </svg>

      {/* ========================================================================= */}
      {/* 4. TRAVELING INSIDE THE PORTAL: AUTHENTIC HEIMDALL / BIFROST MULTIVERSE WARP */}
      {/* Real cosmic depth travel: Deep space starfield rush, swirling celestial nebulae, */}
      {/* passing multiple spiral galaxies & hyperspace timeline streams */}
      {/* Active on Phase 3: after portal pass-through has fully completed! */}
      {/* ========================================================================= */}
      {portalVoyageStage >= 3 && portalVoyageStage < 5 && (
        <motion.div
          className="absolute inset-0 pointer-events-none flex items-center justify-center overflow-hidden z-20"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
        >
          {/* 1. Deep Space Black Void Background */}
          <div className="absolute inset-0 bg-[#000403]" />

          {/* 2. Swirling Multiverse Cosmic Nebula Vortex (The Loom / World Tree Core) */}
          <motion.div
            className="absolute w-[1100px] h-[1100px] rounded-full"
            style={{
              background: 'radial-gradient(circle at 50% 50%, rgba(0,255,102,0.18) 0%, rgba(0,77,43,0.3) 35%, rgba(0,26,14,0.65) 65%, transparent 85%)',
              filter: 'blur(45px)',
            }}
            animate={{ rotate: [0, 180, 360], scale: [0.8, 1.4, 2.2] }}
            transition={{
              rotate: { duration: 6.0, repeat: Infinity, ease: "linear" },
              scale: { duration: 3.8, ease: "easeInOut" }
            }}
          />

          {/* 3. Deep Multiverse Starfield Warp: Passing Stars moving forward toward camera */}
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
                    opacity: [0, 1, 0]
                  }}
                  transition={{
                    duration: 1.2 + (i % 4) * 0.25,
                    repeat: Infinity,
                    delay: (i % 8) * 0.12,
                    ease: "easeIn"
                  }}
                />
              );
            })}
          </div>

          {/* 4. Drifting Parallel Universes & Spiral Galaxies Passing By */}
          {[
            { angle: 30, dist: 280, color: 'rgba(0, 255, 102, 0.4)', size: 240, dur: 2.8 },
            { angle: 140, dist: 340, color: 'rgba(57, 255, 20, 0.35)', size: 300, dur: 3.2 },
            { angle: 230, dist: 290, color: 'rgba(185, 255, 208, 0.3)', size: 220, dur: 3.5 },
            { angle: 310, dist: 350, color: 'rgba(0, 200, 83, 0.4)', size: 260, dur: 3.0 }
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
                  opacity: [0, 0.85, 0]
                }}
                transition={{
                  duration: gal.dur,
                  ease: "easeIn",
                  repeat: Infinity,
                  delay: idx * 0.4
                }}
              />
            );
          })}

          {/* 5. Infinite Spacetime Cylindrical Warp Tunnel Filaments */}
          <div className="absolute inset-0 flex items-center justify-center">
            {[...Array(20)].map((_, i) => (
              <motion.div
                key={`ray-${i}`}
                className="absolute w-[2px] bg-gradient-to-t from-transparent via-[#00FF66] to-[#ffffff] rounded-full"
                style={{
                  height: '130vh',
                  transform: `rotate(${i * 18}deg)`,
                  transformOrigin: '50% 50%',
                  filter: 'blur(0.6px)'
                }}
                animate={{
                  scaleY: [0.1, 1.8, 2.8],
                  opacity: [0.1, 0.9, 0.15]
                }}
                transition={{
                  duration: 0.9,
                  repeat: Infinity,
                  delay: (i % 5) * 0.12,
                  ease: "easeInOut"
                }}
              />
            ))}
          </div>

          {/* 6. Deep Cosmic Light Singularity ahead (Destination portal horizon) */}
          <motion.div
            className="absolute w-16 h-16 rounded-full bg-[#ffffff] blur-[12px] shadow-[0_0_60px_#B9FFD0,0_0_120px_#00FF66,0_0_200px_#008F4C]"
            animate={{ scale: [0.6, 2.2, 7.5] }}
            transition={{ duration: 3.7, ease: "easeIn" }}
          />
        </motion.div>
      )}

      {/* Stage 5 Blackout removed: branches and portal remain permanently alive & visible */}
    </div>
  );
}
