import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';

// Exact same seeded Mulberry32 PRNG as TimeLoopExperience so the sky stars match 100%!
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

// Atmospheric cloud bank puffs that rush outward past the camera during descent
const ENTRY_CLOUDS = [
  { id: 'ec-1', x: '22%', y: '30%', w: '95vw',  h: '55vh', color: 'rgba(234,88,12,0.88)',  delay: 0.42, rot: -12 },
  { id: 'ec-2', x: '78%', y: '26%', w: '100vw', h: '58vh', color: 'rgba(251,146,60,0.82)', delay: 0.48, rot: 14 },
  { id: 'ec-3', x: '50%', y: '52%', w: '125vw', h: '68vh', color: 'rgba(154,52,18,0.92)',  delay: 0.54, rot: -6 },
  { id: 'ec-4', x: '18%', y: '72%', w: '105vw', h: '55vh', color: 'rgba(253,186,116,0.72)', delay: 0.62, rot: 10 },
  { id: 'ec-5', x: '80%', y: '74%', w: '105vw', h: '58vh', color: 'rgba(124,45,18,0.92)',  delay: 0.68, rot: -16 },
  { id: 'ec-6', x: '50%', y: '44%', w: '140vw', h: '80vh', color: 'rgba(249,115,22,0.94)', delay: 0.78, rot: 4 },
  { id: 'ec-7', x: '34%', y: '58%', w: '115vw', h: '60vh', color: 'rgba(254,215,170,0.68)', delay: 0.90, rot: -8 },
];

// Fast rushing vertical wind & ember streaks during cloud plunge
const ENTRY_STREAKS = Array.from({ length: 24 }, (_, i) => ({
  id: i,
  left: `${4 + (i * 4.1) % 92}%`,
  height: 70 + (i % 5) * 42,
  delay: 0.45 + (i % 8) * 0.09,
  color: i % 3 === 0 ? 'rgba(254,240,138,0.8)' : i % 2 === 0 ? 'rgba(253,186,116,0.75)' : 'rgba(251,146,60,0.7)',
}));

// Slow ambient ember specks rising softly across the rocky orange surface after touchdown
const AMBIENT_EMBERS = Array.from({ length: 18 }, (_, i) => ({
  id: i,
  left: `${6 + ((i * 19.3) % 88)}%`,
  bottom: `${8 + ((i * 13.7) % 34)}%`,
  size: i % 4 === 0 ? 3.5 : i % 2 === 0 ? 2.4 : 1.6,
  dur: 4.5 + (i % 5) * 1.4,
  delay: (i * 0.45) % 4,
}));

// Precision centered gear SVG (teeth generated mathematically so it rotates strictly around center!)
function GearSVG({ size, teeth = 10, color = '#7c4a2d', inner = '#1e0e08', dur = 18, reverse = false, boosted = false }) {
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
    <motion.div
      animate={{ rotate: reverse ? [0, -360] : [0, 360] }}
      transition={{ duration: boosted ? dur * 0.22 : dur, repeat: Infinity, ease: 'linear' }}
      style={{ width: size, height: size, transformOrigin: '50% 50%', willChange: 'transform' }}
      className="pointer-events-none select-none"
    >
      <svg viewBox="0 0 100 100" className="w-full h-full">
        <polygon points={pts} fill={color} stroke="#3f2114" strokeWidth="1.5" />
        <circle cx="50" cy="50" r="24" fill={inner} stroke={color} strokeWidth="3" />
        <circle cx="50" cy="50" r="8" fill={color} />
      </svg>
    </motion.div>
  );
}

/**
 * Ancient-yet-Advanced Alien Time Reactor (Orange Planet Stage 2)
 * - 3 vertical rotating circular crystal mechanisms:
 *     1. Hexagonal Crystal (installed · amber-gold glow)
 *     2. Circular Crystal  (installed · cyan-teal glow)
 *     3. Triangular Crystal (MISSING · visibly damaged, empty socket, sparks & warning flicker!)
 * - Vintage mechanical side lever: pulling triggers a damaged ignition attempt -> top two spin up,
 *   energy hits the broken triangular socket -> spark burst + signal glitch + power-down hum!
 */
