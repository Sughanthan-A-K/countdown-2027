import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import SignatureTimeMachine, { SHARED_TIMELINE_LABEL } from './SignatureTimeMachine';
import PlanetPanoramaCanvas from './PlanetPanoramaCanvas';
import EmberGuideEntity from './EmberGuideEntity';
import GreenPlanetShip from './GreenPlanetShip';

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

const SPARE_PARTS = [
  { id: 'display', label: 'Display', short: 'DSP' },
  { id: 'wire',    label: 'Wire',    short: 'WIR' },
  { id: 'antenna', label: 'Antenna', short: 'ANT' },
];

// Logical, grounded deal-making dialogue with Vael (Ember World Nomad)
const VAEL_DIALOGUES = {
  intro: {
    alien: 'ᚺᛟ ᚲᛃᚨ ᚹᛖᛚᚺᛟᚱ · ᛊᚺᚨᚱᛞ',
    english: 'You fell from the broken sky. This is the Ember World — where time first learned to burn.',
  },
  who: {
    label: 'Who are you?',
    alien: 'ᚹᚨᛖᛚ · ᛖᛗᛒᛖᚱ · ᛚᛟᛟᛈ',
    english: 'I am Vael, the last Ember Walker. Centuries ago a fractured clock trapped me inside this loop too.',
  },
  where: {
    label: 'How did I get here?',
    alien: 'ᛊᚺᚨᚱᛞ · ᛊᚲᚤ · ᚱᛖᛊᛖᛏ',
    english: 'Your machine shattered overhead and tore three time shards across these skies. Without them, even death resets here.',
  },
  home: {
    label: 'Help me get home!',
    alien: 'ᛞᛖᚨᛚ · ᚱᛁᚠᛏ · ᚹᚨᚲᛖ',
    english: 'I cannot break this loop alone. Carry me out when your machine wakes… and I will open the rift to the next world.',
  },
  deal: {
    alien: 'ᛟᛈᛖᚾ · ᛖᛗᛖᚱᚨᛚᛞ · ᚱᛁᚠᛏ',
    english: 'Then our fates bind. Look East (76° E) and step through the Emerald Rift — the Green World holds the wrecked ship.',
  },
};

const ENTRY_CLOUDS = [
  { id: 'ec-1', x: '22%', y: '30%', w: '95vw',  h: '55vh', color: 'rgba(234,88,12,0.88)',  delay: 0.42, rot: -12 },
  { id: 'ec-2', x: '78%', y: '26%', w: '100vw', h: '58vh', color: 'rgba(251,146,60,0.82)', delay: 0.48, rot: 14 },
  { id: 'ec-3', x: '50%', y: '52%', w: '125vw', h: '68vh', color: 'rgba(154,52,18,0.92)',  delay: 0.54, rot: -6 },
  { id: 'ec-4', x: '18%', y: '72%', w: '105vw', h: '55vh', color: 'rgba(253,186,116,0.72)', delay: 0.62, rot: 10 },
  { id: 'ec-5', x: '80%', y: '74%', w: '105vw', h: '58vh', color: 'rgba(124,45,18,0.92)',  delay: 0.68, rot: -16 },
  { id: 'ec-6', x: '50%', y: '44%', w: '140vw', h: '80vh', color: 'rgba(249,115,22,0.94)', delay: 0.78, rot: 4 },
  { id: 'ec-7', x: '34%', y: '58%', w: '115vw', h: '60vh', color: 'rgba(254,215,170,0.68)', delay: 0.90, rot: -8 },
];

const ENTRY_STREAKS = Array.from({ length: 24 }, (_, i) => ({
  id: i,
  left: `${4 + (i * 4.1) % 92}%`,
  height: 70 + (i % 5) * 42,
  delay: 0.45 + (i % 8) * 0.09,
  color: i % 3 === 0 ? 'rgba(254,240,138,0.8)' : i % 2 === 0 ? 'rgba(253,186,116,0.75)' : 'rgba(251,146,60,0.7)',
}));

const CRASH_SMOKE = [
  { id: 'sm-1', left: '24%', bottom: '20vh', size: 68, dur: 5.8, delay: 0.0, dx: -16 },
  { id: 'sm-2', left: '30%', bottom: '23vh', size: 84, dur: 6.9, delay: 1.9, dx: 14  },
  { id: 'sm-3', left: '46%', bottom: '18vh', size: 78, dur: 6.4, delay: 0.8, dx: -12 },
  { id: 'sm-4', left: '54%', bottom: '26vh', size: 62, dur: 5.4, delay: 2.6, dx: 18  },
  { id: 'sm-5', left: '62%', bottom: '17vh', size: 72, dur: 7.2, delay: 3.4, dx: -10 },
  { id: 'sm-6', left: '38%', bottom: '15vh', size: 92, dur: 7.6, delay: 4.1, dx: 12  },
];

