import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import SignatureTimeMachine, { SHARED_TIMELINE_LABEL } from './SignatureTimeMachine';
import PlanetPanoramaCanvas from './PlanetPanoramaCanvas';
import EmberGuideEntity from './EmberGuideEntity';
import { setSpaceAmbience } from '../utils/spaceSoundEngine';

const wrapRad = (angle) => {
  let a = angle % (Math.PI * 2);
  if (a > Math.PI) a -= Math.PI * 2;
  if (a < -Math.PI) a += Math.PI * 2;
  return a;
};

const deg = (d) => (d * Math.PI) / 180;
const MIN_PITCH = deg(-18);
const MAX_PITCH = deg(52);
const COMPASS_LABELS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];

// Exact verbatim 80-line story script across Sections 3 -> 8 (both EN & Tanglish)!
const LANG_TEXT = {
  en: {
    // 3. Free Fall (23–30)
    fallIntro: 'I need that Time Machine to get back home!',
    fallGrab1: "I've got to grab it, no matter what!",
    fallGrab2a: "Let's bring it a little closer.",
    fallGrab2b: "Hold on! I've got to hold it tight!",
    fallGotIt: 'Oh my God! We got it! Got it!',
    fallCrash: "Oh my God! We're going to fall! We're going to crash!",

    // 4. Landing & Optional Power Drain (31–47)
    wakeLines: [
      'Oh my God! Where am I?',
      'What planet is this?',
      "I have no idea what's happening here!",
      "I don't even know how this Time Machine got here!",
    ],
    machineTapLines: [
      'Oh my God! The Time Machine is broken!',
      'All these parts are scattered into pieces!',
      'Oh no! But the battery level is still at 16%.',
      "Let's try turning it on one more time.",
    ],
    lever1Lines: [
      'Oh shit! The battery is really low now!',
      'Only 8% left!',
      'No balance!',
      "Okay, if I try one more time, it'll drop to zero.",
    ],
    lever2Lines: [
      "Oh no! It's zero now!",
      'How am I going to escape from here?',
      "Let's try to find another solution.",
      'I think all the power is gone.',
      "Okay, let's look around this planet and see if we can find anything useful.",
    ],
    lever3Lines: [
      'I think all the power is gone.',
      "Okay, let's look around this planet and see if we can find anything useful.",
    ],

    // 5. Finding the Parts (48–54)
    firstPartLead: 'Okay, looking at these broken pieces…',
    pickDisplay: 'Found a Monitor!',
    pickMic: 'Found a Mic!',
    pickAntenna: 'Found an Antenna!',
    pickChip: 'Found a Chip!',
    allPartsNoVaelLines: [
      "There's a Mic, an Antenna, a Chip, and a Monitor!",
      'Okay, we can use these to build something!',
      'With these four parts, we can at least build a Translator.',
    ],
    allPartsWithVaelLines: [
      'Okay, looking at these broken pieces…',
      "There's a Mic, an Antenna, a Chip, and a Monitor!",
      'Okay, we can use these to build something!',
      'With these four parts, we can at least build a Translator.',
      'Then I can translate whatever language that alien is speaking into a language I understand.',
      "Based on the basic science I know, I'll try to build one.",
      'I think this might actually work!',
    ],

    // 6. First Encounter With Alien (55–60)
    vaelFirstLines: [
      'Oh no! Who is that?!',
      'Who are you?',
      'Oh my God! Are there aliens on this planet too?',
      "I can't understand what you're saying!",
      'Okay, let me see if I can build something using these broken parts.',
      'Wait… I think I can create a small Translator!',
    ],
    vaelNeedPartsLines: [
      "I can't understand what you're saying!",
      'Okay, let me see if I can build something using these broken parts.',
      'Wait… I think I can create a small Translator!',
    ],
    vaelHavePartsLines: [
      'Then I can translate whatever language that alien is speaking into a language I understand.',
      "Based on the basic science I know, I'll try to build one.",
      'I think this might actually work!',
    ],

    // 7. Building the Translator (61–72)
    buildBtn: 'Build Translator',
    build1a: "Okay, first, let's build the Translator.",
    build1b: "I'll connect the Monitor to the Chip using these wires.",
    build1c: 'The Chip will work as the motherboard.',
    build2: "Now, let's connect the Antenna.",
    build3a: 'And most importantly, the Mic!',
    build3b: 'Okay, the Mic is attached too.',
    build4a: 'Locking this Antenna signal!',
    build4b: 'Let me adjust the signal properly.',
    build4c: 'Okay, just a little more adjustment!',
    buildDoneLines: [
      'The Translator is ready!',
      'Okay, I hope everything works correctly now.',
      "Let's test it!",
    ],

    // 8. Translator – Signal Testing (73–80)
    transHeader: 'Translator status…',
    transLocked: 'Signal received!',
    transTurn: 'Turn 180° S',
    transReadyHint: 'The Translator is showing a signal!',
    transTurnHint: "Okay, let's tune it and see if it's working correctly.",
    transTestBtn: 'Receive & Tune Signal',
    transTestLines: [
      "Let's receive the alien voice signal and process it.",
      'Okay, signal received!',
      'Now, it should display the translation in just two seconds.',
      'Okay… now!',
      "Oh! It's displaying correctly!",
    ],
    transVerified: "Oh! It's displaying correctly!",
  },
  tanglish: {
    // 3. Free Fall (23–30)
    fallIntro: 'Veetuku poga enakku andha Time Machine venum!',
    fallGrab1: 'Eppadiyaachum adha pidikkanum!',
    fallGrab2a: 'Innum konjam kitta kondu varalaam.',
    fallGrab2b: 'Wait! Adha tight-aa pidikkanum!',
    fallGotIt: 'Oh my God! Pidichitom! Pidichiten!',
    fallCrash: 'Oh my God! Namma keela vizha porom! Crash aaga porom!',

    // 4. Landing & Optional Power Drain (31–47)
    wakeLines: [
      'Oh my God! Naan enga irukken?',
      'Idhu enna planet?',
      'Inga enna nadakkudhune enakku onnume theriyala!',
      'Indha Time Machine inga eppadi vandhuchune theriyala!',
    ],
    machineTapLines: [
      'Oh my God! Time Machine odanju pochu!',
      'Indha parts ellam thundu thundaa sidhari kedakku!',
      'Oh no! Aana battery level innum 16%-la irukku.',
      'Innum oru vaati on panni paapom.',
    ],
    lever1Lines: [
      'Oh shit! Battery romba low aayiduchu!',
      '8% thaan irukku!',
      'Balance-eh illa!',
      'Okay, innum oru vaati try panna zero aayidum.',
    ],
    lever2Lines: [
      'Oh no! Ippo zero aayiduchu!',
      'Inga irundhu naan eppadi thappikka poren?',
      'Vera solution thedi paapom.',
      'Power ellam poiduchu nu ninaikkiren.',
      'Okay, indha planet-a suthi paathu edhaachum useful-aa kedakkudhanu paapom.',
    ],
    lever3Lines: [
      'Power ellam poiduchu nu ninaikkiren.',
      'Okay, indha planet-a suthi paathu edhaachum useful-aa kedakkudhanu paapom.',
    ],

    // 5. Finding the Parts (48–54)
    firstPartLead: 'Okay, indha odanja pieces-a paakumbodhu…',
    pickDisplay: 'Oru Monitor kedachiduchu!',
    pickMic: 'Oru Mic kedachiduchu!',
    pickAntenna: 'Oru Antenna kedachiduchu!',
    pickChip: 'Oru Chip kedachiduchu!',
    allPartsNoVaelLines: [
      'Mic, Antenna, Chip, apparam oru Monitor irukku!',
      'Okay, idha vachi edhaachum build pannalaam!',
      'Indha naalu parts vachi oru Translator-aavadhu build pannalaam.',
    ],
    allPartsWithVaelLines: [
      'Okay, indha odanja pieces-a paakumbodhu…',
      'Mic, Antenna, Chip, apparam oru Monitor irukku!',
      'Okay, idha vachi edhaachum build pannalaam!',
      'Indha naalu parts vachi oru Translator-aavadhu build pannalaam.',
      'Appo andha alien pesura language-a enaku puriyura maadhiri translate pannalaam.',
      'Enaku therinja basic science vachi onnu build panni paapom.',
      'Idhu nijamave work aagum nu ninaikkiren!',
    ],

    // 6. First Encounter With Alien (55–60)
    vaelFirstLines: [
      'Oh no! Adhu yaaru?!',
      'Neenga yaaru?',
      'Oh my God! Indha planet-layum aliens irukkaangala?',
      'Neenga solradhu enakku puriyala!',
      'Okay, indha broken parts vachi edhaachum build panna mudiyumanu paapom.',
      'Wait… oru chinna Translator create pannalaam nu ninaikkiren!',
    ],
    vaelNeedPartsLines: [
      'Neenga solradhu enakku puriyala!',
      'Okay, indha broken parts vachi edhaachum build panna mudiyumanu paapom.',
      'Wait… oru chinna Translator create pannalaam nu ninaikkiren!',
    ],
    vaelHavePartsLines: [
      'Appo andha alien pesura language-a enaku puriyura maadhiri translate pannalaam.',
      'Enaku therinja basic science vachi onnu build panni paapom.',
      'Idhu nijamave work aagum nu ninaikkiren!',
    ],

    // 7. Building the Translator (61–72)
    buildBtn: 'Translator Build Pannu',
    build1a: 'Okay, first Translator build pannalaam.',
    build1b: 'Indha wires vachi Monitor-a Chip-oda connect panren.',
    build1c: 'Indha Chip motherboard maadhiri work aagum.',
    build2: 'Ippo Antenna-va connect pannalaam.',
    build3a: 'Mukkiyamana onnu—Mic!',
    build3b: 'Okay, Mic-um attach aayiduchu.',
    build4a: 'Indha Antenna signal-a lock panren!',
    build4b: 'Signal-a correct-aa adjust pannalaam.',
    build4c: 'Okay, innum konjam adjustment!',
    buildDoneLines: [
      'Translator ready aayiduchu!',
      'Okay, ellam correct-aa work aagum nu namburen.',
      'Test panni paapom!',
    ],

    // 8. Translator – Signal Testing (73–80)
    transHeader: 'Translator status…',
    transLocked: 'Signal received!',
    transTurn: '180° S Thirumbu',
    transReadyHint: 'Translator oru signal kaatudhu!',
    transTurnHint: 'Okay, tune panni correct-aa work aagudhanu paapom.',
    transTestBtn: 'Signal Receive & Tune Pannu',
    transTestLines: [
      'Alien voice signal-a receive panni process pannalaam.',
      'Okay, signal received!',
      'Ippo rendu second-la translation kaatanum.',
      'Okay… ippo!',
      'Oh! Correct-aa display aagudhu!',
    ],
    transVerified: 'Oh! Correct-aa display aagudhu!',
  },
};

