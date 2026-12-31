import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send } from 'lucide-react';
import confetti from 'canvas-confetti';
import GoldenKey from './GoldenKey';

// Single shared AudioContext (Chrome silently blocks after ~6 separate AudioContext instances!)
let sharedAudioCtx = null;
const getAudioCtx = () => {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
      sharedAudioCtx = new AudioCtx();
    }
    if (sharedAudioCtx.state === 'suspended') {
      sharedAudioCtx.resume().catch(() => {});
    }
    return sharedAudioCtx;
  } catch {
    return null;
  }
};

// Web Audio SFX: slow glowing forge rumble, metallic locked thud, key insert, right-turn, crisp "THADAK!" & chime
const playForgeGlow = () => {
  try {
    const ctx = getAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(92, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 3.6);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.05, now + 1.2);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 4.1);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 4.15);
  } catch {}
};

const playLockedThud = () => {
  try {
    const ctx = getAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.14);
    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.18);
  } catch {}
};

const playKeyWhoosh = () => {
  try {
    const ctx = getAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.65), ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) {
      const t = i / d.length;
      d[i] = (Math.random() * 2 - 1) * Math.sin(t * Math.PI) * 0.9;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(320, now);
    bp.frequency.exponentialRampToValueAtTime(1450, now + 0.35);
    bp.frequency.exponentialRampToValueAtTime(520, now + 0.62);
    bp.Q.setValueAtTime(1.6, now);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.14, now + 0.25);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.64);
    src.connect(bp);
    bp.connect(g);
    g.connect(ctx.destination);
    src.start(now);
  } catch {}
};

const playKeyInsertClick = () => {
  try {
    const ctx = getAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [980, 1560].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.04);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.62, now + i * 0.04 + 0.07);
      g.gain.setValueAtTime(0.12, now + i * 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.04 + 0.1);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + i * 0.04);
      osc.stop(now + i * 0.04 + 0.12);
    });
  } catch {}
};

// Multi-click realistic brass vault tumbler clicks (rises slightly in pitch on every quarter-turn!)
const playLockQuarterClick = (stepIdx = 0) => {
  try {
    const ctx = getAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Crisp metallic noise tick
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.045), ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3.0);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1100 + stepIdx * 85, now);
    bp.Q.setValueAtTime(2.6, now);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.16, now);
    ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.042);
    src.connect(bp);
    bp.connect(ng);
    ng.connect(ctx.destination);
    src.start(now);

    // Tight spring bolt click tone
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(300 + stepIdx * 24, now);
    osc.frequency.exponentialRampToValueAtTime(120, now + 0.05);
    g.gain.setValueAtTime(0.085, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.07);
  } catch {}
};

// Silky metallic air whoosh when flicking/spinning the golden 2027 card
const playCardSpinWhoosh = (speed = 500) => {
  try {
    const ctx = getAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const intensity = Math.min(1, Math.max(0.25, Math.abs(speed) / 900));
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.42), ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) {
      const t = i / d.length;
      d[i] = (Math.random() * 2 - 1) * Math.sin(t * Math.PI);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(420, now);
    bp.frequency.exponentialRampToValueAtTime(1250 + intensity * 700, now + 0.16);
    bp.frequency.exponentialRampToValueAtTime(360, now + 0.4);
    bp.Q.setValueAtTime(1.4, now);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.095 * intensity, now + 0.12);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.41);
    src.connect(bp);
    bp.connect(g);
    g.connect(ctx.destination);
    src.start(now);
  } catch {}
};

// Real recorded festive firework shimmer ambience (uses existing audio assets — ZERO synthetic whine/ringtone!)
let ambienceHandle = null;
const stopGoldenAmbience = () => {
  if (!ambienceHandle) return;
  try {
    ambienceHandle.pause();
    ambienceHandle.currentTime = 0;
  } catch {}
  ambienceHandle = null;
};

const startGoldenAmbience = () => {
  stopGoldenAmbience();
  try {
    const audio = new Audio(encodeURI('/Diwali Audios/Ambience.mp3'));
    audio.loop = true;
    audio.volume = 0.18;
    audio.play().catch(() => {});
    ambienceHandle = audio;
  } catch {}
};

// Preloaded celebration firework pops (reuses decoded audio buffers instead of new Audio() every burst!)
const CELEBRATION_POP_URLS = [
  '/Diwali Audios/Firework/Going Top/Firework sky blast (3).wav',
  '/Diwali Audios/Firework/Going Top/Firework sky blast (7).wav',
];
let cachedPopAudios = null;
const playSoftCelebrationPop = () => {
  try {
    if (!cachedPopAudios) {
      cachedPopAudios = CELEBRATION_POP_URLS.map((u) => {
        const a = new Audio(encodeURI(u));
        a.preload = 'auto';
        a.volume = 0.13;
        return a;
      });
    }
    const audio = cachedPopAudios[Math.floor(Math.random() * cachedPopAudios.length)];
    audio.currentTime = 0;
    audio.play().catch(() => {});
  } catch {}
};

const playKeyTurnGrind = () => {
  // Snappy crisp 1-2-3-4-5 lock tumbler clicks (0° → 450°, under 1 second!)
  for (let i = 0; i < 5; i++) {
    setTimeout(() => {
      playLockQuarterClick(i);
      if (navigator.vibrate) navigator.vibrate(10);
    }, i * 185 + 30);
  }
};

// Crisp heavy two-stage metallic "THA-DAK!" vault latch unlock sound
const playThadakUnlock = () => {
  try {
    const ctx = getAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1) "THA-" sharp brass pin release snap
    const snapBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.08), ctx.sampleRate);
    const sd = snapBuf.getChannelData(0);
    for (let i = 0; i < sd.length; i++) sd[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / sd.length, 2.4);
    const sSrc = ctx.createBufferSource();
    sSrc.buffer = snapBuf;
    const sBp = ctx.createBiquadFilter();
    sBp.type = 'bandpass';
    sBp.frequency.setValueAtTime(1450, now);
    sBp.Q.setValueAtTime(1.5, now);
    const sG = ctx.createGain();
    sG.gain.setValueAtTime(0.28, now);
    sG.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);
    sSrc.connect(sBp);
    sBp.connect(sG);
    sG.connect(ctx.destination);
    sSrc.start(now);

    // 2) "-DAK!" heavy iron deadbolt clunk (+0.075s later)
    const t2 = now + 0.075;
    const clunkBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.14), ctx.sampleRate);
    const cd = clunkBuf.getChannelData(0);
    for (let i = 0; i < cd.length; i++) cd[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / cd.length, 2.0);
    const cSrc = ctx.createBufferSource();
    cSrc.buffer = clunkBuf;
    const cBp = ctx.createBiquadFilter();
    cBp.type = 'bandpass';
    cBp.frequency.setValueAtTime(680, t2);
    cBp.Q.setValueAtTime(1.4, t2);
    const cG = ctx.createGain();
    cG.gain.setValueAtTime(0.32, t2);
    cG.gain.exponentialRampToValueAtTime(0.0001, t2 + 0.13);
    cSrc.connect(cBp);
    cBp.connect(cG);
    cG.connect(ctx.destination);
    cSrc.start(t2);

    const osc = ctx.createOscillator();
    const og = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(210, t2);
    osc.frequency.exponentialRampToValueAtTime(44, t2 + 0.22);
    og.gain.setValueAtTime(0.26, t2);
    og.gain.exponentialRampToValueAtTime(0.0001, t2 + 0.26);
    osc.connect(og);
    og.connect(ctx.destination);
    osc.start(t2);
    osc.stop(t2 + 0.28);
  } catch {}
};

const playDoorOpenSweep = () => {
  try {
    const ctx = getAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Deep majestic golden chord swell as the vault swings slowly open
    [130.81, 196.0, 261.63, 329.63, 392.0, 523.25].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = i < 2 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.1);
      g.gain.setValueAtTime(0.0001, now + i * 0.1);
      g.gain.linearRampToValueAtTime(i < 2 ? 0.055 : 0.048, now + i * 0.1 + 0.5);
      g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.1 + 3.4);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + i * 0.1);
      osc.stop(now + i * 0.1 + 3.5);
    });
  } catch {}
};

const playCelebrationFanfare = () => {
  try {
    const ctx = getAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.11;
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.065, t + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.25);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 1.3);
    });
  } catch {}
};

const fireCelebrationConfetti = () => {
  try {
    const isMobile = window.innerWidth < 640;
    const colors = ['#fffbeb', '#fef08a', '#fde047', '#f59e0b', '#d97706', '#ffffff'];
    confetti({
      particleCount: isMobile ? 55 : 85,
      spread: 78,
      startVelocity: isMobile ? 36 : 40,
      ticks: 150,
      origin: { y: 0.54 },
      colors,
      disableForReducedMotion: true,
      zIndex: 640,
    });
    setTimeout(() => {
      if (document.hidden) return;
      confetti({
        particleCount: isMobile ? 28 : 44,
        angle: 60,
        spread: 66,
        ticks: 140,
        origin: { x: 0, y: 0.62 },
        colors,
        disableForReducedMotion: true,
        zIndex: 640,
      });
      confetti({
        particleCount: isMobile ? 28 : 44,
        angle: 120,
        spread: 66,
        ticks: 140,
        origin: { x: 1, y: 0.62 },
        colors,
        disableForReducedMotion: true,
        zIndex: 640,
      });
    }, 380);
  } catch {}
};

// Graceful symmetrical golden arch ripples & filigree framing the royal vault door
const OUTER_ARCH_TRACES = [
  // Inner stepped arch echo hugging the vault silhouette
  { d: 'M 40,636 L 40,342 C 40,224 106,158 195,158 C 284,158 350,224 350,342 L 350,636', w: 1.4, opacity: 0.62, delay: 0.25, dur: 2.6 },
  // Outer sweeping cathedral arch halo
  { d: 'M 18,644 L 18,334 C 18,196 96,120 195,120 C 294,120 372,196 372,334 L 372,644', w: 1.0, opacity: 0.36, delay: 0.55, dur: 2.9 },
  // Crown apex decorative arc above the diamond keystone
  { d: 'M 96,164 C 124,116 158,92 195,92 C 232,92 266,116 294,164', w: 1.2, opacity: 0.5, delay: 1.0, dur: 2.0 },
  // Symmetrical S-curve filigree scrolls left & right of the door pillars
  { d: 'M 44,412 C 18,392 12,356 26,326 C 36,304 26,274 8,256', w: 1.15, opacity: 0.45, delay: 0.85, dur: 2.1 },
  { d: 'M 346,412 C 372,392 378,356 364,326 C 354,304 364,274 382,256', w: 1.15, opacity: 0.45, delay: 0.85, dur: 2.1 },
  { d: 'M 44,488 C 16,506 10,544 26,574 C 36,594 28,622 10,638', w: 1.1, opacity: 0.42, delay: 1.15, dur: 2.0 },
  { d: 'M 346,488 C 374,506 380,544 364,574 C 354,594 362,622 380,638', w: 1.1, opacity: 0.42, delay: 1.15, dur: 2.0 },
];

// Fine celestial sunburst rays radiating softly from behind the vault arch
const CROWN_RAYS = Array.from({ length: 13 }, (_, i) => {
  const angleDeg = -170 + i * (160 / 12); // Fan smoothly across upper half (-170° to -10°)
  const rad = (angleDeg * Math.PI) / 180;
  const cx = 195;
  const cy = 285;
  const r1 = 128;
  const r2 = i % 2 === 0 ? 255 : 212;
  return {
    x1: (cx + Math.cos(rad) * r1).toFixed(1),
    y1: (cy + Math.sin(rad) * r1).toFixed(1),
    x2: (cx + Math.cos(rad) * r2).toFixed(1),
    y2: (cy + Math.sin(rad) * r2).toFixed(1),
    w: i % 2 === 0 ? 1.15 : 0.7,
    delay: 0.6 + Math.abs(i - 6) * 0.08,
  };
});

// Subtle diamond ornaments twinkling along the outer arch halo
const HALO_DIAMONDS = [
  { cx: 195, cy: 92, r: 4.5, delay: 1.8 },
  { cx: 102, cy: 158, r: 3.2, delay: 2.1 },
  { cx: 288, cy: 158, r: 3.2, delay: 2.1 },
  { cx: 40, cy: 342, r: 3.2, delay: 2.3 },
  { cx: 350, cy: 342, r: 3.2, delay: 2.3 },
  { cx: 18, cy: 488, r: 2.6, delay: 2.5 },
  { cx: 372, cy: 488, r: 2.6, delay: 2.5 },
];

const DEFAULT_INSERT_POSE = {
  x: 1,
  y: -1,
  scale: 0.74,
  rotateX: 11,
  rotateY: -103,
  rotateZ: -47,
  hideInHole: true,
};

// Exact user-copied turn coordinates!
const DEFAULT_TURN_POSE = {
  x: 0,
  y: -2,
  scale: 0.72,
  rotateX: -95,
  rotateY: 6,
  rotateZ: 42,
  hideInHole: true,
};

