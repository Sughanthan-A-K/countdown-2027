import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import SignatureTimeMachine, { SHARED_TIMELINE_LABEL } from './SignatureTimeMachine';
import GalaxySky from './GalaxySky';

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

// Soft curling ash/smoke wisps drifting slowly up from the crashed smoldering Time Machine
const CRASH_SMOKE = [
  { id: 'sm-1', left: '24%', bottom: '20vh', size: 68, dur: 5.8, delay: 0.0, dx: -16 },
  { id: 'sm-2', left: '30%', bottom: '23vh', size: 84, dur: 6.9, delay: 1.9, dx: 14  },
  { id: 'sm-3', left: '46%', bottom: '18vh', size: 78, dur: 6.4, delay: 0.8, dx: -12 },
  { id: 'sm-4', left: '54%', bottom: '26vh', size: 62, dur: 5.4, delay: 2.6, dx: 18  },
  { id: 'sm-5', left: '62%', bottom: '17vh', size: 72, dur: 7.2, delay: 3.4, dx: -10 },
  { id: 'sm-6', left: '38%', bottom: '15vh', size: 92, dur: 7.6, delay: 4.1, dx: 12  },
];

// Slow ambient ember specks rising softly across the rocky orange surface after touchdown
const AMBIENT_EMBERS = Array.from({ length: 16 }, (_, i) => ({
  id: i,
  left: `${6 + ((i * 19.3) % 88)}%`,
  bottom: `${8 + ((i * 13.7) % 34)}%`,
  size: i % 4 === 0 ? 3.2 : i % 2 === 0 ? 2.2 : 1.5,
  dur: 4.5 + (i % 5) * 1.4,
  delay: (i * 0.45) % 4,
}));

/**
 * Crashed, Powerless Signature Time Machine resting on the Orange Planet surface.
 * Reuses the EXACT SAME SignatureTimeMachine component from Dec 31 & Galaxy:
 * - Same central body, red side lever, gears, cables, energy conduits, timeline monitor
 * - Same outer rotating clock ring & reverse-spinning clock hands
 * - ALL 3 crystal slots empty & damaged (matching the Galaxy crystal separation!)
 * - Warm orange environmental lighting & subtle resting crash tilt
 */
