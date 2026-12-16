import React, { useEffect, useRef } from 'react';

/**
 * DoomsdayTunnelVFX
 *
 * 60fps Canvas-based 3D Emerald Cloud Portal / Tunnel VFX with subtle camera shake.
 * Renders swirling dark-green Doomsday clouds, radial perspective rings, and
 * rushing emerald energy particles while traveling through the tunnel (~50s).
 */
export default function DoomsdayTunnelVFX({ active }) {
  const canvasRef = useRef(null);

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

    // Swirling cloud rings traveling toward the camera
    const ringCount = 22;
    const rings = Array.from({ length: ringCount }, (_, i) => ({
      z: i / ringCount,
      angle: (i * 0.7) % (Math.PI * 2),
      spin: (i % 2 === 0 ? 1 : -1) * (0.25 + (i % 5) * 0.08),
      lobes: 4 + (i % 3),
    }));

    // Rushing emerald dust / spores in tunnel
    const particleCount = 75;
    const particles = Array.from({ length: particleCount }, () => ({
      angle: Math.random() * Math.PI * 2,
      radius: 0.12 + Math.random() * 0.85,
      z: Math.random(),
      speed: 0.004 + Math.random() * 0.008,
      size: 1.2 + Math.random() * 2.8,
    }));

    let t = 0;
    const render = () => {
      t += 0.016;
      const w = window.innerWidth;
      const h = window.innerHeight;
      const cx = w / 2;
      const cy = h / 2;
      const maxR = Math.hypot(cx, cy) * 1.15;

      // Subtle continuous tunnel tremor / camera shake
      const shakeX = (Math.sin(t * 27) * 2.5 + Math.cos(t * 43) * 1.8);
      const shakeY = (Math.cos(t * 31) * 2.5 + Math.sin(t * 37) * 1.6);

      ctx.save();
      ctx.fillStyle = '#020503';
      ctx.fillRect(0, 0, w, h);
      ctx.translate(shakeX, shakeY);

      // Deep emerald atmospheric core glow
      const bgGrad = ctx.createRadialGradient(cx, cy, maxR * 0.03, cx, cy, maxR);
      bgGrad.addColorStop(0, 'rgba(0, 0, 0, 1)');
      bgGrad.addColorStop(0.18, 'rgba(6, 78, 59, 0.45)');
      bgGrad.addColorStop(0.55, 'rgba(16, 185, 129, 0.16)');
      bgGrad.addColorStop(1, 'rgba(1, 10, 6, 0.95)');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(-10, -10, w + 20, h + 20);

      // Draw cloud tunnel rings rushing outward (back-to-front)
      rings.sort((a, b) => a.z - b.z);
      for (const ring of rings) {
        ring.z += 0.0042;
        ring.angle += ring.spin * 0.014;
        if (ring.z >= 1) {
          ring.z = 0.01;
        }

        const p = Math.pow(ring.z, 1.85);
        const r = 16 + p * maxR;
        const alpha = Math.sin(ring.z * Math.PI) * 0.34;
        if (alpha <= 0.01) continue;

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(ring.angle);

        // Organic cloudy ring with billowing emerald mist lobes
        const cloudPuffs = 8;
        for (let k = 0; k < cloudPuffs; k++) {
          const a = (k / cloudPuffs) * Math.PI * 2 + Math.sin(t * 0.8 + k) * 0.15;
          const wobble = 1 + 0.16 * Math.sin(a * ring.lobes + t * 1.4);
          const px = Math.cos(a) * r * wobble;
          const py = Math.sin(a) * r * wobble;
          const puffR = Math.max(18, r * 0.42);

          const grad = ctx.createRadialGradient(px, py, 0, px, py, puffR);
          grad.addColorStop(0, `rgba(16, 185, 129, ${alpha * 0.72})`);
          grad.addColorStop(0.45, `rgba(5, 120, 82, ${alpha * 0.42})`);
          grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(px, py, puffR, 0, Math.PI * 2);
          ctx.fill();
        }

        // Subtle glowing filament arc along the tunnel ring
        ctx.strokeStyle = `rgba(52, 211, 153, ${alpha * 0.32})`;
        ctx.lineWidth = 1 + p * 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();

        ctx.restore();
      }

      // Draw rushing emerald energy particles / streaks
      for (const pt of particles) {
        pt.z += pt.speed;
        pt.angle += 0.004;
        if (pt.z >= 1) {
          pt.z = 0.02;
          pt.angle = Math.random() * Math.PI * 2;
        }
        const p = Math.pow(pt.z, 2.0);
        const r = p * maxR * pt.radius * 1.25;
        const x = cx + Math.cos(pt.angle) * r;
        const y = cy + Math.sin(pt.angle) * r;
        const prevR = Math.max(0, r - (12 + p * 28));
        const px = cx + Math.cos(pt.angle) * prevR;
        const py = cy + Math.sin(pt.angle) * prevR;
        const alpha = Math.sin(pt.z * Math.PI) * 0.75;

        ctx.strokeStyle = `rgba(110, 231, 183, ${alpha})`;
        ctx.lineWidth = pt.size * (0.5 + p * 1.2);
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(x, y);
        ctx.stroke();
      }

      // Dark center void portal eye
      const coreGrad = ctx.createRadialGradient(cx, cy, 2, cx, cy, Math.min(w, h) * 0.16);
      coreGrad.addColorStop(0, 'rgba(0, 0, 0, 0.98)');
      coreGrad.addColorStop(0.6, 'rgba(2, 24, 16, 0.75)');
      coreGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, Math.min(w, h) * 0.16, 0, Math.PI * 2);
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