// Crisp vector 4-point twinkling star SVG (memoized — zero emojis!)
const RotatingStarSVG = React.memo(function RotatingStarSVG({ size = 14, color = '#fffbe6' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className="block relative z-10">
      <path
        d="M12 0 L14.4 9.6 L24 12 L14.4 14.4 L12 24 L9.6 14.4 L0 12 L9.6 9.6 Z"
        fill={color}
      />
    </svg>
  );
});

// Pure GPU-composited starlight flare (pre-baked radial glow halo — zero CSS drop-shadow repaint lag on mobile!)
const TwinkleStarFlare = React.memo(function TwinkleStarFlare({
  size = 14,
  className = '',
  dur = 3.2,
  delay = 0,
  alt = false,
}) {
  return (
    <span
      className={`pointer-events-none absolute z-10 inline-flex items-center justify-center ${className}`}
      style={{
        width: size,
        height: size,
        willChange: 'transform, opacity',
        transform: 'translate3d(0, 0, 0)',
        animation: `${alt ? 'd31-star-b' : 'd31-star-a'} ${dur}s ease-in-out ${delay}s infinite`,
      }}
    >
      <span
        aria-hidden="true"
        className="absolute rounded-full pointer-events-none"
        style={{
          width: size * 2.2,
          height: size * 2.2,
          background:
            'radial-gradient(circle, rgba(255,253,232,0.85) 0%, rgba(255,220,100,0.34) 38%, transparent 72%)',
        }}
      />
      <RotatingStarSVG size={size} color="#fffef5" />
    </span>
  );
});

// 6 ultra-refined metallic collector's editions (zero basic flat colors!) cycled by tapping the final card
const LUXURY_CARD_PALETTES = [
  {
    name: '24K Sovereign Gold',
    bg: 'linear-gradient(145deg, #fff3a1 0%, #ffd700 22%, #e8ad00 48%, #ffe159 74%, #c98e00 100%)',
    border: '#fff7c2',
    glow: '0 0 68px rgba(255,215,0,0.52), 0 26px 64px rgba(0,0,0,0.72), inset 0 1px 0 rgba(255,255,255,0.85)',
    halo: 'radial-gradient(circle, rgba(253,224,71,0.36) 0%, rgba(245,158,11,0.18) 38%, transparent 72%)',
    backdrop: 'radial-gradient(ellipse at 50% 38%, #2e1804 0%, #140a02 48%, #040200 100%)',
    ink: '#261202',
    sub: '#4f2806',
    year: '#fffbe6',
    yearShadow: '0 3px 12px rgba(69,26,3,0.68), 0 0 24px rgba(255,248,196,0.6)',
  },
  {
    name: 'Rose Gold Imperial',
    bg: 'linear-gradient(145deg, #ffe8ef 0%, #f5b4c1 24%, #d67489 50%, #ffd3de 76%, #a64b60 100%)',
    border: '#ffebf0',
    glow: '0 0 68px rgba(244,158,176,0.52), 0 26px 64px rgba(0,0,0,0.72), inset 0 1px 0 rgba(255,255,255,0.85)',
    halo: 'radial-gradient(circle, rgba(251,192,206,0.34) 0%, rgba(190,82,108,0.18) 40%, transparent 72%)',
    backdrop: 'radial-gradient(ellipse at 50% 38%, #2e0d18 0%, #14050b 48%, #050203 100%)',
    ink: '#3a0d1b',
    sub: '#5c1f33',
    year: '#fff7fa',
    yearShadow: '0 3px 12px rgba(76,12,32,0.68), 0 0 24px rgba(255,232,240,0.6)',
  },
  {
    name: 'Champagne Platinum',
    bg: 'linear-gradient(145deg, #ffffff 0%, #f3ead5 24%, #c9bca0 50%, #faf3e4 76%, #9b8c6e 100%)',
    border: '#ffffff',
    glow: '0 0 68px rgba(245,236,214,0.5), 0 26px 64px rgba(0,0,0,0.72), inset 0 1px 0 rgba(255,255,255,0.9)',
    halo: 'radial-gradient(circle, rgba(245,236,214,0.32) 0%, rgba(168,153,121,0.16) 40%, transparent 72%)',
    backdrop: 'radial-gradient(ellipse at 50% 38%, #26221b 0%, #110f0c 48%, #040302 100%)',
    ink: '#241f16',
    sub: '#4a4030',
    year: '#ffffff',
    yearShadow: '0 3px 12px rgba(38,32,22,0.65), 0 0 24px rgba(255,252,240,0.65)',
  },
  {
    name: 'Royal Amethyst Gold',
    bg: 'linear-gradient(145deg, #f5ebff 0%, #d4b0ff 24%, #8d58d8 50%, #ebd8ff 76%, #5f2fa3 100%)',
    border: '#f4e9ff',
    glow: '0 0 68px rgba(196,154,255,0.52), 0 26px 64px rgba(0,0,0,0.72), inset 0 1px 0 rgba(255,255,255,0.85)',
    halo: 'radial-gradient(circle, rgba(212,176,255,0.34) 0%, rgba(126,68,204,0.18) 40%, transparent 72%)',
    backdrop: 'radial-gradient(ellipse at 50% 38%, #220b3b 0%, #0e041a 48%, #030106 100%)',
    ink: '#230b40',
    sub: '#401d69',
    year: '#faf5ff',
    yearShadow: '0 3px 12px rgba(46,12,84,0.68), 0 0 24px rgba(243,232,255,0.62)',
  },
  {
    name: 'Emerald Aurora Gold',
    bg: 'linear-gradient(145deg, #ecfff6 0%, #96ebc2 24%, #1fa474 50%, #ccfbe5 76%, #0f704e 100%)',
    border: '#e6fff3',
    glow: '0 0 68px rgba(110,231,183,0.48), 0 26px 64px rgba(0,0,0,0.72), inset 0 1px 0 rgba(255,255,255,0.85)',
    halo: 'radial-gradient(circle, rgba(134,239,192,0.32) 0%, rgba(16,138,94,0.18) 40%, transparent 72%)',
    backdrop: 'radial-gradient(ellipse at 50% 38%, #062b1f 0%, #02140e 48%, #010503 100%)',
    ink: '#052b1f',
    sub: '#0e4d39',
    year: '#f0fff8',
    yearShadow: '0 3px 12px rgba(4,48,34,0.68), 0 0 24px rgba(230,255,243,0.62)',
  },
  {
    name: 'Sapphire Midnight Gold',
    bg: 'linear-gradient(145deg, #eaf6ff 0%, #95d3fb 24%, #2d7cc6 50%, #cfeafe 76%, #1a4d8a 100%)',
    border: '#e6f4ff',
    glow: '0 0 68px rgba(125,211,252,0.5), 0 26px 64px rgba(0,0,0,0.72), inset 0 1px 0 rgba(255,255,255,0.85)',
    halo: 'radial-gradient(circle, rgba(147,213,251,0.32) 0%, rgba(30,96,172,0.18) 40%, transparent 72%)',
    backdrop: 'radial-gradient(ellipse at 50% 38%, #061c38 0%, #020c1a 48%, #010306 100%)',
    ink: '#071f3d',
    sub: '#143c69',
    year: '#f2faff',
    yearShadow: '0 3px 12px rgba(6,32,64,0.68), 0 0 24px rgba(234,246,255,0.62)',
  },
];

// Living 24K Gold Display surface — continuously evolving ripples, drifting light pools & live crossfading patterns!

const GoldenCardFoilPattern = React.memo(function GoldenCardFoilPattern({ variant = 'front' }) {
  const isFront = variant === 'front';
  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden z-0 rounded-3xl"
      style={{ contain: 'layout paint style', transform: 'translate3d(0, 0, 0)' }}
    >
      {/* Fine brushed gold satin base grain */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage:
            'repeating-linear-gradient(135deg, rgba(255,255,255,0.04) 0px, rgba(255,255,255,0.04) 1px, rgba(120,62,4,0.028) 1px, rgba(120,62,4,0.028) 3px)',
        }}
      />

      {/* Drifting liquid-gold aurora glow pools (pure GPU transform layers!) */}
      <div
        className="absolute -left-16 -top-12 w-56 h-56 rounded-full"
        style={{
          background: 'radial-gradient(circle, rgba(255,254,230,0.62) 0%, rgba(255,228,105,0.22) 48%, transparent 74%)',
          willChange: 'transform',
          transform: 'translate3d(0, 0, 0)',
          animation: 'd31-aura-a 9s ease-in-out infinite',
        }}
      />
      <div
        className="absolute -right-16 -bottom-12 w-60 h-60 rounded-full"
        style={{
          background: 'radial-gradient(circle, rgba(255,248,200,0.5) 0%, rgba(217,138,14,0.26) 46%, transparent 74%)',
          willChange: 'transform',
          transform: 'translate3d(0, 0, 0)',
          animation: 'd31-aura-b 11s ease-in-out infinite',
        }}
      />

      {/* LIVE CROSSFADING GOLDEN DISPLAY PATTERNS (morphs smoothly every ~4.5s inside the card!) */}
      {/* Live Layer 1: Diagonal Mirror Prism Planes */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(128deg, rgba(255,254,235,0.34) 0%, transparent 32%, rgba(168,98,8,0.14) 32.6%, rgba(255,244,175,0.24) 60%, rgba(132,70,4,0.14) 60.6%, rgba(255,250,210,0.28) 100%)',
          willChange: 'opacity',
          transform: 'translate3d(0, 0, 0)',
          animation: 'd31-live-cycle-1 18s ease-in-out infinite',
        }}
      />

      {/* Live Layer 2: Luminous Champagne Silk Waves */}
      <svg
        viewBox="0 0 300 400"
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full"
        style={{
          willChange: 'opacity',
          transform: 'translate3d(0, 0, 0)',
          animation: 'd31-live-cycle-2 18s ease-in-out infinite',
        }}
      >
        <path d="M -20,120 C 70,30 200,220 324,80" fill="none" stroke="rgba(255,253,232,0.52)" strokeWidth="2.2" />
        <path d="M -20,210 C 80,120 210,290 324,180" fill="none" stroke="rgba(255,253,232,0.36)" strokeWidth="1.4" />
        <path d="M -20,300 C 90,210 210,360 324,260" fill="none" stroke="rgba(255,253,232,0.46)" strokeWidth="1.8" />
        <path d="M -20,60 C 90,150 200,10 324,110" fill="none" stroke="rgba(146,84,6,0.18)" strokeWidth="1.2" />
      </svg>

      {/* Live Layer 3: Expanding Golden Concentric Ripple Rings (no blurred box-shadow scaling = butter smooth!) */}
      <div
        className="absolute inset-0"
        style={{
          willChange: 'opacity',
          transform: 'translate3d(0, 0, 0)',
          animation: 'd31-live-cycle-3 18s ease-in-out infinite',
        }}
      >
        {[0, 1.5, 3.0, 4.5].map((delay, i) => (
          <span
            key={i}
            className="absolute left-1/2 top-[52%] rounded-full border-[1.5px] border-[#fffbe6]/75"
            style={{
              width: '48px',
              height: '48px',
              willChange: 'transform, opacity',
              transform: 'translate3d(-50%, -50%, 0) scale(0.6)',
              animation: `d31-ripple-wave 6s ease-out ${delay}s infinite`,
            }}
          />
        ))}
      </div>

      {/* Live Layer 4: Subtle Fine Geometric Diamond Grid Glow */}
      <svg
        viewBox="0 0 300 400"
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full"
        style={{
          willChange: 'opacity',
          transform: 'translate3d(0, 0, 0)',
          animation: 'd31-live-cycle-4 18s ease-in-out infinite',
        }}
      >
        <defs>
          <pattern id={`d31LiveDiam-${variant}`} width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M20 0 L40 20 L20 40 L0 20 Z" fill="none" stroke="rgba(255,253,232,0.34)" strokeWidth="0.9" />
            <circle cx="20" cy="20" r="1.4" fill="rgba(255,253,232,0.55)" />
          </pattern>
        </defs>
        <rect x="0" y="0" width="300" height="400" fill={`url(#d31LiveDiam-${variant})`} />
      </svg>

      {/* Subtle ambient light glint sweeping across the living surface */}
      <div
        style={{
          willChange: 'transform',
          transform: 'translate3d(-140%, 0, 0) skewX(-22deg)',
          animation: 'd31-gold-foil-sheen 6.2s ease-in-out infinite',
          background:
            'linear-gradient(90deg, transparent 0%, rgba(255,255,240,0.34) 50%, transparent 100%)',
        }}
        className="absolute inset-y-0 left-0 w-24"
      />

      {/* Luminous warm halo directly behind the centerpiece 2027 */}
      {isFront && (
        <div
          className="absolute left-1/2 top-[53%] -translate-x-1/2 -translate-y-1/2 w-56 h-56 rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(255,254,230,0.48) 0%, rgba(255,232,120,0.16) 48%, transparent 74%)',
          }}
        />
      )}

      {/* 3D embossed stamped double-bevel inner rim */}
      <div
        className="absolute inset-2.5 rounded-[18px]"
        style={{
          boxShadow:
            'inset 1.5px 1.5px 0 rgba(255,253,230,0.74), inset -1.5px -1.5px 0 rgba(120,58,4,0.36), 0 0 0 1px rgba(120,58,4,0.16)',
        }}
      />
    </div>
  );
});

