import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Volume2, VolumeX } from 'lucide-react';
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

// Cheerful, warm, sparkling celesta / harp celebratory arpeggio loop (ZERO whining drone!)
let ambienceHandle = null;
const stopGoldenAmbience = () => {
  if (!ambienceHandle) return;
  try {
    if (ambienceHandle.intervalId) clearInterval(ambienceHandle.intervalId);
  } catch {}
  ambienceHandle = null;
};

const playSparkleNote = (ctx, freq, startOffset, duration = 0.72, vol = 0.042) => {
  try {
    const t = ctx.currentTime + startOffset;
    // Soft bell/celesta fundamental + gentle crystalline harmonic overtone
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const g = ctx.createGain();
    osc1.type = 'sine';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, t);
    osc2.frequency.setValueAtTime(freq * 2, t);
    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.18, t);

    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);

    osc1.connect(g);
    osc2.connect(g2);
    g2.connect(g);
    g.connect(ctx.destination);
    osc1.start(t);
    osc2.start(t);
    osc1.stop(t + duration + 0.05);
    osc2.stop(t + duration + 0.05);
  } catch {}
};

const startGoldenAmbience = () => {
  stopGoldenAmbience();
  try {
    const ctx = getAudioCtx();
    if (!ctx) return;

    // Uplifting festive New Year chord progressions (C -> G -> Am -> F)
    const chords = [
      [523.25, 659.25, 783.99, 1046.5, 783.99, 659.25], // C major sparkle
      [587.33, 739.99, 880.0, 1174.66, 880.0, 739.99],  // D major lift (joyful!)
      [523.25, 659.25, 783.99, 987.77, 1046.5, 783.99], // Cmaj7 shimmer
      [440.0, 523.25, 659.25, 783.99, 659.25, 523.25],  // Warm Am7 resolve
    ];
    let chordIdx = 0;

    const playBar = () => {
      const activeCtx = getAudioCtx();
      if (!activeCtx) return;
      const notes = chords[chordIdx % chords.length];
      chordIdx += 1;
      // Gentle plucked harp bass root note
      playSparkleNote(activeCtx, notes[0] * 0.5, 0, 1.35, 0.036);
      // Light dancing twinkling melody notes
      notes.forEach((f, i) => {
        playSparkleNote(activeCtx, f, i * 0.34, 0.85, i === 3 ? 0.044 : 0.032);
      });
    };

    playBar();
    const intervalId = setInterval(playBar, 2250);
    ambienceHandle = { intervalId };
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
    const colors = ['#fffbeb', '#fef08a', '#fde047', '#f59e0b', '#d97706', '#ffffff'];
    confetti({ particleCount: 90, spread: 80, startVelocity: 40, origin: { y: 0.54 }, colors, zIndex: 640 });
    setTimeout(() => {
      confetti({ particleCount: 50, angle: 60, spread: 68, origin: { x: 0, y: 0.62 }, colors, zIndex: 640 });
      confetti({ particleCount: 50, angle: 120, spread: 68, origin: { x: 1, y: 0.62 }, colors, zIndex: 640 });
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

// Crisp vector 4-point twinkling star SVG (slowly rotates in a seamless loop — zero emojis!)
function RotatingStarSVG({ size = 14, color = '#fffbe6' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className="block">
      <path
        d="M12 0 L14.4 9.6 L24 12 L14.4 14.4 L12 24 L9.6 14.4 L0 12 L9.6 9.6 Z"
        fill={color}
      />
    </svg>
  );
}

const CARD_DESIGN_NAMES = [
  'Banknote Filigree',
  'Art Deco Sunburst',
  'Royal Arch Portal',
  'Swiss Wave Guilloché',
  'Imperial Lotus Mandala',
  'Diamond Prism Facets',
  'Celestial Star Map',
  'Greek Key Meander',
  'Satin Metal Minimal',
  'Hexagon Honeycomb',
  'Victorian Cameo Lace',
  'Champagne Silk Ribbons',
  'Chronometer Watch Dial',
  'Executive Pinstripe',
  'Royal Crown Crest',
];

// 15 completely distinct luxury 24K gold card foil designs for live user selection!
function GoldenCardFoilPattern({ patternIndex = 0, idPrefix = 'f', variant = 'front' }) {
  const uid = `${idPrefix}-${patternIndex}`;
  const isFront = variant === 'front';

  switch (patternIndex % 15) {
    // #1 Banknote Filigree (peacock corner fans, pearl-bead border, guilloché waves, rosette)
    case 0: {
      const sideWaveL = Array.from({ length: 14 }, (_, i) => `M 19,${56 + i * 21} Q 25,${66.5 + i * 21} 19,${77 + i * 21}`).join(' ');
      const sideWaveL2 = Array.from({ length: 14 }, (_, i) => `M 25,${56 + i * 21} Q 19,${66.5 + i * 21} 25,${77 + i * 21}`).join(' ');
      return (
        <svg viewBox="0 0 300 400" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 w-full h-full z-0">
          <rect x="11" y="11" width="278" height="378" rx="18" fill="none" stroke="rgba(38,18,2,0.34)" strokeWidth="1.4" />
          <rect x="15" y="15" width="270" height="370" rx="15" fill="none" stroke="rgba(255,252,226,0.44)" strokeWidth="0.85" />
          <rect x="29" y="29" width="242" height="342" rx="10" fill="none" stroke="rgba(42,20,2,0.22)" strokeWidth="0.9" strokeDasharray="1.8 4.2" strokeLinecap="round" />
          <g fill="none" stroke="rgba(42,20,2,0.28)" strokeWidth="0.75">
            <path d={sideWaveL} />
            <path d={sideWaveL2} opacity="0.6" />
            <g transform="translate(300,0) scale(-1,1)">
              <path d={sideWaveL} />
              <path d={sideWaveL2} opacity="0.6" />
            </g>
          </g>
          {['translate(11,11)', 'translate(289,11) scale(-1,1)', 'translate(11,389) scale(1,-1)', 'translate(289,389) scale(-1,-1)'].map((tr, cIdx) => (
            <g key={cIdx} transform={tr} fill="none">
              <path d="M 0,48 A 48,48 0 0 0 48,0" stroke="rgba(42,20,2,0.24)" strokeWidth="1.15" />
              <path d="M 0,34 A 34,34 0 0 0 34,0" stroke="rgba(255,252,226,0.45)" strokeWidth="0.85" />
              {Array.from({ length: 7 }, (_, r) => {
                const a = (r * 15 * Math.PI) / 180;
                return <line key={r} x1={(Math.cos(a) * 10).toFixed(1)} y1={(Math.sin(a) * 10).toFixed(1)} x2={(Math.cos(a) * 46).toFixed(1)} y2={(Math.sin(a) * 46).toFixed(1)} stroke="rgba(42,20,2,0.16)" strokeWidth="0.7" />;
              })}
              <circle cx="14" cy="14" r="2.8" fill="rgba(42,20,2,0.28)" />
            </g>
          ))}
          {isFront && (
            <g transform="translate(150,206)" fill="none">
              <circle r="102" stroke="rgba(42,20,2,0.12)" strokeWidth="0.9" />
              <circle r="92" stroke="rgba(255,252,226,0.34)" strokeWidth="0.8" strokeDasharray="2 6" />
              {Array.from({ length: 24 }, (_, i) => {
                const a = (i * 15 * Math.PI) / 180;
                return <line key={i} x1={(Math.cos(a) * 78).toFixed(1)} y1={(Math.sin(a) * 78).toFixed(1)} x2={(Math.cos(a) * (i % 2 === 0 ? 112 : 98)).toFixed(1)} y2={(Math.sin(a) * (i % 2 === 0 ? 112 : 98)).toFixed(1)} stroke="rgba(42,20,2,0.14)" strokeWidth={i % 2 === 0 ? '0.9' : '0.6'} />;
              })}
            </g>
          )}
        </svg>
      );
    }

    // #2 Art Deco Sunburst (Chrysler-style bold geometric fan & stepped frame)
    case 1:
      return (
        <svg viewBox="0 0 300 400" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 w-full h-full z-0">
          <rect x="12" y="12" width="276" height="376" rx="16" fill="none" stroke="rgba(36,18,2,0.38)" strokeWidth="1.6" />
          <path d="M 30,22 L 270,22 L 278,30 L 278,370 L 270,378 L 30,378 L 22,370 L 22,30 Z" fill="none" stroke="rgba(36,18,2,0.22)" strokeWidth="1" />
          {/* Top dramatic sunburst fan */}
          <g stroke="rgba(36,18,2,0.22)" strokeWidth="1">
            {Array.from({ length: 19 }, (_, i) => {
              const a = ((-175 + i * (170 / 18)) * Math.PI) / 180;
              return <line key={i} x1="150" y1="200" x2={(150 + Math.cos(a) * 210).toFixed(1)} y2={(200 + Math.sin(a) * 210).toFixed(1)} />;
            })}
          </g>
          {/* Lower stepped Chrysler chevron fan */}
          <g fill="none" stroke="rgba(36,18,2,0.24)" strokeWidth="1.2">
            <polyline points="22,360 150,248 278,360" />
            <polyline points="42,378 150,280 258,378" />
            <polyline points="72,378 150,310 228,378" />
            <polyline points="104,378 150,338 196,378" />
          </g>
          {/* Stepped top corner blocks */}
          {['translate(12,12)', 'translate(288,12) scale(-1,1)'].map((t, i) => (
            <g key={i} transform={t} fill="rgba(36,18,2,0.16)">
              <rect x="0" y="0" width="38" height="8" />
              <rect x="0" y="10" width="24" height="6" />
              <rect x="0" y="18" width="12" height="6" />
            </g>
          ))}
        </svg>
      );

    // #3 Royal Arch Portal (curved-top / sharp-bottom arch + keystone)
    case 2:
      return (
        <svg viewBox="0 0 300 400" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 w-full h-full z-0">
          <path d="M 18,378 L 18,148 C 18,68 74,20 150,20 C 226,20 282,68 282,148 L 282,378 Z" fill="none" stroke="rgba(36,18,2,0.36)" strokeWidth="1.6" />
          <path d="M 28,370 L 28,150 C 28,78 80,30 150,30 C 220,30 272,78 272,150 L 272,370 Z" fill="none" stroke="rgba(255,252,226,0.44)" strokeWidth="0.9" />
          <line x1="12" y1="378" x2="288" y2="378" stroke="rgba(36,18,2,0.36)" strokeWidth="1.6" />
          <polygon points="150,8 160,20 154,36 146,36 140,20" fill="rgba(42,20,2,0.24)" />
          <polygon points="150,14 155,22 150,30 145,22" fill="rgba(255,252,226,0.72)" />
          <g fill="none" stroke="rgba(42,20,2,0.16)" strokeWidth="0.9">
            <polyline points="42,362 88,268 134,362" />
            <polyline points="166,362 212,268 258,362" />
          </g>
        </svg>
      );

    // #4 Swiss Wave Guilloché (flowing horizontal interlocking sine waves)
    case 3:
      return (
        <svg viewBox="0 0 300 400" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 w-full h-full z-0">
          <g fill="none" stroke="rgba(36,18,2,0.15)" strokeWidth="0.8">
            {Array.from({ length: 18 }, (_, i) => {
              const y = 26 + i * 21;
              return (
                <path
                  key={i}
                  d={`M -10,${y} C 60,${y - 18} 120,${y + 18} 180,${y - 18} C 240,${y + 18} 290,${y - 12} 310,${y}`}
                />
              );
            })}
          </g>
          <rect x="14" y="14" width="272" height="372" rx="18" fill="none" stroke="rgba(36,18,2,0.34)" strokeWidth="1.5" />
          <rect x="20" y="20" width="260" height="360" rx="14" fill="none" stroke="rgba(255,252,226,0.45)" strokeWidth="0.8" />
        </svg>
      );

    // #5 Imperial Lotus Mandala (concentric layered sacred petal rings)
    case 4:
      return (
        <svg viewBox="0 0 300 400" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 w-full h-full z-0">
          <g transform="translate(150,200)" fill="none" stroke="rgba(36,18,2,0.2)">
            {Array.from({ length: 12 }, (_, i) => (
              <ellipse key={i} rx="28" ry="118" transform={`rotate(${i * 15})`} strokeWidth="0.85" />
            ))}
            <circle r="118" strokeWidth="1.1" />
            <circle r="86" strokeWidth="0.8" strokeDasharray="3 4" />
            <circle r="54" strokeWidth="0.7" stroke="rgba(255,252,226,0.42)" />
          </g>
          <rect x="14" y="14" width="272" height="372" rx="18" fill="none" stroke="rgba(36,18,2,0.32)" strokeWidth="1.3" />
        </svg>
      );

    // #6 Diamond Prism Facets (crystalline low-poly luxury triangle mesh)
    case 5: {
      const meshId = `d31Diam-${uid}`;
      return (
        <svg viewBox="0 0 300 400" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 w-full h-full z-0">
          <defs>
            <pattern id={meshId} width="60" height="60" patternUnits="userSpaceOnUse">
              <polygon points="30,0 60,30 30,60 0,30" fill="none" stroke="rgba(36,18,2,0.16)" strokeWidth="0.8" />
              <polygon points="30,0 60,30 30,30" fill="rgba(255,252,226,0.12)" />
              <polygon points="30,60 0,30 30,30" fill="rgba(42,20,2,0.06)" />
            </pattern>
          </defs>
          <rect x="0" y="0" width="300" height="400" fill={`url(#${meshId})`} />
          <rect x="14" y="14" width="272" height="372" rx="18" fill="none" stroke="rgba(36,18,2,0.34)" strokeWidth="1.5" />
          <polygon points="150,48 252,200 150,352 48,200" fill="none" stroke="rgba(255,252,226,0.48)" strokeWidth="1.1" />
        </svg>
      );
    }

    // #7 Celestial Star Map (astronomy orbits, dashed ecliptic arcs & constellation nodes)
    case 6:
      return (
        <svg viewBox="0 0 300 400" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 w-full h-full z-0">
          <g fill="none" stroke="rgba(36,18,2,0.22)">
            <ellipse cx="150" cy="200" rx="135" ry="62" transform="rotate(-24 150 200)" strokeWidth="0.9" />
            <ellipse cx="150" cy="200" rx="125" ry="48" transform="rotate(32 150 200)" strokeWidth="0.75" strokeDasharray="3 5" />
            <circle cx="150" cy="200" r="118" strokeWidth="0.8" strokeDasharray="2 6" />
            {/* Constellation lines */}
            <polyline points="46,72 88,48 134,64 176,42" strokeWidth="0.8" opacity="0.7" />
            <polyline points="254,328 210,352 162,334 122,358" strokeWidth="0.8" opacity="0.7" />
          </g>
          {[[46, 72], [88, 48], [134, 64], [176, 42], [254, 328], [210, 352], [162, 334], [122, 358]].map(([cx, cy], i) => (
            <circle key={i} cx={cx} cy={cy} r="2.6" fill="rgba(255,252,226,0.85)" stroke="rgba(36,18,2,0.35)" strokeWidth="0.8" />
          ))}
          <rect x="14" y="14" width="272" height="372" rx="18" fill="none" stroke="rgba(36,18,2,0.32)" strokeWidth="1.2" />
        </svg>
      );

    // #8 Greek Key Meander (classic luxury geometric border + inner frame)
    case 7: {
      const topBar = Array.from({ length: 12 }, (_, i) => {
        const x = 30 + i * 20;
        return `M ${x},26 h 14 v -10 h -8 v 6 h 4`;
      }).join(' ');
      const botBar = Array.from({ length: 12 }, (_, i) => {
        const x = 30 + i * 20;
        return `M ${x},374 h 14 v 10 h -8 v -6 h 4`;
      }).join(' ');
      return (
        <svg viewBox="0 0 300 400" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 w-full h-full z-0">
          <g fill="none" stroke="rgba(36,18,2,0.34)" strokeWidth="1.3" strokeLinecap="square">
            <path d={topBar} />
            <path d={botBar} />
          </g>
          <rect x="16" y="34" width="268" height="332" rx="6" fill="none" stroke="rgba(36,18,2,0.28)" strokeWidth="1.2" />
          <rect x="22" y="40" width="256" height="320" rx="4" fill="none" stroke="rgba(255,252,226,0.4)" strokeWidth="0.8" />
        </svg>
      );
    }

    // #9 Satin Metal Minimal (ultra-clean modern brushed Apple/Amex gold card)
    case 8:
      return (
        <svg viewBox="0 0 300 400" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 w-full h-full z-0">
          <polygon points="0,0 135,0 300,255 300,400 180,400 0,150" fill="rgba(255,255,255,0.09)" />
          <rect x="16" y="16" width="268" height="368" rx="16" fill="none" stroke="rgba(255,252,226,0.48)" strokeWidth="1" />
          <rect x="17" y="17" width="266" height="366" rx="15" fill="none" stroke="rgba(36,18,2,0.22)" strokeWidth="0.7" />
        </svg>
      );

    // #10 Hexagon Honeycomb (sleek geometric honeycomb gold matrix)
    case 9: {
      const hexId = `d31Hex-${uid}`;
      return (
        <svg viewBox="0 0 300 400" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 w-full h-full z-0">
          <defs>
            <pattern id={hexId} width="32" height="28" patternUnits="userSpaceOnUse">
              <path d="M 8,0 L 24,0 L 32,14 L 24,28 L 8,28 L 0,14 Z" fill="none" stroke="rgba(36,18,2,0.16)" strokeWidth="0.8" />
            </pattern>
          </defs>
          <rect x="12" y="12" width="276" height="376" rx="18" fill={`url(#${hexId})`} stroke="rgba(36,18,2,0.34)" strokeWidth="1.4" />
        </svg>
      );
    }

    // #11 Victorian Cameo Lace (oval center frame + delicate scalloped inner ring)
    case 10:
      return (
        <svg viewBox="0 0 300 400" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 w-full h-full z-0">
          <ellipse cx="150" cy="200" rx="116" ry="158" fill="none" stroke="rgba(36,18,2,0.28)" strokeWidth="1.3" />
          <ellipse cx="150" cy="200" rx="108" ry="148" fill="none" stroke="rgba(255,252,226,0.48)" strokeWidth="0.9" strokeDasharray="4 4" />
          <ellipse cx="150" cy="200" rx="98" ry="136" fill="none" stroke="rgba(36,18,2,0.16)" strokeWidth="0.8" />
          <rect x="14" y="14" width="272" height="372" rx="18" fill="none" stroke="rgba(36,18,2,0.28)" strokeWidth="1.1" />
          <g fill="rgba(36,18,2,0.22)">
            <circle cx="32" cy="32" r="4" />
            <circle cx="268" cy="32" r="4" />
            <circle cx="32" cy="368" r="4" />
            <circle cx="268" cy="368" r="4" />
          </g>
        </svg>
      );

    // #12 Champagne Silk Ribbons (flowing diagonal celebration arcs)
    case 11:
      return (
        <svg viewBox="0 0 300 400" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 w-full h-full z-0">
          <g fill="none" strokeLinecap="round">
            <path d="M -30,310 Q 120,165 330,225" stroke="rgba(255,252,226,0.52)" strokeWidth="6" />
            <path d="M -30,318 Q 120,173 330,233" stroke="rgba(36,18,2,0.24)" strokeWidth="1.2" />
            <path d="M -30,108 Q 160,12 330,130" stroke="rgba(255,252,226,0.44)" strokeWidth="5" />
            <path d="M -30,116 Q 160,20 330,138" stroke="rgba(36,18,2,0.22)" strokeWidth="1" />
            <path d="M -30,350 Q 150,245 330,285" stroke="rgba(36,18,2,0.14)" strokeWidth="0.9" />
          </g>
          <rect x="14" y="14" width="272" height="372" rx="18" fill="none" stroke="rgba(36,18,2,0.3)" strokeWidth="1.2" />
        </svg>
      );

    // #13 Chronometer Watch Dial (luxury degree tick bezel + cardinal indices)
    case 12:
      return (
        <svg viewBox="0 0 300 400" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 w-full h-full z-0">
          <g transform="translate(150,200)" stroke="rgba(36,18,2,0.24)">
            <circle r="118" fill="none" strokeWidth="1.2" />
            <circle r="108" fill="none" strokeWidth="0.7" />
            {Array.from({ length: 60 }, (_, i) => {
              const a = (i * 6 * Math.PI) / 180;
              const isHr = i % 5 === 0;
              const r1 = isHr ? 100 : 108;
              return (
                <line
                  key={i}
                  x1={(Math.cos(a) * r1).toFixed(1)}
                  y1={(Math.sin(a) * r1).toFixed(1)}
                  x2={(Math.cos(a) * 116).toFixed(1)}
                  y2={(Math.sin(a) * 116).toFixed(1)}
                  strokeWidth={isHr ? '1.6' : '0.7'}
                />
              );
            })}
          </g>
          <rect x="14" y="14" width="272" height="372" rx="18" fill="none" stroke="rgba(36,18,2,0.3)" strokeWidth="1.2" />
        </svg>
      );

    // #14 Executive Pinstripe (tailored diagonal brushed tuxedo pinstripes)
    case 13: {
      const pinId = `d31Pin-${uid}`;
      return (
        <svg viewBox="0 0 300 400" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 w-full h-full z-0">
          <defs>
            <pattern id={pinId} width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(-35)">
              <line x1="0" y1="0" x2="0" y2="12" stroke="rgba(36,18,2,0.12)" strokeWidth="1" />
              <line x1="6" y1="0" x2="6" y2="12" stroke="rgba(255,252,226,0.2)" strokeWidth="0.6" />
            </pattern>
          </defs>
          <rect x="12" y="12" width="276" height="376" rx="16" fill={`url(#${pinId})`} stroke="rgba(36,18,2,0.36)" strokeWidth="1.6" />
          <rect x="20" y="20" width="260" height="360" rx="12" fill="none" stroke="rgba(255,252,226,0.42)" strokeWidth="0.9" />
        </svg>
      );
    }

    // #15 Royal Crown Crest (notched shield frame, diagonal corner rays & brass studs)
    case 14:
    default:
      return (
        <svg viewBox="0 0 300 400" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 w-full h-full z-0">
          <path d="M 32,14 L 268,14 L 286,32 L 286,368 L 268,386 L 32,386 L 14,368 L 14,32 Z" fill="none" stroke="rgba(36,18,2,0.36)" strokeWidth="1.5" />
          <path d="M 38,22 L 262,22 L 278,38 L 278,362 L 262,378 L 38,378 L 22,362 L 22,38 Z" fill="none" stroke="rgba(255,252,226,0.45)" strokeWidth="0.9" />
          {/* Top royal miniature crown emblem */}
          <g transform="translate(150,24)" fill="rgba(42,20,2,0.28)" stroke="rgba(255,252,226,0.5)" strokeWidth="0.6">
            <polygon points="-14,6 -16,-4 -7,1 0,-8 7,1 16,-4 14,6" />
          </g>
          {/* Corner diamond rivets */}
          {[[32, 32], [268, 32], [32, 368], [268, 368]].map(([cx, cy], i) => (
            <polygon key={i} points={`${cx},${cy - 5} ${cx + 5},${cy} ${cx},${cy + 5} ${cx - 5},${cy}`} fill="rgba(42,20,2,0.28)" stroke="rgba(255,252,226,0.5)" strokeWidth="0.7" />
          ))}
          <g stroke="rgba(36,18,2,0.16)" strokeWidth="0.85">
            <line x1="22" y1="88" x2="88" y2="22" />
            <line x1="278" y1="88" x2="212" y2="22" />
            <line x1="22" y1="312" x2="88" y2="378" />
            <line x1="278" y1="312" x2="212" y2="378" />
          </g>
        </svg>
      );
  }
}

// Real 3D extruded Gandhi Key (stacks original GoldenKey layers along Z so edge-on view shows a thick solid golden blade!)
function GoldenKey3D({ size = 92, isInserted = false }) {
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
}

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
  const [ambienceMuted, setAmbienceMuted] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);
  const [shareStarReady, setShareStarReady] = useState(false);
  const [isShareSpinning, setIsShareSpinning] = useState(false);
  const [designIdx, setDesignIdx] = useState(0);
  const [designSwipeX, setDesignSwipeX] = useState(null);
  const shareTimerRef = useRef(null);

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

  // Keyboard Left/Right arrow navigation to flip quickly through all 15 card designs
  useEffect(() => {
    if (!isOpen || stage !== 'card') return undefined;
    const onKey = (e) => {
      if (e.key === 'ArrowRight') {
        setDesignIdx((i) => (i + 1) % CARD_DESIGN_NAMES.length);
      } else if (e.key === 'ArrowLeft') {
        setDesignIdx((i) => (i - 1 + CARD_DESIGN_NAMES.length) % CARD_DESIGN_NAMES.length);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, stage]);

  // Start joyful sparkling celesta/harp ambience when the golden 2027 card opens (respects mute toggle!)
  useEffect(() => {
    if (!isOpen || stage !== 'card' || ambienceMuted) {
      stopGoldenAmbience();
      return undefined;
    }
    startGoldenAmbience();
    return () => stopGoldenAmbience();
  }, [isOpen, stage, ambienceMuted]);

  // Delay showing the corner Share emblem ~2.2s after the golden 2027 card reveals (matching all special cards!)
  useEffect(() => {
    if (!isOpen || stage !== 'card') {
      setShareStarReady(false);
      setIsShareSpinning(false);
      if (shareTimerRef.current) clearTimeout(shareTimerRef.current);
      return undefined;
    }
    const t = setTimeout(() => setShareStarReady(true), 2200);
    return () => {
      clearTimeout(t);
      if (shareTimerRef.current) clearTimeout(shareTimerRef.current);
    };
  }, [isOpen, stage]);

  const handleShareButtonTap = () => {
    if (isShareSpinning) return;
    setIsShareSpinning(true);
    playKeyInsertClick();
    if (navigator.vibrate) navigator.vibrate([18, 12]);
    shareTimerRef.current = setTimeout(() => {
      setIsShareSpinning(false);
      handleShareFinale();
    }, 950);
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

  // Periodic gentle celebratory confetti shimmer while enjoying the final disco New Year card
  useEffect(() => {
    if (!isOpen || stage !== 'card') return undefined;
    const iv = setInterval(() => {
      try {
        confetti({
          particleCount: 24,
          angle: 60 + Math.random() * 60,
          spread: 72,
          startVelocity: 26,
          origin: { x: 0.15 + Math.random() * 0.7, y: 0.28 },
          colors: ['#fffbeb', '#fef08a', '#fde047', '#f59e0b', '#d97706', '#ffffff'],
          zIndex: 640,
        });
      } catch {}
    }, 5200);
    return () => clearInterval(iv);
  }, [isOpen, stage]);

  // Smooth 60fps inertia physics for the spinning New Year card (drag hard -> keeps spinning!)
  useEffect(() => {
    if (stage !== 'card') return undefined;
    let rafId = 0;
    let lastTs = performance.now();

    const tick = (ts) => {
      const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;

      if (!spinDragRef.current.active) {
        spinAngleRef.current += spinVelRef.current * dt;
        // Silky natural air-friction coast-down
        spinVelRef.current *= Math.exp(-dt * 1.45);
        if (Math.abs(spinVelRef.current) < 0.8) spinVelRef.current = 0;
      }

      if (spinCardElRef.current) {
        const angle = spinAngleRef.current;
        const rad = (angle * Math.PI) / 180;
        const facing = Math.abs(Math.cos(rad));
        const brightness = (0.7 + facing * 0.34).toFixed(3);
        const sheenShift = (Math.sin(rad) * 180).toFixed(1);
        const sheenOp = Math.min(1, Math.abs(Math.sin(rad)) * 1.6).toFixed(2);
        spinCardElRef.current.style.transform = `rotateY(${angle.toFixed(2)}deg)`;
        spinCardElRef.current.style.setProperty('--gold-bright', brightness);
        spinCardElRef.current.style.setProperty('--gold-sheen-x', `${sheenShift}%`);
        spinCardElRef.current.style.setProperty('--gold-sheen-op', sheenOp);
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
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
    spinVelRef.current = 0;
  };
  const handleCardPointerMove = (e) => {
    if (!spinDragRef.current.active) return;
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
    spinDragRef.current.active = false;
    if (Math.abs(spinVelRef.current) > 120) {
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
              0%, 100% { transform: rotate(-28deg); opacity: 0.36; }
              50%      { transform: rotate(16deg); opacity: 0.68; }
            }
            @keyframes d31-beam-r {
              0%, 100% { transform: rotate(28deg); opacity: 0.36; }
              50%      { transform: rotate(-16deg); opacity: 0.68; }
            }
            @keyframes d31-sparkle {
              0%, 100% { transform: scale(0.7); opacity: 0.2; }
              50%      { transform: scale(1.3) translate3d(0, -8px, 0); opacity: 0.95; }
            }
            @keyframes d31-gold-foil-sheen {
              0%   { transform: translateX(-140%) skewX(-22deg); }
              45%  { transform: translateX(220%) skewX(-22deg); }
              100% { transform: translateX(220%) skewX(-22deg); }
            }
            @keyframes d31-ember-rise {
              0%   { transform: translate3d(0, 0, 0) scale(0.6); opacity: 0; }
              20%  { opacity: 0.9; }
              100% { transform: translate3d(0, -110px, 0) scale(0.2); opacity: 0; }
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
              style={{ perspective: '1300px', transformOrigin: '50% 51%' }}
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
                background:
                  'radial-gradient(ellipse at 50% 38%, #2e1804 0%, #140a02 48%, #040200 100%)',
              }}
              className="absolute inset-0 flex flex-col items-center justify-center px-5 overflow-hidden"
            >
              {/* All-Golden Sweeping Disco Light Beams across the entire screen */}
              <div
                style={{
                  transformOrigin: 'top center',
                  animation: 'd31-beam-l 3.4s ease-in-out infinite',
                  background:
                    'linear-gradient(180deg, rgba(254, 240, 138, 0.46) 0%, rgba(245, 158, 11, 0.24) 52%, transparent 100%)',
                  clipPath: 'polygon(40% 0%, 60% 0%, 100% 100%, 0% 100%)',
                }}
                className="pointer-events-none absolute -top-6 left-[4%] w-72 h-[112vh]"
              />
              <div
                style={{
                  transformOrigin: 'top center',
                  animation: 'd31-beam-r 2.9s ease-in-out infinite',
                  background:
                    'linear-gradient(180deg, rgba(255, 251, 235, 0.44) 0%, rgba(217, 119, 6, 0.24) 52%, transparent 100%)',
                  clipPath: 'polygon(40% 0%, 60% 0%, 100% 100%, 0% 100%)',
                }}
                className="pointer-events-none absolute -top-6 right-[4%] w-72 h-[112vh]"
              />
              <div
                style={{
                  transformOrigin: 'bottom center',
                  animation: 'd31-beam-l 4.6s ease-in-out infinite reverse',
                  background:
                    'linear-gradient(0deg, rgba(253, 224, 71, 0.34) 0%, rgba(180, 83, 9, 0.16) 48%, transparent 100%)',
                  clipPath: 'polygon(0% 0%, 100% 0%, 62% 100%, 38% 100%)',
                }}
                className="pointer-events-none absolute -bottom-6 left-[18%] w-64 h-[85vh]"
              />
              <div
                style={{
                  transformOrigin: 'bottom center',
                  animation: 'd31-beam-r 4.2s ease-in-out infinite reverse',
                  background:
                    'linear-gradient(0deg, rgba(254, 243, 199, 0.32) 0%, rgba(245, 158, 11, 0.16) 48%, transparent 100%)',
                  clipPath: 'polygon(0% 0%, 100% 0%, 62% 100%, 38% 100%)',
                }}
                className="pointer-events-none absolute -bottom-6 right-[18%] w-64 h-[85vh]"
              />

              {/* Warm golden aura halo glowing behind the New Year 2027 card */}
              <div
                className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[92vw] max-w-[440px] aspect-square rounded-full"
                style={{
                  background:
                    'radial-gradient(circle, rgba(253,224,71,0.34) 0%, rgba(245,158,11,0.18) 38%, transparent 72%)',
                }}
              />

              {/* Sparkling Disco Dots */}
              <div className="absolute inset-0 pointer-events-none overflow-hidden">
                {sparkles.map((sp) => (
                  <span
                    key={sp.id}
                    style={{
                      left: sp.left,
                      top: sp.top,
                      width: sp.size,
                      height: sp.size,
                      backgroundColor: sp.color,
                      boxShadow: `0 0 10px ${sp.color}`,
                      animation: `d31-sparkle ${sp.dur} ease-in-out ${sp.delay} infinite`,
                    }}
                    className="absolute rounded-full"
                  />
                ))}
              </div>

              {/* 3D Card enters glowing out of the golden light — NO Close button, this is the final disco celebration! */}
              <motion.div
                initial={{ scale: 0.84, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.95, ease: [0.22, 0.85, 0.32, 1] }}
                style={{ perspective: '1200px' }}
                onPointerDown={handleCardPointerDown}
                onPointerMove={handleCardPointerMove}
                onPointerUp={handleCardPointerUp}
                onPointerCancel={handleCardPointerUp}
                onPointerLeave={handleCardPointerUp}
                className="relative z-20 pt-4 w-full max-w-[400px] flex justify-center cursor-grab active:cursor-grabbing touch-none"
              >
                <div
                  ref={spinCardElRef}
                  style={{ transformStyle: 'preserve-3d', willChange: 'transform' }}
                  className="relative w-[85vw] max-w-[340px] aspect-[3/4] max-h-[450px]"
                >
                  {/* ===== FRONT FACE: EXACT ORIGINAL HAPPY NEW YEAR 2027 CARD (PURE GOLD + FRESH HEX PATTERN) ===== */}
                  <div
                    style={{ backfaceVisibility: 'hidden' }}
                    className="absolute inset-0"
                  >
                    {/* Original Golden Top Binder Rings */}
                    <div
                      style={{ background: 'linear-gradient(180deg, #fef08a 0%, #d9971f 100%)' }}
                      className="absolute -top-3 left-[13%] w-12 h-4 rounded-t-lg border-t-2 border-l-2 border-r-2 border-amber-950/75 z-10"
                    />
                    <div
                      style={{ background: 'linear-gradient(180deg, #fef08a 0%, #d9971f 100%)' }}
                      className="absolute -top-3 right-[13%] w-12 h-4 rounded-t-lg border-t-2 border-l-2 border-r-2 border-amber-950/75 z-10"
                    />

                    <div
                      style={{
                        background:
                          'linear-gradient(145deg, #fff3a1 0%, #ffd700 22%, #e8ad00 48%, #ffe159 74%, #c98e00 100%)',
                        filter: 'brightness(var(--gold-bright, 1))',
                        boxShadow:
                          '0 0 60px rgba(255,215,0,0.52), 0 26px 64px rgba(0,0,0,0.72), inset 0 1px 0 rgba(255,255,255,0.85)',
                      }}
                      className="w-full h-full rounded-3xl border-2 border-[#fff7c2] flex flex-col items-center justify-between relative z-20 p-6 text-center overflow-hidden"
                    >
                      <GoldenCardFoilPattern patternIndex={designIdx} idPrefix="front" variant="front" />

                      {/* Subtle sweeping light reflection only while rotating */}
                      <div
                        style={{
                          transform: 'translateX(var(--gold-sheen-x, 145%)) skewX(-22deg)',
                          background:
                            'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.34) 50%, transparent 100%)',
                          opacity: 'var(--gold-sheen-op, 0)',
                        }}
                        className="pointer-events-none absolute inset-y-0 w-24 z-10"
                      />

                      {/* Clean, balanced symmetrical vector sparkles (inspired by original b66cc7f card — zero clutter!) */}
                      {[
                        { pos: 'top-8 left-6', s: 16, dur: 9, delay: 0 },
                        { pos: 'top-28 right-6', s: 11, dur: 11, delay: 0.8 },
                        { pos: 'bottom-16 left-7', s: 13, dur: 10, delay: 0.4 },
                        { pos: 'bottom-16 right-7', s: 15, dur: 8.5, delay: 1.2 },
                      ].map((st, idx) => (
                        <motion.span
                          key={idx}
                          style={{
                            filter: 'drop-shadow(0 0 6px rgba(255,252,230,0.9)) drop-shadow(0 1px 4px rgba(120,53,15,0.28))',
                          }}
                          animate={{
                            rotate: idx % 2 === 0 ? 360 : -360,
                            opacity: [0.45, 0.98, 0.45],
                            scale: [0.9, 1.12, 0.9],
                          }}
                          transition={{
                            rotate: { repeat: Infinity, duration: st.dur, ease: 'linear' },
                            opacity: { repeat: Infinity, duration: 3.2, delay: st.delay, ease: 'easeInOut' },
                            scale: { repeat: Infinity, duration: 3.2, delay: st.delay, ease: 'easeInOut' },
                          }}
                          className={`pointer-events-none absolute ${st.pos} z-10 inline-flex`}
                        >
                          <RotatingStarSVG size={st.s} color="#fffdf2" />
                        </motion.span>
                      ))}

                      <div className="flex flex-col items-center gap-1 w-full mt-5 z-20">
                        <h1 className="text-2xl sm:text-3xl font-black leading-none tracking-tight text-[#2c1503] drop-shadow-[0_1px_0_rgba(255,255,255,0.5)]">
                          CONGRATS!
                        </h1>
                        <p className="font-bold text-[9px] sm:text-[10px] uppercase tracking-[0.22em] mt-1 text-[#4f2806]">
                          You successfully reached
                        </p>
                      </div>

                      {/* UNIQUE Corner Miniature Golden Vault Key Share Emblem — matches the exact Door + Gandhi Key story! Reveals ~2.2s after card; spins tightly before sharing */}
                      <AnimatePresence>
                        {shareStarReady && (
                          <motion.button
                            type="button"
                            initial={{ opacity: 0, scale: 0.5 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.5 }}
                            transition={{ duration: 0.55, ease: [0.22, 0.85, 0.32, 1] }}
                            onPointerDown={(e) => e.stopPropagation()}
                            onPointerUp={(e) => e.stopPropagation()}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleShareButtonTap();
                            }}
                            aria-label="Share New Year 2027 card"
                            className="absolute top-3 right-3 z-50 w-11 h-11 flex items-center justify-center cursor-pointer focus:outline-none touch-manipulation active:scale-95 transition-transform"
                          >
                            {/* Soft radiant dashed gold beacon halo while idle */}
                            {!isShareSpinning && (
                              <motion.span
                                className="absolute inset-0 rounded-full border border-dashed border-[#3b1d04]/60"
                                animate={{ scale: [0.92, 1.24, 0.92], opacity: [0.8, 0.25, 0.8] }}
                                transition={{ repeat: Infinity, duration: 2.3, ease: 'easeInOut' }}
                              />
                            )}
                            {/* Tight dual spinning rings on tap BEFORE triggering share (matching Dec 17 Doomsday feel) */}
                            {isShareSpinning && (
                              <>
                                <motion.span
                                  initial={{ rotate: 0, opacity: 0 }}
                                  animate={{ rotate: 720, opacity: [0, 1, 0.9, 0] }}
                                  transition={{ duration: 0.95, ease: 'easeInOut' }}
                                  className="absolute inset-0 rounded-full border-2 border-dashed border-[#2c1503]/90"
                                />
                                <motion.span
                                  initial={{ rotate: 0, opacity: 0 }}
                                  animate={{ rotate: -720, opacity: [0, 0.95, 0.8, 0] }}
                                  transition={{ duration: 0.95, ease: 'easeInOut' }}
                                  className="absolute -inset-1 rounded-full border border-[#fffdf0]"
                                />
                              </>
                            )}
                            {/* Miniature arched Obsidian-Gold Vault Seal housing the real Gandhi Key! */}
                            <motion.span
                              animate={isShareSpinning ? { rotate: 360, scale: [1, 1.18, 1] } : { rotate: 0, scale: 1 }}
                              transition={{ duration: 0.95, ease: 'easeInOut' }}
                              className="relative w-8 h-9 rounded-t-full rounded-b-[4px] bg-gradient-to-b from-[#2b1705] to-[#120a02] border border-[#fff3a1]/90 shadow-[0_3px_10px_rgba(44,21,3,0.5),0_0_12px_rgba(255,235,120,0.48)] flex items-center justify-center"
                            >
                              <GoldenKey size={22} />
                            </motion.span>
                          </motion.button>
                        )}
                      </AnimatePresence>

                      {shareCopied && (
                        <div className="pointer-events-none absolute top-14 right-3 z-50 px-2.5 py-1 rounded-full bg-[#1a1003]/95 border border-amber-200/70 text-[#fff3a1] text-[9px] font-bold tracking-wider uppercase shadow-lg">
                          Link Copied!
                        </div>
                      )}

                      <motion.div
                        className="flex flex-col items-center justify-center w-full my-auto z-20"
                        animate={{ scale: [1, 1.045, 1] }}
                        transition={{ repeat: Infinity, duration: 2.2, ease: 'easeInOut' }}
                      >
                        <h1 className="text-[2.5rem] sm:text-[3rem] font-black leading-[1] tracking-tighter text-[#261202] drop-shadow-[0_1px_0_rgba(255,255,255,0.5)]">
                          HAPPY<br />NEW YEAR
                        </h1>
                        <span
                          className="text-4xl sm:text-5xl font-black text-[#fffbe6] mt-2 tracking-[0.14em] pl-[0.14em]"
                          style={{
                            textShadow:
                              '0 3px 12px rgba(69,26,3,0.68), 0 0 22px rgba(255,248,196,0.55)',
                          }}
                        >
                          2027
                        </span>
                      </motion.div>

                      <div className="flex items-center justify-center gap-2 mb-5 z-20 opacity-55">
                        <span className="h-px w-8 bg-[#3b1d04]" />
                        <span className="w-1.5 h-1.5 rotate-45 bg-[#3b1d04]" />
                        <span className="h-px w-8 bg-[#3b1d04]" />
                      </div>
                    </div>
                  </div>

                  {/* ===== BACK FACE: EXACT ORIGINAL GOLDEN BLESSING CARD (JANUARY 1, 2027) ===== */}
                  <div
                    style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
                    className="absolute inset-0"
                  >
                    <div
                      style={{ background: 'linear-gradient(180deg, #fef08a 0%, #d9971f 100%)' }}
                      className="absolute -top-3 left-[13%] w-12 h-4 rounded-t-lg border-t-2 border-l-2 border-r-2 border-amber-950/75 z-10"
                    />
                    <div
                      style={{ background: 'linear-gradient(180deg, #fef08a 0%, #d9971f 100%)' }}
                      className="absolute -top-3 right-[13%] w-12 h-4 rounded-t-lg border-t-2 border-l-2 border-r-2 border-amber-950/75 z-10"
                    />

                    <div
                      style={{
                        background:
                          'linear-gradient(155deg, #fff3a1 0%, #ffd700 26%, #e8ad00 54%, #ffdf4d 80%, #c98e00 100%)',
                        filter: 'brightness(var(--gold-bright, 1))',
                        boxShadow:
                          '0 0 60px rgba(255,215,0,0.5), 0 26px 64px rgba(0,0,0,0.72), inset 0 1px 0 rgba(255,255,255,0.8)',
                      }}
                      className="w-full h-full rounded-3xl border-2 border-[#fff7c2] flex flex-col items-center justify-between p-7 text-center relative z-20 overflow-hidden"
                    >
                      <GoldenCardFoilPattern patternIndex={designIdx} idPrefix="back" variant="back" />
                      <div
                        style={{
                          transform: 'translateX(var(--gold-sheen-x, 145%)) skewX(-22deg)',
                          background:
                            'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.34) 50%, transparent 100%)',
                          opacity: 'var(--gold-sheen-op, 0)',
                        }}
                        className="pointer-events-none absolute inset-y-0 w-24 z-10"
                      />
                      {[
                        { pos: 'top-7 left-7', s: 12, dur: 9.5, delay: 0.2 },
                        { pos: 'bottom-7 right-7', s: 12, dur: 9.5, delay: 1.0 },
                      ].map((st, idx) => (
                        <motion.span
                          key={idx}
                          style={{
                            filter: 'drop-shadow(0 0 6px rgba(255,252,230,0.88)) drop-shadow(0 1px 4px rgba(120,53,15,0.28))',
                          }}
                          animate={{
                            rotate: idx % 2 === 0 ? 360 : -360,
                            opacity: [0.4, 0.92, 0.4],
                            scale: [0.9, 1.1, 0.9],
                          }}
                          transition={{
                            rotate: { repeat: Infinity, duration: st.dur, ease: 'linear' },
                            opacity: { repeat: Infinity, duration: 3.4, delay: st.delay, ease: 'easeInOut' },
                            scale: { repeat: Infinity, duration: 3.4, delay: st.delay, ease: 'easeInOut' },
                          }}
                          className={`pointer-events-none absolute ${st.pos} z-10 inline-flex`}
                        >
                          <RotatingStarSVG size={st.s} color="#fffdf2" />
                        </motion.span>
                      ))}

                      <span className="text-[10.5px] font-black tracking-[0.28em] uppercase text-[#452205] mt-2 z-10">
                        January 1, 2027
                      </span>

                      <div className="flex flex-col items-center z-10">
                        <h2 className="text-2xl font-black tracking-tight text-[#261202] drop-shadow-[0_1px_0_rgba(255,255,255,0.4)]">
                          Happy New Year 2027
                        </h2>
                        <p className="mt-4 text-[13px] font-semibold text-[#381b04] leading-relaxed">
                          100 days complete! Wishing you endless joy, prosperity, and everything good in 2027.
                        </p>
                        <p className="mt-3 text-[12.5px] font-bold text-[#2b1402] leading-relaxed">
                          100 days calendar-a mudichadhuku romba nandri! 2027-a sandhoshama kondadunga. Ungalukku ella valamum serndhu, nalladhe nadakka ennoda manamarndha vaazhthukkal!
                        </p>
                        <div className="my-5 h-px w-16 bg-amber-950/40" />
                        <p className="text-[16.5px] font-black tracking-wide text-[#fffbe6] drop-shadow-[0_2px_8px_rgba(69,26,3,0.7)]">
                          You are the final touch.
                        </p>
                      </div>

                      <span className="text-[9.5px] font-extrabold tracking-[0.24em] uppercase text-[#452205] z-10">
                        Welcome 2027
                      </span>
                    </div>
                  </div>
                </div>
              </motion.div>

              {/* Interactive 15-Design Gold Pattern Gallery Bar — swipe left/right or tap ‹ › to preview all 15! */}
              <div
                onPointerDown={(e) => setDesignSwipeX(e.clientX)}
                onPointerUp={(e) => {
                  if (designSwipeX === null) return;
                  const dx = e.clientX - designSwipeX;
                  setDesignSwipeX(null);
                  if (Math.abs(dx) > 28) {
                    setDesignIdx((i) => (i + (dx < 0 ? 1 : -1) + CARD_DESIGN_NAMES.length) % CARD_DESIGN_NAMES.length);
                  }
                }}
                onPointerCancel={() => setDesignSwipeX(null)}
                className="relative z-30 mt-7 flex items-center gap-2.5 px-3 py-2 rounded-full bg-black/75 border border-amber-300/45 backdrop-blur-md shadow-[0_10px_28px_rgba(0,0,0,0.65)] touch-pan-x select-none"
              >
                <button
                  type="button"
                  onClick={() => setDesignIdx((i) => (i - 1 + CARD_DESIGN_NAMES.length) % CARD_DESIGN_NAMES.length)}
                  aria-label="Previous card design"
                  className="w-8 h-8 rounded-full bg-amber-300/15 hover:bg-amber-300/30 border border-amber-300/40 text-amber-200 font-black text-base flex items-center justify-center cursor-pointer active:scale-90 transition"
                >
                  ‹
                </button>
                <div className="min-w-[168px] text-center px-1">
                  <div className="text-[10px] font-black tracking-[0.22em] uppercase text-amber-300">
                    Design #{designIdx + 1} / {CARD_DESIGN_NAMES.length}
                  </div>
                  <div className="text-[11px] font-semibold text-amber-50/90 truncate">
                    {CARD_DESIGN_NAMES[designIdx]}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDesignIdx((i) => (i + 1) % CARD_DESIGN_NAMES.length)}
                  aria-label="Next card design"
                  className="w-8 h-8 rounded-full bg-amber-300/15 hover:bg-amber-300/30 border border-amber-300/40 text-amber-200 font-black text-base flex items-center justify-center cursor-pointer active:scale-90 transition"
                >
                  ›
                </button>
              </div>

              {/* Golden Ambience Mute/Unmute Toggle */}
              <button
                type="button"
                onClick={() => setAmbienceMuted((m) => !m)}
                aria-label={ambienceMuted ? 'Unmute golden ambience' : 'Mute golden ambience'}
                className="fixed top-5 right-5 z-30 w-10 h-10 rounded-full bg-black/55 border border-amber-300/45 text-amber-200 hover:bg-black/75 flex items-center justify-center backdrop-blur-sm cursor-pointer transition active:scale-95"
              >
                {ambienceMuted ? <VolumeX size={17} /> : <Volume2 size={17} />}
              </button>
            </motion.div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