const SALVAGE_PARTS = [
  { id: 'display', name: 'Monitor',    posClass: 'left-[16%] sm:left-[26%] bottom-[13vh]', delay: '0s',   textKey: 'pickDisplay' },
  { id: 'mic',     name: 'Microphone', posClass: 'right-[16%] sm:right-[26%] bottom-[11.5vh]', delay: '0.7s', textKey: 'pickMic' },
  { id: 'antenna', name: 'Antenna',    posClass: 'right-[27%] sm:right-[34%] bottom-[22vh]', delay: '1.3s', textKey: 'pickAntenna' },
  { id: 'chip',    name: 'Chip',       posClass: 'left-[29%] sm:left-[36%] bottom-[20vh]', delay: '1.9s', textKey: 'pickChip' },
];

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
  if (id === 'mic') {
    return (
      <svg viewBox="0 0 28 28" className={className}>
        <rect x="10" y="4" width="8" height="12" rx="4" fill="#1c1917" stroke="#fb923c" strokeWidth="1.8" />
        <path d="M7,12 C7,17 10,19 14,19 C18,19 21,17 21,12" fill="none" stroke="#fdba74" strokeWidth="1.6" strokeLinecap="round" />
        <line x1="14" y1="19" x2="14" y2="24" stroke="#fdba74" strokeWidth="1.6" strokeLinecap="round" />
        <line x1="10" y1="24" x2="18" y2="24" stroke="#fb923c" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  }
  if (id === 'antenna') {
    return (
      <svg viewBox="0 0 28 28" className={className}>
        <line x1="14" y1="24" x2="14" y2="8" stroke="#cbd5e1" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="14" cy="7" r="2.6" fill="#34d399" />
        <path d="M8,11 Q5,7 8,3 M20,11 Q23,7 20,3" fill="none" stroke="#6ee7b7" strokeWidth="1.5" strokeLinecap="round" />
        <rect x="10" y="21" width="8" height="3.5" rx="1" fill="#7c2d12" stroke="#fdba74" strokeWidth="1" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 28 28" className={className}>
      <rect x="7" y="7" width="14" height="14" rx="2.2" fill="#064e3b" stroke="#34d399" strokeWidth="1.6" />
      <rect x="11" y="11" width="6" height="6" rx="1" fill="#a7f3d0" opacity="0.85" />
      <path d="M10,4 V7 M14,4 V7 M18,4 V7 M10,21 V24 M14,21 V24 M18,21 V24 M4,10 H7 M4,14 H7 M4,18 H7 M21,10 H24 M21,14 H24 M21,18 H24" stroke="#6ee7b7" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}

function TranslatorAssemblyOverlay({ step, t }) {
  return (
    <div className="fixed inset-0 z-50 bg-black/82 flex flex-col items-center justify-center px-6">
      <div className="relative w-[220px] h-[250px] flex items-center justify-center">
        <div
          className="absolute inset-4 rounded-full transition-opacity duration-500"
          style={{
            opacity: step >= 7 ? 0.95 : 0.3,
            background: 'radial-gradient(circle, rgba(16,185,129,0.42) 0%, rgba(16,185,129,0) 72%)',
          }}
        />
        <motion.div
          initial={{ y: -56, opacity: 0 }}
          animate={step >= 4 ? { y: 0, opacity: 1 } : { y: -56, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 220, damping: 18 }}
          className="absolute top-[12px] left-1/2 -translate-x-1/2 flex flex-col items-center"
        >
          <PartIcon id="antenna" className="w-12 h-12" />
        </motion.div>
        <div className="relative mt-[38px] w-[144px] h-[162px] rounded-2xl border-2 border-amber-400/55 bg-gradient-to-b from-[#1f1612] to-[#0b0807] flex flex-col items-center justify-center p-3 shadow-[0_14px_40px_rgba(0,0,0,0.85)]">
          <motion.div
            initial={{ scale: 0.5, y: 24, opacity: 0 }}
            animate={step >= 1 ? { scale: 1, y: 0, opacity: 1 } : { scale: 0.5, y: 24, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 240, damping: 20 }}
            className="absolute bottom-[14px] flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-950/75 border border-emerald-400/45"
          >
            <PartIcon id="chip" className="w-6 h-6" />
            <span className="text-[7px] font-mono text-emerald-200 tracking-widest uppercase">CORE</span>
          </motion.div>
          <motion.div
            initial={{ scale: 0.7, opacity: 0 }}
            animate={step >= 2 ? { scale: 1, opacity: 1 } : { scale: 0.7, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 220, damping: 19 }}
            className={`absolute top-[16px] w-[112px] h-[64px] rounded-xl border flex flex-col items-center justify-center px-2 transition-colors duration-300 ${
              step >= 7
                ? 'bg-[#041f19] border-emerald-300/80 shadow-[0_0_16px_rgba(52,211,153,0.45)]'
                : 'bg-[#120b08] border-amber-300/60'
            }`}
          >
            {step >= 7 ? (
              <>
                <div className="flex items-center gap-0.5 mb-1">
                  {[6, 12, 8, 16, 10, 14, 7].map((h, i) => (
                    <span key={i} className="w-[3px] rounded-full bg-emerald-300 animate-pulse" style={{ height: `${h}px` }} />
                  ))}
                </div>
                <span className="text-[8px] font-mono font-bold tracking-[0.18em] text-emerald-200 uppercase">
                  Signal Ready
                </span>
              </>
            ) : (
              <PartIcon id="display" className="w-8 h-8" />
            )}
          </motion.div>
        </div>
        <motion.div
          initial={{ x: 52, opacity: 0 }}
          animate={step >= 5 ? { x: 0, opacity: 1 } : { x: 52, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 220, damping: 18 }}
          className="absolute right-[10px] top-[120px] p-1.5 rounded-xl bg-black/80 border border-orange-300/60"
        >
          <PartIcon id="mic" className="w-8 h-8" />
        </motion.div>
      </div>
      <div className="mt-2 px-4 py-1.5 rounded-full bg-black/70 border border-emerald-300/40 text-emerald-200 text-[11px] font-mono font-bold tracking-[0.18em] uppercase text-center">
        {step === 1 && t.build1a}
        {step === 2 && t.build1b}
        {step === 3 && t.build1c}
        {step === 4 && t.build2}
        {step === 5 && t.build3a}
        {step === 6 && t.build3b}
        {step === 7 && t.build4a}
        {step === 8 && t.build4b}
        {step >= 9 && t.build4c}
      </div>
    </div>
  );
}

function CrashedOrangeTimeMachine({ landed, timelineLabel, onBodyTap, onLeverPullResult }) {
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
    if (isAttempting || !landed) return;
    setLeverPulled(true);
    setIsAttempting(true);
    playSound('lever');
    timersRef.current.push(setTimeout(() => setLeverPulled(false), 380));

    if (isBatteryDead) {
      if (navigator.vibrate) navigator.vibrate(14);
      if (onLeverPullResult) onLeverPullResult(3);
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
        // Show hero reaction ~0.48s AFTER the battery drop visibly appears!
        if (onLeverPullResult) {
          timersRef.current.push(setTimeout(() => onLeverPullResult(nextPull), 480));
        }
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
      onClick={(e) => {
        if (e.target.closest('[role="button"]')) return;
        if (onBodyTap) onBodyTap();
      }}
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
 * Orange Planet Experience:
 * 1. Continuous Free-Fall -> "Language is fading!" -> choose English or Tanglish!
 * 2. Interactive "Grab the drifting Time Machine!" (2 quick taps pull it tight while wind rushes!)
 * 3. Heavy THUMP impact -> slow 3-blink eyelid wake-up -> stand up into seamless 360° Ember World!
 * 4. Smart readable subtitle system (min 3s read-lock before tap-to-dismiss, replay button ↺, fixed viewport!)
 * 5. Unlabeled star-glint salvage (Monitor/Mic/Antenna/Chip) -> 1st-look Vael reveal -> 4-step Translator build!
 */
export default function OrangePlanetLanding({
  onLanded,
  timelineLabel = SHARED_TIMELINE_LABEL,
}) {
  const [lang, setLang] = useState(null); // null -> player chooses 'en' | 'tanglish' while falling!
  const t = LANG_TEXT[lang || 'en'];

  // POV phases: 'lang_pick' -> 'grab_fall' -> 'crashing' -> 'impact' -> 'blink1' -> 'blink1_close' -> 'blink2' -> 'blink2_close' -> 'standing' -> 'awake'
  const [povPhase, setPovPhase] = useState('lang_pick');
  const [grabTaps, setGrabTaps] = useState(0);
  const [landed, setLanded] = useState(false);
  const [showEntryFx, setShowEntryFx] = useState(true);
  const [compassText, setCompassText] = useState('N · 0°');

  // Calm user-paced subtitle queue (NEVER auto-skips! Stays until user taps!)
  const [subtitleQueue, setSubtitleQueue] = useState([]);
  const [subtitle, setSubtitle] = useState('');
  const [lastSubtitle, setLastSubtitle] = useState('');
  const [collectedParts, setCollectedParts] = useState({
    display: false,
    mic: false,
    antenna: false,
    chip: false,
  });

  const [encounterPhase, setEncounterPhase] = useState('exploring'); // 'exploring' | 'met_vael' | 'building' | 'translated'
  const [buildStep, setBuildStep] = useState(0);
  const [signalTested, setSignalTested] = useState(false); // Sections 8: lines 73-75 -> button -> 76-80!
  const [vaelVisible, setVaelVisible] = useState(false);
  const [vaelJustRevealed, setVaelJustRevealed] = useState(false);
  const [facingSouth, setFacingSouth] = useState(false);

  const audioCtxRef = useRef(null);
  const vaelRevealedRef = useRef(false);
  const facingSouthRef = useRef(false);
  const crashAnchorRef = useRef(null);
  const vaelAnchorRef = useRef(null);
  const holdTimerRef = useRef(null);
  const heldRef = useRef(false);
  const lastCompassRef = useRef('N · 0°');
  const dragRef = useRef({ active: false, lastX: 0, lastY: 0 });
  const wakeTimersRef = useRef([]);
  // Smooth ~5s human get-up camera animation (starts lying flat at 36° looking UP -> slowly rises to 0° horizon!)
  const riseAnimRef = useRef({ active: false, startTs: 0, dur: 4.8 });

  const cameraRef = useRef({
    yaw: 0,
    pitch: 0,
    targetYaw: 0,
    targetPitch: 0,
    holdDirYaw: 0,
    holdDirPitch: 0,
  });

  const collectedCount = SALVAGE_PARTS.reduce((acc, p) => acc + (collectedParts[p.id] ? 1 : 0), 0);
  const allPartsCollected = collectedCount === SALVAGE_PARTS.length;

  // Hard 2.5s anti-spam read lock on EVERY subtitle — accidental/fast double-taps are completely ignored!
  const SUB_LOCK_MS = 2500;
  const subShownAtRef = useRef(0);

  useEffect(() => {
    subShownAtRef.current = performance.now();
  }, []);

  const saySubtitle = (lines) => {
    const arr = Array.isArray(lines) ? lines.filter(Boolean) : [lines];
    if (!arr.length) return;
    subShownAtRef.current = performance.now();
    setSubtitle(arr[0]);
    setLastSubtitle(arr[0]);
    setSubtitleQueue(arr.slice(1));
  };

  const dismissSubtitle = () => {
    if (performance.now() - subShownAtRef.current < SUB_LOCK_MS) return; // blocks accidental/fast taps!
    subShownAtRef.current = performance.now();
    if (subtitleQueue.length > 0) {
      const [next, ...rest] = subtitleQueue;
      setSubtitle(next);
      setLastSubtitle(next);
      setSubtitleQueue(rest);
    } else {
      setSubtitle('');
    }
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

  const playImpactThump = () => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtxRef.current) audioCtxRef.current = new AudioCtx();
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(118, now);
      osc.frequency.exponentialRampToValueAtTime(32, now + 0.55);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.22, now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.68);
    } catch (_) {}
  };

  const [langSubStep, setLangSubStep] = useState(0); // 0: line 18 -> 1: line 19 -> 2: lines 20-22 + buttons
  const [fallSubText, setFallSubText] = useState('');
  const [fallReadyToGrab, setFallReadyToGrab] = useState(false);

  const advanceLangSub = () => {
    if (povPhase !== 'lang_pick' || langSubStep >= 2) return;
    if (performance.now() - subShownAtRef.current < 1500) return;
    subShownAtRef.current = performance.now();
    setLangSubStep((s) => Math.min(2, s + 1));
  };

  const handleChooseLanguage = (choice) => {
    if (performance.now() - subShownAtRef.current < 800) return;
    subShownAtRef.current = performance.now();
    setLang(choice);
    setPovPhase('grab_fall');
    setGrabTaps(0);
    setFallReadyToGrab(false);
    playTone(choice === 'en' ? 520 : 460, 680, 0.2, 'sine', 0.05);
    if (navigator.vibrate) navigator.vibrate(14);
    setFallSubText(LANG_TEXT[choice].fallIntro);
  };

  const handleAdvanceFallSub = () => {
    if (povPhase !== 'grab_fall' || fallReadyToGrab) return;
    if (performance.now() - subShownAtRef.current < SUB_LOCK_MS) return; // enforce calm reading time!
    subShownAtRef.current = performance.now();
    setFallSubText(LANG_TEXT[lang || 'en'].fallGrab1);
    setFallReadyToGrab(true);
  };

  const handleGrabMachine = () => {
    if (povPhase !== 'grab_fall') return;
    if (performance.now() - subShownAtRef.current < 1200) return;
    const dict = LANG_TEXT[lang || 'en'];
    if (!fallReadyToGrab) {
      subShownAtRef.current = performance.now();
      setFallSubText(dict.fallGrab1);
      setFallReadyToGrab(true);
      return;
    }
    const next = grabTaps + 1;
    setGrabTaps(next);
    playTone(320 + next * 120, 480 + next * 120, 0.2, 'triangle', 0.055);
    if (navigator.vibrate) navigator.vibrate([22, 18]);

    if (next === 1) {
      setFallSubText(dict.fallGrab2a);
      wakeTimersRef.current.push(setTimeout(() => setFallSubText(dict.fallGrab2b), 1400));
      return;
    }

    if (next >= 2) {
      setPovPhase('crashing');
      setFallSubText(dict.fallGotIt);
      const at = (ms, fn) => wakeTimersRef.current.push(setTimeout(fn, ms));
      at(1050, () => setFallSubText(dict.fallCrash));

      at(2100, () => {
        setPovPhase('impact');
        cameraRef.current.pitch = deg(36);
        cameraRef.current.targetPitch = deg(36);
        setLanded(true);
        setSpaceAmbience('orange'); // Crossfade from Galaxy drone -> dusty alien desert wind!
        if (onLanded) onLanded();
        playImpactThump();
        if (navigator.vibrate) navigator.vibrate([95, 50, 60]);
      });
      at(5100, () => setPovPhase('blink1'));
      at(5600, () => setPovPhase('blink1_close'));
      at(6250, () => setPovPhase('blink2'));
      at(6750, () => setPovPhase('blink2_close'));
      at(7350, () => {
        setPovPhase('standing');
        riseAnimRef.current = { active: true, startTs: performance.now(), dur: 4.8 };
      });
      // Finish slowly rising (~4.8s later) -> subtle pause -> wake subtitles (31–34)!
      at(12150, () => {
        riseAnimRef.current.active = false;
        cameraRef.current.yaw = 0;
        cameraRef.current.targetYaw = 0;
        cameraRef.current.pitch = 0;
        cameraRef.current.targetPitch = 0;
        setPovPhase('awake');
        setShowEntryFx(false);
      });
      at(12650, () => saySubtitle(dict.wakeLines));
    }
  };

  const handleMachineBodyTap = () => saySubtitle(t.machineTapLines);

  const handleLeverResult = (pullNumber) => {
    if (pullNumber === 1) saySubtitle(t.lever1Lines);
    else if (pullNumber === 2) saySubtitle(t.lever2Lines);
    else saySubtitle(t.lever3Lines);
  };

  const collectPart = (part) => {
    if (collectedParts[part.id]) return;
    setCollectedParts((prev) => ({ ...prev, [part.id]: true }));
    playTone(540, 780, 0.2, 'sine', 0.05);
    if (navigator.vibrate) navigator.vibrate(16);
    const nextCount = collectedCount + 1;
    if (nextCount === SALVAGE_PARTS.length) {
      saySubtitle(vaelRevealedRef.current ? t.allPartsWithVaelLines : t.allPartsNoVaelLines);
    } else if (collectedCount === 0) {
      saySubtitle([t.firstPartLead, t[part.textKey]]);
    } else {
      saySubtitle(t[part.textKey]);
    }
  };

  const handleVaelTap = () => {
    if (encounterPhase === 'exploring' || encounterPhase === 'met_vael') {
      setEncounterPhase('met_vael');
      playVaelSting();
      saySubtitle(allPartsCollected ? t.vaelHavePartsLines : t.vaelNeedPartsLines);
    }
  };

  const handleBuildTranslator = () => {
    if (!allPartsCollected || encounterPhase === 'building' || encounterPhase === 'translated') return;
    setEncounterPhase('building');
    setSignalTested(false);
    setSubtitle('');
    setBuildStep(1);
    playTone(360, 480, 0.22, 'triangle', 0.05);
    if (navigator.vibrate) navigator.vibrate([18, 25]);
    const q = (ms, fn) => wakeTimersRef.current.push(setTimeout(fn, ms));
    q(1300, () => { setBuildStep(2); playTone(420, 540, 0.2, 'sine', 0.045); });
    q(2700, () => { setBuildStep(3); playTone(470, 590, 0.2, 'sine', 0.045); });
    q(4100, () => { setBuildStep(4); playTone(520, 660, 0.22, 'sine', 0.048); });
    q(5500, () => { setBuildStep(5); playTone(560, 720, 0.22, 'sine', 0.05); });
    q(6800, () => { setBuildStep(6); playTone(600, 760, 0.22, 'sine', 0.05); });
    q(8100, () => { setBuildStep(7); playTone(680, 880, 0.28, 'triangle', 0.055); });
    q(9500, () => { setBuildStep(8); playTone(740, 920, 0.25, 'sine', 0.05); });
    q(10800, () => { setBuildStep(9); playTone(780, 1020, 0.35, 'triangle', 0.058); if (navigator.vibrate) navigator.vibrate([22, 35, 30]); });
    q(12300, () => {
      setEncounterPhase('translated');
      saySubtitle(t.buildDoneLines);
    });
  };

  const handleTestSignal = () => {
    if (signalTested) return;
    setSignalTested(true);
    playTone(540, 820, 0.28, 'sine', 0.055);
    if (navigator.vibrate) navigator.vibrate([18, 22, 18]);
    saySubtitle(t.transTestLines);
  };

  useEffect(() => () => {
    wakeTimersRef.current.forEach(clearTimeout);
    if (holdTimerRef.current) clearTimeout(holdTimerRef.current);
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
      const rise = riseAnimRef.current;

      if (rise.active) {
        const u = Math.min(1, Math.max(0, (ts - rise.startTs) / (rise.dur * 1000)));
        // Natural groggy human get-up curve: slow push up from ground -> subtle pause -> steady eye level
        const smooth = u * u * (3 - 2 * u);
        const wobble = Math.sin(u * Math.PI * 2) * (1 - u) * deg(3.5);
        cam.pitch = deg(36) * (1 - smooth);
        cam.targetPitch = cam.pitch;
        cam.yaw = wobble;
        cam.targetYaw = wobble;
        if (u >= 1) rise.active = false;
      } else {
        if (cam.holdDirYaw !== 0) cam.targetYaw += cam.holdDirYaw * deg(68) * dt;
        if (cam.holdDirPitch !== 0) {
          cam.targetPitch = Math.max(MIN_PITCH, Math.min(MAX_PITCH, cam.targetPitch + cam.holdDirPitch * deg(42) * dt));
        }

        const ease = 1 - Math.exp(-dt * 9.5);
        cam.yaw += (cam.targetYaw - cam.yaw) * ease;
        cam.pitch += (cam.targetPitch - cam.pitch) * ease;
      }

      const w = window.innerWidth || 390;
      const h = window.innerHeight || 844;
      const hFov = deg(Math.min(104, Math.max(66, 62 + (w / Math.max(1, h)) * 24)));
      const vFov = deg(64);
      const screenY = (cam.pitch / vFov) * h;

      const dNorth = wrapRad(0 - cam.yaw);
      const northVis = Math.abs(dNorth) < hFov * 0.86;
      const cAnchor = crashAnchorRef.current;
      if (cAnchor) {
        cAnchor.style.visibility = northVis ? 'visible' : 'hidden';
        if (northVis) cAnchor.style.transform = `translate3d(${((dNorth / hFov) * w).toFixed(1)}px, ${screenY.toFixed(1)}px, 0)`;
      }

      const dSouth = wrapRad(Math.PI - cam.yaw);
      const absSouth = Math.abs(dSouth);
      if (!vaelRevealedRef.current && absSouth < deg(48)) {
        vaelRevealedRef.current = true;
        setVaelVisible(true);
        setVaelJustRevealed(true);
        setEncounterPhase((p) => (p === 'exploring' ? 'met_vael' : p));
        playVaelSting();
        if (navigator.vibrate) navigator.vibrate([38, 28, 55]);
        setTimeout(() => setVaelJustRevealed(false), 750);
        // Subtitle +0.5s AFTER Vael visibly materializes!
        wakeTimersRef.current.push(setTimeout(() => {
          saySubtitle(LANG_TEXT[lang || 'en'].vaelFirstLines);
        }, 500));
      }

      const kAnchor = vaelAnchorRef.current;
      if (kAnchor) {
        const kVis = vaelRevealedRef.current && absSouth < hFov * 0.85;
        kAnchor.style.visibility = kVis ? 'visible' : 'hidden';
        if (kVis) kAnchor.style.transform = `translate3d(${((dSouth / hFov) * w).toFixed(1)}px, ${screenY.toFixed(1)}px, 0)`;
      }

      const nowSouth = vaelRevealedRef.current && absSouth < deg(48);
      if (nowSouth !== facingSouthRef.current) {
        facingSouthRef.current = nowSouth;
        setFacingSouth(nowSouth);
      }

      const degNorm = Math.round(((((cam.yaw * 180) / Math.PI) % 360) + 360) % 360) % 360;
      const nextText = `${COMPASS_LABELS[Math.round(degNorm / 45) % 8]} · ${degNorm}°`;
      if (nextText !== lastCompassRef.current) {
        lastCompassRef.current = nextText;
        setCompassText(nextText);
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [landed, lang]);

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

  const inFall = povPhase === 'lang_pick' || povPhase === 'grab_fall' || povPhase === 'crashing';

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
        @keyframes salvage-glint {
          0%, 55%, 100% { transform: scale(0.6) rotate(0deg); opacity: 0.22; }
          72%           { transform: scale(1.35) rotate(45deg); opacity: 1; }
          86%           { transform: scale(0.85) rotate(90deg); opacity: 0.55; }
        }
        @keyframes fall-drift {
          0%, 100% { transform: translate3d(-18px, -8px, 0) rotate(-14deg) scale(0.52); }
          50%      { transform: translate3d(22px, 14px, 0) rotate(12deg) scale(0.56); }
        }
        @keyframes tm-glitch-fade {
          0%, 42%, 100% { opacity: 0.92; }
          46%           { opacity: 0.14; }
          52%           { opacity: 0.85; }
          64%           { opacity: 0.95; }
          69%           { opacity: 0.08; }
          76%           { opacity: 0.88; }
          88%           { opacity: 0.25; }
          93%           { opacity: 0.92; }
        }
        .op-world-paused,
        .op-world-paused * {
          animation-play-state: paused !important;
        }
      `}</style>

      {/* LANDED 360° SEAMLESS ORANGE WORLD */}
      <motion.div
        initial={false}
        animate={{
          opacity: landed ? 1 : 0,
          y: povPhase === 'standing' || povPhase === 'awake' ? 0 : 42,
          scale: povPhase === 'standing' || povPhase === 'awake' ? 1 : 1.07,
        }}
        transition={{
          opacity: { duration: 0.2 },
          y: { duration: 4.8, ease: [0.22, 0.72, 0.28, 1] },
          scale: { duration: 4.8, ease: [0.22, 0.72, 0.28, 1] },
        }}
        className={`absolute inset-0 overflow-hidden bg-[#010208] ${landed ? '' : 'op-world-paused'}`}
      >
        <PlanetPanoramaCanvas theme="orange" cameraRef={cameraRef} active={landed} />

        {/* 0° N: Crashed Time Machine + subtle blinking star-glints */}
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
            onBodyTap={handleMachineBodyTap}
            onLeverPullResult={handleLeverResult}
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
            <polygon points="296,62 322,55 316,69 292,71" fill="#4e3528" stroke="#241009" strokeWidth="1.2" />
          </svg>

          {landed && encounterPhase !== 'translated' && SALVAGE_PARTS.map((part) => {
            if (collectedParts[part.id]) return null;
            return (
              <button
                key={part.id}
                type="button"
                aria-label="Inspect shining object"
                onClick={() => collectPart(part)}
                className={`pointer-events-auto cursor-pointer absolute ${part.posClass} z-30 w-10 h-10 flex items-center justify-center`}
              >
                <svg
                  viewBox="0 0 28 28"
                  className="w-6 h-6"
                  style={{ animation: `salvage-glint 2.9s ease-in-out ${part.delay} infinite` }}
                >
                  <path d="M14,2 L16.2,11.8 L26,14 L16.2,16.2 L14,26 L11.8,16.2 L2,14 L11.8,11.8 Z" fill="#fef08a" />
                  <circle cx="14" cy="14" r="2.5" fill="#ffffff" />
                </svg>
              </button>
            );
          })}
        </div>

        {/* 180° S: Vael (Grounded Ember World Nomad) */}
        <div
          ref={vaelAnchorRef}
          style={{ willChange: 'transform', visibility: vaelVisible ? 'visible' : 'hidden' }}
          className="absolute inset-0 flex flex-col items-center justify-end pb-[16vh] pointer-events-none z-25"
        >
          {vaelVisible && (
            <EmberGuideEntity
              isRevealing={vaelJustRevealed}
              isSpeaking={facingSouth}
              translated={encounterPhase === 'translated'}
              alienText="ᚺᛟ ᚲᛃᚨ ᚹᛖᛚᚺᛟᚱ · ᛊᚺᚨᚱᛞ"
              onTap={handleVaelTap}
            />
          )}
        </div>

        {/* Fixed Minimal HUD */}
        {landed && (
          <>
            <div className="fixed top-5 left-1/2 -translate-x-1/2 z-40 px-3.5 py-1 rounded-full bg-black/48 border border-amber-200/25 text-amber-100/85 text-[10px] font-mono font-bold tracking-[0.18em] uppercase backdrop-blur-sm pointer-events-none">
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

            {collectedCount > 0 && encounterPhase !== 'translated' && encounterPhase !== 'building' && (
              <div className="fixed top-5 left-4 z-40 flex items-center gap-1.5 px-2 py-1 rounded-full bg-black/55 border border-amber-200/25 backdrop-blur-sm">
                {SALVAGE_PARTS.filter((p) => collectedParts[p.id]).map((p) => (
                  <span key={p.id} title={p.name} className="w-5 h-5 flex items-center justify-center">
                    <PartIcon id={p.id} className="w-4 h-4" />
                  </span>
                ))}
                <span className="text-[9px] font-mono text-amber-200/80 pr-0.5">{collectedCount}/4</span>
              </div>
            )}

            {/* Calm Tap-to-Advance Subtitle Bar (NO auto-rush, NO "Tap ›" badge!) */}
            {subtitle && encounterPhase !== 'building' && (
              <div className="fixed bottom-14 inset-x-4 z-40 flex justify-center pointer-events-none">
                <button
                  type="button"
                  onClick={dismissSubtitle}
                  className="pointer-events-auto cursor-pointer px-4 py-2.5 rounded-2xl bg-black/82 border border-amber-200/30 text-amber-50 text-[12px] font-medium leading-snug text-center max-w-[360px] shadow-xl backdrop-blur-sm transition active:scale-98"
                >
                  {subtitle}
                </button>
              </div>
            )}

            {/* Subtle tiny replay-last-line icon if user missed a subtitle */}
            {!subtitle && lastSubtitle && encounterPhase !== 'building' && encounterPhase !== 'translated' && (
              <button
                type="button"
                aria-label="Replay last subtitle"
                onClick={() => saySubtitle(lastSubtitle, 4200)}
                className="fixed bottom-4 right-4 z-40 w-8 h-8 rounded-full bg-black/50 hover:bg-white/12 border border-amber-200/25 text-amber-200/80 text-sm flex items-center justify-center backdrop-blur-sm cursor-pointer transition active:scale-90"
              >
                ↺
              </button>
            )}

            {encounterPhase === 'met_vael' && allPartsCollected && (
              <div className="fixed bottom-4 inset-x-0 z-40 flex justify-center pointer-events-none">
                <button
                  type="button"
                  onClick={handleBuildTranslator}
                  className="pointer-events-auto cursor-pointer px-5 py-2.5 rounded-full bg-gradient-to-r from-amber-400 to-emerald-400 text-black font-black text-[11px] tracking-[0.2em] uppercase shadow-[0_0_24px_rgba(52,211,153,0.55)] transition active:scale-95 animate-pulse"
                >
                  {t.buildBtn}
                </button>
              </div>
            )}

            {encounterPhase === 'building' && <TranslatorAssemblyOverlay step={buildStep} t={t} />}

            {encounterPhase === 'translated' && (
              <div className="fixed bottom-3 inset-x-3 z-40 max-w-[370px] mx-auto rounded-2xl bg-black/84 border border-emerald-400/50 p-3 shadow-[0_0_24px_rgba(16,185,129,0.28)] backdrop-blur-sm">
                <div className="flex items-center justify-between mb-1">
                  <span className="flex items-center gap-1.5 text-[9px] font-mono font-bold tracking-[0.2em] uppercase text-emerald-300">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    {t.transHeader} · {signalTested ? t.transLocked : facingSouth ? t.transReadyHint : t.transTurn}
                  </span>
                  <span className="text-[8px] font-mono text-amber-200/75 uppercase">{lang === 'tanglish' ? 'TN/EN' : 'EN'}</span>
                </div>
                <p className="text-[11.5px] font-mono text-emerald-100/95 leading-snug">
                  {signalTested ? t.transVerified : t.transTurnHint}
                </p>
                {facingSouth && !signalTested && (
                  <button
                    type="button"
                    onClick={handleTestSignal}
                    className="mt-2 w-full py-1.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-black font-black text-[10.5px] tracking-[0.18em] uppercase cursor-pointer transition active:scale-95"
                  >
                    {t.transTestBtn}
                  </button>
                )}
              </div>
            )}
          </>
        )}
      </motion.div>

      {/* Continuous Free-Fall Entry: Language Fade Choice -> Interactive Grab Machine -> Crash -> 3-Blink Wake-Up */}
      {showEntryFx && (
        <div className="absolute inset-0 pointer-events-none z-50 overflow-hidden">
          {inFall && (
            <>
              <div
                style={{ background: 'radial-gradient(circle at 50% 50%, #fb923c 0%, #c2410c 48%, #431407 92%)' }}
                className="absolute inset-0"
              />
              {ENTRY_CLOUDS.map((cl) => (
                <motion.div
                  key={cl.id}
                  initial={{ opacity: 0, scale: 0.35, y: 140 }}
                  animate={{
                    opacity: [0, 0.9, 0.82, 0],
                    scale: [0.35, 1.35, 2.25, 2.9],
                    y: [140, 0, -160, -290],
                  }}
                  transition={{ duration: 1.9, delay: cl.delay * 0.7, repeat: Infinity, times: [0, 0.35, 0.65, 1], ease: [0.22, 0.85, 0.32, 1] }}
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
                  transition={{ duration: 0.65, delay: st.delay * 0.7, repeat: Infinity, ease: 'easeIn' }}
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

              {/* Falling, Glitching Time Machine fades IN/OUT in the background until grabbed tightly! */}
              <div className="fixed inset-0 flex flex-col items-center justify-center z-[57] pointer-events-none">
                <motion.button
                  type="button"
                  aria-label="Grab the falling Time Machine"
                  onClick={handleGrabMachine}
                  animate={
                    povPhase === 'crashing'
                      ? { scale: 0.78, y: 24, x: 0, rotate: -10 }
                      : povPhase === 'grab_fall' && grabTaps === 1
                        ? { scale: 0.66, y: 8, x: 0, rotate: -6 }
                        : { scale: 0.52 }
                  }
                  transition={{ type: 'spring', stiffness: 180, damping: 16 }}
                  style={{
                    animation:
                      povPhase === 'crashing'
                        ? undefined
                        : povPhase === 'grab_fall' && grabTaps === 1
                          ? 'tm-glitch-fade 2.1s steps(1, end) infinite'
                          : 'fall-drift 2.6s ease-in-out infinite, tm-glitch-fade 1.65s steps(1, end) infinite',
                  }}
                  className={`${
                    povPhase === 'grab_fall' ? 'pointer-events-auto cursor-pointer' : 'pointer-events-none'
                  } flex items-center justify-center`}
                >
                  <SignatureTimeMachine
                    mode="orange"
                    ambientTint="orange"
                    externalScaled
                    installedCrystals={{ hex: false, circle: false, tri: false }}
                    clocksRunning={{ left: false, right: false, outer: false }}
                    batteryLevel={16}
                    powerTier="critical"
                    timelineLabel={timelineLabel}
                  />
                </motion.button>
              </div>

              {/* Step 1: Bilingual Free-Fall Lines 18 -> 19 -> 20-22 (EXACT SAME font size for EN & Tanglish!) */}
              {povPhase === 'lang_pick' && (
                <>
                  {/* Tapping ANYWHERE on the screen (or directly on the subtitle) advances lines 18 -> 19 -> choice */}
                  {langSubStep < 2 && (
                    <div
                      onClick={advanceLangSub}
                      className="fixed inset-0 z-[56] pointer-events-auto cursor-pointer"
                    />
                  )}
                  <div className="fixed bottom-12 inset-x-5 flex flex-col items-center gap-3 z-[58] pointer-events-auto">
                    {langSubStep === 0 ? (
                      <button
                        type="button"
                        onClick={advanceLangSub}
                        className="w-full max-w-[360px] rounded-3xl bg-black/84 border border-amber-300/45 p-4 text-center shadow-[0_0_40px_rgba(0,0,0,0.82)] backdrop-blur-sm cursor-pointer transition active:scale-98"
                      >
                        <p className="text-[13px] font-semibold text-amber-50 leading-snug">
                          Oh no! Everything is glitching!
                        </p>
                        <p className="text-[13px] font-semibold text-amber-200/90 leading-snug mt-1">
                          Oh no! Ellame glitch aagudhu!
                        </p>
                      </button>
                    ) : langSubStep === 1 ? (
                      <button
                        type="button"
                        onClick={advanceLangSub}
                        className="w-full max-w-[360px] rounded-3xl bg-black/84 border border-amber-300/45 p-4 text-center shadow-[0_0_40px_rgba(0,0,0,0.82)] backdrop-blur-sm cursor-pointer transition active:scale-98"
                      >
                        <p className="text-[13px] font-semibold text-amber-50 leading-snug">
                          My mind is glitching… I&apos;m starting to forget who I am!
                        </p>
                        <p className="text-[13px] font-semibold text-amber-200/90 leading-snug mt-1">
                          En mind glitch aagudhu… naan yaarune marakkudhu!
                        </p>
                      </button>
                    ) : (
                      <div className="w-full max-w-[360px] rounded-3xl bg-black/84 border border-amber-300/45 p-4 text-center shadow-[0_0_40px_rgba(0,0,0,0.82)] backdrop-blur-sm">
                        <p className="text-[13px] font-semibold text-amber-50 leading-snug mb-1.5">
                          Oh my God! I&apos;m even forgetting my own language! I need to remember at least one language for now. Which one should I choose? English or Tanglish?
                        </p>
                        <p className="text-[13px] font-semibold text-amber-200/90 leading-snug mb-3.5">
                          Oh my God! En sontha language-eh marakkudhu! Ippodhaiku oru language-aavadhu nyabagam vachikkanum. Edha choose pannalaam? English-aa illa Tanglish-aa?
                        </p>
                        <div className="grid grid-cols-2 gap-2.5">
                          <button
                            type="button"
                            onClick={() => handleChooseLanguage('en')}
                            className="py-2.5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-black font-black text-[12px] tracking-wider uppercase cursor-pointer transition active:scale-95"
                          >
                            English
                          </button>
                          <button
                            type="button"
                            onClick={() => handleChooseLanguage('tanglish')}
                            className="py-2.5 rounded-2xl bg-orange-500 hover:bg-orange-400 text-black font-black text-[12px] tracking-wider uppercase cursor-pointer transition active:scale-95"
                          >
                            Tanglish
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </>
              )}

              {/* Step 2: Calm natural Grab-the-Machine subtitle (screen tap OR subtitle tap both advance!) */}
              {(povPhase === 'grab_fall' || povPhase === 'crashing') && (
                <>
                  {povPhase === 'grab_fall' && !fallReadyToGrab && (
                    <div
                      onClick={handleAdvanceFallSub}
                      className="fixed inset-0 z-[56] pointer-events-auto cursor-pointer"
                    />
                  )}
                  <div className="fixed bottom-16 inset-x-5 flex justify-center z-[58]">
                    <button
                      type="button"
                      onClick={handleAdvanceFallSub}
                      className={`px-4 py-2.5 rounded-2xl bg-black/82 border border-amber-300/45 text-amber-50 text-[13px] font-semibold tracking-wide text-center shadow-xl max-w-[350px] ${
                        povPhase === 'grab_fall' && !fallReadyToGrab ? 'pointer-events-auto cursor-pointer' : 'pointer-events-none'
                      }`}
                    >
                      {fallSubText || t.fallIntro}
                    </button>
                  </div>
                </>
              )}
            </>
          )}

          {/* Slow 3-Blink Eyelid Wake-Up after THUMP impact */}
          {!inFall && (() => {
            const lidOpen =
              povPhase === 'standing' || povPhase === 'awake'
                ? '0%'
                : povPhase === 'blink2'
                  ? '22%'
                  : povPhase === 'blink1'
                    ? '36%'
                    : '52%';
            return (
              <>
                <motion.div
                  initial={{ height: '52%' }}
                  animate={{ height: lidOpen }}
                  transition={{ duration: povPhase === 'standing' ? 1.1 : 0.38, ease: [0.22, 1, 0.36, 1] }}
                  className="fixed top-0 inset-x-0 bg-black z-[56]"
                />
                <motion.div
                  initial={{ height: '52%' }}
                  animate={{ height: lidOpen }}
                  transition={{ duration: povPhase === 'standing' ? 1.1 : 0.38, ease: [0.22, 1, 0.36, 1] }}
                  className="fixed bottom-0 inset-x-0 bg-black z-[56]"
                />
              </>
            );
          })()}
        </div>
      )}
    </div>
  );
}