// Real 3D extruded Gandhi Key (memoized — stacks original GoldenKey layers along Z!)
const GoldenKey3D = React.memo(function GoldenKey3D({ size = 92, isInserted = false }) {
  const layers = [
    { z: -3.2, filter: 'brightness(0.58) saturate(1.15)' },
    { z: -1.6, filter: 'brightness(0.74) saturate(1.1)' },
    { z: 0, filter: 'brightness(0.88)' },
    { z: 1.6, filter: 'brightness(0.78) saturate(1.1)' },
    { z: 3.2, filter: 'none' },
  ];
  return (
    <div style={{ width: size, height: size, position: 'relative', transformStyle: 'preserve-3d' }}>
      {layers.map((layer) => (
        <div
          key={layer.z}
          style={{
            position: 'absolute',
            inset: 0,
            transform: `translateZ(${layer.z}px)`,
            filter: layer.filter,
            pointerEvents: 'none',
          }}
        >
          <GoldenKey size={size} isInserted={isInserted} />
        </div>
      ))}
    </div>
  );
});

export default function Dec31FinalEnding({
  isOpen,
  startAtCard = false,
  hasKey = false,
  isDarkMode = true,
  globalLang = 'english',
  forceOpenKeyTuner = false,
  onCloseKeyTuner,
}) {
  // Stages: 'forming' -> 'locked' -> 'key_intro' -> 'key_fly' -> 'key_insert' -> 'key_turn' -> 'key_thadak' -> 'opening' -> 'card'
  const [stage, setStage] = useState(startAtCard ? 'card' : 'forming');
  const [lockedLabelVisible, setLockedLabelVisible] = useState(false);
  const [doorShake, setDoorShake] = useState(false);
  const [goldFlood, setGoldFlood] = useState(0);
  const [shareCopied, setShareCopied] = useState(false);
  const [shareStarReady, setShareStarReady] = useState(false);
  const [isShareSpinning, setIsShareSpinning] = useState(false);
  const [cardPaletteIdx, setCardPaletteIdx] = useState(0);
  const [tapShimmer, setTapShimmer] = useState(false);
  const cardTapStartRef = useRef({ x: 0, y: 0, moved: false });
  const shareTimerRef = useRef(null);
  const activePalette = LUXURY_CARD_PALETTES[cardPaletteIdx];

  // Interactive Key Angle Tuner (Shortcut: Shift + K — tune Insert & Turn poses, Preview live, Copy JSON!)
  const [showKeyTuner, setShowKeyTuner] = useState(false);
  const [tunerTab, setTunerTab] = useState('insert'); // 'insert' | 'turn'
  const [insertPose, setInsertPose] = useState(DEFAULT_INSERT_POSE);
  const [turnPose, setTurnPose] = useState(DEFAULT_TURN_POSE);
  const [tunerPreviewPhase, setTunerPreviewPhase] = useState(null); // null | 'insert' | 'turn' | 'thadak'
  const [tunerCopied, setTunerCopied] = useState(false);
  const [tunerJsonFallback, setTunerJsonFallback] = useState('');
  const previewTimersRef = useRef([]);

  const activePose = tunerTab === 'insert' ? insertPose : turnPose;
  const setActivePose = (updater) => {
    if (tunerTab === 'insert') {
      setInsertPose((prev) => (typeof updater === 'function' ? updater(prev) : updater));
    } else {
      setTurnPose((prev) => (typeof updater === 'function' ? updater(prev) : updater));
    }
  };

  const clearPreviewTimers = () => {
    previewTimersRef.current.forEach(clearTimeout);
    previewTimersRef.current = [];
  };

  const runTunerPreview = () => {
    clearPreviewTimers();
    setTunerPreviewPhase('insert');
    playKeyInsertClick();
    previewTimersRef.current.push(
      setTimeout(() => {
        setTunerPreviewPhase('turn');
        playKeyTurnGrind();
      }, 650)
    );
    previewTimersRef.current.push(
      setTimeout(() => {
        setTunerPreviewPhase('thadak');
        playThadakUnlock();
        if (navigator.vibrate) navigator.vibrate([45, 22, 30]);
      }, 1450)
    );
    previewTimersRef.current.push(
      setTimeout(() => {
        setTunerPreviewPhase(null);
      }, 2400)
    );
  };

  // Interactive 3D inertia card spinner (drag/swipe left-right to whirl like a key/coin!)
  const spinAngleRef = useRef(0);
  const spinVelRef = useRef(0);
  const spinDragRef = useRef({ active: false, lastX: 0, lastTs: 0 });
  const spinCardElRef = useRef(null);

  const timersRef = useRef([]);
  const lastTapRef = useRef(0);
  const unlockStartedRef = useRef(false);
  const isTanglish = globalLang !== 'english';

  const clearTimers = () => {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
  };

  const startUnlockAndZoom = (withKeyAnim) => {
    if (unlockStartedRef.current) return;
    unlockStartedRef.current = true;
    clearTimers();
    const q = (ms, fn) => timersRef.current.push(setTimeout(fn, ms));

    const openPortal = () => {
      setStage('opening');
      playDoorOpenSweep();
      // Crisp, smooth walk through the door -> New Year 2027 card appears in ~1.1s!
      q(550, () => setGoldFlood(1));
      q(1250, () => {
        setStage('card');
        setGoldFlood(0);
        playCelebrationFanfare();
        fireCelebrationConfetti();
        if (navigator.vibrate) navigator.vibrate([32, 22, 38]);
      });
    };

    if (withKeyAnim) {
      setLockedLabelVisible(false);
      // 1) MASS Earth-like hero intro: Gandhi Key flies in from off-screen and spins 3 full stylish times!
      setStage('key_intro');
      playKeyWhoosh();
      q(1300, () => {
        // 2) Shrinks down cleanly straight to keyhole size!
        setStage('key_fly');
      });
      q(1800, () => {
        // 3) Turns edge-on into the keyhole (vertical 3D golden edge |)
        setStage('key_insert');
        playKeyInsertClick();
        if (navigator.vibrate) navigator.vibrate(14);
      });
      q(2120, () => {
        // 4) Snappy 1-2-3-4-5 clockwise ticks (0° → 450° in ~0.95s)!
        setStage('key_turn');
        playKeyTurnGrind();
      });
      q(3120, () => {
        // 5) Crisp two-stage heavy "THA-DAK!" bolt unlock snap!
        setStage('key_thadak');
        playThadakUnlock();
        if (navigator.vibrate) navigator.vibrate([52, 26, 38]);
      });
      q(3550, openPortal);
    } else {
      openPortal();
    }
  };

  const startFormation = () => {
    clearTimers();
    unlockStartedRef.current = false;
    setStage('forming');
    setLockedLabelVisible(false);
    setDoorShake(false);
    setGoldFlood(0);
    spinAngleRef.current = 0;
    spinVelRef.current = 0;
    playForgeGlow();

    const q = (ms, fn) => timersRef.current.push(setTimeout(fn, ms));
    // Slow, majestic golden crack forging -> solid royal vault door!
    q(3800, () => {
      setStage('locked');
      if (!hasKey) {
        // Non-key holders: no lock barrier — door opens smoothly after brief reveal!
        q(550, () => startUnlockAndZoom(false));
      }
    });
  };

  useEffect(() => {
    if (!isOpen) {
      clearTimers();
      clearPreviewTimers();
      return;
    }
    if (forceOpenKeyTuner) {
      clearTimers();
      unlockStartedRef.current = false;
      setShowKeyTuner(true);
      setStage('locked');
      setGoldFlood(0);
      setLockedLabelVisible(false);
      return clearTimers;
    }
    if (startAtCard) {
      setStage('card');
      setGoldFlood(0);
      fireCelebrationConfetti();
      return clearTimers;
    }
    startFormation();
    return clearTimers;
  }, [isOpen, hasKey, startAtCard, forceOpenKeyTuner]);

  // Start real soft distant firework-shower shimmer when the golden 2027 card opens (respects mute toggle!)
  useEffect(() => {
    if (!isOpen || stage !== 'card') {
      stopGoldenAmbience();
      return undefined;
    }
    startGoldenAmbience();
    return () => stopGoldenAmbience();
  }, [isOpen, stage]);

  // Delay showing the corner Share emblem ~2.2s after the golden 2027 card reveals (matching all special cards!)
  useEffect(() => {
    if (!isOpen || stage !== 'card') {
      setShareStarReady(false);
      setIsShareSpinning(false);
      if (shareTimerRef.current) clearTimeout(shareTimerRef.current);
      return undefined;
    }
    const t = setTimeout(() => setShareStarReady(true), 4500);
    return () => {
      clearTimeout(t);
      if (shareTimerRef.current) clearTimeout(shareTimerRef.current);
    };
  }, [isOpen, stage]);

  const handleShareButtonTap = () => {
    if (isShareSpinning) return;
    setShareStarReady(true); // ensure visible while rotating if tapped via hidden corner hitbox
    setIsShareSpinning(true);
    playKeyInsertClick();
    if (navigator.vibrate) navigator.vibrate([18, 12]);
    if (shareTimerRef.current) clearTimeout(shareTimerRef.current);
    // Rotate ONCE cleanly (360°) -> hide smoothly -> reappear automatically after ~8s (or tap corner anytime!)
    shareTimerRef.current = setTimeout(() => {
      setIsShareSpinning(false);
      setShareStarReady(false);
      handleShareFinale();
      shareTimerRef.current = setTimeout(() => {
        setShareStarReady(true);
      }, 8000);
    }, 760);
  };

  const handleShareFinale = async () => {
    const shareText = 'Happy New Year 2027! I completed the 100 Days Countdown 2027 calendar!';
    const shareUrl = window.location.origin;
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Happy New Year 2027', text: shareText, url: shareUrl });
        return;
      }
    } catch {}
    const payload = `${shareText} ${shareUrl}`;
    let copied = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(payload);
        copied = true;
      }
    } catch {}
    if (!copied) {
      try {
        const ta = document.createElement('textarea');
        ta.value = payload;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        copied = true;
      } catch {}
    }
    if (copied) {
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 2000);
    }
  };

  // Periodic gentle celebratory confetti shimmer + soft distant firework pop (pauses when tab is hidden!)
  useEffect(() => {
    if (!isOpen || stage !== 'card') return undefined;
    const isMobile = window.innerWidth < 640;
    const iv = setInterval(() => {
      if (document.hidden) return;
      try {
        confetti({
          particleCount: isMobile ? 16 : 24,
          angle: 60 + Math.random() * 60,
          spread: 70,
          startVelocity: isMobile ? 22 : 26,
          ticks: 135,
          origin: { x: 0.15 + Math.random() * 0.7, y: 0.28 },
          colors: ['#fffbeb', '#fef08a', '#fde047', '#f59e0b', '#d97706', '#ffffff'],
          disableForReducedMotion: true,
          zIndex: 640,
        });
        playSoftCelebrationPop();
      } catch {}
    }, 5200);
    return () => clearInterval(iv);
  }, [isOpen, stage]);

  // On-demand 60fps inertia physics for the spinning New Year card (0% idle CPU/GPU when card is resting!)
  const spinRafRef = useRef(0);
  const spinLastTsRef = useRef(0);

  const applySpinVisuals = () => {
    const el = spinCardElRef.current;
    if (!el) return;
    const angle = spinAngleRef.current;
    const rad = (angle * Math.PI) / 180;
    const facing = Math.abs(Math.cos(rad));
    // Pure GPU opacity dark shading overlay (replaces expensive CSS filter: brightness() repaint!)
    const shadeOp = ((1 - facing) * 0.34).toFixed(3);
    const sheenShift = (Math.sin(rad) * 180).toFixed(1);
    const sheenOp = Math.min(1, Math.abs(Math.sin(rad)) * 1.5).toFixed(2);
    el.style.transform = `translate3d(0, 0, 0) rotateY(${angle.toFixed(2)}deg)`;
    el.style.setProperty('--gold-shade-op', shadeOp);
    el.style.setProperty('--gold-sheen-x', `${sheenShift}%`);
    el.style.setProperty('--gold-sheen-op', sheenOp);
  };

  const stopSpinLoop = () => {
    if (spinRafRef.current) {
      cancelAnimationFrame(spinRafRef.current);
      spinRafRef.current = 0;
    }
  };

  const runSpinFrame = (ts) => {
    const dt = Math.min(0.05, Math.max(0.001, (ts - spinLastTsRef.current) / 1000));
    spinLastTsRef.current = ts;

    if (!spinDragRef.current.active) {
      spinAngleRef.current += spinVelRef.current * dt;
      // Silky natural air-friction coast-down
      spinVelRef.current *= Math.exp(-dt * 1.45);
      if (Math.abs(spinVelRef.current) < 0.8) spinVelRef.current = 0;
    }

    applySpinVisuals();

    if (spinDragRef.current.active || Math.abs(spinVelRef.current) > 0) {
      spinRafRef.current = requestAnimationFrame(runSpinFrame);
    } else {
      spinRafRef.current = 0;
    }
  };

  const startSpinLoop = () => {
    if (spinRafRef.current) return;
    spinLastTsRef.current = performance.now();
    spinRafRef.current = requestAnimationFrame(runSpinFrame);
  };

  useEffect(() => {
    if (stage !== 'card') {
      stopSpinLoop();
      return undefined;
    }
    applySpinVisuals();
    return stopSpinLoop;
  }, [stage]);

  // NO double-tap clue! First tap simply shows "Door Locked"; user discovers double-tap!
  const handleDoorTap = () => {
    if (!hasKey || stage !== 'locked') return;
    const now = performance.now();
    if (now - lastTapRef.current < 420) {
      lastTapRef.current = 0;
      startUnlockAndZoom(true);
    } else {
      lastTapRef.current = now;
      playLockedThud();
      setLockedLabelVisible(true);
      setDoorShake(true);
      setTimeout(() => setDoorShake(false), 320);
      if (navigator.vibrate) navigator.vibrate(24);
    }
  };

  const handleCardPointerDown = (e) => {
    spinDragRef.current = { active: true, lastX: e.clientX, lastTs: performance.now() };
    cardTapStartRef.current = { x: e.clientX, y: e.clientY, moved: false };
    spinVelRef.current = 0;
    startSpinLoop();
  };
  const handleCardPointerMove = (e) => {
    if (!spinDragRef.current.active) return;
    if (
      !cardTapStartRef.current.moved &&
      Math.hypot(e.clientX - cardTapStartRef.current.x, e.clientY - cardTapStartRef.current.y) > 8
    ) {
      cardTapStartRef.current.moved = true;
    }
    const now = performance.now();
    const dx = e.clientX - spinDragRef.current.lastX;
    const dt = Math.max(0.008, (now - spinDragRef.current.lastTs) / 1000);
    spinDragRef.current.lastX = e.clientX;
    spinDragRef.current.lastTs = now;
    const degDelta = dx * 0.72;
    spinAngleRef.current += degDelta;
    spinVelRef.current = Math.max(-1100, Math.min(1100, degDelta / dt));
  };
  const handleCardPointerUp = () => {
    const wasTap = spinDragRef.current.active && !cardTapStartRef.current.moved;
    spinDragRef.current.active = false;
    if (wasTap) {
      // Quick tap transforms the card into the next luxury metallic edition with a shimmer flash & soft chime!
      setCardPaletteIdx((i) => (i + 1) % LUXURY_CARD_PALETTES.length);
      setTapShimmer(true);
      setTimeout(() => setTapShimmer(false), 620);
      playKeyInsertClick();
      if (navigator.vibrate) navigator.vibrate(14);
      try {
        confetti({
          particleCount: window.innerWidth < 640 ? 14 : 20,
          spread: 70,
          startVelocity: 24,
          ticks: 110,
          origin: { y: 0.52 },
          colors: ['#ffffff', '#fef08a', '#f9a8d4', '#a7f3d0', '#c4b5fd', '#bae6fd'],
          disableForReducedMotion: true,
          zIndex: 640,
        });
      } catch {}
    } else if (Math.abs(spinVelRef.current) > 120) {
      playCardSpinWhoosh(spinVelRef.current);
    }
  };

  const sparkles = useMemo(
    () =>
      Array.from({ length: 24 }, (_, i) => ({
        id: i,
        left: `${6 + ((i * 37) % 88)}%`,
        top: `${6 + ((i * 29) % 86)}%`,
        size: i % 4 === 0 ? 4 : i % 2 === 0 ? 2.6 : 1.8,
        delay: `${(i * 0.28).toFixed(2)}s`,
        dur: `${2.4 + (i % 4) * 0.65}s`,
        color: i % 3 === 0 ? '#fef08a' : i % 3 === 1 ? '#fde047' : '#fffbeb',
      })),
    []
  );

  const floorEmbers = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => ({
        id: i,
        left: `${12 + ((i * 23) % 76)}%`,
        size: i % 3 === 0 ? 3.2 : 2,
        delay: `${(i * 0.42).toFixed(2)}s`,
        dur: `${2.8 + (i % 4) * 0.75}s`,
      })),
    []
  );

  // Original CalendarPage.jsx palette tokens for authentic New Year card restoration
  const cardBg = isDarkMode ? 'bg-neutral-900' : 'bg-white';
  const cardBorder = isDarkMode ? 'border-neutral-300' : 'border-neutral-800';
  const textPrimary = isDarkMode ? 'text-neutral-100' : 'text-neutral-800';
  const textSecondary = isDarkMode ? 'text-neutral-400' : 'text-neutral-500';
  const pillBg = isDarkMode ? 'bg-neutral-200' : 'bg-neutral-800';
  const pillText = isDarkMode ? 'text-neutral-900' : 'text-white';

  const isDoorOpen = stage === 'opening';
  const showDoorScene = stage !== 'card';
  const isSolidDoor = stage !== 'forming';
  const showKey =
    hasKey &&
    (stage === 'key_intro' ||
      stage === 'key_fly' ||
      stage === 'key_insert' ||
      stage === 'key_turn' ||
      stage === 'key_thadak');
  const isKeyInserted =
    stage === 'key_insert' || stage === 'key_turn' || stage === 'key_thadak';
  const isKeyTurnedRight = stage === 'key_turn' || stage === 'key_thadak';
  const showClosedSeam =
    stage === 'forming' ||
    stage === 'locked' ||
    stage === 'key_intro' ||
    stage === 'key_fly' ||
    stage === 'key_insert' ||
    stage === 'key_turn';

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.4 }}
          className="fixed inset-0 z-[520] overflow-hidden select-none flex items-center justify-center bg-black"
        >
          <style>{`
            @keyframes d31-crack-pulse {
              0%, 100% { opacity: 0.55; }
              50%      { opacity: 1; }
            }
            @keyframes d31-lock-shake {
              0%, 100% { transform: translate3d(0, 0, 0); }
              20%      { transform: translate3d(-5px, 0, 0); }
              45%      { transform: translate3d(5px, 0, 0); }
              70%      { transform: translate3d(-3px, 0, 0); }
            }
            @keyframes d31-beam-l {
              0%, 100% { transform: translate3d(0, 0, 0) rotate(-28deg); opacity: 0.36; }
              50%      { transform: translate3d(0, 0, 0) rotate(16deg); opacity: 0.68; }
            }
            @keyframes d31-beam-r {
              0%, 100% { transform: translate3d(0, 0, 0) rotate(28deg); opacity: 0.36; }
              50%      { transform: translate3d(0, 0, 0) rotate(-16deg); opacity: 0.68; }
            }
            @keyframes d31-sparkle {
              0%, 100% { transform: translate3d(0, 0, 0) scale(0.7); opacity: 0.2; }
              50%      { transform: translate3d(0, -8px, 0) scale(1.25); opacity: 0.95; }
            }
            @keyframes d31-gold-foil-sheen {
              0%   { transform: translate3d(-140%, 0, 0) skewX(-22deg); }
              45%  { transform: translate3d(420%, 0, 0) skewX(-22deg); }
              100% { transform: translate3d(420%, 0, 0) skewX(-22deg); }
            }
            @keyframes d31-ember-rise {
              0%   { transform: translate3d(0, 0, 0) scale(0.6); opacity: 0; }
              20%  { opacity: 0.9; }
              100% { transform: translate3d(0, -110px, 0) scale(0.2); opacity: 0; }
            }
            @keyframes d31-bokeh-float {
              0%   { transform: translate3d(0, 0, 0) scale(0.75); opacity: 0; }
              18%  { opacity: 0.34; }
              82%  { opacity: 0.24; }
              100% { transform: translate3d(0, -480px, 0) scale(1.22); opacity: 0; }
            }
            @keyframes d31-aura-a {
              0%, 100% { transform: translate3d(0, 0, 0) scale(1); }
              50%      { transform: translate3d(135px, 165px, 0) scale(1.22); }
            }
            @keyframes d31-aura-b {
              0%, 100% { transform: translate3d(0, 0, 0) scale(1); }
              50%      { transform: translate3d(-125px, -175px, 0) scale(1.18); }
            }
            @keyframes d31-ripple-wave {
              0%   { transform: translate3d(-50%, -50%, 0) scale(0.6); opacity: 0.65; }
              100% { transform: translate3d(-50%, -50%, 0) scale(5.4); opacity: 0; }
            }
            @keyframes d31-star-a {
              0%, 100% { transform: translate3d(0, 0, 0) scale(0.55) rotate(-6deg); opacity: 0.18; }
              28%      { transform: translate3d(0, 0, 0) scale(1.24) rotate(8deg); opacity: 1; }
              55%      { transform: translate3d(0, 0, 0) scale(0.72) rotate(-4deg); opacity: 0.25; }
              78%      { transform: translate3d(0, 0, 0) scale(1.06) rotate(5deg); opacity: 0.78; }
            }
            @keyframes d31-star-b {
              0%, 100% { transform: translate3d(0, 0, 0) scale(0.6) rotate(6deg); opacity: 0.2; }
              32%      { transform: translate3d(0, 0, 0) scale(1.2) rotate(-7deg); opacity: 0.96; }
              58%      { transform: translate3d(0, 0, 0) scale(0.75) rotate(4deg); opacity: 0.24; }
              80%      { transform: translate3d(0, 0, 0) scale(1.05) rotate(-5deg); opacity: 0.74; }
            }
            @keyframes d31-title-breathe {
              0%, 100% { transform: translate3d(0, 0, 0) scale(1); }
              50%      { transform: translate3d(0, 0, 0) scale(1.045); }
            }
            @keyframes d31-year-pulse {
              0%, 100% { opacity: 0.92; }
              50%      { opacity: 1; }
            }
            @keyframes d31-share-breathe {
              0%, 100% { transform: translate3d(0, 0, 0) scale(1); }
              50%      { transform: translate3d(0, 0, 0) scale(1.08); }
            }
            @keyframes d31-live-cycle-1 {
              0%, 22%  { opacity: 1; }
              30%, 92% { opacity: 0; }
              100%     { opacity: 1; }
            }
            @keyframes d31-live-cycle-2 {
              0%, 20%  { opacity: 0; }
              28%, 48% { opacity: 1; }
              56%, 100%{ opacity: 0; }
            }
            @keyframes d31-live-cycle-3 {
              0%, 46%  { opacity: 0; }
              54%, 74% { opacity: 1; }
              82%, 100%{ opacity: 0; }
            }
            @keyframes d31-live-cycle-4 {
              0%, 72%  { opacity: 0; }
              80%, 96% { opacity: 0.9; }
              100%     { opacity: 0; }
            }
            @keyframes d31-seam-breathe {
              0%, 100% { opacity: 0.45; }
              50%      { opacity: 1; }
            }
          `}</style>

          {/* ==================== STAGE 1–5: OBSIDIAN SANCTUM + GOLDEN CRACKS + ROYAL ART DECO ARCHED VAULT DOOR ==================== */}
          {showDoorScene && (
            <motion.div
              onClick={handleDoorTap}
              onDoubleClick={() => hasKey && stage === 'locked' && startUnlockAndZoom(true)}
              animate={isDoorOpen ? { scale: 5.4 } : { scale: 1 }}
              transition={isDoorOpen ? { duration: 3.25, ease: [0.4, 0.02, 0.25, 1] } : { duration: 0.2 }}
              style={{
                perspective: '1300px',
                transformOrigin: '50% 51%',
                willChange: isDoorOpen ? 'transform' : 'auto',
                transform: 'translate3d(0, 0, 0)',
              }}
              className={`absolute inset-0 bg-[#040305] flex items-center justify-center overflow-hidden ${
                hasKey && stage === 'locked' ? 'cursor-pointer' : 'pointer-events-none'
              }`}
            >
              {/* Symmetrical royal Art Deco golden archwork, crown rays & filigree framing the vault door */}
              <svg
                viewBox="0 0 390 844"
                preserveAspectRatio="xMidYMid slice"
                className="absolute inset-0 w-full h-full pointer-events-none z-0"
              >
                <defs>
                  <linearGradient id="d31ArchGoldGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#fef08a" />
                    <stop offset="48%" stopColor="#d97706" />
                    <stop offset="100%" stopColor="#78350f" stopOpacity="0.35" />
                  </linearGradient>
                  <radialGradient id="d31RayFade" cx="195" cy="285" r="240" gradientUnits="userSpaceOnUse">
                    <stop offset="45%" stopColor="#fcd34d" stopOpacity="0.58" />
                    <stop offset="78%" stopColor="#d97706" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="#78350f" stopOpacity="0" />
                  </radialGradient>
                  <radialGradient id="d31WallGlow" cx="50%" cy="51%" r="54%">
                    <stop offset="0%" stopColor="rgba(180, 83, 9, 0.22)" />
                    <stop offset="50%" stopColor="rgba(69, 26, 3, 0.08)" />
                    <stop offset="100%" stopColor="rgba(0, 0, 0, 0)" />
                  </radialGradient>
                  <radialGradient id="d31FloorGlow" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="rgba(217, 119, 6, 0.28)" />
                    <stop offset="55%" stopColor="rgba(120, 53, 15, 0.09)" />
                    <stop offset="100%" stopColor="rgba(0, 0, 0, 0)" />
                  </radialGradient>
                </defs>

                <rect x="0" y="0" width="390" height="844" fill="url(#d31WallGlow)" />

                {/* Fine celestial sunburst rays radiating softly upward behind the arch */}
                {CROWN_RAYS.map((ray, idx) => (
                  <motion.line
                    key={`ray-${idx}`}
                    x1={ray.x1}
                    y1={ray.y1}
                    x2={ray.x2}
                    y2={ray.y2}
                    stroke="url(#d31RayFade)"
                    strokeWidth={ray.w}
                    strokeLinecap="round"
                    initial={{ pathLength: 0, opacity: 0 }}
                    animate={{ pathLength: 1, opacity: 0.9 }}
                    transition={{ duration: 1.9, delay: ray.delay, ease: [0.22, 0.8, 0.3, 1] }}
                  />
                ))}

                {/* Graceful concentric arch halos & symmetrical side filigree scrolls */}
                {OUTER_ARCH_TRACES.map((tr, idx) => (
                  <motion.path
                    key={`arch-${idx}`}
                    d={tr.d}
                    fill="none"
                    stroke="url(#d31ArchGoldGrad)"
                    strokeWidth={tr.w}
                    strokeLinecap="round"
                    initial={{ pathLength: 0, opacity: 0 }}
                    animate={{ pathLength: 1, opacity: tr.opacity }}
                    transition={{ duration: tr.dur, delay: tr.delay, ease: [0.28, 0.05, 0.25, 1] }}
                  />
                ))}

                {/* Twinkling golden diamond points crowning the outer arch halo */}
                {HALO_DIAMONDS.map((dm, idx) => (
                  <motion.polygon
                    key={`dm-${idx}`}
                    points={`${dm.cx},${dm.cy - dm.r} ${dm.cx + dm.r * 0.72},${dm.cy} ${dm.cx},${dm.cy + dm.r} ${dm.cx - dm.r * 0.72},${dm.cy}`}
                    fill="#fde68a"
                    initial={{ opacity: 0, scale: 0.5 }}
                    animate={{ opacity: 0.85, scale: 1 }}
                    transition={{ duration: 0.7, delay: dm.delay }}
                    style={{
                      transformOrigin: `${dm.cx}px ${dm.cy}px`,
                      animation: isSolidDoor ? `d31-crack-pulse ${2.8 + (idx % 3) * 0.6}s ease-in-out ${idx * 0.2}s infinite` : undefined,
                    }}
                  />
                ))}

                {/* Perspective golden floor lines fanning cleanly beneath the sharp square door base */}
                <g stroke="url(#d31ArchGoldGrad)" strokeWidth="0.9" opacity="0.42">
                  <motion.line x1="18" y1="644" x2="195" y2="644" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.4, delay: 1.1 }} />
                  <motion.line x1="372" y1="644" x2="195" y2="644" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.4, delay: 1.1 }} />
                  <motion.line x1="68" y1="644" x2="16" y2="754" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.6, delay: 1.4 }} />
                  <motion.line x1="322" y1="644" x2="374" y2="754" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.6, delay: 1.4 }} />
                  <motion.line x1="130" y1="644" x2="104" y2="778" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.6, delay: 1.5 }} />
                  <motion.line x1="260" y1="644" x2="286" y2="778" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.6, delay: 1.5 }} />
                </g>

                {/* Reflective warm gold pool beneath the sharp square door threshold */}
                <motion.ellipse
                  cx="195"
                  cy="644"
                  rx="155"
                  ry="26"
                  fill="url(#d31FloorGlow)"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: isSolidDoor ? 0.95 : 0.25 }}
                  transition={{ duration: 0.9 }}
                />
              </svg>

              {/* Softly rising golden dust embers from the threshold */}
              {isSolidDoor && !isDoorOpen && (
                <div className="pointer-events-none absolute inset-x-0 bottom-[22%] h-36 z-20 overflow-hidden">
                  {floorEmbers.map((em) => (
                    <span
                      key={em.id}
                      style={{
                        left: em.left,
                        bottom: 0,
                        width: em.size,
                        height: em.size,
                        backgroundColor: '#fef08a',
                        boxShadow: '0 0 8px rgba(251,191,36,0.9)',
                        animation: `d31-ember-rise ${em.dur} ease-out ${em.delay} infinite`,
                      }}
                      className="absolute rounded-full"
                    />
                  ))}
                </div>
              )}

              {/* ========== ROYAL OBSIDIAN & ANTIQUE-GOLD ARCHED VAULT DOOR (Curved Top / Sharp Square Base) ========== */}
              <div
                style={{
                  aspectRatio: '300 / 430',
                  animation: doorShake ? 'd31-lock-shake 0.3s ease-in-out' : undefined,
                }}
                className="relative z-10 w-[min(78vw,304px,40vh)] flex items-end justify-center"
              >
                {/* Slow glowing molten-gold crack outline sketching the arched vault silhouette */}
                <svg
                  viewBox="0 0 300 430"
                  className="pointer-events-none absolute inset-0 w-full h-full z-30 overflow-visible"
                >
                  <defs>
                    <linearGradient id="d31CrackSketch" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#fde047" />
                      <stop offset="45%" stopColor="#f59e0b" />
                      <stop offset="100%" stopColor="#92400e" />
                    </linearGradient>
                  </defs>
                  {/* Outer sculpted arch outline sketching slowly */}
                  <motion.path
                    d="M 18,414 L 18,164 C 18,74 76,20 150,20 C 224,20 282,74 282,164 L 282,414 Z"
                    fill="none"
                    stroke="url(#d31CrackSketch)"
                    strokeWidth="3.6"
                    strokeLinejoin="miter"
                    initial={{ pathLength: 0, opacity: 0.92 }}
                    animate={{ pathLength: 1, opacity: isDoorOpen ? 0 : isSolidDoor ? 0.3 : 0.9 }}
                    transition={{ duration: 3.4, ease: [0.28, 0.04, 0.25, 1] }}
                    style={{ filter: 'drop-shadow(0 0 8px rgba(217,119,6,0.62))' }}
                  />
                  {/* Center seam line ONLY during initial crack forging — completely GONE before doors open! */}
                  {stage === 'forming' && (
                    <motion.line
                      x1="150"
                      y1="52"
                      x2="150"
                      y2="404"
                      stroke="#d97706"
                      strokeWidth="1.8"
                      initial={{ pathLength: 0, opacity: 0.8 }}
                      animate={{ pathLength: 1, opacity: 0.7 }}
                      transition={{ duration: 2.0, delay: 1.4, ease: 'easeOut' }}
                    />
                  )}
                </svg>

                {/* Solid Architectural Portal Frame + Carved Double Doors */}
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: isSolidDoor ? 1 : 0 }}
                  transition={{ duration: 0.55 }}
                  className="relative w-full h-full flex items-end justify-center"
                >
                  {/* Outer Fluted Stone & Antique-Gold Arch Surround (SVG) */}
                  <svg
                    viewBox="0 0 300 430"
                    className="pointer-events-none absolute inset-0 w-full h-full z-10 overflow-visible"
                    style={{
                      filter:
                        stage === 'flash'
                          ? 'drop-shadow(0 0 26px rgba(217,119,6,0.52))'
                          : 'drop-shadow(0 28px 48px rgba(0,0,0,0.94)) drop-shadow(0 0 16px rgba(180,83,9,0.22))',
                    }}
                  >
                    <defs>
                      <linearGradient id="d31BrassOuter" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#fff7d6" />
                        <stop offset="22%" stopColor="#d99f2b" />
                        <stop offset="50%" stopColor="#6b3e0a" />
                        <stop offset="78%" stopColor="#f5c95b" />
                        <stop offset="100%" stopColor="#5a3008" />
                      </linearGradient>
                      <linearGradient id="d31BrassDark" x1="0%" y1="0%" x2="0%" y2="100%">
                        <stop offset="0%" stopColor="#261b12" />
                        <stop offset="50%" stopColor="#140e0b" />
                        <stop offset="100%" stopColor="#090708" />
                      </linearGradient>
                      <linearGradient id="d31GoldLip" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#78420c" />
                        <stop offset="50%" stopColor="#fef08a" />
                        <stop offset="100%" stopColor="#78420c" />
                      </linearGradient>
                    </defs>

                    {/* Outer carved obsidian-bronze arch shell */}
                    <path
                      d="M 16,416 L 16,164 C 16,72 75,18 150,18 C 225,18 284,72 284,164 L 284,416 Z"
                      fill="url(#d31BrassDark)"
                      stroke="url(#d31BrassOuter)"
                      strokeWidth="5"
                    />
                    {/* Secondary recessed brass molding ring */}
                    <path
                      d="M 27,408 L 27,165 C 27,82 81,31 150,31 C 219,31 273,82 273,165 L 273,408 Z"
                      fill="none"
                      stroke="rgba(251,191,36,0.52)"
                      strokeWidth="1.6"
                    />
                    {/* Fluted side pilaster grooves (Left) */}
                    <line x1="21" y1="186" x2="21" y2="404" stroke="rgba(253,224,71,0.32)" strokeWidth="1" />
                    <line x1="33" y1="186" x2="33" y2="404" stroke="rgba(253,224,71,0.38)" strokeWidth="1" />
                    {/* Fluted side pilaster grooves (Right) */}
                    <line x1="279" y1="186" x2="279" y2="404" stroke="rgba(253,224,71,0.32)" strokeWidth="1" />
                    <line x1="267" y1="186" x2="267" y2="404" stroke="rgba(253,224,71,0.38)" strokeWidth="1" />

                    {/* Capital collars where the curved arch springs upward */}
                    <rect x="11" y="166" width="28" height="7" fill="url(#d31BrassOuter)" />
                    <rect x="261" y="166" width="28" height="7" fill="url(#d31BrassOuter)" />

                    {/* Sharp corner square plinth threshold base */}
                    <rect x="4" y="408" width="292" height="10" fill="url(#d31GoldLip)" />
                    <rect x="0" y="418" width="300" height="10" fill="#18120f" stroke="rgba(251,191,36,0.5)" strokeWidth="1" />

                    {/* Ornate crown keystone crest at the top apex */}
                    <polygon
                      points="150,2 167,20 159,46 141,46 133,20"
                      fill="url(#d31BrassOuter)"
                      stroke="#3f2306"
                      strokeWidth="1.2"
                    />
                    <polygon
                      points="150,11 158,24 150,37 142,24"
                      fill="#fffbeb"
                      style={{ filter: 'drop-shadow(0 0 6px rgba(254,240,138,0.95))' }}
                    />
                  </svg>

                  {/* INNER DOORWAY APERTURE (Curved top, razor-sharp square bottom) */}
                  <div
                    className="absolute left-1/2 -translate-x-1/2 z-20 flex bg-white overflow-hidden"
                    style={{
                      width: '74%',
                      height: '82.2%',
                      bottom: '5.1%',
                      borderTopLeftRadius: '999px',
                      borderTopRightRadius: '999px',
                      borderBottomLeftRadius: '0px',
                      borderBottomRightRadius: '0px',
                      boxShadow: 'inset 0 0 28px rgba(0,0,0,0.4)',
                    }}
                  >
                    {/* Seamless warm golden portal glow revealed as doors swing wide open (NO center line!) */}
                    <div
                      className="pointer-events-none absolute inset-0"
                      style={{
                        background:
                          'radial-gradient(circle at 50% 48%, #fffbeb 0%, #fef08a 28%, #f59e0b 68%, #92400e 100%)',
                      }}
                    />

                    {/* ===== LEFT CARVED OBSIDIAN-GOLD DOOR LEAF ===== */}
                    <motion.div
                      initial={{ rotateY: 0 }}
                      animate={isDoorOpen ? { rotateY: -116 } : { rotateY: 0 }}
                      transition={{ duration: 2.6, ease: [0.22, 0.78, 0.28, 1] }}
                      style={{ transformOrigin: 'left center', backfaceVisibility: 'hidden' }}
                      className="w-1/2 h-full relative"
                    >
                      <svg viewBox="0 0 112 356" preserveAspectRatio="none" className="w-full h-full block">
                        <defs>
                          <linearGradient id="d31LeafL" x1="0%" y1="0%" x2="100%" y2="0%">
                            <stop offset="0%" stopColor="#080608" />
                            <stop offset="48%" stopColor="#171216" />
                            <stop offset="86%" stopColor="#231a18" />
                            <stop offset="100%" stopColor="#352414" />
                          </linearGradient>
                          <linearGradient id="d31TrimL" x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stopColor="#fef08a" />
                            <stop offset="45%" stopColor="#d97706" />
                            <stop offset="100%" stopColor="#78350f" />
                          </linearGradient>
                          <radialGradient id="d31SunL" cx="100%" cy="100%" r="105%">
                            <stop offset="0%" stopColor="rgba(253,224,71,0.34)" />
                            <stop offset="60%" stopColor="rgba(217,119,6,0.08)" />
                            <stop offset="100%" stopColor="rgba(0,0,0,0)" />
                          </radialGradient>
                        </defs>
                        {/* Dark hammered obsidian-lacquer leaf */}
                        <rect x="0" y="0" width="112" height="356" fill="url(#d31LeafL)" />
                        {/* Subtle radial sunrise glow toward the center lock */}
                        <rect x="0" y="0" width="112" height="190" fill="url(#d31SunL)" />

                        {/* Outer gold edge trim */}
                        <rect x="5" y="12" width="103" height="338" fill="none" stroke="url(#d31TrimL)" strokeWidth="2.4" opacity="0.88" />

                        {/* Upper arched panel engraving + radiating sunburst clock rays */}
                        <path
                          d="M 16,162 L 16,86 C 16,46 52,22 108,22 L 108,162 Z"
                          fill="rgba(12,8,10,0.65)"
                          stroke="#d97706"
                          strokeWidth="1.5"
                        />
                        <g stroke="rgba(253,224,71,0.42)" strokeWidth="1.15">
                          <line x1="108" y1="162" x2="28" y2="62" />
                          <line x1="108" y1="162" x2="54" y2="34" />
                          <line x1="108" y1="162" x2="82" y2="24" />
                          <line x1="108" y1="162" x2="18" y2="104" />
                          <line x1="108" y1="162" x2="18" y2="138" />
                        </g>
                        {/* Subtle concentric arc matching lock medallion */}
                        <path d="M 48,162 A 60,60 0 0 1 108,102" fill="none" stroke="#f59e0b" strokeWidth="1.3" opacity="0.7" />
                        <path d="M 72,162 A 36,36 0 0 1 108,126" fill="none" stroke="#fef08a" strokeWidth="1.1" opacity="0.6" />

                        {/* Mid crossrail gold divider bar */}
                        <rect x="8" y="176" width="104" height="8" fill="#1b120e" stroke="url(#d31TrimL)" strokeWidth="1.2" />

                        {/* Lower Art Deco carved rectangular coffer */}
                        <rect x="16" y="198" width="88" height="138" fill="rgba(10,7,9,0.7)" stroke="#d97706" strokeWidth="1.5" />
                        <rect x="24" y="206" width="72" height="122" fill="none" stroke="rgba(253,224,71,0.34)" strokeWidth="1.1" />
                        <polyline points="24,328 60,214 96,328" fill="none" stroke="rgba(245,158,11,0.42)" strokeWidth="1.3" />
                        <line x1="60" y1="206" x2="60" y2="328" stroke="rgba(253,224,71,0.3)" strokeWidth="1.1" />

                        {/* Ornate riveted corner rosettes */}
                        <circle cx="10" cy="180" r="2.2" fill="#fde047" />
                        <circle cx="22" cy="346" r="2.2" fill="#f59e0b" />
                        <circle cx="96" cy="346" r="2.2" fill="#f59e0b" />

                        {/* Sculpted brass ring-handle knocker */}
                        <circle cx="78" cy="236" r="10.5" fill="url(#d31TrimL)" stroke="#3b1d06" strokeWidth="1.2" />
                        <circle cx="78" cy="236" r="4" fill="#1c1108" />
                        <circle cx="78" cy="252" r="12" fill="none" stroke="url(#d31TrimL)" strokeWidth="3.2" />

                        {/* Center seam inner bronze bevel (no glaring yellow line) */}
                        <line x1="111.5" y1="0" x2="111.5" y2="356" stroke="rgba(180,83,9,0.5)" strokeWidth="1" />
                      </svg>
                    </motion.div>

                    {/* ===== RIGHT CARVED OBSIDIAN-GOLD DOOR LEAF (Mirrored Symmetry) ===== */}
                    <motion.div
                      initial={{ rotateY: 0 }}
                      animate={isDoorOpen ? { rotateY: 116 } : { rotateY: 0 }}
                      transition={{ duration: 2.6, ease: [0.22, 0.78, 0.28, 1] }}
                      style={{ transformOrigin: 'right center', backfaceVisibility: 'hidden' }}
                      className="w-1/2 h-full relative"
                    >
                      <svg viewBox="0 0 112 356" preserveAspectRatio="none" className="w-full h-full block -scale-x-100">
                        <defs>
                          <linearGradient id="d31LeafR" x1="0%" y1="0%" x2="100%" y2="0%">
                            <stop offset="0%" stopColor="#080608" />
                            <stop offset="48%" stopColor="#171216" />
                            <stop offset="86%" stopColor="#231a18" />
                            <stop offset="100%" stopColor="#352414" />
                          </linearGradient>
                          <linearGradient id="d31TrimR" x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stopColor="#fef08a" />
                            <stop offset="45%" stopColor="#d97706" />
                            <stop offset="100%" stopColor="#78350f" />
                          </linearGradient>
                          <radialGradient id="d31SunR" cx="100%" cy="100%" r="105%">
                            <stop offset="0%" stopColor="rgba(253,224,71,0.34)" />
                            <stop offset="60%" stopColor="rgba(217,119,6,0.08)" />
                            <stop offset="100%" stopColor="rgba(0,0,0,0)" />
                          </radialGradient>
                        </defs>
                        <rect x="0" y="0" width="112" height="356" fill="url(#d31LeafR)" />
                        <rect x="0" y="0" width="112" height="190" fill="url(#d31SunR)" />
                        <rect x="5" y="12" width="103" height="338" fill="none" stroke="url(#d31TrimR)" strokeWidth="2.4" opacity="0.88" />
                        <path
                          d="M 16,162 L 16,86 C 16,46 52,22 108,22 L 108,162 Z"
                          fill="rgba(12,8,10,0.65)"
                          stroke="#d97706"
                          strokeWidth="1.5"
                        />
                        <g stroke="rgba(253,224,71,0.42)" strokeWidth="1.15">
                          <line x1="108" y1="162" x2="28" y2="62" />
                          <line x1="108" y1="162" x2="54" y2="34" />
                          <line x1="108" y1="162" x2="82" y2="24" />
                          <line x1="108" y1="162" x2="18" y2="104" />
                          <line x1="108" y1="162" x2="18" y2="138" />
                        </g>
                        <path d="M 48,162 A 60,60 0 0 1 108,102" fill="none" stroke="#f59e0b" strokeWidth="1.3" opacity="0.7" />
                        <path d="M 72,162 A 36,36 0 0 1 108,126" fill="none" stroke="#fef08a" strokeWidth="1.1" opacity="0.6" />
                        <rect x="8" y="176" width="104" height="8" fill="#1b120e" stroke="url(#d31TrimR)" strokeWidth="1.2" />
                        <rect x="16" y="198" width="88" height="138" fill="rgba(10,7,9,0.7)" stroke="#d97706" strokeWidth="1.5" />
                        <rect x="24" y="206" width="72" height="122" fill="none" stroke="rgba(253,224,71,0.34)" strokeWidth="1.1" />
                        <polyline points="24,328 60,214 96,328" fill="none" stroke="rgba(245,158,11,0.42)" strokeWidth="1.3" />
                        <line x1="60" y1="206" x2="60" y2="328" stroke="rgba(253,224,71,0.3)" strokeWidth="1.1" />
                        <circle cx="10" cy="180" r="2.2" fill="#fde047" />
                        <circle cx="22" cy="346" r="2.2" fill="#f59e0b" />
                        <circle cx="96" cy="346" r="2.2" fill="#f59e0b" />
                        <circle cx="78" cy="236" r="10.5" fill="url(#d31TrimR)" stroke="#3b1d06" strokeWidth="1.2" />
                        <circle cx="78" cy="236" r="4" fill="#1c1108" />
                        <circle cx="78" cy="252" r="12" fill="none" stroke="url(#d31TrimR)" strokeWidth="3.2" />
                        <line x1="111.5" y1="0" x2="111.5" y2="356" stroke="rgba(180,83,9,0.5)" strokeWidth="1" />
                      </svg>
                    </motion.div>

                    {/* Soft breathing seam ONLY while locked — vanishes before doors crack open! */}
                    {showClosedSeam && stage !== 'forming' && (
                      <div
                        className="pointer-events-none absolute left-1/2 top-0 bottom-0 w-[1.5px] -translate-x-1/2"
                        style={{
                          background:
                            'linear-gradient(180deg, rgba(180,83,9,0.08) 0%, rgba(217,119,6,0.65) 50%, rgba(180,83,9,0.22) 100%)',
                          animation: 'd31-seam-breathe 2.6s ease-in-out infinite',
                        }}
                      />
                    )}
                  </div>

                  {/* ===== REGAL ASTROLABE LOCK MEDALLION (Inner cylinder rotates RIGHT with the key!) ===== */}
                  {!isDoorOpen && (
                    <motion.div
                      initial={{ scale: 0.9, opacity: 0 }}
                      animate={{
                        scale: stage === 'key_thadak' ? [1, 1.09, 1] : 1,
                        opacity: 1,
                      }}
                      transition={{ duration: stage === 'key_thadak' ? 0.24 : 0.45 }}
                      className="pointer-events-none absolute left-1/2 top-[53.7%] -translate-x-1/2 -translate-y-1/2 z-30 w-[74px] h-[74px]"
                      style={{
                        filter:
                          stage === 'key_thadak'
                            ? 'drop-shadow(0 0 26px rgba(251,191,36,0.92))'
                            : 'drop-shadow(0 0 18px rgba(217,119,6,0.48))',
                      }}
                    >
                      <svg viewBox="0 0 80 80" className="w-full h-full">
                        <defs>
                          <radialGradient id="d31Medallion" cx="50%" cy="50%" r="50%">
                            <stop offset="0%" stopColor="#2c190a" />
                            <stop offset="68%" stopColor="#140c08" />
                            <stop offset="100%" stopColor="#090606" />
                          </radialGradient>
                          <linearGradient id="d31RingGold" x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stopColor="#fffbeb" />
                            <stop offset="40%" stopColor="#f59e0b" />
                            <stop offset="100%" stopColor="#78350f" />
                          </linearGradient>
                        </defs>
                        <circle cx="40" cy="40" r="35" fill="url(#d31Medallion)" stroke="url(#d31RingGold)" strokeWidth="3.5" />
                        <circle cx="40" cy="40" r="28" fill="none" stroke="rgba(253,224,71,0.5)" strokeWidth="1" strokeDasharray="3 4" />
                        <polygon points="40,7 43,13 40,16 37,13" fill="#fef08a" />
                        <polygon points="40,73 43,67 40,64 37,67" fill="#fef08a" />
                        <polygon points="7,40 13,37 16,40 13,43" fill="#fef08a" />
                        <polygon points="73,40 67,37 64,40 67,43" fill="#fef08a" />
                        {/* STILL keyhole cylinder — centered cleanly at (40, 38) so the key shaft locks dead-center inside it! */}
                        <circle cx="40" cy="40" r="18" fill="#070507" stroke="url(#d31RingGold)" strokeWidth="2.2" />
                        <circle cx="40" cy="38" r="5" fill="#fde047" style={{ filter: 'drop-shadow(0 0 6px #f59e0b)' }} />
                        <polygon points="37,41 43,41 44.5,52 35.5,52" fill="#fde047" style={{ filter: 'drop-shadow(0 0 6px #f59e0b)' }} />
                      </svg>
                    </motion.div>
                  )}
                </motion.div>

                {/* Simple, clean, UPRIGHT Gandhi Key (GoldenKey3D): shows normally -> glides to keyhole -> inserts -> gentle 1-axis twist -> "THA-DAK!" */}
                {showKey && (
                  <div
                    className="pointer-events-none absolute left-1/2 top-[53.7%] z-40"
                    style={{
                      width: '92px',
                      height: '92px',
                      marginLeft: '-46px',
                      marginTop: '-46px',
                      perspective: '650px',
                      filter:
                        stage === 'key_thadak'
                          ? 'drop-shadow(0 0 24px rgba(254,240,138,0.96))'
                          : 'drop-shadow(0 10px 22px rgba(0,0,0,0.78)) drop-shadow(0 0 14px rgba(251,191,36,0.72))',
                    }}
                  >
                    {/* Outer wrapper does x/y/scale + VISIBLE clockwise screen rotation (rotateZ: 0 → 90°)! */}
                    <motion.div
                      initial={{ x: '48vw', y: '-34vh', scale: 0.7, rotateZ: 0, opacity: 0 }}
                      animate={
                        stage === 'key_intro'
                          ? { x: 0, y: -14, scale: 1.72, rotateZ: 0, opacity: 1 }
                          : stage === 'key_fly'
                          ? { x: 0, y: 0, scale: 0.82, rotateZ: 0, opacity: 1 }
                          : stage === 'key_insert'
                          ? { x: 0, y: 0, scale: 0.68, rotateZ: 0, opacity: 1 }
                          : {
                              x: 0,
                              y: 0,
                              scale: 0.68,
                              rotateZ:
                                stage === 'key_turn'
                                  ? [0, 90, 180, 270, 360, 450]
                                  : 450,
                              opacity: 1,
                            }
                      }
                      transition={
                        stage === 'key_intro'
                          ? { duration: 0.72, ease: [0.22, 0.85, 0.32, 1] }
                          : stage === 'key_fly'
                          ? { duration: 0.46, ease: [0.32, 0.08, 0.25, 1] }
                          : stage === 'key_insert'
                          ? { duration: 0.3, ease: 'easeOut' }
                          : stage === 'key_turn'
                          ? { duration: 0.96, ease: 'easeInOut' }
                          : { duration: 0.18, ease: 'easeOut' }
                      }
                      style={{
                        width: '100%',
                        height: '100%',
                        transformOrigin: '50% 50%',
                        transformStyle: 'preserve-3d',
                      }}
                    >
                      {/* Inner wrapper: Earth-like 3 full self-spins (0 → 1080°) during intro, then edge-on (+78° = 1158°) for clean | → — unlock turn! */}
                      <motion.div
                        initial={{ rotateY: 0 }}
                        animate={{
                          rotateY:
                            stage === 'key_intro' || stage === 'key_fly'
                              ? 1080
                              : 1158,
                        }}
                        transition={
                          stage === 'key_intro'
                            ? { duration: 1.25, ease: [0.22, 0.78, 0.28, 1] }
                            : stage === 'key_fly'
                            ? { duration: 0.2, ease: 'linear' }
                            : { duration: 0.3, ease: 'easeOut' }
                        }
                        style={{
                          width: '100%',
                          height: '100%',
                          transformOrigin: '50% 50%',
                          transformStyle: 'preserve-3d',
                        }}
                      >
                        <GoldenKey3D size={92} isInserted={isKeyInserted} />
                      </motion.div>
                    </motion.div>
                  </div>
                )}

                {/* Live Key Angle Tuner preview (renders active Insert/Turn pose OR live Preview animation!) */}
                {showKeyTuner && (() => {
                  const previewPose =
                    tunerPreviewPhase === 'insert'
                      ? insertPose
                      : tunerPreviewPhase === 'turn' || tunerPreviewPhase === 'thadak'
                      ? turnPose
                      : activePose;
                  return (
                    <div
                      className="pointer-events-none absolute left-1/2 top-[53.7%] z-40"
                      style={{
                        width: '92px',
                        height: '92px',
                        marginLeft: '-46px',
                        marginTop: '-46px',
                        perspective: '650px',
                        filter:
                          tunerPreviewPhase === 'thadak'
                            ? 'drop-shadow(0 0 26px rgba(254,240,138,0.98))'
                            : 'drop-shadow(0 0 14px rgba(254,240,138,0.82))',
                      }}
                    >
                      <div
                        style={{
                          width: '100%',
                          height: '100%',
                          transformOrigin: '50% 50%',
                          transformStyle: 'preserve-3d',
                          transition: tunerPreviewPhase ? 'transform 0.62s cubic-bezier(0.32, 0.08, 0.25, 1)' : 'none',
                          transform: `translate(${previewPose.x}px, ${previewPose.y}px) scale(${previewPose.scale}) rotateX(${previewPose.rotateX}deg) rotateY(${previewPose.rotateY}deg) rotateZ(${previewPose.rotateZ}deg)`,
                        }}
                      >
                        <GoldenKey3D size={92} isInserted={previewPose.hideInHole} />
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* Minimal "Door Locked" pill ONLY — ZERO double-tap clue! */}
              {hasKey && stage === 'locked' && lockedLabelVisible && (
                <div className="fixed bottom-14 inset-x-0 z-30 flex justify-center pointer-events-none">
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="px-5 py-2 rounded-full bg-black/82 border border-amber-300/45 text-amber-100 text-[12px] font-bold tracking-[0.22em] uppercase backdrop-blur-sm shadow-xl"
                  >
                    Door Locked
                  </motion.div>
                </div>
              )}

              {/* Subtle warm antique-gold shimmer when forged cracks lock into the solid door (no harsh white flash) */}
              {stage === 'flash' && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: [0, 0.28, 0] }}
                  transition={{ duration: 0.55, ease: 'easeOut' }}
                  className="fixed inset-0 z-40 pointer-events-none"
                  style={{
                    background:
                      'radial-gradient(circle at 50% 52%, rgba(245,158,11,0.42) 0%, rgba(120,53,15,0.18) 38%, transparent 72%)',
                  }}
                />
              )}
            </motion.div>
          )}

              {/* Key Tuner stays completely hidden until Shift+K is pressed (clean cinematic door screen!) */}
              {showDoorScene && showKeyTuner && (
                <div className="pointer-events-auto fixed bottom-3 left-1/2 -translate-x-1/2 z-[620] w-[94vw] max-w-[360px] p-3 rounded-2xl bg-neutral-950/95 border border-amber-400/50 text-white text-[11px] shadow-2xl backdrop-blur-md space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-amber-300 uppercase tracking-wider text-[10px]">
                      Gandhi Key Tuner · Shift+K
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setTunerTab('insert')}
                        className={`px-2 py-0.5 rounded-md text-[10px] font-bold cursor-pointer ${
                          tunerTab === 'insert' ? 'bg-amber-400 text-black' : 'bg-white/10 text-amber-100'
                        }`}
                      >
                        1. Insert
                      </button>
                      <button
                        type="button"
                        onClick={() => setTunerTab('turn')}
                        className={`px-2 py-0.5 rounded-md text-[10px] font-bold cursor-pointer ${
                          tunerTab === 'turn' ? 'bg-amber-400 text-black' : 'bg-white/10 text-amber-100'
                        }`}
                      >
                        2. Turn
                      </button>
                    </div>
                  </div>

                  <label className="flex items-center justify-between text-[10px] text-amber-100/90 px-0.5">
                    <span>Hide shaft inside keyhole (isInserted)</span>
                    <input
                      type="checkbox"
                      checked={activePose.hideInHole}
                      onChange={(e) => setActivePose((t) => ({ ...t, hideInHole: e.target.checked }))}
                      className="accent-amber-400"
                    />
                  </label>

                  {[
                    ['x', -120, 120, 1],
                    ['y', -120, 120, 1],
                    ['scale', 0.2, 2.0, 0.02],
                    ['rotateX', -180, 180, 1],
                    ['rotateY', -180, 180, 1],
                    ['rotateZ', -180, 180, 1],
                  ].map(([key, min, max, step]) => (
                    <div key={key} className="flex items-center gap-1.5">
                      <span className="w-12 text-amber-200/85 font-mono text-[10px]">{key}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setActivePose((t) => ({
                            ...t,
                            [key]: Number(Math.max(min, t[key] - step).toFixed(2)),
                          }))
                        }
                        className="w-5 h-5 rounded bg-white/10 hover:bg-white/20 text-[12px] leading-none font-bold cursor-pointer"
                      >
                        -
                      </button>
                      <input
                        type="range"
                        min={min}
                        max={max}
                        step={step}
                        value={activePose[key]}
                        onChange={(e) => setActivePose((t) => ({ ...t, [key]: parseFloat(e.target.value) }))}
                        className="flex-1 accent-amber-400"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setActivePose((t) => ({
                            ...t,
                            [key]: Number(Math.min(max, t[key] + step).toFixed(2)),
                          }))
                        }
                        className="w-5 h-5 rounded bg-white/10 hover:bg-white/20 text-[12px] leading-none font-bold cursor-pointer"
                      >
                        +
                      </button>
                      <span className="w-9 text-right font-mono text-[10px]">{activePose[key]}</span>
                    </div>
                  ))}

                  <div className="flex items-center gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={runTunerPreview}
                      className="flex-1 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-[10px] uppercase tracking-wider cursor-pointer"
                    >
                      {tunerPreviewPhase ? `Playing: ${tunerPreviewPhase}` : '▶ Preview'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setInsertPose(DEFAULT_INSERT_POSE);
                        setTurnPose(DEFAULT_TURN_POSE);
                        setTunerPreviewPhase(null);
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-bold text-[10px] uppercase tracking-wider cursor-pointer"
                    >
                      Reset
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        const json = JSON.stringify({ insert: insertPose, turn: turnPose });
                        try {
                          await navigator.clipboard.writeText(json);
                        } catch {
                          setTunerJsonFallback(json);
                        }
                        setTunerCopied(true);
                        setTimeout(() => setTunerCopied(false), 1800);
                      }}
                      className="flex-1 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-black font-bold text-[10px] uppercase tracking-wider cursor-pointer"
                    >
                      {tunerCopied ? 'Copied!' : 'Copy JSON'}
                    </button>
                  </div>

                  {tunerJsonFallback && (
                    <textarea
                      readOnly
                      value={tunerJsonFallback}
                      onFocus={(e) => e.target.select()}
                      className="w-full h-12 p-1.5 rounded bg-black/80 border border-amber-400/35 text-[9px] font-mono text-amber-100"
                    />
                  )}
                </div>
              )}

              {/* Warm Radiant Golden Light Flood gliding smoothly into the Disco New Year Finale */}
          <motion.div
            initial={false}
            animate={{ opacity: goldFlood }}
            transition={{ duration: 1.1, ease: 'easeInOut' }}
            style={{
              background:
                'radial-gradient(circle at 50% 48%, #fffdf0 0%, #fde68a 38%, #f59e0b 78%, #b45309 100%)',
            }}
            className="fixed inset-0 z-[530] pointer-events-none"
          />

          {/* ==================== STAGE 6: PERMANENT GLOWING NEW YEAR 2027 CARD + FULL DISCO ARENA (NO CLOSE BUTTON!) ==================== */}
          {stage === 'card' && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.9, ease: 'easeOut' }}
              style={{
                background: activePalette.backdrop,
                transition: 'background 0.7s ease',
                paddingTop: 'max(0.75rem, env(safe-area-inset-top))',
                paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))',
                paddingLeft: 'max(1rem, env(safe-area-inset-left))',
                paddingRight: 'max(1rem, env(safe-area-inset-right))',
              }}
              className="absolute inset-0 h-[100dvh] w-full flex flex-col items-center justify-center overflow-hidden"
            >
              {/* All-Golden Sweeping Disco Light Beams across the entire screen (GPU-promoted layers!) */}
              <div
                style={{
                  transformOrigin: 'top center',
                  willChange: 'transform, opacity',
                  backfaceVisibility: 'hidden',
                  WebkitBackfaceVisibility: 'hidden',
                  animation: 'd31-beam-l 3.4s ease-in-out infinite',
                  background:
                    'linear-gradient(180deg, rgba(254, 240, 138, 0.46) 0%, rgba(245, 158, 11, 0.24) 52%, transparent 100%)',
                  clipPath: 'polygon(40% 0%, 60% 0%, 100% 100%, 0% 100%)',
                }}
                className="pointer-events-none absolute -top-6 left-[2%] sm:left-[4%] w-[44vw] max-w-[290px] h-[112dvh]"
              />
              <div
                style={{
                  transformOrigin: 'top center',
                  willChange: 'transform, opacity',
                  backfaceVisibility: 'hidden',
                  WebkitBackfaceVisibility: 'hidden',
                  animation: 'd31-beam-r 2.9s ease-in-out infinite',
                  background:
                    'linear-gradient(180deg, rgba(255, 251, 235, 0.44) 0%, rgba(217, 119, 6, 0.24) 52%, transparent 100%)',
                  clipPath: 'polygon(40% 0%, 60% 0%, 100% 100%, 0% 100%)',
                }}
                className="pointer-events-none absolute -top-6 right-[2%] sm:right-[4%] w-[44vw] max-w-[290px] h-[112dvh]"
              />
              <div
                style={{
                  transformOrigin: 'bottom center',
                  willChange: 'transform, opacity',
                  backfaceVisibility: 'hidden',
                  WebkitBackfaceVisibility: 'hidden',
                  animation: 'd31-beam-l 4.6s ease-in-out infinite reverse',
                  background:
                    'linear-gradient(0deg, rgba(253, 224, 71, 0.34) 0%, rgba(180, 83, 9, 0.16) 48%, transparent 100%)',
                  clipPath: 'polygon(0% 0%, 100% 0%, 62% 100%, 38% 100%)',
                }}
                className="pointer-events-none absolute -bottom-6 left-[12%] sm:left-[18%] w-[40vw] max-w-[260px] h-[85dvh]"
              />
              <div
                style={{
                  transformOrigin: 'bottom center',
                  willChange: 'transform, opacity',
                  backfaceVisibility: 'hidden',
                  WebkitBackfaceVisibility: 'hidden',
                  animation: 'd31-beam-r 4.2s ease-in-out infinite reverse',
                  background:
                    'linear-gradient(0deg, rgba(254, 243, 199, 0.32) 0%, rgba(245, 158, 11, 0.16) 48%, transparent 100%)',
                  clipPath: 'polygon(0% 0%, 100% 0%, 62% 100%, 38% 100%)',
                }}
                className="pointer-events-none absolute -bottom-6 right-[12%] sm:right-[18%] w-[40vw] max-w-[260px] h-[85dvh]"
              />

              {/* Dynamic metallic aura halo glowing behind the New Year 2027 card */}
              <div
                className="pointer-events-none absolute left-1/2 top-1/2 w-[92vw] max-w-[480px] aspect-square rounded-full"
                style={{
                  background: activePalette.halo,
                  contain: 'layout paint style',
                  transform: 'translate3d(-50%, -50%, 0)',
                  transition: 'background 0.7s ease',
                }}
              />

              {/* Sparkling Disco Dots (soft pre-baked radial-gradient sprites — ZERO box-shadow lag!) */}
              <div
                className="absolute inset-0 pointer-events-none overflow-hidden"
                style={{ contain: 'layout paint style' }}
              >
                {sparkles.map((sp) => {
                  const sprite = sp.size * 3.4;
                  return (
                    <span
                      key={sp.id}
                      style={{
                        left: sp.left,
                        top: sp.top,
                        width: sprite,
                        height: sprite,
                        background: `radial-gradient(circle, ${sp.color} 0%, ${sp.color}80 28%, transparent 72%)`,
                        willChange: 'transform, opacity',
                        transform: 'translate3d(0, 0, 0)',
                        animation: `d31-sparkle ${sp.dur} ease-in-out ${sp.delay} infinite`,
                      }}
                      className="absolute rounded-full"
                    />
                  );
                })}
              </div>

              {/* 3D Card enters glowing out of the golden light — responsive across every phone, landscape, tablet & desktop! */}
              <motion.div
                initial={{ scale: 0.86, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.85, ease: [0.22, 0.85, 0.32, 1] }}
                style={{
                  perspective: '1200px',
                  WebkitPerspective: '1200px',
                  WebkitTapHighlightColor: 'transparent',
                }}
                onPointerDown={handleCardPointerDown}
                onPointerMove={handleCardPointerMove}
                onPointerUp={handleCardPointerUp}
                onPointerCancel={handleCardPointerUp}
                onPointerLeave={handleCardPointerUp}
                className="relative z-20 w-full flex items-center justify-center cursor-grab active:cursor-grabbing touch-none"
              >
                <div
                  ref={spinCardElRef}
                  style={{
                    width: 'min(85vw, 360px, calc(78dvh * 0.75))',
                    transformStyle: 'preserve-3d',
                    WebkitTransformStyle: 'preserve-3d',
                    willChange: 'transform',
                    transform: 'translate3d(0, 0, 0) rotateY(0deg)',
                  }}
                  className="relative aspect-[3/4]"
                >
                  {/* ===== FRONT FACE: PURE FLOATING LUXURY 2027 CARD (NO TOP ANCHOR TABS!) ===== */}
                  <div
                    style={{
                      backfaceVisibility: 'hidden',
                      WebkitBackfaceVisibility: 'hidden',
                      transform: 'translate3d(0, 0, 0)',
                    }}
                    className="absolute inset-0"
                  >
                    <div
                      style={{
                        background: activePalette.bg,
                        borderColor: activePalette.border,
                        boxShadow: activePalette.glow,
                        contain: 'layout paint style',
                        transition: 'border-color 0.65s ease',
                      }}
                      className="w-full h-full rounded-3xl border-2 flex flex-col items-center justify-between relative z-20 p-5 sm:p-6 text-center overflow-hidden"
                    >
                      {/* Pure GPU opacity shading overlay when spinning edge-on (replaces costly filter: brightness()!) */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 rounded-3xl bg-black z-30"
                        style={{ opacity: 'var(--gold-shade-op, 0)' }}
                      />

                      {/* Tap-triggered bright crystalline shimmer flash */}
                      {tapShimmer && (
                        <motion.div
                          initial={{ opacity: 0.72 }}
                          animate={{ opacity: 0 }}
                          transition={{ duration: 0.55, ease: 'easeOut' }}
                          className="pointer-events-none absolute inset-0 z-30"
                          style={{
                            background: 'radial-gradient(circle at 50% 50%, rgba(255,255,255,0.95) 0%, rgba(255,250,210,0.4) 45%, transparent 78%)',
                          }}
                        />
                      )}
                      <GoldenCardFoilPattern variant="front" />

                      {/* Subtle sweeping light reflection only while rotating */}
                      <div
                        style={{
                          transform: 'translate3d(var(--gold-sheen-x, 145%), 0, 0) skewX(-22deg)',
                          background:
                            'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.34) 50%, transparent 100%)',
                          opacity: 'var(--gold-sheen-op, 0)',
                        }}
                        className="pointer-events-none absolute inset-y-0 left-0 w-24 z-10"
                      />

                      {/* Pure GPU natural organic starlight flares (zero drop-shadow repaint lag!) */}
                      <TwinkleStarFlare className="top-8 left-6" size={17} dur={2.9} delay={0.0} />
                      <TwinkleStarFlare className="top-28 right-6" size={12} dur={3.7} delay={1.1} alt />
                      <TwinkleStarFlare className="bottom-16 left-7" size={14} dur={4.1} delay={0.6} />
                      <TwinkleStarFlare className="bottom-16 right-7" size={16} dur={3.3} delay={1.8} alt />

                      <div className="flex flex-col items-center gap-1 w-full mt-4 sm:mt-5 z-20">
                        <h1
                          style={{ color: activePalette.ink, transition: 'color 0.65s ease' }}
                          className="text-[clamp(1.45rem,6.5vw,1.95rem)] font-black leading-none tracking-tight drop-shadow-[0_1px_0_rgba(255,255,255,0.5)]"
                        >
                          CONGRATS!
                        </h1>
                        <p
                          style={{ color: activePalette.sub, transition: 'color 0.65s ease' }}
                          className="font-bold text-[clamp(0.54rem,2.4vw,0.65rem)] uppercase tracking-[0.22em] mt-1"
                        >
                          You successfully reached
                        </p>
                      </div>

                      {/* Permanent invisible top-right Share tap zone — tap anytime even while icon is hidden! */}
                      <button
                        type="button"
                        onPointerDown={(e) => e.stopPropagation()}
                        onPointerUp={(e) => e.stopPropagation()}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleShareButtonTap();
                        }}
                        aria-label="Share New Year 2027 card"
                        style={{ WebkitTapHighlightColor: 'transparent' }}
                        className="absolute top-2.5 right-2.5 z-50 w-12 h-12 flex items-center justify-center cursor-pointer focus:outline-none touch-manipulation active:scale-90 transition-transform"
                      >
                        <AnimatePresence>
                          {shareStarReady && (
                            <motion.span
                              initial={{ opacity: 0, scale: 0.55 }}
                              animate={
                                isShareSpinning
                                  ? { opacity: 1, rotate: 360, scale: [1, 1.24, 1] }
                                  : { opacity: 1, rotate: 0, scale: 1 }
                              }
                              exit={{ opacity: 0, scale: 0.5 }}
                              transition={
                                isShareSpinning
                                  ? { duration: 0.72, ease: 'easeInOut' }
                                  : { duration: 0.42 }
                              }
                              className="inline-flex items-center justify-center relative"
                            >
                              <span
                                aria-hidden="true"
                                className="absolute w-9 h-9 rounded-full pointer-events-none"
                                style={{
                                  background:
                                    'radial-gradient(circle, rgba(255,253,230,0.65) 0%, rgba(255,220,100,0.22) 45%, transparent 72%)',
                                }}
                              />
                              <span
                                className="relative z-10 inline-flex"
                                style={
                                  isShareSpinning
                                    ? undefined
                                    : { animation: 'd31-share-breathe 2.6s ease-in-out infinite', willChange: 'transform' }
                                }
                              >
                                <Send size={19} className="text-[#fff9d6]" fill="rgba(255,245,180,0.35)" strokeWidth={2.2} />
                              </span>
                            </motion.span>
                          )}
                        </AnimatePresence>
                      </button>

                      {shareCopied && (
                        <div className="pointer-events-none absolute top-14 right-3 z-50 px-2.5 py-1 rounded-full bg-[#1a1003]/95 border border-amber-200/70 text-[#fff3a1] text-[9px] font-bold tracking-wider uppercase shadow-lg">
                          Link Copied!
                        </div>
                      )}

                      <div
                        className="flex flex-col items-center justify-center w-full my-auto z-20"
                        style={{
                          willChange: 'transform',
                          animation: 'd31-title-breathe 2.4s ease-in-out infinite',
                        }}
                      >
                        <h1
                          style={{ color: activePalette.ink, transition: 'color 0.65s ease' }}
                          className="text-[clamp(2.1rem,9.8vw,3.1rem)] font-black leading-[1] tracking-tighter drop-shadow-[0_1px_0_rgba(255,255,255,0.5)]"
                        >
                          HAPPY<br />NEW YEAR
                        </h1>
                        <span
                          className="text-[clamp(2.15rem,9.2vw,3.1rem)] font-black mt-2 tracking-[0.14em] pl-[0.14em]"
                          style={{
                            color: activePalette.year,
                            textShadow: activePalette.yearShadow,
                            willChange: 'opacity',
                            animation: 'd31-year-pulse 2.4s ease-in-out infinite',
                            transition: 'color 0.65s ease, text-shadow 0.65s ease',
                          }}
                        >
                          2027
                        </span>
                      </div>

                      <div className="flex items-center justify-center gap-2 mb-4 sm:mb-5 z-20 opacity-55">
                        <span className="h-px w-8" style={{ backgroundColor: activePalette.ink }} />
                        <span className="w-1.5 h-1.5 rotate-45" style={{ backgroundColor: activePalette.ink }} />
                        <span className="h-px w-8" style={{ backgroundColor: activePalette.ink }} />
                      </div>
                    </div>
                  </div>

                  {/* ===== BACK FACE: PURE FLOATING LUXURY BLESSING CARD (NO TOP ANCHOR TABS!) ===== */}
                  <div
                    style={{
                      backfaceVisibility: 'hidden',
                      WebkitBackfaceVisibility: 'hidden',
                      transform: 'rotateY(180deg) translate3d(0, 0, 0)',
                    }}
                    className="absolute inset-0"
                  >
                    <div
                      style={{
                        background: activePalette.bg,
                        borderColor: activePalette.border,
                        boxShadow: activePalette.glow,
                        contain: 'layout paint style',
                        transition: 'border-color 0.65s ease',
                      }}
                      className="w-full h-full rounded-3xl border-2 flex flex-col items-center justify-between p-5 sm:p-7 text-center relative z-20 overflow-hidden"
                    >
                      {/* Pure GPU opacity shading overlay when spinning edge-on */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 rounded-3xl bg-black z-30"
                        style={{ opacity: 'var(--gold-shade-op, 0)' }}
                      />

                      {tapShimmer && (
                        <motion.div
                          initial={{ opacity: 0.72 }}
                          animate={{ opacity: 0 }}
                          transition={{ duration: 0.55, ease: 'easeOut' }}
                          className="pointer-events-none absolute inset-0 z-30"
                          style={{
                            background: 'radial-gradient(circle at 50% 50%, rgba(255,255,255,0.95) 0%, rgba(255,250,210,0.4) 45%, transparent 78%)',
                          }}
                        />
                      )}
                      <GoldenCardFoilPattern variant="back" />
                      <div
                        style={{
                          transform: 'translate3d(var(--gold-sheen-x, 145%), 0, 0) skewX(-22deg)',
                          background:
                            'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.34) 50%, transparent 100%)',
                          opacity: 'var(--gold-sheen-op, 0)',
                        }}
                        className="pointer-events-none absolute inset-y-0 left-0 w-24 z-10"
                      />
                      <TwinkleStarFlare className="top-7 left-7" size={13} dur={3.4} delay={0.3} />
                      <TwinkleStarFlare className="bottom-7 right-7" size={13} dur={3.9} delay={1.4} alt />

                      <span
                        style={{ color: activePalette.sub, transition: 'color 0.65s ease' }}
                        className="text-[clamp(0.58rem,2.4vw,0.68rem)] font-black tracking-[0.28em] uppercase mt-2 z-10"
                      >
                        January 1, 2027
                      </span>

                      <div className="flex flex-col items-center z-10">
                        <h2
                          style={{ color: activePalette.ink, transition: 'color 0.65s ease' }}
                          className="text-[clamp(1.2rem,5.4vw,1.55rem)] font-black tracking-tight drop-shadow-[0_1px_0_rgba(255,255,255,0.4)]"
                        >
                          Happy New Year 2027
                        </h2>
                        <p
                          style={{ color: activePalette.sub, transition: 'color 0.65s ease' }}
                          className="mt-3 sm:mt-4 text-[clamp(0.7rem,3vw,0.82rem)] font-semibold leading-relaxed"
                        >
                          100 days complete! Wishing you endless joy, prosperity, and everything good in 2027.
                        </p>
                        <p
                          style={{ color: activePalette.ink, transition: 'color 0.65s ease' }}
                          className="mt-2.5 sm:mt-3 text-[clamp(0.68rem,2.9vw,0.79rem)] font-bold leading-relaxed"
                        >
                          100 days calendar-a mudichadhuku romba nandri! 2027-a sandhoshama kondadunga. Ungalukku ella valamum serndhu, nalladhe nadakka ennoda manamarndha vaazhthukkal!
                        </p>
                        <div className="my-3.5 sm:my-5 h-px w-16 opacity-40" style={{ backgroundColor: activePalette.ink }} />
                        <p
                          className="text-[clamp(0.9rem,4vw,1.05rem)] font-black tracking-wide"
                          style={{
                            color: activePalette.year,
                            textShadow: activePalette.yearShadow,
                            transition: 'color 0.65s ease, text-shadow 0.65s ease',
                          }}
                        >
                          You are the final touch.
                        </p>
                      </div>

                      <span
                        style={{ color: activePalette.sub, transition: 'color 0.65s ease' }}
                        className="text-[clamp(0.54rem,2.2vw,0.62rem)] font-extrabold tracking-[0.24em] uppercase z-10"
                      >
                        Welcome 2027
                      </span>
                    </div>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
