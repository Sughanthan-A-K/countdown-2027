// Lightweight Web Speech API hero dubbing engine for English subtitles
// Fixed for Chrome/Windows/Mobile bugs:
// - Never calls cancel() synchronously right before speak() (Chrome silently drops it!)
// - Stores active utterance in a module ref so GC never kills it mid-sentence
// - Always calls resume() before speak() to wake paused Chrome synth engine
// - Speaks English ONLY (never reads Romanized Tanglish with an English voice!)

let cachedVoice = null;
let voicesListenerBound = false;
let activeUtter = null;
let pendingSpeakTimer = null;
let primedOnce = false;

const PREFERRED_MALE_HINTS = [
  'natural',
  'neural',
  'online',
  'google uk english male',
  'google us english',
  'guy',
  'andrew',
  'brian',
  'ryan',
  'christopher',
  'eric',
  'steffan',
  'davis',
  'daniel',
  'oliver',
  'george',
  'alex',
  'aaron',
  'arthur',
  'david',
  'mark',
  'fred',
  'male',
];

function scoreVoice(v) {
  if (!v || !v.lang) return -1;
  const lang = v.lang.toLowerCase();
  if (!lang.startsWith('en')) return -1;

  const name = (v.name || '').toLowerCase();
  let score = 10;

  if (lang === 'en-us' || lang === 'en-gb') score += 8;
  else if (lang === 'en-in') score += 6;

  if (name.includes('natural') || name.includes('neural')) score += 45;
  if (name.includes('online')) score += 18;
  if (name.includes('google uk english male')) score += 30;
  if (name.includes('google us english')) score += 24;

  for (let i = 0; i < PREFERRED_MALE_HINTS.length; i += 1) {
    if (name.includes(PREFERRED_MALE_HINTS[i])) {
      score += 20 - Math.min(12, i);
      break;
    }
  }

  if (/\b(female|samantha|victoria|karen|zira|aria|jenny|sara|maya|tessa|moira|libby|sonia|natasha)\b/i.test(name)) {
    score -= 22;
  }
  return score;
}

function getSynth() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  return window.speechSynthesis;
}

function pickBestHeroVoice() {
  const synth = getSynth();
  if (!synth) return null;
  const voices = synth.getVoices();
  if (!voices || voices.length === 0) return cachedVoice;

  let best = null;
  let bestScore = -1;
  for (let i = 0; i < voices.length; i += 1) {
    const s = scoreVoice(voices[i]);
    if (s > bestScore) {
      bestScore = s;
      best = voices[i];
    }
  }
  if (best) cachedVoice = best;
  return cachedVoice;
}

function ensureVoicesReady() {
  const synth = getSynth();
  if (!synth) return;
  pickBestHeroVoice();
  if (!voicesListenerBound && typeof synth.addEventListener === 'function') {
    voicesListenerBound = true;
    synth.addEventListener('voiceschanged', () => {
      pickBestHeroVoice();
    });
  }
}

export function unlockHeroVoice() {
  ensureVoicesReady();
  const synth = getSynth();
  if (!synth) return;
  try {
    if (synth.paused) synth.resume();
    if (!primedOnce) {
      primedOnce = true;
      const p = new SpeechSynthesisUtterance(' ');
      p.volume = 0;
      p.rate = 2;
      p.lang = 'en-US';
      activeUtter = p;
      p.onend = () => { if (activeUtter === p) activeUtter = null; };
      p.onerror = () => { if (activeUtter === p) activeUtter = null; };
      synth.speak(p);
    }
  } catch {}
}

export function stopHeroVoice() {
  if (pendingSpeakTimer) {
    clearTimeout(pendingSpeakTimer);
    pendingSpeakTimer = null;
  }
  activeUtter = null;
  const synth = getSynth();
  if (!synth) return;
  try {
    if (synth.speaking || synth.pending) synth.cancel();
  } catch {}
}

function cleanForSpeech(text) {
  return String(text || '')
    .replace(/…/g, ', ')
    .replace(/—/g, ', ')
    .replace(/\s+/g, ' ')
    .trim();
}

function detectEmotion(rawText) {
  const lower = String(rawText || '').toLowerCase().trim();
  if (/^oh[,\s]+(oh\s+)?no[.!]*$/.test(lower)) return 'whisper';
  if (/(stop|hold on|crash|gravity|no,\s*no|shit|flying away|gone|falling)/.test(lower)) return 'panic';
  if (/\?!|what|who is|glitching|backwards|four billion|galaxy/.test(lower)) return 'shock';
  return 'calm';
}

const EMOTION_PARAMS = {
  whisper: { rate: 0.86, pitch: 0.86, volume: 0.85 },
  calm:    { rate: 0.94, pitch: 0.92, volume: 1.0 },
  shock:   { rate: 1.01, pitch: 0.99, volume: 1.0 },
  panic:   { rate: 1.09, pitch: 1.04, volume: 1.0 },
};

export function speakHeroLine(text, options = {}) {
  const synth = getSynth();
  if (!synth) return;
  const cleaned = cleanForSpeech(text);
  if (!cleaned) return;

  if (pendingSpeakTimer) {
    clearTimeout(pendingSpeakTimer);
    pendingSpeakTimer = null;
  }

  ensureVoicesReady();

  const doSpeak = () => {
    try {
      if (synth.paused) synth.resume();
      const voice = cachedVoice || pickBestHeroVoice();
      const emotion = options.emotion || detectEmotion(text);
      const preset = EMOTION_PARAMS[emotion] || EMOTION_PARAMS.calm;

      const utter = new SpeechSynthesisUtterance(cleaned);
      utter.lang = voice?.lang || 'en-US';
      if (voice) utter.voice = voice;
      utter.rate = options.rate ?? preset.rate;
      utter.pitch = options.pitch ?? preset.pitch;
      utter.volume = options.volume ?? preset.volume;

      activeUtter = utter;
      utter.onend = () => { if (activeUtter === utter) activeUtter = null; };
      utter.onerror = () => { if (activeUtter === utter) activeUtter = null; };
      synth.speak(utter);
    } catch {}
  };

  // Critical Chrome bug fix: wait ~65ms after cancel() before calling speak()!
  try {
    if (options.interrupt !== false && (synth.speaking || synth.pending)) {
      synth.cancel();
      pendingSpeakTimer = setTimeout(() => {
        pendingSpeakTimer = null;
        doSpeak();
      }, 65);
      return;
    }
  } catch {}

  doSpeak();
}
