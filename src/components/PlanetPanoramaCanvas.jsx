import React, { useEffect, useMemo, useRef } from 'react';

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

const wrapRad = (angle) => {
  let a = angle % (Math.PI * 2);
  if (a > Math.PI) a -= Math.PI * 2;
  if (a < -Math.PI) a += Math.PI * 2;
  return a;
};

const deg = (d) => (d * Math.PI) / 180;

// Mathematically 2π-periodic seamless terrain ridge heights (guaranteed ZERO seam across 0°/360°!)
const farRidgeHeight = (th) =>
  0.055 * Math.sin(th + 0.4) +
  0.042 * Math.sin(2 * th + 1.1) +
  0.032 * Math.cos(3 * th - 0.5) +
  0.022 * Math.sin(5 * th + 2.0) +
  0.013 * Math.cos(8 * th + 0.9);

const midRidgeHeight = (th) =>
  0.044 * Math.sin(th - 0.8) +
  0.034 * Math.cos(2 * th + 0.3) +
  0.026 * Math.sin(4 * th + 1.7) +
  0.017 * Math.cos(6 * th - 0.4) +
  0.011 * Math.sin(10 * th + 2.4);

const nearDuneHeight = (th) =>
  0.028 * Math.sin(th + 2.1) +
  0.024 * Math.cos(2 * th - 0.7) +
  0.019 * Math.sin(3 * th + 1.3) +
  0.012 * Math.cos(5 * th + 0.5);

// The 6 canonical Galaxy planets — when standing on ONE, the EXACT OTHER 5 spread across the 360° sky!
const ALL_PLANETS = [
  {
    id: 'saturn',
    th: deg(16),
    el: deg(32),
    rScale: 'saturn',
    colors: [[0, '#fef9c3'], [0.28, '#f59e0b'], [0.58, '#b45309'], [0.88, '#451a03'], [1, '#120602']],
    glow: 'rgba(251,191,36,0.28)',
    ringed: true,
  },
  {
    id: 'ocean',
    th: deg(76),
    el: deg(28),
    r: 30,
    colors: [[0, '#a7f3d0'], [0.32, '#14b8a6'], [0.68, '#0369a1'], [1, '#082f49']],
    glow: 'rgba(45,212,191,0.34)',
  },
  {
    id: 'violet',
    th: deg(148),
    el: deg(34),
    r: 28,
    colors: [[0, '#f5d0fe'], [0.34, '#a855f7'], [0.72, '#4c1d95'], [1, '#0f0722']],
    glow: 'rgba(192,132,252,0.32)',
  },
  {
    id: 'ruby',
    th: deg(222),
    el: deg(38),
    r: 15,
    colors: [[0, '#fecdd3'], [0.46, '#e11d48'], [0.9, '#4c0519'], [1, '#1a020a']],
    glow: 'rgba(244,63,94,0.28)',
    smallRing: true,
  },
  {
    id: 'earth',
    th: deg(296),
    el: deg(36),
    r: 10,
    colors: [[0, '#e0f2fe'], [0.48, '#38bdf8'], [0.88, '#0c4a6e'], [1, '#020617']],
    glow: 'rgba(125,211,252,0.45)',
  },
  {
    id: 'terracotta',
    th: deg(76),
    el: deg(28),
    r: 29,
    colors: [[0, '#fed7aa'], [0.3, '#f97316'], [0.68, '#be123c'], [1, '#2e0712']],
    glow: 'rgba(249,115,22,0.35)',
  },
];

