import React, { useEffect, useMemo, useRef } from 'react';

// Seeded PRNG (Mulberry32) so stars & terrain rocks stay deterministic and match the Galaxy
const createRng = (seed) => {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

// Shortest signed angle difference in radians: result ∈ [-π, π]
const wrapRad = (angle) => {
  let a = angle % (Math.PI * 2);
  if (a > Math.PI) a -= Math.PI * 2;
  if (a < -Math.PI) a += Math.PI * 2;
  return a;
};

// Mathematically 2π-periodic seamless terrain ridge heights (guaranteed ZERO seam across 0°/360°!)
const farRidgeHeight = (th) =>
  0.055 * Math.sin(th + 0.4) +
  0.042 * Math.sin(2 * th + 1.1) +
  0.032 * Math.cos(3 * th - 0.5) +
  0.022 * Math.sin(5 * th + 2.0) +
  0.013 * Math.cos(8 * th + 0.9) +
  0.008 * Math.sin(13 * th - 1.2);

const midRidgeHeight = (th) =>
  0.044 * Math.sin(th - 0.8) +
  0.034 * Math.cos(2 * th + 0.3) +
  0.026 * Math.sin(4 * th + 1.7) +
  0.017 * Math.cos(6 * th - 0.4) +
  0.011 * Math.sin(10 * th + 2.4) +
  0.006 * Math.cos(15 * th + 0.2);

const nearDuneHeight = (th) =>
  0.028 * Math.sin(th + 2.1) +
  0.024 * Math.cos(2 * th - 0.7) +
  0.019 * Math.sin(3 * th + 1.3) +
  0.012 * Math.cos(5 * th + 0.5) +
  0.007 * Math.sin(9 * th - 1.8);

const deg = (d) => (d * Math.PI) / 180;

/**
 * Pure HTML5 <canvas> seamless 360° cylindrical panorama for the Orange Planet.
 * - ZERO Three.js / ZERO external packages / ZERO filter: blur()
 * - Continuous 2π-periodic terrain ridges (zero seam/cut anywhere across 0°–360°)
 * - True spherical-wrapped sky: Milky Way, 240 stars, 5 Galaxy planets + distant moons/glow
 * - Distinct continuous geological landmarks at different compass angles (mesas, fissures, rock arch, boulders)
 * - Runs smoothly on Mobile Chrome & Safari using one DPR-capped canvas
 */
export default function OrangePlanetPanorama({ cameraRef, active = false }) {
  const canvasRef = useRef(null);

  const world = useMemo(() => {
    const rng = createRng(20271231);
    const palette = ['#ffffff', '#e0f2fe', '#fef3c7', '#fde68a', '#ddd6fe', '#ffffff', '#ffffff'];

    // 240 seamless 360° sky stars distributed across full azimuth [0, 2π) and elevation [-2°, 74°]
    const stars = [];
    for (let i = 0; i < 165; i++) {
      const r = rng();
      const size = r > 0.94 ? 2.6 : r > 0.78 ? 1.85 : r > 0.45 ? 1.3 : 0.85;
      stars.push({
        th: rng() * Math.PI * 2,
        el: deg(-2 + rng() * 76),
        r: size * 0.5,
        glow: size >= 1.85,
        color: palette[Math.floor(rng() * palette.length)],
        dur: 2.4 + rng() * 4.2,
        phase: rng() * Math.PI * 2,
        minOp: 0.2 + rng() * 0.22,
        maxOp: 0.72 + rng() * 0.28,
      });
    }

    // Diagonal Milky Way dust stars wrapping continuously through the northern sky
    for (let i = 0; i < 75; i++) {
      const u = rng();
      const spread = (rng() + rng() + rng() - 1.5) * 0.22;
      const th = wrapRad(deg(-42 + u * 115) + spread * 0.9);
      const el = deg(10 + u * 50) + spread * 0.55;
      if (el < deg(0) || el > deg(74)) continue;
      stars.push({
        th,
        el,
        r: rng() > 0.8 ? 1.15 : 0.65,
        glow: false,
        color: rng() > 0.45 ? '#fffbeb' : '#e0f2fe',
        dur: 3.0 + rng() * 3.5,
        phase: rng() * Math.PI * 2,
        minOp: 0.24,
        maxOp: 0.92,
      });
    }

    // Subtle rising terracotta ember motes placed around the full 360° horizon
    const embers = Array.from({ length: 28 }, () => ({
      th: rng() * Math.PI * 2,
      baseY: rng() * 0.28,
      speed: 0.03 + rng() * 0.045,
      phase: rng() * 10,
      r: 0.9 + rng() * 1.6,
      drift: (rng() - 0.5) * 0.03,
    }));

    // Scattered foreground rocks seated seamlessly around the full 360° plain (leaving 0° crater clear)
    const rocks = [];
    for (let i = 0; i < 34; i++) {
      const th = rng() * Math.PI * 2;
      if (Math.abs(wrapRad(th)) < deg(20)) continue; // keep crashed Time Machine crater area clean
      rocks.push({
        th,
        depth: 0.04 + rng() * 0.22,
        w: 14 + rng() * 38,
        h: 8 + rng() * 18,
        skew: (rng() - 0.5) * 0.45,
        tone: rng() > 0.5 ? '#2d0c05' : '#3e1207',
        rim: rng() > 0.45 ? '#9a3412' : '#7c2d12',
      });
    }

    // Subtle glowing basalt fissures on the southern plains (145°–215°)
    const fissures = [
      { th: deg(154), len: 0.14, yOff: 0.12 },
      { th: deg(178), len: 0.22, yOff: 0.09 },
      { th: deg(198), len: 0.16, yOff: 0.14 },
      { th: deg(72), len: 0.13, yOff: 0.11 },
    ];

    return { stars, embers, rocks, fissures };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return undefined;

    let width = 1;
    let height = 1;
    let rafId = 0;
    let lastAmbientDraw = 0;
    let lastYaw = 999;
    let lastPitch = 999;

    const resize = () => {
      const rect = canvas.parentElement?.getBoundingClientRect();
      width = Math.max(1, Math.round(rect?.width || window.innerWidth));
      height = Math.max(1, Math.round(rect?.height || window.innerHeight));
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      lastYaw = 999; // force redraw
    };

    // Cylindrical horizontal FOV (~72° on narrow portrait phones, wider on desktop)
    const getHfov = () => {
      const aspect = width / Math.max(1, height);
      return deg(Math.min(104, Math.max(66, 62 + aspect * 24)));
    };
    const getVfov = () => deg(64);

    // Project spherical world direction (th, el) into screen (x, y); returns null if far behind camera
    const project = (th, el, camYaw, camPitch, hFov, vFov, horizonY) => {
      const dTh = wrapRad(th - camYaw);
      if (Math.abs(dTh) > hFov * 0.78) return null;
      const x = width * 0.5 + (dTh / hFov) * width;
      const y = horizonY - ((el - camPitch) / vFov) * height;
      return { x, y, dTh };
    };

    const drawPlanet = (px, py, r, colors, glow, ring = null) => {
      if (px + r * 3 < 0 || px - r * 3 > width || py + r * 3 < 0 || py - r * 3 > height) return;

      // Soft outer atmosphere glow (pure radial gradient, zero filter: blur!)
      if (glow) {
        const g = ctx.createRadialGradient(px, py, r * 0.65, px, py, r * 2.15);
        g.addColorStop(0, glow);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px, py, r * 2.15, 0, Math.PI * 2);
        ctx.fill();
      }

      const drawRingHalf = (front) => {
        if (!ring) return;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(ring.tilt);
        ctx.beginPath();
        ctx.ellipse(0, 0, ring.rx, ring.ry, 0, front ? 0 : Math.PI, front ? Math.PI : Math.PI * 2);
        ctx.strokeStyle = front ? ring.frontColor : ring.backColor;
        ctx.lineWidth = ring.lw;
        ctx.stroke();
        if (ring.innerRx) {
          ctx.beginPath();
          ctx.ellipse(0, 0, ring.innerRx, ring.innerRy, 0, front ? 0 : Math.PI, front ? Math.PI : Math.PI * 2);
          ctx.strokeStyle = front ? ring.innerColor : ring.backColor;
          ctx.lineWidth = Math.max(1.5, ring.lw * 0.42);
          ctx.stroke();
        }
        ctx.restore();
      };

      drawRingHalf(false);

      const sg = ctx.createRadialGradient(
        px - r * 0.36,
        py - r * 0.38,
        r * 0.1,
        px,
        py,
        r
      );
      colors.forEach(([stop, col]) => sg.addColorStop(stop, col));
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();

      // Subtle atmospheric cloud bands on gas giants
      if (ring && r > 20) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.clip();
        ctx.translate(px, py);
        ctx.rotate(-0.14);
        ctx.fillStyle = 'rgba(254, 243, 199, 0.14)';
        ctx.fillRect(-r * 1.2, -r * 0.42, r * 2.4, r * 0.16);
        ctx.fillStyle = 'rgba(69, 26, 3, 0.24)';
        ctx.fillRect(-r * 1.2, -r * 0.05, r * 2.4, r * 0.22);
        ctx.fillStyle = 'rgba(254, 249, 199, 0.1)';
        ctx.fillRect(-r * 1.2, r * 0.34, r * 2.4, r * 0.12);
        ctx.restore();
      }

      // Soft crescent night shadow
      const sh = ctx.createRadialGradient(
        px + r * 0.42,
        py + r * 0.42,
        r * 0.15,
        px + r * 0.2,
        py + r * 0.2,
        r * 1.15
      );
      sh.addColorStop(0, 'rgba(2, 3, 10, 0)');
      sh.addColorStop(0.55, 'rgba(2, 3, 10, 0.35)');
      sh.addColorStop(1, 'rgba(2, 3, 10, 0.85)');
      ctx.fillStyle = sh;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();

      drawRingHalf(true);
    };

    const drawRidgeLayer = (camYaw, hFov, baseY, heightScale, fn, fillTop, fillBot, rimColor) => {
      const steps = Math.max(48, Math.ceil(width / 10));
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const x = u * width;
        const th = camYaw + (u - 0.5) * hFov;
        const y = baseY - fn(th) * heightScale;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.lineTo(width, height + 4);
      ctx.lineTo(0, height + 4);
      ctx.closePath();

      const grad = ctx.createLinearGradient(0, baseY - heightScale * 0.14, 0, height);
      grad.addColorStop(0, fillTop);
      grad.addColorStop(1, fillBot);
      ctx.fillStyle = grad;
      ctx.fill();

      if (rimColor) {
        ctx.beginPath();
        for (let i = 0; i <= steps; i++) {
          const u = i / steps;
          const x = u * width;
          const th = camYaw + (u - 0.5) * hFov;
          const y = baseY - fn(th) * heightScale;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = rimColor;
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
    };

    const drawFrame = (nowSec) => {
      const cam = cameraRef.current;
      const camYaw = cam.yaw; // radians (wraps smoothly without jumping!)
      const camPitch = cam.pitch; // radians
      const hFov = getHfov();
      const vFov = getVfov();
      // Horizon sits ~62% down the screen at pitch = 0; tilting UP pushes horizon down, revealing deep sky
      const horizonY = height * 0.63 + (camPitch / vFov) * height;

      // 1. Deep Cosmic Sky Dome Gradient (subtle directional warm horizon shift toward West 270°)
      const skyGrad = ctx.createLinearGradient(0, 0, 0, Math.max(120, horizonY + height * 0.16));
      skyGrad.addColorStop(0, '#010208');
      skyGrad.addColorStop(0.32, '#070a1c');
      skyGrad.addColorStop(0.68, '#191438');
      skyGrad.addColorStop(0.88, '#4d1f16');
      skyGrad.addColorStop(1, '#9a3412');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, width, height);

      // Soft warm western sunset/glow centered near 268° (W)
      const westPt = project(deg(268), deg(6), camYaw, camPitch, hFov, vFov, horizonY);
      if (westPt) {
        const wg = ctx.createRadialGradient(westPt.x, horizonY, 10, westPt.x, horizonY, width * 0.62);
        wg.addColorStop(0, 'rgba(251, 146, 60, 0.34)');
        wg.addColorStop(0.45, 'rgba(194, 65, 12, 0.16)');
        wg.addColorStop(1, 'rgba(194, 65, 12, 0)');
        ctx.fillStyle = wg;
        ctx.fillRect(0, 0, width, height);
      }

      // 2. Seamless Spherical Milky Way Ribbon (soft layered radial puffs anchored to sky coordinates!)
      const mwStops = [
        { th: deg(-32), el: deg(18), rx: 0.32, col: 'rgba(56, 189, 248, 0.12)' },
        { th: deg(-8),  el: deg(28), rx: 0.36, col: 'rgba(129, 140, 248, 0.16)' },
        { th: deg(14),  el: deg(36), rx: 0.4,  col: 'rgba(251, 191, 36, 0.16)' },
        { th: deg(26),  el: deg(40), rx: 0.34, col: 'rgba(244, 114, 182, 0.13)' },
        { th: deg(50),  el: deg(48), rx: 0.35, col: 'rgba(99, 102, 241, 0.14)' },
        { th: deg(175), el: deg(42), rx: 0.38, col: 'rgba(99, 102, 241, 0.08)' },
        { th: deg(205), el: deg(30), rx: 0.34, col: 'rgba(56, 189, 248, 0.07)' },
      ];
      for (let i = 0; i < mwStops.length; i++) {
        const m = mwStops[i];
        const pt = project(m.th, m.el, camYaw, camPitch, hFov, vFov, horizonY);
        if (!pt) continue;
        const rad = width * m.rx;
        const mg = ctx.createRadialGradient(pt.x, pt.y, 4, pt.x, pt.y, rad);
        mg.addColorStop(0, m.col);
        mg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, rad, 0, Math.PI * 2);
        ctx.fill();
      }

      // 3. Seamless 360° Twinkling Starfield
      for (let i = 0; i < world.stars.length; i++) {
        const s = world.stars[i];
        const pt = project(s.th, s.el, camYaw, camPitch, hFov, vFov, horizonY);
        if (!pt || pt.y > horizonY + 18) continue;
        const wave = 0.5 + 0.5 * Math.sin((nowSec / s.dur) * Math.PI * 2 + s.phase);
        const alpha = s.minOp + (s.maxOp - s.minOp) * wave;
        if (s.glow) {
          ctx.globalAlpha = alpha * 0.25;
          ctx.fillStyle = s.color;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, s.r * 3.1, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = alpha;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // 4. All 5 Distant Galaxy Planets + Eastern Amber Moon & Southern Indigo World in real 360° sky!
      const pEarth = project(deg(-2), deg(29), camYaw, camPitch, hFov, vFov, horizonY);
      if (pEarth) {
        drawPlanet(
          pEarth.x,
          pEarth.y,
          9,
          [[0, '#e0f2fe'], [0.48, '#38bdf8'], [0.88, '#0c4a6e'], [1, '#020617']],
          'rgba(125,211,252,0.42)'
        );
      }

      const pRuby = project(deg(-21), deg(30), camYaw, camPitch, hFov, vFov, horizonY);
      if (pRuby) {
        drawPlanet(
          pRuby.x,
          pRuby.y,
          14,
          [[0, '#fecdd3'], [0.46, '#e11d48'], [0.9, '#4c0519'], [1, '#1a020a']],
          'rgba(244,63,94,0.28)',
          { rx: 32, ry: 7.5, tilt: 0.34, lw: 2.2, backColor: 'rgba(254,205,211,0.38)', frontColor: 'rgba(255,228,230,0.78)' }
        );
      }

      const pViolet = project(deg(-24), deg(19), camYaw, camPitch, hFov, vFov, horizonY);
      if (pViolet) {
        drawPlanet(
          pViolet.x,
          pViolet.y,
          30,
          [[0, '#f5d0fe'], [0.34, '#a855f7'], [0.72, '#4c1d95'], [1, '#0f0722']],
          'rgba(192,132,252,0.30)'
        );
      }

      const pOcean = project(deg(22), deg(15), camYaw, camPitch, hFov, vFov, horizonY);
      if (pOcean) {
        drawPlanet(
          pOcean.x,
          pOcean.y,
          32,
          [[0, '#a7f3d0'], [0.32, '#14b8a6'], [0.68, '#0369a1'], [1, '#082f49']],
          'rgba(45,212,191,0.32)'
        );
      }

      const pSaturn = project(deg(19), deg(27), camYaw, camPitch, hFov, vFov, horizonY);
      if (pSaturn) {
        const sr = Math.min(62, Math.max(46, width * 0.135));
        drawPlanet(
          pSaturn.x,
          pSaturn.y,
          sr,
          [[0, '#fef9c3'], [0.28, '#f59e0b'], [0.58, '#b45309'], [0.88, '#451a03'], [1, '#120602']],
          'rgba(251,191,36,0.28)',
          {
            rx: sr * 2.02,
            ry: sr * 0.48,
            innerRx: sr * 1.68,
            innerRy: sr * 0.36,
            tilt: -0.28,
            lw: Math.max(7, sr * 0.16),
            backColor: 'rgba(254,243,199,0.28)',
            frontColor: 'rgba(254,243,199,0.46)',
            innerColor: 'rgba(254,215,170,0.3)',
          }
        );
      }

      // East sky (~108°): Warm Amber Moon rising behind the Twin Mesas
      const pMoon = project(deg(108), deg(30), camYaw, camPitch, hFov, vFov, horizonY);
      if (pMoon) {
        drawPlanet(
          pMoon.x,
          pMoon.y,
          22,
          [[0, '#ffedd5'], [0.46, '#ea580c'], [0.88, '#431407'], [1, '#1a0702']],
          'rgba(251,146,60,0.30)'
        );
      }

      // South sky (~185°): Distant Cool Indigo World over the ember plains
      const pIndigo = project(deg(185), deg(34), camYaw, camPitch, hFov, vFov, horizonY);
      if (pIndigo) {
        drawPlanet(
          pIndigo.x,
          pIndigo.y,
          13,
          [[0, '#e0e7ff'], [0.52, '#6366f1'], [0.92, '#1e1b4b'], [1, '#07061a']],
          'rgba(129,140,248,0.34)'
        );
      }

      // 5. Soft Warm Horizon Atmospheric Mist Band (zero blur shader)
      const mistG = ctx.createLinearGradient(0, horizonY - height * 0.18, 0, horizonY + height * 0.08);
      mistG.addColorStop(0, 'rgba(234, 88, 12, 0)');
      mistG.addColorStop(0.68, 'rgba(194, 65, 12, 0.28)');
      mistG.addColorStop(1, 'rgba(124, 45, 18, 0.7)');
      ctx.fillStyle = mistG;
      ctx.fillRect(0, horizonY - height * 0.18, width, height * 0.26);

      // 6. SEAMLESS 2π-PERIODIC FAR MOUNTAIN RANGE (continuous everywhere — zero cuts!)
      drawRidgeLayer(
        camYaw,
        hFov,
        horizonY + height * 0.015,
        height * 0.85,
        farRidgeHeight,
        '#4b190b',
        '#2b0b04',
        'rgba(251,146,60,0.18)'
      );

      // Geological Landmark A: East Twin Flat-Top Terracotta Mesas (~96° and ~120°)
      const drawMesa = (th, topW, baseW, hPx) => {
        const pt = project(th, 0, camYaw, camPitch, hFov, vFov, horizonY);
        if (!pt) return;
        const by = horizonY + height * 0.045;
        ctx.fillStyle = '#3f1508';
        ctx.beginPath();
        ctx.moveTo(pt.x - baseW, by + 20);
        ctx.lineTo(pt.x - topW * 1.15, by - hPx * 0.55);
        ctx.lineTo(pt.x - topW, by - hPx);
        ctx.lineTo(pt.x + topW, by - hPx);
        ctx.lineTo(pt.x + topW * 1.25, by - hPx * 0.45);
        ctx.lineTo(pt.x + baseW, by + 20);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(251,146,60,0.22)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(pt.x - topW, by - hPx);
        ctx.lineTo(pt.x + topW, by - hPx);
        ctx.stroke();
      };
      drawMesa(deg(94), 26, 66, height * 0.145);
      drawMesa(deg(118), 38, 86, height * 0.17);

      // Geological Landmark B: West Giant Ancient Rock Arch (~258°) with real sky showing through!
      const archPt = project(deg(258), 0, camYaw, camPitch, hFov, vFov, horizonY);
      if (archPt) {
        const ax = archPt.x;
        const ay = horizonY + height * 0.05;
        const baseY = horizonY + height * 0.22;
        const aw = Math.min(125, width * 0.3);
        const ah = height * 0.19;
        ctx.save();
        ctx.fillStyle = '#471809';
        ctx.beginPath();
        ctx.moveTo(ax - aw * 1.05, baseY);
        ctx.quadraticCurveTo(ax - aw * 0.9, ay - ah * 0.92, ax, ay - ah);
        ctx.quadraticCurveTo(ax + aw * 0.9, ay - ah * 0.92, ax + aw * 1.05, baseY);
        // Cut out open inner arch hole showing the warm sunset sky behind!
        ctx.lineTo(ax + aw * 0.46, baseY);
        ctx.quadraticCurveTo(ax + aw * 0.4, ay - ah * 0.56, ax, ay - ah * 0.58);
        ctx.quadraticCurveTo(ax - aw * 0.4, ay - ah * 0.56, ax - aw * 0.46, baseY);
        ctx.closePath();
        ctx.fill('evenodd');
        ctx.strokeStyle = 'rgba(253,186,116,0.28)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(ax - aw * 0.72, ay - ah * 0.58);
        ctx.quadraticCurveTo(ax, ay - ah * 1.04, ax + aw * 0.72, ay - ah * 0.58);
        ctx.stroke();
        ctx.restore();
      }

      // 7. SEAMLESS 2π-PERIODIC MID TERRACOTTA RIDGE
      drawRidgeLayer(
        camYaw,
        hFov,
        horizonY + height * 0.08,
        height * 0.85,
        midRidgeHeight,
        '#7c2d12',
        '#431407',
        'rgba(253,186,116,0.16)'
      );

      // 8. SEAMLESS 2π-PERIODIC NEAR DUNE RIDGE (base ground beneath crater & Time Machine!)
      drawRidgeLayer(
        camYaw,
        hFov,
        horizonY + height * 0.16,
        height * 0.75,
        nearDuneHeight,
        '#9a3412',
        '#2c0b04',
        'rgba(254,215,170,0.14)'
      );

      // 9. Subtle glowing basalt fissures embedded on the ground plains
      for (let i = 0; i < world.fissures.length; i++) {
        const f = world.fissures[i];
        const fp = project(f.th, 0, camYaw, camPitch, hFov, vFov, horizonY);
        if (!fp) continue;
        const fy = horizonY + height * (0.14 + f.yOff);
        const fl = f.len * width;
        ctx.save();
        ctx.strokeStyle = 'rgba(249,115,22,0.42)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(fp.x - fl * 0.5, fy);
        ctx.lineTo(fp.x - fl * 0.12, fy + 9);
        ctx.lineTo(fp.x + fl * 0.2, fy + 2);
        ctx.lineTo(fp.x + fl * 0.5, fy + 11);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(254,240,138,0.5)';
        ctx.lineWidth = 0.8;
        ctx.stroke();
        ctx.restore();
      }

      // 10. Foreground rocks seated organically around the 360° surface
      for (let i = 0; i < world.rocks.length; i++) {
        const rk = world.rocks[i];
        const rp = project(rk.th, 0, camYaw, camPitch, hFov, vFov, horizonY);
        if (!rp) continue;
        const ry = horizonY + height * (0.13 + rk.depth);
        const rx = rp.x;
        ctx.fillStyle = rk.tone;
        ctx.beginPath();
        ctx.moveTo(rx - rk.w * 0.5, ry);
        ctx.lineTo(rx - rk.w * 0.28, ry - rk.h * 0.85);
        ctx.lineTo(rx + rk.w * (0.12 + rk.skew * 0.2), ry - rk.h);
        ctx.lineTo(rx + rk.w * 0.48, ry - rk.h * 0.35);
        ctx.lineTo(rx + rk.w * 0.56, ry);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = rk.rim;
        ctx.lineWidth = 0.9;
        ctx.stroke();
      }

      // 11. Subtle drifting warm embers around the full 360° planet
      for (let i = 0; i < world.embers.length; i++) {
        const e = world.embers[i];
        const cycle = ((nowSec * e.speed + e.phase) % 1);
        const ep = project(e.th + Math.sin(nowSec * 0.5 + e.phase) * e.drift, 0, camYaw, camPitch, hFov, vFov, horizonY);
        if (!ep) continue;
        const ey = horizonY + height * 0.24 - cycle * height * 0.42;
        const op = cycle < 0.2 ? cycle * 3.5 : (1 - cycle) * 0.85;
        ctx.globalAlpha = Math.max(0, op * 0.78);
        ctx.fillStyle = '#fdba74';
        ctx.beginPath();
        ctx.arc(ep.x, ey, e.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      lastYaw = camYaw;
      lastPitch = camPitch;
    };

    resize();
    drawFrame(performance.now() / 1000);

    if (!active) {
      window.addEventListener('resize', resize);
      return () => window.removeEventListener('resize', resize);
    }

    const loop = (ts) => {
      if (!document.hidden) {
        const cam = cameraRef.current;
        const moved = Math.abs(cam.yaw - lastYaw) > 0.0004 || Math.abs(cam.pitch - lastPitch) > 0.0004;
        if (moved || ts - lastAmbientDraw >= 50) {
          if (!moved) lastAmbientDraw = ts;
          drawFrame(ts / 1000);
        }
      }
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    window.addEventListener('resize', resize);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [world, cameraRef, active]);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full pointer-events-none block"
    />
  );
}
