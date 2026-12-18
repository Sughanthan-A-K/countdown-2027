import React, { useEffect, useRef } from 'react';

const DOOM_RUNES = ['◈', '⟐', '⧗', '◬', '⟁', '✦', 'ᛟ', 'ᛞ', 'ᛉ', 'ᛇ', 'ᚦ', 'ᛜ', 'ᛝ'];

// Reverse order 14 down to 1
const REVERSE_IMAGE_PATHS = Array.from({ length: 14 }, (_, i) => `/Doomsday/${14 - i}.jpg`);
const POST_TUNNEL_IMAGE_PATHS = [
  '/Doomsday/AD1.jpg',
  '/Doomsday/AD2.jpg',
  '/Doomsday/AD3.jpg',
  '/Doomsday/AD4.jpg',
  '/Doomsday/AD5.jpg',
  '/Doomsday/DOOMSDAY.jpg',
];

/**
 * Downscales a 2000x3000 JPEG once into a lightweight offscreen canvas (~280px max side)
 * so mobile GPUs render flying tunnel cards at 60fps with zero resampling stutter.
 */
function createDownscaledCardCanvas(img) {
  try {
    const maxDim = 720; // Sharp HD quality for mobile retina screens while staying GPU-fast
    const aspect = img.naturalWidth / Math.max(1, img.naturalHeight);
    const w = aspect >= 1 ? maxDim : Math.round(maxDim * aspect);
    const h = aspect >= 1 ? Math.round(maxDim / aspect) : maxDim;
    const off = document.createElement('canvas');
    off.width = w;
    off.height = h;
    const octx = off.getContext('2d');
    octx.drawImage(img, 0, 0, w, h);
    return { canvas: off, width: w, height: h };
  } catch (_) {
    return null;
  }
}

/**
 * Pre-bakes a 128x128 soft nebula puff sprite in Red or Blue once
 * to eliminate per-frame radialGradient allocations on mobile.
 */
function createCloudPuffSprite(variant = 'red') {
  const size = 128;
  const off = document.createElement('canvas');
  off.width = size;
  off.height = size;
  const octx = off.getContext('2d');
  const half = size / 2;
  const grad = octx.createRadialGradient(half, half, 0, half, half, half);
  if (variant === 'blue') {
    grad.addColorStop(0, 'rgba(59, 130, 246, 0.44)');
    grad.addColorStop(0.42, 'rgba(29, 78, 216, 0.24)');
    grad.addColorStop(0.75, 'rgba(37, 99, 235, 0.08)');
  } else {
    grad.addColorStop(0, 'rgba(239, 68, 68, 0.44)');
    grad.addColorStop(0.42, 'rgba(185, 28, 28, 0.24)');
    grad.addColorStop(0.75, 'rgba(220, 38, 38, 0.08)');
  }
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  octx.fillStyle = grad;
  octx.fillRect(0, 0, size, size);
  return off;
}

/**
 * Pre-bakes a 256x256 Red & Blue Singularity aura sprite once for 60fps core glow.
 */