const THEMES = {
  orange: {
    currentPlanet: 'terracotta',
    sky: ['#010208', '#070a1c', '#191438', '#4d1f16', '#9a3412'],
    westGlow: ['rgba(251, 146, 60, 0.3)', 'rgba(194, 65, 12, 0.14)', 'rgba(194, 65, 12, 0)'],
    mist: ['rgba(234, 88, 12, 0)', 'rgba(194, 65, 12, 0.28)', 'rgba(124, 45, 18, 0.72)'],
    far: ['#4b190b', '#2b0b04', 'rgba(251,146,60,0.18)'],
    mid: ['#7c2d12', '#431407', 'rgba(253,186,116,0.16)'],
    near: ['#9a3412', '#2c0b04', 'rgba(254,215,170,0.14)'],
    rockTone: ['#2d0c05', '#3e1207'],
    rockRim: ['#9a3412', '#7c2d12'],
    fissureOuter: 'rgba(249,115,22,0.42)',
    fissureInner: 'rgba(254,240,138,0.5)',
    moteColor: '#fdba74',
    archFill: '#471809',
    archRim: 'rgba(253,186,116,0.28)',
    mesaFill: '#3f1508',
    mesaRim: 'rgba(251,146,60,0.22)',
  },
  green: {
    currentPlanet: 'ocean',
    sky: ['#010508', '#02131c', '#072433', '#0a3d3b', '#0f5c4e'],
    westGlow: ['rgba(45, 212, 191, 0.26)', 'rgba(13, 148, 136, 0.12)', 'rgba(13, 148, 136, 0)'],
    mist: ['rgba(20, 184, 166, 0)', 'rgba(13, 148, 136, 0.26)', 'rgba(6, 78, 59, 0.74)'],
    far: ['#063a35', '#021d1b', 'rgba(94,234,212,0.18)'],
    mid: ['#0b4f45', '#052b27', 'rgba(110,231,183,0.18)'],
    near: ['#0f6a56', '#04221d', 'rgba(167,243,208,0.16)'],
    rockTone: ['#04211e', '#07302a'],
    rockRim: ['#14b8a6', '#0d9488'],
    fissureOuter: 'rgba(45,212,191,0.44)',
    fissureInner: 'rgba(204,251,241,0.58)',
    moteColor: '#6ee7b7',
    archFill: '#07332d',
    archRim: 'rgba(94,234,212,0.28)',
    mesaFill: '#06312c',
    mesaRim: 'rgba(52,211,153,0.24)',
  },
};

/**
 * Shared seamless 360° pure-canvas cylindrical panorama used across BOTH Orange & Green planets!
 * - Shows ONLY the EXACT 5 other Galaxy planets spread evenly around the 360° sky (ZERO extra planets!)
 * - 100% 2π-periodic terrain ridges (zero seam/cut anywhere)
 * - Zero Three.js, zero blur shaders, single DPR-capped canvas
 */
