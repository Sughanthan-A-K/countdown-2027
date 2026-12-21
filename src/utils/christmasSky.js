// Smooth 24-hour Christmas sky, sun, moon, and contrast interpolation helper

const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = (v) => Math.max(0, Math.min(1, v));

const hexToRgb = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

const lerpColor = (c1, c2, t) => {
  const [r1, g1, b1] = hexToRgb(c1);
  const [r2, g2, b2] = hexToRgb(c2);
  const r = Math.round(lerp(r1, r2, t));
  const g = Math.round(lerp(g1, g2, t));
  const b = Math.round(lerp(b1, b2, t));
  return `rgb(${r}, ${g}, ${b})`;
};

// Keyframes across 0.0..24.0 hours
const SKY_KEYS = [
  { h: 0.0,  sky: ['#030916', '#07192d', '#0b2a3c', '#071722'], hillBack: '#94a3b8', hillFront: '#dbeafe', forestFar: '#071e26', forestNear: '#092a2f', forestHighlight: '#1e4b4d', driftTop: '#1e3246', driftBot: '#050c17', stars: 1.0, clouds: 0.0, daylight: 0.0 },
  { h: 4.8,  sky: ['#040b1a', '#091c34', '#0f2d46', '#091926'], hillBack: '#94a3b8', hillFront: '#dbeafe', forestFar: '#09222a', forestNear: '#0b2e33', forestHighlight: '#225252', driftTop: '#1e3246', driftBot: '#050c17', stars: 0.95, clouds: 0.05, daylight: 0.0 },
  { h: 6.2,  sky: ['#1e325c', '#5b4b7a', '#d97757', '#fed7aa'], hillBack: '#cbd5e1', hillFront: '#fde6d2', forestFar: '#274c45', forestNear: '#1a4236', forestHighlight: '#3d7a60', driftTop: '#334155', driftBot: '#0f172a', stars: 0.25, clouds: 0.45, daylight: 0.45 },
  { h: 8.0,  sky: ['#2563a8', '#4fa3d9', '#9dd3f2', '#e0f2fe'], hillBack: '#cbd5e1', hillFront: '#f1f5f9', forestFar: '#2f6f54', forestNear: '#1e5c3d', forestHighlight: '#3a8c5c', driftTop: '#476b85', driftBot: '#1c354a', stars: 0.0, clouds: 0.72, daylight: 0.9 },
  { h: 12.0, sky: ['#1d74b8', '#4daae0', '#9ad6f5', '#e6f5ff'], hillBack: '#e2e8f0', hillFront: '#f8fafc', forestFar: '#347d5b', forestNear: '#1d663e', forestHighlight: '#419e64', driftTop: '#567c96', driftBot: '#213f57', stars: 0.0, clouds: 0.78, daylight: 1.0 },
  { h: 15.8, sky: ['#266da6', '#569ec9', '#a6d2e8', '#e2eff8'], hillBack: '#cbd5e1', hillFront: '#f1f5f9', forestFar: '#2d6b52', forestNear: '#1c5939', forestHighlight: '#388758', driftTop: '#476b85', driftBot: '#1b3347', stars: 0.0, clouds: 0.68, daylight: 0.88 },
  { h: 17.5, sky: ['#1f2f57', '#7c4162', '#dc6b43', '#fdba74'], hillBack: '#cbd5e1', hillFront: '#fed7aa', forestFar: '#26443d', forestNear: '#17382e', forestHighlight: '#3a6b52', driftTop: '#323f54', driftBot: '#0e1726', stars: 0.2, clouds: 0.5, daylight: 0.42 },
  { h: 19.0, sky: ['#0c1530', '#162447', '#1e3552', '#0b1826'], hillBack: '#94a3b8', hillFront: '#cbd5e1', forestFar: '#0b242c', forestNear: '#0b2f30', forestHighlight: '#215452', driftTop: '#1f3347', driftBot: '#060e1a', stars: 0.78, clouds: 0.12, daylight: 0.06 },
  { h: 21.5, sky: ['#030916', '#07192d', '#0b2a3c', '#071722'], hillBack: '#94a3b8', hillFront: '#dbeafe', forestFar: '#071e26', forestNear: '#092a2f', forestHighlight: '#1e4b4d', driftTop: '#1e3246', driftBot: '#050c17', stars: 1.0, clouds: 0.0, daylight: 0.0 },
  { h: 24.0, sky: ['#030916', '#07192d', '#0b2a3c', '#071722'], hillBack: '#94a3b8', hillFront: '#dbeafe', forestFar: '#071e26', forestNear: '#092a2f', forestHighlight: '#1e4b4d', driftTop: '#1e3246', driftBot: '#050c17', stars: 1.0, clouds: 0.0, daylight: 0.0 },
];