function PartIcon({ id, className = 'w-5 h-5' }) {
  if (id === 'display') {
    return (
      <svg viewBox="0 0 28 28" className={className}>
        <rect x="3" y="5" width="22" height="18" rx="3" fill="#180e0a" stroke="#fbbf24" strokeWidth="1.8" />
        <path d="M7,9 L14,15 L11,19 M14,15 L21,11" fill="none" stroke="#f59e0b" strokeWidth="1.3" strokeLinecap="round" />
        <circle cx="21" cy="18" r="1.4" fill="#ef4444" />
      </svg>
    );
  }
  if (id === 'wire') {
    return (
      <svg viewBox="0 0 28 28" className={className}>
        <path d="M5,19 C7,10 13,8 14,14 C15,20 21,18 23,9" fill="none" stroke="#fb923c" strokeWidth="2.6" strokeLinecap="round" />
        <circle cx="5" cy="19" r="2.2" fill="#fde68a" />
        <circle cx="23" cy="9" r="2.2" fill="#fde68a" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 28 28" className={className}>
      <line x1="14" y1="24" x2="14" y2="8" stroke="#cbd5e1" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="14" cy="7" r="2.6" fill="#34d399" />
      <path d="M8,11 Q5,7 8,3 M20,11 Q23,7 20,3" fill="none" stroke="#6ee7b7" strokeWidth="1.5" strokeLinecap="round" />
      <rect x="10" y="21" width="8" height="3.5" rx="1" fill="#7c2d12" stroke="#fdba74" strokeWidth="1" />
    </svg>
  );
}

function CrashedOrangeTimeMachine({ landed, timelineLabel, onInspect }) {
  const [leverPulled, setLeverPulled] = useState(false);
  const [isAttempting, setIsAttempting] = useState(false);
  const [pullCount, setPullCount] = useState(0);
  const [sparkBurst, setSparkBurst] = useState(0);
  const [signalGlitch, setSignalGlitch] = useState(false);
  const [dimFlicker, setDimFlicker] = useState(false);

  const batteryLevel = pullCount === 0 ? 16 : pullCount === 1 ? 8 : 0;
  const isBatteryDead = batteryLevel === 0;
  const audioCtxRef = useRef(null);
  const timersRef = useRef([]);

  useEffect(() => () => {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
  }, []);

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
      if (roll < 0.22) setSparkBurst((c) => c + 1);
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
    if (onInspect) onInspect();
    if (isAttempting || !landed) return;

    setLeverPulled(true);
    setIsAttempting(true);
    playSound('lever');
    timersRef.current.push(setTimeout(() => setLeverPulled(false), 380));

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
    <div
      onClick={() => { if (onInspect) onInspect(); }}
      className="relative z-20 mb-[3.5vh] sm:mb-[4.5vh] flex items-center justify-center pointer-events-auto"
    >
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
 * Shared Stage 2 Surface Experience:
 * - Orange Planet ('orange'): Crashed Time Machine -> Touch unlocks spare parts -> 1st-look Vael reveal at 180° S
 *   -> Build Signal Translator -> Logical deal dialogue -> Vael opens Emerald Portal (76° E)
 * - Green Planet ('green'): Same 360° canvas engine switched to Emerald World + crashed futuristic Spaceship at 0° N!
 */
export default function OrangePlanetLanding({
  onLanded,
  timelineLabel = SHARED_TIMELINE_LABEL,
}) {
  const [activePlanet, setActivePlanet] = useState('orange'); // 'orange' | 'green'
  const [portalWarping, setPortalWarping] = useState(false);
  const [landed, setLanded] = useState(false);
  const [showEntryFx, setShowEntryFx] = useState(true);
  const [compassText, setCompassText] = useState('N · 0°');

  // Parts & tray stay HIDDEN until user interacts with the crashed Time Machine OR meets Vael!
  const [machineInspected, setMachineInspected] = useState(false);
  const [collectedParts, setCollectedParts] = useState({ display: false, wire: false, antenna: false });
  const [encounterPhase, setEncounterPhase] = useState('exploring'); // 'exploring' | 'met_vael' | 'building' | 'translated' | 'portal_open'
  const [vaelVisible, setVaelVisible] = useState(false);
  const [vaelJustRevealed, setVaelJustRevealed] = useState(false);
  const [facingSouth, setFacingSouth] = useState(false);
  const [facingNorth, setFacingNorth] = useState(true);
  const [toastText, setToastText] = useState('');
  const [activeDialogueKey, setActiveDialogueKey] = useState('intro');
  const [askedKeys, setAskedKeys] = useState({});
  const [decoding, setDecoding] = useState(false);
  const [shipInspected, setShipInspected] = useState(false);

  const audioCtxRef = useRef(null);
  const toastTimerRef = useRef(null);
  const vaelRevealedRef = useRef(false);
  const facingSouthRef = useRef(false);
  const facingNorthRef = useRef(true);
  const crashAnchorRef = useRef(null);
  const vaelAnchorRef = useRef(null);
  const portalAnchorRef = useRef(null);
  const shipAnchorRef = useRef(null);
  const holdTimerRef = useRef(null);
  const heldRef = useRef(false);
  const lastCompassRef = useRef('N · 0°');
  const dragRef = useRef({ active: false, lastX: 0, lastY: 0 });

  const cameraRef = useRef({
    yaw: 0,
    pitch: 0,
    targetYaw: 0,
    targetPitch: 0,
    holdDirYaw: 0,
    holdDirPitch: 0,
  });

  const collectedCount =
    (collectedParts.display ? 1 : 0) +
    (collectedParts.wire ? 1 : 0) +
    (collectedParts.antenna ? 1 : 0);
  const allPartsCollected = collectedCount === 3;
  const partsUnlocked = machineInspected || encounterPhase !== 'exploring';

  const showToast = (msg, dur = 3000) => {
    setToastText(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastText(''), dur);
  };

  const playTone = (freq, endFreq = freq, dur = 0.25, type = 'sine', vol = 0.055) => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtxRef.current) audioCtxRef.current = new AudioCtx();
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + dur);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(vol, now + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur + 0.05);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.06);
    } catch (_) {}
  };

  const playVaelSting = () => {
    playTone(96, 56, 1.35, 'sawtooth', 0.055);
    playTone(144, 88, 1.45, 'triangle', 0.03);
  };

  const playPortalHum = () => {
    playTone(180, 520, 0.9, 'sine', 0.055);
    playTone(270, 780, 1.0, 'triangle', 0.03);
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

  const handleInspectMachine = () => {
    if (machineInspected) return;
    setMachineInspected(true);
    playTone(460, 620, 0.2, 'sine', 0.045);
    showToast('Spare parts scattered around the crater! Try looking around too.', 3200);
  };

  const collectPart = (partId, label) => {
    if (collectedParts[partId]) return;
    setCollectedParts((prev) => ({ ...prev, [partId]: true }));
    if (navigator.vibrate) navigator.vibrate(18);
    playTone(520, 740, 0.22, 'sine', 0.05);
    if (encounterPhase === 'met_vael') {
      const rem = 2 - collectedCount;
      showToast(
        rem <= 0
          ? `${label} found! Tap BUILD TRANSLATOR.`
          : `${label} saved for the translator (${rem} left).`,
        2600
      );
    } else {
      showToast(`${label} collected… might be useful soon.`, 2300);
    }
  };

  const handleVaelTap = () => {
    if (encounterPhase === 'exploring') {
      setEncounterPhase('met_vael');
      setMachineInspected(true);
      playVaelSting();
      showToast("I can't understand him… Wait here! I can build a translator.", 3600);
    } else if (encounterPhase === 'met_vael') {
      playVaelSting();
      showToast(
        allPartsCollected
          ? 'Tap BUILD TRANSLATOR below!'
          : 'Collect Display, Wire & Antenna near the machine (0° N).',
        3200
      );
    }
  };

  const handleBuildTranslator = () => {
    if (!allPartsCollected || encounterPhase !== 'met_vael') return;
    setEncounterPhase('building');
    playTone(440, 660, 0.35, 'sine', 0.05);
    if (navigator.vibrate) navigator.vibrate([20, 40, 28]);
    setTimeout(() => {
      playTone(620, 920, 0.35, 'triangle', 0.05);
      setEncounterPhase('translated');
      setActiveDialogueKey('intro');
      setDecoding(true);
      setTimeout(() => setDecoding(false), 620);
    }, 1750);
  };

  const handleSelectReply = (key) => {
    setActiveDialogueKey(key);
    setAskedKeys((prev) => ({ ...prev, [key]: true }));
    setDecoding(true);
    playTone(640, 820, 0.2, 'sine', 0.045);
    if (navigator.vibrate) navigator.vibrate(14);
    setTimeout(() => setDecoding(false), 600);
  };

  const handleAcceptDeal = () => {
    setEncounterPhase('portal_open');
    setActiveDialogueKey('deal');
    setDecoding(true);
    playPortalHum();
    if (navigator.vibrate) navigator.vibrate([25, 45, 35]);
    setTimeout(() => setDecoding(false), 620);
    showToast('Emerald Rift opened East (76° E)! Turn right to enter.', 4000);
  };

  const handleEnterPortal = () => {
    if (portalWarping) return;
    setPortalWarping(true);
    playPortalHum();
    if (navigator.vibrate) navigator.vibrate([30, 50, 40]);

    setTimeout(() => {
      setActivePlanet('green');
      setToastText('');
      // Reset camera straight ahead facing the crashed spaceship on Green World!
      cameraRef.current.yaw = 0;
      cameraRef.current.targetYaw = 0;
      cameraRef.current.pitch = 0;
      cameraRef.current.targetPitch = 0;
    }, 850);

    setTimeout(() => {
      setPortalWarping(false);
      showToast('Arrived on the Green World. Inspect the wrecked ship ahead!', 3600);
    }, 1650);
  };

  const handleInspectShip = () => {
    setShipInspected(true);
    playTone(320, 480, 0.25, 'triangle', 0.05);
    showToast('Hull damaged · Hyperdrive offline · Needs 3 Time Shards to launch!', 3800);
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
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      if (holdTimerRef.current) clearTimeout(holdTimerRef.current);
    };
  }, []);

  // Live smooth 360° camera + cylindrical projection loop
  useEffect(() => {
    if (!landed) return undefined;
    let rafId = 0;
    let lastTs = performance.now();

    const loop = (ts) => {
      const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;
      const cam = cameraRef.current;

      if (cam.holdDirYaw !== 0) cam.targetYaw += cam.holdDirYaw * deg(68) * dt;
      if (cam.holdDirPitch !== 0) {
        cam.targetPitch = Math.max(MIN_PITCH, Math.min(MAX_PITCH, cam.targetPitch + cam.holdDirPitch * deg(42) * dt));
      }

      const ease = 1 - Math.exp(-dt * 9.5);
      cam.yaw += (cam.targetYaw - cam.yaw) * ease;
      cam.pitch += (cam.targetPitch - cam.pitch) * ease;

      const w = window.innerWidth || 390;
      const h = window.innerHeight || 844;
      const hFov = deg(Math.min(104, Math.max(66, 62 + (w / Math.max(1, h)) * 24)));
      const vFov = deg(64);
      const screenY = (cam.pitch / vFov) * h;

      // Project 0° N landmark (Time Machine on Orange / Spaceship on Green)
      const dNorth = wrapRad(0 - cam.yaw);
      const northVis = Math.abs(dNorth) < hFov * 0.86;
      const northX = (dNorth / hFov) * w;

      const cAnchor = crashAnchorRef.current;
      if (cAnchor) {
        cAnchor.style.visibility = northVis ? 'visible' : 'hidden';
        if (northVis) cAnchor.style.transform = `translate3d(${northX.toFixed(1)}px, ${screenY.toFixed(1)}px, 0)`;
      }

      const sAnchor = shipAnchorRef.current;
      if (sAnchor) {
        sAnchor.style.visibility = northVis ? 'visible' : 'hidden';
        if (northVis) sAnchor.style.transform = `translate3d(${northX.toFixed(1)}px, ${screenY.toFixed(1)}px, 0)`;
      }

      const nowNorth = Math.abs(dNorth) < deg(48);
      if (nowNorth !== facingNorthRef.current) {
        facingNorthRef.current = nowNorth;
        setFacingNorth(nowNorth);
      }

      // Orange Planet ONLY: 1st-look reveal of Vael at 180° S!
      if (activePlanet === 'orange') {
        const dSouth = wrapRad(Math.PI - cam.yaw);
        const absSouth = Math.abs(dSouth);

        if (!vaelRevealedRef.current && absSouth < deg(48)) {
          vaelRevealedRef.current = true;
          setVaelVisible(true);
          setVaelJustRevealed(true);
          setMachineInspected(true);
          setEncounterPhase((p) => (p === 'exploring' ? 'met_vael' : p));
          playVaelSting();
          if (navigator.vibrate) navigator.vibrate([38, 28, 55]);
          setTimeout(() => setVaelJustRevealed(false), 750);
          showToast("Wait… who is that?! I can't understand his words.", 3600);
        }

        const kAnchor = vaelAnchorRef.current;
        if (kAnchor) {
          const kX = (dSouth / hFov) * w;
          const kVis = vaelRevealedRef.current && absSouth < hFov * 0.85;
          kAnchor.style.visibility = kVis ? 'visible' : 'hidden';
          if (kVis) kAnchor.style.transform = `translate3d(${kX.toFixed(1)}px, ${screenY.toFixed(1)}px, 0)`;
        }

        const nowSouth = vaelRevealedRef.current && absSouth < deg(48);
        if (nowSouth !== facingSouthRef.current) {
          facingSouthRef.current = nowSouth;
          setFacingSouth(nowSouth);
        }

        // Emerald Portal anchored at 76° E (right under the Green World in the sky!)
        const pAnchor = portalAnchorRef.current;
        if (pAnchor) {
          const dEast = wrapRad(deg(76) - cam.yaw);
          const pVis = Math.abs(dEast) < hFov * 0.85;
          const pX = (dEast / hFov) * w;
          pAnchor.style.visibility = pVis ? 'visible' : 'hidden';
          if (pVis) pAnchor.style.transform = `translate3d(${pX.toFixed(1)}px, ${screenY.toFixed(1)}px, 0)`;
        }
      }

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
  }, [landed, activePlanet]);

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
  const nudgeYaw = (dir) => {
    if (heldRef.current) { heldRef.current = false; return; }
    cameraRef.current.targetYaw += dir * deg(45);
    if (navigator.vibrate) navigator.vibrate(10);
  };
  const nudgePitch = (dir) => {
    if (heldRef.current) { heldRef.current = false; return; }
    cameraRef.current.targetPitch = Math.max(MIN_PITCH, Math.min(MAX_PITCH, cameraRef.current.targetPitch + dir * deg(16)));
    if (navigator.vibrate) navigator.vibrate(8);
  };

  const handlePointerDown = (e) => {
    if (!landed || e.target.closest('button, [role="button"]')) return;
    dragRef.current = { active: true, lastX: e.clientX, lastY: e.clientY };
  };
  const handlePointerMove = (e) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.lastX;
    const dy = e.clientY - dragRef.current.lastY;
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;
    const w = Math.max(320, window.innerWidth || 390);
    const h = Math.max(480, window.innerHeight || 844);
    cameraRef.current.targetYaw -= (dx / w) * deg(92);
    cameraRef.current.targetPitch = Math.max(MIN_PITCH, Math.min(MAX_PITCH, cameraRef.current.targetPitch + (dy / h) * deg(58)));
  };
  const handlePointerUp = () => { dragRef.current.active = false; };

  const readyForDeal = Boolean(askedKeys.home || (askedKeys.who && askedKeys.where));
  const isOrangeWorld = activePlanet === 'orange';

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
        @keyframes portal-spin {
          from { transform: rotate(0deg); }
          to   { transform: rotate(360deg); }
        }
        .op-world-paused,
        .op-world-paused * {
          animation-play-state: paused !important;
        }
      `}</style>

      {/* LANDED 360° SHARED CANVAS WORLD (Orange Ember World -> Emerald Green World!) */}
      <motion.div
        initial={false}
        animate={{ opacity: landed ? 1 : 0, scale: landed ? 1 : 1.04 }}
        transition={{ opacity: { duration: 0.55, ease: 'easeOut' }, scale: { duration: 0.9, ease: [0.22, 1, 0.36, 1] } }}
        className={`absolute inset-0 overflow-hidden bg-[#010208] ${landed ? '' : 'op-world-paused'}`}
      >
        {/* SINGLE shared seamless 360° canvas engine for BOTH planets */}
        <PlanetPanoramaCanvas theme={activePlanet} cameraRef={cameraRef} active={landed} />

        {/* ===== ORANGE PLANET LANDMARKS ===== */}
        {isOrangeWorld && (
          <>
            {/* 0° N: Crashed Time Machine + Crater + Parts (unlocked on touch!) */}
            <div
              ref={crashAnchorRef}
              style={{ willChange: 'transform' }}
              className="absolute inset-0 flex flex-col items-center justify-end overflow-visible pointer-events-none"
            >
              <div
                className="pointer-events-none z-[15] absolute left-1/2 -translate-x-1/2 bottom-[9.5vh] w-[270px] sm:w-[320px] h-[54px] rounded-[50%]"
                style={{
                  background: 'radial-gradient(ellipse at center, rgba(16,5,2,0.92) 0%, rgba(44,11,4,0.75) 54%, rgba(124,45,18,0) 80%)',
                  transform: 'rotate(-4deg)',
                }}
              />

              <CrashedOrangeTimeMachine
                landed={landed}
                timelineLabel={timelineLabel}
                onInspect={handleInspectMachine}
              />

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
                        background: 'radial-gradient(circle, rgba(168,142,126,0.34) 0%, rgba(120,82,64,0.18) 42%, rgba(44,24,18,0) 74%)',
                        '--sm-dx': `${sm.dx}px`,
                        animation: `op-smoke ${sm.dur}s ease-out ${sm.delay}s infinite`,
                        willChange: 'transform, opacity',
                      }}
                      className="absolute rounded-full"
                    />
                  ))}
                </div>
              )}

              <svg
                viewBox="0 0 400 130"
                preserveAspectRatio="xMidYMax meet"
                className="absolute left-1/2 -translate-x-1/2 bottom-[-1vh] w-[420px] max-w-[115vw] h-[17vh] min-h-[110px] pointer-events-none z-[25]"
              >
                <path d="M42,56 Q106,36 168,58 Q224,78 292,54 Q334,40 368,58 Q386,74 352,86 Q216,112 68,84 Q34,76 42,56 Z" fill="#431407" />
                <path d="M78,56 Q128,36 178,58 Q226,76 286,54 Q314,44 334,54" fill="none" stroke="#9a3412" strokeWidth="7" strokeLinecap="round" opacity="0.72" />
                <path d="M92,62 Q146,45 198,64 Q246,80 302,58" fill="none" stroke="#2c0b04" strokeWidth="3.5" strokeLinecap="round" opacity="0.75" />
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
                <path d="M258,56 C282,58 292,74 316,74 C328,74 334,68 340,70" fill="none" stroke="#3b2013" strokeWidth="3.6" strokeLinecap="round" />
                <path d="M258,56 C282,58 292,74 316,74" fill="none" stroke="#9a3412" strokeWidth="1.2" strokeDasharray="4 4" opacity="0.7" />
                <polygon points="296,62 322,55 316,69 292,71" fill="#4e3528" stroke="#241009" strokeWidth="1.2" />
                <circle cx="118" cy="74" r="2.2" fill="#573b2c" stroke="#1e0703" strokeWidth="0.8" />
                <circle cx="282" cy="72" r="2.0" fill="#6e3d24" stroke="#1e0703" strokeWidth="0.8" />
              </svg>

              {/* Spare parts ONLY appear after touching the Time Machine or meeting Vael! */}
              {landed && partsUnlocked && encounterPhase !== 'translated' && encounterPhase !== 'portal_open' && (
                <>
                  {!collectedParts.display && (
                    <button
                      type="button"
                      onClick={() => collectPart('display', 'Display')}
                      className="pointer-events-auto cursor-pointer absolute left-[18%] sm:left-[26%] bottom-[13vh] z-30 flex flex-col items-center transition active:scale-90"
                    >
                      <span className="p-1.5 rounded-xl bg-black/55 border border-amber-300/65 shadow-[0_0_16px_rgba(251,191,36,0.45)] animate-pulse">
                        <PartIcon id="display" className="w-6 h-6" />
                      </span>
                      <span className="mt-0.5 text-[8px] font-bold tracking-[0.16em] uppercase text-amber-200">Display</span>
                    </button>
                  )}
                  {!collectedParts.wire && (
                    <button
                      type="button"
                      onClick={() => collectPart('wire', 'Wire')}
                      className="pointer-events-auto cursor-pointer absolute right-[17%] sm:right-[26%] bottom-[11.5vh] z-30 flex flex-col items-center transition active:scale-90"
                    >
                      <span className="p-1.5 rounded-xl bg-black/55 border border-orange-300/65 shadow-[0_0_16px_rgba(251,146,60,0.45)] animate-pulse">
                        <PartIcon id="wire" className="w-6 h-6" />
                      </span>
                      <span className="mt-0.5 text-[8px] font-bold tracking-[0.16em] uppercase text-orange-200">Wire</span>
                    </button>
                  )}
                  {!collectedParts.antenna && (
                    <button
                      type="button"
                      onClick={() => collectPart('antenna', 'Antenna')}
                      className="pointer-events-auto cursor-pointer absolute right-[28%] sm:right-[34%] bottom-[21vh] z-30 flex flex-col items-center transition active:scale-90"
                    >
                      <span className="p-1.5 rounded-xl bg-black/55 border border-emerald-300/65 shadow-[0_0_16px_rgba(52,211,153,0.45)] animate-pulse">
                        <PartIcon id="antenna" className="w-6 h-6" />
                      </span>
                      <span className="mt-0.5 text-[8px] font-bold tracking-[0.16em] uppercase text-emerald-200">Antenna</span>
                    </button>
                  )}
                </>
              )}
            </div>

            {/* 180° S: Vael (Grounded Ember World Nomad — appears on 1st look!) */}
            <div
              ref={vaelAnchorRef}
              style={{ willChange: 'transform', visibility: vaelVisible ? 'visible' : 'hidden' }}
              className="absolute inset-0 flex flex-col items-center justify-end pb-[16vh] pointer-events-none z-25"
            >
              {vaelVisible && (
                <EmberGuideEntity
                  isRevealing={vaelJustRevealed}
                  isSpeaking={facingSouth}
                  translated={encounterPhase === 'translated' || encounterPhase === 'portal_open'}
                  summoningPortal={encounterPhase === 'portal_open'}
                  alienText={(VAEL_DIALOGUES[activeDialogueKey] || VAEL_DIALOGUES.intro).alien}
                  onTap={handleVaelTap}
                />
              )}
            </div>

            {/* 76° E: Glowing Emerald-Teal Rift Portal (appears after deal with Vael!) */}
            {encounterPhase === 'portal_open' && (
              <div
                ref={portalAnchorRef}
                style={{ willChange: 'transform' }}
                className="absolute inset-0 flex flex-col items-center justify-end pb-[22vh] pointer-events-none z-30"
              >
                <button
                  type="button"
                  onClick={handleEnterPortal}
                  aria-label="Enter Emerald Portal to Green World"
                  className="pointer-events-auto cursor-pointer relative w-[166px] h-[238px] flex flex-col items-center justify-center transition active:scale-95"
                >
                  <div
                    className="absolute -inset-6 rounded-full"
                    style={{
                      background: 'radial-gradient(ellipse at center, rgba(45,212,191,0.45) 0%, rgba(16,185,129,0.2) 48%, rgba(0,0,0,0) 76%)',
                    }}
                  />
                  <div
                    className="absolute inset-0 rounded-[50%] border-[3px] border-teal-200/80 shadow-[0_0_32px_rgba(45,212,191,0.85),inset_0_0_34px_rgba(16,185,129,0.9)]"
                    style={{
                      background: 'radial-gradient(ellipse at center, #ccfbf1 0%, #14b8a6 28%, #065f46 66%, #022c22 92%)',
                    }}
                  />
                  <div
                    className="absolute inset-4 rounded-[50%] border-[2px] border-dashed border-emerald-200/75"
                    style={{ animation: 'portal-spin 8s linear infinite' }}
                  />
                  <div
                    className="absolute inset-9 rounded-[50%] border border-teal-100/65"
                    style={{ animation: 'portal-spin 5s linear infinite reverse' }}
                  />
                  <span className="relative z-10 px-3 py-1 rounded-full bg-black/65 border border-teal-200/75 text-teal-100 text-[9px] font-mono font-bold tracking-[0.22em] uppercase">
                    Enter Rift ›
                  </span>
                </button>
              </div>
            )}
          </>
        )}

        {/* ===== GREEN PLANET LANDMARK (0° N: Crashed Spaceship!) ===== */}
        {!isOrangeWorld && (
          <div
            ref={shipAnchorRef}
            style={{ willChange: 'transform' }}
            className="absolute inset-0 flex flex-col items-center justify-end pb-[14vh] pointer-events-none z-25"
          >
            <GreenPlanetShip onInspect={handleInspectShip} />
          </div>
        )}

        {/* Fixed Minimal HUD — NO ‹ Galaxy pill! */}
        {landed && (
          <>
            <div className={`fixed top-5 left-1/2 -translate-x-1/2 z-40 px-3.5 py-1 rounded-full bg-black/48 border text-[10px] font-mono font-bold tracking-[0.18em] uppercase backdrop-blur-sm pointer-events-none ${
              isOrangeWorld ? 'border-amber-200/25 text-amber-100/85' : 'border-emerald-300/30 text-emerald-100/90'
            }`}>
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
                className="w-8 h-8 rounded-full bg-black/45 hover:bg-white/12 border border-white/25 text-white/90 text-sm font-bold flex items-center justify-center backdrop-blur-sm cursor-pointer transition active:scale-90"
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
                className="w-8 h-8 rounded-full bg-black/45 hover:bg-white/12 border border-white/25 text-white/90 text-sm font-bold flex items-center justify-center backdrop-blur-sm cursor-pointer transition active:scale-90"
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
              className="fixed left-3 top-1/2 -translate-y-1/2 z-40 w-10 h-10 rounded-full bg-black/40 hover:bg-white/12 border border-white/25 text-white/90 text-xl font-bold flex items-center justify-center backdrop-blur-sm cursor-pointer transition active:scale-90"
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
              className="fixed right-3 top-1/2 -translate-y-1/2 z-40 w-10 h-10 rounded-full bg-black/40 hover:bg-white/12 border border-white/25 text-white/90 text-xl font-bold flex items-center justify-center backdrop-blur-sm cursor-pointer transition active:scale-90"
            >
              ›
            </button>

            {toastText && (
              <div className="fixed top-16 inset-x-4 z-40 flex justify-center pointer-events-none">
                <div className={`px-4 py-1.5 rounded-full bg-black/78 border text-[11px] font-medium tracking-wide text-center shadow-lg max-w-[340px] ${
                  isOrangeWorld ? 'border-amber-300/35 text-amber-100' : 'border-emerald-300/40 text-emerald-100'
                }`}>
                  {toastText}
                </div>
              </div>
            )}

            {/* Orange World: Bottom Inventory Tray (hidden until user touches Time Machine or meets Vael!) */}
            {isOrangeWorld && partsUnlocked && encounterPhase !== 'translated' && encounterPhase !== 'portal_open' && encounterPhase !== 'building' && (
              <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 flex items-center gap-2 px-3 py-2 rounded-2xl bg-black/72 border border-amber-200/25 backdrop-blur-sm shadow-[0_10px_28px_rgba(0,0,0,0.75)]">
                {SPARE_PARTS.map((part) => {
                  const has = collectedParts[part.id];
                  return (
                    <div
                      key={part.id}
                      className={`w-11 h-11 rounded-xl border flex flex-col items-center justify-center transition ${
                        has
                          ? 'bg-amber-950/55 border-amber-300/65 shadow-[0_0_12px_rgba(251,191,36,0.28)]'
                          : 'bg-black/45 border-white/12 opacity-55'
                      }`}
                    >
                      <PartIcon id={part.id} className={`w-5 h-5 ${has ? 'opacity-100' : 'opacity-35 grayscale'}`} />
                      <span className="text-[7px] font-bold tracking-[0.12em] uppercase text-amber-100/80 mt-0.5">{part.short}</span>
                    </div>
                  );
                })}
                {encounterPhase === 'met_vael' && allPartsCollected ? (
                  <button
                    type="button"
                    onClick={handleBuildTranslator}
                    className="ml-1 px-3 py-2 rounded-xl bg-gradient-to-b from-amber-400 to-orange-600 text-black font-black text-[10px] tracking-[0.14em] uppercase shadow-[0_0_18px_rgba(251,191,36,0.65)] cursor-pointer transition active:scale-95 animate-pulse"
                  >
                    Build<br />Translator
                  </button>
                ) : (
                  <div className="ml-1 text-[8px] font-mono uppercase tracking-[0.14em] text-amber-100/60 leading-tight px-1">
                    {collectedCount}/3<br />Parts
                    {encounterPhase === 'met_vael' && !facingNorth && !allPartsCollected && (
                      <span className="block text-amber-300/90 mt-0.5">↺ 0° N</span>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* 1.75s Translator Assembly */}
            {isOrangeWorld && encounterPhase === 'building' && (
              <div className="fixed inset-0 z-50 bg-black/78 flex flex-col items-center justify-center px-6">
                <div className="flex items-center gap-4 mb-5">
                  <motion.div
                    initial={{ x: -36, opacity: 0.4, rotate: -18 }}
                    animate={{ x: 0, opacity: 1, rotate: 0 }}
                    transition={{ duration: 0.7 }}
                    className="p-2.5 rounded-2xl bg-amber-950/70 border border-amber-300/70"
                  >
                    <PartIcon id="display" className="w-9 h-9" />
                  </motion.div>
                  <motion.div
                    initial={{ y: 28, opacity: 0.4 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ duration: 0.7, delay: 0.12 }}
                    className="p-2.5 rounded-2xl bg-orange-950/70 border border-orange-300/70"
                  >
                    <PartIcon id="wire" className="w-9 h-9" />
                  </motion.div>
                  <motion.div
                    initial={{ x: 36, opacity: 0.4, rotate: 18 }}
                    animate={{ x: 0, opacity: 1, rotate: 0 }}
                    transition={{ duration: 0.7, delay: 0.24 }}
                    className="p-2.5 rounded-2xl bg-emerald-950/70 border border-emerald-300/70"
                  >
                    <PartIcon id="antenna" className="w-9 h-9" />
                  </motion.div>
                </div>
                <div className="text-xs font-mono font-bold tracking-[0.28em] uppercase text-emerald-300 animate-pulse">
                  Linking Signal Translator…
                </div>
              </div>
            )}

            {/* Signal Translator HUD + Logical Deal Dialogue */}
            {isOrangeWorld && (encounterPhase === 'translated' || encounterPhase === 'portal_open') && (() => {
              const line = VAEL_DIALOGUES[activeDialogueKey] || VAEL_DIALOGUES.intro;
              return (
                <div className="fixed bottom-3 inset-x-3 z-40 max-w-[385px] mx-auto rounded-2xl bg-black/84 border border-emerald-400/45 p-3 shadow-[0_0_28px_rgba(16,185,129,0.22)] backdrop-blur-sm">
                  <div className="flex items-center justify-between mb-1.5 pb-1 border-b border-emerald-400/20">
                    <span className="flex items-center gap-1.5 text-[9px] font-mono font-bold tracking-[0.2em] uppercase text-emerald-300">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      Vael · {encounterPhase === 'portal_open' ? 'Rift Open (76° E)' : facingSouth ? 'Signal Locked' : 'Turn 180° S'}
                    </span>
                    <span className="text-[8px] font-mono text-amber-200/70">EN</span>
                  </div>
                  <p className="text-[11px] font-mono text-emerald-100/95 leading-snug min-h-[34px]">
                    {decoding ? line.alien : `"${line.english}"`}
                  </p>

                  {encounterPhase === 'translated' && (
                    <div className="mt-2.5 flex flex-col gap-1.5">
                      <div className="grid grid-cols-3 gap-1.5">
                        {['who', 'where', 'home'].map((k) => {
                          const opt = VAEL_DIALOGUES[k];
                          const active = activeDialogueKey === k;
                          const done = askedKeys[k];
                          return (
                            <button
                              key={k}
                              type="button"
                              onClick={() => handleSelectReply(k)}
                              className={`px-2 py-2 rounded-xl border text-[9px] font-bold leading-tight cursor-pointer transition active:scale-95 ${
                                active
                                  ? 'bg-emerald-500/25 border-emerald-300/80 text-emerald-100'
                                  : done
                                    ? 'bg-white/5 border-white/15 text-amber-100/65 hover:bg-white/10'
                                    : 'bg-amber-950/35 border-amber-300/35 text-amber-100/90 hover:bg-amber-900/45'
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                      {readyForDeal && (
                        <button
                          type="button"
                          onClick={handleAcceptDeal}
                          className="w-full py-2 rounded-xl bg-gradient-to-r from-teal-500 to-emerald-400 text-black font-black text-[10px] tracking-[0.18em] uppercase shadow-[0_0_18px_rgba(45,212,191,0.55)] cursor-pointer transition active:scale-95"
                        >
                          Deal — Take Me to the Next World ›
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })()}

            {/* Green World Wrecked Ship Inspection Card */}
            {!isOrangeWorld && shipInspected && (
              <div className="fixed bottom-4 inset-x-4 z-40 max-w-[360px] mx-auto rounded-2xl bg-black/82 border border-emerald-400/45 p-3.5 text-center backdrop-blur-sm shadow-[0_0_24px_rgba(16,185,129,0.28)]">
                <div className="text-[10px] font-mono font-bold tracking-[0.24em] uppercase text-emerald-300 mb-1">
                  Green World · Wrecked Vessel
                </div>
                <p className="text-[11px] text-emerald-100/90 leading-relaxed">
                  Hull breached. Hyperdrive offline. Repair this ship to travel between planets and recover the 3 Time Shards!
                </p>
              </div>
            )}
          </>
        )}
      </motion.div>

      {/* Emerald Portal Warp Transition Flash */}
      {portalWarping && (
        <motion.div
          initial={{ opacity: 0, scale: 0.4 }}
          animate={{ opacity: [0, 1, 1, 0], scale: [0.4, 1.5, 2.2, 2.6] }}
          transition={{ duration: 1.65, times: [0, 0.35, 0.65, 1], ease: 'easeInOut' }}
          style={{
            background: 'radial-gradient(circle at center, #ccfbf1 0%, #14b8a6 32%, #064e3b 68%, #010508 96%)',
          }}
          className="fixed inset-0 z-[60] pointer-events-none"
        />
      )}

      {/* Atmospheric Cloud-Plunge Entry FX */}
      {showEntryFx && (
        <div className="absolute inset-0 pointer-events-none z-50 overflow-hidden">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 0.92, 0.98, 0] }}
            transition={{ duration: 2.35, times: [0, 0.36, 0.56, 1], ease: 'easeInOut' }}
            style={{ background: 'radial-gradient(circle at 50% 50%, #fb923c 0%, #c2410c 48%, #431407 90%)' }}
            className="absolute inset-0"
          />
          {ENTRY_CLOUDS.map((cl) => (
            <motion.div
              key={cl.id}
              initial={{ opacity: 0, scale: 0.35, y: 120 }}
              animate={{ opacity: [0, 0.92, 0.85, 0], scale: [0.35, 1.35, 2.2, 2.85], y: [120, 0, -140, -260] }}
              transition={{ duration: 1.75, delay: cl.delay, times: [0, 0.35, 0.65, 1], ease: [0.22, 0.85, 0.32, 1] }}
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
              transition={{ duration: 0.72, delay: st.delay, ease: 'easeIn' }}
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
