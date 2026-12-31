// Neural AI Hero Voice Player — plays natural Microsoft Neural MP3 clips generated via edge-tts
// Voice: en-US-AndrewMultilingualNeural (warm, authentic male protagonist)
// - Zero robotic browser TTS!
// - Exact text -> MP3 clip mapping so every displayed English subtitle plays its matching clip
// - Speaks English ONLY (never reads Romanized Tanglish with an English voice!)

const CLIP_BASE = '/audio/voice';

const normalize = (s) =>
  String(s || '')
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

const CLIP_MAP = {
  // 1. Intro
  [normalize("What's happening here?")]: 'intro_01',
  [normalize('What is this machine?')]: 'intro_02',
  [normalize("Wait… it's going backwards!")]: 'intro_03',
  [normalize('Is this… time travel?')]: 'intro_04',
  [normalize("No, no! This shouldn't happen!")]: 'intro_05',
  [normalize('No, no… hold on!')]: 'intro_06',
  [normalize('Oh no')]: 'blackout_oh_no',

  // 2. Galaxy
  [normalize('Four billion years ago?!')]: 'galaxy_01',
  [normalize('Am I in a galaxy… Oh my God!')]: 'galaxy_02',
  [normalize('Wait—crystals are flying away!')]: 'galaxy_03',
  [normalize('Where are they all going?')]: 'galaxy_04',
  [normalize('All the crystals are gone!')]: 'galaxy_05',
  [normalize("This planet's gravity is pulling us in!")]: 'galaxy_06',

  // 3. Orange Planet - Free Fall
  [normalize("Oh no! Everything is glitching… I'm starting to forget who I am!")]: 'op_lang_01',
  [normalize("I'm even forgetting my language! Which one should I keep?")]: 'op_lang_02',
  [normalize('I need that Time Machine to get back home!')]: 'op_fall_intro',
  [normalize("I've got to grab it, no matter what!")]: 'op_fall_grab1',
  [normalize('Bring it a little closer… hold it tight!')]: 'op_fall_grab2',
  [normalize("Got it! Oh my God… we're going to crash!")]: 'op_fall_impact',

  // 4. Orange Planet - Landing & Machine
  [normalize('Oh my God! Where am I? What planet is this?')]: 'op_wake_1',
  [normalize("I don't know how this Time Machine got here…")]: 'op_wake_2',
  [normalize('Let me check it.')]: 'op_wake_3',
  [normalize("The Time Machine is broken! Battery is at 16%… let's try turning it on.")]: 'op_machine_tap',
  [normalize('Oh shit! Only 8% left! One more try will hit zero.')]: 'op_lever_1',
  [normalize("Oh no! It's zero now… how am I going to escape?")]: 'op_lever_2',
  [normalize("All the power is gone. Let's look around this planet.")]: 'op_lever_3',

  // 5. Finding Parts
  [normalize("A broken Monitor. Let's keep it.")]: 'op_pick_display',
  [normalize('A small Mic. Might be useful!')]: 'op_pick_mic',
  [normalize("An Antenna! Let's keep it safe.")]: 'op_pick_antenna',
  [normalize('A Chip! It can work as the motherboard.')]: 'op_pick_chip',
  [normalize('Mic, Antenna, Chip & Monitor—we can build something with these!')]: 'op_all_no_vael',
  [normalize('With these four parts, I can build a Translator!')]: 'op_all_with_vael',

  // 6. First Encounter With Vael
  [normalize("Oh no! Who is that?! I can't understand what you're saying!")]: 'op_vael_first',
  [normalize('Wait… maybe I can build a small Translator from the broken parts.')]: 'op_vael_need',
  [normalize("Let's build a Translator and translate his language!")]: 'op_vael_have',

  // 7. Translator Done
  [normalize("The Translator is ready! Let's test it!")]: 'op_build_done',

  // --- Tanglish (ta-IN-ValluvarNeural natural Tamil + English tech words!) ---
  [normalize('Inga enna nadakkudhu?')]: 'tn_intro_01',
  [normalize('Idhu enna machine?')]: 'tn_intro_02',
  [normalize('Wait… reverse-la pogudhu!')]: 'tn_intro_03',
  [normalize('Idhu… time travel-aa?')]: 'tn_intro_04',
  [normalize('Vendaam! Idhu nadakka koodaadhu!')]: 'tn_intro_05',
  [normalize('Vendaam… pidichuko!')]: 'tn_intro_06',

  [normalize('Four billion years ago-va?!')]: 'tn_galaxy_01',
  [normalize('Naan oru galaxy-la irukkena?!')]: 'tn_galaxy_02',
  [normalize('Wait—crystals veliya parakkudhu!')]: 'tn_galaxy_03',
  [normalize('Avai ellam enga pogudhu?')]: 'tn_galaxy_04',
  [normalize('Ella crystals-um poiduchu!')]: 'tn_galaxy_05',
  [normalize('Indha planet gravity nammala ilukkudhu!')]: 'tn_galaxy_06',

  [normalize('Oh no! Ellame glitch aagudhu… naan yaarune marakkudhu!')]: 'tn_op_lang_01',
  [normalize('En language-eh marakkudhu! Edha nyabagam vachikalaam?')]: 'tn_op_lang_02',

  [normalize('Veetuku poga enakku andha Time Machine venum!')]: 'tn_op_fall_intro',
  [normalize('Eppadiyaachum adha pidikkanum!')]: 'tn_op_fall_grab1',
  [normalize('Innum konjam kitta… tight-aa pidichuko!')]: 'tn_op_fall_grab2',
  [normalize('Pidichiten! Oh my God… crash aaga porom!')]: 'tn_op_fall_impact',

  [normalize('Oh my God! Naan enga irukken? Idhu enna planet?')]: 'tn_op_wake_1',
  [normalize('Indha Time Machine inga eppadi vandhuchune theriyala…')]: 'tn_op_wake_2',
  [normalize('Check panni paapom.')]: 'tn_op_wake_3',
  [normalize('Time Machine odanju pochu! Battery 16% thaan… on panni paapom.')]: 'tn_op_machine_tap',
  [normalize('Oh shit! 8% thaan irukku! Innum oru try-la zero aayidum.')]: 'tn_op_lever_1',
  [normalize('Oh no! Zero aayiduchu… eppadi thappikka porom?')]: 'tn_op_lever_2',
  [normalize('Power ellam poiduchu. Indha planet-a suthi paapom.')]: 'tn_op_lever_3',

  [normalize('Oru odanja Monitor. Eduthu vachikalaam.')]: 'tn_op_pick_display',
  [normalize('Oru chinna Mic. Use aagalaam!')]: 'tn_op_pick_mic',
  [normalize('Oru Antenna! Safe-aa vachikalaam.')]: 'tn_op_pick_antenna',
  [normalize('Oru Chip! Idha motherboard-aa use pannalaam.')]: 'tn_op_pick_chip',
  [normalize('Mic, Antenna, Chip & Monitor—idha vachi edhaachum build pannalaam!')]: 'tn_op_all_no_vael',
  [normalize('Indha naalu parts vachi oru Translator build pannalaam!')]: 'tn_op_all_with_vael',

  [normalize('Oh no! Adhu yaaru?! Nee solradhu enakku puriyala!')]: 'tn_op_vael_first',
  [normalize('Wait… andha broken parts vachi oru chinna Translator pannalaam.')]: 'tn_op_vael_need',
  [normalize('Oru Translator build panni avan language-a translate pannalaam!')]: 'tn_op_vael_have',

  [normalize('Translator ready! Ippo test panni paapom!')]: 'tn_op_build_done',
};