export function getChristmasSkyTheme(rawHour) {
  const hour = ((rawHour % 24) + 24) % 24;

  let a = SKY_KEYS[0];
  let b = SKY_KEYS[SKY_KEYS.length - 1];
  for (let i = 0; i < SKY_KEYS.length - 1; i++) {
    if (hour >= SKY_KEYS[i].h && hour <= SKY_KEYS[i + 1].h) {
      a = SKY_KEYS[i];
      b = SKY_KEYS[i + 1];
      break;
    }
  }
  const t = b.h === a.h ? 0 : clamp01((hour - a.h) / (b.h - a.h));

  const s0 = lerpColor(a.sky[0], b.sky[0], t);
  const s1 = lerpColor(a.sky[1], b.sky[1], t);
  const s2 = lerpColor(a.sky[2], b.sky[2], t);
  const s3 = lerpColor(a.sky[3], b.sky[3], t);

  // Sun arc: rises 06:00 left -> EXACT CENTER TOP at 12:00 noon -> sets 18:00 right
  const sunU = (hour - 6) / 12;
  const sunX = 10 + sunU * 80; // % (50% at 12:00)
  const sunY = 58 - Math.sin(clamp01(sunU) * Math.PI) * 38; // % (20% at 12:00)
  let sunOpacity = 0;
  if (hour >= 5.5 && hour <= 18.5) {
    if (hour < 6.4) sunOpacity = clamp01((hour - 5.5) / 0.9);
    else if (hour > 17.6) sunOpacity = clamp01((18.5 - hour) / 0.9);
    else sunOpacity = 1;
  }

  // Moon arc: glides smoothly in a continuous natural curve from left edge (18:00) ->
  // passes iconic upper-right spot (~22:15) -> exits cleanly off the RIGHT card edge at 00:00 midnight (NO vertical drop!)
  let moonOpacity = 0;
  let moonX = -14;
  let moonY = 46;
  if (hour >= 18.0 && hour < 24.0) {
    const mu = (hour - 18.0) / 6.0; // 0 at 18:00 -> 1 at 00:00
    moonX = lerp(8, 114, mu); // smooth continuous horizontal sweep off right edge at 00:00
    moonY = 46 - Math.sin(mu * Math.PI * 0.88) * 27; // gentle graceful arch (~19% peak height)
    if (hour < 18.85) {
      moonOpacity = clamp01((hour - 18.0) / 0.85);
    } else if (hour > 23.7) {
      moonOpacity = clamp01((24.0 - hour) / 0.3);
    } else {
      moonOpacity = 1;
    }
  } else {
    moonOpacity = 0;
  }

  const daylight = lerp(a.daylight, b.daylight, t);
  let phaseLabel = 'Night';
  if (hour >= 5.2 && hour < 7.5) phaseLabel = 'Dawn';
  else if (hour >= 7.5 && hour < 16.5) phaseLabel = 'Day';
  else if (hour >= 16.5 && hour < 19.2) phaseLabel = 'Sunset';

  return {
    hour,
    phaseLabel,
    skyTopColor: s0,
    skyGradient: `linear-gradient(180deg, ${s0} 0%, ${s1} 34%, ${s2} 64%, ${s3} 100%)`,
    hillBack: lerpColor(a.hillBack, b.hillBack, t),
    hillFront: lerpColor(a.hillFront, b.hillFront, t),
    forestFar: lerpColor(a.forestFar, b.forestFar, t),
    forestNear: lerpColor(a.forestNear, b.forestNear, t),
    forestHighlight: lerpColor(a.forestHighlight, b.forestHighlight, t),
    driftTop: lerpColor(a.driftTop, b.driftTop, t),
    driftBot: lerpColor(a.driftBot, b.driftBot, t),
    starOpacity: lerp(a.stars, b.stars, t),
    cloudOpacity: lerp(a.clouds, b.clouds, t),
    daylight,
    sun: { x: sunX, y: sunY, opacity: sunOpacity },
    moon: { x: moonX, y: moonY, opacity: moonOpacity },
  };
}

export function formatHour12(rawHour) {
  const hNorm = ((rawHour % 24) + 24) % 24;
  const totalMins = Math.round(hNorm * 60) % 1440;
  const h24 = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  const ampm = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${String(h12).padStart(2, '0')}:${String(mins).padStart(2, '0')} ${ampm}`;
}
