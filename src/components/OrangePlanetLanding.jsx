import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import SignatureTimeMachine, { SHARED_TIMELINE_LABEL } from './SignatureTimeMachine';
import OrangePlanetPanorama from './OrangePlanetPanorama';

// Shortest signed angle difference in radians: result ∈ [-π, π]
const wrapRad = (angle) => {
  let a = angle % (Math.PI * 2);
  if (a > Math.PI) a -= Math.PI * 2;
  if (a < -Math.PI) a += Math.PI * 2;
  return a;
};

const deg = (d) => (d * Math.PI) / 180;
const MIN_PITCH = deg(-18);
const MAX_PITCH = deg(36);
const COMPASS_LABELS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];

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

/**
 * Crashed, Powerless Signature Time Machine resting on the Orange Planet surface.
 * Reuses the EXACT SAME SignatureTimeMachine component from Dec 31 & Galaxy.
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

    // After 2 pulls, battery is 0% DEAD — dry mechanical clunk ONLY (no sparks, no power, no glitch!)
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
        setPullCount(nextPull);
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
 * Stage 1 — Orange Planet (Terracotta Ember World)
 * Seamless 360° pure-canvas cylindrical panorama with continuous Left/Right/Up/Down arrows & drag-to-look!
 */
export default function OrangePlanetLanding({
  onCompleteAndReturn,
  onLanded,
  timelineLabel = SHARED_TIMELINE_LABEL,
}) {
  const [landed, setLanded] = useState(false);
  const [showEntryFx, setShowEntryFx] = useState(true);
  const [compassText, setCompassText] = useState('N · 0°');
  const audioCtxRef = useRef(null);

  // Continuous camera state (radians) mutated in RAF for buttery 60 FPS with ZERO React re-render lag
  const cameraRef = useRef({
    yaw: 0,
    pitch: 0,
    targetYaw: 0,
    targetPitch: 0,
    holdDirYaw: 0,
    holdDirPitch: 0,
  });

  const crashAnchorRef = useRef(null);
  const dragRef = useRef({ active: false, lastX: 0, lastY: 0, moved: false });
  const lastCompassRef = useRef('N · 0°');

  // Smooth inertia camera loop + live cylindrical projection for the crashed Time Machine overlay at 0° (N)
  useEffect(() => {
    if (!landed) return undefined;
    let rafId = 0;
    let lastTs = performance.now();

    const loop = (ts) => {
      const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;
      const cam = cameraRef.current;

      // Continuous rotation when holding L/R or U/D arrows
      if (cam.holdDirYaw !== 0) {
        cam.targetYaw += cam.holdDirYaw * deg(68) * dt;
      }
      if (cam.holdDirPitch !== 0) {
        cam.targetPitch = Math.max(MIN_PITCH, Math.min(MAX_PITCH, cam.targetPitch + cam.holdDirPitch * deg(42) * dt));
      }

      // Smooth exponential damping (silky natural camera inertia)
      const ease = 1 - Math.exp(-dt * 9.5);
      cam.yaw += (cam.targetYaw - cam.yaw) * ease;
      cam.pitch += (cam.targetPitch - cam.pitch) * ease;

      // Project crashed Time Machine (anchored at 0° N) smoothly across the full 360° wrap
      const anchor = crashAnchorRef.current;
      if (anchor) {
        const w = window.innerWidth || 390;
        const h = window.innerHeight || 844;
        const aspect = w / Math.max(1, h);
        const hFov = deg(Math.min(104, Math.max(66, 62 + aspect * 24)));
        const vFov = deg(64);
        const dTh = wrapRad(0 - cam.yaw);
        const screenX = (dTh / hFov) * w;
        const screenY = (cam.pitch / vFov) * h;

        const visible = Math.abs(dTh) < hFov * 0.86;
        anchor.style.visibility = visible ? 'visible' : 'hidden';
        if (visible) {
          anchor.style.transform = `translate3d(${screenX.toFixed(1)}px, ${screenY.toFixed(1)}px, 0)`;
        }
      }

      // Update compass pill text only when integer degree actually changes
      const degNorm = Math.round(((((cam.yaw * 180) / Math.PI) % 360) + 360) % 360) % 360;
      const dir = COMPASS_LABELS[Math.round(degNorm / 45) % 8];
      const nextText = `${dir} · ${degNorm}°`;
      if (nextText !== lastCompassRef.current) {
        lastCompassRef.current = nextText;
        setCompassText(nextText);
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [landed]);

  // 180ms delay before hold-to-spin kicks in so quick taps rotate an EXACT 45° / 16° with zero overshoot!
  const holdTimerRef = useRef(null);
  const heldRef = useRef(false);

  const startHold = (axis, dir) => {
    heldRef.current = false;
    if (holdTimerRef.current) clearTimeout(holdTimerRef.current);
    holdTimerRef.current = setTimeout(() => {
      heldRef.current = true;
      if (axis === 'yaw') cameraRef.current.holdDirYaw = dir;
      else cameraRef.current.holdDirPitch = dir;
    }, 180);
  };
  const stopHold = () => {
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    cameraRef.current.holdDirYaw = 0;
    cameraRef.current.holdDirPitch = 0;
  };

  useEffect(() => () => {
    if (holdTimerRef.current) clearTimeout(holdTimerRef.current);
  }, []);

  // Tap = EXACT 45° / 16° step; Hold = continuous silky spin
  const nudgeYaw = (dir) => {
    if (heldRef.current) { heldRef.current = false; return; }
    cameraRef.current.targetYaw += dir * deg(45);
    if (navigator.vibrate) navigator.vibrate(10);
  };
  const nudgePitch = (dir) => {
    if (heldRef.current) { heldRef.current = false; return; }
    cameraRef.current.targetPitch = Math.max(
      MIN_PITCH,
      Math.min(MAX_PITCH, cameraRef.current.targetPitch + dir * deg(16))
    );
    if (navigator.vibrate) navigator.vibrate(8);
  };

  // Drag / swipe anywhere on sky or ground to look smoothly around 360°
  const handlePointerDown = (e) => {
    if (!landed) return;
    if (e.target.closest('button, [role="button"]')) return;
    dragRef.current = { active: true, lastX: e.clientX, lastY: e.clientY, moved: false };
  };
  const handlePointerMove = (e) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.lastX;
    const dy = e.clientY - dragRef.current.lastY;
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;
    if (Math.abs(dx) > 1 || Math.abs(dy) > 1) dragRef.current.moved = true;

    const w = Math.max(320, window.innerWidth || 390);
    const h = Math.max(480, window.innerHeight || 844);
    cameraRef.current.targetYaw -= (dx / w) * deg(92);
    cameraRef.current.targetPitch = Math.max(
      MIN_PITCH,
      Math.min(MAX_PITCH, cameraRef.current.targetPitch + (dy / h) * deg(58))
    );
  };
  const handlePointerUp = () => {
    dragRef.current.active = false;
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
    <div
      className="fixed inset-0 z-[450] overflow-hidden select-none touch-none pointer-events-auto cursor-grab active:cursor-grabbing"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onPointerLeave={handlePointerUp}
    >
      <style>{`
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

      {/* LANDED 360° SEAMLESS CANVAS WORLD */}
      <motion.div
        initial={false}
        animate={{
          opacity: landed ? 1 : 0,
          scale: landed ? 1 : 1.04,
        }}
        transition={{
          opacity: { duration: 0.55, ease: 'easeOut' },
          scale: { duration: 0.9, ease: [0.22, 1, 0.36, 1] },
        }}
        className={`absolute inset-0 overflow-hidden bg-[#010208] ${landed ? '' : 'op-world-paused'}`}
      >
        {/* Seamless 2π-periodic 360° pure <canvas> panorama (zero seams, zero cuts!) */}
        <OrangePlanetPanorama cameraRef={cameraRef} active={landed} />

        {/* Crashed Time Machine + Crater + Debris + Smoke anchored seamlessly at 0° (N) in real cylindrical projection! */}
        <div
          ref={crashAnchorRef}
          style={{ willChange: 'transform' }}
          className="absolute inset-0 flex flex-col items-center justify-end overflow-visible pointer-events-none"
        >
          {/* Shallow Impact Crater Pit directly beneath the tilted machine */}
          <div
            className="pointer-events-none z-[15] absolute left-1/2 -translate-x-1/2 bottom-[9.5vh] w-[270px] sm:w-[320px] h-[54px] rounded-[50%]"
            style={{
              background:
                'radial-gradient(ellipse at center, rgba(16,5,2,0.92) 0%, rgba(44,11,4,0.75) 54%, rgba(124,45,18,0.0) 80%)',
              transform: 'rotate(-4deg)',
            }}
          />

          {/* EXACT SAME Signature Time Machine — interactive lever & smoke wisps */}
          <CrashedOrangeTimeMachine landed={landed} timelineLabel={timelineLabel} />

          {/* Gentle curling smoke wisps rising from the crashed battery canister, empty slots & crater */}
          {landed && (
            <div className="absolute inset-0 pointer-events-none z-[22] overflow-visible">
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

          {/* Foreground crater soil lip & detached mechanical shards burying only the lower corner */}
          <svg
            viewBox="0 0 400 130"
            preserveAspectRatio="xMidYMax meet"
            className="absolute left-1/2 -translate-x-1/2 bottom-[-1vh] w-[420px] max-w-[115vw] h-[17vh] min-h-[110px] pointer-events-none z-[25]"
          >
            <path
              d="M42,56 Q106,36 168,58 Q224,78 292,54 Q334,40 368,58 Q386,74 352,86 Q216,112 68,84 Q34,76 42,56 Z"
              fill="#431407"
            />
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
            <path d="M126,64 L108,76 L92,78" fill="none" stroke="#1e0703" strokeWidth="1.4" opacity="0.65" />
            <path d="M266,64 L288,78 L310,82" fill="none" stroke="#1e0703" strokeWidth="1.4" opacity="0.65" />
            <g transform="translate(86, 66) rotate(-22)">
              <circle cx="0" cy="0" r="11" fill="#6e3d24" stroke="#2c1208" strokeWidth="1.4" />
              <circle cx="0" cy="0" r="5" fill="#1d0b05" stroke="#854d2d" strokeWidth="1.5" />
              <rect x="-13" y="-2" width="4" height="4" fill="#6e3d24" />
              <rect x="9" y="-2" width="4" height="4" fill="#6e3d24" />
              <rect x="-2" y="-13" width="4" height="4" fill="#6e3d24" />
              <rect x="-2" y="9" width="4" height="4" fill="#6e3d24" />
            </g>
            <path d="M70,71 Q86,66 102,72 L102,82 L70,82 Z" fill="#431407" />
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
            <polygon
              points="296,62 322,55 316,69 292,71"
              fill="#4e3528"
              stroke="#241009"
              strokeWidth="1.2"
            />
            <line x1="298" y1="64" x2="314" y2="59" stroke="#9a5b32" strokeWidth="1" opacity="0.55" />
            <circle cx="118" cy="74" r="2.2" fill="#573b2c" stroke="#1e0703" strokeWidth="0.8" />
            <circle cx="282" cy="72" r="2.0" fill="#6e3d24" stroke="#1e0703" strokeWidth="0.8" />
          </svg>
        </div>

        {/* Fixed HUD: Back to Galaxy, live 360° compass, Up/Down tilt, Left/Right continuous turn arrows */}
        {landed && (
          <>
            {onCompleteAndReturn && (
              <button
                type="button"
                onClick={onCompleteAndReturn}
                className="fixed top-5 left-5 z-40 px-3 py-1.5 rounded-full bg-black/45 hover:bg-white/10 border border-amber-200/30 text-amber-100/80 text-[10px] font-bold tracking-[0.2em] uppercase backdrop-blur-sm cursor-pointer transition active:scale-95"
              >
                ‹ Galaxy
              </button>
            )}

            <div className="fixed top-5 left-1/2 -translate-x-1/2 z-40 px-3 py-1 rounded-full bg-black/45 border border-amber-200/25 text-amber-100/85 text-[10px] font-mono font-bold tracking-[0.18em] uppercase backdrop-blur-sm pointer-events-none">
              {compassText}
            </div>

            <div className="fixed top-5 right-5 z-40 flex flex-col gap-1.5">
              <button
                type="button"
                aria-label="Look up"
                onClick={() => nudgePitch(1)}
                onPointerDown={() => startHold('pitch', 1)}
                onPointerUp={stopHold}
                onPointerLeave={stopHold}
                onPointerCancel={stopHold}
                className="w-8 h-8 rounded-full bg-black/45 hover:bg-white/12 border border-amber-200/30 text-amber-100/90 text-sm font-bold flex items-center justify-center backdrop-blur-sm cursor-pointer transition active:scale-90"
              >
                ⌃
              </button>
              <button
                type="button"
                aria-label="Look down"
                onClick={() => nudgePitch(-1)}
                onPointerDown={() => startHold('pitch', -1)}
                onPointerUp={stopHold}
                onPointerLeave={stopHold}
                onPointerCancel={stopHold}
                className="w-8 h-8 rounded-full bg-black/45 hover:bg-white/12 border border-amber-200/30 text-amber-100/90 text-sm font-bold flex items-center justify-center backdrop-blur-sm cursor-pointer transition active:scale-90"
              >
                ⌄
              </button>
            </div>

            <button
              type="button"
              aria-label="Turn left"
              onClick={() => nudgeYaw(-1)}
              onPointerDown={() => startHold('yaw', -1)}
              onPointerUp={stopHold}
              onPointerLeave={stopHold}
              onPointerCancel={stopHold}
              className="fixed left-3 top-1/2 -translate-y-1/2 z-40 w-10 h-10 rounded-full bg-black/40 hover:bg-white/12 border border-amber-200/30 text-amber-100/90 text-xl font-bold flex items-center justify-center backdrop-blur-sm cursor-pointer transition active:scale-90"
            >
              ‹
            </button>
            <button
              type="button"
              aria-label="Turn right"
              onClick={() => nudgeYaw(1)}
              onPointerDown={() => startHold('yaw', 1)}
              onPointerUp={stopHold}
              onPointerLeave={stopHold}
              onPointerCancel={stopHold}
              className="fixed right-3 top-1/2 -translate-y-1/2 z-40 w-10 h-10 rounded-full bg-black/40 hover:bg-white/12 border border-amber-200/30 text-amber-100/90 text-xl font-bold flex items-center justify-center backdrop-blur-sm cursor-pointer transition active:scale-90"
            >
              ›
            </button>
          </>
        )}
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