const audioCache = new Map();
let activeAudio = null;
let unlocked = false;

function getClipAudio(clipId) {
  let audio = audioCache.get(clipId);
  if (!audio) {
    audio = new Audio(`${CLIP_BASE}/${clipId}.mp3`);
    audio.preload = 'auto';
    audio.playsInline = true;
    audioCache.set(clipId, audio);
  }
  return audio;
}

export function unlockHeroVoice() {
  if (unlocked || typeof window === 'undefined') return;
  unlocked = true;
  // Preload opening Intro + Galaxy clips so playback starts with ZERO delay!
  const preloadIds = [
    'tn_intro_01',
    'tn_intro_02',
    'tn_intro_03',
    'tn_intro_04',
    'tn_intro_05',
    'tn_intro_06',
    'tn_blackout_oh_no',
    'tn_galaxy_01',
    'tn_galaxy_02',
  ];
  preloadIds.forEach((id) => {
    try {
      const a = getClipAudio(id);
      a.load?.();
    } catch {}
  });
}

export function stopHeroVoice() {
  if (!activeAudio) return;
  try {
    activeAudio.pause();
    activeAudio.currentTime = 0;
  } catch {}
  activeAudio = null;
}

export function speakHeroLine(text, options = {}) {
  if (typeof window === 'undefined') return;
  const clipId = options.clipId || CLIP_MAP[normalize(text)];
  if (!clipId) return;

  try {
    if (options.interrupt !== false) stopHeroVoice();
    const audio = getClipAudio(clipId);
    audio.currentTime = 0;
    audio.volume = options.volume ?? (options.emotion === 'whisper' ? 0.8 : 0.96);
    activeAudio = audio;
    const p = audio.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => {
        if (activeAudio === audio) activeAudio = null;
      });
    }
  } catch {}
}
