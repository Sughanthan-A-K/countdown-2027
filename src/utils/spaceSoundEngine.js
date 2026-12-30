// Lightweight procedural Web Audio sound & planet ambience engine for Countdown 2027
// - Crisp card-snap SFX, thunder flashes, mechanical clock ticks & Time Machine hum
// - Smooth crossfaded ambience beds per scene ('galaxy' | 'orange' | 'green' | 'off')
// - Zero external files, zero idle CPU when stopped, safe on mobile browsers

let sharedCtx = null;
let noiseBuffer = null;

// Active ambience nodes for clean crossfade & teardown
let activeScene = 'off';
let activeNodes = null;
let activeMasterGain = null;

function getCtx() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!sharedCtx) sharedCtx = new AudioCtx();
    if (sharedCtx.state === 'suspended') {
      sharedCtx.resume().catch(() => {});
    }
    return sharedCtx;
  } catch {
    return null;
  }
}

function getNoiseBuffer(ctx) {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) return noiseBuffer;
  const len = Math.floor(ctx.sampleRate * 2.5);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  // Soft pink-ish noise so wind, thunder & paper snaps feel warm & natural
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  for (let i = 0; i < len; i += 1) {
    const white = Math.random() * 2 - 1;
    b0 = 0.997 * b0 + white * 0.029;
    b1 = 0.985 * b1 + white * 0.032;
    b2 = 0.95 * b2 + white * 0.048;
    data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.18) * 1.45));
  }
  noiseBuffer = buf;
  return buf;
}

export function unlockSpaceAudio() {
  getCtx();
}

// Tactile card-snap / flip landing sound ("dappu dappu")
export function playCardSnap(speedFactor = 0.3) {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const f = Math.max(0, Math.min(1, speedFactor));
    const jitter = 0.92 + Math.random() * 0.16;

    // 1. Short crisp paper flutter/slap
    const src = ctx.createBufferSource();
    src.buffer = getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime((1250 + f * 950) * jitter, now);
    bp.Q.setValueAtTime(1.6, now);

    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.0001, now);
    ng.gain.linearRampToValueAtTime(0.075 - f * 0.02, now + 0.004);
    ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.048);

    src.connect(bp);
    bp.connect(ng);
    ng.connect(ctx.destination);
    src.start(now, Math.random() * 1.5, 0.06);

    // 2. Subtle woody card-stack thud
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime((165 + f * 55) * jitter, now);
    osc.frequency.exponentialRampToValueAtTime(68, now + 0.036);

    const og = ctx.createGain();
    og.gain.setValueAtTime(0.0001, now);
    og.gain.linearRampToValueAtTime(0.045 - f * 0.012, now + 0.003);
    og.gain.exponentialRampToValueAtTime(0.0001, now + 0.042);

    osc.connect(og);
    og.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.048);
  } catch {}
}

// Crisp precision mechanical clock tick (syncs to Time Machine clockSpeed!)
export function playClockTick(speed = 1) {
  const ctx = getCtx();
  if (!ctx || speed <= 0.05) return;
  try {
    const now = ctx.currentTime;
    const alt = Math.random() > 0.5 ? 1.0 : 0.86;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime((1520 + Math.min(3.5, speed) * 240) * alt, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.024);

    const g = ctx.createGain();
    const vol = Math.min(0.04, 0.02 + speed * 0.005);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);

    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.032);
  } catch {}
}

// Background thunder flash electric snap + distant rumble
export function playThunderFlash(heavy = false) {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const dur = heavy ? 1.25 : 0.62;

    // Electric crack transient
    const crack = ctx.createBufferSource();
    crack.buffer = getNoiseBuffer(ctx);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(1400, now);
    const cg = ctx.createGain();
    cg.gain.setValueAtTime(heavy ? 0.09 : 0.045, now);
    cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);
    crack.connect(hp);
    hp.connect(cg);
    cg.connect(ctx.destination);
    crack.start(now, Math.random() * 1.2, 0.1);

    // Warm rolling thunder rumble
    const rumble = ctx.createBufferSource();
    rumble.buffer = getNoiseBuffer(ctx);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(heavy ? 240 : 190, now);
    lp.frequency.exponentialRampToValueAtTime(62, now + dur);
    const rg = ctx.createGain();
    rg.gain.setValueAtTime(0.0001, now);
    rg.gain.linearRampToValueAtTime(heavy ? 0.14 : 0.068, now + 0.045);
    rg.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    rumble.connect(lp);
    lp.connect(rg);
    rg.connect(ctx.destination);
    rumble.start(now, Math.random() * 1.0, dur + 0.05);
  } catch {}
}

// Time Machine smooth mechanical turbine hum as it wakes up
export function playMachineSpinUp() {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(62, now);
    osc.frequency.exponentialRampToValueAtTime(215, now + 2.2);

    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(124, now);
    osc2.frequency.exponentialRampToValueAtTime(322, now + 2.2);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(260, now);
    filter.frequency.exponentialRampToValueAtTime(680, now + 2.2);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.042, now + 0.55);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.45);

    osc.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc2.start(now);
    osc.stop(now + 2.5);
    osc2.stop(now + 2.5);
  } catch {}
}

