import React, { useEffect, useRef } from 'react';

const DOOM_RUNES = ['◈', '⟐', '⧗', '◬', '⟁', '✦', 'ᛟ', 'ᛞ', 'ᛉ', 'ᛇ', 'ᚦ', 'ᛜ', 'ᛝ'];

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const DAYS_OF_WEEK = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

// Pre-build reverse chronological past cards starting from Dec 15, 2026 backwards (15, 14, 13, 12, ...)
function buildPastCards(count = 75) {
  const list = [];
  const base = new Date(2026, 11, 15);
  const target = new Date(2027, 0, 1);
  for (let i = 0; i < count; i++) {
    const d = new Date(base.getTime() - i * 86400000);
    const daysLeft = Math.round((target.getTime() - d.getTime()) / 86400000);
    list.push({
      header: `${DAYS_OF_WEEK[d.getDay()]}, ${MONTHS[d.getMonth()]} ${d.getDate()}`,
      dayNum: d.getDate(),
      daysLeft,
    });
  }
  return list;
}

/**
 * DoomsdayTunnelVFX
 *
 * 60fps Canvas-based Avengers: Doomsday Portal Tunnel VFX:
 * - Sudden portal flash pull-in at t=0
 * - Swirling emerald Doomsday clouds + 3D tunnel + camera shake
 * - Rotating Eldritch mystic mandala rings & glowing non-emoji runes sparking here and there
 * - Past calendar cards (Dec 15, Dec 14, Dec 13, ...) pulled one-by-one into/through the vortex
 * - Crackling emerald lightning arcs & periodic digital glitch slice tears
 */
