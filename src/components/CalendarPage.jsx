import React, { useState, useEffect, useRef } from 'react';
import { motion, useMotionValue, useTransform, animate, AnimatePresence } from 'framer-motion';
import { Sparkles, PartyPopper, Star, Share2, Rocket, Gift } from 'lucide-react';
import GandhiPic from './GandhiPic';
import ConfettiBurst from './ConfettiBurst';
import BirthdayLogo from './BirthdayLogo';
import AyudhaPoojaArt from './AyudhaPoojaArt';
import AyudhaPoojaCard from './AyudhaPoojaCard';
import VijayadashamiCard from './VijayadashamiCard';
import MagicalCornerStar from './MagicalCornerStar';
import DiwaliRocketUI from './DiwaliRocketUI';
import LokiTimelineCrack from './LokiTimelineCrack';
import LokiTimelinePortal from './LokiTimelinePortal';
import LokiMindStoneShatter from './LokiMindStoneShatter';
import ChristmasCard from './ChristmasCard';
import { incrementGlobalWish, isWishAllowed } from '../utils/wishesService';

export default function CalendarPage({ dateText, daysRemaining, index, onTear, onEyeClick, isTop, isDarkMode, isTearLocked, isGandhiJayanti, isBirthday, isChristmas = false, isDevMode = false, onBirthdaySecret, isDiwali, forceDiwaliMode, diwaliPhase, diwaliRevealed, onCalendarReveal, diwaliPhoto, hasGandhiKey, hasCornerStar, onStarClick, shouldAnimateStarFlight, onDevTap, onDevHoldStart, onDevHoldEnd, onShareSpecialCard, globalLang, isSharedCardView, forceShowShareHint, isAyudhaPooja, isVijayadashami, onCtaReady, isDec16Blocked, isDec31Blocked = false, onDec31Trigger, lokiCrackStage = 0, onLokiCardTap, isDec16UnderlyingHidden, isDec17Card = false, isDec17Entrance = false, doomsdaySeqPhase = 'idle', doomsdayAdIndex = 0, isDoomsdayPaused = false, activeBeams = null, beamTransforms = null, circleRadius = 98, previewAllBeams = false }) {
  const [exitX, setExitX] = useState(0);
  const [exitY, setExitY] = useState(0);
  const [exitRotate, setExitRotate] = useState(0);
  const [isTorn, setIsTorn] = useState(false);
  const [startFinaleLoop, setStartFinaleLoop] = useState(false);
  // 14 distinct random glitch modes (0 = normal, 1..14 = distinct glitch effects)
  const [glitchVariant, setGlitchVariant] = useState(0);
  const [glitchPulse, setGlitchPulse] = useState(0);
  const [dec17ZoomStarted, setDec17ZoomStarted] = useState(false);
  const [dec17ShareReady, setDec17ShareReady] = useState(false);
  const [isDoomShareSpinning, setIsDoomShareSpinning] = useState(false);
  const [xmasDaylight, setXmasDaylight] = useState(0);
  const [xmasSkyTopColor, setXmasSkyTopColor] = useState('#030916');
  const [xmasSnowLevel, setXmasSnowLevel] = useState(0);
  const [xmasTitleReady, setXmasTitleReady] = useState(false);
  const adImages = ['/Doomsday/AD1.jpg', '/Doomsday/AD2.jpg', '/Doomsday/AD3.jpg', '/Doomsday/AD4.jpg', '/Doomsday/AD5.jpg'];
  const godDoomSrc = encodeURI('/Doomsday/GOD DOOM.png');
  const clampedAdIdx = Math.min(4, Math.max(0, doomsdayAdIndex));
  const [peekGlitchClip, setPeekGlitchClip] = useState(null);
  const [isGodDoomPeeking, setIsGodDoomPeeking] = useState(false);
  const [heroStrikeType, setHeroStrikeType] = useState('none'); // 'none' | 'thor' | 'cap' | 'cyclops' | 'torch'
  const prevAdIndexRef = useRef(0);

  // Generates a completely fresh, non-repeating random jagged glitch polygon every single time
  // When revealBehind is true (GOD DOOM 10-14s peek), opens wider jagged horizontal bands across the middle so the background image's face shows clearly without replacing DOOMSDAY.jpg
  const generateRandomGlitchClip = (revealBehind = false) => {
    const bandCount = revealBehind ? 7 : (5 + Math.floor(Math.random() * 5)); // 7 bands for GOD DOOM peek, 5-9 normal
    const ys = [0];
    for (let i = 1; i < bandCount; i++) {
      ys.push(Math.round((i / bandCount) * 100 + (Math.random() - 0.5) * 9));
    }
    ys.push(100);

    const leftPts = [];
    const rightPts = [];
    for (let i = 0; i < bandCount; i++) {
      const y1 = Math.max(0, Math.min(100, ys[i]));
      const y2 = Math.max(y1 + 2, Math.min(100, ys[i + 1]));
      let cutLeft;
      let cutRight;
      if (revealBehind && i >= 1 && i <= bandCount - 2) {
        // Open wide center/face glitch windows on most middle bands so GOD DOOM shows clearly behind
        const roll = Math.random();
        if (roll < 0.62) {
          // Tear wide open (only thin edge sliver or completely open band)
          if (Math.random() > 0.5) {
            cutLeft = 0;
            cutRight = Math.round(Math.random() * 14);
          } else {
            cutLeft = Math.round(86 + Math.random() * 14);
            cutRight = 100;
          }
        } else {
          // Keep a jagged DOOMSDAY shard across part of the frame
          cutLeft = Math.round(Math.random() * 35);
          cutRight = Math.round(55 + Math.random() * 45);
        }
      } else {
        cutLeft = Math.random() > 0.35 ? Math.round(Math.random() * 48) : 0;
        cutRight = Math.random() > 0.35 ? Math.round(52 + Math.random() * 48) : 100;
      }
      leftPts.push(`${cutLeft}% ${y1}%`, `${cutLeft}% ${y2}%`);
      rightPts.unshift(`${cutRight}% ${y1}%`, `${cutRight}% ${y2}%`);
    }
    return `polygon(${[...leftPts, ...rightPts].join(', ')})`;
  };

  // Strict sequential AD1->AD2->AD3->AD4->AD5; while on AD5, randomly flash AD5/3/2/4/1 together smoothly
  const ad5RandomMap = [4, 2, 1, 3, 0, 4, 1, 3];
  const activeAdSrc = doomsdaySeqPhase === 'adCycle'
    ? (clampedAdIdx === 4 && peekGlitchClip
        ? adImages[ad5RandomMap[glitchPulse % ad5RandomMap.length]]
        : adImages[clampedAdIdx])
    : '/Doomsday/DOOMSDAY.jpg';
  // On AD1..AD4, next sequential image sits behind; on AD5, random AD1..AD4 peeks behind; on settled final card, GOD DOOM peeks behind every 10-14s
  const nextAdSrc = doomsdaySeqPhase === 'adCycle'
    ? (clampedAdIdx < 4 ? adImages[clampedAdIdx + 1] : adImages[ad5RandomMap[(glitchPulse + 1) % ad5RandomMap.length]])
    : (isGodDoomPeeking ? godDoomSrc : null);

  // Trigger slow zoom-in + fade-in reliably even when CalendarPage was already mounted underneath Dec 16
  useEffect(() => {
    if (isTop && isDec17Entrance) {
      setDec17ZoomStarted(false);
      let raf2 = null;
      const raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(() => {
          setDec17ZoomStarted(true);
        });
      });
      return () => {
        cancelAnimationFrame(raf1);
        if (raf2) cancelAnimationFrame(raf2);
      };
    } else {
      setDec17ZoomStarted(true);
    }
  }, [isTop, isDec17Entrance]);

  // Card shakes via GPU CSS keyframes ONLY during adCycle (zero React re-renders per frame!)
  const isDoomsdayShaking = isTop && isDec17Card && doomsdaySeqPhase === 'adCycle';
  const hideDoomsdayCardText = isTop && isDec17Card && doomsdaySeqPhase === 'adCycle';

  // Continuous layered random-shape glitch during adCycle (pauses cleanly when isDoomsdayPaused)
  useEffect(() => {
    if (!isTop || !isDec17Card || doomsdaySeqPhase !== 'adCycle' || isDoomsdayPaused) {
      if (doomsdaySeqPhase !== 'adCycle') setPeekGlitchClip(null);
      return;
    }
    let active = true;
    let t1 = null;
    let t2 = null;

    const pulsePeek = () => {
      if (!active) return;
      const isAd5Chaos = clampedAdIdx === 4;
      setPeekGlitchClip(generateRandomGlitchClip());
      setGlitchVariant(Math.floor(Math.random() * 13) + 1);
      setGlitchPulse(p => p + 1);

      t1 = setTimeout(() => {
        if (!active) return;
        setPeekGlitchClip(null);
        setGlitchVariant(0);
        t2 = setTimeout(pulsePeek, isAd5Chaos ? (120 + Math.random() * 180) : (260 + Math.random() * 420));
      }, isAd5Chaos ? (110 + Math.random() * 110) : (140 + Math.random() * 160));
    };

    t2 = setTimeout(pulsePeek, 240);
    return () => {
      active = false;
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [isTop, isDec17Card, doomsdaySeqPhase, clampedAdIdx, isDoomsdayPaused]);

  // Hero strike VFX on each AD transition:
  // AD1->AD2: Thor flickering yellow-orange lightning (2.5s)
  // AD2->AD3: Cap shield ricochet (0.95s)
  // AD3->AD4: Cyclops twin-eye red laser beam + red card glow (3.2s)
  // AD4->AD5: Human Torch (Johnny Storm) blazing fire engulfing card (2.8s)
  useEffect(() => {
    if (!isTop || !isDec17Card || doomsdaySeqPhase !== 'adCycle') {
      prevAdIndexRef.current = 0;
      setHeroStrikeType('none');
      return;
    }
    const prev = prevAdIndexRef.current;
    prevAdIndexRef.current = clampedAdIdx;
    if (clampedAdIdx > prev) {
      const strikeMap = {
        1: { type: 'thor', dur: 2500 },
        2: { type: 'cap', dur: 950 },
        3: { type: 'cyclops', dur: 3200 },
        4: { type: 'torch', dur: 2800 },
      };
      const cfg = strikeMap[clampedAdIdx] || { type: 'torch', dur: 2400 };
      setHeroStrikeType(cfg.type);
      const t = setTimeout(() => setHeroStrikeType('none'), cfg.dur);
      return () => clearTimeout(t);
    }
  }, [isTop, isDec17Card, doomsdaySeqPhase, clampedAdIdx]);

  const topAdClip = peekGlitchClip || undefined;

  // Trigger sharp glitch burst whenever AD1..AD5 switches or DOOMSDAY.jpg settles
  useEffect(() => {
    if (!isTop || !isDec17Card) return;
    if (doomsdaySeqPhase === 'adCycle' || doomsdaySeqPhase === 'flashFinale') {
      const v = doomsdaySeqPhase === 'flashFinale' ? 7 : (Math.floor(Math.random() * 13) + 1);
      setGlitchVariant(v);
      setGlitchPulse(p => p + 1);
      const t = setTimeout(() => setGlitchVariant(0), 280);
      return () => clearTimeout(t);
    }
  }, [isTop, isDec17Card, doomsdaySeqPhase, doomsdayAdIndex]);

  // Continuous random glitch effects on the settled final Dec 17 DOOMSDAY card + 10-14s GOD DOOM background peek glitch
  useEffect(() => {
    if (!isTop || !isDec17Card || doomsdaySeqPhase !== 'idle') {
      setIsGodDoomPeeking(false);
      return;
    }
    let active = true;
    let isGodDoomBurst = false;
    let endTimer = null;
    let nextTimer = null;
    let subTimer = null;
    let godDoomTimer = null;
    let godDoomStepTimer = null;
    const godDoomVariants = [1, 5, 6, 11];

    const triggerRandomGlitch = () => {
      if (!active || isGodDoomBurst) return;
      const variant = Math.floor(Math.random() * 14) + 1;
      setGlitchVariant(variant);
      setPeekGlitchClip(Math.random() > 0.4 ? generateRandomGlitchClip() : null);
      setGlitchPulse(p => p + 1);

      if (variant === 14) {
        let step = 0;
        const stepRun = () => {
          if (!active || isGodDoomBurst) return;
          step += 1;
          if (step > 5) {
            setGlitchVariant(0);
            setPeekGlitchClip(null);
            scheduleNext();
            return;
          }
          setGlitchVariant(((step * 3) % 13) + 1);
          setPeekGlitchClip(generateRandomGlitchClip());
          subTimer = setTimeout(stepRun, 55);
        };
        subTimer = setTimeout(stepRun, 55);
      } else {
        const dur = variant === 4 ? 95 : 150 + Math.random() * 180;
        endTimer = setTimeout(() => {
          if (!active || isGodDoomBurst) return;
          setGlitchVariant(0);
          setPeekGlitchClip(null);
          scheduleNext();
        }, dur);
      }
    };

    const scheduleNext = () => {
      clearTimeout(nextTimer);
      const delay = 1100 + Math.random() * 1400;
      nextTimer = setTimeout(triggerRandomGlitch, delay);
    };

    const triggerGodDoomGlitch = () => {
      if (!active) return;
      isGodDoomBurst = true;
      clearTimeout(endTimer);
      clearTimeout(nextTimer);
      clearTimeout(subTimer);
      setIsGodDoomPeeking(true);

      let pulseStep = 0;
      const maxSteps = 6;
      const runPulse = () => {
        if (!active) return;
        pulseStep += 1;
        if (pulseStep > maxSteps) {
          isGodDoomBurst = false;
          setIsGodDoomPeeking(false);
          setGlitchVariant(0);
          setPeekGlitchClip(null);
          scheduleGodDoom();
          scheduleNext();
          return;
        }
        const v = godDoomVariants[Math.floor(Math.random() * godDoomVariants.length)];
        setGlitchVariant(v);
        setPeekGlitchClip(generateRandomGlitchClip(true));
        setGlitchPulse(p => p + 1);
        godDoomStepTimer = setTimeout(runPulse, 180 + Math.random() * 80);
      };
      runPulse();
    };

    const scheduleGodDoom = () => {
      clearTimeout(godDoomTimer);
      // Randomly every 10 to 14 seconds
      const delay = 10000 + Math.random() * 4000;
      godDoomTimer = setTimeout(triggerGodDoomGlitch, delay);
    };

    // Start random glitches quickly on the settled final card, and schedule GOD DOOM peek every 10-14s
    nextTimer = setTimeout(triggerRandomGlitch, 450);
    scheduleGodDoom();

    return () => {
      active = false;
      isGodDoomBurst = false;
      clearTimeout(endTimer);
      clearTimeout(nextTimer);
      clearTimeout(subTimer);
      clearTimeout(godDoomTimer);
      clearTimeout(godDoomStepTimer);
      setIsGodDoomPeeking(false);
      setPeekGlitchClip(null);
    };
  }, [isTop, isDec17Card, doomsdaySeqPhase]);

  const glitchCardMap = {
    1: '-translate-x-3 skew-x-3',
    2: 'translate-x-1',
    3: '-translate-x-1',
    4: 'opacity-10 scale-[0.99]',
    5: 'translate-y-2 skew-y-2',
    6: 'translate-x-2 -skew-x-2',
    7: 'brightness-150 contrast-150 scale-[1.01]',
    8: 'invert hue-rotate-90',
    9: 'translate-x-1 -translate-y-1',
    10: 'scale-[1.06]',
    11: '-translate-y-1',
    12: 'translate-x-3 opacity-80',
    13: 'skew-y-3 -skew-x-3 contrast-150',
  };
  const glitchCardClass = glitchVariant ? (glitchCardMap[glitchVariant] || '') : 'transition-all duration-150';

  const glitchImgMap = {
    1: 'translate-x-2 contrast-150',
    2: '-translate-x-2 hue-rotate-60 saturate-200',
    3: 'contrast-200 brightness-125',
    4: 'opacity-20',
    5: '-translate-y-2',
    6: 'translate-x-3 skew-x-3',
    7: 'brightness-200 contrast-200',
    8: 'invert hue-rotate-180',
    9: '-translate-x-2 translate-y-1',
    10: 'saturate-150 brightness-125',
    11: 'translate-y-2 contrast-150',
    12: '-translate-x-3 opacity-75',
    13: 'skew-y-3 hue-rotate-30',
  };
  const glitchImgClass = glitchVariant ? (glitchImgMap[glitchVariant] || '') : '';

  // Special card share hint & sparkle indicator
  // For Diwali: User should see the intro tooltip/rocket guidance at least once for this new feature!
  const [hasDismissedShareHint, setHasDismissedShareHint] = useState(() => {
    return localStorage.getItem('has_seen_diwali_rocket_share_hint') === 'true' || localStorage.getItem('has_seen_special_share_hint') === 'true';
  });
  const [showShareIntroHint, setShowShareIntroHint] = useState(false);
  const [showReturningShareTwinkle, setShowReturningShareTwinkle] = useState(false);
  const [isDiwaliRocketFlying, setIsDiwaliRocketFlying] = useState(false);
  const [diwaliRocketLaunchStage, setDiwaliRocketLaunchStage] = useState('idle'); // 'idle' | 'burning' | 'launching'
  const [showDiwaliRocketAmbient, setShowDiwaliRocketAmbient] = useState(false);
  const diwaliFuseAudioRef = useRef(null);
  const diwaliRocketBlastAudioRef = useRef(null);
  const [ayudhaPoojaPhase, setAyudhaPoojaPhase] = useState(() => {
    const isDev = localStorage.getItem('isDevMode') === 'true';
    return (!isDev && localStorage.getItem('ayudhaPoojaEventDone_2026') === 'true') ? 4 : 0;
  });
  const [vijayadashamiPhase, setVijayadashamiPhase] = useState(() => {
    const isDev = localStorage.getItem('isDevMode') === 'true';
    return (!isDev && localStorage.getItem('vijayadashamiEventDone_2026') === 'true') ? 4 : 0;
  });

  useEffect(() => {
    if (diwaliPhase === 1) {
      const timer = setTimeout(() => setStartFinaleLoop(true), 2300); // Launches at 2.3s (original timing requested by user)
      return () => clearTimeout(timer);
    }
  }, [diwaliPhase]);
  
  const isFinished = daysRemaining <= 0;
  const isDiwaliActive = isDiwali || forceDiwaliMode; 
  useEffect(() => {
    if (!isTop || !isDec17Card || doomsdaySeqPhase !== 'idle') {
      setDec17ShareReady(false);
      return;
    }
    const t = setTimeout(() => setDec17ShareReady(true), 2500);
    return () => clearTimeout(t);
  }, [isTop, isDec17Card, doomsdaySeqPhase]);

  const isSpecialRevealed = isTop && (isBirthday || isChristmas || isGandhiJayanti || isAyudhaPooja || isVijayadashami || (isDiwaliActive && diwaliRevealed) || (isDec17Card && doomsdaySeqPhase === 'idle' && dec17ShareReady));

  // Show intro hint & sparkle:
  // - In shared card view: Exactly when forceShowShareHint becomes true (synced with Start Countdown 2027)
  // - In normal calendar view: exactly when 5 Outs burst (or triggered dynamically by Ayudha Pooja / Vijayadashami)
  useEffect(() => {
    if (isSpecialRevealed && onShareSpecialCard && !hasDismissedShareHint) {
      if (isDiwaliActive) {
        // Handled strictly by ConfettiBurst onFifthBurst, never re-triggered if already seen
        return;
      }
      if (isSharedCardView) {
        if (forceShowShareHint) {
          setShowShareIntroHint(true);
        } else {
          setShowShareIntroHint(false);
        }
      } else if (isVijayadashami) {
        // For Vijayadashami: Tooltip is strictly triggered by onTriggerShareStar after wish video completely finishes + 1s delay
      } else if (!isAyudhaPooja) {
        const t1 = setTimeout(() => {
          setShowShareIntroHint(true);
        }, 1200);
        return () => clearTimeout(t1);
      }
    }
  }, [isSpecialRevealed, onShareSpecialCard, hasDismissedShareHint, isDiwaliActive, isAyudhaPooja, isVijayadashami, vijayadashamiPhase, isSharedCardView, forceShowShareHint]);

  const playRocketFuseAudio = () => {
    try {
      if (!diwaliFuseAudioRef.current) {
        diwaliFuseAudioRef.current = new Audio(encodeURI('/Diwali Audios/Fuse or Thiri.mp3'));
        diwaliFuseAudioRef.current.preload = 'auto';
      }
      diwaliFuseAudioRef.current.currentTime = 0;
      diwaliFuseAudioRef.current.volume = 0.8;
      diwaliFuseAudioRef.current.play().catch(() => {});
    } catch (e) {}
  };

  const playRocketBlastAudio = () => {
    try {
      if (!diwaliRocketBlastAudioRef.current) {
        diwaliRocketBlastAudioRef.current = new Audio(encodeURI('/Diwali Audios/Firework/Others Fireworks/rocket blast (share).mp3'));
        diwaliRocketBlastAudioRef.current.preload = 'auto';
      }
      diwaliRocketBlastAudioRef.current.currentTime = 0;
      diwaliRocketBlastAudioRef.current.volume = 0.85;
      diwaliRocketBlastAudioRef.current.play().catch(() => {});
    } catch (e) {}
  };

  const handleShareTap = () => {
    if (isDiwaliActive) {
      if (diwaliRocketLaunchStage !== 'idle' || isDiwaliRocketFlying) return; // Prevent double trigger
      
      const hasSeenRocketIntro = localStorage.getItem('has_seen_diwali_rocket_share_hint') === 'true';

      if (!hasSeenRocketIntro) {
        // FIRST TIME USER: Full cinematic tutorial with 1.0s thiri burning & stars swapping
        localStorage.setItem('has_seen_diwali_rocket_share_hint', 'true');
        setHasDismissedShareHint(true);
        setShowShareIntroHint(false);
        setDiwaliRocketLaunchStage('burning');
        playRocketFuseAudio();

        // After 1s burn, fire erupts from rocket base and blasts off to sky
        setTimeout(() => {
          if (diwaliFuseAudioRef.current) {
            try {
              diwaliFuseAudioRef.current.pause();
            } catch (e) {}
          }
          playRocketBlastAudio();
          setDiwaliRocketLaunchStage('launching');
          setIsDiwaliRocketFlying(true);

          setTimeout(() => {
            setIsDiwaliRocketFlying(false);
            setDiwaliRocketLaunchStage('idle');
            if (onShareSpecialCard) {
              onShareSpecialCard();
            }
          }, 1300);
        }, 1000);
      } else {
        // SUBSEQUENT TAPS: Instant blast-off!
        playRocketBlastAudio();
        setDiwaliRocketLaunchStage('launching');
        setIsDiwaliRocketFlying(true);

        setTimeout(() => {
          setIsDiwaliRocketFlying(false);
          setDiwaliRocketLaunchStage('idle');
          if (onShareSpecialCard) {
            onShareSpecialCard();
          }
        }, 1300);
      }
      return;
    }

    if (!hasDismissedShareHint) {
      localStorage.setItem('has_seen_special_share_hint', 'true');
      setHasDismissedShareHint(true);
    }
    setShowShareIntroHint(false);
    if (onShareSpecialCard) {
      onShareSpecialCard();
    }
  };
  
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  
  const rotateX = useTransform(y, [-300, 0, 300], [-25, 0, 45]); 
  const rotateY = useTransform(x, [-300, 0, 300], [-20, 0, 20]);
  const rotateZ = useTransform(x, [-300, 0, 300], [-15, 0, 15]);
  
  const shadowOpacity = useTransform(y, [0, 300], [0, 0.4]);
  const gradientAngle = useTransform(x, [-300, 300], [60, -60]);
  
  const dropShadow = useTransform(
    y,
    [0, 300],
    ['0 20px 40px -10px rgba(0,0,0,0.1)', '0 50px 70px -20px rgba(0,0,0,0.3)']
  );

  const handleDragEnd = (event, info) => {
    const distance = Math.sqrt(info.offset.x ** 2 + info.offset.y ** 2);
    const velocity = Math.sqrt(info.velocity.x ** 2 + info.velocity.y ** 2);
    
    if (distance > 100 || velocity > 200) {
      const canTear = onTear(); 
      if (canTear === false) return; // Prevent tearing visually if blocked

      // If user tears the Birthday page on Oct 14 without tapping, automatically count it as a wish
      // Strictly disabled during onboarding tutorial and on any date before Oct 14!
      if (isBirthday && !isTearLocked && isWishAllowed()) {
        const alreadyWished = localStorage.getItem('sughanthan_bday_wished') === 'true';
        if (!alreadyWished) {
          localStorage.setItem('sughanthan_bday_wished', 'true');
          const currentCount = parseInt(localStorage.getItem('sughanthan_bday_wishes_count') || '0', 10);
          localStorage.setItem('sughanthan_bday_wishes_count', (currentCount + 1).toString());
          window.dispatchEvent(new CustomEvent('tear_wished_sughanthan_bday'));
          incrementGlobalWish();
        }
      }

      if (navigator.vibrate) navigator.vibrate([40, 30, 40]); // Tear feedback
      setIsTorn(true);
      const throwRight = info.offset.x > 0;
      
      setExitX(info.offset.x + (throwRight ? 300 : -300));
      setExitY(info.offset.y + 1500); 
      setExitRotate(info.offset.x * 0.05 + (throwRight ? 60 : -60));
    }
  };

  const handleDragStart = () => {
    // Optionally trigger an event to parent
    if (window.hideBubble) window.hideBubble();
  };

  const effectiveDarkMode = isDarkMode || isDiwaliActive;
  
  // Start normal original calendar (white in Light Mode / dark in Dark Mode).
  // Once the Saraswathi or Vijayadashami wish video drops (phase 4), seamlessly and invisibly transition to matching tone!
  const isAyudhaWishActive = isAyudhaPooja && ayudhaPoojaPhase === 4;
  const isVijayadashamiWishActive = isVijayadashami && vijayadashamiPhase === 4;
  const isSpecialWishActive = isAyudhaWishActive || isVijayadashamiWishActive;

  const cardBg = isSpecialWishActive
    ? (isVijayadashamiWishActive
        ? (effectiveDarkMode ? 'bg-[#181818]' : 'bg-[#e6decc]')
        : (effectiveDarkMode ? 'bg-[#0f0f0f]' : 'bg-[#e4dbce]'))
    : (effectiveDarkMode ? 'bg-neutral-900' : 'bg-white');
  const cardBorder = isSpecialWishActive
    ? (effectiveDarkMode ? 'border-amber-900/60' : 'border-amber-700/30')
    : (effectiveDarkMode ? 'border-neutral-300' : 'border-neutral-800');
  const textPrimary = isSpecialWishActive
    ? (effectiveDarkMode ? 'text-amber-100' : 'text-[#3d2e1e]')
    : (effectiveDarkMode ? 'text-neutral-100' : 'text-neutral-800');
  const textSecondary = isSpecialWishActive
    ? (effectiveDarkMode ? 'text-amber-300/70' : 'text-[#7d654c]')
    : (effectiveDarkMode ? 'text-neutral-400' : 'text-neutral-500');
  const pillBg = effectiveDarkMode ? 'bg-neutral-100' : 'bg-neutral-800';
  const pillText = effectiveDarkMode ? 'text-neutral-900' : 'text-white';
  const pillBgOutline = isSpecialWishActive
    ? (isVijayadashamiWishActive
        ? (effectiveDarkMode ? 'bg-[#181818] border-amber-800/60' : 'bg-[#e6decc] border-amber-800/40')
        : (effectiveDarkMode ? 'bg-[#0f0f0f] border-amber-800/60' : 'bg-[#f0e8dc] border-amber-800/40'))
    : (effectiveDarkMode ? 'bg-neutral-900 border-neutral-300' : 'bg-white border-neutral-800');
  const pillTextOutline = isSpecialWishActive
    ? (effectiveDarkMode ? 'text-amber-200' : 'text-[#4a3b2c]')
    : (effectiveDarkMode ? 'text-neutral-200' : 'text-neutral-800');

  const isFirstOutExploded = diwaliRevealed;
  const dec31StartRef = useRef(null);
  const dec31TriggeredRef = useRef(false);

  useEffect(() => {
    if (!isDec31Blocked) dec31TriggeredRef.current = false;
  }, [isDec31Blocked]);

  const triggerDec31TimeLoop = () => {
    if (!isTop || !isDec31Blocked || dec31TriggeredRef.current) return;
    dec31TriggeredRef.current = true;
    if (navigator.vibrate) navigator.vibrate(25);
    if (onDec31Trigger) onDec31Trigger();
  };

  return (
    <motion.div
      style={{
        zIndex: (isTop && diwaliPhase >= 1) ? 1000 : (isTop ? 100 : 100 - index),
        opacity: (isDec16UnderlyingHidden) ? 0 : ((!isTop && diwaliPhase >= 1 && !diwaliRevealed) ? 0 : 1),
        pointerEvents: isTop && !isTorn && !isFinished ? 'auto' : 'none',
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        x: isTop && !isDec31Blocked ? x : 0,
        y: isTop && !isDec31Blocked ? y : 0, 
        rotateX: isTop && !isDec31Blocked ? rotateX : 0,
        rotateY: isTop && !isDec31Blocked ? rotateY : 0,
        rotateZ: isTop && !isDec31Blocked ? rotateZ : 0,
        scale: 1, 
        transformOrigin: 'top center',
        backfaceVisibility: 'hidden'
      }}
      drag={isTop && !isTorn && !isFinished && !isTearLocked && !isDec16Blocked && !isDec31Blocked}
      dragConstraints={{ top: 0, left: 0, right: 0, bottom: 0 }}
      dragElastic={1.2} 
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onPointerDown={isTop && isDec31Blocked ? (e) => {
        if (e.target.closest('button')) return;
        dec31StartRef.current = { x: e.clientX, y: e.clientY };
      } : undefined}
      onPointerMove={isTop && isDec31Blocked ? (e) => {
        if (!dec31StartRef.current) return;
        const dx = e.clientX - dec31StartRef.current.x;
        const dy = e.clientY - dec31StartRef.current.y;
        if (Math.hypot(dx, dy) > 12) {
          dec31StartRef.current = null;
          triggerDec31TimeLoop();
        }
      } : undefined}
      onPointerUp={isTop && isDec31Blocked ? () => {
        if (!dec31StartRef.current) return;
        dec31StartRef.current = null;
        triggerDec31TimeLoop();
      } : undefined}
      animate={isTop && !isTorn ? { x: 0, y: 0, rotate: 0 } : undefined}
      exit={{ 
        x: exitX, 
        y: exitY, 
        rotate: exitRotate,
        opacity: isDec16UnderlyingHidden ? 0 : 1,
        scale: 1,
        transition: { duration: 1.2, ease: "easeIn" }
      }}
      transition={{ type: 'spring', stiffness: 300, damping: 25, mass: 0.5 }}
      className="absolute flex items-center justify-center inset-0 select-none touch-none"
    >
      <motion.div
        initial={false}
        animate={
          isTop && isDec17Entrance
            ? (dec17ZoomStarted ? { scale: 1, opacity: 1 } : { scale: 0.35, opacity: 0 })
            : { scale: 1, opacity: 1 }
        }
        transition={
          isTop && isDec17Entrance && dec17ZoomStarted
            ? { duration: 2.8, ease: [0.16, 1, 0.3, 1] }
            : { duration: 0.2 }
        }
        className={`relative pt-4 w-full flex justify-center ${isDoomsdayShaking && !isDoomsdayPaused ? 'doomsday-shake-active' : ''}`}
      >
        {/* Top binder rings / anchor tabs */}
        {!(isTop && isDec16Blocked && lokiCrackStage >= 5) && (
          <>
            <div
              style={
                isChristmas
                  ? {
                      backgroundColor: xmasSkyTopColor,
                      borderColor: xmasDaylight > 0.5 ? 'rgba(226,232,240,0.75)' : 'rgba(148,163,184,0.45)',
                    }
                  : undefined
              }
              className={`absolute top-1 left-[15%] ${diwaliPhase === 1 ? 'opacity-0' : 'opacity-100 transition-opacity duration-1000'} w-12 h-4 rounded-t-lg border-t-2 border-l-2 border-r-2 z-10 transition-colors duration-500 ${
                isChristmas ? 'shadow-[0_-2px_10px_rgba(3,9,22,0.35)]' :
                isDec17Card ? 'border-emerald-400/80 bg-neutral-950 shadow-[0_-2px_12px_rgba(16,185,129,0.5)]' :
                isDec16Blocked && lokiCrackStage >= 3 ? 'border-emerald-400 bg-neutral-900 shadow-[0_-2px_14px_rgba(16,185,129,0.75)]' :
                (isDec16Blocked && lokiCrackStage === 2 ? 'border-emerald-500/80 bg-neutral-900 shadow-[0_-2px_8px_rgba(16,185,129,0.45)]' :
                (isDec16Blocked && lokiCrackStage === 1 ? 'border-emerald-600/60 bg-neutral-900 shadow-[0_-1px_5px_rgba(16,185,129,0.3)]' :
                `${cardBg} ${cardBorder}`))
              }`}
            />
            <div
              style={
                isChristmas
                  ? {
                      backgroundColor: xmasSkyTopColor,
                      borderColor: xmasDaylight > 0.5 ? 'rgba(226,232,240,0.75)' : 'rgba(148,163,184,0.45)',
                    }
                  : undefined
              }
              className={`absolute top-1 right-[15%] ${diwaliPhase === 1 ? 'opacity-0' : 'opacity-100 transition-opacity duration-1000'} w-12 h-4 rounded-t-lg border-t-2 border-l-2 border-r-2 z-10 transition-colors duration-500 ${
                isChristmas ? 'shadow-[0_-2px_10px_rgba(3,9,22,0.35)]' :
                isDec17Card ? 'border-emerald-400/80 bg-neutral-950 shadow-[0_-2px_12px_rgba(16,185,129,0.5)]' :
                isDec16Blocked && lokiCrackStage >= 3 ? 'border-emerald-400 bg-neutral-900 shadow-[0_-2px_14px_rgba(16,185,129,0.75)]' :
                (isDec16Blocked && lokiCrackStage === 2 ? 'border-emerald-500/80 bg-neutral-900 shadow-[0_-2px_8px_rgba(16,185,129,0.45)]' :
                (isDec16Blocked && lokiCrackStage === 1 ? 'border-emerald-600/60 bg-neutral-900 shadow-[0_-1px_5px_rgba(16,185,129,0.3)]' :
                `${cardBg} ${cardBorder}`))
              }`}
            />
          </>
        )}
        
        {isTop && hasCornerStar && (
          <div className="w-[85vw] max-w-[340px] aspect-[3/4] max-h-[450px] absolute top-4 pointer-events-none z-30">
            <MagicalCornerStar 
              onStarClick={onStarClick} 
              shouldAnimateFlight={shouldAnimateStarFlight} 
            />
          </div>
        )}

        {/* Share Hint Tooltip - Floating ABOVE the calendar card and top buttons so it never gets obscured */}
        {isSpecialRevealed && onShareSpecialCard && !isDec17Card && !isChristmas && (
          <AnimatePresence>
            {showShareIntroHint && (
              <div className="w-[85vw] max-w-[340px] absolute -top-16 z-[100] flex justify-end pointer-events-none">
                <motion.div
                  initial={{ opacity: 0, scale: 0.85, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.85, y: 8 }}
                  transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleShareTap();
                  }}
                  className={`relative max-w-[240px] px-3.5 py-2.5 rounded-2xl text-[11px] leading-snug font-semibold shadow-2xl border cursor-pointer pointer-events-auto select-none ${
                    effectiveDarkMode
                      ? 'bg-neutral-900/95 text-neutral-100 border-neutral-700 shadow-black/80'
                      : 'bg-white/95 text-neutral-900 border-neutral-300 shadow-neutral-500/50'
                  }`}
                >
                  <span>
                    {isDiwaliActive ? (
                      (globalLang || localStorage.getItem('globalLang')) === 'english' ? (
                        <>Tap this <span className="text-amber-500 dark:text-amber-400 font-bold underline decoration-amber-400/50 underline-offset-2">Rocket</span> to share your Diwali wish! 🚀✨</>
                      ) : (
                        <>Intha card-a share panna intha <span className="text-amber-500 dark:text-amber-400 font-bold underline decoration-amber-400/50 underline-offset-2">Rocket-a</span> tap pannunga! 🚀✨</>
                      )
                    ) : (
                      (globalLang || localStorage.getItem('globalLang')) === 'english' ? (
                        <>Tap this <span className="text-amber-500 dark:text-amber-400 font-bold underline decoration-amber-400/50 underline-offset-2">invisible button</span> here to share this card! ✨</>
                      ) : (
                        <>Intha card-a share panna intha <span className="text-amber-500 dark:text-amber-400 font-bold underline decoration-amber-400/50 underline-offset-2">invisible button-a</span> tap pannunga! ✨</>
                      )
                    )}
                  </span>
                  {/* Downward pointing arrow right above the top-right corner invisible button */}
                  <div className={`absolute -bottom-1.5 right-4 w-3 h-3 rotate-45 border-b border-r ${
                    effectiveDarkMode ? 'bg-neutral-900 border-neutral-700' : 'bg-white border-neutral-300'
                  }`} />
                </motion.div>
              </div>
            )}
          </AnimatePresence>
        )}

        {/* Dec 17 Avengers: Doomsday Arcane Hex/Rune Crest Backdrop (replaces plain circle) */}
        {isTop && isDec17Card && (
          <>
            <div className={`absolute -inset-8 rounded-full blur-3xl pointer-events-none z-10 transition-all duration-300 ${
              heroStrikeType === 'thor' ? 'bg-amber-400/65 scale-125 animate-pulse' :
              heroStrikeType === 'cap' ? 'bg-sky-500/50 scale-125' :
              heroStrikeType === 'cyclops' ? 'bg-red-600/75 scale-130' :
              heroStrikeType === 'torch' ? 'bg-orange-500/70 scale-130 animate-pulse' :
              (isDec17Entrance ? 'bg-emerald-400/45 scale-110' : 'bg-emerald-500/25')
            }`} />
            <motion.svg
              viewBox="0 0 240 240"
              animate={{ rotate: 360 }}
              transition={{ duration: 40, repeat: Infinity, ease: 'linear' }}
              className={`absolute w-[128%] max-w-[440px] aspect-square pointer-events-none z-[8] opacity-55 transition-colors duration-300 ${
                heroStrikeType === 'thor' ? 'text-amber-400' :
                heroStrikeType === 'cap' ? 'text-red-400' :
                heroStrikeType === 'cyclops' ? 'text-red-500' :
                heroStrikeType === 'torch' ? 'text-orange-400' : 'text-emerald-400'
              }`}
            >
              {/* Double-rotated Latverian / Doomsday Hexagrams & Arcane Rays */}
              <polygon points="120,8 217,64 217,176 120,232 23,176 23,64" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.55" />
              <polygon points="120,232 23,176 23,64 120,8 217,64 217,176" transform="rotate(30 120 120)" fill="none" stroke="currentColor" strokeWidth="0.9" opacity="0.4" />
              <polygon points="120,28 200,170 40,170" fill="none" stroke="currentColor" strokeWidth="0.85" opacity="0.35" />
              <polygon points="120,212 40,70 200,70" fill="none" stroke="currentColor" strokeWidth="0.85" opacity="0.35" />
              <text x="120" y="22" textAnchor="middle" fill="currentColor" fontSize="9" opacity="0.7">◈</text>
              <text x="210" y="124" textAnchor="middle" fill="currentColor" fontSize="9" opacity="0.7">⟐</text>
              <text x="120" y="226" textAnchor="middle" fill="currentColor" fontSize="9" opacity="0.7">⧗</text>
              <text x="30" y="124" textAnchor="middle" fill="currentColor" fontSize="9" opacity="0.7">◬</text>
            </motion.svg>
          </>
        )}

        {/* Loki / Wanda Mind Stone Explosive Glass Shatter Effect (Stage 5) */}
        {isTop && isDec16Blocked && lokiCrackStage >= 5 && (
          <LokiMindStoneShatter />
        )}

        <motion.div 
          onClick={(e) => {
            if (isTop && isDec16Blocked && onLokiCardTap) {
              onLokiCardTap();
            }
          }}
          animate={
            isTop && isDec16Blocked && lokiCrackStage >= 5 ? {
              opacity: 0,
              scale: 0.8,
              transition: { duration: 0.1 } // Instantly disappears as it shatters into pieces
            } : {
              opacity: 1,
              scale: 1
            }
          }
          className={`w-[85vw] max-w-[340px] aspect-[3/4] max-h-[450px] rounded-3xl flex flex-col relative overflow-visible border-2 z-20 ${
            isDec17Card ? `bg-neutral-950 ${
              heroStrikeType === 'thor' ? 'border-amber-400 shadow-[0_0_65px_rgba(251,191,36,0.8)]' :
              heroStrikeType === 'cap' ? 'border-sky-400 shadow-[0_0_60px_rgba(56,189,248,0.65)]' :
              heroStrikeType === 'cyclops' ? 'border-red-500 shadow-[0_0_75px_rgba(239,68,68,0.9)]' :
              heroStrikeType === 'torch' ? 'border-orange-500 shadow-[0_0_75px_rgba(249,115,22,0.9)]' :
              'border-emerald-400/80 shadow-[0_0_45px_rgba(16,185,129,0.45)]'
            } text-white ${glitchCardClass}` :
            isDec16Blocked && lokiCrackStage >= 3 ? 'bg-black/90 border-emerald-400 shadow-[0_0_50px_rgba(16,185,129,0.5)] transition-all duration-700' :
            (isDec16Blocked && lokiCrackStage === 2 ? 'bg-neutral-900/90 border-emerald-500/70 shadow-[0_0_25px_rgba(16,185,129,0.3)] transition-all duration-500' :
            (isDec16Blocked && lokiCrackStage === 1 ? `${cardBg} border-emerald-600/50 transition-all duration-500` :
            (diwaliPhase === 1 ? 'border-transparent bg-transparent shadow-none' : `${cardBg} ${cardBorder} transition-all duration-500`)))
          }`}
          style={{
            boxShadow: isTop ? (diwaliPhase === 1 ? 'none' : (isDec17Card ? '0 0 50px rgba(16,185,129,0.42)' : (isDec16Blocked && lokiCrackStage >= 3 ? '0 0 60px rgba(16,185,129,0.55)' : (isDec16Blocked && lokiCrackStage === 2 ? '0 0 30px rgba(16,185,129,0.35)' : dropShadow)))) : '0 20px 40px -10px rgba(0,0,0,0.1)',
            backfaceVisibility: 'hidden',
            display: isTop && isDec16Blocked && lokiCrackStage >= 5 ? 'none' : 'flex'
          }}
        >
          {/* Dec 17 Avengers: Doomsday background images (all 6 pre-mounted; AD[n+1] sits underneath AD[n] and peeks through during mirror/slice glitches!) */}
          {isDec17Card && (
            <div className="absolute inset-0 rounded-3xl overflow-hidden pointer-events-none z-[5] bg-black">
              {[...adImages, '/Doomsday/DOOMSDAY.jpg', ...(doomsdaySeqPhase === 'idle' ? [godDoomSrc] : [])].map((src) => {
                const isActive = src === activeAdSrc;
                const isNextBehind = nextAdSrc && src === nextAdSrc;
                return (
                  <img
                    key={src}
                    src={src}
                    alt="Avengers: Doomsday"
                    loading="eager"
                    decoding={src === godDoomSrc ? 'async' : 'sync'}
                    style={{
                      ...(isActive && topAdClip ? { clipPath: topAdClip } : {}),
                      visibility: (isActive || isNextBehind) ? 'visible' : 'hidden',
                      willChange: (isActive || isNextBehind) ? 'opacity, transform' : 'auto',
                    }}
                    className={`absolute inset-0 w-full h-full object-cover ${
                      isActive ? `z-[2] opacity-100 ${glitchImgClass}` :
                      isNextBehind ? 'z-[1] opacity-100' : 'z-0 opacity-0'
                    }`}
                  />
                );
              })}
              <div className="absolute inset-0 bg-gradient-to-b from-black/25 via-transparent to-black/55" />
              {glitchVariant > 0 && (
                <>
                  {/* Variant 2/12: Chromatic RGB/Cyan-Emerald ghost offset */}
                  {(glitchVariant === 2 || glitchVariant === 12) && (
                    <img
                      src={activeAdSrc}
                      alt=""
                      className="absolute inset-0 w-full h-full object-cover opacity-55 mix-blend-screen translate-x-3 -translate-y-1 hue-rotate-90"
                    />
                  )}
                  {/* Variant 3/9/13: TV Static scanlines */}
                  {(glitchVariant === 3 || glitchVariant === 9 || glitchVariant === 13) && (
                    <div
                      className="absolute inset-0 opacity-75 mix-blend-screen"
                      style={{
                        backgroundImage: 'repeating-linear-gradient(0deg, rgba(16,185,129,0.4) 0px, rgba(16,185,129,0.4) 2px, transparent 2px, transparent 5px, rgba(34,211,238,0.35) 5px, rgba(34,211,238,0.35) 7px, transparent 7px, transparent 12px)',
                      }}
                    />
                  )}
                  {/* Variant 6: Horizontal slice bar */}
                  {glitchVariant === 6 && (
                    <>
                      <div className="absolute top-[28%] left-0 right-0 h-8 bg-cyan-400/30 -translate-x-4 mix-blend-screen" />
                      <div className="absolute top-[62%] left-0 right-0 h-6 bg-emerald-400/35 translate-x-4 mix-blend-screen" />
                    </>
                  )}
                  {/* Variant 7/10: High-voltage flash */}
                  {(glitchVariant === 7 || glitchVariant === 10) && (
                    <div className="absolute inset-0 bg-emerald-200/30 mix-blend-overlay" />
                  )}
                  {/* Variant 11: CRT tracking band */}
                  {glitchVariant === 11 && (
                    <div
                      className="absolute left-0 right-0 h-10 bg-white/30 blur-[1px] mix-blend-screen"
                      style={{ top: `${(glitchPulse * 29) % 80}%` }}
                    />
                  )}
                </>
              )}
              <motion.div
                animate={{ x: ['-130%', '130%'] }}
                transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute inset-y-0 w-2/3 bg-gradient-to-r from-transparent via-emerald-400/20 to-transparent skew-x-[-20deg]"
              />
            </div>
          )}

          {/* Out-of-screen Hero Strike Transitions (placed outside overflow-hidden so strikes shoot from outside screen!) */}
          {isTop && isDec17Card && heroStrikeType === 'thor' && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 1, 0.35, 0.9, 0.25, 0.7, 0.15, 0] }}
              transition={{ duration: 2.5, times: [0, 0.08, 0.22, 0.38, 0.54, 0.72, 0.88, 1] }}
              className="fixed inset-0 z-[220] pointer-events-none overflow-hidden"
            >
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,_rgba(254,240,138,0.8)_0%,_rgba(249,115,22,0.45)_45%,_transparent_85%)] mix-blend-screen" />
              <motion.svg
                viewBox="0 0 300 600"
                initial={{ y: -320, opacity: 1 }}
                animate={{ y: [-280, 0, 0], opacity: [1, 1, 0] }}
                transition={{ duration: 1.2, times: [0, 0.2, 1] }}
                className="absolute inset-0 w-full h-full"
              >
                {/* Filled jagged lightning bolt slamming down from outside top of screen */}
                <polygon
                  points="195,-40 165,110 210,115 140,265 182,275 102,445 135,452 75,640 112,468 78,460 148,295 108,286 172,140 132,135"
                  fill="#fef08a"
                  style={{ filter: 'drop-shadow(0 0 18px #f97316) drop-shadow(0 0 40px #fbbf24)' }}
                />
                <polygon
                  points="182,115 245,215 215,222 268,350 232,235 202,228"
                  fill="#fb923c"
                  style={{ filter: 'drop-shadow(0 0 14px #f97316)' }}
                />
              </motion.svg>
            </motion.div>
          )}

          {isTop && isDec17Card && heroStrikeType === 'cap' && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 1, 0.85, 0] }}
              transition={{ duration: 0.9 }}
              className="fixed inset-0 z-[220] pointer-events-none flex items-center justify-center overflow-hidden"
            >
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_rgba(255,255,255,0.6)_0%,_rgba(59,130,246,0.35)_45%,_rgba(239,68,68,0.25)_80%)] mix-blend-screen" />
              <motion.svg
                viewBox="0 0 120 120"
                initial={{ x: '-65vw', y: '-35vh', scale: 0.65, rotate: -360 }}
                animate={{ x: ['-65vw', '0vw', '65vw'], y: ['-35vh', '0vh', '35vh'], scale: [0.7, 1.35, 0.75], rotate: [0, 360, 720] }}
                transition={{ duration: 0.82, ease: [0.16, 1, 0.3, 1] }}
                className="w-40 h-40 drop-shadow-[0_0_26px_rgba(255,255,255,0.95)]"
              >
                <circle cx="60" cy="60" r="54" fill="#dc2626" />
                <circle cx="60" cy="60" r="41" fill="#e5e7eb" />
                <circle cx="60" cy="60" r="28" fill="#dc2626" />
                <circle cx="60" cy="60" r="16" fill="#1d4ed8" />
                <polygon points="60,46 64,56 75,56 66,62 69,73 60,66 51,73 54,62 45,56 56,56" fill="#ffffff" />
              </motion.svg>
            </motion.div>
          )}

          {isTop && isDec17Card && heroStrikeType === 'cyclops' && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 1, 0.92, 1, 0.85, 0] }}
              transition={{ duration: 3.1, times: [0, 0.08, 0.35, 0.65, 0.88, 1] }}
              className="fixed inset-0 z-[220] pointer-events-none overflow-hidden"
            >
              {/* Crimson red wash over card & screen while single optic laser fires in from outside screen */}
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_rgba(254,202,202,0.75)_0%,_rgba(239,68,68,0.6)_48%,_rgba(127,29,29,0.42)_90%)] mix-blend-screen" />
              <div className="absolute inset-0 bg-red-600/25 mix-blend-color" />
              {/* Single forceful crimson optic laser beam shooting from outside left of screen across the card */}
              <motion.div
                initial={{ x: '-110vw', opacity: 0 }}
                animate={{ x: ['-110vw', '0vw', '0vw'], opacity: [0, 1, 0.95, 1, 0.85, 0] }}
                transition={{ duration: 3.0, times: [0, 0.08, 0.35, 0.65, 0.88, 1], ease: 'easeOut' }}
                className="absolute top-1/2 -left-[25vw] -right-[25vw] h-9 -translate-y-1/2 -rotate-[22deg] bg-gradient-to-r from-red-600 via-white to-red-500 shadow-[0_0_50px_#ef4444,_0_0_100px_#dc2626]"
              />
            </motion.div>
          )}

          {isTop && isDec17Card && heroStrikeType === 'torch' && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 1, 0.9, 1, 0.8, 0] }}
              transition={{ duration: 2.75, times: [0, 0.1, 0.35, 0.65, 0.88, 1] }}
              className="fixed inset-0 z-[220] pointer-events-none overflow-hidden"
            >
              {/* Warm orange-gold wash across card while sharp flame jet blasts in from top-right */}
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_rgba(254,240,138,0.75)_0%,_rgba(249,115,22,0.58)_45%,_rgba(220,38,38,0.32)_85%,_transparent_100%)] mix-blend-screen" />
              {/* Sharp directed Human Torch Flame Stream shooting from OUTSIDE TOP-RIGHT (+115vw, +32deg) — opposite angle to Cyclops! */}
              <motion.div
                initial={{ x: '115vw', opacity: 0 }}
                animate={{ x: ['115vw', '0vw', '0vw'], opacity: [0, 1, 0.95, 1, 0.85, 0] }}
                transition={{ duration: 2.65, times: [0, 0.08, 0.35, 0.65, 0.88, 1], ease: 'easeOut' }}
                className="absolute top-[48%] -left-[25vw] -right-[25vw] h-8 -translate-y-1/2 rotate-[32deg] bg-gradient-to-l from-orange-600 via-yellow-100 to-orange-500 shadow-[0_0_45px_#f97316,_0_0_95px_#ea580c]"
              />
              <motion.div
                initial={{ x: '115vw', opacity: 0 }}
                animate={{ x: ['115vw', '0vw', '0vw'], opacity: [0, 0.9, 0.7, 0.9, 0] }}
                transition={{ duration: 2.65, delay: 0.04, ease: 'easeOut' }}
                className="absolute top-[54%] -left-[25vw] -right-[25vw] h-3 -translate-y-1/2 rotate-[32deg] bg-gradient-to-l from-red-500 via-amber-200 to-red-500 shadow-[0_0_30px_#fb923c]"
              />
            </motion.div>
          )}
          {/* Dec 16 Loki Multiverse Crack (Progressive Tap Stages 1 to 4 or Preview Mode) */}
          {isTop && isDec16Blocked && (lokiCrackStage > 0 || previewAllBeams) && (
            <LokiTimelineCrack 
              crackStage={lokiCrackStage} 
              activeBeams={activeBeams}
              beamTransforms={beamTransforms}
              circleRadius={circleRadius}
              previewAllBeams={previewAllBeams}
            />
          )}
          {isTop && !isAyudhaWishActive && (
            <motion.div 
              className={`absolute inset-0 pointer-events-none z-50 ${effectiveDarkMode ? 'mix-blend-overlay' : 'mix-blend-multiply'}`}
              style={{
                opacity: shadowOpacity,
                background: `linear-gradient(${gradientAngle.get()}deg, rgba(0,0,0,0.1) 0%, rgba(255,255,255,0) 40%, rgba(0,0,0,0.05) 100%)`
              }}
            />
          )}

          {/* Dec 17 Doomsday Share Button: Appears smoothly ~2.5s after final card; tight subtle 3 green rings spin closely around logo on tap */}
          {isSpecialRevealed && isDec17Card && onShareSpecialCard && (
            <motion.button
              type="button"
              initial={{ opacity: 0, scale: 0.7 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6, ease: 'easeOut' }}
              onClick={(e) => {
                e.stopPropagation();
                if (isDoomShareSpinning) return;
                setIsDoomShareSpinning(true);
                setTimeout(() => {
                  setIsDoomShareSpinning(false);
                  handleShareTap();
                }, 1350);
              }}
              title="Share Avengers: Doomsday (starts at Dec 16)"
              className="absolute top-3 left-3 z-40 w-9 h-9 rounded-full flex items-center justify-center cursor-pointer pointer-events-auto transition-transform active:scale-90"
            >
              {isDoomShareSpinning && (
                <>
                  <motion.div
                    initial={{ rotate: 0, opacity: 0 }}
                    animate={{ rotate: 1080, opacity: [0, 0.85, 0.75, 0] }}
                    transition={{ duration: 1.35, ease: 'easeInOut' }}
                    className="absolute inset-0 rounded-full border border-dashed border-emerald-400/80 shadow-[0_0_5px_rgba(16,185,129,0.5)]"
                  />
                  <motion.div
                    initial={{ rotate: 0, opacity: 0 }}
                    animate={{ rotate: -1080, opacity: [0, 0.75, 0.65, 0] }}
                    transition={{ duration: 1.35, ease: 'easeInOut' }}
                    className="absolute -inset-1 rounded-full border border-emerald-400/65 shadow-[0_0_6px_rgba(16,185,129,0.4)]"
                  />
                  <motion.div
                    initial={{ rotate: 0, opacity: 0 }}
                    animate={{ rotate: 1080, opacity: [0, 0.6, 0.5, 0] }}
                    transition={{ duration: 1.35, ease: 'easeInOut' }}
                    className="absolute -inset-2 rounded-full border border-dotted border-emerald-300/55"
                  />
                </>
              )}
              <img
                src="/Doomsday/Share Logo Doom.png"
                alt="Share Doomsday"
                loading="eager"
                decoding="async"
                className="relative z-10 w-8 h-8 object-contain drop-shadow-[0_0_6px_rgba(16,185,129,0.55)]"
              />
            </motion.button>
          )}

          {/* Special Cards Hidden Share Trigger inside card */}
          {isSpecialRevealed && !isDec17Card && !isChristmas && onShareSpecialCard && (
            <>
              {/* Invisible Top-Right Hitbox: Tap to share anytime */}
              <div
                onClick={(e) => {
                  e.stopPropagation();
                  handleShareTap();
                }}
                className="absolute top-0 right-0 w-20 h-20 z-40 cursor-pointer pointer-events-auto flex items-start justify-end p-3.5"
                title="Tap to share your wish"
              >
                {/* Modern subtle dashed beacon ripple pointing to the invisible hitbox (for non-Diwali special cards) */}
                <AnimatePresence>
                  {!isDiwaliActive && showShareIntroHint && (
                    <motion.div
                      key="share-hint-beacon"
                      initial={{ opacity: 0, scale: 0.6 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.6 }}
                      transition={{ duration: 0.4, ease: "easeOut" }}
                      className="relative w-10 h-10 flex items-center justify-center pointer-events-none"
                    >
                      {/* Outer expanding ripple ring */}
                      <motion.div
                        animate={{ 
                          scale: [1, 1.45, 1],
                          opacity: [0.9, 0.45, 0.9]
                        }}
                        transition={{ 
                          duration: 2.2, 
                          repeat: Infinity,
                          ease: "easeInOut"
                        }}
                        className={`absolute w-10 h-10 rounded-full border-2 border-dashed ${
                          effectiveDarkMode ? 'border-amber-400' : 'border-amber-500'
                        }`}
                      />

                      {/* Middle pulsing glow ring */}
                      <motion.div
                        animate={{ 
                          scale: [1, 1.3, 1],
                          opacity: [0.7, 1, 0.7]
                        }}
                        transition={{ 
                          duration: 1.8, 
                          repeat: Infinity,
                          ease: "easeInOut"
                        }}
                        className={`absolute w-7 h-7 rounded-full border border-amber-400/80 ${
                          effectiveDarkMode ? 'bg-amber-400/10' : 'bg-amber-500/10'
                        } backdrop-blur-[1px]`}
                        style={{ filter: 'drop-shadow(0 0 6px rgba(251,191,36,0.6))' }}
                      />

                      {/* Central pulsing target dot */}
                      <motion.div
                        animate={{ 
                          scale: [0.9, 1.25, 0.9],
                          opacity: [0.85, 1, 0.85]
                        }}
                        transition={{ 
                          duration: 1.2, 
                          repeat: Infinity,
                          ease: "easeInOut"
                        }}
                        className="w-2.5 h-2.5 rounded-full bg-gradient-to-tr from-amber-400 to-yellow-200 shadow-[0_0_8px_rgba(251,191,36,0.9)]"
                      />
                    </motion.div>
                  )}

                  {/* Diwali Custom Vector Rocket (Appears strictly after 3 outs / crackers reveal for first time, or while burning/flying) */}
                  {isDiwaliActive && (showShareIntroHint || isDiwaliRocketFlying || diwaliRocketLaunchStage === 'burning') && (
                    <DiwaliRocketUI 
                      isFlying={isDiwaliRocketFlying} 
                      isAmbient={true} 
                      launchStage={diwaliRocketLaunchStage}
                    />
                  )}

                  {/* Returning users who already tapped/dismissed share tooltip: graceful subtle vector golden star twinkle (for non-Diwali cards) */}
                  {!isDiwaliActive && showReturningShareTwinkle && !showShareIntroHint && (
                    <motion.div
                      key="returning-share-twinkle-star"
                      initial={{ opacity: 0, scale: 0.3, rotate: 0 }}
                      animate={{ 
                        opacity: [0, 1, 0.4, 1, 0],
                        scale: [0.3, 1.3, 0.85, 1.35, 0.2],
                        rotate: [0, 45, 90, 135, 180]
                      }}
                      exit={{ opacity: 0, scale: 0 }}
                      transition={{ 
                        duration: 2.8, 
                        times: [0, 0.25, 0.5, 0.75, 1],
                        ease: "easeInOut" 
                      }}
                      className="relative w-8 h-8 flex items-center justify-center pointer-events-none"
                    >
                      <svg viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6 text-amber-300 drop-shadow-[0_0_12px_rgba(251,191,36,1)]">
                        <path d="M12 0L14.6 9.4L24 12L14.6 14.6L12 24L9.4 14.6L0 12L9.4 9.4L12 0Z" />
                      </svg>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </>
          )}

          {isFinished ? (
            // CELEBRATION UI
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, type: 'spring' }}
              className="flex-1 flex flex-col items-center justify-between relative z-10 w-full p-6 text-center overflow-hidden"
            >
              <motion.div className="absolute top-8 left-6 text-yellow-400" animate={{ opacity: [0.2, 1, 0.2], scale: [0.8, 1.2, 0.8], rotate: [0, 90, 180] }} transition={{ repeat: Infinity, duration: 2, ease: "linear" }}>
                <Sparkles size={24} />
              </motion.div>
              <motion.div className="absolute top-16 right-8 text-yellow-500" animate={{ opacity: [1, 0.2, 1], scale: [1.2, 0.8, 1.2], rotate: [0, -90, -180] }} transition={{ repeat: Infinity, duration: 3, ease: "linear" }}>
                <Star size={20} fill="currentColor" />
              </motion.div>
              <motion.div className="absolute bottom-24 left-8 text-yellow-500" animate={{ opacity: [0.5, 1, 0.5], scale: [1, 1.3, 1], rotate: [0, 45, 90] }} transition={{ repeat: Infinity, duration: 2.5, ease: "linear" }}>
                <Star size={16} fill="currentColor" />
              </motion.div>
              <motion.div className="absolute bottom-32 right-6 text-yellow-400" animate={{ opacity: [0.2, 1, 0.2], scale: [0.9, 1.4, 0.9], rotate: [0, -45, -90] }} transition={{ repeat: Infinity, duration: 1.8, ease: "linear" }}>
                <Sparkles size={28} />
              </motion.div>

              <div className="flex flex-col items-center gap-1 w-full mt-4 z-10">
                <h1 className={`text-2xl sm:text-3xl font-black leading-none ${textPrimary}`}>
                  CONGRATS!
                </h1>
                <p className={`font-bold text-[9px] sm:text-[10px] uppercase tracking-[0.2em] mt-1 ${textSecondary}`}>
                  You successfully reached
                </p>
              </div>

              <motion.div className="flex flex-col items-center justify-center w-full my-auto z-10" animate={{ scale: [1, 1.05, 1] }} transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}>
                <h1 className={`text-[2.5rem] sm:text-[3rem] font-black leading-[1] tracking-tighter ${textPrimary}`}>
                  HAPPY<br/>NEW YEAR
                </h1>
                <motion.span className="text-4xl sm:text-5xl font-black text-yellow-500 mt-2 tracking-widest drop-shadow-md" animate={{ color: ['#eab308', '#f59e0b', '#eab308'] }} transition={{ repeat: Infinity, duration: 2 }}>
                  2027
                </motion.span>
              </motion.div>
              
              <motion.div className={`mb-2 px-6 py-3 rounded-full flex items-center gap-2 shadow-lg z-10 ${pillBg}`} animate={{ y: [0, -5, 0] }} transition={{ repeat: Infinity, duration: 1.5, ease: "easeInOut" }}>
                <PartyPopper size={16} className={effectiveDarkMode ? 'text-neutral-900' : 'text-yellow-400'} />
                <span className={`text-[10px] sm:text-xs font-bold tracking-[0.2em] uppercase ${pillText}`}>
                  Journey Complete
                </span>
              </motion.div>
            </motion.div>
          ) : isGandhiJayanti ? (
              <>
                <div className={`pt-6 sm:pt-8 px-8 flex flex-col items-center w-full z-10 relative ${diwaliPhase === 1 ? 'opacity-0' : 'opacity-100 transition-opacity duration-1000'}`}>
                  <h2 className={`text-lg sm:text-xl font-black tracking-widest uppercase ${textPrimary}`}>
                    {dateText}
                  </h2>
                  <motion.h3 
                     initial={{ opacity: 0.5 }} animate={{ opacity: 1 }} transition={{ repeat: Infinity, duration: 1.5, repeatType: 'reverse' }}
                     className="text-[#f7d13d] font-black text-xs sm:text-sm tracking-widest uppercase mt-2 drop-shadow-sm text-center"
                  >
                    Happy Gandhi Jayanti
                  </motion.h3>
                </div>

                <div className="flex-1 flex flex-col items-center justify-center relative z-10 w-full mt-4">
                  <GandhiPic isDarkMode={effectiveDarkMode} onEyeClick={onEyeClick} hasKey={hasGandhiKey} />
                </div>
                
                <div className={`pb-6 sm:pb-8 flex flex-col items-center justify-center w-full z-10 relative gap-0 ${diwaliPhase === 1 ? 'opacity-0' : 'opacity-100 transition-opacity duration-1000'}`}>
                  <div className="flex items-baseline gap-1">
                    <h1 className={`text-5xl sm:text-6xl font-black leading-none tracking-tighter text-center ${textPrimary}`}>
                      {daysRemaining}
                    </h1>
                    <span className={`font-bold text-sm sm:text-base italic ${textSecondary}`}>
                      th day
                    </span>
                  </div>
                  <div 
                    className={`px-5 py-1.5 rounded-full border-2 mt-3 cursor-default select-none ${pillBgOutline}`}
                    onClick={(e) => { e.stopPropagation(); if (onDevTap) onDevTap(); }}
                    onPointerDown={(e) => { e.stopPropagation(); if (onDevHoldStart) onDevHoldStart(); }}
                    onPointerUp={(e) => { e.stopPropagation(); if (onDevHoldEnd) onDevHoldEnd(); }}
                    onPointerLeave={(e) => { e.stopPropagation(); if (onDevHoldEnd) onDevHoldEnd(); }}
                  >
                    <span className={`text-[9px] sm:text-[10px] font-bold tracking-[0.2em] uppercase ${pillTextOutline}`}>
                      To reach 2027
                    </span>
                  </div>
                </div>
              </>
            ) : isChristmas ? (
              <>
                <ChristmasCard
                  isTop={isTop}
                  isDevMode={isDevMode}
                  onShareCard={onShareSpecialCard}
                  onDaylightChange={setXmasDaylight}
                  onSkyTopColorChange={setXmasSkyTopColor}
                  onSnowLevelChange={setXmasSnowLevel}
                  onFirstCycleComplete={onCtaReady}
                  onHeaderTitleReady={() => setXmasTitleReady(true)}
                />
                <div className="pt-4 sm:pt-5 px-8 flex flex-col items-center w-full z-30 relative pointer-events-none">
                  <h2
                    className={`text-base sm:text-lg font-black tracking-[0.18em] uppercase transition-colors duration-500 ${
                      xmasDaylight > 0.55
                        ? 'text-slate-900 drop-shadow-[0_1px_6px_rgba(255,255,255,0.85)]'
                        : 'text-slate-100 drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]'
                    }`}
                  >
                    {dateText}
                  </h2>
                  <AnimatePresence>
                    {xmasTitleReady && (
                      <motion.h3
                        initial={{ opacity: 0, y: 8, scale: 0.92 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
                        className="flex items-center justify-center gap-2 mt-0.5 text-center"
                      >
                        <motion.span
                          animate={{
                            opacity: [0.35, 1, 0.5, 1, 0.35],
                            scale: [0.75, 1.2, 0.9, 1.15, 0.75],
                            rotate: [0, -20, 0, 15, 0],
                          }}
                          transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
                          style={{
                            clipPath: 'polygon(50% 0%, 62% 38%, 100% 50%, 62% 62%, 50% 100%, 38% 62%, 0% 50%, 38% 38%)',
                            filter: 'drop-shadow(0 0 6px rgba(254,240,138,0.95))',
                          }}
                          className="inline-block w-3 h-3 bg-amber-100"
                        />
                        <span
                          className={`christmas-gradient-text font-black text-base sm:text-lg tracking-wider ${
                            xmasDaylight > 0.55
                              ? 'drop-shadow-[0_1px_4px_rgba(15,23,42,0.75)]'
                              : 'drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]'
                          }`}
                        >
                          Merry Christmas
                        </span>
                        <motion.span
                          animate={{
                            opacity: [0.35, 1, 0.5, 1, 0.35],
                            scale: [0.75, 1.2, 0.9, 1.15, 0.75],
                            rotate: [0, 20, 0, -15, 0],
                          }}
                          transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut', delay: 0.4 }}
                          style={{
                            clipPath: 'polygon(50% 0%, 62% 38%, 100% 50%, 62% 62%, 50% 100%, 38% 62%, 0% 50%, 38% 38%)',
                            filter: 'drop-shadow(0 0 6px rgba(254,240,138,0.95))',
                          }}
                          className="inline-block w-3 h-3 bg-amber-100"
                        />
                      </motion.h3>
                    )}
                  </AnimatePresence>
                </div>

                <div className="flex-1 w-full relative z-10 pointer-events-none" />

                <div className="pb-4 sm:pb-5 flex flex-col items-center justify-center w-full z-30 relative gap-0 pointer-events-none">
                  <span
                    className={`font-bold text-[10px] sm:text-xs tracking-[0.22em] uppercase mb-0.5 transition-colors duration-500 ${
                      xmasDaylight > 0.55
                        ? 'text-amber-100 drop-shadow-[0_1px_5px_rgba(5,12,23,0.95)]'
                        : 'text-amber-300 drop-shadow-[0_1px_6px_rgba(0,0,0,0.95)]'
                    }`}
                  >
                    Today
                  </span>
                  <div className="flex items-baseline gap-1 relative">
                    {(() => {
                      // Always starts at 0 (completely clean red "7") and builds slowly as snow falls!
                      const snowProg = Math.max(0, Math.min(1, (xmasSnowLevel - 0.04) / 0.96));
                      return (
                        <div className="relative inline-flex items-center justify-center">
                          <h1 className="text-5xl sm:text-6xl font-black leading-none tracking-tighter text-center bg-gradient-to-b from-red-400 via-red-500 to-red-700 bg-clip-text text-transparent drop-shadow-[0_2px_10px_rgba(251,191,36,0.6)] relative z-10">
                            {daysRemaining}
                          </h1>

                          {/* Gradual soft snow cap resting naturally on the top edge of "7" */}
                          {snowProg > 0.01 && (
                            <svg
                              viewBox="0 0 60 22"
                              preserveAspectRatio="none"
                              style={{
                                opacity: Math.min(0.95, snowProg * 1.15),
                                transform: `scaleY(${(snowProg * 1.0).toFixed(3)})`,
                                transformOrigin: 'bottom center',
                                transition: 'opacity 1.8s ease-out, transform 1.8s ease-out',
                                filter: 'drop-shadow(0 2px 3px rgba(15,23,42,0.45))',
                              }}
                              className="absolute -top-0.5 -left-1 -right-1 w-[calc(100%+8px)] h-4 z-20 pointer-events-none"
                            >
                              <path
                                d="M4,15 Q10,4 22,8 Q33,2 44,9 Q53,5 56,15 Q52,20 44,17 Q33,22 21,17 Q10,20 4,15 Z"
                                fill="#f8fafc"
                              />
                              <path
                                d="M8,13 Q18,8 28,11 Q39,7 50,13"
                                fill="none"
                                stroke="#e0f2fe"
                                strokeWidth="1.2"
                                strokeLinecap="round"
                              />
                            </svg>
                          )}

                          {/* Subtle snowy halo/powder drift gathering softly around the base of "7" */}
                          {snowProg > 0.15 && (
                            <div
                              style={{
                                opacity: Math.min(0.75, (snowProg - 0.15) * 0.9),
                                transition: 'opacity 1.6s ease-out',
                              }}
                              className="absolute -bottom-1 -left-2 -right-2 h-2.5 rounded-full bg-gradient-to-t from-slate-100/90 via-white/70 to-transparent blur-[1.2px] z-20 pointer-events-none"
                            />
                          )}
                        </div>
                      );
                    })()}
                    <span className="font-bold text-sm sm:text-base italic text-amber-300 drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)] relative z-10">
                      th day
                    </span>
                  </div>
                  <div
                    className="px-5 py-1.5 rounded-full border mt-3 cursor-default select-none pointer-events-auto bg-red-950/75 border-amber-400/75 backdrop-blur-sm shadow-[0_2px_10px_rgba(0,0,0,0.6)]"
                    onClick={(e) => { e.stopPropagation(); if (onDevTap) onDevTap(); }}
                    onPointerDown={(e) => { e.stopPropagation(); if (onDevHoldStart) onDevHoldStart(); }}
                    onPointerUp={(e) => { e.stopPropagation(); if (onDevHoldEnd) onDevHoldEnd(); }}
                    onPointerLeave={(e) => { e.stopPropagation(); if (onDevHoldEnd) onDevHoldEnd(); }}
                  >
                    <span className="text-[9px] sm:text-[10px] font-bold tracking-[0.2em] uppercase text-amber-200">
                      To reach 2027
                    </span>
                  </div>
                </div>
              </>
            ) : isBirthday ? (
              <>
                <div className={`pt-4 sm:pt-6 px-8 flex flex-col items-center w-full z-10 relative ${diwaliPhase === 1 ? 'opacity-0' : 'opacity-100 transition-opacity duration-1000'}`}>
                  <h2 className={`text-lg sm:text-xl font-black tracking-widest uppercase ${textPrimary}`}>
                    {dateText}
                  </h2>
                  <motion.h3 
                     initial={{ opacity: 0.8 }} animate={{ opacity: 1 }} transition={{ repeat: Infinity, duration: 2, repeatType: 'reverse' }}
                     className="text-amber-500 dark:text-amber-400 font-bold text-xs sm:text-sm tracking-wider mt-1 drop-shadow-sm text-center flex items-center gap-1.5"
                  >
                    <span>Hey, It's My Birthday! 🎂</span>
                  </motion.h3>
                </div>

                <div className="flex-1 flex flex-col items-center justify-center relative z-10 w-full">
                  <BirthdayLogo isDarkMode={effectiveDarkMode} onSecretTrigger={onBirthdaySecret} isTop={isTop} />
                </div>
                
                <div className={`pb-6 sm:pb-8 flex flex-col items-center justify-center w-full z-10 relative gap-0 ${diwaliPhase === 1 ? 'opacity-0' : 'opacity-100 transition-opacity duration-1000'}`}>
                  <div className="flex items-baseline gap-1">
                    <h1 className={`text-5xl sm:text-6xl font-black leading-none tracking-tighter text-center ${textPrimary}`}>
                      {daysRemaining}
                    </h1>
                    <span className={`font-bold text-sm sm:text-base italic ${textSecondary}`}>
                      th day
                    </span>
                  </div>
                  <div 
                    className={`px-5 py-1.5 rounded-full border-2 mt-3 cursor-default select-none ${pillBgOutline}`}
                    onClick={(e) => { e.stopPropagation(); if (onDevTap) onDevTap(); }}
                    onPointerDown={(e) => { e.stopPropagation(); if (onDevHoldStart) onDevHoldStart(); }}
                    onPointerUp={(e) => { e.stopPropagation(); if (onDevHoldEnd) onDevHoldEnd(); }}
                    onPointerLeave={(e) => { e.stopPropagation(); if (onDevHoldEnd) onDevHoldEnd(); }}
                  >
                    <span className={`text-[9px] sm:text-[10px] font-bold tracking-[0.2em] uppercase ${pillTextOutline}`}>
                      To reach 2027
                    </span>
                  </div>
                </div>
              </>
            ) : isAyudhaPooja ? (
              <>
                <div className="pt-4 sm:pt-6 px-8 flex flex-col items-center w-full z-10 relative">
                  <h2 className={`text-lg sm:text-xl font-black tracking-widest uppercase ${textPrimary}`}>
                    {dateText}
                  </h2>
                </div>

                <div className="flex-1 flex flex-col items-center justify-center relative z-10 w-full overflow-hidden">
                  <AyudhaPoojaCard
                    isTop={isTop}
                    isDarkMode={effectiveDarkMode}
                    daysRemaining={daysRemaining}
                    textPrimary={textPrimary}
                    textSecondary={textSecondary}
                    onShareSpecialCard={onShareSpecialCard}
                    onPhaseChange={(p) => setAyudhaPoojaPhase(p)}
                    onTriggerShareStar={() => {
                      if (onCtaReady) {
                        onCtaReady();
                      }
                      if (!hasDismissedShareHint || isSharedCardView) {
                        setShowShareIntroHint(true);
                      } else {
                        // Already dismissed tooltip users: show graceful twinkle star at invisible share button
                        setShowReturningShareTwinkle(true);
                        setTimeout(() => {
                          setShowReturningShareTwinkle(false);
                        }, 3500); // twinkle once then fade out
                      }
                    }}
                  />
                </div>
                
                <div className="pb-6 sm:pb-8 flex flex-col items-center justify-center w-full z-10 relative gap-0">
                  <div 
                    className={`px-5 py-1.5 rounded-full border-2 mt-2 cursor-default select-none ${pillBgOutline}`}
                    onClick={(e) => { e.stopPropagation(); if (onDevTap) onDevTap(); }}
                    onPointerDown={(e) => { e.stopPropagation(); if (onDevHoldStart) onDevHoldStart(); }}
                    onPointerUp={(e) => { e.stopPropagation(); if (onDevHoldEnd) onDevHoldEnd(); }}
                    onPointerLeave={(e) => { e.stopPropagation(); if (onDevHoldEnd) onDevHoldEnd(); }}
                  >
                    <span className={`text-[9px] sm:text-[10px] font-bold tracking-[0.2em] uppercase ${pillTextOutline}`}>
                      To reach 2027
                    </span>
                  </div>
                </div>
              </>
            ) : isVijayadashami ? (
              <>
                <div className="pt-4 sm:pt-6 px-8 flex flex-col items-center w-full z-10 relative">
                  <h2 className={`text-lg sm:text-xl font-black tracking-widest uppercase ${textPrimary}`}>
                    {dateText}
                  </h2>
                </div>

                <div className="flex-1 flex flex-col items-center justify-center relative z-10 w-full overflow-hidden">
                  <VijayadashamiCard
                    isTop={isTop}
                    isDarkMode={effectiveDarkMode}
                    daysRemaining={daysRemaining}
                    textPrimary={textPrimary}
                    textSecondary={textSecondary}
                    onShareSpecialCard={onShareSpecialCard}
                    onPhaseChange={(p) => setVijayadashamiPhase(p)}
                    onTriggerShareStar={() => {
                      if (onCtaReady) {
                        onCtaReady();
                      }
                      if (!hasDismissedShareHint || isSharedCardView) {
                        setShowShareIntroHint(true);
                      } else {
                        // Already dismissed tooltip users: show graceful twinkle star at invisible share button
                        setShowReturningShareTwinkle(true);
                        setTimeout(() => {
                          setShowReturningShareTwinkle(false);
                        }, 3500); // twinkle once then fade out
                      }
                    }}
                  />
                </div>
                
                <div className="pb-6 sm:pb-8 flex flex-col items-center justify-center w-full z-10 relative gap-0">
                  <div 
                    className={`px-5 py-1.5 rounded-full border-2 mt-2 cursor-default select-none ${pillBgOutline}`}
                    onClick={(e) => { e.stopPropagation(); if (onDevTap) onDevTap(); }}
                    onPointerDown={(e) => { e.stopPropagation(); if (onDevHoldStart) onDevHoldStart(); }}
                    onPointerUp={(e) => { e.stopPropagation(); if (onDevHoldEnd) onDevHoldEnd(); }}
                    onPointerLeave={(e) => { e.stopPropagation(); if (onDevHoldEnd) onDevHoldEnd(); }}
                  >
                    <span className={`text-[9px] sm:text-[10px] font-bold tracking-[0.2em] uppercase ${pillTextOutline}`}>
                      To reach 2027
                    </span>
                  </div>
                </div>
              </>
            ) : isDiwaliActive ? (
              <>
                {/* Background Fireworks spanning the entire card natively! */}
                <div className={`absolute inset-0 z-0 overflow-hidden rounded-3xl ${effectiveDarkMode ? 'opacity-100' : 'opacity-80'}`} style={{ WebkitMaskImage: '-webkit-radial-gradient(white, black)', isolation: 'isolate' }}>
                  <ConfettiBurst 
                    active={diwaliRevealed || startFinaleLoop} 
                    origin={{ y: 0.5, x: 0.5 }} 
                    loop={true} 
                    skipInitial={!startFinaleLoop} 
                    onFirstBurst={onCalendarReveal}
                    onFifthBurst={() => {
                      if (onCtaReady) onCtaReady();
                      // Only show guidance tooltip and rocket for FIRST TIME users who haven't dismissed it yet!
                      const alreadySeen = localStorage.getItem('has_seen_diwali_rocket_share_hint') === 'true';
                      if (!alreadySeen && !hasDismissedShareHint) {
                        setShowShareIntroHint(true);
                      }
                    }} 
                  />
                </div>

                <div className={`pt-6 sm:pt-8 px-8 flex flex-col items-center w-full z-10 relative ${diwaliPhase === 1 ? 'opacity-0' : 'opacity-100 transition-opacity duration-1000'}`}>
                  <h2 className={`text-lg sm:text-xl font-black tracking-widest uppercase ${textPrimary}`}>
                    {dateText}
                  </h2>
                </div>

                <div className={`flex-1 flex flex-col items-center justify-center relative z-30 w-full mt-[-20px] transition-opacity duration-1000 opacity-100`}>
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={diwaliPhase === 1 ? { duration: 1.0, delay: 0.1, ease: "easeOut" } : { duration: 1.5, ease: "easeOut", delay: 0.5 }}
                    className="flex flex-col items-center"
                  >
                    <h3 
                       className="font-black text-4xl sm:text-5xl tracking-widest uppercase text-center leading-tight text-transparent bg-clip-text bg-gradient-to-r from-yellow-300 via-yellow-400 to-orange-400"
                       style={{ 
                         filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.85)) drop-shadow(0 4px 10px rgba(0,0,0,0.7))',
                         WebkitTextStroke: '1px rgba(184,115,51,0.5)' 
                       }}
                    >
                      Happy<br/>Diwali
                    </h3>
                    <span 
                      className="mt-3 font-bold text-[10px] sm:text-xs tracking-[0.2em] uppercase text-yellow-300"
                      style={{ filter: 'drop-shadow(0 1px 3px rgba(0,0,0,0.85))' }}
                    >
                      To you & your family
                    </span>
                  </motion.div>
                </div>
                
                <div className={`pb-6 sm:pb-8 flex flex-col items-center justify-center w-full z-10 relative gap-0 ${diwaliPhase === 1 ? 'opacity-0' : 'opacity-100 transition-opacity duration-1000'}`}>
                  <div className="flex items-baseline gap-1">
                    <h1 className={`text-5xl sm:text-6xl font-black leading-none tracking-tighter text-center ${textPrimary}`}>
                      {daysRemaining}
                    </h1>
                    <span className={`font-bold text-sm sm:text-base italic ${textSecondary}`}>
                      th day
                    </span>
                  </div>
                  <div 
                    className={`px-5 py-1.5 rounded-full border-2 mt-3 cursor-default select-none ${pillBgOutline}`}
                    onClick={(e) => { e.stopPropagation(); if (onDevTap) onDevTap(); }}
                    onPointerDown={(e) => { e.stopPropagation(); if (onDevHoldStart) onDevHoldStart(); }}
                    onPointerUp={(e) => { e.stopPropagation(); if (onDevHoldEnd) onDevHoldEnd(); }}
                    onPointerLeave={(e) => { e.stopPropagation(); if (onDevHoldEnd) onDevHoldEnd(); }}
                  >
                    <span className={`text-[9px] sm:text-[10px] font-bold tracking-[0.2em] uppercase ${pillTextOutline}`}>
                      To reach 2027
                    </span>
                  </div>
                </div>
              </>
            ) : isDec17Card && !hideDoomsdayCardText ? (
              <>
                {/* Top Date Header (matches Diwali / Ayudha Pooja / Vijayadashami Special Card layout) */}
                <div className="pt-6 sm:pt-8 px-8 flex flex-col items-center w-full z-10 relative">
                  <h2 className="text-lg sm:text-xl font-black tracking-widest uppercase text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)]">
                    {dateText}
                  </h2>
                </div>

                {/* Clear center spacer so DOOMSDAY.jpg artwork shows unobstructed */}
                <div className="flex-1" />

                {/* Bottom Special Card layout: "Today" + 15th day + "To reach 2027" */}
                <div className="pb-6 sm:pb-8 flex flex-col items-center justify-center w-full z-10 relative gap-0">
                  <span className="font-bold text-[10px] sm:text-xs tracking-[0.22em] uppercase text-emerald-300 drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)] mb-0.5">
                    Today
                  </span>
                  <div className="flex items-baseline gap-1">
                    <h1 className="text-5xl sm:text-6xl font-black leading-none tracking-tighter text-center text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)]">
                      {daysRemaining}
                    </h1>
                    <span className="font-bold text-sm sm:text-base italic text-emerald-200 drop-shadow-[0_1px_6px_rgba(0,0,0,0.95)]">
                      th day
                    </span>
                  </div>
                  <div
                    className="px-5 py-1.5 rounded-full border-2 mt-3 cursor-default select-none bg-black/90 border-emerald-400/80 text-emerald-300 shadow-[0_0_15px_rgba(16,185,129,0.45)]"
                    onClick={(e) => { e.stopPropagation(); if (onDevTap) onDevTap(); }}
                    onPointerDown={(e) => { e.stopPropagation(); if (onDevHoldStart) onDevHoldStart(); }}
                    onPointerUp={(e) => { e.stopPropagation(); if (onDevHoldEnd) onDevHoldEnd(); }}
                    onPointerLeave={(e) => { e.stopPropagation(); if (onDevHoldEnd) onDevHoldEnd(); }}
                  >
                    <span className="text-[9px] sm:text-[10px] font-bold tracking-[0.2em] uppercase text-emerald-300">
                      To reach 2027
                    </span>
                  </div>
                </div>
              </>
            ) : !hideDoomsdayCardText ? (
              <>
                <div className={`pt-8 sm:pt-10 px-8 flex flex-col items-center w-full z-10 relative ${isDec16Blocked && lokiCrackStage > 0 ? 'z-[60]' : ''}`}>
                  <h2 
                    className={`text-lg sm:text-xl font-black tracking-widest uppercase transition-all duration-700 ${
                      isDec16Blocked && lokiCrackStage > 0 
                        ? 'text-white drop-shadow-[0_0_12px_rgba(52,211,153,0.85)]' 
                        : textPrimary
                    }`}
                  >
                    {dateText}
                  </h2>
                </div>

                <div className={`flex-1 flex flex-col items-center justify-center relative w-full mt-2 ${isDec16Blocked && lokiCrackStage > 0 ? 'z-[60]' : 'z-10'}`}>
                  <div className="w-full flex justify-start pl-8 z-20 mb-[-1rem]">
                    <span 
                      className={`font-bold text-xs sm:text-sm tracking-widest uppercase transition-all duration-700 ${
                        isDec16Blocked && lokiCrackStage > 0 
                          ? 'text-emerald-300 drop-shadow-[0_0_8px_rgba(16,185,129,0.8)]' 
                          : textSecondary
                      }`}
                    >
                      Today
                    </span>
                  </div>
                  
                  <h1 
                    className={`text-[7.5rem] sm:text-[9.5rem] font-black leading-none tracking-tighter text-center select-none transition-all duration-700 ${
                      isDec16Blocked && lokiCrackStage > 0 
                        ? 'text-white drop-shadow-[0_0_35px_rgba(52,211,153,0.9)] text-shadow-[0_0_50px_#10b981]' 
                        : textPrimary
                    }`}
                  >
                    {daysRemaining}
                  </h1>
                  
                  <div className="w-full flex justify-end pr-8 z-20 mt-[-1rem]">
                    <span 
                      className={`font-bold text-lg sm:text-xl italic transition-all duration-700 ${
                        isDec16Blocked && lokiCrackStage > 0 
                          ? 'text-emerald-300 drop-shadow-[0_0_8px_rgba(16,185,129,0.8)]' 
                          : textSecondary
                      }`}
                    >
                      th day
                    </span>
                  </div>
                </div>
                
                <div className={`pb-6 sm:pb-8 flex justify-center w-full relative ${isDec16Blocked && lokiCrackStage > 0 ? 'z-[60]' : 'z-10'}`}>
                  <div 
                    className={`px-6 py-2 rounded-full border-2 cursor-default select-none transition-all duration-700 ${
                      isDec17Card
                        ? 'bg-black/90 border-emerald-400/80 text-emerald-300 shadow-[0_0_15px_rgba(16,185,129,0.45)]'
                        : isDec16Blocked && lokiCrackStage > 0
                        ? 'bg-black/90 border-emerald-400 text-emerald-200 shadow-[0_0_15px_rgba(16,185,129,0.6)]'
                        : pillBgOutline
                    }`}
                    onClick={(e) => { e.stopPropagation(); if (onDevTap) onDevTap(); }}
                    onPointerDown={(e) => { e.stopPropagation(); if (onDevHoldStart) onDevHoldStart(); }}
                    onPointerUp={(e) => { e.stopPropagation(); if (onDevHoldEnd) onDevHoldEnd(); }}
                    onPointerLeave={(e) => { e.stopPropagation(); if (onDevHoldEnd) onDevHoldEnd(); }}
                  >
                    <span className={`text-[10px] sm:text-xs font-bold tracking-[0.2em] uppercase ${
                      isDec17Card ? 'text-emerald-300' : (isDec16Blocked && lokiCrackStage > 0 ? 'text-emerald-300' : pillTextOutline)
                    }`}>
                      To reach 2027
                    </span>
                  </div>
                </div>
              </>
            ) : null}
        </motion.div>
      </motion.div>
    </motion.div>
  );
}