function stopNodes(nodes, masterGain, fadeSec = 0.9) {
  if (!nodes || !masterGain || !sharedCtx) return;
  try {
    const now = sharedCtx.currentTime;
    masterGain.gain.cancelScheduledValues(now);
    masterGain.gain.setValueAtTime(Math.max(0.0001, masterGain.gain.value), now);
    masterGain.gain.exponentialRampToValueAtTime(0.0001, now + fadeSec);
    setTimeout(() => {
      nodes.forEach((n) => {
        try { n.stop?.(); } catch {}
        try { n.disconnect?.(); } catch {}
      });
      try { masterGain.disconnect(); } catch {}
    }, Math.ceil((fadeSec + 0.15) * 1000));
  } catch {}
}

// Unique crossfaded ambience bed per scene: 'galaxy' | 'orange' | 'green' | 'off'
export function setSpaceAmbience(scene) {
  if (scene === activeScene) return;
  const prevNodes = activeNodes;
  const prevGain = activeMasterGain;
  activeNodes = null;
  activeMasterGain = null;
  activeScene = scene;

  if (prevNodes && prevGain) {
    stopNodes(prevNodes, prevGain, scene === 'off' ? 0.65 : 1.15);
  }
  if (scene === 'off') return;

  const ctx = getCtx();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, now);
    master.connect(ctx.destination);
    const nodes = [];

    if (scene === 'galaxy') {
      // Serene vast deep-space harmonic pad + airy shimmer
      const freqs = [55, 82.41, 110.2];
      freqs.forEach((fq, i) => {
        const osc = ctx.createOscillator();
        const og = ctx.createGain();
        osc.type = i === 1 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(fq, now);
        og.gain.setValueAtTime(i === 0 ? 0.045 : i === 1 ? 0.022 : 0.016, now);
        osc.connect(og);
        og.connect(master);
        osc.start(now);
        nodes.push(osc, og);
      });

      const shimmer = ctx.createBufferSource();
      shimmer.buffer = getNoiseBuffer(ctx);
      shimmer.loop = true;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(640, now);
      bp.Q.setValueAtTime(2.4, now);
      const lfo = ctx.createOscillator();
      const lfoG = ctx.createGain();
      lfo.frequency.setValueAtTime(0.08, now);
      lfoG.gain.setValueAtTime(220, now);
      lfo.connect(lfoG);
      lfoG.connect(bp.frequency);
      lfo.start(now);
      const sg = ctx.createGain();
      sg.gain.setValueAtTime(0.022, now);
      shimmer.connect(bp);
      bp.connect(sg);
      sg.connect(master);
      shimmer.start(now);
      nodes.push(shimmer, bp, lfo, lfoG, sg);

      master.gain.linearRampToValueAtTime(0.85, now + 1.8);
    } else if (scene === 'orange') {
      // Eerie alien desert wind + warm volcanic sub-rumble
      const wind = ctx.createBufferSource();
      wind.buffer = getNoiseBuffer(ctx);
      wind.loop = true;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(310, now);
      bp.Q.setValueAtTime(1.5, now);

      const lfo = ctx.createOscillator();
      const lfoG = ctx.createGain();
      lfo.frequency.setValueAtTime(0.11, now);
      lfoG.gain.setValueAtTime(135, now);
      lfo.connect(lfoG);
      lfoG.connect(bp.frequency);
      lfo.start(now);

      const wg = ctx.createGain();
      wg.gain.setValueAtTime(0.048, now);
      wind.connect(bp);
      bp.connect(wg);
      wg.connect(master);
      wind.start(now);

      const rumble = ctx.createOscillator();
      rumble.type = 'sine';
      rumble.frequency.setValueAtTime(46, now);
      const rg = ctx.createGain();
      rg.gain.setValueAtTime(0.036, now);
      rumble.connect(rg);
      rg.connect(master);
      rumble.start(now);

      nodes.push(wind, bp, lfo, lfoG, wg, rumble, rg);
      master.gain.linearRampToValueAtTime(0.9, now + 1.6);
    } else if (scene === 'green') {
      // Gentle ocean-forest alien breeze + crystalline airy chord (ready for Green chapter!)
      const breeze = ctx.createBufferSource();
      breeze.buffer = getNoiseBuffer(ctx);
      breeze.loop = true;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(520, now);
      bp.Q.setValueAtTime(1.1, now);
      const bg = ctx.createGain();
      bg.gain.setValueAtTime(0.028, now);
      breeze.connect(bp);
      bp.connect(bg);
      bg.connect(master);
      breeze.start(now);

      [130.81, 196.0].forEach((fq) => {
        const o = ctx.createOscillator();
        o.type = 'sine';
        o.frequency.setValueAtTime(fq, now);
        const og = ctx.createGain();
        og.gain.setValueAtTime(0.012, now);
        o.connect(og);
        og.connect(master);
        o.start(now);
        nodes.push(o, og);
      });

      nodes.push(breeze, bp, bg);
      master.gain.linearRampToValueAtTime(0.85, now + 1.5);
    }

    activeNodes = nodes;
    activeMasterGain = master;
  } catch {}
}