function CrashedOrangeTimeMachine({ landed, timelineLabel }) {
  const [leverPulled, setLeverPulled] = useState(false);
  const [isAttempting, setIsAttempting] = useState(false);
  const [pullCount, setPullCount] = useState(0); // 0 -> 16% (1 RED cell), 1 -> 8% (1 dying RED cell), 2+ -> 0% DEAD!
  const [sparkBurst, setSparkBurst] = useState(0);
  const [signalGlitch, setSignalGlitch] = useState(false);
  const [dimFlicker, setDimFlicker] = useState(false);

  const batteryLevel = pullCount === 0 ? 16 : pullCount === 1 ? 8 : 0;
  const isBatteryDead = batteryLevel === 0;

  const audioCtxRef = useRef(null);
  const timersRef = useRef([]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach(clearTimeout);
      timersRef.current = [];
    };
  }, []);

  // Occasional subtle ambient flicker / spark ONLY while a tiny drop of RED battery remains!
  useEffect(() => {
    if (!landed || isBatteryDead) return;
    let alive = true;
    let t = null;
    const pulse = () => {
      if (!alive) return;
      const roll = Math.random();
      if (roll < 0.36) {
        setDimFlicker(true);
        setTimeout(() => alive && setDimFlicker(false), 120 + Math.random() * 140);
      }
      if (roll < 0.22) {
        setSparkBurst((c) => c + 1);
      }
      t = setTimeout(pulse, 1700 + Math.random() * 2400);
    };
    t = setTimeout(pulse, 1300);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [landed, isBatteryDead]);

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
        osc.frequency.setValueAtTime(106, now);
        osc.frequency.exponentialRampToValueAtTime(46, now + 0.16);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.06, now + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.19);
      } else if (type === 'sputter') {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(128, now);
        osc.frequency.exponentialRampToValueAtTime(210, now + 0.28);
        osc.frequency.exponentialRampToValueAtTime(58, now + 0.92);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.045, now + 0.18);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.96);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.98);
      } else if (type === 'short') {
        const dur = 0.22;
        const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const f = ctx.createBiquadFilter();
        f.type = 'bandpass';
        f.frequency.setValueAtTime(1500, now);
        f.Q.setValueAtTime(2.6, now);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.075, now);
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

    setLeverPulled(true);
    setIsAttempting(true);
    playSound('lever');
    timersRef.current.push(setTimeout(() => setLeverPulled(false), 380));

    // After 3 pulls, battery is 0% DEAD — dry mechanical clunk ONLY (no sparks, no power, no glitch!)
    if (isBatteryDead) {
      if (navigator.vibrate) navigator.vibrate(14);
      timersRef.current.push(setTimeout(() => setIsAttempting(false), 480));
      return;
    }

    const nextPull = pullCount + 1;
    if (navigator.vibrate) navigator.vibrate([22, 18]);

    timersRef.current.push(setTimeout(() => playSound('sputter'), 110));
    timersRef.current.push(
      setTimeout(() => {
        playSound('short');
        setSparkBurst((c) => c + 1);
        setSignalGlitch(true);
        setDimFlicker(true);
        setPullCount(nextPull); // Drains RED battery step-by-step on every pull (3rd pull hits 0%!)
        if (navigator.vibrate) navigator.vibrate([32, 18, 24]);
      }, 540)
    );
    timersRef.current.push(
      setTimeout(() => {
        setDimFlicker(false);
        if (nextPull < 2) setSparkBurst((c) => c + 1);
      }, 780)
    );
    timersRef.current.push(
      setTimeout(() => {
        setSignalGlitch(false);
        setIsAttempting(false);
      }, 1250)
    );
  };

  return (
    <div className="relative z-20 mb-[3.5vh] sm:mb-[4.5vh] flex items-center justify-center">
      {/* Already crashed & resting in the soil the instant the clouds part (zero pop-in / slide-up!) */}
      <SignatureTimeMachine
        mode="orange"
        ambientTint="orange"
        crashedTilt
        crashedAngle={-15}
        installedCrystals={{ hex: false, circle: false, tri: false }}
        clocksRunning={{ left: false, right: false, outer: false }}
        batteryLevel={batteryLevel}
        powerTier={isBatteryDead ? 'off' : 'critical'}
        timelineLabel={timelineLabel}
        leverPulled={leverPulled}
        isAttempting={isAttempting}
        sparkBurst={sparkBurst}
        signalGlitch={signalGlitch}
        dimFlicker={dimFlicker}
        onLeverPull={triggerLever}
      />
    </div>
  );
}

/**
 * Stage 1 — Orange Planet (Terracotta Ember World) Cinematic Descent & Crashed Time Machine Surface
 */