function createCoreGlowSprite() {
  const size = 256;
  const off = document.createElement('canvas');
  off.width = size;
  off.height = size;
  const octx = off.getContext('2d');
  const half = size / 2;
  const grad = octx.createRadialGradient(half, half, half * 0.14, half, half, half);
  grad.addColorStop(0, 'rgba(0, 0, 0, 1)');
  grad.addColorStop(0.26, 'rgba(59, 130, 246, 0.78)');
  grad.addColorStop(0.48, 'rgba(239, 68, 68, 0.38)');
  grad.addColorStop(0.75, 'rgba(37, 99, 235, 0.12)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  octx.fillStyle = grad;
  octx.fillRect(0, 0, size, size);
  return off;
}

/**
 * DoomsdayTunnelVFX
 *
 * Mobile-optimized 60fps Canvas-based Avengers: Doomsday Portal Tunnel VFX:
 * - Real wall-clock delta timing (dt) guarantees ALL 14 images (14..1) pull through cleanly
 *   before the 45s explosion regardless of device refresh/FPS rate
 * - Offscreen downscaled card sprites + baked cloud puff sprite for zero lag on mobile
 */
export default function DoomsdayTunnelVFX({ active, exploding = false, preload = false, paused = false }) {
  const canvasRef = useRef(null);
  const explodingRef = useRef(exploding);
  const pausedRef = useRef(paused);
  const loadedCardsRef = useRef([]);
  const postImagesRef = useRef([]);
  explodingRef.current = exploding;
  pausedRef.current = paused;

  useEffect(() => {
    if (!preload && !active) return;
    if (loadedCardsRef.current.length !== REVERSE_IMAGE_PATHS.length) {
      loadedCardsRef.current = REVERSE_IMAGE_PATHS.map((src) => {
        const entry = { img: new Image(), sprite: null };
        entry.img.onload = () => {
          entry.sprite = createDownscaledCardCanvas(entry.img);
        };
        entry.img.src = src;
        return entry;
      });
    }
    if (postImagesRef.current.length !== POST_TUNNEL_IMAGE_PATHS.length) {
      postImagesRef.current = POST_TUNNEL_IMAGE_PATHS.map((src) => {
        const img = new Image();
        img.src = src;
        img.onload = () => {
          img.decode?.().catch(() => {});
        };
        return img;
      });
    }
  }, [preload, active]);

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    let rafId = null;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const redPuffSprite = createCloudPuffSprite('red');
    const bluePuffSprite = createCloudPuffSprite('blue');
    const coreGlowSprite = createCoreGlowSprite();

    let nextImageIdx = 0;
    const flyingCards = [];
    // Real-time seconds: 14 cards over ~42s tunnel so 1.jpg is pulling right into center at 45s explosion
    const SPAWN_INTERVAL = 2.7;
    let nextCardSpawnAt = 0.2;

    const spawnNextCard = () => {
      if (nextImageIdx >= REVERSE_IMAGE_PATHS.length) return;
      const imgIndex = nextImageIdx;
      nextImageIdx += 1;
      const angle = (nextImageIdx * 2.399963) % (Math.PI * 2);
      flyingCards.push({
        imgIndex,
        z: 1.50,
        angle,
        rot: (Math.random() - 0.5) * 0.24,
        rotSpeed: (Math.random() - 0.5) * 0.36, // rad/sec
        speed: 0.165, // z-units/sec (~8.9s glide so 1.jpg is visibly pulling in right at 45s)
        glitchPhase: Math.random() * 10,
      });
    };

    const rings = Array.from({ length: 14 }, (_, i) => ({
      z: i / 14,
      angle: (i * 0.45) % (Math.PI * 2),
      spin: (i % 2 === 0 ? 1 : -1) * (0.42 + (i % 4) * 0.14),
      sides: i % 2 === 0 ? 6 : 8, // Alternating hex & octagon arcane warp gates
      lobes: 4 + (i % 3),
    }));

    const runes = Array.from({ length: 20 }, (_, i) => ({
      char: DOOM_RUNES[i % DOOM_RUNES.length],
      angle: Math.random() * Math.PI * 2,
      z: Math.random(),
      speed: 0.18 + Math.random() * 0.22, // z-units/sec
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 2.0,
      twinkleOffset: Math.random() * 10,
    }));

    const particles = Array.from({ length: 42 }, () => ({
      angle: Math.random() * Math.PI * 2,
      radius: 0.12 + Math.random() * 0.85,
      z: Math.random(),
      speed: 0.32 + Math.random() * 0.48,
      size: 1.2 + Math.random() * 2.2,
    }));

    let t = 0;
    let explodeT = 0;
    let glitchTimer = 0;
    let glitchMode = 0;
    let nextGlitchAt = 1.6;
    let lastNow = performance.now();

    // Intricate Red & Blue Astrolabe / Sacred Multiverse Mandala
    const drawMandala = (cx, cy, radius, rotation, alpha, isRedPrimary = true, glitchSwap = false) => {
      if (radius < 15 || alpha <= 0.02) return;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rotation);
      const useRed = glitchSwap ? !isRedPrimary : isRedPrimary;
      const baseRgb = useRed ? '239, 68, 68' : '59, 130, 246';
      ctx.strokeStyle = `rgba(${baseRgb}, ${alpha})`;
      ctx.lineWidth = Math.max(1, radius * 0.011);

      // Outer segmented astrolabe ring
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.save();
      ctx.setLineDash([radius * 0.14, radius * 0.09]);
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.88, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Interlocking twin triangles (arcane hexagram seal)
      for (let tri = 0; tri < 2; tri++) {
        ctx.save();
        ctx.rotate(tri * Math.PI);
        ctx.beginPath();
        for (let v = 0; v < 3; v++) {
          const a = (v / 3) * Math.PI * 2 - Math.PI / 2;
          const vx = Math.cos(a) * radius * 0.82;
          const vy = Math.sin(a) * radius * 0.82;
          if (v === 0) ctx.moveTo(vx, vy);
          else ctx.lineTo(vx, vy);
        }
        ctx.closePath();
        ctx.stroke();
        ctx.restore();
      }

      // Inner clockwork tick marks & glowing vertex nodes in contrasting Red/Blue
      const ticks = 12;
      ctx.fillStyle = useRed
        ? `rgba(147, 197, 253, ${Math.min(1, alpha * 1.4)})`
        : `rgba(252, 165, 165, ${Math.min(1, alpha * 1.4)})`;
      for (let k = 0; k < ticks; k++) {
        const a = (k / ticks) * Math.PI * 2;
        const r1 = radius * 0.64;
        const r2 = radius * (k % 3 === 0 ? 0.78 : 0.71);
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
        ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
        ctx.stroke();
        if (k % 2 === 0) {
          ctx.beginPath();
          ctx.arc(Math.cos(a) * radius * 0.88, Math.sin(a) * radius * 0.88, Math.max(1.5, radius * 0.018), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.restore();
    };

    const drawLightning = (cx, cy, maxR, alpha) => {
      ctx.save();
      const useBlueMain = Math.random() > 0.5;
      ctx.strokeStyle = useBlueMain
        ? `rgba(147, 197, 253, ${alpha})`
        : `rgba(252, 165, 165, ${alpha})`;
      ctx.lineWidth = 2;
      const startAngle = Math.random() * Math.PI * 2;
      let x = cx + Math.cos(startAngle) * 24;
      let y = cy + Math.sin(startAngle) * 24;
      ctx.beginPath();
      ctx.moveTo(x, y);
      let branchPt = null;
      for (let step = 1; step <= 7; step++) {
        const r = (step / 7) * maxR * 0.82;
        const jitterA = startAngle + (Math.random() - 0.5) * 0.42;
        x = cx + Math.cos(jitterA) * r;
        y = cy + Math.sin(jitterA) * r;
        ctx.lineTo(x, y);
        if (step === 3) branchPt = { x, y, angle: jitterA + (Math.random() > 0.5 ? 0.4 : -0.4), r };
      }
      ctx.stroke();

      // Forked secondary arc in complementary Red/Blue
      if (branchPt) {
        ctx.strokeStyle = useBlueMain
          ? `rgba(239, 68, 68, ${alpha * 0.85})`
          : `rgba(59, 130, 246, ${alpha * 0.85})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(branchPt.x, branchPt.y);
        for (let b = 1; b <= 3; b++) {
          const br = branchPt.r + b * maxR * 0.11;
          const ba = branchPt.angle + (Math.random() - 0.5) * 0.35;
          ctx.lineTo(cx + Math.cos(ba) * br, cy + Math.sin(ba) * br);
        }
        ctx.stroke();
      }
      ctx.restore();
    };

    const drawImageCard = (cx, cy, w, h, card, globalGlitch) => {
      const p = Math.pow(Math.max(0.01, card.z), 1.25);
      const rx = cx * 0.78;
      const ry = cy * 0.72;
      const x = cx + Math.cos(card.angle) * p * rx;
      const y = cy + Math.sin(card.angle) * p * ry;

      const cardGlitchWave = Math.sin(t * 9.5 + card.glitchPhase);
      const isCardGlitching = globalGlitch || cardGlitchWave > 0.78;

      const entry = loadedCardsRef.current[card.imgIndex];
      const sprite = entry?.sprite;
      const rawImg = entry?.img;
      const srcW = sprite ? sprite.width : (rawImg?.naturalWidth || 0);
      const srcH = sprite ? sprite.height : (rawImg?.naturalHeight || 0);

      const mobileFit = Math.min(1, Math.min(w, h) / 430);
      const baseScale = Math.min(1.12, 0.22 + p * 0.72) * mobileFit;
      let cardW = 210 * baseScale;
      let cardH = cardW * 1.5;

      if (srcW > 0 && srcH > 0) {
        const aspect = srcW / srcH;
        if (aspect >= 1) {
          cardW = 248 * baseScale;
          cardH = cardW / aspect;
        } else {
          cardH = 268 * baseScale;
          cardW = cardH * aspect;
        }
      }

      const fadeInEdge = Math.min(1, (1.54 - card.z) / 0.25);
      const fadeOutCenter = card.z < 0.09 ? card.z / 0.09 : 1;
      const alpha = Math.max(0, Math.min(0.98, fadeInEdge) * fadeOutCenter) * (isCardGlitching && Math.random() > 0.75 ? 0.55 : 1);
      if (alpha <= 0.03 || cardW < 10) return;

      const gx = isCardGlitching ? (Math.random() - 0.5) * 14 : 0;
      const gy = isCardGlitching ? (Math.random() - 0.5) * 6 : 0;

      ctx.save();
      ctx.translate(x + gx, y + gy);
      ctx.rotate(card.rot + (isCardGlitching ? (Math.random() - 0.5) * 0.08 : 0));
      ctx.globalAlpha = alpha;

      const r = Math.max(4, Math.min(cardW, cardH) * 0.07);
      const hw = cardW / 2;
      const hh = cardH / 2;

      // Top binder tabs strictly above -hh
      const isBlueCard = card.imgIndex % 2 === 0;
      const ringW = cardW * 0.13;
      const ringH = Math.max(3, cardH * 0.032);
      ctx.fillStyle = '#070810';
      ctx.strokeStyle = isCardGlitching
        ? (isBlueCard ? 'rgba(239, 68, 68, 0.95)' : 'rgba(96, 165, 250, 0.95)')
        : (isBlueCard ? 'rgba(59, 130, 246, 0.85)' : 'rgba(239, 68, 68, 0.85)');
      ctx.lineWidth = Math.max(1, Math.min(cardW, cardH) * 0.012);
      ctx.beginPath();
      ctx.roundRect(-hw * 0.65, -hh - ringH, ringW, ringH, [3, 3, 0, 0]);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.roundRect(hw * 0.65 - ringW, -hh - ringH, ringW, ringH, [3, 3, 0, 0]);
      ctx.fill();
      ctx.stroke();

      ctx.save();
      ctx.beginPath();
      ctx.roundRect(-hw, -hh, cardW, cardH, r);
      ctx.clip();

      ctx.fillStyle = '#05050a';
      ctx.fillRect(-hw, -hh, cardW, cardH);

      if (sprite) {
        ctx.drawImage(sprite.canvas, -hw, -hh, cardW, cardH);
      } else if (rawImg && rawImg.complete && rawImg.naturalWidth > 0) {
        ctx.drawImage(rawImg, -hw, -hh, cardW, cardH);
      }

      if (isCardGlitching) {
        ctx.fillStyle = 'rgba(59, 130, 246, 0.24)';
        const barY = -hh + Math.random() * cardH * 0.8;
        ctx.fillRect(-hw, barY, cardW, Math.max(3, cardH * 0.1));
        ctx.fillStyle = 'rgba(239, 68, 68, 0.2)';
        ctx.fillRect(-hw, -hh, cardW, cardH);
      }
      ctx.restore();

      ctx.strokeStyle = isCardGlitching
        ? (isBlueCard ? 'rgba(248, 113, 113, 0.95)' : 'rgba(147, 197, 253, 0.95)')
        : (isBlueCard ? 'rgba(59, 130, 246, 0.88)' : 'rgba(239, 68, 68, 0.88)');
      ctx.lineWidth = Math.max(1.2, Math.min(cardW, cardH) * 0.015);
      ctx.beginPath();
      ctx.roundRect(-hw, -hh, cardW, cardH, r);
      ctx.stroke();

      ctx.restore();
    };

    const render = (now) => {
      const isPaused = pausedRef.current;
      const dt = isPaused ? 0 : Math.min(0.1, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;
      t += dt;

      const w = window.innerWidth;
      const h = window.innerHeight;
      const cx = w / 2;
      const cy = h / 2;
      const maxR = Math.hypot(cx, cy) * 1.15;

      const isExploding = explodingRef.current;
      if (isExploding) {
        explodeT += dt;
      } else {
        while (t >= nextCardSpawnAt && nextImageIdx < REVERSE_IMAGE_PATHS.length) {
          spawnNextCard();
          nextCardSpawnAt += SPAWN_INTERVAL;
        }
      }

      if (t >= nextGlitchAt) {
        glitchMode = Math.floor(Math.random() * 3) + 1;
        glitchTimer = 0.22 + Math.random() * 0.24;
        nextGlitchAt = t + 1.8 + Math.random() * 2.2;
      }
      if (glitchTimer > 0) {
        glitchTimer -= dt;
        if (glitchTimer <= 0) glitchMode = 0;
      }

      const speedBoost = glitchMode === 2 ? 1.8 : 1;
      const shakeAmp = glitchMode > 0 ? 8 : 2.8;
      const shakeX = Math.sin(t * 29) * shakeAmp + Math.cos(t * 47) * (shakeAmp * 0.6);
      const shakeY = Math.cos(t * 33) * shakeAmp + Math.sin(t * 41) * (shakeAmp * 0.5);

      ctx.save();
      ctx.fillStyle = '#030207';
      ctx.fillRect(0, 0, w, h);
      ctx.translate(shakeX, shakeY);

      const openProgress = Math.min(1, t / 0.85);
      const portalScale = 0.25 + 0.75 * (1 - Math.pow(1 - openProgress, 3));

      // Deep void backdrop + glowing Red & Blue event horizon aura
      const bgGrad = ctx.createRadialGradient(cx, cy, maxR * 0.02, cx, cy, maxR);
      bgGrad.addColorStop(0, 'rgba(0, 0, 0, 1)');
      bgGrad.addColorStop(0.2, 'rgba(30, 58, 138, 0.65)');
      bgGrad.addColorStop(0.5, glitchMode === 1 ? 'rgba(59, 130, 246, 0.34)' : 'rgba(220, 38, 38, 0.28)');
      bgGrad.addColorStop(0.8, 'rgba(69, 10, 10, 0.55)');
      bgGrad.addColorStop(1, 'rgba(3, 2, 8, 1)');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(-16, -16, w + 32, h + 32);

      // Spiraling helical Red & Blue Multiverse Energy Ribbons receding into the core
      const ribbonCount = 8;
      for (let rb = 0; rb < ribbonCount; rb++) {
        const baseA = (rb / ribbonCount) * Math.PI * 2 + t * 0.35;
        const isBlueRibbon = rb % 2 === 0;
        ctx.strokeStyle = isBlueRibbon
          ? `rgba(96, 165, 250, ${0.24 + 0.1 * Math.sin(t * 2.8 + rb)})`
          : `rgba(248, 113, 113, ${0.24 + 0.1 * Math.sin(t * 2.8 + rb)})`;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        for (let seg = 0; seg <= 14; seg++) {
          const f = seg / 14;
          const r = (18 + Math.pow(f, 1.55) * maxR) * portalScale;
          const twist = baseA + (1 - f) * 1.45 + Math.sin(t * 2.2 + f * 5 + rb) * 0.08;
          const rx = cx + Math.cos(twist) * r;
          const ry = cy + Math.sin(twist) * r;
          if (seg === 0) ctx.moveTo(rx, ry);
          else ctx.lineTo(rx, ry);
        }
        ctx.stroke();
      }

      // Geometric Hex/Octagon Warp Gates + Red/Blue Nebula Mist Rings
      rings.sort((a, b) => a.z - b.z);
      for (const ring of rings) {
        ring.z += 0.28 * dt * speedBoost;
        ring.angle += ring.spin * 0.85 * dt * speedBoost;
        if (ring.z >= 1) ring.z -= 1;

        const p = Math.pow(ring.z, 1.85);
        const r = (22 + p * maxR) * portalScale;
        const alpha = Math.sin(ring.z * Math.PI) * 0.55;
        if (alpha <= 0.02) continue;

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(ring.angle);

        // Soft volumetric nebula clouds along vertices (alternating Red & Blue per gate)
        const puffSprite = ring.sides === 6 ? redPuffSprite : bluePuffSprite;
        ctx.globalAlpha = alpha * 0.75;
        for (let k = 0; k < 5; k++) {
          const a = (k / 5) * Math.PI * 2 + Math.sin(t * 0.9 + k) * 0.14;
          const wobble = 1 + 0.12 * Math.sin(a * ring.lobes + t * 1.6);
          const px = Math.cos(a) * r * wobble;
          const py = Math.sin(a) * r * wobble;
          const puffD = Math.max(32, r * 0.78);
          ctx.drawImage(puffSprite, px - puffD / 2, py - puffD / 2, puffD, puffD);
        }

        // Sharp wireframe Hexagonal (Red) / Octagonal (Blue) Warp Gate Frame
        ctx.globalAlpha = alpha * 0.92;
        ctx.strokeStyle = glitchMode === 1
          ? (ring.sides === 6 ? 'rgba(96, 165, 250, 0.9)' : 'rgba(248, 113, 113, 0.9)')
          : (ring.sides === 6 ? 'rgba(239, 68, 68, 0.82)' : 'rgba(59, 130, 246, 0.78)');
        ctx.lineWidth = Math.max(0.8, 0.8 + p * 2.2);
        ctx.beginPath();
        for (let s = 0; s <= ring.sides; s++) {
          const sa = (s / ring.sides) * Math.PI * 2;
          const vx = Math.cos(sa) * r * 1.04;
          const vy = Math.sin(sa) * r * 1.04;
          if (s === 0) ctx.moveTo(vx, vy);
          else ctx.lineTo(vx, vy);
        }
        ctx.stroke();

        // Corner beacon sparks in contrasting Red/Blue on warp vertices
        if (p > 0.25) {
          ctx.fillStyle = ring.sides === 6 ? 'rgba(147, 197, 253, 0.92)' : 'rgba(252, 165, 165, 0.92)';
          const dotR = Math.max(1.2, p * 2.8);
          for (let s = 0; s < ring.sides; s++) {
            const sa = (s / ring.sides) * Math.PI * 2;
            ctx.beginPath();
            ctx.arc(Math.cos(sa) * r * 1.04, Math.sin(sa) * r * 1.04, dotR, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();
      }

      drawMandala(cx, cy, Math.min(w, h) * 0.19 * portalScale, t * 0.52, 0.52, false, glitchMode === 1);
      drawMandala(cx, cy, Math.min(w, h) * 0.36 * portalScale, -t * 0.34, 0.36, true, glitchMode === 3);
      drawMandala(cx, cy, Math.min(w, h) * 0.58 * portalScale, t * 0.18, 0.24, false, false);

      for (let i = flyingCards.length - 1; i >= 0; i--) {
        const card = flyingCards[i];
        if (isExploding) {
          card.z += 1.95 * dt;
          card.rot += card.rotSpeed * 5.0 * dt;
          if (card.z > 2.1) {
            flyingCards.splice(i, 1);
          }
        } else {
          card.z -= card.speed * dt * speedBoost;
          card.rot += card.rotSpeed * dt;
          card.angle += 0.12 * dt;
          if (card.z <= 0.02) {
            flyingCards.splice(i, 1);
          }
        }
      }
      flyingCards.sort((a, b) => a.z - b.z);
      for (const card of flyingCards) {
        drawImageCard(cx, cy, w, h, card, glitchMode > 0 || isExploding);
      }

      if (isExploding) {
        const p = Math.min(1, explodeT / 1.2);
        const targetW = Math.min(w * 0.85, 340);
        const cardW = targetW * (0.3 + 0.7 * (1 - Math.pow(1 - p, 3)));
        const cardH = cardW * 1.33;
        const jx = (Math.random() - 0.5) * 10;
        const jy = (Math.random() - 0.5) * 8;
        ctx.save();
        ctx.translate(cx + jx, cy + jy);
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(-cardW / 2, -cardH / 2, cardW, cardH, 24);
        ctx.clip();
        ctx.fillStyle = '#050505';
        ctx.fillRect(-cardW / 2, -cardH / 2, cardW, cardH);
        const ad1Img = postImagesRef.current[0];
        if (ad1Img && ad1Img.complete && ad1Img.naturalWidth > 0) {
          ctx.drawImage(ad1Img, -cardW / 2, -cardH / 2, cardW, cardH);
        }
        ctx.restore();
        ctx.strokeStyle = 'rgba(96, 165, 250, 0.9)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(-cardW / 2, -cardH / 2, cardW, cardH, 24);
        ctx.stroke();
        ctx.restore();

        if (explodeT < 0.7) {
          const ea = 1 - explodeT / 0.7;
          ctx.fillStyle = `rgba(147, 197, 253, ${ea * 0.45})`;
          ctx.fillRect(-16, -16, w + 32, h + 32);
          ctx.strokeStyle = `rgba(248, 113, 113, ${ea * 0.92})`;
          ctx.lineWidth = 8 * ea;
          ctx.beginPath();
          ctx.arc(cx, cy, (explodeT / 0.7) * maxR * 1.3, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      for (const [rnIdx, rn] of runes.entries()) {
        rn.z += rn.speed * dt * speedBoost;
        rn.rot += rn.rotSpeed * dt;
        if (rn.z >= 1) {
          rn.z -= 0.97;
          rn.angle = Math.random() * Math.PI * 2;
        }
        const p = Math.pow(rn.z, 1.65);
        const r = (24 + p * maxR * 0.92) * portalScale;
        const x = cx + Math.cos(rn.angle) * r;
        const y = cy + Math.sin(rn.angle) * r;
        const sparkle = 0.45 + 0.55 * Math.sin(t * 5.5 + rn.twinkleOffset);
        const alpha = Math.sin(rn.z * Math.PI) * sparkle * 0.92;
        if (alpha <= 0.05) continue;

        const fontSize = Math.round(11 + p * 26);
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rn.rot);
        ctx.font = `bold ${fontSize}px serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = rnIdx % 2 === 0
          ? (sparkle > 0.8 ? `rgba(254, 202, 202, ${alpha})` : `rgba(239, 68, 68, ${alpha})`)
          : (sparkle > 0.8 ? `rgba(191, 219, 254, ${alpha})` : `rgba(59, 130, 246, ${alpha})`);
        ctx.fillText(rn.char, 0, 0);
        ctx.restore();
      }

      for (const [ptIdx, pt] of particles.entries()) {
        pt.z += pt.speed * dt * speedBoost;
        pt.angle += 0.24 * dt;
        if (pt.z >= 1) {
          pt.z -= 0.98;
          pt.angle = Math.random() * Math.PI * 2;
        }
        const p = Math.pow(pt.z, 2.0);
        const r = p * maxR * pt.radius * 1.25 * portalScale;
        const x = cx + Math.cos(pt.angle) * r;
        const y = cy + Math.sin(pt.angle) * r;
        const prevR = Math.max(0, r - (12 + p * 30));
        const px = cx + Math.cos(pt.angle) * prevR;
        const py = cy + Math.sin(pt.angle) * prevR;
        const alpha = Math.sin(pt.z * Math.PI) * 0.72;

        ctx.strokeStyle = ptIdx % 2 === 0 ? `rgba(248, 113, 113, ${alpha})` : `rgba(96, 165, 250, ${alpha})`;
        ctx.lineWidth = pt.size * (0.5 + p * 1.2);
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(x, y);
        ctx.stroke();
      }

      if (glitchMode > 0 || Math.sin(t * 7.3) > 0.96) {
        drawLightning(cx, cy, maxR, glitchMode > 0 ? 0.85 : 0.45);
      }

      if (t < 0.75) {
        const flashAlpha = Math.pow(1 - t / 0.75, 1.5);
        ctx.fillStyle = `rgba(147, 197, 253, ${flashAlpha * 0.85})`;
        ctx.fillRect(-16, -16, w + 32, h + 32);
      }

      if (glitchMode > 0) {
        for (let b = 0; b < 5; b++) {
          const by = Math.random() * h;
          const bh = 4 + Math.random() * 18;
          ctx.fillStyle = b % 2 === 0
            ? 'rgba(59, 130, 246, 0.25)'
            : 'rgba(239, 68, 68, 0.25)';
          ctx.fillRect(0, by, w, bh);
        }
      }

      const coreSize = Math.min(w, h) * 0.42 * portalScale * (1 + 0.06 * Math.sin(t * 4));
      ctx.drawImage(coreGlowSprite, cx - coreSize / 2, cy - coreSize / 2, coreSize, coreSize);

      ctx.restore();
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [active]);

  if (!active) return null;

  return (
    <div className="fixed inset-0 z-[240] bg-black pointer-events-none overflow-hidden">
      <canvas ref={canvasRef} className="w-full h-full block" />
    </div>
  );
}