function AlienTimeMachine({ landed }) {
  const [leverPulled, setLeverPulled] = useState(false);
  const [isAttempting, setIsAttempting] = useState(false);
  const [sparkBurst, setSparkBurst] = useState(0);
  const [signalGlitch, setSignalGlitch] = useState(false);
  const [dimFlicker, setDimFlicker] = useState(false);

  const leverDragStartRef = useRef(null);
  const audioCtxRef = useRef(null);
  const timersRef = useRef([]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach(clearTimeout);
      timersRef.current = [];
    };
  }, []);

  // Occasional subtle ambient flicker / spark on the damaged machine
  useEffect(() => {
    if (!landed) return;
    let alive = true;
    let t = null;
    const pulse = () => {
      if (!alive) return;
      const roll = Math.random();
      if (roll < 0.35) {
        setDimFlicker(true);
        setTimeout(() => alive && setDimFlicker(false), 110 + Math.random() * 140);
      }
      if (roll < 0.22) {
        setSparkBurst((c) => c + 1);
      }
      t = setTimeout(pulse, 1400 + Math.random() * 2200);
    };
    t = setTimeout(pulse, 1200);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [landed]);

  const playSound = (type) => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtxRef.current) audioCtxRef.current = new AudioCtx();
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      const now = ctx.currentTime;

      if (type === 'lever') {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(110, now);
        osc.frequency.exponentialRampToValueAtTime(52, now + 0.16);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.07, now + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.19);
      } else if (type === 'charge') {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(140, now);
        osc.frequency.exponentialRampToValueAtTime(420, now + 0.72);
        osc.frequency.exponentialRampToValueAtTime(75, now + 1.25);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.055, now + 0.3);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 1.28);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 1.3);
      } else if (type === 'short') {
        // Short-circuit crackle zap
        const dur = 0.28;
        const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const f = ctx.createBiquadFilter();
        f.type = 'bandpass';
        f.frequency.setValueAtTime(1600, now);
        f.Q.setValueAtTime(2.5, now);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.09, now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        src.connect(f);
        f.connect(g);
        g.connect(ctx.destination);
        src.start(now);
      }
    } catch (_) {}
  };

  const triggerLever = () => {
    if (isAttempting || !landed) return;
    if (navigator.vibrate) navigator.vibrate([25, 20, 35]);

    setLeverPulled(true);
    setIsAttempting(true);
    playSound('lever');

    timersRef.current.push(setTimeout(() => setLeverPulled(false), 380));
    timersRef.current.push(setTimeout(() => playSound('charge'), 120));

    // At peak energy surge, hit the missing triangular slot -> spark burst + signal glitch!
    timersRef.current.push(
      setTimeout(() => {
        playSound('short');
        setSparkBurst((c) => c + 1);
        setSignalGlitch(true);
        setDimFlicker(true);
        if (navigator.vibrate) navigator.vibrate([50, 30, 40]);
      }, 780)
    );

    timersRef.current.push(
      setTimeout(() => {
        setDimFlicker(false);
        setSparkBurst((c) => c + 1);
      }, 980)
    );

    timersRef.current.push(
      setTimeout(() => {
        setSignalGlitch(false);
        setIsAttempting(false);
      }, 1550)
    );
  };

  const handleLeverDown = (e) => {
    e.stopPropagation();
    leverDragStartRef.current = e.clientY;
  };
  const handleLeverMove = (e) => {
    if (leverDragStartRef.current === null) return;
    if (e.clientY - leverDragStartRef.current > 22) {
      leverDragStartRef.current = null;
      triggerLever();
    }
  };
  const handleLeverUp = (e) => {
    e.stopPropagation();
    if (leverDragStartRef.current !== null) {
      leverDragStartRef.current = null;
      triggerLever();
    }
  };

  return (
    <motion.div
      initial={false}
      animate={{
        opacity: landed ? 1 : 0,
        y: landed ? 0 : 48,
        scale: landed ? 1 : 0.92,
      }}
      transition={{ duration: 0.9, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
      className="relative z-20 mb-[8.5vh] flex items-end justify-center"
    >
      {/* Grounded Ambient Contact Shadow on Orange Dunes */}
      <div
        className="absolute -bottom-3 w-[280px] h-7 rounded-[50%] pointer-events-none"
        style={{
          background: 'radial-gradient(ellipse at center, rgba(20,6,2,0.92) 0%, rgba(44,11,4,0) 75%)',
        }}
      />

      {/* Slowly Rotating Rear Mechanical Gears peeking out behind the reactor */}
      <div className="absolute -left-9 top-[58px] opacity-80">
        <GearSVG size={58} teeth={10} color="#6b3d24" inner="#160a05" dur={18} boosted={isAttempting} />
      </div>
      <div className="absolute -left-6 bottom-[78px] opacity-75">
        <GearSVG size={44} teeth={8} color="#8b5536" inner="#160a05" dur={14} reverse boosted={isAttempting} />
      </div>
      <div className="absolute -right-7 bottom-[42px] opacity-75">
        <GearSVG size={48} teeth={9} color="#704026" inner="#160a05" dur={20} reverse boosted={isAttempting} />
      </div>

      {/* Exposed Braided Metallic Wires & Cables connecting Reactor into the Orange Soil */}
      <svg
        viewBox="0 0 320 380"
        className="absolute -inset-x-9 -bottom-4 w-[calc(100%+72px)] h-[calc(100%+16px)] pointer-events-none z-0"
      >
        {/* Left side power cables */}
        <path d="M52,110 C12,135 8,215 38,295 C52,332 28,360 18,376" fill="none" stroke="#452718" strokeWidth="6" strokeLinecap="round" />
        <path d="M52,110 C12,135 8,215 38,295 C52,332 28,360 18,376" fill="none" stroke="#a16207" strokeWidth="1.6" strokeDasharray="6 6" opacity="0.55" />
        <path d="M56,228 C22,250 18,308 42,368" fill="none" stroke="#29150c" strokeWidth="5" strokeLinecap="round" />
        {/* Right side exposed frayed cable */}
        <path d="M268,246 C302,262 308,312 284,366" fill="none" stroke="#3b2013" strokeWidth="5.5" strokeLinecap="round" />
        <path d="M268,286 C294,296 298,324 276,346" fill="none" stroke="#9a3412" strokeWidth="2.5" strokeLinecap="round" />
      </svg>

      {/* Main Vertical Alien Reactor Chassis */}
      <div
        className={`relative z-10 w-[236px] sm:w-[258px] rounded-t-[44px] rounded-b-[20px] border-2 border-[#a86a3d]/70 px-4 pt-3.5 pb-4 flex flex-col items-center shadow-[0_26px_65px_rgba(0,0,0,0.85),_inset_0_2px_14px_rgba(253,186,116,0.18)] transition-all duration-150 ${
          signalGlitch ? 'translate-x-[1px]' : ''
        }`}
        style={{
          background: 'linear-gradient(180deg, #3a2015 0%, #21110b 38%, #150a06 78%, #0d0503 100%)',
        }}
      >
        {/* Subtle Armor Rivets */}
        <div className="absolute top-5 left-5 w-1.5 h-1.5 rounded-full bg-amber-300/45" />
        <div className="absolute top-5 right-5 w-1.5 h-1.5 rounded-full bg-amber-300/45" />
        <div className="absolute bottom-4 left-4 w-1.5 h-1.5 rounded-full bg-orange-300/35" />
        <div className="absolute bottom-4 right-4 w-1.5 h-1.5 rounded-full bg-orange-300/35" />

        {/* Left & Right Glowing Vertical Energy Tubes running through the machine */}
        <div className="absolute left-2.5 top-[78px] bottom-[34px] w-2.5 rounded-full bg-black/85 border border-amber-200/20 overflow-hidden flex flex-col">
          <div className="h-[34%] bg-gradient-to-b from-amber-300/90 via-amber-400/75 to-amber-500/40 shadow-[0_0_8px_#f59e0b]" />
          <div className="h-[34%] bg-gradient-to-b from-teal-300/85 via-cyan-400/75 to-cyan-500/30 shadow-[0_0_8px_#2dd4bf]" />
          <div
            className="flex-1 transition-opacity duration-100"
            style={{
              opacity: isAttempting ? 0.95 : dimFlicker ? 0.08 : 0.25,
              background: 'linear-gradient(180deg, rgba(239,68,68,0.6) 0%, rgba(127,29,29,0.2) 100%)',
            }}
          />
        </div>
        <div className="absolute right-2.5 top-[78px] bottom-[34px] w-2.5 rounded-full bg-black/85 border border-amber-200/20 overflow-hidden flex flex-col">
          <div className="h-[34%] bg-gradient-to-b from-amber-300/90 via-amber-400/75 to-amber-500/40 shadow-[0_0_8px_#f59e0b]" />
          <div className="h-[34%] bg-gradient-to-b from-teal-300/85 via-cyan-400/75 to-cyan-500/30 shadow-[0_0_8px_#2dd4bf]" />
          <div
            className="flex-1 transition-opacity duration-100"
            style={{
              opacity: isAttempting ? 0.95 : dimFlicker ? 0.05 : 0.22,
              background: 'linear-gradient(180deg, rgba(239,68,68,0.55) 0%, rgba(127,29,29,0.18) 100%)',
            }}
          />
        </div>

        {/* Central Broken / Unstable Timeline Signal Display */}
        <div className="w-[88%] rounded-xl bg-black/85 border border-amber-400/35 px-2.5 py-2 mb-3 relative overflow-hidden shadow-inner">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[8px] font-bold tracking-[0.26em] uppercase text-amber-200/65">
              Timeline
            </span>
            <span
              className={`text-[8px] font-black tracking-[0.22em] uppercase transition-opacity ${
                signalGlitch ? 'text-red-400' : dimFlicker ? 'text-red-500/35' : 'text-red-400/85'
              }`}
            >
              {signalGlitch ? 'ERROR · FAULT' : 'UNSTABLE'}
            </span>
          </div>
          {/* Oscilloscope waveform with visible BREAK in signal */}
          <svg viewBox="0 0 160 22" className="w-full h-5 overflow-visible">
            <path
              d={
                signalGlitch
                  ? 'M0,11 L16,3 L26,18 L40,5 L54,19 L62,11'
                  : 'M0,11 L18,11 L26,4 L34,17 L42,11 L62,11'
              }
              fill="none"
              stroke="#fbbf24"
              strokeWidth="1.7"
              strokeLinecap="round"
            />
            {/* Jagged dead gap representing missing crystal / broken portal link */}
            <path
              d={
                signalGlitch
                  ? 'M98,11 L110,2 L122,20 L138,4 L152,16 L160,11'
                  : 'M98,11 L112,11 L120,16 L128,7 L136,11 L160,11'
              }
              fill="none"
              stroke={signalGlitch ? '#ef4444' : '#f87171'}
              strokeWidth="1.6"
              strokeLinecap="round"
              opacity={dimFlicker ? 0.3 : 0.9}
            />
            {/* Intermittent tiny arc bridging gap */}
            <circle cx="80" cy="11" r={signalGlitch ? 2.8 : 1.5} fill="#ef4444" opacity={dimFlicker ? 0.2 : 0.85} />
          </svg>
        </div>

        {/* THREE VERTICAL ROTATING CIRCULAR CRYSTAL MECHANISMS */}
        <div className="relative flex flex-col items-center gap-3 py-1">
          {/* Vertical energy spine linking the 3 reactor rings */}
          <div className="absolute inset-y-4 w-1 bg-gradient-to-b from-amber-400/55 via-teal-400/55 to-red-500/20 rounded-full pointer-events-none" />

          {/* SLOT 1 (Top): HEXAGONAL CRYSTAL — INSTALLED & ACTIVE */}
          <div className="relative w-[78px] h-[78px] flex items-center justify-center">
            <motion.div
              animate={{ rotate: [0, 360] }}
              transition={{ duration: isAttempting ? 1.8 : 14, repeat: Infinity, ease: 'linear' }}
              style={{ transformOrigin: '50% 50%', willChange: 'transform' }}
              className="absolute inset-0"
            >
              <svg viewBox="0 0 100 100" className="w-full h-full">
                <circle cx="50" cy="50" r="46" fill="none" stroke="#f59e0b" strokeWidth="2.4" strokeDasharray="16 6" opacity="0.82" />
                <circle cx="50" cy="50" r="38" fill="rgba(245,158,11,0.08)" stroke="#fde68a" strokeWidth="1" opacity="0.55" />
              </svg>
            </motion.div>
            {/* Glowing Hexagonal Crystal */}
            <motion.svg
              viewBox="0 0 60 60"
              animate={{
                filter: isAttempting
                  ? 'drop-shadow(0 0 16px #fbbf24)'
                  : ['drop-shadow(0 0 6px rgba(251,191,36,0.65))', 'drop-shadow(0 0 12px rgba(251,191,36,0.9))', 'drop-shadow(0 0 6px rgba(251,191,36,0.65))'],
              }}
              transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
              className="relative z-10 w-11 h-11"
            >
              <polygon
                points="30,5 52,17.5 52,42.5 30,55 8,42.5 8,17.5"
                fill="url(#hexCrystal)"
                stroke="#fef3c7"
                strokeWidth="1.6"
              />
              <polygon points="30,5 52,17.5 30,29 8,17.5" fill="rgba(255,255,255,0.28)" />
              <line x1="30" y1="29" x2="30" y2="55" stroke="rgba(254,243,199,0.5)" strokeWidth="1" />
              <defs>
                <linearGradient id="hexCrystal" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#fef9c3" />
                  <stop offset="48%" stopColor="#f59e0b" />
                  <stop offset="100%" stopColor="#92400e" />
                </linearGradient>
              </defs>
            </motion.svg>
          </div>

          {/* SLOT 2 (Middle): CIRCULAR CRYSTAL — INSTALLED & ACTIVE */}
          <div className="relative w-[78px] h-[78px] flex items-center justify-center">
            <motion.div
              animate={{ rotate: [0, -360] }}
              transition={{ duration: isAttempting ? 1.5 : 11, repeat: Infinity, ease: 'linear' }}
              style={{ transformOrigin: '50% 50%', willChange: 'transform' }}
              className="absolute inset-0"
            >
              <svg viewBox="0 0 100 100" className="w-full h-full">
                <circle cx="50" cy="50" r="46" fill="none" stroke="#14b8a6" strokeWidth="2.4" strokeDasharray="12 5 4 5" opacity="0.85" />
                <circle cx="50" cy="50" r="38" fill="rgba(45,212,191,0.08)" stroke="#99f6e4" strokeWidth="1" opacity="0.55" />
              </svg>
            </motion.div>
            {/* Glowing Circular Crystal Orb */}
            <motion.div
              animate={{
                scale: isAttempting ? [1, 1.12, 1] : [1, 1.04, 1],
              }}
              transition={{ duration: isAttempting ? 0.35 : 2.8, repeat: Infinity, ease: 'easeInOut' }}
              className="relative z-10 w-10 h-10 rounded-full border border-teal-100/80"
              style={{
                background: 'radial-gradient(circle at 32% 28%, #ecfeff 0%, #2dd4bf 36%, #0e7490 78%, #083344 100%)',
                boxShadow: isAttempting
                  ? '0 0 22px rgba(45,212,191,0.95), inset 0 0 10px rgba(255,255,255,0.6)'
                  : '0 0 14px rgba(45,212,191,0.65), inset 0 0 8px rgba(255,255,255,0.45)',
              }}
            />
          </div>

          {/* SLOT 3 (Bottom): TRIANGULAR CRYSTAL — MISSING & VISIBLY DAMAGED! */}
          <div className="relative w-[82px] h-[82px] flex items-center justify-center">
            {/* Stalled, broken rotating collar that only twitches */}
            <motion.div
              animate={
                isAttempting
                  ? { rotate: [0, 18, -12, 8, -4, 0] }
                  : { rotate: [0, 4, -2, 0] }
              }
              transition={
                isAttempting
                  ? { duration: 0.7, ease: 'easeInOut' }
                  : { duration: 4.5, repeat: Infinity, ease: 'easeInOut' }
              }
              style={{ transformOrigin: '50% 50%' }}
              className="absolute inset-0"
            >
              <svg viewBox="0 0 100 100" className="w-full h-full">
                {/* Broken cracked ring segments */}
                <circle cx="50" cy="50" r="46" fill="none" stroke="#991b1b" strokeWidth="2.4" strokeDasharray="34 14 18 22" opacity="0.82" />
                <circle cx="50" cy="50" r="38" fill="rgba(127,29,29,0.12)" stroke="#57534e" strokeWidth="1.2" opacity="0.7" />
                {/* Bent damaged metallic socket prongs */}
                <path d="M50,4 L50,15" stroke="#a8a29e" strokeWidth="2.2" />
                <path d="M12,72 L22,64" stroke="#a8a29e" strokeWidth="2.2" transform="rotate(14 16 68)" />
                <path d="M88,72 L78,64" stroke="#78716c" strokeWidth="2.2" transform="rotate(-18 82 68)" />
              </svg>
            </motion.div>

            {/* Empty Dark Scorched Triangular Cavity */}
            <motion.svg
              viewBox="0 0 60 60"
              animate={{
                opacity: signalGlitch ? [0.4, 1, 0.25, 1] : dimFlicker ? 0.35 : [0.55, 0.92, 0.55],
              }}
              transition={{ duration: signalGlitch ? 0.28 : 2.1, repeat: signalGlitch ? 2 : Infinity }}
              className="relative z-10 w-12 h-12"
            >
              {/* Dark hollow socket recess */}
              <polygon
                points="30,6 54,48 6,48"
                fill="rgba(10,4,4,0.92)"
                stroke="#ef4444"
                strokeWidth="1.8"
                strokeDasharray="6 4"
              />
              {/* Tiny inner crack lines signifying damage */}
              <path d="M30,14 L26,26 L34,30" fill="none" stroke="#fca5a5" strokeWidth="0.9" opacity="0.55" />
              <path d="M16,44 L23,36" fill="none" stroke="#78716c" strokeWidth="1" opacity="0.6" />
              <path d="M44,44 L38,37" fill="none" stroke="#78716c" strokeWidth="1" opacity="0.6" />
            </motion.svg>

            {/* Intermittent Spark Burst popping off the broken triangular socket */}
            {sparkBurst > 0 && (
              <div key={sparkBurst} className="absolute inset-0 pointer-events-none z-20">
                {[0, 1, 2, 3, 4, 5].map((i) => {
                  const angle = (i / 6) * Math.PI * 2 + (sparkBurst % 3) * 0.4;
                  const dx = Math.cos(angle) * (24 + (i % 2) * 14);
                  const dy = Math.sin(angle) * (22 + (i % 2) * 12);
                  return (
                    <motion.div
                      key={i}
                      initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
                      animate={{ x: dx, y: dy, opacity: 0, scale: 0.2 }}
                      transition={{ duration: 0.36 + (i % 3) * 0.08, ease: 'easeOut' }}
                      style={{
                        left: '50%',
                        top: '50%',
                        backgroundColor: i % 2 === 0 ? '#fef08a' : '#fb923c',
                        boxShadow: '0 0 8px #f97316',
                      }}
                      className="absolute w-1.5 h-1.5 rounded-full"
                    />
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Bottom Subtle Status Line (zero casino text!) */}
        <div className="mt-2.5 px-3 py-1 rounded-full bg-black/65 border border-red-500/35 flex items-center gap-1.5">
          <span
            className={`w-1.5 h-1.5 rounded-full bg-red-500 transition-opacity ${
              dimFlicker ? 'opacity-20' : 'opacity-100 shadow-[0_0_6px_#ef4444]'
            }`}
          />
          <span className="text-[8.5px] font-bold tracking-[0.22em] uppercase text-orange-100/80">
            1 Crystal Missing
          </span>
        </div>

        {/* Vintage Mechanical Side Lever (inspired by classic pull lever, weathered iron & brass!) */}
        <div
          onPointerDown={handleLeverDown}
          onPointerMove={handleLeverMove}
          onPointerUp={handleLeverUp}
          onPointerCancel={() => { leverDragStartRef.current = null; }}
          className="absolute -right-[42px] top-[118px] w-[46px] h-[142px] flex flex-col items-center cursor-pointer z-20"
          role="button"
          aria-label="Test Time Machine Lever"
        >
          {/* Armored bolted pivot box */}
          <div className="absolute left-0 top-[76px] w-4 h-12 rounded-r-md bg-gradient-to-b from-[#a86a3d] via-[#5c321c] to-[#27120a] border border-amber-200/35 shadow-md" />

          {/* Moving lever shaft + weathered crimson-iron ball knob */}
          <motion.div
            animate={{ rotate: leverPulled ? 126 : 0 }}
            transition={{ type: 'spring', stiffness: 250, damping: 16 }}
            style={{ transformOrigin: 'center bottom' }}
            className="absolute top-[12px] flex flex-col items-center"
          >
            <div
              className="w-8 h-8 rounded-full border border-amber-200/60 shadow-[0_0_16px_rgba(185,28,28,0.6)]"
              style={{
                background: 'radial-gradient(circle at 30% 26%, #fca5a5 0%, #b91c1c 42%, #450a0a 92%)',
              }}
            />
            <div className="w-2.5 h-[62px] bg-gradient-to-r from-[#57534e] via-[#d6d3d1] to-[#44403c] rounded-b-sm" />
          </motion.div>
        </div>
      </div>
    </motion.div>
  );
}

/**
 * Stage 2 — Orange Planet (Terracotta Ember World) Cinematic Descent & Surface Landing
 */
export default function OrangePlanetLanding({ onCompleteAndReturn }) {
  const [landed, setLanded] = useState(false);
  const [showEntryFx, setShowEntryFx] = useState(true);
  const audioCtxRef = useRef(null);

  // Exact same 180 Mulberry32 organic stars + Milky Way dust stars as TimeLoopExperience!
  const skyStars = useMemo(() => {
    const rng = createRng(20271231);
    const palette = ['#ffffff', '#e0f2fe', '#fef3c7', '#fde68a', '#ddd6fe', '#ffffff', '#ffffff'];
    const list = [];

    for (let i = 0; i < 115; i++) {
      const r = rng();
      const size = r > 0.94 ? 3.0 : r > 0.78 ? 2.1 : r > 0.45 ? 1.4 : 0.9;
      list.push({
        id: `sky-${i}`,
        left: `${(rng() * 100).toFixed(2)}%`,
        top: `${(rng() * 100).toFixed(2)}%`,
        size,
        color: palette[Math.floor(rng() * palette.length)],
        dur: 2.2 + rng() * 4.2,
        delay: rng() * 4.0,
        minOp: 0.18 + rng() * 0.25,
        maxOp: 0.7 + rng() * 0.3,
      });
    }

    for (let i = 0; i < 65; i++) {
      const u = rng();
      const spread = (rng() + rng() + rng() - 1.5) * 18;
      const x = u * 110 - 5 + spread * 0.5;
      const y = 18 + u * 62 + spread;
      if (x < 0 || x > 100 || y < 0 || y > 100) continue;
      list.push({
        id: `mw-${i}`,
        left: `${x.toFixed(2)}%`,
        top: `${y.toFixed(2)}%`,
        size: rng() > 0.8 ? 1.8 : 0.95,
        color: rng() > 0.45 ? '#fffbeb' : '#e0f2fe',
        dur: 3.0 + rng() * 3.5,
        delay: rng() * 3.5,
        minOp: 0.25,
        maxOp: 0.95,
      });
    }

    return list;
  }, []);

  const playDescentWhoosh = () => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtxRef.current) audioCtxRef.current = new AudioCtx();
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});

      const now = ctx.currentTime;
      const dur = 1.9;
      const bufSize = Math.floor(ctx.sampleRate * dur);
      const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource();
      src.buffer = buf;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(140, now);
      filter.frequency.exponentialRampToValueAtTime(780, now + dur * 0.45);
      filter.frequency.exponentialRampToValueAtTime(120, now + dur);
      filter.Q.setValueAtTime(1.1, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.1, now + dur * 0.35);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
    } catch (_) {}
  };

  useEffect(() => {
    const tWhoosh = setTimeout(() => playDescentWhoosh(), 350);
    const tReveal = setTimeout(() => {
      setLanded(true);
      if (navigator.vibrate) navigator.vibrate([18, 25]);
    }, 1350);
    const tCleanup = setTimeout(() => setShowEntryFx(false), 2650);

    return () => {
      clearTimeout(tWhoosh);
      clearTimeout(tReveal);
      clearTimeout(tCleanup);
    };
  }, []);

  return (
    <div className="fixed inset-0 z-[450] overflow-hidden select-none touch-none pointer-events-auto">
      <style>{`
        @keyframes op-twinkle {
          0%, 100% { opacity: var(--tl-min, 0.25); }
          50% { opacity: var(--tl-max, 0.95); }
        }
        @keyframes op-ember {
          0% { transform: translateY(0px) translateX(0px); opacity: 0; }
          25% { opacity: 0.85; }
          100% { transform: translateY(-95px) translateX(18px); opacity: 0; }
        }
      `}</style>

      {/* LANDED WORLD */}
      <motion.div
        initial={false}
        animate={{
          opacity: landed ? 1 : 0,
          y: landed ? [18, -4, 0] : 22,
          scale: landed ? 1 : 1.05,
        }}
        transition={{
          opacity: { duration: 0.55, ease: 'easeOut' },
          y: { duration: 0.9, times: [0, 0.72, 1], ease: [0.22, 1, 0.36, 1] },
          scale: { duration: 1.0, ease: [0.22, 1, 0.36, 1] },
        }}
        className="absolute inset-0 flex flex-col items-center justify-end overflow-hidden"
        style={{
          willChange: 'transform, opacity',
          background:
            'radial-gradient(ellipse at 52% 48%, rgba(30,27,75,0.65) 0%, rgba(7,10,28,0.96) 55%, #010208 100%)',
        }}
      >
        {/* Minimal subtle corner return pill for testing without cluttering the scene */}
        {landed && onCompleteAndReturn && (
          <button
            type="button"
            onClick={onCompleteAndReturn}
            className="fixed top-5 left-5 z-40 px-3 py-1.5 rounded-full bg-black/45 hover:bg-white/10 border border-amber-200/30 text-amber-100/80 text-[10px] font-bold tracking-[0.2em] uppercase backdrop-blur-sm cursor-pointer transition active:scale-95"
          >
            ‹ Galaxy
          </button>
        )}

        {/* EXACT MILKY WAY GALAXY & EXACT 5 OTHER PLANETS IN THE SKY */}
        <div
          className="absolute inset-0 pointer-events-none overflow-hidden"
          style={{ contain: 'layout style paint' }}
        >
          <div
            className="absolute -left-[25%] top-[16%] w-[155vw] h-[48vh] opacity-75"
            style={{
              background:
                'linear-gradient(90deg, transparent 0%, rgba(56,189,248,0.16) 14%, rgba(129,140,248,0.28) 32%, rgba(251,191,36,0.28) 48%, rgba(244,114,182,0.26) 58%, rgba(99,102,241,0.25) 74%, rgba(14,165,233,0.14) 88%, transparent 100%)',
              filter: 'blur(38px)',
              transform: 'rotate(-26deg) translateZ(0)',
            }}
          />
          <div
            className="absolute left-[22%] top-[28%] w-[58vw] max-w-[440px] h-[28vh] opacity-65"
            style={{
              background:
                'radial-gradient(ellipse at center, rgba(254,243,199,0.42) 0%, rgba(245,158,11,0.22) 30%, rgba(192,132,252,0.16) 58%, transparent 82%)',
              filter: 'blur(30px)',
              transform: 'rotate(-26deg) translateZ(0)',
            }}
          />
          <div
            className="absolute -left-[10%] top-[36%] w-[125vw] h-[8vh] opacity-55"
            style={{
              background:
                'linear-gradient(90deg, transparent 5%, rgba(2,3,12,0.85) 30%, rgba(5,4,18,0.9) 52%, rgba(2,3,12,0.8) 76%, transparent 95%)',
              filter: 'blur(14px)',
              transform: 'rotate(-26deg) translateZ(0)',
            }}
          />

          {skyStars.map((s) => (
            <div
              key={s.id}
              style={{
                left: s.left,
                top: s.top,
                width: s.size,
                height: s.size,
                backgroundColor: s.color,
                boxShadow: s.size >= 2.1 ? `0 0 ${s.size * 3}px ${s.color}` : undefined,
                '--tl-min': s.minOp,
                '--tl-max': s.maxOp,
                animation: `op-twinkle ${s.dur}s ease-in-out ${s.delay}s infinite`,
                willChange: 'opacity',
              }}
              className="absolute rounded-full"
            />
          ))}

          {/* Planet 6: Ultra-Far Pale Blue Dot (Earth / Home) */}
          <motion.div
            animate={{ x: [0, 3, 0], y: [0, -2, 0] }}
            transition={{ duration: 40, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute left-[46%] top-[16%] w-[18px] h-[18px] rounded-full opacity-90"
            style={{
              willChange: 'transform',
              background: 'radial-gradient(circle at 30% 30%, #e0f2fe 0%, #38bdf8 48%, #0c4a6e 88%, #020617 100%)',
              boxShadow: '0 0 12px rgba(125,211,252,0.55)',
            }}
          />

          {/* Planet 5: Far Ruby-Gold Ringed Dwarf */}
          <motion.div
            animate={{ x: [0, 5, 0], y: [0, -4, 0], rotate: [12, 16, 12] }}
            transition={{ duration: 34, repeat: Infinity, ease: 'easeInOut' }}
            style={{ willChange: 'transform' }}
            className="absolute left-[11%] top-[12%] w-[72px] h-[58px] flex items-center justify-center opacity-92"
          >
            <div
              className="absolute z-0 w-[68px] h-[16px] rounded-[50%] border-[2.5px] border-rose-200/45"
              style={{ transform: 'rotate(20deg)', boxShadow: '0 0 8px rgba(251,113,133,0.3)' }}
            />
            <div
              className="relative z-10 w-[30px] h-[30px] rounded-full"
              style={{
                background: 'radial-gradient(circle at 32% 28%, #fecdd3 0%, #e11d48 45%, #4c0519 88%)',
                boxShadow: '0 0 16px rgba(244,63,94,0.38), inset -5px -6px 10px rgba(0,0,0,0.75)',
              }}
            />
            <div
              className="absolute z-20 w-[68px] h-[16px] rounded-[50%] border-b-[2.5px] border-l-[2px] border-r-[2px] border-rose-100/75 border-t-transparent"
              style={{ transform: 'rotate(20deg)', filter: 'drop-shadow(0 0 4px rgba(251,113,133,0.4))' }}
            />
          </motion.div>

          {/* Planet 3: Vivid Amethyst-Violet Ice Giant */}
          <motion.div
            animate={{ x: [0, 11, 0], y: [0, -8, 0] }}
            transition={{ duration: 26, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute left-[6%] sm:left-[12%] top-[36%] w-[68px] sm:w-[82px] h-[68px] sm:h-[82px] rounded-full overflow-hidden"
            style={{
              willChange: 'transform',
              background: 'radial-gradient(circle at 28% 26%, #f5d0fe 0%, #a855f7 32%, #4c1d95 68%, #0f0722 95%)',
              boxShadow: '0 0 28px rgba(192,132,252,0.42), inset -12px -12px 22px rgba(0,0,0,0.82)',
            }}
          >
            <div className="absolute inset-x-[-10%] top-[36%] h-3 bg-fuchsia-200/20 blur-[2.5px] rotate-[10deg]" />
            <div className="absolute inset-x-[-10%] top-[62%] h-2.5 bg-purple-100/18 blur-[2px] rotate-[10deg]" />
          </motion.div>

          {/* Planet 2: Radiant Emerald-Turquoise & Azure Ocean World */}
          <motion.div
            animate={{ x: [0, -10, 0], y: [0, 11, 0] }}
            transition={{ duration: 24, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute right-[8%] sm:right-[14%] top-[48%] w-[68px] sm:w-[84px] h-[68px] sm:h-[84px] rounded-full overflow-hidden"
            style={{
              willChange: 'transform',
              background: 'radial-gradient(circle at 30% 28%, #a7f3d0 0%, #14b8a6 30%, #0369a1 64%, #082f49 92%)',
              boxShadow: '0 0 34px rgba(45,212,191,0.45), inset -14px -15px 26px rgba(0,0,0,0.80)',
            }}
          >
            <div className="absolute left-[14%] top-[24%] w-10 h-3 rounded-full bg-white/30 blur-[2.5px] -rotate-[12deg]" />
            <div className="absolute right-[10%] top-[54%] w-12 h-3.5 rounded-full bg-cyan-100/25 blur-[3px] rotate-[8deg]" />
          </motion.div>

          {/* Planet 1: Golden Honey Saturn-Style Double-Ringed Gas Giant */}
          <motion.div
            animate={{ x: [-10, 14, -10], y: [-7, 9, -7], rotate: [-15, -10, -15] }}
            transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
            style={{ willChange: 'transform' }}
            className="absolute right-[-4%] sm:right-[6%] top-[9%] sm:top-[11%] w-[210px] sm:w-[255px] h-[210px] sm:h-[255px] flex items-center justify-center"
          >
            <div
              className="absolute w-[250px] sm:w-[310px] h-[62px] sm:h-[76px] rounded-[50%] border-[10px] border-amber-100/32"
              style={{ transform: 'rotate(-16deg)', boxShadow: '0 0 24px rgba(251,191,36,0.22)' }}
            />
            <div
              className="absolute w-[215px] sm:w-[266px] h-[48px] sm:h-[58px] rounded-[50%] border-[4px] border-orange-200/30"
              style={{ transform: 'rotate(-16deg)' }}
            />
            <div
              className="relative w-[124px] sm:w-[154px] h-[124px] sm:h-[154px] rounded-full overflow-hidden"
              style={{
                background:
                  'radial-gradient(circle at 28% 26%, #fef9c3 0%, #f59e0b 28%, #b45309 58%, #451a03 86%, #120602 100%)',
                boxShadow:
                  '0 0 46px rgba(251,191,36,0.38), inset -20px -22px 36px rgba(0,0,0,0.82), inset 8px 6px 20px rgba(254,249,199,0.5)',
              }}
            >
              <div className="absolute inset-x-[-20%] top-[24%] h-4 bg-amber-100/24 blur-[2px] -rotate-[7deg]" />
              <div className="absolute inset-x-[-20%] top-[46%] h-6 bg-orange-950/32 blur-[3px] -rotate-[7deg]" />
              <div className="absolute inset-x-[-20%] top-[68%] h-3.5 bg-yellow-100/20 blur-[2px] -rotate-[7deg]" />
            </div>
            <div
              className="absolute w-[250px] sm:w-[310px] h-[62px] sm:h-[76px] rounded-[50%] border-b-[11px] border-l-[6px] border-r-[6px] border-amber-100/48 border-t-transparent"
              style={{ transform: 'rotate(-16deg)' }}
            />
          </motion.div>

          {/* Soft Warm Orange Atmospheric Horizon Haze */}
          <div
            className="absolute inset-x-0 bottom-[26%] h-[28%]"
            style={{
              background:
                'linear-gradient(180deg, rgba(234,88,12,0) 0%, rgba(194,65,12,0.28) 52%, rgba(234,88,12,0.58) 100%)',
            }}
          />
        </div>

        {/* Layered Orange Planet Rocky Surface / Dunes */}
        <svg
          viewBox="0 0 400 220"
          preserveAspectRatio="none"
          className="absolute inset-x-0 bottom-0 w-full h-[38%] pointer-events-none z-10"
        >
          <path d="M0,74 Q65,40 135,66 T275,52 T400,70 L400,220 L0,220 Z" fill="#7c2d12" />
          <path d="M0,106 Q85,76 175,100 T335,86 T400,102 L400,220 L0,220 Z" fill="#9a3412" />
          <path d="M0,146 Q110,120 225,144 T400,134 L400,220 L0,220 Z" fill="#431407" opacity="0.9" />
          <ellipse cx="78" cy="176" rx="28" ry="7" fill="#2c0b04" opacity="0.52" />
          <ellipse cx="322" cy="166" rx="34" ry="8" fill="#2c0b04" opacity="0.48" />
        </svg>

        {/* Slow Rising Ambient Terracotta Ember Specks */}
        <div className="absolute inset-0 pointer-events-none z-10 overflow-hidden">
          {AMBIENT_EMBERS.map((e) => (
            <div
              key={e.id}
              style={{
                left: e.left,
                bottom: e.bottom,
                width: e.size,
                height: e.size,
                backgroundColor: '#fdba74',
                boxShadow: '0 0 6px #f97316',
                animation: `op-ember ${e.dur}s ease-out ${e.delay}s infinite`,
                willChange: 'transform, opacity',
              }}
              className="absolute rounded-full"
            />
          ))}
        </div>

        {/* Ancient-Yet-Advanced Alien Time Reactor (3 Vertical Crystal Slots) */}
        <AlienTimeMachine landed={landed} />
      </motion.div>

      {/* Atmospheric Cloud-Plunge Entry FX */}
      {showEntryFx && (
        <div className="absolute inset-0 pointer-events-none z-50 overflow-hidden">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 0.92, 0.98, 0] }}
            transition={{ duration: 2.35, times: [0, 0.36, 0.56, 1], ease: 'easeInOut' }}
            style={{
              background:
                'radial-gradient(circle at 50% 50%, #fb923c 0%, #c2410c 48%, #431407 90%)',
            }}
            className="absolute inset-0"
          />

          {ENTRY_CLOUDS.map((cl) => (
            <motion.div
              key={cl.id}
              initial={{ opacity: 0, scale: 0.35, y: 120 }}
              animate={{
                opacity: [0, 0.92, 0.85, 0],
                scale: [0.35, 1.35, 2.2, 2.85],
                y: [120, 0, -140, -260],
              }}
              transition={{
                duration: 1.75,
                delay: cl.delay,
                times: [0, 0.35, 0.65, 1],
                ease: [0.22, 0.85, 0.32, 1],
              }}
              style={{
                left: cl.x,
                top: cl.y,
                width: cl.w,
                height: cl.h,
                marginLeft: `calc(-${cl.w} / 2)`,
                marginTop: `calc(-${cl.h} / 2)`,
                background: `radial-gradient(ellipse at center, ${cl.color} 0%, rgba(194,65,12,0.5) 42%, rgba(67,20,7,0) 76%)`,
                transform: `rotate(${cl.rot}deg)`,
                willChange: 'transform, opacity',
              }}
              className="absolute rounded-full"
            />
          ))}

          {ENTRY_STREAKS.map((st) => (
            <motion.div
              key={st.id}
              initial={{ y: '110vh', opacity: 0 }}
              animate={{ y: '-35vh', opacity: [0, 0.95, 0.9, 0] }}
              transition={{
                duration: 0.72,
                delay: st.delay,
                ease: 'easeIn',
              }}
              style={{
                left: st.left,
                height: st.height,
                width: st.id % 3 === 0 ? 2.8 : 1.6,
                background: `linear-gradient(180deg, transparent 0%, ${st.color} 55%, transparent 100%)`,
                willChange: 'transform, opacity',
              }}
              className="absolute rounded-full"
            />
          ))}
        </div>
      )}
    </div>
  );
}