export default function OrangePlanetLanding({
  onCompleteAndReturn,
  onLanded,
  timelineLabel = SHARED_TIMELINE_LABEL,
}) {
  const [landed, setLanded] = useState(false);
  const [showEntryFx, setShowEntryFx] = useState(true);
  // 360° panoramic camera: yaw in 90° steps (0=N, 1=E, 2=S, 3=W), pitch (-1=down, 0=horizon, 1=up)
  const [yawStep, setYawStep] = useState(0);
  const [pitchStep, setPitchStep] = useState(0);
  const audioCtxRef = useRef(null);

  const yawIndex = ((yawStep % 4) + 4) % 4;
  const yawDeg = yawIndex * 90;
  const compassLabel = ['N', 'E', 'S', 'W'][yawIndex];
  const pitchOffsetY = pitchStep === 1 ? '14vh' : pitchStep === -1 ? '-10vh' : '0vh';

  const turnLeft = () => {
    setYawStep((s) => s - 1);
    if (navigator.vibrate) navigator.vibrate(12);
  };
  const turnRight = () => {
    setYawStep((s) => s + 1);
    if (navigator.vibrate) navigator.vibrate(12);
  };
  const lookUp = () => {
    setPitchStep((p) => Math.min(1, p + 1));
    if (navigator.vibrate) navigator.vibrate(10);
  };
  const lookDown = () => {
    setPitchStep((p) => Math.max(-1, p - 1));
    if (navigator.vibrate) navigator.vibrate(10);
  };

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
      if (onLanded) onLanded();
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
        @keyframes op-ember {
          0% { transform: translateY(0px) translateX(0px); opacity: 0; }
          25% { opacity: 0.85; }
          100% { transform: translateY(-95px) translateX(18px); opacity: 0; }
        }
        @keyframes op-smoke {
          0%   { transform: translate3d(0, 0, 0) scale(0.55); opacity: 0; }
          20%  { opacity: 0.42; }
          65%  { opacity: 0.24; }
          100% { transform: translate3d(var(--sm-dx, 12px), -140px, 0) scale(1.65); opacity: 0; }
        }
        .op-world-paused,
        .op-world-paused * {
          animation-play-state: paused !important;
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
        className={`absolute inset-0 flex flex-col items-center justify-end overflow-hidden ${landed ? '' : 'op-world-paused'}`}
        style={{
          willChange: 'transform, opacity',
          background:
            'radial-gradient(ellipse at 52% 48%, #16143a 0%, #070a1c 55%, #010208 100%)',
        }}
      >
        {/* Minimal subtle corner return pill + 360° compass readout & look controls */}
        {landed && onCompleteAndReturn && (
          <button
            type="button"
            onClick={onCompleteAndReturn}
            className="fixed top-5 left-5 z-40 px-3 py-1.5 rounded-full bg-black/45 hover:bg-white/10 border border-amber-200/30 text-amber-100/80 text-[10px] font-bold tracking-[0.2em] uppercase backdrop-blur-sm cursor-pointer transition active:scale-95"
          >
            ‹ Galaxy
          </button>
        )}

        {landed && (
          <>
            {/* Compact Compass Angle Pill (top center) */}
            <div className="fixed top-5 left-1/2 -translate-x-1/2 z-40 px-3 py-1 rounded-full bg-black/45 border border-amber-200/25 text-amber-100/80 text-[10px] font-mono font-bold tracking-[0.2em] uppercase backdrop-blur-sm pointer-events-none">
              {compassLabel} · {yawDeg}°
            </div>

            {/* Up / Down vertical pitch arrows (top right) */}
            <div className="fixed top-5 right-5 z-40 flex flex-col gap-1.5">
              <button
                type="button"
                aria-label="Look up"
                onClick={lookUp}
                disabled={pitchStep >= 1}
                className="w-8 h-8 rounded-full bg-black/45 hover:bg-white/10 disabled:opacity-30 border border-amber-200/30 text-amber-100/90 text-sm font-bold flex items-center justify-center backdrop-blur-sm cursor-pointer transition active:scale-90"
              >
                ⌃
              </button>
              <button
                type="button"
                aria-label="Look down"
                onClick={lookDown}
                disabled={pitchStep <= -1}
                className="w-8 h-8 rounded-full bg-black/45 hover:bg-white/10 disabled:opacity-30 border border-amber-200/30 text-amber-100/90 text-sm font-bold flex items-center justify-center backdrop-blur-sm cursor-pointer transition active:scale-90"
              >
                ⌄
              </button>
            </div>

            {/* Left / Right 360° panoramic turn arrows */}
            <button
              type="button"
              aria-label="Turn left"
              onClick={turnLeft}
              className="fixed left-3 top-1/2 -translate-y-1/2 z-40 w-10 h-10 rounded-full bg-black/40 hover:bg-white/12 border border-amber-200/30 text-amber-100/90 text-xl font-bold flex items-center justify-center backdrop-blur-sm cursor-pointer transition active:scale-90"
            >
              ‹
            </button>
            <button
              type="button"
              aria-label="Turn right"
              onClick={turnRight}
              className="fixed right-3 top-1/2 -translate-y-1/2 z-40 w-10 h-10 rounded-full bg-black/40 hover:bg-white/12 border border-amber-200/30 text-amber-100/90 text-xl font-bold flex items-center justify-center backdrop-blur-sm cursor-pointer transition active:scale-90"
            >
              ›
            </button>
          </>
        )}

        {/* Vertical pitch tilt wrapper (Look Up = show more sky/planets, Look Down = show more crater/ground) */}
        <div
          className="absolute inset-0 transition-transform duration-500 ease-out"
          style={{ transform: `translate3d(0, ${pitchOffsetY}, 0)`, willChange: 'transform' }}
        >
        {/* 360° Sky & Distant Planets Container (seamless 4-panel horizontal wrap via pure GPU translate3d) */}
        <div
          className="absolute inset-0 pointer-events-none overflow-hidden"
          style={{ contain: 'layout style paint' }}
        >
          <GalaxySky paused={!landed} />

          <div
            className="absolute inset-0 flex w-[400vw] transition-transform duration-700 ease-out"
            style={{ transform: `translate3d(-${yawIndex * 100}vw, 0, 0)`, willChange: 'transform' }}
          >
            {/* 0° (N): Front sky — exact 5 distant planets above the crashed Time Machine */}
            <div className="relative w-screen h-full shrink-0">

          {/* Distant sky planets stay rock-steady when viewed from the Orange Planet surface */}
          {/* Planet 6: Ultra-Far Pale Blue Dot (Earth / Home) */}
          <div
            className="absolute left-[46%] top-[16%] w-[18px] h-[18px] rounded-full opacity-90"
            style={{
              background: 'radial-gradient(circle at 30% 30%, #e0f2fe 0%, #38bdf8 48%, #0c4a6e 88%, #020617 100%)',
              boxShadow: '0 0 12px rgba(125,211,252,0.55)',
            }}
          />

          {/* Planet 5: Far Ruby-Gold Ringed Dwarf */}
          <div
            style={{ transform: 'rotate(12deg)' }}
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
          </div>

          {/* Planet 3: Vivid Amethyst-Violet Ice Giant */}
          <div
            className="absolute left-[6%] sm:left-[12%] top-[36%] w-[68px] sm:w-[82px] h-[68px] sm:h-[82px] rounded-full overflow-hidden"
            style={{
              background: 'radial-gradient(circle at 28% 26%, #f5d0fe 0%, #a855f7 32%, #4c1d95 68%, #0f0722 95%)',
              boxShadow: '0 0 28px rgba(192,132,252,0.42), inset -12px -12px 22px rgba(0,0,0,0.82)',
            }}
          >
            <div className="absolute inset-x-[-10%] top-[36%] h-3 bg-fuchsia-200/20 blur-[2.5px] rotate-[10deg]" />
            <div className="absolute inset-x-[-10%] top-[62%] h-2.5 bg-purple-100/18 blur-[2px] rotate-[10deg]" />
          </div>

          {/* Planet 2: Radiant Emerald-Turquoise & Azure Ocean World */}
          <div
            className="absolute right-[8%] sm:right-[14%] top-[48%] w-[68px] sm:w-[84px] h-[68px] sm:h-[84px] rounded-full overflow-hidden"
            style={{
              background: 'radial-gradient(circle at 30% 28%, #a7f3d0 0%, #14b8a6 30%, #0369a1 64%, #082f49 92%)',
              boxShadow: '0 0 34px rgba(45,212,191,0.45), inset -14px -15px 26px rgba(0,0,0,0.80)',
            }}
          >
            <div className="absolute left-[14%] top-[24%] w-10 h-3 rounded-full bg-white/30 blur-[2.5px] -rotate-[12deg]" />
            <div className="absolute right-[10%] top-[54%] w-12 h-3.5 rounded-full bg-cyan-100/25 blur-[3px] rotate-[8deg]" />
          </div>

          {/* Planet 1: Golden Honey Saturn-Style Double-Ringed Gas Giant */}
          <div
            style={{ transform: 'rotate(-14deg)' }}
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
          </div>
            </div>

            {/* 90° (E): Twin Canyon Ridges & Distant Amber Mesas */}
            <div className="relative w-screen h-full shrink-0">
              <div
                className="absolute right-[18%] top-[18%] w-[44px] h-[44px] rounded-full opacity-75"
                style={{
                  background: 'radial-gradient(circle at 35% 32%, #fed7aa 0%, #ea580c 52%, #431407 95%)',
                  boxShadow: '0 0 24px rgba(251,146,60,0.35)',
                }}
              />
              <svg viewBox="0 0 400 220" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 w-full h-[46%]">
                <path d="M0,120 L58,64 L96,64 L132,108 L188,108 L224,46 L278,46 L318,96 L360,84 L400,118 L400,220 L0,220 Z" fill="#5c1f0c" />
                <path d="M0,152 Q72,118 156,144 T306,128 T400,148 L400,220 L0,220 Z" fill="#7c2d12" />
                <path d="M0,174 Q94,154 206,178 T400,164 L400,220 L0,220 Z" fill="#431407" />
              </svg>
            </div>

            {/* 180° (S): Vast Ember Plains & Glowing Basalt Fissures */}
            <div className="relative w-screen h-full shrink-0">
              <div
                className="absolute left-[24%] top-[24%] w-[26px] h-[26px] rounded-full opacity-70"
                style={{
                  background: 'radial-gradient(circle at 30% 30%, #e0e7ff 0%, #6366f1 55%, #1e1b4b 95%)',
                  boxShadow: '0 0 18px rgba(129,140,248,0.4)',
                }}
              />
              <svg viewBox="0 0 400 220" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 w-full h-[40%]">
                <path d="M0,96 Q110,82 210,94 T400,88 L400,220 L0,220 Z" fill="#6b240e" />
                <path d="M0,126 Q90,112 190,128 T400,118 L400,220 L0,220 Z" fill="#4a1808" />
                <path d="M88,162 L134,174 L168,168 M248,154 L292,166 L326,158" fill="none" stroke="#f97316" strokeWidth="1.6" opacity="0.45" />
                <path d="M0,180 Q130,170 260,184 T400,176 L400,220 L0,220 Z" fill="#2c0b04" />
              </svg>
            </div>

            {/* 270° (W): Ancient Rock Arch & Low Golden Horizon */}
            <div className="relative w-screen h-full shrink-0">
              <div
                className="absolute left-[14%] bottom-[34%] w-[72vw] h-[22vh] rounded-full opacity-60"
                style={{
                  background: 'radial-gradient(ellipse at center, rgba(251,191,36,0.28) 0%, rgba(234,88,12,0.16) 48%, transparent 78%)',
                }}
              />
              <svg viewBox="0 0 400 220" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 w-full h-[46%]">
                <path d="M0,128 Q90,104 162,122 L196,62 Q242,26 292,62 L322,118 Q364,108 400,122 L400,220 L0,220 Z" fill="#5c1f0c" />
                <path d="M206,120 Q242,68 280,120 Z" fill="#16143a" opacity="0.88" />
                <path d="M0,154 Q88,136 188,156 T400,144 L400,220 L0,220 Z" fill="#7c2d12" />
                <path d="M0,178 Q120,164 252,182 T400,172 L400,220 L0,220 Z" fill="#431407" />
              </svg>
            </div>
          </div>

          {/* Soft Warm Orange Atmospheric Horizon Haze */}
          <div
            className="absolute inset-x-0 bottom-[26%] h-[28%]"
            style={{
              background:
                'linear-gradient(180deg, rgba(234,88,12,0) 0%, rgba(194,65,12,0.28) 52%, rgba(234,88,12,0.58) 100%)',
            }}
          />
        </div>

        {/* Crashed Time Machine + Crater + Debris sits at 0° (N) and slides cleanly away when turning to 90°/180°/270° */}
        <div
          className="relative w-full h-full flex flex-col items-center justify-end transition-transform duration-700 ease-out"
          style={{
            transform: `translate3d(-${yawIndex * 100}vw, 0, 0)`,
            willChange: 'transform',
          }}
        >

        {/* Back Orange Planet Rocky Dunes (behind the crashed machine) */}
        <svg
          viewBox="0 0 400 220"
          preserveAspectRatio="none"
          className="absolute inset-x-0 bottom-0 w-full h-[38%] pointer-events-none z-10"
        >
          <path d="M0,74 Q65,40 135,66 T275,52 T400,70 L400,220 L0,220 Z" fill="#7c2d12" />
          <path d="M0,106 Q85,76 175,100 T335,86 T400,102 L400,220 L0,220 Z" fill="#9a3412" />
          <ellipse cx="78" cy="176" rx="28" ry="7" fill="#2c0b04" opacity="0.45" />
          <ellipse cx="322" cy="166" rx="34" ry="8" fill="#2c0b04" opacity="0.42" />
        </svg>

        {/* Shallow Impact Crater Pit directly beneath the tilted machine */}
        <div
          className="pointer-events-none z-[15] absolute left-1/2 -translate-x-1/2 bottom-[9.5vh] w-[270px] sm:w-[320px] h-[54px] rounded-[50%]"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(16,5,2,0.92) 0%, rgba(44,11,4,0.75) 54%, rgba(124,45,18,0.0) 80%)',
            transform: 'rotate(-4deg)',
          }}
        />

        {/* Slow Rising Ambient Terracotta Dust/Ember Specks (mounted strictly after clouds part!) */}
        {landed && (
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
        )}

        {/* EXACT SAME Signature Time Machine — ALREADY resting buried in crater when clouds clear! */}
        <CrashedOrangeTimeMachine landed={landed} timelineLabel={timelineLabel} />

        {/* Gentle curling smoke wisps rising from the crashed battery canister, empty slots & crater (mounted strictly after clouds part!) */}
        {landed && (
        <div className="absolute inset-0 pointer-events-none z-[22] overflow-hidden">
          {CRASH_SMOKE.map((sm) => (
            <div
              key={sm.id}
              style={{
                left: sm.left,
                bottom: sm.bottom,
                width: sm.size,
                height: sm.size,
                marginLeft: -sm.size * 0.5,
                background:
                  'radial-gradient(circle, rgba(168,142,126,0.34) 0%, rgba(120,82,64,0.18) 42%, rgba(44,24,18,0) 74%)',
                '--sm-dx': `${sm.dx}px`,
                animation: `op-smoke ${sm.dur}s ease-out ${sm.delay}s infinite`,
                willChange: 'transform, opacity',
              }}
              className="absolute rounded-full"
            />
          ))}
        </div>
        )}

        {/* Foreground Soil Berm, Shallow Crater Rim & Scattered Detached Mechanical Debris
            Overlaps the bottom tilted edge of the machine so it looks genuinely partially buried in the soil! */}
        <svg
          viewBox="0 0 400 130"
          preserveAspectRatio="xMidYMax slice"
          className="absolute inset-x-0 bottom-0 w-full h-[18.5vh] min-h-[120px] pointer-events-none z-[25]"
        >
          {/* Foreground dark soil ridge burying the lower tilted corner of the machine */}
          <path
            d="M0,48 Q58,34 114,50 Q162,64 210,60 Q258,56 308,42 Q356,30 400,44 L400,130 L0,130 Z"
            fill="#431407"
          />
          {/* Displaced shallow crater dirt rim around landing spot */}
          <path
            d="M78,56 Q128,36 178,58 Q226,76 286,54 Q314,44 334,54"
            fill="none"
            stroke="#9a3412"
            strokeWidth="7"
            strokeLinecap="round"
            opacity="0.72"
          />
          <path
            d="M92,62 Q146,45 198,64 Q246,80 302,58"
            fill="none"
            stroke="#2c0b04"
            strokeWidth="3.5"
            strokeLinecap="round"
            opacity="0.75"
          />
          {/* Subtle hairline ground cracks radiating from impact */}
          <path d="M126,64 L108,76 L92,78" fill="none" stroke="#1e0703" strokeWidth="1.4" opacity="0.65" />
          <path d="M266,64 L288,78 L310,82" fill="none" stroke="#1e0703" strokeWidth="1.4" opacity="0.65" />
          <path d="M204,70 L212,86 L202,98" fill="none" stroke="#1e0703" strokeWidth="1.2" opacity="0.55" />

          {/* Detached small gear half-buried left of the crater */}
          <g transform="translate(86, 66) rotate(-22)">
            <circle cx="0" cy="0" r="11" fill="#6e3d24" stroke="#2c1208" strokeWidth="1.4" />
            <circle cx="0" cy="0" r="5" fill="#1d0b05" stroke="#854d2d" strokeWidth="1.5" />
            <rect x="-13" y="-2" width="4" height="4" fill="#6e3d24" />
            <rect x="9" y="-2" width="4" height="4" fill="#6e3d24" />
            <rect x="-2" y="-13" width="4" height="4" fill="#6e3d24" />
            <rect x="-2" y="9" width="4" height="4" fill="#6e3d24" />
          </g>
          {/* Re-cover bottom edge of fallen gear with soil lip so it looks half-sunk */}
          <path d="M70,71 Q86,66 102,72 L102,82 L70,82 Z" fill="#431407" />

          {/* Detached bent copper cable snaking out from right lower side */}
          <path
            d="M258,56 C282,58 292,74 316,74 C328,74 334,68 340,70"
            fill="none"
            stroke="#3b2013"
            strokeWidth="3.6"
            strokeLinecap="round"
          />
          <path
            d="M258,56 C282,58 292,74 316,74"
            fill="none"
            stroke="#9a3412"
            strokeWidth="1.2"
            strokeDasharray="4 4"
            opacity="0.7"
          />

          {/* Detached small metallic armor shard resting right of crater */}
          <polygon
            points="296,62 322,55 316,69 292,71"
            fill="#4e3528"
            stroke="#241009"
            strokeWidth="1.2"
          />
          <line x1="298" y1="64" x2="314" y2="59" stroke="#9a5b32" strokeWidth="1" opacity="0.55" />

          {/* Two tiny bolts/rivet shards */}
          <circle cx="118" cy="74" r="2.2" fill="#573b2c" stroke="#1e0703" strokeWidth="0.8" />
          <circle cx="282" cy="72" r="2.0" fill="#6e3d24" stroke="#1e0703" strokeWidth="0.8" />
          <ellipse cx="148" cy="84" rx="18" ry="4" fill="#240903" opacity="0.52" />
          <ellipse cx="272" cy="88" rx="22" ry="4.5" fill="#240903" opacity="0.45" />
        </svg>
        </div>
        </div>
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