export default function DoomsdayTunnelVFX({ active, exploding = false }) {
  const canvasRef = useRef(null);
  const explodingRef = useRef(exploding);
  explodingRef.current = exploding;

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let rafId = null;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const pastCards = buildPastCards(75);
    let nextCardIndex = 0;

    // Active flying cards pulled into the tunnel one by one
    // z goes from 1.0 (near viewer / edges) -> 0.02 (sucked deep into the center portal)
    const flyingCards = [];
    let nextCardSpawnAt = 0.25;

    const spawnNextCard = () => {
      const meta = pastCards[nextCardIndex % pastCards.length];
      nextCardIndex += 1;
      const angle = (nextCardIndex * 2.35 + (Math.random() - 0.5) * 0.6) % (Math.PI * 2);
      flyingCards.push({
        meta,
        z: 1.0,
        angle,
        rot: (Math.random() - 0.5) * 0.5,
        rotSpeed: (Math.random() - 0.5) * 0.018,
        speed: 0.0048 + Math.random() * 0.0022,
      });
    };

    const rings = Array.from({ length: 18 }, (_, i) => ({
      z: i / 18,
      angle: (i * 0.7) % (Math.PI * 2),
      spin: (i % 2 === 0 ? 1 : -1) * (0.3 + (i % 4) * 0.1),
      lobes: 4 + (i % 3),
    }));

    const runes = Array.from({ length: 28 }, (_, i) => ({
      char: DOOM_RUNES[i % DOOM_RUNES.length],
      angle: Math.random() * Math.PI * 2,
      z: Math.random(),
      speed: 0.0028 + Math.random() * 0.004,
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 0.04,
      twinkleOffset: Math.random() * 10,
    }));

    const particles = Array.from({ length: 65 }, () => ({
      angle: Math.random() * Math.PI * 2,
      radius: 0.12 + Math.random() * 0.85,
      z: Math.random(),
      speed: 0.005 + Math.random() * 0.009,
      size: 1.2 + Math.random() * 2.4,
    }));

    let t = 0;
    let explodeT = 0;
    let glitchTimer = 0;
    let glitchMode = 0;
    let nextGlitchAt = 1.6;

    const drawMandala = (cx, cy, radius, rotation, alpha, hueShift = false) => {
      if (radius < 15 || alpha <= 0.02) return;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rotation);
      ctx.strokeStyle = hueShift
        ? `rgba(34, 211, 238, ${alpha})`
        : `rgba(52, 211, 153, ${alpha})`;
      ctx.lineWidth = Math.max(1, radius * 0.012);

      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.78, 0, Math.PI * 2);
      ctx.stroke();

      for (let s = 0; s < 2; s++) {
        ctx.save();
        ctx.rotate((s * Math.PI) / 4);
        ctx.strokeRect(-radius * 0.55, -radius * 0.55, radius * 1.1, radius * 1.1);
        ctx.restore();
      }

      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * radius * 0.78, Math.sin(a) * radius * 0.78);
        ctx.lineTo(Math.cos(a) * radius, Math.sin(a) * radius);
        ctx.stroke();
      }
      ctx.restore();
    };

    const drawLightning = (cx, cy, maxR, alpha) => {
      ctx.save();
      ctx.strokeStyle = `rgba(167, 243, 208, ${alpha})`;
      ctx.lineWidth = 2;
      ctx.shadowColor = '#10b981';
      ctx.shadowBlur = 14;
      const startAngle = Math.random() * Math.PI * 2;
      let x = cx + Math.cos(startAngle) * 25;
      let y = cy + Math.sin(startAngle) * 25;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let step = 1; step <= 7; step++) {
        const r = (step / 7) * maxR * 0.75;
        const jitterA = startAngle + (Math.random() - 0.5) * 0.45;
        x = cx + Math.cos(jitterA) * r;
        y = cy + Math.sin(jitterA) * r;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
    };

    const drawCalendarCard = (cx, cy, card, maxR, isGlitching) => {
      const p = Math.pow(card.z, 1.55);
      const dist = p * maxR * 0.72;
      const x = cx + Math.cos(card.angle) * dist;
      const y = cy + Math.sin(card.angle) * dist;
      const cardW = 140 * (0.14 + p * 0.85);
      const cardH = cardW * 1.33;
      const alpha = Math.min(0.95, card.z * 1.45) * (card.z < 0.08 ? card.z / 0.08 : 1);
      if (alpha <= 0.03 || cardW < 8) return;

      ctx.save();
      ctx.translate(x + (isGlitching ? (Math.random() - 0.5) * 14 : 0), y);
      ctx.rotate(card.rot);
      ctx.globalAlpha = alpha;

      const r = Math.max(3, cardW * 0.09);
      const hw = cardW / 2;
      const hh = cardH / 2;

      // Card body
      ctx.fillStyle = '#0d0f0e';
      ctx.strokeStyle = isGlitching ? 'rgba(34, 211, 238, 0.9)' : 'rgba(52, 211, 153, 0.75)';
      ctx.lineWidth = Math.max(1, cardW * 0.015);
      ctx.beginPath();
      ctx.roundRect(-hw, -hh, cardW, cardH, r);
      ctx.fill();
      ctx.stroke();

      // Top binder rings
      const ringW = cardW * 0.14;
      const ringH = cardH * 0.035;
      ctx.fillStyle = '#171717';
      ctx.fillRect(-hw * 0.65, -hh - ringH * 0.6, ringW, ringH);
      ctx.fillRect(hw * 0.65 - ringW, -hh - ringH * 0.6, ringW, ringH);

      // Header date text
      ctx.fillStyle = 'rgba(167, 243, 208, 0.9)';
      ctx.font = `bold ${Math.max(5, Math.round(cardW * 0.085))}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(card.meta.header, 0, -hh * 0.58);

      // Big countdown days number
      ctx.fillStyle = '#ffffff';
      ctx.font = `900 ${Math.max(8, Math.round(cardW * 0.36))}px sans-serif`;
      ctx.fillText(`${card.meta.daysLeft}`, 0, 0);

      // Sub label
      ctx.fillStyle = 'rgba(52, 211, 153, 0.85)';
      ctx.font = `bold ${Math.max(4, Math.round(cardW * 0.065))}px sans-serif`;
      ctx.fillText('TO REACH 2027', 0, hh * 0.62);

      ctx.restore();
    };

    const render = () => {
      t += 0.016;
      const w = window.innerWidth;
      const h = window.innerHeight;
      const cx = w / 2;
      const cy = h / 2;
      const maxR = Math.hypot(cx, cy) * 1.15;

      // Spawn past cards one by one into the tunnel (stop spawning once exploding)
      const isExploding = explodingRef.current;
      if (isExploding) {
        explodeT += 0.016;
      } else if (t >= nextCardSpawnAt) {
        spawnNextCard();
        nextCardSpawnAt = t + 0.48;
      }

      if (t >= nextGlitchAt) {
        glitchMode = Math.floor(Math.random() * 3) + 1;
        glitchTimer = 0.22 + Math.random() * 0.24;
        nextGlitchAt = t + 1.8 + Math.random() * 2.2;
      }
      if (glitchTimer > 0) {
        glitchTimer -= 0.016;
        if (glitchTimer <= 0) glitchMode = 0;
      }

      const speedBoost = glitchMode === 2 ? 2.4 : 1;
      const shakeAmp = glitchMode > 0 ? 9 : 3.2;
      const shakeX = Math.sin(t * 29) * shakeAmp + Math.cos(t * 47) * (shakeAmp * 0.6);
      const shakeY = Math.cos(t * 33) * shakeAmp + Math.sin(t * 41) * (shakeAmp * 0.5);

      ctx.save();
      ctx.fillStyle = '#020503';
      ctx.fillRect(0, 0, w, h);
      ctx.translate(shakeX, shakeY);

      const openProgress = Math.min(1, t / 0.85);
      const portalScale = 0.25 + 0.75 * (1 - Math.pow(1 - openProgress, 3));

      const bgGrad = ctx.createRadialGradient(cx, cy, maxR * 0.02, cx, cy, maxR);
      bgGrad.addColorStop(0, 'rgba(0, 0, 0, 1)');
      bgGrad.addColorStop(0.2, 'rgba(6, 78, 59, 0.5)');
      bgGrad.addColorStop(0.55, glitchMode === 1 ? 'rgba(34, 211, 238, 0.22)' : 'rgba(16, 185, 129, 0.18)');
      bgGrad.addColorStop(1, 'rgba(1, 10, 6, 0.96)');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(-16, -16, w + 32, h + 32);

      rings.sort((a, b) => a.z - b.z);
      for (const ring of rings) {
        ring.z += 0.0045 * speedBoost;
        ring.angle += ring.spin * 0.015 * speedBoost;
        if (ring.z >= 1) ring.z = 0.01;

        const p = Math.pow(ring.z, 1.8);
        const r = (18 + p * maxR) * portalScale;
        const alpha = Math.sin(ring.z * Math.PI) * 0.34;
        if (alpha <= 0.01) continue;

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(ring.angle);

        for (let k = 0; k < 7; k++) {
          const a = (k / 7) * Math.PI * 2 + Math.sin(t * 0.9 + k) * 0.15;
          const wobble = 1 + 0.15 * Math.sin(a * ring.lobes + t * 1.5);
          const px = Math.cos(a) * r * wobble;
          const py = Math.sin(a) * r * wobble;
          const puffR = Math.max(16, r * 0.4);

          const grad = ctx.createRadialGradient(px, py, 0, px, py, puffR);
          grad.addColorStop(0, `rgba(16, 185, 129, ${alpha * 0.72})`);
          grad.addColorStop(0.5, `rgba(5, 120, 82, ${alpha * 0.4})`);
          grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(px, py, puffR, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      drawMandala(cx, cy, Math.min(w, h) * 0.18 * portalScale, t * 0.45, 0.45, glitchMode === 1);
      drawMandala(cx, cy, Math.min(w, h) * 0.34 * portalScale, -t * 0.32, 0.32, glitchMode === 3);
      drawMandala(cx, cy, Math.min(w, h) * 0.56 * portalScale, t * 0.18, 0.22, false);

      // Update & draw past calendar cards: sucked inward during tunnel, then explode OUTWARD toward screen at 45s!
      for (let i = flyingCards.length - 1; i >= 0; i--) {
        const card = flyingCards[i];
        if (isExploding) {
          card.z += card.speed * 5.8;
          card.rot += card.rotSpeed * 4.0;
          if (card.z > 1.85) {
            flyingCards.splice(i, 1);
          }
        } else {
          card.z -= card.speed * speedBoost;
          card.rot += card.rotSpeed;
          card.angle += 0.003;
          if (card.z <= 0.02) {
            flyingCards.splice(i, 1);
          }
        }
      }
      flyingCards.sort((a, b) => a.z - b.z);
      for (const card of flyingCards) {
        drawCalendarCard(cx, cy, card, maxR, glitchMode > 0 || isExploding);
      }

      // Single balanced black center card emerging during explosion scatter
      if (isExploding) {
        const p = Math.min(1, explodeT / 1.4);
        const cardW = Math.min(w * 0.85, 340) * (0.25 + 0.75 * (1 - Math.pow(1 - p, 3)));
        const cardH = cardW * 1.33;
        const jx = (Math.random() - 0.5) * 10;
        const jy = (Math.random() - 0.5) * 8;
        ctx.save();
        ctx.translate(cx + jx, cy + jy);
        ctx.fillStyle = '#050505';
        ctx.strokeStyle = 'rgba(52, 211, 153, 0.85)';
        ctx.lineWidth = 2.5;
        ctx.shadowColor = '#10b981';
        ctx.shadowBlur = 28;
        ctx.beginPath();
        ctx.roundRect(-cardW / 2, -cardH / 2, cardW, cardH, 24);
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        // Explosion shockwave ring & bright green/white burst in first 0.6s of 46th second
        if (explodeT < 0.7) {
          const ea = 1 - explodeT / 0.7;
          ctx.fillStyle = `rgba(167, 243, 208, ${ea * 0.55})`;
          ctx.fillRect(-16, -16, w + 32, h + 32);
          ctx.strokeStyle = `rgba(255, 255, 255, ${ea * 0.9})`;
          ctx.lineWidth = 8 * ea;
          ctx.beginPath();
          ctx.arc(cx, cy, (explodeT / 0.7) * maxR * 1.3, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // Glowing Doomsday runes sparking here and there
      for (const rn of runes) {
        rn.z += rn.speed * speedBoost;
        rn.rot += rn.rotSpeed;
        if (rn.z >= 1) {
          rn.z = 0.03;
          rn.angle = Math.random() * Math.PI * 2;
        }
        const p = Math.pow(rn.z, 1.65);
        const r = (24 + p * maxR * 0.92) * portalScale;
        const x = cx + Math.cos(rn.angle) * r;
        const y = cy + Math.sin(rn.angle) * r;
        const sparkle = 0.45 + 0.55 * Math.sin(t * 5.5 + rn.twinkleOffset);
        const alpha = Math.sin(rn.z * Math.PI) * sparkle * 0.92;
        if (alpha <= 0.05) continue;

        const fontSize = Math.round(11 + p * 26);
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rn.rot);
        ctx.font = `bold ${fontSize}px serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.shadowColor = glitchMode === 1 ? '#22d3ee' : '#10b981';
        ctx.shadowBlur = 14;
        ctx.fillStyle = sparkle > 0.8 ? `rgba(209, 250, 229, ${alpha})` : `rgba(52, 211, 153, ${alpha})`;
        ctx.fillText(rn.char, 0, 0);
        ctx.restore();
      }

      for (const pt of particles) {
        pt.z += pt.speed * speedBoost;
        pt.angle += 0.004;
        if (pt.z >= 1) {
          pt.z = 0.02;
          pt.angle = Math.random() * Math.PI * 2;
        }
        const p = Math.pow(pt.z, 2.0);
        const r = p * maxR * pt.radius * 1.25 * portalScale;
        const x = cx + Math.cos(pt.angle) * r;
        const y = cy + Math.sin(pt.angle) * r;
        const prevR = Math.max(0, r - (12 + p * 30));
        const px = cx + Math.cos(pt.angle) * prevR;
        const py = cy + Math.sin(pt.angle) * prevR;
        const alpha = Math.sin(pt.z * Math.PI) * 0.72;

        ctx.strokeStyle = `rgba(110, 231, 183, ${alpha})`;
        ctx.lineWidth = pt.size * (0.5 + p * 1.2);
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(x, y);
        ctx.stroke();
      }

      if (glitchMode > 0 || Math.sin(t * 7.3) > 0.96) {
        drawLightning(cx, cy, maxR, glitchMode > 0 ? 0.85 : 0.45);
      }

      // Sudden entry flash pulling into the tunnel (first 0.75s)
      if (t < 0.75) {
        const flashAlpha = Math.pow(1 - t / 0.75, 1.5);
        ctx.fillStyle = `rgba(167, 243, 208, ${flashAlpha * 0.88})`;
        ctx.fillRect(-16, -16, w + 32, h + 32);
      }

      if (glitchMode > 0) {
        for (let b = 0; b < 5; b++) {
          const by = Math.random() * h;
          const bh = 4 + Math.random() * 18;
          ctx.fillStyle = glitchMode === 1
            ? 'rgba(34, 211, 238, 0.22)'
            : 'rgba(16, 185, 129, 0.25)';
          ctx.fillRect(0, by, w, bh);
        }
      }

      const coreGrad = ctx.createRadialGradient(cx, cy, 2, cx, cy, Math.min(w, h) * 0.14);
      coreGrad.addColorStop(0, 'rgba(0, 0, 0, 0.98)');
      coreGrad.addColorStop(0.6, 'rgba(2, 24, 16, 0.7)');
      coreGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, Math.min(w, h) * 0.14, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [active]);

  if (!active) return null;

  return (
    <div className="fixed inset-0 z-[240] bg-black pointer-events-none overflow-hidden">
      <canvas ref={canvasRef} className="w-full h-full block" />
    </div>
  );
}