export default function PlanetPanoramaCanvas({ theme = 'orange', cameraRef, active = false }) {
  const canvasRef = useRef(null);
  const pal = THEMES[theme] || THEMES.orange;

  const world = useMemo(() => {
    const rng = createRng(theme === 'green' ? 20270514 : 20271231);
    const starPal = ['#ffffff', '#e0f2fe', '#fef3c7', '#fde68a', '#ddd6fe', '#ffffff'];

    const stars = [];
    for (let i = 0; i < 225; i++) {
      const r = rng();
      const size = r > 0.94 ? 2.5 : r > 0.78 ? 1.8 : r > 0.45 ? 1.25 : 0.85;
      stars.push({
        th: rng() * Math.PI * 2,
        el: deg(-2 + rng() * 90),
        r: size * 0.5,
        glow: size >= 1.8,
        color: starPal[Math.floor(rng() * starPal.length)],
        dur: 2.4 + rng() * 4.2,
        phase: rng() * Math.PI * 2,
        minOp: 0.22 + rng() * 0.22,
        maxOp: 0.74 + rng() * 0.26,
      });
    }

    // Extra crisp overhead / zenith stars so looking straight UP to the top of the sky stays richly populated!
    for (let i = 0; i < 95; i++) {
      const r = rng();
      const size = r > 0.92 ? 2.3 : r > 0.72 ? 1.6 : 1.05;
      stars.push({
        th: rng() * Math.PI * 2,
        el: deg(56 + rng() * 32),
        r: size * 0.5,
        glow: size >= 1.6,
        color: starPal[Math.floor(rng() * starPal.length)],
        dur: 2.2 + rng() * 3.8,
        phase: rng() * Math.PI * 2,
        minOp: 0.26 + rng() * 0.22,
        maxOp: 0.82 + rng() * 0.18,
      });
    }

    for (let i = 0; i < 82; i++) {
      const u = rng();
      const spread = (rng() + rng() + rng() - 1.5) * 0.22;
      const th = wrapRad(deg(-42 + u * 115) + spread * 0.9);
      const el = deg(10 + u * 72) + spread * 0.55;
      if (el < deg(0) || el > deg(86)) continue;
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

    const motes = Array.from({ length: 26 }, () => ({
      th: rng() * Math.PI * 2,
      speed: 0.03 + rng() * 0.045,
      phase: rng() * 10,
      r: 0.9 + rng() * 1.6,
      drift: (rng() - 0.5) * 0.03,
    }));

    const rocks = [];
    for (let i = 0; i < 32; i++) {
      const th = rng() * Math.PI * 2;
      if (Math.abs(wrapRad(th)) < deg(20)) continue;
      rocks.push({
        th,
        depth: 0.04 + rng() * 0.22,
        w: 14 + rng() * 36,
        h: 8 + rng() * 18,
        skew: (rng() - 0.5) * 0.45,
        alt: rng() > 0.5 ? 1 : 0,
      });
    }

    const fissures = [
      { th: deg(154), len: 0.14, yOff: 0.12 },
      { th: deg(192), len: 0.2,  yOff: 0.09 },
      { th: deg(62),  len: 0.13, yOff: 0.11 },
    ];

    return { stars, motes, rocks, fissures };
  }, [theme]);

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

    // Occasional natural falling/shooting stars across the sky (including overhead zenith!)
    const shootingStars = [];
    let nextMeteorAt = performance.now() / 1000 + 2.2;
    const spawnMeteor = (nowSec, camYaw) => {
      const dir = Math.random() > 0.5 ? 1 : -1;
      const startTh = wrapRad(camYaw + (Math.random() - 0.5) * deg(110));
      const startEl = deg(30 + Math.random() * 50); // spans mid-sky all the way to zenith!
      const lenTh = deg(18 + Math.random() * 16) * dir;
      const lenEl = -deg(10 + Math.random() * 12);
      shootingStars.push({
        startTh,
        startEl,
        lenTh,
        lenEl,
        born: nowSec,
        dur: 0.72 + Math.random() * 0.4,
        tint: Math.random() > 0.35 ? '224,242,254' : '254,243,199',
      });
    };

    const resize = () => {
      const rect = canvas.parentElement?.getBoundingClientRect();
      width = Math.max(1, Math.round(rect?.width || window.innerWidth));
      height = Math.max(1, Math.round(rect?.height || window.innerHeight));
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      lastYaw = 999;
    };

    const getHfov = () => deg(Math.min(104, Math.max(66, 62 + (width / Math.max(1, height)) * 24)));
    const getVfov = () => deg(64);

    const project = (th, el, camYaw, camPitch, hFov, vFov, horizonY) => {
      const dTh = wrapRad(th - camYaw);
      if (Math.abs(dTh) > hFov * 0.88) return null;
      return {
        x: width * 0.5 + (dTh / hFov) * width,
        y: horizonY - ((el - camPitch) / vFov) * height,
      };
    };

    const drawPlanet = (px, py, r, colors, glow, ring = null) => {
      if (px + r * 3 < 0 || px - r * 3 > width || py + r * 3 < 0 || py - r * 3 > height) return;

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
      const sg = ctx.createRadialGradient(px - r * 0.36, py - r * 0.38, r * 0.1, px, py, r);
      colors.forEach(([stop, col]) => sg.addColorStop(stop, col));
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();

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
        ctx.restore();
      }

      const sh = ctx.createRadialGradient(px + r * 0.42, py + r * 0.42, r * 0.15, px + r * 0.2, py + r * 0.2, r * 1.15);
      sh.addColorStop(0, 'rgba(2, 3, 10, 0)');
      sh.addColorStop(0.55, 'rgba(2, 3, 10, 0.34)');
      sh.addColorStop(1, 'rgba(2, 3, 10, 0.84)');
      ctx.fillStyle = sh;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();

      drawRingHalf(true);
    };

    const drawRidgeLayer = (camYaw, hFov, baseY, heightScale, fn, colors) => {
      const steps = Math.max(48, Math.ceil(width / 10));
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const x = u * width;
        const y = baseY - fn(camYaw + (u - 0.5) * hFov) * heightScale;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.lineTo(width, height + 4);
      ctx.lineTo(0, height + 4);
      ctx.closePath();

      const grad = ctx.createLinearGradient(0, baseY - heightScale * 0.14, 0, height);
      grad.addColorStop(0, colors[0]);
      grad.addColorStop(1, colors[1]);
      ctx.fillStyle = grad;
      ctx.fill();

      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const x = u * width;
        const y = baseY - fn(camYaw + (u - 0.5) * hFov) * heightScale;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = colors[2];
      ctx.lineWidth = 1.4;
      ctx.stroke();
    };

    const skyPlanets = ALL_PLANETS.filter((p) => p.id !== pal.currentPlanet);

    const drawFrame = (nowSec) => {
      const cam = cameraRef.current;
      const camYaw = cam.yaw;
      const camPitch = cam.pitch;
      const hFov = getHfov();
      const vFov = getVfov();
      const horizonY = height * 0.63 + (camPitch / vFov) * height;

      // Sky gradient
      const skyGrad = ctx.createLinearGradient(0, 0, 0, Math.max(120, horizonY + height * 0.16));
      skyGrad.addColorStop(0, pal.sky[0]);
      skyGrad.addColorStop(0.32, pal.sky[1]);
      skyGrad.addColorStop(0.68, pal.sky[2]);
      skyGrad.addColorStop(0.88, pal.sky[3]);
      skyGrad.addColorStop(1, pal.sky[4]);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, width, height);

      // Subtle warm directional horizon glow (West ~270°)
      const westPt = project(deg(268), deg(6), camYaw, camPitch, hFov, vFov, horizonY);
      if (westPt) {
        const wg = ctx.createRadialGradient(westPt.x, horizonY, 10, westPt.x, horizonY, width * 0.62);
        wg.addColorStop(0, pal.westGlow[0]);
        wg.addColorStop(0.45, pal.westGlow[1]);
        wg.addColorStop(1, pal.westGlow[2]);
        ctx.fillStyle = wg;
        ctx.fillRect(0, 0, width, height);
      }

      // Soft Milky Way nebula band
      const mwStops = [
        { th: deg(-32), el: deg(18), rx: 0.32, col: 'rgba(56, 189, 248, 0.12)' },
        { th: deg(-8),  el: deg(28), rx: 0.36, col: 'rgba(129, 140, 248, 0.16)' },
        { th: deg(14),  el: deg(36), rx: 0.4,  col: 'rgba(251, 191, 36, 0.14)' },
        { th: deg(26),  el: deg(40), rx: 0.34, col: 'rgba(244, 114, 182, 0.11)' },
        { th: deg(50),  el: deg(48), rx: 0.35, col: 'rgba(99, 102, 241, 0.13)' },
        { th: deg(175), el: deg(42), rx: 0.38, col: 'rgba(99, 102, 241, 0.08)' },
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

      // 360° Stars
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

      // Occasional natural falling / shooting stars (visible overhead & horizon!)
      if (active && nowSec >= nextMeteorAt && shootingStars.length < 2) {
        spawnMeteor(nowSec, camYaw);
        nextMeteorAt = nowSec + 2.8 + Math.random() * 3.8;
      }
      for (let i = shootingStars.length - 1; i >= 0; i--) {
        const m = shootingStars[i];
        const age = (nowSec - m.born) / m.dur;
        if (age >= 1) {
          shootingStars.splice(i, 1);
          continue;
        }
        const headT = age;
        const tailT = Math.max(0, age - 0.36);
        const hPt = project(m.startTh + m.lenTh * headT, m.startEl + m.lenEl * headT, camYaw, camPitch, hFov, vFov, horizonY);
        const tPt = project(m.startTh + m.lenTh * tailT, m.startEl + m.lenEl * tailT, camYaw, camPitch, hFov, vFov, horizonY);
        if (!hPt || !tPt || hPt.y > horizonY + 8) continue;
        const fade = age < 0.16 ? age / 0.16 : age > 0.72 ? (1 - age) / 0.28 : 1;
        const mg = ctx.createLinearGradient(tPt.x, tPt.y, hPt.x, hPt.y);
        mg.addColorStop(0, `rgba(${m.tint}, 0)`);
        mg.addColorStop(0.7, `rgba(${m.tint}, ${(0.45 * fade).toFixed(3)})`);
        mg.addColorStop(1, `rgba(255, 255, 255, ${(0.95 * fade).toFixed(3)})`);
        ctx.strokeStyle = mg;
        ctx.lineWidth = 1.65;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(tPt.x, tPt.y);
        ctx.lineTo(hPt.x, hPt.y);
        ctx.stroke();

        ctx.globalAlpha = fade;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(hPt.x, hPt.y, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // EXACT 5 other Galaxy planets spread cleanly around the 360° sky! (ZERO extra planets!)
      for (let i = 0; i < skyPlanets.length; i++) {
        const p = skyPlanets[i];
        const pt = project(p.th, p.el, camYaw, camPitch, hFov, vFov, horizonY);
        if (!pt) continue;
        if (p.ringed) {
          const sr = Math.min(54, Math.max(40, width * 0.12));
          drawPlanet(pt.x, pt.y, sr, p.colors, p.glow, {
            rx: sr * 2.02,
            ry: sr * 0.48,
            innerRx: sr * 1.68,
            innerRy: sr * 0.36,
            tilt: -0.28,
            lw: Math.max(6, sr * 0.15),
            backColor: 'rgba(254,243,199,0.28)',
            frontColor: 'rgba(254,243,199,0.46)',
            innerColor: 'rgba(254,215,170,0.3)',
          });
        } else if (p.smallRing) {
          drawPlanet(pt.x, pt.y, p.r, p.colors, p.glow, {
            rx: 32,
            ry: 7.5,
            tilt: 0.34,
            lw: 2.2,
            backColor: 'rgba(254,205,211,0.38)',
            frontColor: 'rgba(255,228,230,0.78)',
          });
        } else {
          drawPlanet(pt.x, pt.y, p.r, p.colors, p.glow);
        }
      }

      // Soft horizon atmospheric mist
      const mistG = ctx.createLinearGradient(0, horizonY - height * 0.18, 0, horizonY + height * 0.08);
      mistG.addColorStop(0, pal.mist[0]);
      mistG.addColorStop(0.68, pal.mist[1]);
      mistG.addColorStop(1, pal.mist[2]);
      ctx.fillStyle = mistG;
      ctx.fillRect(0, horizonY - height * 0.18, width, height * 0.26);

      // Far ridge
      drawRidgeLayer(camYaw, hFov, horizonY + height * 0.015, height * 0.85, farRidgeHeight, pal.far);

      // Twin mesas (~112°)
      const drawMesa = (th, topW, baseW, hPx) => {
        const pt = project(th, 0, camYaw, camPitch, hFov, vFov, horizonY);
        if (!pt) return;
        const by = horizonY + height * 0.045;
        ctx.fillStyle = pal.mesaFill;
        ctx.beginPath();
        ctx.moveTo(pt.x - baseW, by + 28);
        ctx.lineTo(pt.x - topW * 1.15, by - hPx * 0.55);
        ctx.lineTo(pt.x - topW, by - hPx);
        ctx.lineTo(pt.x + topW, by - hPx);
        ctx.lineTo(pt.x + topW * 1.25, by - hPx * 0.45);
        ctx.lineTo(pt.x + baseW, by + 28);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = pal.mesaRim;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(pt.x - topW, by - hPx);
        ctx.lineTo(pt.x + topW, by - hPx);
        ctx.stroke();
      };
      drawMesa(deg(98), 26, 66, height * 0.14);
      drawMesa(deg(122), 36, 84, height * 0.165);

      // Deeply anchored rock arch (~258°)
      const archPt = project(deg(258), 0, camYaw, camPitch, hFov, vFov, horizonY);
      if (archPt) {
        const ax = archPt.x;
        const ay = horizonY + height * 0.05;
        const baseY = horizonY + height * 0.22;
        const aw = Math.min(125, width * 0.3);
        const ah = height * 0.19;
        ctx.save();
        ctx.fillStyle = pal.archFill;
        ctx.beginPath();
        ctx.moveTo(ax - aw * 1.05, baseY);
        ctx.quadraticCurveTo(ax - aw * 0.9, ay - ah * 0.92, ax, ay - ah);
        ctx.quadraticCurveTo(ax + aw * 0.9, ay - ah * 0.92, ax + aw * 1.05, baseY);
        ctx.lineTo(ax + aw * 0.46, baseY);
        ctx.quadraticCurveTo(ax + aw * 0.4, ay - ah * 0.56, ax, ay - ah * 0.58);
        ctx.quadraticCurveTo(ax - aw * 0.4, ay - ah * 0.56, ax - aw * 0.46, baseY);
        ctx.closePath();
        ctx.fill('evenodd');
        ctx.strokeStyle = pal.archRim;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(ax - aw * 0.72, ay - ah * 0.58);
        ctx.quadraticCurveTo(ax, ay - ah * 1.04, ax + aw * 0.72, ay - ah * 0.58);
        ctx.stroke();
        ctx.restore();
      }

      // Mid & Near ridges
      drawRidgeLayer(camYaw, hFov, horizonY + height * 0.08, height * 0.85, midRidgeHeight, pal.mid);
      drawRidgeLayer(camYaw, hFov, horizonY + height * 0.16, height * 0.75, nearDuneHeight, pal.near);

      // Glowing surface fissures
      for (let i = 0; i < world.fissures.length; i++) {
        const f = world.fissures[i];
        const fp = project(f.th, 0, camYaw, camPitch, hFov, vFov, horizonY);
        if (!fp) continue;
        const fy = horizonY + height * (0.14 + f.yOff);
        const fl = f.len * width;
        ctx.save();
        ctx.strokeStyle = pal.fissureOuter;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(fp.x - fl * 0.5, fy);
        ctx.lineTo(fp.x - fl * 0.12, fy + 9);
        ctx.lineTo(fp.x + fl * 0.2, fy + 2);
        ctx.lineTo(fp.x + fl * 0.5, fy + 11);
        ctx.stroke();
        ctx.strokeStyle = pal.fissureInner;
        ctx.lineWidth = 0.8;
        ctx.stroke();
        ctx.restore();
      }

      // Foreground rocks
      for (let i = 0; i < world.rocks.length; i++) {
        const rk = world.rocks[i];
        const rp = project(rk.th, 0, camYaw, camPitch, hFov, vFov, horizonY);
        if (!rp) continue;
        const ry = horizonY + height * (0.13 + rk.depth);
        ctx.fillStyle = pal.rockTone[rk.alt];
        ctx.beginPath();
        ctx.moveTo(rp.x - rk.w * 0.5, ry);
        ctx.lineTo(rp.x - rk.w * 0.28, ry - rk.h * 0.85);
        ctx.lineTo(rp.x + rk.w * (0.12 + rk.skew * 0.2), ry - rk.h);
        ctx.lineTo(rp.x + rk.w * 0.48, ry - rk.h * 0.35);
        ctx.lineTo(rp.x + rk.w * 0.56, ry);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = pal.rockRim[rk.alt];
        ctx.lineWidth = 0.9;
        ctx.stroke();
      }

      // Drifting ambient motes (orange embers / emerald spores)
      for (let i = 0; i < world.motes.length; i++) {
        const e = world.motes[i];
        const cycle = (nowSec * e.speed + e.phase) % 1;
        const ep = project(e.th + Math.sin(nowSec * 0.5 + e.phase) * e.drift, 0, camYaw, camPitch, hFov, vFov, horizonY);
        if (!ep) continue;
        const ey = horizonY + height * 0.24 - cycle * height * 0.42;
        const op = cycle < 0.2 ? cycle * 3.5 : (1 - cycle) * 0.85;
        ctx.globalAlpha = Math.max(0, op * 0.78);
        ctx.fillStyle = pal.moteColor;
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
        const cadence = shootingStars.length > 0 ? 30 : 50;
        if (moved || ts - lastAmbientDraw >= cadence) {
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
  }, [world, pal, cameraRef, active]);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full pointer-events-none block"
    />
  );
}
