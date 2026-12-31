import React, { useState, useEffect, useRef } from 'react';
import CalendarPage from './components/CalendarPage';
import DiwaliEvent from './components/DiwaliEvent';
import Onboarding from './components/Onboarding';
import SpeechBubble from './components/SpeechBubble';
import ConfettiBurst from './components/ConfettiBurst';
import BirthdaySecretSurprise from './components/BirthdaySecretSurprise';
import KeyModal from './components/KeyModal';
import LokiTimelinePortal from './components/LokiTimelinePortal';
import LokiLightMasterToolbox from './components/LokiLightMasterToolbox';
import DoomsdayTunnelVFX from './components/DoomsdayTunnelVFX';
import TimeLoopExperience from './components/TimeLoopExperience';
import Dec31FinalEnding from './components/Dec31FinalEnding';
import confetti from 'canvas-confetti';
import { getDaysRemaining, formatDate, addDays, normalizeDate, getDiffDays, getOnboardingTier, isSpecialCardDate, isKeyEligible } from './utils/date';
import { Moon, Sun, Info, X, Copy, Check, Calendar, RotateCcw } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { flushSync } from 'react-dom';

function App() {
  const isSharedDoomsdayEntry = (() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const card = (params.get('card') || '').toLowerCase();
      const dt = params.get('date') || '';
      return card === 'doomsday' || card === 'dec17' || card === 'dec16' || dt === '2026-12-17' || dt === '2026-12-16';
    } catch (_) {
      return false;
    }
  })();

  const isSharedNewYearEntry = (() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const card = (params.get('card') || '').toLowerCase();
      const dt = params.get('date') || '';
      return card === 'newyear' || card === 'new' || card === '2027' || card === 'dec31' || dt === '2027-01-01' || dt === '2026-12-31';
    } catch (_) {
      return false;
    }
  })();

  const DEC_31_2026_TIME = new Date(2026, 11, 31).getTime();
  const isDec31DoorUnlocked = () => {
    try {
      return localStorage.getItem('dec31DoorUnlocked_2026') === 'true';
    } catch {
      return false;
    }
  };
  const clampToDec31IfLocked = (dateObj, isDev = false) => {
    if (isDev) return dateObj;
    if (!isDec31DoorUnlocked() && dateObj.getTime() > DEC_31_2026_TIME) {
      return new Date(2026, 11, 31);
    }
    return dateObj;
  };

  const [actualToday, setActualToday] = useState(() => normalizeDate(new Date()));
  const [calendarDate, setCalendarDate] = useState(() => {
    const isDone = localStorage.getItem('onboardingDone');
    const isDev = localStorage.getItem('isDevMode') === 'true';
    const devStored = localStorage.getItem('devOverrideDate');
    const stored = localStorage.getItem('lastTornDate');
    const today = normalizeDate(new Date());
    const dec17Time = new Date(2026, 11, 17).getTime();
    const doomsdayDone = !isDev && localStorage.getItem('doomsdayEventDone_2026') === 'true';

    // Shared ?card=doomsday always starts on Dec 16 for anyone who hasn't completed the full flow yet
    if (isSharedDoomsdayEntry && !doomsdayDone && (isDev || today.getTime() >= dec17Time)) {
      return new Date(2026, 11, 16);
    }
    // Shared ?card=newyear always starts on Dec 31 for anyone who hasn't unlocked the Golden Door yet
    if (isSharedNewYearEntry && !isDec31DoorUnlocked() && !isDev) {
      return new Date(2026, 11, 31);
    }
    if (isDev && devStored) {
      return normalizeDate(new Date(parseInt(devStored, 10)));
    }
    if ((isDone || doomsdayDone) && stored && !isDev) {
      const parsed = normalizeDate(new Date(parseInt(stored, 10)));
      if (doomsdayDone && parsed.getTime() < dec17Time) {
        return new Date(2026, 11, 17);
      }
      return clampToDec31IfLocked(parsed, false);
    }
    if (doomsdayDone && !isDev) {
      return clampToDec31IfLocked(new Date(2026, 11, 17), false);
    }
    return clampToDec31IfLocked(today, isDev);
  });

  const [hasGandhiKey, setHasGandhiKey] = useState(() => localStorage.getItem('hasGandhiKey') === 'true');
  const [showKeyModal, setShowKeyModal] = useState(false);
  const [isWaitingForKey, setIsWaitingForKey] = useState(false);
  const [hasFirstTearAfterOnboarding, setHasFirstTearAfterOnboarding] = useState(() => {
    return localStorage.getItem('hasFirstTearAfterOnboarding') === 'true';
  });
  const [starVisible, setStarVisible] = useState(() => {
    const isDone = localStorage.getItem('onboardingDone') === 'true';
    const hasTorn = localStorage.getItem('hasFirstTearAfterOnboarding') === 'true';
    const hasKey = localStorage.getItem('hasGandhiKey') === 'true';
    return isDone && hasTorn && !hasKey && isKeyEligible();
  });
  const [shouldAnimateStarFlight, setShouldAnimateStarFlight] = useState(false);
  const [finalHintStep, setFinalHintStep] = useState('none');
  // When an onboarding user completes the tutorial and intro steps (Info + Theme tooltip),
  // wait 2 seconds before unlocking special event cards (Ayudha Pooja, Birthday, Diwali, Gandhi)
  const [isSpecialEventsUnlocked, setIsSpecialEventsUnlocked] = useState(() => {
    return localStorage.getItem('onboardingDone') === 'true';
  });
  const [refillingPages, setRefillingPages] = useState([]);

  const [tutorialTears, setTutorialTears] = useState(0);
  const [lastTap, setLastTap] = useState(0);
  const [touchStartPos, setTouchStartPos] = useState(null);
  const [resetCount, setResetCount] = useState(0);
  const [isDarkMode, setIsDarkMode] = useState(() => {
    const stored = localStorage.getItem('isDarkMode');
    return stored !== null ? stored === 'true' : true;
  });
  const [showInfo, setShowInfo] = useState(false);
  const [copied, setCopied] = useState(false);
  const [globalLang, setGlobalLang] = useState(() => localStorage.getItem('globalLang') || 'tanglish');
  const [isShortScreen, setIsShortScreen] = useState(typeof window !== 'undefined' && window.innerHeight < 550);

  useEffect(() => {
    localStorage.setItem('isDarkMode', isDarkMode);
  }, [isDarkMode]);

  useEffect(() => {
    const handleResize = () => setIsShortScreen(window.innerHeight < 550);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy text: ', err);
    }
  };

  const handleInfoClick = (e) => {
    setShowInfo(true);
    if (finalHintStep === 'info') {
      setFinalHintStep('theme');
    }
  };

  // Shared Card View detection from URL query params (e.g. ?card=birthday or ?date=2026-10-14)
  const [sharedCardData, setSharedCardData] = useState(() => {
    if (typeof window === 'undefined') return null;
    try {
      const params = new URLSearchParams(window.location.search);
      const cardParam = (params.get('card') || '').toLowerCase();
      const dateParam = params.get('date');

      let target = null;
      let cardType = null;

      if (cardParam === 'birthday' || cardParam === 'oct14' || cardParam === 'bday') {
        target = new Date(2026, 9, 14); // Oct 14
        cardType = 'birthday';
      } else if (cardParam === 'gandhi' || cardParam === 'oct2') {
        target = new Date(2026, 9, 2); // Oct 2
        cardType = 'gandhi';
      } else if (cardParam === 'ayudhapooja' || cardParam === 'ayudha' || cardParam === 'oct19' || cardParam === 'pooja') {
        target = new Date(2026, 9, 19); // Oct 19
        cardType = 'ayudhapooja';
      } else if (cardParam === 'vijayadashami' || cardParam === 'vijaya' || cardParam === 'oct20' || cardParam === 'dashami') {
        target = new Date(2026, 9, 20); // Oct 20
        cardType = 'vijayadashami';
      } else if (cardParam === 'diwali' || cardParam === 'nov8') {
        target = new Date(2026, 10, 8); // Nov 8
        cardType = 'diwali';
      } else if (cardParam === 'christmas' || cardParam === 'xmas' || cardParam === 'dec25') {
        target = new Date(2026, 11, 25); // Dec 25
        cardType = 'christmas';
      } else if (dateParam) {
        const parts = dateParam.split('-');
        if (parts.length === 3) {
          target = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
          if (target.getMonth() === 9 && target.getDate() === 14) cardType = 'birthday';
          else if (target.getMonth() === 9 && target.getDate() === 2) cardType = 'gandhi';
          else if (target.getMonth() === 9 && target.getDate() === 19) cardType = 'ayudhapooja';
          else if (target.getMonth() === 9 && target.getDate() === 20) cardType = 'vijayadashami';
          else if (target.getMonth() === 10 && target.getDate() === 8) cardType = 'diwali';
          else if (target.getMonth() === 11 && target.getDate() === 25) cardType = 'christmas';
        }
      }

      const isDev = localStorage.getItem('isDevMode') === 'true';
      const now = new Date();
      now.setHours(23, 59, 59, 999); // Allow viewing shared cards once the festival date has arrived

      if (target && cardType) {
        target.setHours(0, 0, 0, 0);

        // Security check: Block future festival cards from URL params in production!
        // Future cards can ONLY be previewed if Developer Mode is explicitly enabled.
        // EXCEPTION: Allow Diwali card preview in Dev Mode / testing as date is very close!
        if (!isDev && cardType !== 'diwali' && target > now) {
          console.warn(`Future card "${cardType}" (${target.toDateString()}) is locked until its release date.`);
          return null;
        }

        return { date: target, type: cardType };
      }
    } catch (e) {
      console.warn('Error parsing shared card query:', e);
    }
    return null;
  });

  const isSharedCardView = !!sharedCardData;

  const [shareToastText, setShareToastText] = useState("");
  const [showShareToast, setShowShareToast] = useState(false);

  const handleShareSpecialCard = async (type = 'birthday', customDate = null) => {
    let shareUrl = window.location.origin;
    let title = "Countdown 2027";
    let text = "Check out this special card on Countdown 2027!";

    const targetDate = customDate || calendarDate;

    if (type === 'birthday' || (targetDate.getMonth() === 9 && targetDate.getDate() === 14)) {
      shareUrl += '/?card=birthday';
      title = "Sughanthan's Birthday - Countdown 2027 🎂";
      text = globalLang === 'english'
        ? "Hey! Today is Sughanthan's Birthday! Drop your wish in Countdown 2027: "
        : "Hey! Innaiku Sughanthan Birthday! Countdown 2027-la unga wish-a drop pannunga: ";
    } else if (type === 'gandhi' || (targetDate.getMonth() === 9 && targetDate.getDate() === 2)) {
      shareUrl += '/?card=gandhi';
      title = "Happy Gandhi Jayanti - Countdown 2027 👓";
      text = "Happy Gandhi Jayanti on Countdown 2027: ";
    } else if (type === 'ayudhapooja' || (targetDate.getMonth() === 9 && targetDate.getDate() === 19)) {
      shareUrl += '/?card=ayudhapooja';
      title = "Happy Ayudha Pooja - Countdown 2027 🌸";
      text = globalLang === 'english'
        ? "Wishing you and your family a very Happy Ayudha Pooja & Saraswathi Pooja on Countdown 2027: "
        : "Ungalukkum ungal kudumbathirkum iniya Ayudha Pooja & Saraswathi Pooja nalvazhthukkal on Countdown 2027: ";
    } else if (type === 'vijayadashami' || (targetDate.getMonth() === 9 && targetDate.getDate() === 20)) {
      shareUrl += '/?card=vijayadashami';
      title = "Happy Vijayadashami - Countdown 2027 🏹";
      text = globalLang === 'english'
        ? "Wishing you and your family a very Happy Vijayadashami on Countdown 2027: "
        : "Ungalukkum ungal kudumbathirkum iniya Vijayadashami nalvazhthukkal on Countdown 2027: ";
    } else if (type === 'diwali' || (targetDate.getMonth() === 10 && targetDate.getDate() === 8)) {
      shareUrl += '/?card=diwali';
      title = "Happy Diwali - Countdown 2027 🪔";
      text = "Happy Diwali on Countdown 2027: ";
    } else if (type === 'doomsday' || (targetDate.getMonth() === 11 && targetDate.getDate() === 17)) {
      shareUrl += '/?card=doomsday';
      title = "Avengers: Doomsday — Dec 17 (Countdown 2027)";
      text = "Tap Dec 16 3 times to unlock Avengers: Doomsday on Countdown 2027: ";
    } else if (type === 'christmas' || (targetDate.getMonth() === 11 && targetDate.getDate() === 25)) {
      shareUrl += '/?card=christmas';
      title = "Merry Christmas — Countdown 2027";
      text = "Wishing you a joyful Merry Christmas on Countdown 2027: ";
    } else if (type === 'newyear' || (targetDate.getMonth() === 11 && targetDate.getDate() === 31) || (targetDate.getFullYear() === 2027 && targetDate.getMonth() === 0 && targetDate.getDate() === 1)) {
      shareUrl += '/?card=newyear';
      title = "Happy New Year 2027 — Countdown 2027";
      text = "Swipe Dec 31 to unlock Happy New Year 2027: ";
    } else {
      shareUrl += `/?date=${targetDate.getFullYear()}-${String(targetDate.getMonth() + 1).padStart(2, '0')}-${String(targetDate.getDate()).padStart(2, '0')}`;
    }

    // Share ONLY the link directly without extra wish text
    if (navigator.share) {
      try {
        await navigator.share({ url: shareUrl });
        return;
      } catch (err) {
        if (err.name !== 'AbortError') {
          console.warn('Share error:', err);
        }
      }
    }

    // Fallback: Copy link
    try {
      await navigator.clipboard.writeText(shareUrl);
      setShareToastText(globalLang === 'english' ? "Special Card link copied! 📋" : "Special Card link copy aagiduchi! 📋");
      setShowShareToast(true);
      setTimeout(() => setShowShareToast(false), 2500);
    } catch (err) {
      console.error('Failed to copy: ', err);
    }
  };

  const handleStartCountdown = () => {
    const currentSharedType = sharedCardData?.type;
    const currentSharedDate = sharedCardData?.date;

    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('card');
      url.searchParams.delete('date');
      window.history.replaceState({}, '', url.pathname);
    } catch (e) {
      console.warn('URL cleanup error:', e);
    }

    const isDone = localStorage.getItem('onboardingDone') === 'true';

    if (!isDone) {
      // NEW USER: Strictly go through Onboarding Tutorial first!
      // NEVER reveal Diwali or any special cards during onboarding swipe!
      // Reset Diwali states completely so nothing leaks into the onboarding swipe cards
      setDiwaliPhase(0);
      setDiwaliRevealed(false);
      setShowDiwaliEvent(false);
      // Only keep the pending date in memory AND persist across unexpected browser refreshes
      if (currentSharedDate) {
        setPendingSharedDate(currentSharedDate);
        try {
          localStorage.setItem('pendingSharedDate_time', currentSharedDate.getTime().toString());
          if (currentSharedType) localStorage.setItem('pendingSharedType', currentSharedType);
        } catch (_) {}
      }
      setTutorialState(0);
    } else {
      // EXISTING USER (Onboarding already completed):
      // Navigate directly into the calendar with smooth continuation
      if (currentSharedDate) {
        setCalendarDate(currentSharedDate);
        if (currentSharedType === 'diwali') {
          localStorage.setItem('diwaliEventDone_2026', 'true');
          setDiwaliRevealed(true);
          setDiwaliPhase(2);
          setShowDiwaliEvent(false);
          setIsDarkMode(true);
          localStorage.setItem('isDarkMode', 'true');
        } else if (currentSharedType === 'ayudhapooja') {
          localStorage.setItem('ayudhaPoojaEventDone_2026', 'true');
        } else if (currentSharedType === 'vijayadashami') {
          localStorage.setItem('vijayadashamiEventDone_2026', 'true');
        }
      }
      setTutorialState(-1);
    }

    setSharedCardData(null);
  };

  // Saved shared card date for new user completing onboarding (persisted across accidental refreshes)
  const [pendingSharedDate, setPendingSharedDate] = useState(() => {
    try {
      const isDone = localStorage.getItem('onboardingDone') === 'true';
      if (!isDone) {
        const storedTime = localStorage.getItem('pendingSharedDate_time');
        if (storedTime) return new Date(parseInt(storedTime, 10));
      }
    } catch (_) {}
    return null;
  });

  // Tutorial State: -1 (Done), 0 (Onboarding), 1 (Learn), 2 (Tearing), 3 (Double Tap), 4 (Epilogue)
  const [tutorialState, setTutorialState] = useState(() => {
    if (isSharedDoomsdayEntry || isSharedNewYearEntry) return -1;
    if (localStorage.getItem('onboardingDone')) return -1;
    return 0; // Both full and skip tiers start at 0 so user selects their language first
  });
  
  const [bubbleText, setBubbleText] = useState("");
  const [showBubble, setShowBubble] = useState(false);
  const [bubbleAction, setBubbleAction] = useState(null);
  const [bubbleBtnText, setBubbleBtnText] = useState(null);
  const [bubblePosition, setBubblePosition] = useState('bottom');
  const [epilogueStep, setEpilogueStep] = useState(0);
  const [isRevealing, setIsRevealing] = useState(false);
  const [hasDiscovered, setHasDiscovered] = useState(() => localStorage.getItem('hasDiscoveredTranslate') === 'true');

  const [isDevMode, setIsDevMode] = useState(() => localStorage.getItem('isDevMode') === 'true');
  const [showDiwaliEvent, setShowDiwaliEvent] = useState(false);
  const [diwaliPhase, setDiwaliPhase] = useState(0);
  const [lokiCrackStage, setLokiCrackStage] = useState(0); // 0 = normal, 1 = first crack, 2 = deep branching, 3 = full cosmos breach
  const [doomsdayMediaPhase, setDoomsdayMediaPhase] = useState('idle'); // 'idle' | 'video' | 'audioOnly'
  const [dec17EntranceActive, setDec17EntranceActive] = useState(false);
  const [postShatterGlitchStage, setPostShatterGlitchStage] = useState(0);
  const [doomsdaySeqPhase, setDoomsdaySeqPhase] = useState('idle'); // 'idle' | 'tunnel' | 'tunnelExplode' | 'adCycle' | 'doomsdayRevealData' | 'flashFinale'
  const [doomsdayAdIndex, setDoomsdayAdIndex] = useState(0); // 0..4 for AD1..AD5
  const [doomsdayRunId, setDoomsdayRunId] = useState(0);
  const [isDoomsdaySeqRunning, setIsDoomsdaySeqRunning] = useState(false);
  const [isDoomsdayPaused, setIsDoomsdayPaused] = useState(false);
  const doomsdayShatterTriggeredRef = useRef(false);
  const [doomsdayNeedsUnmute, setDoomsdayNeedsUnmute] = useState(false);
  const doomsdayVideoRef = useRef(null);
  const doomsdayPrimedRef = useRef(false);
  const doomsdayPhaseRef = useRef('idle');
  doomsdayPhaseRef.current = doomsdayMediaPhase;

  // Single Master Light Toolbox State (Shortcut: Shift + T)
  const [showLightToolbox, setShowLightToolbox] = useState(false);
  
  // Checked beams: Beams that are marked "OK / Approved". Persists even when toolbox closes!
  const [checkedBeams, setCheckedBeams] = useState(() => {
    try {
      const saved = localStorage.getItem('loki_checked_beams');
      return saved ? JSON.parse(saved) : [4, 6, 102, 7, 9, 10, 11, 12, 8, 1, 2];
    } catch (_) {
      return [4, 6, 102, 7, 9, 10, 11, 12, 8, 1, 2];
    }
  });

  // Active Preview Beams: Which lights are currently turned ON/OFF to test visibility/angles
  const [activePreviewBeams, setActivePreviewBeams] = useState(() => [4, 6, 102, 7, 9, 10, 11, 12, 8, 1, 2]);
  
  // Checked preview mode: When true, forces preview of all lights on screen without needing tap sequence
  const [isPreviewAllMode, setIsPreviewAllMode] = useState(false);

  // Dynamic angle and spread transforms per beam
  const [beamTransforms, setBeamTransforms] = useState(() => {
    try {
      const saved = localStorage.getItem('loki_beam_transforms');
      return saved ? JSON.parse(saved) : {
        "1": { "angle": 12, "scaleX": 1 },
        "2": { "angle": -18, "scaleX": 1 },
        "3": { "angle": -50, "scaleX": 1 },
        "5": { "angle": 35, "scaleX": 1 },
        "6": { "angle": 20, "scaleX": 1 },
        "7": { "angle": -2, "scaleX": 1 },
        "8": { "angle": 2, "scaleX": 1 },
        "9": { "angle": -5, "scaleX": 1 },
        "10": { "angle": -7, "scaleX": 1 },
        "11": { "angle": 0, "scaleX": 1 },
        "12": { "angle": -37, "scaleX": 1 },
        "101": { "angle": -50, "scaleX": 1 }
      };
    } catch (_) {
      return {
        "1": { "angle": 12, "scaleX": 1 },
        "2": { "angle": -18, "scaleX": 1 },
        "3": { "angle": -50, "scaleX": 1 },
        "5": { "angle": 35, "scaleX": 1 },
        "6": { "angle": 20, "scaleX": 1 },
        "7": { "angle": -2, "scaleX": 1 },
        "8": { "angle": 2, "scaleX": 1 },
        "9": { "angle": -5, "scaleX": 1 },
        "10": { "angle": -7, "scaleX": 1 },
        "11": { "angle": 0, "scaleX": 1 },
        "12": { "angle": -37, "scaleX": 1 },
        "101": { "angle": -50, "scaleX": 1 }
      };
    }
  });

  // Center Circle Radius (Default 160px from user locked data)
  const [circleRadius, setCircleRadius] = useState(() => {
    try {
      const saved = localStorage.getItem('loki_circle_radius');
      return saved ? parseInt(saved, 10) : 160;
    } catch (_) {
      return 160;
    }
  });

  const handleToggleCheckBeam = (beamId) => {
    setCheckedBeams(prev => {
      const next = prev.includes(beamId) ? prev.filter(id => id !== beamId) : [...prev, beamId];
      localStorage.setItem('loki_checked_beams', JSON.stringify(next));
      return next;
    });
  };

  const handleTogglePreviewBeam = (beamId) => {
    setActivePreviewBeams(prev => {
      return prev.includes(beamId) ? prev.filter(id => id !== beamId) : [...prev, beamId];
    });
  };

  const handleAllPreviewOn = () => {
    setActivePreviewBeams([1, 2, 3, 4, 5, 6, 101, 102, 7, 8, 9, 10, 11, 12]);
  };

  const handleAllPreviewOff = () => {
    setActivePreviewBeams([]);
  };

  const handleUpdateBeamTransform = (beamId, changes) => {
    setBeamTransforms(prev => {
      const next = {
        ...prev,
        [beamId]: {
          ...(prev[beamId] || { angle: 0, scaleX: 1 }),
          ...changes
        }
      };
      localStorage.setItem('loki_beam_transforms', JSON.stringify(next));
      return next;
    });
  };

  const handleResetBeamTransform = (beamId) => {
    setBeamTransforms(prev => {
      const next = { ...prev };
      delete next[beamId];
      localStorage.setItem('loki_beam_transforms', JSON.stringify(next));
      return next;
    });
  };

  const handleChangeCircleRadius = (val) => {
    setCircleRadius(val);
    localStorage.setItem('loki_circle_radius', val.toString());
  };

  // Lock configuration: Locks checked lights, angles, and circle radius into normal flow
  const handleLockConfiguration = () => {
    // Only checked beams are allowed to remain!
    const activeCheckedOnly = checkedBeams || [];
    localStorage.setItem('loki_checked_beams', JSON.stringify(activeCheckedOnly));
    localStorage.setItem('loki_beam_transforms', JSON.stringify(beamTransforms));
    localStorage.setItem('loki_circle_radius', circleRadius.toString());

    // Filter activePreviewBeams to only checked beams so unselected beams instantly disappear
    setActivePreviewBeams(activeCheckedOnly);
    setCheckedBeams(activeCheckedOnly);
  };

  // Keyboard shortcut Shift + T to toggle single master toolbox
  // When toolbox opens: directly go to the moment right before shatter (vedikurathuku munnadi moment)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.shiftKey && (e.key === 'N' || e.key === 'n')) {
        e.preventDefault();
        setShowNewYearToolbox((prev) => !prev);
      }
      if (e.shiftKey && (e.key === 'K' || e.key === 'k')) {
        e.preventDefault();
        setShowKeyTunerMode((prev) => {
          const next = !prev;
          if (next) setShowDec31Ending(true);
          return next;
        });
      }
      if (e.shiftKey && (e.key === 'T' || e.key === 't')) {
        e.preventDefault();
        setShowLightToolbox(prev => {
          const willOpen = !prev;
          if (willOpen) {
            // Freeze right before explosion!
            setIsDarkMode(true);
            setLokiCrackStage(4);
            setIsPreviewAllMode(true);
            // Default all lights to ON for instant visibility
            setActivePreviewBeams([1, 2, 3, 4, 5, 6, 101, 102, 7, 8, 9, 10, 11, 12]);
          } else {
            setIsPreviewAllMode(false);
          }
          return willOpen;
        });
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Ensure Loki crack stage is strictly 0 whenever we are NOT on Dec 16 (or if dev mode is off)
  // Loki Multiverse easter egg is only active when Dec 17+ has arrived (or in devMode for testing)
  const todayReal = normalizeDate(new Date());
  const dec17Release = new Date(2026, 11, 17);
  const dec18Release = new Date(2026, 11, 18);
  const isDec17OrLater = todayReal.getTime() >= dec17Release.getTime();
  const isDec18OrLater = todayReal.getTime() >= dec18Release.getTime();
  const isDec16Card = (isDevMode || isDec17OrLater || isSharedDoomsdayEntry) && calendarDate.getFullYear() === 2026 && calendarDate.getMonth() === 11 && calendarDate.getDate() === 16;
  const isDec31Card = calendarDate.getFullYear() === 2026 && calendarDate.getMonth() === 11 && calendarDate.getDate() === 31;
  const isDec31TimeLoopCard = isDec31Card && (isDevMode || hasGandhiKey);
  const [showTimeLoop, setShowTimeLoop] = useState(false);
  const [showDec31Ending, setShowDec31Ending] = useState(false);
  const [showKeyTunerMode, setShowKeyTunerMode] = useState(false);
  const [dec31TornAway, setDec31TornAway] = useState(false);
  const [showNewYearToolbox, setShowNewYearToolbox] = useState(false);
  const [timeLoopInitialStage, setTimeLoopInitialStage] = useState('rewind'); // 'rewind' | 'galaxy'
  const [timeLoopJumpNonce, setTimeLoopJumpNonce] = useState(0);
  const [timeLoopDevPlanet, setTimeLoopDevPlanet] = useState(null); // null | { idx: 0..5, nonce }
  // True ONLY if the user ACTUALLY unlocked the Golden Door (using the key if they have it!) in a previous session.
  // Refreshing BEFORE unlocking the door ALWAYS returns to Dec 31 so they must unlock the door first!
  const [alreadyCompletedOnLoad] = useState(() => {
    try {
      const isDev = localStorage.getItem('isDevMode') === 'true';
      if (isDev) return false;
      return localStorage.getItem('dec31DoorUnlocked_2026') === 'true';
    } catch {
      return false;
    }
  });
  const isDec31FinishedNormal = !isDevMode && alreadyCompletedOnLoad;
  const forceDec16Dark = isDec16Card || doomsdayMediaPhase === 'video';
  const effectiveDarkMode = isSharedCardView 
    ? (sharedCardData?.type === 'diwali' ? isDarkMode : false) 
    : (forceDec16Dark ? true : isDarkMode);

  // Automatically switch everyone's device to Dark Mode once Dec 17 arrives (or during Dec 16 / Doomsday video)
  // Once the Dec 17 card arrives and video ends, users can freely toggle Dark/Light mode again.
  useEffect(() => {
    const needsAutoDarkOnArrival = isDec17OrLater && localStorage.getItem('dec17AutoDarkDone_2026') !== 'true';
    if (needsAutoDarkOnArrival || isDec16Card || doomsdayMediaPhase === 'video') {
      if (isDec17OrLater) {
        localStorage.setItem('dec17AutoDarkDone_2026', 'true');
      }
      if (!isDarkMode) {
        setIsDarkMode(true);
        localStorage.setItem('isDarkMode', 'true');
      }
    }
  }, [isDec17OrLater, isDec16Card, doomsdayMediaPhase, isDarkMode]);

  // Clear Dec 17 slow-motion zoom-in entrance flag after the card settles in center
  useEffect(() => {
    if (!dec17EntranceActive) return;
    const t = setTimeout(() => setDec17EntranceActive(false), 3000);
    return () => clearTimeout(t);
  }, [dec17EntranceActive]);

  // After 66s video cut, keep audio playing for 1.6s, then smoothly fade out and stop
  useEffect(() => {
    if (doomsdayMediaPhase !== 'audioOnly') return;
    const vid = doomsdayVideoRef.current;
    if (!vid) return;

    let fadeInterval = null;
    const holdTimer = setTimeout(() => {
      let step = 0;
      const totalSteps = 24; // 1.2s smooth fade out
      fadeInterval = setInterval(() => {
        step += 1;
        const nextVol = Math.max(0, 1 - step / totalSteps);
        try {
          vid.volume = nextVol;
        } catch (_) {}
        if (step >= totalSteps) {
          clearInterval(fadeInterval);
          fadeInterval = null;
          vid.pause();
          try {
            vid.volume = 1;
          } catch (_) {}
          doomsdayPhaseRef.current = 'idle';
          setDoomsdayMediaPhase('idle');
          setDoomsdayNeedsUnmute(false);
        }
      }, 50);
    }, 1600);

    return () => {
      clearTimeout(holdTimer);
      if (fadeInterval) clearInterval(fadeInterval);
    };
  }, [doomsdayMediaPhase]);
  const dec17EntranceTimerRef = useRef(null);
  const doomVoiceAudioRef = useRef(null);
  const dec16TapAudiosRef = useRef([]);
  const dec16AudioCtxRef = useRef(null);
  const laserBeamBufferRef = useRef(null);
  const laserBeamTimersRef = useRef([]);
  const dec16ShatterTimerRef = useRef(null);

  // Preload Tap 1..3 + decode Laser single beam sound into Web Audio buffer when on Dec 16
  useEffect(() => {
    if (!isDec16Card) return;
    if (dec16TapAudiosRef.current.length === 0) {
      dec16TapAudiosRef.current = [
        '/Doomsday/Tap 1.mp3',
        '/Doomsday/Tap 2.mp3',
        '/Doomsday/Tap 3.mp3',
      ].map((src) => {
        const a = new Audio(encodeURI(src));
        a.preload = 'auto';
        return a;
      });
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) {
      if (!dec16AudioCtxRef.current) {
        dec16AudioCtxRef.current = new AudioCtx();
      }
      if (!laserBeamBufferRef.current) {
        fetch(encodeURI('/Doomsday/Laser single beam sound.mp3'))
          .then((res) => res.arrayBuffer())
          .then((buf) => dec16AudioCtxRef.current.decodeAudioData(buf))
          .then((decoded) => {
            laserBeamBufferRef.current = decoded;
          })
          .catch(() => {});
      }
    }
  }, [isDec16Card]);

  const playDec16TapAudio = (tapNumber) => {
    try {
      const list = dec16TapAudiosRef.current;
      const src = `/Doomsday/Tap ${tapNumber}.mp3`;
      const audio = list[tapNumber - 1] || new Audio(encodeURI(src));
      audio.currentTime = 0;
      audio.volume = 1;
      audio.play().catch(() => {});
    } catch (_) {}
  };

  const playRandomPitchLaserBeam = (volume = 0.85, basePitch = 1.0) => {
    try {
      const ctx = dec16AudioCtxRef.current;
      const buffer = laserBeamBufferRef.current;
      if (ctx && buffer) {
        if (ctx.state === 'suspended') ctx.resume().catch(() => {});
        const source = ctx.createBufferSource();
        const gain = ctx.createGain();
        source.buffer = buffer;
        // Slight random pitch shift (+/- 16%) around basePitch for each beam
        const jitter = (Math.random() - 0.5) * 0.32;
        source.playbackRate.value = Math.max(0.75, Math.min(1.4, basePitch + jitter));
        gain.gain.value = volume;
        source.connect(gain);
        gain.connect(ctx.destination);
        source.start(0);
        return;
      }
      // Fallback HTMLAudio if Web Audio buffer is still decoding
      const fallback = new Audio(encodeURI('/Doomsday/Laser single beam sound.mp3'));
      fallback.volume = volume;
      fallback.playbackRate = Math.max(0.75, Math.min(1.4, basePitch + (Math.random() - 0.5) * 0.3));
      fallback.play().catch(() => {});
    } catch (_) {}
  };

  const clearLaserBeamTimers = () => {
    laserBeamTimersRef.current.forEach(clearTimeout);
    laserBeamTimersRef.current = [];
  };

  const playDoomVoice = () => {
    try {
      if (!doomVoiceAudioRef.current) {
        doomVoiceAudioRef.current = new Audio(encodeURI('/Doomsday/Dooms Voice.mp3'));
        doomVoiceAudioRef.current.preload = 'auto';
        doomVoiceAudioRef.current.loop = false;
      }
      const audio = doomVoiceAudioRef.current;
      audio.volume = 1;
      audio.currentTime = 0;
      audio.play().catch(() => {});
    } catch (_) {}
  };

  const fadeOutDoomVoice = () => {
    const audio = doomVoiceAudioRef.current;
    if (!audio || audio.paused) return;
    let step = 0;
    const steps = 16;
    const fade = setInterval(() => {
      step += 1;
      try {
        audio.volume = Math.max(0, 1 - step / steps);
      } catch (_) {}
      if (step >= steps) {
        clearInterval(fade);
        audio.pause();
        audio.currentTime = 0;
        try { audio.volume = 1; } catch (_) {}
      }
    }, 50);
  };

  // Toggle Pause/Play cleanly once the tunnel starts playing (ignore Dec 16 taps / 3s initial blackout)
  const toggleDoomsdaySequencePlayPause = () => {
    if (!isDoomsdaySeqRunning) return;
    if (doomsdaySeqPhase !== 'tunnel' && doomsdaySeqPhase !== 'tunnelExplode' && doomsdaySeqPhase !== 'adCycle') return;
    const audio = doomVoiceAudioRef.current;
    if (!audio) return;
    if (audio.paused) {
      audio.play().then(() => setIsDoomsdayPaused(false)).catch(() => {});
    } else {
      audio.pause();
      setIsDoomsdayPaused(true);
    }
  };

  // Trigger Doomsday sequence run ID once when Dec 16 shatters (stage 5)
  useEffect(() => {
    if (isDec16Card && lokiCrackStage === 5 && !doomsdayShatterTriggeredRef.current) {
      doomsdayShatterTriggeredRef.current = true;
      setIsDoomsdaySeqRunning(true);
      setIsDoomsdayPaused(false);
      setDoomsdayRunId(id => id + 1);
    } else if (isDec16Card && lokiCrackStage === 0) {
      doomsdayShatterTriggeredRef.current = false;
    }
  }, [isDec16Card, lokiCrackStage]);

  // Run full Doomsday timeline driven by audio.currentTime so Pause/Play freezes and resumes cleanly at exact timestamps!
  useEffect(() => {
    if (doomsdayRunId === 0) return;
    let enteredTunnel = false;
    let explodedAt45 = false;
    let enteredAdCycle = false;
    let revealedFinalDoomsday = false;
    let finishedFinale = false;
    const adStartTime = 46.7;
    let finaleTimer = null;
    let pollTimer = null;

    const markDoomsdayCompleted = () => {
      try {
        if (localStorage.getItem('isDevMode') === 'true') return;
        localStorage.setItem('doomsdayEventDone_2026', 'true');
        const dec17Ms = new Date(2026, 11, 17).getTime();
        const prevTorn = parseInt(localStorage.getItem('lastTornDate') || '0', 10);
        if (!prevTorn || isNaN(prevTorn) || prevTorn < dec17Ms) {
          localStorage.setItem('lastTornDate', dec17Ms.toString());
        }
      } catch (_) {}
    };

    const syncTimeline = () => {
      const audio = doomVoiceAudioRef.current;
      if (!audio) return;
      const t = audio.currentTime || 0;

      if (!enteredTunnel && t >= 3.0) {
        enteredTunnel = true;
        setDoomsdaySeqPhase('tunnel');
      }

      if (!explodedAt45 && t >= 45.0) {
        explodedAt45 = true;
        setDoomsdaySeqPhase('tunnelExplode');
      }

      if (explodedAt45 && !enteredAdCycle && t >= adStartTime) {
        enteredAdCycle = true;
        setDoomsdayAdIndex(0);
        setCalendarDate(new Date(2026, 11, 17));
        setLokiCrackStage(0);
        setDoomsdaySeqPhase('adCycle');
      }

      if (enteredAdCycle && !revealedFinalDoomsday) {
        const dur = audio.duration && isFinite(audio.duration) ? audio.duration : 120;
        const revealAt = Math.max(adStartTime + 5, dur - 2.0);
        if (t >= revealAt) {
          revealedFinalDoomsday = true;
          finishedFinale = true;
          setDoomsdaySeqPhase('flashFinale');
          finaleTimer = setTimeout(() => {
            setDoomsdaySeqPhase('idle');
            setIsDoomsdaySeqRunning(false);
            setIsDoomsdayPaused(false);
            markDoomsdayCompleted();
          }, 550);
        } else {
          const span = Math.max(1, revealAt - adStartTime);
          const progress = Math.max(0, Math.min(0.999, (t - adStartTime) / span));
          const nextIdx = Math.min(4, Math.floor(progress * 5)); // 0=AD1..4=AD5
          setDoomsdayAdIndex(prev => (prev !== nextIdx ? nextIdx : prev));
        }
      }
    };

    const startTimer = setTimeout(() => {
      playDoomVoice();
      const audio = doomVoiceAudioRef.current;
      if (audio) {
        audio.ontimeupdate = syncTimeline;
        audio.onended = () => {
          setIsDoomsdaySeqRunning(false);
          setIsDoomsdayPaused(false);
          if (finishedFinale) {
            markDoomsdayCompleted();
            return;
          }
          finishedFinale = true;
          setDoomsdaySeqPhase('flashFinale');
          finaleTimer = setTimeout(() => {
            setDoomsdaySeqPhase('idle');
            markDoomsdayCompleted();
          }, 550);
        };
      }
      pollTimer = setInterval(syncTimeline, 150);
    }, 850);

    return () => {
      clearTimeout(startTimer);
      if (pollTimer) clearInterval(pollTimer);
      if (finaleTimer) clearTimeout(finaleTimer);
    };
  }, [doomsdayRunId]);

  // Fade out Dr. Doom voice cleanly if user swipes past Dec 17
  useEffect(() => {
    const isOnDec17 = calendarDate.getFullYear() === 2026 && calendarDate.getMonth() === 11 && calendarDate.getDate() === 17;
    if (!isDec16Card && !isOnDec17) {
      fadeOutDoomVoice();
    }
  }, [calendarDate, isDec16Card]);
  
  // Diwali Frame states
  const [diwaliRevealed, setDiwaliRevealed] = useState(() => localStorage.getItem('diwaliEventDone_2026') === 'true');
  const [sharedCtaReady, setSharedCtaReady] = useState(false);

  // Sync Start Countdown button, tooltip, and beacon for festival cards
  useEffect(() => {
    if (isSharedCardView) {
      if (sharedCardData?.type === 'diwali') {
        // Controlled dynamically by 5 Outs burst callback via onCtaReady
        setSharedCtaReady(false);
      } else if (sharedCardData?.type === 'ayudhapooja' || sharedCardData?.type === 'vijayadashami' || sharedCardData?.type === 'christmas') {
        // Show CTA button smoothly after intro sequence finishes!
        setSharedCtaReady(false);
      } else {
        const t = setTimeout(() => {
          setSharedCtaReady(true);
        }, 1200);
        return () => clearTimeout(t);
      }
    }
  }, [isSharedCardView, sharedCardData]);
  
  // Birthday Secret Surprise states
  const [showBirthdaySecret, setShowBirthdaySecret] = useState(false);
  const [birthdaySecretWishes, setBirthdaySecretWishes] = useState(24);

  useEffect(() => {
    // 10 = Nov, 8 = 8th
    if (calendarDate.getMonth() === 10 && calendarDate.getDate() === 8) {
      if (isSpecialEventsUnlocked && !diwaliRevealed) {
        if (isDevMode || !localStorage.getItem('diwaliEventDone_2026')) {
          setDiwaliPhase(0);
          setDiwaliRevealed(false);
          setShowDiwaliEvent(true);
        } else {
          setDiwaliRevealed(true);
        }
      }
    } else {
      if (isDevMode) {
        setDiwaliPhase(0);
        setDiwaliRevealed(false);
        setShowDiwaliEvent(false);
      }
    }
  }, [calendarDate, isDevMode, isSpecialEventsUnlocked]);

  useEffect(() => {
    // Shared card Diwali trigger
    if (isSharedCardView && sharedCardData?.type === 'diwali') {
      const alreadyDone = !isDevMode && localStorage.getItem('diwaliEventDone_2026') === 'true';
      if (alreadyDone) {
        // User already witnessed the wish celebration earlier:
        // Skip match & blackout, directly continue the crackers celebration in Dark Mode!
        setIsDarkMode(true);
        setDiwaliPhase(2);
        setDiwaliRevealed(true);
        setShowDiwaliEvent(false);
      } else {
        // First-time viewer: starts in Light Mode, awaits 1st tap to start flicker & dark
        setIsDarkMode(false);
        setDiwaliPhase(0);
        setDiwaliRevealed(false);
        setShowDiwaliEvent(true);
      }
    }
  }, [isSharedCardView, sharedCardData, isDevMode]);
  const devClickCountRef = useRef(0);
  const devHoldTimerRef = useRef(null);
  const dateInputRef = useRef(null);
  
  const handleDevPillTap = () => {
    if (isDevMode) return;
    devClickCountRef.current += 1;
    if (devClickCountRef.current >= 10) {
      setIsDevMode(true);
      localStorage.setItem('isDevMode', 'true');
      
      // Developer Mode activated -> mark onboarding as completed so developer is never disturbed by tutorial
      localStorage.setItem('onboardingDone', 'true');
      setTutorialState(-1);
      setIsSpecialEventsUnlocked(true);
      setFinalHintStep('none');
      setShowBubble(false);
      
      devClickCountRef.current = 0;
      if (navigator.vibrate) navigator.vibrate([100, 100, 100]);
      setBubbleText("Developer Mode Activated!");
      setBubblePosition('bottom');
      setShowBubble(true);
      if (window.devBubbleTimer) clearTimeout(window.devBubbleTimer);
      window.devBubbleTimer = setTimeout(() => setShowBubble(false), 2000);
    }
    
    if (window.devTapResetTimer) clearTimeout(window.devTapResetTimer);
    window.devTapResetTimer = setTimeout(() => {
      devClickCountRef.current = 0;
    }, 2000);
  };

  const handleDevPillHoldStart = () => {
    if (!isDevMode) return;
    if (devHoldTimerRef.current) clearTimeout(devHoldTimerRef.current);
    devHoldTimerRef.current = setTimeout(() => {
      setIsDevMode(false);
      localStorage.setItem('isDevMode', 'false');
      
      const stored = localStorage.getItem('lastTornDate');
      if (stored) {
         setCalendarDate(clampToDec31IfLocked(normalizeDate(new Date(parseInt(stored, 10))), false));
      } else {
         setCalendarDate(clampToDec31IfLocked(normalizeDate(new Date()), false));
      }

      if (navigator.vibrate) navigator.vibrate([200]);
      setBubbleText("Developer Mode De-Activated!");
      setBubblePosition('bottom');
      setShowBubble(true);
      if (window.devBubbleTimer) clearTimeout(window.devBubbleTimer);
      window.devBubbleTimer = setTimeout(() => setShowBubble(false), 2000);
    }, 5000);
  };

  const handleDevPillHoldEnd = () => {
    if (devHoldTimerRef.current) {
      clearTimeout(devHoldTimerRef.current);
    }
  };

  // Nag State for returning users
  const [nagSequence, setNagSequence] = useState(null);
  const [nagStep, setNagStep] = useState(0);
  const [hasNaggedThisSession, setHasNaggedThisSession] = useState(() => {
    const today = normalizeDate(new Date()).getTime().toString();
    return localStorage.getItem('lastNaggedDate') === today;
  });

  useEffect(() => {
    const timer = setInterval(() => setActualToday(normalizeDate(new Date())), 1000 * 60 * 60);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    document.title = `${getDaysRemaining(actualToday)} Days to go...`;
  }, [actualToday]);

  const showMsg = (msg, duration, action = null, btnText = null, position = 'bottom') => {
    setBubbleText(msg);
    setBubbleAction(() => action);
    setBubbleBtnText(btnText);
    setBubblePosition(position);
    setShowBubble(true);
    if (duration > 0) {
      return setTimeout(() => {
        setShowBubble(false);
        setBubbleAction(null);
        setBubbleBtnText(null);
        setBubblePosition('bottom');
      }, duration);
    }
  };

  const highlight = (text) => (
    <span className={`bg-clip-text text-transparent font-black ${
      isDarkMode 
        ? 'bg-gradient-to-r from-blue-800 to-cyan-600' 
        : 'bg-gradient-to-r from-cyan-400 to-blue-500'
    }`}>
      {text}
    </span>
  );

  const epilogueMessages = globalLang === 'english' ? [
    <>Ok, after this you won't be able to tear calendar pages this fast...<br/>You can only tear {highlight('one date')} per day.</>,
    <>You'll get a notification every morning at {highlight('6 AM')}....</>,
    <>So hereafter it'll serve as a daily reminder and alert that there are only {highlight(`${getDaysRemaining(actualToday)} days`)} left until this year ends...</>,
    <>So use this and do something {highlight('productive')} man!</>,
    <>So now, I hand over this calendar to you. {highlight('Make it count!')}</>
  ] : [
    <>Ok, ithukku apparam unnala calendar pages-a ivlo fast-a kizhikkave mudiyathu...<br/>Daily {highlight('oru date')} thaan kizhikka mudiyum.</>,
    <>Daily morning {highlight('6 AM')}-ku unakku notification um vanthudum....</>,
    <>So hereafter daily unakku oru reminder and alert ah irukkum like innum intha year mudiya {highlight(`${getDaysRemaining(actualToday)} days`)} thaan irukku nu...</>,
    <>So itha use panni ethavathu {highlight('urupidiya sei')} man!</>,
    <>So now, I hand over this calendar to you. {highlight('Make it count!')}</>
  ];

  const missedDaysNags = globalLang === 'english' ? [
    [<>Hey {highlight('Boss')}, why are you sitting on an old date! Come to today's date!</>],
    [
      <>You finally came {highlight('Bro')}! I prepared this calendar just for you... and you are checking it just now...</>,
      <>{highlight('Bro')} how long are you going to think, tear it and get up-to-date!</>
    ],
    [
      <>Hey {highlight('Chief')}... did you completely forget to tear the calendar?</>, 
      <>To fix your date, first {highlight('tear')} that paper!</>
    ],
    [
      <>Did I make a mistake by {highlight('creating this app...')}</>, 
      <>You're still on an old date! Get updated boss, {highlight('tear that paper!')}</>
    ],
    [
      <>Seeing the speed you tear, even when 2027 comes, your calendar will still be in {highlight('2026')}!</>, 
      <>Quickly {highlight('catch up')} by tearing all those missed dates!</>
    ],
    [
      <>Where are you going {highlight('Boss')}? Are you so busy you don't even have time to tear the calendar?</>, 
      <>Alright, at least you came today. {highlight('Tear away')} those old dates!</>
    ]
  ] : [
    [<>Enna {highlight('Boss')}, ipdi pazhaya date-laye ukkanthutu irukkinga! Innaiku date-kku vaanga!</>],
    [
      <>Vanthutingala {highlight('Ji')}! Naan ungalukkaaga calendar ready panni kudutha... Neenga ippa thaan vanthu paakkuringa...</>,
      <>{highlight('Epaa')} evlo neram thaan yosippinga, kizhichi up-to-date aakkunga boss!</>
    ],
    [
      <>Enna {highlight('Chief')}... calendar kizhikkave maranthutingala?</>, 
      <>Unga date-a correct panna antha paper-a muthalla {highlight('kizhinga!')}</>
    ],
    [
      <>Oru vela naama thaan app create panni {highlight('thappu pannittomo...')}</>, 
      <>Neenga innum pazhaya date-laye irukkinga! Update aagunga boss, {highlight('kizhinga antha paper-a!')}</>
    ],
    [
      <>Neenga kizhikkira vegatha paatha, 2027 vanthalum calendar {highlight('2026-laye thaan')} irukkum pola!</>, 
      <>Sikiram antha missed dates ellam kizhichi {highlight('catch up')} pannunga!</>
    ],
    [
      <>Enga {highlight('Boss')} poreenga? Calendar kizhikka kooda time illatha alavukku busy aagitingala?</>, 
      <>Sari sari, inaikavathu vanthingale. Antha palaya dates-a {highlight('kizhichi thallunga!')}</>
    ]
  ];

  const askNotification = () => {
    if ('Notification' in window && Notification.permission !== 'denied') {
      Notification.requestPermission();
    }
  };

  useEffect(() => {
    // Send daily local notification when they open the site (if permission granted)
    if ('serviceWorker' in navigator && 'PushManager' in window && Notification.permission === 'granted' && tutorialState === -1) {
      const subscribePush = async () => {
        try {
          const urlBase64ToUint8Array = (base64String) => {
            const padding = '='.repeat((4 - base64String.length % 4) % 4);
            const base64 = (base64String + padding).replace(/\-/g, '+').replace(/_/g, '/');
            const rawData = window.atob(base64);
            const outputArray = new Uint8Array(rawData.length);
            for (let i = 0; i < rawData.length; ++i) { outputArray[i] = rawData.charCodeAt(i); }
            return outputArray;
          };

          const reg = await navigator.serviceWorker.register('/sw.js');
          let sub = await reg.pushManager.getSubscription();
          
          if (!sub) {
            sub = await reg.pushManager.subscribe({
              userVisibleOnly: true,
              applicationServerKey: urlBase64ToUint8Array(import.meta.env.VITE_VAPID_PUBLIC_KEY)
            });
          }
          
          if (sub) {
            const subData = JSON.parse(JSON.stringify(sub));
            subData.language = globalLang; // Include user language
            await fetch('/api/subscribe', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(subData)
            });
          }
        } catch (e) {
          console.error("Push registration failed:", e);
        }
      };
      subscribePush();
    }
  }, [tutorialState, actualToday, calendarDate, globalLang]);

  // Hint SB for Double Tap Translation
  useEffect(() => {
    let hintTimeout;
    const hasSeenHint = localStorage.getItem('hasSeenTranslateHint');
    
    // Show if they haven't seen the hint (clicked OK) AND haven't discovered it themselves
    if (showInfo && !hasSeenHint && !hasDiscovered) {
      hintTimeout = setTimeout(() => {
        showMsg(
          <><span className="text-cyan-400">Double Tap</span> COUNTDOWN 2027<br/>to change language!</>, 
          0,
          () => {
            localStorage.setItem('hasSeenTranslateHint', 'true'); // Only ignore next time if they click OK
            localStorage.setItem('hasDiscoveredTranslate', 'true');
            setHasDiscovered(true);
            setShowBubble(false);
            setBubbleAction(null);
            setBubbleBtnText(null);
            setBubblePosition('bottom');
          },
          "Got it!",
          "top"
        );
      }, 5000);
    }
    return () => {
      clearTimeout(hintTimeout);
    };
  }, [showInfo, globalLang]);

  // Hide bubble instantly if Info modal is closed
  useEffect(() => {
    if (!showInfo) {
      setShowBubble(false);
      setBubbleAction(null);
      setBubbleBtnText(null);
      setBubblePosition('bottom');
    }
  }, [showInfo]);

  const [lastTapTime, setLastTapTime] = useState(0);

  const handleTitleDoubleTap = () => {
    const newLang = globalLang === 'tanglish' ? 'english' : 'tanglish';
    setGlobalLang(newLang);
    localStorage.setItem('globalLang', newLang);
    localStorage.setItem('hasDiscoveredTranslate', 'true');
    setHasDiscovered(true);
    setShowBubble(false); // Hide the hint if they double tap
    setBubbleAction(null);
    setBubbleBtnText(null);
  };

  const handleTitleClick = (e) => {
    e.stopPropagation();
    const now = Date.now();
    if (now - lastTapTime < 400) { // 400ms threshold for double tap
      handleTitleDoubleTap();
    }
    setLastTapTime(now);
  };

  useEffect(() => {
    let timeout1, timeout2, interval;
    
    if (tutorialState === 1 && !showKeyModal && !isWaitingForKey) { 
      if (tutorialTears === 0) {
        timeout1 = setTimeout(() => {
          showMsg(
            globalLang === 'english' 
              ? <>You can tear this calendar...<br/>as much as you want...<br/>{highlight('Swipe')} to tear...</> 
              : <>Nee evlo venalum...<br/>intha calendar-a kizhichi podalam...<br/>{highlight('Swipe panni')} tear pannu...</>,
            0
          );
          timeout2 = setTimeout(() => {
            interval = setInterval(() => {
              const nags = globalLang === 'english' ? [
                <>Hey {highlight('Boss')}, standing in front of the calendar and thinking? Tear it away!</>, 
                <>{highlight('Bro')}, only if you tear that paper our next day will start... try it out!</>, 
                <>So much hesitation to tear a paper {highlight('Chief')}? It'll definitely feel great, tear it off!</>,
                <>Man, how long are you going to think? {highlight('Boldly')} tear it boss!</>
              ] : [
                <>Enna {highlight('Boss')}, Calendar munnadi ninnutu yosikkiringa? Kizhichi thallunga!</>, 
                <>{highlight('Ji')}, antha paper-a kizhicha thaan namakku adutha naal start aagum... try panni paarungalen!</>, 
                <>Oru paper-a kizhikka ivlo thayakkama {highlight('Chief')}? Kandippa nalla feel aagum, kizhichi vidunga!</>,
                <>Epaa, evalo neram thaan yosippinga? {highlight('Dhairiyama')} kizhinga boss!</>
              ];
              const randomNag = nags[Math.floor(Math.random() * nags.length)];
              showMsg(randomNag, 0); 
            }, 8000); 
          }, 8000); // Wait 8 seconds before starting to nag them
        }, 5500); // 5.5 seconds delay to let the confetti and reveal animation finish completely
      } else if (tutorialTears === 1) {
        timeout1 = showMsg(
          globalLang === 'english' 
            ? <>Yes exactly!<br/>Tear off {highlight('as many as you can')}</> 
            : <>Yes apdithaan!<br/>Unnala {highlight('evlo kizhichi poda mudiyumo')} kizhichi podu</>, 
          0
        );
        setTutorialState(2);
      }
    } else if (tutorialState === 2) {
      if (tutorialTears >= 10) {
        timeout1 = showMsg(globalLang === 'english' ? <>That's enough {highlight('tearing!')}</> : <>Pothum da nee {highlight('kizhichathu!')}</>, 3000);
        timeout2 = setTimeout(() => {
          setTutorialState(3);
        }, 3500);
      }
    } else if (tutorialState === 3) {
      showMsg(globalLang === 'english' ? <>Did it feel great to tear it...<br/>Okay, now {highlight('Double Tap')} the Calendar....</> : <>Kizhikkumbothu semmaya irunthucha...<br/>Seri, ippo Calendar-a {highlight('Double Tap')} pannu....</>, 0); 
    } else if (tutorialState === 4) {
      if (epilogueStep < epilogueMessages.length) {
        showMsg(epilogueMessages[epilogueStep], 0); 
      } else {
        setShowBubble(false);
        const today = normalizeDate(new Date());
        const targetDate = pendingSharedDate || clampToDec31IfLocked(today, isDevMode);
        setCalendarDate(targetDate);
        if (pendingSharedDate && pendingSharedDate.getMonth() === 10 && pendingSharedDate.getDate() === 8) {
          // If came from shared Diwali card: already witnessed wish celebration earlier
          localStorage.setItem('diwaliEventDone_2026', 'true');
          setDiwaliRevealed(true);
          setDiwaliPhase(2);
          setShowDiwaliEvent(false);
          setIsDarkMode(true);
          localStorage.setItem('isDarkMode', 'true');
        }
        setPendingSharedDate(null);
        try {
          localStorage.removeItem('pendingSharedDate_time');
          localStorage.removeItem('pendingSharedType');
        } catch (_) {}
        localStorage.setItem('lastTornDate', targetDate.getTime().toString());
        localStorage.setItem('onboardingDone', 'true');
        localStorage.setItem('onboardingDoneDate', targetDate.getTime().toString());
        setTutorialState(-1);
        
        // Show the Info hint bubble (requires manual click to proceed)
        setTimeout(() => {
          setFinalHintStep('info');
        }, 1000);
      }
    } else if (tutorialState === -1) {
      const isOnDec17Date = calendarDate.getFullYear() === 2026 && calendarDate.getMonth() === 11 && calendarDate.getDate() === 17;
      if (isSharedDoomsdayEntry || isSharedNewYearEntry || isDec31Card || isDec16Card || isOnDec17Date || doomsdaySeqPhase !== 'idle') {
        if (nagSequence) setNagSequence(null);
        setShowBubble(false);
        return;
      }
      const missedDays = getDiffDays(actualToday, calendarDate);
      // Only nag if they missed MORE than 1 day. 
      // 1 day missed is normal (it means they are opening the app to tear yesterday's page).
      if (missedDays > 1 && !hasNaggedThisSession && !nagSequence) {
        const seq = missedDaysNags[Math.floor(Math.random() * missedDaysNags.length)];
        setNagSequence(seq);
        setNagStep(0);
        setHasNaggedThisSession(true);
        localStorage.setItem('lastNaggedDate', actualToday.getTime().toString());
      }
      
      if (nagSequence) {
        if (nagStep < nagSequence.length) {
          showMsg(nagSequence[nagStep], 0);
          
          // Auto advance if there are multiple nagging messages
          if (nagStep < nagSequence.length - 1) {
            timeout1 = setTimeout(() => {
              setNagStep(s => s + 1);
            }, 10000); // 10 seconds delay
          }
        } else {
          // Finished reading nag, hide it so they can tear
          if (bubbleText !== "") setShowBubble(false);
        }
      }
    }
    
    return () => {
      clearTimeout(timeout1);
      clearTimeout(timeout2);
      clearInterval(interval);
    };
  }, [tutorialState, tutorialTears, actualToday, epilogueStep, nagSequence, nagStep, calendarDate, showKeyModal, isWaitingForKey]);

  const missedDays = getDiffDays(actualToday, calendarDate);

  const handleEyeClick = () => {
    if (!hasGandhiKey) {
       setShowKeyModal(true);
       setShowBubble(false);
       setIsWaitingForKey(false);
    }
  };

  const handleStarClick = () => {
    setShowKeyModal(true);
    setShowBubble(false);
  };

  const handleTear = () => {
    if (tutorialState === 0 || tutorialState === 3 || tutorialState === 4) return false;
    if (tutorialState === 2 && tutorialTears >= 10) return false;
    if (tutorialState === -1 && !isDevMode && !isDec31Card && missedDays <= 0) {
       return false;
    }

    // Dec 16 Tear Block: The card refuses to tear!
    // It remains completely normal until the user starts tapping it.
    if (isDec16Card) {
      return false;
    }

    // Dec 31 Physically Tears Off, falls away forever into pure black -> reveals Golden Door!
    // Do NOT mark New Year completed yet — only mark completed inside onDoorUnlocked AFTER unlocking the Golden Door!
    if (isDec31Card) {
      const nextDate = addDays(calendarDate, 1);
      // Wait 1 frame so CalendarPage commits exitX/exitY/exitRotate before unmount -> falls smoothly downward into pure black!
      setTimeout(() => {
        setDec31TornAway(true);
        setCalendarDate(nextDate);
      }, 20);
      // Show ONLY pure black + Golden Door after card falls away (New Year card stays strictly behind the unlocked door!)
      setTimeout(() => setShowDec31Ending(true), 460);
      return true;
    }

    const isTopGandhi = calendarDate.getMonth() === 9 && calendarDate.getDate() === 2;
    if (isTopGandhi && !hasGandhiKey && isKeyEligible()) {
       setBubbleText(globalLang === "english" ? "Something is sparkling in the eyes... Tap to see what it is" : "Kannula etho minuminukkuthe... enna nu Tap panni paarunga");
       setBubblePosition('bottom');
       setShowBubble(true);
       setIsWaitingForKey(true);
       return false;
    }

    const isStarCardBlocked = tutorialState === -1 && !hasGandhiKey && isKeyEligible() && hasFirstTearAfterOnboarding && starVisible && !isSpecialCardDate(calendarDate);
    if (isStarCardBlocked) {
       setBubbleText(globalLang === "english" ? "Something is sparkling in the corner... Tap to see what it is" : "Corner-la oru natchathiram minunguthe... enna nu Tap panni paarunga");
       setBubblePosition('bottom');
       setShowBubble(true);
       setStarVisible(true);
       return false;
    }

    if (tutorialState !== -1) {
      setTutorialTears(prev => prev + 1);
      setCalendarDate(prev => addDays(prev, 1));
    } else {
      // Normal Mode
      const nextDate = addDays(calendarDate, 1);
      setCalendarDate(nextDate);
      if (!isDevMode) {
        localStorage.setItem('lastTornDate', nextDate.getTime().toString());
      }
      
      // Hide the nagging SB instantly when they tear
      if (nagSequence) {
        setNagSequence(null);
        setShowBubble(false);
      }

      // Track first tear after onboarding
      if (!hasFirstTearAfterOnboarding) {
        setHasFirstTearAfterOnboarding(true);
        localStorage.setItem('hasFirstTearAfterOnboarding', 'true');
      }

      // Spawn star on newly revealed card if it is a normal day (Rule 1 & 2) and eligible
      if (!hasGandhiKey && isKeyEligible() && !isSpecialCardDate(nextDate)) {
        setTimeout(() => {
          setShouldAnimateStarFlight(true);
          setStarVisible(true);
        }, 2000);
      } else {
        setStarVisible(false);
      }
    }
  };

  const handleReset = () => {
    if (tutorialState !== 3 && !(tutorialState === -1 && isDevMode)) return;

    if (isDevMode) {
      localStorage.removeItem('devOverrideDate');
    }
    // Always reset Dec 16 crack / timeline state when double tapping to reset back to today
    setLokiCrackStage(0);

    if (navigator.vibrate) navigator.vibrate([50, 50, 50]); 
    setShowBubble(false);

    const today = normalizeDate(new Date());
    const isComingFromSharedDiwali = pendingSharedDate && pendingSharedDate.getMonth() === 10 && pendingSharedDate.getDate() === 8;
    const baseTargetDate = pendingSharedDate || today;
    // Since calendarDate goes to the future when tearing, calendarDate - baseTargetDate will be positive.
    const diff = Math.abs(getDiffDays(calendarDate, baseTargetDate));

    if (diff > 0) {
      // Trigger cinematic refill animation with actual torn dates
      const burstCount = diff; // No maximum cap, refill all torn pages
      const missingPages = [];
      for (let i = 1; i <= burstCount; i++) {
        const d = addDays(baseTargetDate, diff - i);
        const isDiwaliDate = d.getMonth() === 10 && d.getDate() === 8;
        missingPages.push({
          id: `refill-${d.getTime()}`,
          dateText: formatDate(d),
          daysRemaining: getDaysRemaining(d),
          isGandhiJayanti: d.getMonth() === 9 && d.getDate() === 2, 
          isDiwaliDay: isDiwaliDate, 
          isDiwali: false, // Refill flying cards remain plain paper until final destination card lands
          isBirthday: tutorialState === -1 && d.getMonth() === 9 && d.getDate() === 14,
        });
      }
      setRefillingPages(missingPages);
      
      const animationDelay = 600 + (burstCount * 40);
      
      // Delay the actual state reset so they watch the cards fly in
      setTimeout(() => {
        setCalendarDate(baseTargetDate);
        if (isComingFromSharedDiwali) {
          localStorage.setItem('diwaliEventDone_2026', 'true');
          setDiwaliRevealed(true);
          setDiwaliPhase(2);
          setShowDiwaliEvent(false);
          setIsDarkMode(true);
          localStorage.setItem('isDarkMode', 'true');
        }
        if (dateInputRef.current) {
          dateInputRef.current.value = `${baseTargetDate.getFullYear()}-${String(baseTargetDate.getMonth() + 1).padStart(2, '0')}-${String(baseTargetDate.getDate()).padStart(2, '0')}`;
        }
        setResetCount(c => c + 1);
        setRefillingPages([]);
        if (tutorialState === 3) setTutorialState(4);
      }, animationDelay); 
    } else {
      setCalendarDate(baseTargetDate);
      if (isComingFromSharedDiwali) {
        localStorage.setItem('diwaliEventDone_2026', 'true');
        setDiwaliRevealed(true);
        setDiwaliPhase(2);
        setShowDiwaliEvent(false);
        setIsDarkMode(true);
        localStorage.setItem('isDarkMode', 'true');
      }
      if (dateInputRef.current) {
        dateInputRef.current.value = `${baseTargetDate.getFullYear()}-${String(baseTargetDate.getMonth() + 1).padStart(2, '0')}-${String(baseTargetDate.getDate()).padStart(2, '0')}`;
      }
      setResetCount(c => c + 1);
      if (tutorialState === 3) setTutorialState(4);
    }
  };

  const handleTouchStart = (e) => {
    setTouchStartPos({ x: e.touches[0].clientX, y: e.touches[0].clientY });
    
    // Hide nagging bubble the exact moment they touch the screen to start tearing
    if (tutorialState === -1 && nagSequence) {
      setNagSequence(null);
      setShowBubble(false);
    }
  };

  // Expose to window for CalendarPage (desktop mouse drag support)
  window.hideBubble = () => {
    if (tutorialState === -1 && nagSequence) {
      setNagSequence(null);
      setShowBubble(false);
    }
  };

  const handleTouchEnd = (e) => {
    if (!touchStartPos) return;
    const endX = e.changedTouches[0].clientX;
    const endY = e.changedTouches[0].clientY;
    const distance = Math.sqrt(Math.pow(endX - touchStartPos.x, 2) + Math.pow(endY - touchStartPos.y, 2));
    
    const currentTime = new Date().getTime();
    const tapLength = currentTime - lastTap;
    if (tapLength < 500 && tapLength > 0) {
      handleReset();
    }
    setLastTap(currentTime);
    setTouchStartPos(null);
  };

  const dismissFinalHints = () => {
    setFinalHintStep('none');
    // If completing onboarding intro, wait 2 seconds before activating special event animations!
    setTimeout(() => {
      setIsSpecialEventsUnlocked(true);
    }, 2000);
  };

  const toggleTheme = (e) => {
    e.stopPropagation();
    
    if (finalHintStep === 'theme') {
      dismissFinalHints();
    }

    if (!document.startViewTransition) {
      setIsDarkMode(!isDarkMode);
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;

    const transition = document.startViewTransition(() => {
      flushSync(() => {
        setIsDarkMode(prev => !prev);
      });
    });

    transition.ready.then(() => {
      const radius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y)
      ) + 400; // Large buffer required to push the SVG noise displacement completely off-screen

      const circle = document.getElementById('mask-circle');
      if (circle) circle.setAttribute('cx', x);
      if (circle) circle.setAttribute('cy', y);

      const duration = 3000; 
      const start = performance.now();

      document.documentElement.animate(
        { opacity: [1, 1] },
        { duration: duration, pseudoElement: "::view-transition-new(root)" }
      );

      function animateMask(time) {
        const elapsed = time - start;
        const progress = Math.min(elapsed / duration, 1);
        // Linear easing for a perfectly constant, smooth expansion exactly over 3 seconds
        const ease = progress;
        if (circle) circle.setAttribute('r', ease * radius);
        if (progress < 1) requestAnimationFrame(animateMask);
      }
      requestAnimationFrame(animateMask);
    });
  };

  const isTearLocked = 
    tutorialState === 0 || 
    tutorialState === 3 || 
    tutorialState === 4 || 
    doomsdaySeqPhase !== 'idle' ||
    (tutorialState === 2 && tutorialTears >= 10) || 
    (tutorialState === -1 && !isDevMode && !isDec31Card && missedDays <= 0);

    const isTutorialActive = tutorialState !== -1 || !isSpecialEventsUnlocked;
    const isDec16Active = isDec16Card;
    const isDec17Active = calendarDate.getFullYear() === 2026 && calendarDate.getMonth() === 11 && calendarDate.getDate() === 17;
    const canSwipePastDec17 = isDevMode || isDec18OrLater;
    const isSharedDiwaliInTutorial = (tutorialState === 3 || tutorialState === 4) && pendingSharedDate && pendingSharedDate.getMonth() === 10 && pendingSharedDate.getDate() === 8;
    const pages = (isDec31Card ? [0] : [0, 1, 2]).map((i) => {
    const pageDate = addDays(calendarDate, i);
    const isHiddenBehindDec16 = (isDec16Active || dec17EntranceActive || (isDec17Active && (!canSwipePastDec17 || doomsdaySeqPhase !== 'idle')) || isDec31Card || isDec31TimeLoopCard) && i > 0;
    const isDiwaliDate = pageDate.getMonth() === 10 && pageDate.getDate() === 8;
    return {
      id: `${pageDate.getTime()}-${resetCount}`, 
      dateText: isHiddenBehindDec16 ? "" : formatDate(pageDate),
      daysRemaining: isHiddenBehindDec16 ? 0 : getDaysRemaining(pageDate),
      index: i,
      isGandhiJayanti: !isTutorialActive && pageDate.getMonth() === 9 && pageDate.getDate() === 2,
      isBirthday: !isTutorialActive && pageDate.getMonth() === 9 && pageDate.getDate() === 14,
      isChristmas: !isTutorialActive && pageDate.getMonth() === 11 && pageDate.getDate() === 25,
      isAyudhaPooja: !isTutorialActive && pageDate.getMonth() === 9 && pageDate.getDate() === 19,
      isVijayadashami: !isTutorialActive && pageDate.getMonth() === 9 && pageDate.getDate() === 20,
      isDiwaliDay: isDiwaliDate && (!isTutorialActive || isSharedDiwaliInTutorial),
      isDiwali: isDiwaliDate && (diwaliRevealed || isSharedDiwaliInTutorial),
      isDec17Card: pageDate.getFullYear() === 2026 && pageDate.getMonth() === 11 && pageDate.getDate() === 17,
      isDec16UnderlyingHidden: isHiddenBehindDec16
    };
  });

  const getNextHandler = () => {
    if (tutorialState === 4) {
      return () => {
        if (epilogueStep === 1) askNotification();
        setEpilogueStep(s => s + 1);
      };
    }
    return null;
  };
  const resetDoomsdayMedia = () => {
    clearLaserBeamTimers();
    if (dec16ShatterTimerRef.current) {
      clearTimeout(dec16ShatterTimerRef.current);
      dec16ShatterTimerRef.current = null;
    }
    doomsdayPhaseRef.current = 'idle';
    doomsdayShatterTriggeredRef.current = false;
    setDoomsdayRunId(0);
    setIsDoomsdaySeqRunning(false);
    setIsDoomsdayPaused(false);
    setDoomsdayMediaPhase('idle');
    setDoomsdaySeqPhase('idle');
    setDoomsdayAdIndex(0);
    setDec17EntranceActive(false);
    setPostShatterGlitchStage(0);
    setDoomsdayNeedsUnmute(false);
    doomsdayPrimedRef.current = false;
    if (doomVoiceAudioRef.current) {
      doomVoiceAudioRef.current.pause();
      doomVoiceAudioRef.current.currentTime = 0;
      try { doomVoiceAudioRef.current.volume = 1; } catch (_) {}
    }
    if (doomsdayVideoRef.current) {
      doomsdayVideoRef.current.pause();
      doomsdayVideoRef.current.currentTime = 0;
      try {
        doomsdayVideoRef.current.volume = 1;
      } catch (_) {}
    }
  };
  const handleDevDateChange = (e) => {
    if (!e.target.value) return;
    resetDoomsdayMedia();
    setLokiCrackStage(0);
    const selected = new Date(e.target.value);
    selected.setHours(0, 0, 0, 0); // Ensure midnight
    setCalendarDate(selected);
    localStorage.setItem('devOverrideDate', selected.getTime().toString());
  };

  return (
    <>
      <style>{`
        ::view-transition {
          pointer-events: none;
        }
        ::view-transition-group(root),
        ::view-transition-old(root),
        ::view-transition-new(root) {
          animation: none;
          mix-blend-mode: normal;
          pointer-events: none;
        }
        ::view-transition-old(root) { z-index: 1; }
        ::view-transition-new(root) {
          z-index: 2;
          mask: url(#transition-mask);
          -webkit-mask: url(#transition-mask);
        }
        video.doomsday-raw-video::-webkit-media-controls,
        video.doomsday-raw-video::-webkit-media-controls-enclosure,
        video.doomsday-raw-video::-webkit-media-controls-panel {
          display: none !important;
          opacity: 0 !important;
          pointer-events: none !important;
        }
      `}</style>
      
      <svg width="0" height="0" className="absolute pointer-events-none z-0">
        <defs>
          <filter id="blocky-noise" x="-50%" y="-50%" width="200%" height="200%">
            <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="1" result="noise" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="400" xChannelSelector="R" yChannelSelector="G" />
          </filter>
          <mask id="transition-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="100vw" height="100vh">
            <rect x="0" y="0" width="100vw" height="100vh" fill="black" />
            <circle id="mask-circle" cx="0" cy="0" r="0" fill="white" filter="url(#blocky-noise)" />
          </mask>
        </defs>
      </svg>

      <AnimatePresence>
        {tutorialState === 0 && !isSharedCardView && (
          <Onboarding globalLang={globalLang} setGlobalLang={setGlobalLang} tier={getOnboardingTier(actualToday)} onComplete={() => {
            const tier = getOnboardingTier(actualToday);

            // Delay confetti until the physical drop animation is mostly complete (0.7 seconds)
            setTimeout(() => {
              setIsRevealing(true);
              
              // Restore original Popper Confetti logic in front of all cards
              const count = 250;
              const defaults = { origin: { y: 0.6 }, zIndex: 3000 };
              
              function fire(particleRatio, opts) {
                confetti(Object.assign({}, defaults, opts, {
                  particleCount: Math.floor(count * particleRatio)
                }));
              }
        
              // Layered realistic explosion
              fire(0.25, { spread: 26, startVelocity: 55 });
              fire(0.2, { spread: 60 });
              fire(0.35, { spread: 100, decay: 0.91, scalar: 0.8 });
              fire(0.1, { spread: 120, startVelocity: 25, decay: 0.92, scalar: 1.2 });
              fire(0.1, { spread: 120, startVelocity: 45 });
              
              // Add a secondary pop after 800ms
              setTimeout(() => {
                fire(0.2, { spread: 80, startVelocity: 40, origin: { y: 0.5 } });
              }, 800);

              setTimeout(() => setIsRevealing(false), 4500); // Stop confetti state after 4.5 seconds

              if (tier === 'skip') {
                // Dec 15 onwards: Language chosen -> direct to today (clamped to Dec 31 until Golden Door is unlocked!)
                const today = normalizeDate(new Date());
                const effectiveToday = pendingSharedDate || (isDevMode ? calendarDate : clampToDec31IfLocked(today, false));
                setCalendarDate(effectiveToday);
                if (pendingSharedDate && pendingSharedDate.getMonth() === 10 && pendingSharedDate.getDate() === 8) {
                  localStorage.setItem('diwaliEventDone_2026', 'true');
                  setDiwaliRevealed(true);
                  setDiwaliPhase(2);
                  setShowDiwaliEvent(false);
                  setIsDarkMode(true);
                  localStorage.setItem('isDarkMode', 'true');
                }
                setPendingSharedDate(null);
                localStorage.setItem('lastTornDate', effectiveToday.getTime().toString());
                localStorage.setItem('onboardingDone', 'true');
                localStorage.setItem('onboardingDoneDate', effectiveToday.getTime().toString());
                setTutorialState(-1);

                setTimeout(() => {
                  // Message 1: Welcome & Purpose with Next button
                  showMsg(
                    globalLang === 'english'
                      ? <>Welcome to the {highlight('Final Countdown of 2026')}!<br/>Make every day count and {highlight('do something good')} every day...</>
                      : <>Welcome to the {highlight('Final Countdown of 2026')}!<br/>Intha Calendar-ah use panni {highlight('do something good')} every day...</>,
                    0,
                    () => {
                      // Message 2: Tear Date rule & Daily Notification with Next button -> Info hint
                      showMsg(
                        globalLang === 'english'
                          ? <>Once the day ends, you can swipe to {highlight('tear today\'s Date')}.<br/>You will get a daily notification!</>
                          : <>Once intha day mudinjathum, neenga innaiku {highlight('Date-ah swipe panni')} kizhichidalam.<br/>Daily ungalukku notification varum!</>,
                        0,
                        () => {
                          askNotification();
                          setShowBubble(false);
                          setFinalHintStep('info');
                        },
                        'Next'
                      );
                    },
                    'Next'
                  );
                }, 1200);
              }
            }, 700);

            if (tier !== 'skip') {
              setTutorialState(1);
            }
          }} />
        )}
      </AnimatePresence>

      <div>
        <div 
          className={`w-screen h-screen flex flex-col items-center justify-center relative overflow-hidden touch-none transition-colors duration-1000 ${
            showTimeLoop || isDec31Card || isDec31TimeLoopCard || dec31TornAway || showDec31Ending || isDec31FinishedNormal || lokiCrackStage >= 2 ? 'bg-black' : (effectiveDarkMode ? 'bg-black' : 'bg-neutral-100')
          }`}
          onClick={(e) => {
            if (!isDoomsdaySeqRunning) return;
            if (e.target.closest('button')) return;
            toggleDoomsdaySequencePlayPause();
          }}
          onDoubleClick={handleReset}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          {/* Full Screen Multiverse Cosmos / Portal Environment: Hidden for now (preserved, not deleted) */}
          {false && isDec16Card && (
            <>
              {/* Cosmos Nebula while cracking */}
              {lokiCrackStage >= 2 && lokiCrackStage < 5 && (
                <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
                  {/* Deep Space Emerald Nebula Backdrop */}
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: lokiCrackStage >= 3 ? 1 : 0.6, scale: 1 }}
                    transition={{ duration: 1.2, ease: "easeOut" }}
                    className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_rgba(16,185,129,0.35)_0%,_rgba(6,78,59,0.25)_40%,_rgba(0,0,0,0.95)_75%)]"
                  />

                  {/* Glowing green multiverse stars specks */}
                  {[...Array(35)].map((_, i) => (
                    <motion.div
                      key={`cosmos-star-${i}`}
                      initial={{ opacity: 0 }}
                      animate={{ 
                        opacity: [0.1, 0.9, 0.1],
                        scale: [0.5, 1.3, 0.5]
                      }}
                      transition={{
                        duration: 2 + (i % 4) * 0.7,
                        repeat: Infinity,
                        delay: (i * 0.12) % 2,
                        ease: "easeInOut"
                      }}
                      className="absolute rounded-full bg-emerald-200 shadow-[0_0_10px_#34d399]"
                      style={{
                        width: `${(i % 3) + 1.5}px`,
                        height: `${(i % 3) + 1.5}px`,
                        top: `${(i * 19) % 95}%`,
                        left: `${(i * 29) % 95}%`
                      }}
                    />
                  ))}
                </div>
              )}

              {/* Loki Time Portal & Multiverse Branches: Hidden for now (preserved, not deleted) */}
              {false && isDec16Card && lokiCrackStage >= 3 && (
                <LokiTimelinePortal crackStage={lokiCrackStage} />
              )}
            </>
          )}
          {/* Confetti (Popper) is now triggered via canvas-confetti function call */}

          {!isSharedCardView && (
            <>
              {/* Refresh / Reset Button: Always available for Dev Mode, and kept on-screen even during Stage 5 Portal */}
              {isDevMode && (
                <button 
                  onClick={() => {
                    // Reset Vijayadashami / special festival progress in dev mode on single click
                    try {
                      localStorage.removeItem('vijayadashamiEventDone_2026');
                      localStorage.removeItem('ayudhaPoojaEventDone_2026');
                      localStorage.removeItem('has_seen_diwali_rocket_share_hint');
                      localStorage.removeItem('diwaliEventDone_2026');
                      localStorage.removeItem('doomsdayEventDone_2026');
                    } catch (e) {}

                    // Reset Loki Multiverse crack stages & Doomsday media
                    setLokiCrackStage(0);
                    resetDoomsdayMedia();
                    setResetCount(c => c + 1);

                    const stored = localStorage.getItem('devOverrideDate');
                    if (stored) {
                      const selected = new Date(parseInt(stored, 10));
                      selected.setHours(0, 0, 0, 0);
                      // Create a new fresh Date object reference to trigger complete React state re-render
                      setCalendarDate(new Date(selected.getTime()));
                    } else {
                      const today = normalizeDate(new Date());
                      setCalendarDate(new Date(today.getTime()));
                    }

                    if (navigator.vibrate) navigator.vibrate([50]);
                  }}
                  style={
                    showTimeLoop
                      ? { opacity: 0, pointerEvents: 'none', transition: 'opacity 2.4s ease-out 0.35s' }
                      : undefined
                  }
                  className={`absolute top-8 right-24 ${showTimeLoop ? 'z-[420]' : 'z-[250]'} p-3 rounded-full border-2 shadow-md ${
                    isDarkMode 
                      ? 'bg-neutral-900 border-neutral-400 text-neutral-200 hover:bg-neutral-800' 
                      : 'bg-white border-neutral-800 text-neutral-800 hover:bg-neutral-100'
                  }`}
                >
                  <RotateCcw size={20} />
                </button>
              )}

              {/* Theme Toggle Button (Flies away like glass explosion on Dec 16 Stage 4) */}
              <motion.button 
                onClick={toggleTheme}
                initial={{ opacity: 1, x: 0, y: 0, scale: 1, rotate: 0 }}
                animate={
                  showTimeLoop ? {
                    opacity: 0,
                    transition: { duration: 2.4, delay: 0.35, ease: 'easeOut' }
                  } : isDec16Card && lokiCrackStage >= 4 ? {
                    opacity: 0,
                    x: 200,
                    y: -180,
                    scale: 0.2,
                    rotate: 180,
                    transition: { duration: 1.2, ease: [0.15, 0.85, 0.35, 1] }
                  } : {
                    opacity: 1,
                    x: 0,
                    y: 0,
                    scale: 1,
                    rotate: 0
                  }
                }
                style={{
                  pointerEvents: showTimeLoop || (isDec16Card && lokiCrackStage >= 4) ? 'none' : 'auto'
                }}
                className={`absolute top-8 right-8 ${showTimeLoop ? 'z-[420]' : 'z-[50]'} p-3 rounded-full border-2 shadow-md ${
                  isDarkMode 
                    ? 'bg-neutral-900 border-neutral-400 text-neutral-200 hover:bg-neutral-800' 
                    : 'bg-white border-neutral-800 text-neutral-800 hover:bg-neutral-100'
                }`}
              >
                {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
              </motion.button>
              
              <AnimatePresence>
                {finalHintStep === 'theme' && !showInfo && (
                  <motion.div
                    initial={{ opacity: 0, y: -10, scale: 0.8 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -10, scale: 0.8 }}
                    className={`absolute top-[85px] right-8 z-[500] px-4 py-3 rounded-2xl shadow-xl text-xs font-bold border-2 w-max max-w-[220px] text-center flex flex-col items-center gap-2 pointer-events-auto ${isDarkMode ? 'bg-white text-black border-neutral-200' : 'bg-neutral-900 text-white border-neutral-800'}`}
                  >
                    <span>{globalLang === 'english' ? 'Tap for Dark/Light mode' : 'Dark/Light mode maathikka itha tap pannunga'}</span>
                    <button 
                      onClick={dismissFinalHints}
                      className={`px-4 py-2 text-[10px] font-black uppercase tracking-widest rounded-full transition-transform active:scale-95 ${
                        isDarkMode ? 'bg-black text-white hover:bg-neutral-800' : 'bg-white text-black hover:bg-neutral-200'
                      }`}
                    >
                      Done
                    </button>
                    <div className={`absolute -top-[8px] right-5 border-l-[8px] border-r-[8px] border-b-[10px] border-transparent ${isDarkMode ? 'border-b-white' : 'border-b-neutral-900'}`} />
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Info Button (Flies away like glass explosion on Dec 16 Stage 4) */}
              <motion.button 
                onClick={handleInfoClick}
                initial={{ opacity: 1, x: 0, y: 0, scale: 1, rotate: 0 }}
                animate={
                  showTimeLoop ? {
                    opacity: 0,
                    transition: { duration: 2.4, delay: 0.35, ease: 'easeOut' }
                  } : isDec16Card && lokiCrackStage >= 4 ? {
                    opacity: 0,
                    x: -200,
                    y: -180,
                    scale: 0.2,
                    rotate: -180,
                    transition: { duration: 1.2, ease: [0.15, 0.85, 0.35, 1] }
                  } : {
                    opacity: 1,
                    x: 0,
                    y: 0,
                    scale: 1,
                    rotate: 0
                  }
                }
                style={{
                  pointerEvents: showTimeLoop || (isDec16Card && lokiCrackStage >= 4) ? 'none' : 'auto'
                }}
                className={`absolute top-8 left-8 ${showTimeLoop ? 'z-[420]' : 'z-[50]'} p-3 rounded-full border-2 shadow-md ${
                  isDarkMode 
                    ? 'bg-neutral-900 border-neutral-400 text-neutral-200 hover:bg-neutral-800' 
                    : 'bg-white border-neutral-800 text-neutral-800 hover:bg-neutral-100'
                }`}
              >
                <Info size={20} />
              </motion.button>
              
              {/* Dev Datepicker Button: Always accessible (z-[150]) even during Stage 5 Multiverse Portal! */}
              {isDevMode && (
                <button 
                  onClick={(e) => {
                    e.stopPropagation();
                    if (dateInputRef.current) {
                      try {
                        dateInputRef.current.showPicker();
                      } catch (err) {
                        dateInputRef.current.focus();
                      }
                    }
                  }}
                  style={
                    showTimeLoop
                      ? { opacity: 0, pointerEvents: 'none', transition: 'opacity 2.4s ease-out 0.35s' }
                      : undefined
                  }
                  className={`absolute top-8 left-24 ${showTimeLoop ? 'z-[420]' : 'z-[250]'} p-3 rounded-full border-2 shadow-md flex items-center justify-center ${
                    isDarkMode 
                      ? 'bg-neutral-900 border-neutral-400 text-neutral-200 hover:bg-neutral-800' 
                      : 'bg-white border-neutral-800 text-neutral-800 hover:bg-neutral-100'
                  }`}
                >
                  <Calendar size={20} />
                  <input 
                    ref={dateInputRef}
                    type="date" 
                    value={`${calendarDate.getFullYear()}-${String(calendarDate.getMonth() + 1).padStart(2, '0')}-${String(calendarDate.getDate()).padStart(2, '0')}`}
                    className="absolute opacity-0 w-0 h-0 pointer-events-none"
                    min={`${actualToday.getFullYear()}-${String(actualToday.getMonth() + 1).padStart(2, '0')}-${String(actualToday.getDate()).padStart(2, '0')}`}
                    max="2027-01-01"
                    onChange={handleDevDateChange}
                  />
                </button>
              )}

              <AnimatePresence>
                {finalHintStep === 'info' && (
                  <motion.div
                    initial={{ opacity: 0, y: -10, scale: 0.8 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -10, scale: 0.8 }}
                    className={`absolute top-[85px] left-8 z-[500] px-4 py-3 rounded-2xl shadow-xl text-xs font-bold border-2 w-max max-w-[220px] text-center flex flex-col items-center gap-2 pointer-events-auto ${isDarkMode ? 'bg-white text-black border-neutral-200' : 'bg-neutral-900 text-white border-neutral-800'}`}
                  >
                    <span>{globalLang === 'english' ? 'Tap here for Calendar Info' : 'Calendar info theinjikka itha tap pannunga'}</span>
                    <button 
                      onClick={() => setFinalHintStep('theme')}
                      className={`px-4 py-2 text-[10px] font-black uppercase tracking-widest rounded-full transition-transform active:scale-95 ${
                        isDarkMode ? 'bg-black text-white hover:bg-neutral-800' : 'bg-white text-black hover:bg-neutral-200'
                      }`}
                    >
                      Next
                    </button>
                    <div className={`absolute -top-[8px] left-5 border-l-[8px] border-r-[8px] border-b-[10px] border-transparent ${isDarkMode ? 'border-b-white' : 'border-b-neutral-900'}`} />
                  </motion.div>
                )}
              </AnimatePresence>
            </>
          )}

          <AnimatePresence>
            {!isSharedCardView && showInfo && (
              <motion.div 
                initial={{ opacity: 0 }} 
                animate={{ opacity: 1 }} 
                exit={{ opacity: 0 }} 
                className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[2000] flex items-center justify-center p-6 touch-auto"
                onClick={() => setShowInfo(false)}
              >
                <motion.div 
                  initial={{ scale: 0.9, y: 20 }}
                  animate={{ scale: 1, y: 0 }}
                  exit={{ scale: 0.9, y: 20 }}
                  onClick={e => e.stopPropagation()}
                  className={`relative flex flex-col w-full max-w-sm max-h-[85vh] rounded-2xl sm:rounded-3xl p-6 sm:p-8 border-4 shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] sm:shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] ${
                    isDarkMode ? 'bg-neutral-900 border-neutral-700 text-white shadow-[6px_6px_0px_0px_rgba(255,255,255,0.1)] sm:shadow-[8px_8px_0px_0px_rgba(255,255,255,0.1)]' : 'bg-white border-neutral-900 text-black'
                  }`}
                >
                  <button 
                    onClick={() => setShowInfo(false)}
                    className="absolute top-3 right-3 sm:top-4 sm:right-4 p-2 rounded-full hover:bg-neutral-500/20 transition-colors z-[2100]"
                  >
                    <X size={20} className="sm:w-6 sm:h-6" />
                  </button>
                  <div className="relative flex items-center justify-center mb-4 sm:mb-5 mt-2 sm:mt-0 shrink-0">
                    <motion.h2 
                      onClick={handleTitleClick}
                      animate={showBubble && bubblePosition === 'top' && !hasDiscovered ? {
                        y: [0, -8, 0],
                        color: ["#22d3ee", "#a855f7", "#ec4899", "#22d3ee"],
                        textShadow: [
                          "0px 0px 15px rgba(34,211,238,0.8)", 
                          "0px 0px 15px rgba(168,85,247,0.8)", 
                          "0px 0px 15px rgba(236,72,153,0.8)",
                          "0px 0px 15px rgba(34,211,238,0.8)"
                        ]
                      } : {
                        y: 0,
                        color: isDarkMode ? "#ffffff" : "#000000",
                        textShadow: "0px 0px 0px rgba(0,0,0,0)"
                      }}
                      transition={showBubble && bubblePosition === 'top' && !hasDiscovered ? {
                        duration: 1.5,
                        repeat: Infinity,
                        ease: "easeInOut"
                      } : {
                        duration: 0.3
                      }}
                      className="relative z-[500] text-2xl sm:text-3xl font-black uppercase tracking-tight select-none cursor-pointer"
                    >
                      Countdown 2027
                    </motion.h2>

                    <SpeechBubble 
                      text={bubbleText} 
                      show={showBubble && bubblePosition === 'top'} 
                      isDarkMode={effectiveDarkMode} 
                      onNext={bubbleAction}
                      btnText={bubbleBtnText}
                      position={isShortScreen ? "relative-bottom" : "relative-top"}
                    />
                  </div>
                  
                  <div className="overflow-y-auto custom-scrollbar flex-1 pr-1 -mr-1">
                    <AnimatePresence mode="wait">
                      <motion.div 
                        key={globalLang}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 10 }}
                        transition={{ duration: 0.2 }}
                        className="space-y-5 sm:space-y-6"
                      >
                        <p className={`text-sm sm:text-base font-medium leading-relaxed select-none ${isDarkMode ? 'text-neutral-300' : 'text-neutral-700'}`}>
                          {globalLang === 'tanglish' ? (
                            <>Intha site-oda mukkiyamaana purpose enna na... 2027 kitta namma nerungittu irukkom. So, neenga notification allow panniyiruntha, daily morning unga day-a positive-a start panna ithu oru reminder-a irukkum. Unga time-a proper-a use panna oru chinna indication thaan intha site-oda purpose!</>
                          ) : (
                            <>The main purpose of this site is to remind you that we are getting closer to 2027. If you allow notifications, it will serve as a daily morning reminder to start your day positively. Ultimately, it's just a small indication to help you use your time properly!</>
                          )}
                        </p>
                        
                        <div className={`p-4 rounded-xl sm:rounded-2xl border-2 select-none ${isDarkMode ? 'border-neutral-700 bg-neutral-800' : 'border-neutral-200 bg-neutral-100'}`}>
                          <p className="text-xs sm:text-sm font-bold uppercase tracking-widest opacity-60 mb-2 leading-relaxed">
                            {globalLang === 'tanglish' 
                              ? 'Ennoda contact panna, just click my name and text me! :)' 
                              : 'To get in touch with me, just click my name and drop a text! :)'}
                          </p>
                          <a 
                            href="https://www.linkedin.com/in/sughanthan-a-k" 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="block w-fit"
                          >
                            <motion.span 
                              animate={{ opacity: [1, 0.3, 1] }}
                              transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                              className="text-xl sm:text-2xl font-black bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent hover:opacity-80"
                            >
                              Sughanthan A K
                            </motion.span>
                          </a>
                        </div>

                        <div className="pt-2 select-none">
                          <p className={`text-xs sm:text-sm font-medium mb-3 leading-relaxed ${isDarkMode ? 'text-neutral-400' : 'text-neutral-500'}`}>
                            {globalLang === 'tanglish'
                              ? 'Ungalukku intha site pudichiruntha, just unga friends-kku share pannunga...'
                              : 'If you like this site, just share it with your friends...'}
                          </p>
                          <button 
                            onClick={handleCopyLink}
                            className={`w-full flex items-center justify-center gap-2 py-3 sm:py-3.5 rounded-lg sm:rounded-xl font-bold uppercase tracking-widest text-sm transition-all active:scale-95 mb-2 ${
                              copied 
                                ? 'bg-green-500 text-white border-green-600' 
                                : isDarkMode ? 'bg-white text-black hover:bg-neutral-200' : 'bg-black text-white hover:bg-neutral-800'
                            }`}
                          >
                            {copied ? <Check size={18} /> : <Copy size={18} />}
                            {copied 
                              ? (globalLang === 'tanglish' ? 'Link Copied!' : 'Link Copied!') 
                              : (globalLang === 'tanglish' ? 'App Link Copy Pannu' : 'Copy App Link')}
                          </button>
                        </div>
                      </motion.div>
                    </AnimatePresence>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

          {!isSharedCardView && !isSharedDoomsdayEntry && !isDec16Card && !isDec17Active && doomsdaySeqPhase === 'idle' && (
            <SpeechBubble 
              text={bubbleText} 
              show={showBubble && bubblePosition !== 'top'} 
              isDarkMode={isDarkMode} 
              onNext={bubbleAction || getNextHandler()}
              btnText={bubbleBtnText}
              position={bubblePosition}
            />
          )}

          <motion.div 
            initial={tutorialState === 1 && tutorialTears === 0 ? { opacity: 0, y: 150, scale: 0.9 } : false}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 1.2, delay: 0.5, ease: [0.16, 1, 0.3, 1] }} 
            className={`relative w-full max-w-[400px] h-[60vh] min-h-[450px] flex items-center justify-center perspective-[1200px] ${
              isDec16Card && lokiCrackStage >= 5 ? 'pointer-events-none' : ''
            } ${diwaliPhase >= 1 ? 'z-[1000]' : 'z-[60]'}`}
          >
            <AnimatePresence>
                {showTimeLoop || dec31TornAway ? null : isSharedCardView ? (
                  <CalendarPage
                    key={`shared-${sharedCardData.date.getTime()}`}
                    dateText={formatDate(sharedCardData.date)}
                    daysRemaining={getDaysRemaining(sharedCardData.date)}
                    index={0}
                    isTop={true}
                    onTear={() => false}
                    onEyeClick={handleEyeClick}
                    isDarkMode={effectiveDarkMode}
                    isGandhiJayanti={sharedCardData.type === 'gandhi'}
                    isBirthday={sharedCardData.type === 'birthday'}
                    isChristmas={sharedCardData.type === 'christmas'}
                    isDevMode={isDevMode}
                    isAyudhaPooja={sharedCardData.type === 'ayudhapooja'}
                    isVijayadashami={sharedCardData.type === 'vijayadashami'}
                    onBirthdaySecret={(count) => {
                      setBirthdaySecretWishes(count);
                      setShowBirthdaySecret(true);
                    }}
                    isDiwali={sharedCardData.type === 'diwali' && diwaliRevealed}
                    forceDiwaliMode={sharedCardData.type === 'diwali' && diwaliPhase > 0}
                    diwaliPhase={sharedCardData.type === 'diwali' ? diwaliPhase : 0}
                    diwaliRevealed={sharedCardData.type === 'diwali' ? diwaliRevealed : false}
                    onCalendarReveal={() => { setDiwaliPhase(2); setTimeout(() => setDiwaliRevealed(true), 1200); }}
                    hasGandhiKey={hasGandhiKey}
                    hasCornerStar={false}
                    onStarClick={() => {}}
                    shouldAnimateStarFlight={false}
                    isTearLocked={true}
                    onShareSpecialCard={() => handleShareSpecialCard(sharedCardData.type, sharedCardData.date)}
                    globalLang={globalLang}
                    isSharedCardView={true}
                    forceShowShareHint={sharedCtaReady}
                    onCtaReady={() => setSharedCtaReady(true)}
                  />
                ) : (
                  pages.slice().reverse().map((page) => (
                    <CalendarPage onCalendarReveal={() => { setDiwaliPhase(2); setTimeout(() => setDiwaliRevealed(true), 1200); }} diwaliRevealed={diwaliRevealed} diwaliPhase={diwaliPhase} forceDiwaliMode={page.isDiwaliDay && (isSharedDiwaliInTutorial || (tutorialState === -1 && diwaliPhase > 0))}
                      key={page.id}
                      dateText={page.dateText}
                      daysRemaining={page.daysRemaining}
                      index={page.index}
                      isTop={page.index === 0}
                      onTear={handleTear}
                      onEyeClick={handleEyeClick}
                      isDarkMode={effectiveDarkMode}
                      isGandhiJayanti={page.isGandhiJayanti}
                      isBirthday={page.isBirthday}
                      isChristmas={page.isChristmas}
                      isDevMode={isDevMode}
                      isAyudhaPooja={page.isAyudhaPooja}
                      isVijayadashami={page.isVijayadashami}
                      onBirthdaySecret={(count) => {
                        setBirthdaySecretWishes(count);
                        setShowBirthdaySecret(true);
                      }}
                      isDiwali={page.isDiwali} 
                      hasGandhiKey={hasGandhiKey}
                      hasCornerStar={page.index === 0 && starVisible && !isSpecialCardDate(calendarDate) && !page.isDec17Card}
                      onStarClick={handleStarClick}
                      shouldAnimateStarFlight={shouldAnimateStarFlight}
                      isTearLocked={isTearLocked}
                      onDevTap={handleDevPillTap}
                      onDevHoldStart={handleDevPillHoldStart}
                      onDevHoldEnd={handleDevPillHoldEnd}
                      onShareSpecialCard={page.index === 0 ? () => handleShareSpecialCard(
                        page.isDec17Card ? 'doomsday' : page.isChristmas ? 'christmas' : page.isBirthday ? 'birthday' : page.isGandhiJayanti ? 'gandhi' : page.isAyudhaPooja ? 'ayudhapooja' : page.isVijayadashami ? 'vijayadashami' : 'diwali',
                        addDays(calendarDate, page.index)
                      ) : undefined}
                      globalLang={globalLang}
                      isDec16Blocked={page.index === 0 && isDec16Card}
                      isDec31Blocked={false}
                      onDec31Trigger={() => {
                        if (isDec31Card && !showDec31Ending) {
                          setShowDec31Ending(true);
                        }
                      }}
                      lokiCrackStage={page.index === 0 ? lokiCrackStage : 0}
                      activeBeams={
                        page.index === 0
                          ? (showLightToolbox && isPreviewAllMode
                              ? activePreviewBeams
                              : checkedBeams)
                          : null
                      }
                      beamTransforms={page.index === 0 ? beamTransforms : null}
                      circleRadius={circleRadius}
                      previewAllBeams={page.index === 0 && showLightToolbox && isPreviewAllMode}
                      isDec16UnderlyingHidden={page.isDec16UnderlyingHidden}
                      isDec17Card={page.isDec17Card}
                      isDec17Entrance={page.index === 0 && dec17EntranceActive}
                      doomsdaySeqPhase={page.index === 0 ? doomsdaySeqPhase : 'idle'}
                      doomsdayAdIndex={page.index === 0 ? doomsdayAdIndex : 0}
                      isDoomsdayPaused={page.index === 0 && isDoomsdayPaused}
                      onLokiCardTap={() => {
                        // Strictly allow ONLY 3 taps on Dec 16; 4th+ tap must never force-shatter early
                        if (lokiCrackStage >= 3) return;
                        if (navigator.vibrate) navigator.vibrate(30);
                        // Unlock Web Audio context + prime Doom Voice audio inside user gesture
                        if (dec16AudioCtxRef.current && dec16AudioCtxRef.current.state === 'suspended') {
                          dec16AudioCtxRef.current.resume().catch(() => {});
                        }
                        if (!doomVoiceAudioRef.current) {
                          doomVoiceAudioRef.current = new Audio(encodeURI('/Doomsday/Dooms Voice.mp3'));
                          doomVoiceAudioRef.current.preload = 'auto';
                          doomVoiceAudioRef.current.loop = false;
                        }
                        if (!doomsdayPrimedRef.current) {
                          doomsdayPrimedRef.current = true;
                          const a = doomVoiceAudioRef.current;
                          a.muted = true;
                          a.play().then(() => {
                            a.pause();
                            a.currentTime = 0;
                            a.muted = false;
                          }).catch(() => {
                            a.muted = false;
                            doomsdayPrimedRef.current = false;
                          });
                        }

                        const nextStage = lokiCrackStage + 1;
                        if (nextStage === 1) {
                          playDec16TapAudio(1);
                        } else if (nextStage === 2) {
                          playDec16TapAudio(2);
                        } else if (nextStage === 3) {
                          playDec16TapAudio(3);
                          clearLaserBeamTimers();
                          // Exact 11 beam delays from LokiTimelineCrack.jsx (in ms) with rising intensity & random pitch!
                          const beamDelays = [150, 700, 1150, 1500, 1800, 2050, 2250, 2420, 2560, 2680, 2780];
                          beamDelays.forEach((delayMs, idx) => {
                            const t = setTimeout(() => {
                              const vol = 0.65 + (idx / (beamDelays.length - 1)) * 0.35;
                              const basePitch = 0.92 + (idx / (beamDelays.length - 1)) * 0.22;
                              playRandomPitchLaserBeam(vol, basePitch);
                            }, delayMs);
                            laserBeamTimersRef.current.push(t);
                          });

                          setIsDarkMode(true);
                          localStorage.setItem('isDarkMode', 'true');
                          if (dec16ShatterTimerRef.current) clearTimeout(dec16ShatterTimerRef.current);
                          // Tap 3: Card cracks/beams, then shatters naturally after 4.5s
                          dec16ShatterTimerRef.current = setTimeout(() => {
                            dec16ShatterTimerRef.current = null;
                            setLokiCrackStage(5);
                          }, 4500);
                        }

                        setLokiCrackStage(prev => (prev < 3 ? prev + 1 : prev));
                      }}
                    />
                  ))
                )}

                {/* Refill Animation Overlay */}
                {!isSharedCardView && refillingPages.length > 0 && refillingPages.map((page, i) => (
                  <motion.div
                    key={page.id}
                    initial={{ 
                      y: "120vh", 
                      x: (Math.random() - 0.5) * 300, 
                      rotateZ: (Math.random() - 0.5) * 60 + (Math.random() > 0.5 ? 20 : -20),
                      scale: 1.1
                    }}
                    animate={{ 
                      y: 0, 
                      x: 0, 
                      rotateZ: 0, 
                      scale: 1
                    }}
                    transition={{
                      duration: 0.6,
                      ease: [0.23, 1, 0.32, 1], // Cinematic deceleration
                      delay: i * 0.04 // Rapid dealing effect
                    }}
                    className="absolute flex items-center justify-center inset-0 pointer-events-none"
                    style={{ zIndex: 1200 + i }}
                  >
                    <CalendarPage onCalendarReveal={() => { setDiwaliPhase(2); setTimeout(() => setDiwaliRevealed(true), 1200); }} diwaliRevealed={diwaliRevealed} diwaliPhase={diwaliPhase} forceDiwaliMode={page.isDiwaliDay && (isSharedDiwaliInTutorial || (tutorialState === -1 && diwaliPhase > 0))}
                      dateText={page.dateText}
                      daysRemaining={page.daysRemaining}
                      index={0}
                      isTop={true}
                      onTear={() => {}}
                      onEyeClick={() => {}}
                      isDarkMode={effectiveDarkMode}
                      isGandhiJayanti={page.isGandhiJayanti}
                      isBirthday={page.isBirthday}
                      isDiwali={page.isDiwali} 
                      hasGandhiKey={hasGandhiKey}
                      globalLang={globalLang}
                      isTearLocked={true}
                    />
                  </motion.div>
                ))}
            </AnimatePresence>
          </motion.div>

          {/* Start Countdown 2027 Button (Reserved slot below the card for shared card view to eliminate layout shift) */}
          {isSharedCardView && (
            <div className="h-16 mt-4 flex items-center justify-center z-50 pointer-events-auto">
              <AnimatePresence>
                {sharedCtaReady && (
                  <motion.div
                    key="shared-start-countdown-cta"
                    initial={{ opacity: 0, scale: 0.88, y: 12 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.88, y: 12 }}
                    transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                    className="flex flex-col items-center"
                  >
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={handleStartCountdown}
                      className="px-6 py-3 rounded-full bg-neutral-900 text-white font-bold text-sm sm:text-base tracking-wide shadow-xl hover:bg-neutral-800 active:bg-black transition-all flex items-center gap-2.5 cursor-pointer border border-neutral-700/40"
                    >
                      <span>Start Countdown 2027</span>
                      <span className="text-amber-400 font-black text-base">➔</span>
                    </motion.button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </div>
      </div>

      {/* Special Card Link Copied Toast */}
      <AnimatePresence>
        {showShareToast && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.9 }}
            className="fixed top-8 left-1/2 -translate-x-1/2 z-[600] px-5 py-2.5 rounded-full bg-neutral-900/95 text-white text-xs sm:text-sm font-semibold tracking-wide shadow-2xl backdrop-blur-md border border-neutral-700/60 pointer-events-none flex items-center gap-2"
          >
            <span>{shareToastText}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <KeyModal 
        isOpen={showKeyModal} 
        onClose={() => {
          setShowKeyModal(false);
          setHasGandhiKey(true);
          localStorage.setItem('hasGandhiKey', 'true');
          setStarVisible(false);
          setShowBubble(false);
          setIsWaitingForKey(false);
        }} 
        globalLang={globalLang} 
      />
      <BirthdaySecretSurprise 
        isOpen={showBirthdaySecret} 
        onClose={() => setShowBirthdaySecret(false)} 
        wishesCount={birthdaySecretWishes} 
        isDarkMode={effectiveDarkMode} 
      />
      {showDiwaliEvent && (
        <DiwaliEvent 
          isDarkMode={effectiveDarkMode} 
          onBlackout={() => {
            setIsDarkMode(true);
            localStorage.setItem('isDarkMode', 'true');
          }}
          onExplode={() => setDiwaliPhase(1)} 
          onComplete={() => {
            setDiwaliRevealed(true);
            setShowDiwaliEvent(false);
            if (!isDevMode && !isSharedCardView) localStorage.setItem('diwaliEventDone_2026', 'true');
          }} 
        />
      )}

      {/* SINGLE UNIFIED MASTER LIGHT TOOLBOX (Shortcut: Shift + T) */}
      {showLightToolbox && (
        <LokiLightMasterToolbox
          checkedBeams={checkedBeams}
          onToggleCheckBeam={handleToggleCheckBeam}
          activePreviewBeams={activePreviewBeams}
          onTogglePreviewBeam={handleTogglePreviewBeam}
          onAllPreviewOn={handleAllPreviewOn}
          onAllPreviewOff={handleAllPreviewOff}
          isPreviewAllMode={isPreviewAllMode}
          onTogglePreviewAllMode={() => setIsPreviewAllMode(p => !p)}
          beamTransforms={beamTransforms}
          onUpdateBeamTransform={handleUpdateBeamTransform}
          onResetBeamTransform={handleResetBeamTransform}
          circleRadius={circleRadius}
          onChangeCircleRadius={handleChangeCircleRadius}
          onLockConfiguration={handleLockConfiguration}
          onClose={() => setShowLightToolbox(false)}
        />
      )}
      {/* 45s Doomsday Emerald Cloud Tunnel VFX (14..1 reverse images) + 46th sec Scatter Explosion */}
      <DoomsdayTunnelVFX
        active={doomsdaySeqPhase === 'tunnel' || doomsdaySeqPhase === 'tunnelExplode'}
        exploding={doomsdaySeqPhase === 'tunnelExplode'}
        preload={isDec16Card || doomsdaySeqPhase !== 'idle'}
        paused={isDoomsdayPaused}
      />

      {/* Dec 31 Final Ending — simple heartfelt Golden Key unlock & thank-you message */}
      <Dec31FinalEnding
        isOpen={showDec31Ending || isDec31FinishedNormal || showKeyTunerMode}
        startAtCard={isDec31FinishedNormal && !showDec31Ending && !showKeyTunerMode}
        hasKey={hasGandhiKey || isDevMode || showKeyTunerMode}
        isDarkMode={effectiveDarkMode}
        globalLang={globalLang}
        forceOpenKeyTuner={showKeyTunerMode}
        onCloseKeyTuner={() => setShowKeyTunerMode(false)}
        onDoorUnlocked={() => {
          if (!isDevMode && !showKeyTunerMode) {
            try {
              localStorage.setItem('dec31DoorUnlocked_2026', 'true');
              localStorage.setItem('lastTornDate', new Date(2027, 0, 1).getTime().toString());
            } catch {}
          }
        }}
      />

      {/* Dec 31 New Year Time Loop Experience (safely preserved, accessible via Shift+N Dev Toolbox) */}
      <AnimatePresence>
        {showTimeLoop && (
          <TimeLoopExperience
            active={showTimeLoop}
            isDarkMode={effectiveDarkMode}
            initialStage={timeLoopInitialStage}
            stageJumpNonce={timeLoopJumpNonce}
            devPlanetJump={timeLoopDevPlanet}
            onClose={() => {
              setShowTimeLoop(false);
            }}
          />
        )}
      </AnimatePresence>

      {/* New Year Time Travel Dev Toolbox (Shortcut: Shift + N — zero UI when closed!) */}
      <AnimatePresence>
        {showNewYearToolbox && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.2 }}
            className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[600] flex flex-col items-center gap-2 px-4 py-3 rounded-2xl bg-neutral-950/90 border border-cyan-400/35 backdrop-blur-md shadow-[0_12px_40px_rgba(0,0,0,0.75)] text-white select-none"
          >
            <div className="flex items-center gap-2 w-full justify-between">
              <span className="text-[10px] font-black tracking-[0.22em] uppercase text-cyan-300">
                Time Travel · Shift+N
              </span>
              <div className="flex items-center gap-1.5">
                {showTimeLoop && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowTimeLoop(false);
                      setTimeLoopDevPlanet(null);
                    }}
                    className="px-2 py-0.5 rounded-full bg-white/10 hover:bg-white/20 text-[10px] font-bold text-white/80 cursor-pointer"
                  >
                    Exit
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowNewYearToolbox(false)}
                  className="px-2 py-0.5 rounded-full bg-white/10 hover:bg-white/20 text-[11px] font-bold text-white/80 cursor-pointer"
                  aria-label="Close Time Travel tool"
                >
                  ×
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setTimeLoopInitialStage('rewind');
                  setTimeLoopDevPlanet(null);
                  setTimeLoopJumpNonce((n) => n + 1);
                  setShowTimeLoop(true);
                }}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
                  showTimeLoop && timeLoopInitialStage === 'rewind'
                    ? 'bg-amber-500/25 border-amber-400/70 text-amber-200'
                    : 'bg-white/10 border-white/15 hover:bg-white/20 text-white/90'
                }`}
              >
                Stage 1 · Rewind
              </button>
              <button
                type="button"
                onClick={() => {
                  setTimeLoopInitialStage('galaxy');
                  setTimeLoopDevPlanet(null);
                  setTimeLoopJumpNonce((n) => n + 1);
                  setShowTimeLoop(true);
                }}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
                  showTimeLoop && timeLoopInitialStage === 'galaxy'
                    ? 'bg-cyan-500/25 border-cyan-400/70 text-cyan-200'
                    : 'bg-white/10 border-white/15 hover:bg-white/20 text-white/90'
                }`}
              >
                Stage 2 · Direct Galaxy
              </button>
            </div>

            {/* Quick 1-click planet jump dots (Orange -> Green -> Violet -> Yellow -> Red -> Blue) */}
            <div className="flex items-center gap-2 pt-0.5">
              {[
                { idx: 0, label: 'Orange', color: '#f97316' },
                { idx: 1, label: 'Green',  color: '#14b8a6' },
                { idx: 2, label: 'Violet', color: '#a855f7' },
                { idx: 3, label: 'Yellow', color: '#f59e0b' },
                { idx: 4, label: 'Red',    color: '#e11d48' },
                { idx: 5, label: 'Blue',   color: '#38bdf8' },
              ].map((p) => (
                <button
                  key={p.idx}
                  type="button"
                  title={`Jump to Planet ${p.idx + 1}: ${p.label}`}
                  onClick={() => {
                    setTimeLoopInitialStage('galaxy');
                    setShowTimeLoop(true);
                    setTimeLoopDevPlanet({ idx: p.idx, nonce: Date.now() });
                  }}
                  style={{ backgroundColor: p.color }}
                  className="w-5 h-5 rounded-full border border-white/50 hover:scale-125 active:scale-95 transition cursor-pointer shadow-[0_0_8px_rgba(255,255,255,0.25)]"
                />
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Final Green Explosion Flash when Dooms Voice finishes */}
      {doomsdaySeqPhase === 'flashFinale' && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 1, 0.85, 0] }}
          transition={{ duration: 0.9, times: [0, 0.12, 0.35, 1], ease: 'easeOut' }}
          className="fixed inset-0 z-[300] pointer-events-none bg-[radial-gradient(circle_at_center,_#ffffff_0%,_#6ee7b7_35%,_#10b981_70%,_#000000_100%)]"
        />
      )}

      {/* 4 intermittent distinct UI glitches over ~3.8s after Dec 16 shatters, before Dec 17 appears */}
      {postShatterGlitchStage > 0 && (
        <div className="fixed inset-0 z-[250] pointer-events-none overflow-hidden">
          {postShatterGlitchStage === 1 && (
            <>
              <div
                className="absolute inset-0 bg-emerald-400/15 mix-blend-screen"
                style={{
                  backgroundImage: 'repeating-linear-gradient(0deg, rgba(16,185,129,0.4) 0px, rgba(16,185,129,0.4) 2px, transparent 2px, transparent 8px)',
                }}
              />
              <div className="absolute top-[25%] left-0 right-0 h-5 bg-cyan-300/40 -translate-x-4 skew-x-12" />
            </>
          )}
          {postShatterGlitchStage === 2 && (
            <>
              <div className="absolute inset-0 bg-cyan-400/15 mix-blend-difference" />
              <div className="absolute top-[52%] left-0 right-0 h-10 bg-emerald-400/35 translate-x-6 -skew-x-6" />
              <div className="absolute top-[18%] left-0 right-0 h-3 bg-white/45 -translate-x-5" />
            </>
          )}
          {postShatterGlitchStage === 3 && (
            <>
              <div
                className="absolute inset-0 bg-emerald-500/20 mix-blend-screen"
                style={{
                  backgroundImage: 'repeating-linear-gradient(90deg, rgba(16,185,129,0.25) 0px, transparent 4px, rgba(34,211,238,0.25) 8px, transparent 14px)',
                }}
              />
              <div className="absolute top-[70%] left-0 right-0 h-7 bg-emerald-300/45 -translate-x-3" />
            </>
          )}
          {postShatterGlitchStage === 4 && (
            <>
              <div
                className="absolute inset-0 bg-white/15 mix-blend-screen"
                style={{
                  backgroundImage: 'repeating-linear-gradient(0deg, rgba(34,211,238,0.45) 0px, rgba(34,211,238,0.45) 3px, transparent 3px, transparent 6px, rgba(16,185,129,0.4) 6px, rgba(16,185,129,0.4) 9px, transparent 9px, transparent 14px)',
                }}
              />
              <div className="absolute top-[38%] left-0 right-0 h-12 bg-emerald-400/40 translate-x-4 skew-x-6" />
            </>
          )}
        </div>
      )}

      {/* Fullscreen Doomsday overlay disabled */}
      {false && (isDec16Card || doomsdayMediaPhase !== 'idle') && (
        <div
          onClick={() => {
            if (doomsdayMediaPhase === 'video' && doomsdayNeedsUnmute && doomsdayVideoRef.current) {
              doomsdayVideoRef.current.muted = false;
              setDoomsdayNeedsUnmute(false);
            }
          }}
          className={
            doomsdayMediaPhase === 'video'
              ? 'fixed inset-0 z-[200] bg-black flex items-center justify-center'
              : 'fixed inset-0 z-[-1] opacity-0 pointer-events-none'
          }
        >
          <video
            ref={doomsdayVideoRef}
            src={encodeURI('/Doomsday/Avengers Doomsday - Dec 17.mp4')}
            playsInline
            webkit-playsinline="true"
            preload="auto"
            controls={false}
            disablePictureInPicture
            disableRemotePlayback
            controlsList="nodownload nofullscreen noremoteplayback"
            tabIndex={-1}
            onTimeUpdate={(e) => {
              if (doomsdayMediaPhase === 'video' && e.currentTarget.currentTime >= 66) {
                doomsdayPhaseRef.current = 'audioOnly';
                setDoomsdayMediaPhase('audioOnly');
                setDec17EntranceActive(true);
                setCalendarDate(prev => addDays(prev, 1));
                setLokiCrackStage(0);
              }
            }}
            onEnded={() => {
              doomsdayPhaseRef.current = 'idle';
              setDoomsdayMediaPhase('idle');
              setDoomsdayNeedsUnmute(false);
            }}
            className="doomsday-raw-video w-full h-full object-contain pointer-events-none select-none"
          />

          {doomsdayMediaPhase === 'video' && doomsdayNeedsUnmute && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                if (doomsdayVideoRef.current) {
                  doomsdayVideoRef.current.muted = false;
                  setDoomsdayNeedsUnmute(false);
                }
              }}
              className="absolute bottom-8 right-8 z-[210] px-4 py-2 rounded-full bg-white/15 text-white text-xs font-semibold border border-white/30"
            >
              Tap for sound
            </button>
          )}
        </div>
      )}
    </>
  );
}

export default App;

