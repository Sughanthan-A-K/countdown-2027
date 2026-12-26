import React, { useMemo } from 'react';
import { motion } from 'framer-motion';

const CLOCK_TICKS = Array.from({ length: 12 }, (_, i) => i * 30);

// 100%-centered reverse-spinning analog clock pod integrated directly onto the Time Machine
function IntegratedClock({ size, dur, color = '#cbd5e1', faceBg = 'rgba(8,11,22,0.88)' }) {
  return (
    <div
      style={{ width: size, height: size, backgroundColor: faceBg }}
      className="relative rounded-full border border-amber-200/45 shadow-[0_0_12px_rgba(0,0,0,0.65)] pointer-events-none select-none flex items-center justify-center"
    >
      <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full">
        <circle cx="50" cy="50" r="44" fill="none" stroke={color} strokeWidth="2.2" opacity="0.82" />
        {CLOCK_TICKS.map((deg) => (
          <line
            key={deg}
            x1="50"
            y1="10"
            x2="50"
            y2={deg % 90 === 0 ? '18' : '14'}
            stroke={color}
            strokeWidth={deg % 90 === 0 ? '2.6' : '1.4'}
            transform={`rotate(${deg} 50 50)`}
            opacity="0.75"
          />
        ))}
        <circle cx="50" cy="50" r="4" fill={color} />
      </svg>

      {/* Hour hand spinning backward (1:12 ratio) */}
      <motion.div
        animate={{ rotate: [0, -360] }}
        transition={{ duration: dur * 12, repeat: Infinity, ease: 'linear' }}
        style={{ transformOrigin: '50% 50%', willChange: 'transform', backfaceVisibility: 'hidden' }}
        className="absolute inset-0"
      >
        <svg viewBox="0 0 100 100" className="w-full h-full">
          <line x1="50" y1="50" x2="50" y2="27" stroke={color} strokeWidth="3.8" strokeLinecap="round" />
        </svg>
      </motion.div>

      {/* Minute hand spinning backward */}
      <motion.div
        animate={{ rotate: [0, -360] }}
        transition={{ duration: dur, repeat: Infinity, ease: 'linear' }}
        style={{ transformOrigin: '50% 50%', willChange: 'transform', backfaceVisibility: 'hidden' }}
        className="absolute inset-0"
      >
        <svg viewBox="0 0 100 100" className="w-full h-full">
          <line x1="50" y1="50" x2="50" y2="15" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      </motion.div>
    </div>
  );
}

// Precision centered mechanical gear SVG
function MachineGear({ size, teeth = 10, color = '#9a7b56', dur = 16, reverse = false }) {
  const pts = useMemo(() => {
    const out = [];
    const rOuter = 46;
    const rInner = 37;
    const step = (Math.PI * 2) / teeth;
    for (let i = 0; i < teeth; i++) {
      const a0 = i * step;
      const a1 = a0 + step * 0.22;
      const a2 = a0 + step * 0.48;
      const a3 = a0 + step * 0.7;
      out.push(`${(50 + Math.cos(a0) * rInner).toFixed(1)},${(50 + Math.sin(a0) * rInner).toFixed(1)}`);
      out.push(`${(50 + Math.cos(a1) * rOuter).toFixed(1)},${(50 + Math.sin(a1) * rOuter).toFixed(1)}`);
      out.push(`${(50 + Math.cos(a2) * rOuter).toFixed(1)},${(50 + Math.sin(a2) * rOuter).toFixed(1)}`);
      out.push(`${(50 + Math.cos(a3) * rInner).toFixed(1)},${(50 + Math.sin(a3) * rInner).toFixed(1)}`);
    }
    return out.join(' ');
  }, [teeth]);

  return (
    <motion.div
      animate={{ rotate: reverse ? [0, -360] : [0, 360] }}
      transition={{ duration: dur, repeat: Infinity, ease: 'linear' }}
      style={{ width: size, height: size, transformOrigin: '50% 50%', willChange: 'transform', backfaceVisibility: 'hidden' }}
      className="pointer-events-none select-none"
    >
      <svg viewBox="0 0 100 100" className="w-full h-full">
        <polygon points={pts} fill={color} stroke="#1f1712" strokeWidth="1.5" />
        <circle cx="50" cy="50" r="23" fill="#0f0b0b" stroke={color} strokeWidth="3" />
        <circle cx="50" cy="50" r="7" fill={color} />
      </svg>
    </motion.div>
  );
}

/**
 * ONE Signature Ancient-Alien + Futuristic Time Machine used across:
 *  - `mode="backdrop"`: Behind the pouring Dec 31 calendar stack (gradually revealed from low opacity!)
 *  - `mode="galaxy"`:   Floating intact inside the Milky Way Galaxy (scaled so all 6 planets stay visible!)
 *
 * Stage 1: ALL THREE crystals (Hexagon, Circle, Triangle) are installed and glowing!
 */
export default function SignatureTimeMachine({
  mode = 'backdrop',
  revealOpacity = 1,
  accentColor = '#fde68a',
}) {
  const isGalaxy = mode === 'galaxy';

  return (
    <motion.div
      animate={
        isGalaxy
          ? {
              y: [-5, 7, -5],
              rotate: [-1.8, 1.8, -1.8],
            }
          : {
              y: [-3, 3, -3],
              rotate: [-0.8, 0.8, -0.8],
            }
      }
      transition={{
        duration: isGalaxy ? 9.5 : 14,
        repeat: Infinity,
        ease: 'easeInOut',
      }}
      style={{
        opacity: revealOpacity,
        transition: isGalaxy ? 'opacity 1.2s ease-out' : 'opacity 0.9s ease-out',
        willChange: 'transform, opacity',
        backfaceVisibility: 'hidden',
      }}
      className={`relative flex items-center justify-center pointer-events-none select-none ${
        isGalaxy
          ? 'scale-[0.58] sm:scale-[0.68]'
          : 'scale-[1.08] sm:scale-[1.18]'
      }`}
    >
      {/* Ambient soft cosmic reactor aura behind the machine */}
      <div
        className="absolute w-[340px] h-[380px] rounded-full"
        style={{
          background: isGalaxy
            ? 'radial-gradient(circle, rgba(99,102,241,0.28) 0%, rgba(45,212,191,0.16) 38%, rgba(251,191,36,0.10) 62%, transparent 78%)'
            : 'radial-gradient(circle, rgba(251,191,36,0.16) 0%, rgba(56,189,248,0.12) 45%, transparent 74%)',
        }}
      />

      {/* Outer Orbiting Chronometer Ring (integrates reverse-time world right into the machine!) */}
      <motion.div
        animate={{ rotate: [0, -360] }}
        transition={{ duration: 28, repeat: Infinity, ease: 'linear' }}
        style={{ transformOrigin: '50% 50%', willChange: 'transform', backfaceVisibility: 'hidden' }}
        className="absolute w-[400px] h-[400px] flex items-center justify-center"
      >
        <svg viewBox="0 0 420 420" className="w-full h-full">
          <circle cx="210" cy="210" r="196" fill="none" stroke={accentColor} strokeWidth="1.2" strokeDasharray="10 14" opacity="0.38" />
          <circle cx="210" cy="210" r="180" fill="none" stroke="#93c5fd" strokeWidth="1.4" strokeDasharray="48 20 12 20" opacity="0.34" />
        </svg>
        {/* Two small counter-orbiting chronometer ticks attached to the outer ring */}
        <div className="absolute -top-3">
          <IntegratedClock size={34} dur={2.2} color={accentColor} />
        </div>
        <div className="absolute -bottom-3">
          <IntegratedClock size={30} dur={1.8} color="#93c5fd" />
        </div>
      </motion.div>

      {/* Secondary Counter-Rotating Inner Mechanical Halo */}
      <motion.div
        animate={{ rotate: [0, 360] }}
        transition={{ duration: 22, repeat: Infinity, ease: 'linear' }}
        style={{ transformOrigin: '50% 50%', willChange: 'transform', backfaceVisibility: 'hidden' }}
        className="absolute w-[312px] h-[312px]"
      >
        <svg viewBox="0 0 320 320" className="w-full h-full opacity-45">
          <circle cx="160" cy="160" r="150" fill="none" stroke={accentColor} strokeWidth="1.4" strokeDasharray="24 12" />
          <circle cx="160" cy="160" r="136" fill="none" stroke="#5eead4" strokeWidth="0.9" strokeDasharray="4 8" />
        </svg>
      </motion.div>

      {/* Rear Rotating Mechanical Gears peeking behind housing */}
      <div className="absolute -left-[62px] top-[56px] opacity-85">
        <MachineGear size={62} teeth={10} color="#8c6d4f" dur={16} />
      </div>
      <div className="absolute -right-[56px] bottom-[56px] opacity-80">
        <MachineGear size={54} teeth={9} color="#786359" dur={19} reverse />
      </div>
      <div className="absolute -left-[46px] bottom-[44px] opacity-75">
        <MachineGear size={44} teeth={8} color="#64748b" dur={12} reverse />
      </div>

      {/* Left & Right Mechanical Clock Arms + Exposed Cables */}
      <svg
        viewBox="0 0 360 360"
        className="absolute w-[360px] h-[360px] pointer-events-none z-10"
      >
        {/* Left structural arm + braided wire */}
        <path d="M108,148 L36,120" stroke="#475569" strokeWidth="5" strokeLinecap="round" />
        <path d="M110,185 C62,195 44,232 62,272" fill="none" stroke="#854d0e" strokeWidth="3.2" strokeLinecap="round" opacity="0.7" />
        <path d="M108,210 C72,226 60,262 84,300" fill="none" stroke="#334155" strokeWidth="4" strokeLinecap="round" />
        {/* Right structural arm + braided wire */}
        <path d="M252,148 L324,120" stroke="#475569" strokeWidth="5" strokeLinecap="round" />
        <path d="M250,210 C288,226 300,262 276,300" fill="none" stroke="#334155" strokeWidth="4" strokeLinecap="round" />
        <path d="M248,186 C296,196 312,228 292,268" fill="none" stroke="#0f766e" strokeWidth="2.8" strokeLinecap="round" opacity="0.7" />
      </svg>

      {/* Left Side Integrated Reverse-Spinning Clock Arm Pod */}
      <div className="absolute -left-[86px] top-[76px] z-20">
        <IntegratedClock size={62} dur={2.3} color="#fde68a" />
      </div>
      {/* Left Lower Shoulder Satellite Clock */}
      <div className="absolute -left-[58px] bottom-[88px] z-20 opacity-90">
        <IntegratedClock size={42} dur={1.65} color="#99f6e4" />
      </div>
      {/* Right Side Integrated Reverse-Spinning Clock Arm Pod */}
      <div className="absolute -right-[86px] top-[76px] z-20">
        <IntegratedClock size={58} dur={2.0} color="#e9d5ff" />
      </div>

      {/* MAIN ANCIENT-ALIEN + FUTURISTIC REACTOR CHASSIS */}
      <div
        className="relative z-20 w-[198px] rounded-t-[52px] rounded-b-[28px] border-2 border-amber-200/45 px-4 pt-3.5 pb-4 flex flex-col items-center shadow-[0_24px_65px_rgba(0,0,0,0.85),_inset_0_2px_16px_rgba(254,243,199,0.16)]"
        style={{
          background: 'linear-gradient(180deg, #272226 0%, #15141e 42%, #0e0e18 78%, #07070e 100%)',
        }}
      >
        {/* Top Crest Finials */}
        <div className="absolute -top-3 left-1/2 -translate-x-1/2 w-12 h-3 rounded-t-lg bg-gradient-to-t from-[#334155] to-[#cbd5e1]/70 border border-amber-200/40" />

        {/* Left & Right Glowing Energy Conduits running through the machine */}
        <div className="absolute left-2 top-[70px] bottom-[26px] w-2 rounded-full bg-black/90 border border-white/15 overflow-hidden flex flex-col">
          <div className="flex-1 bg-gradient-to-b from-amber-300/90 via-teal-300/85 to-violet-400/90 shadow-[0_0_8px_rgba(94,234,212,0.75)]" />
        </div>
        <div className="absolute right-2 top-[70px] bottom-[26px] w-2 rounded-full bg-black/90 border border-white/15 overflow-hidden flex flex-col">
          <div className="flex-1 bg-gradient-to-b from-amber-300/90 via-teal-300/85 to-violet-400/90 shadow-[0_0_8px_rgba(192,132,252,0.75)]" />
        </div>

        {/* Unstable Timeline Display Monitor */}
        <div className="w-[86%] rounded-xl bg-black/85 border border-cyan-200/30 px-2.5 py-1.5 mb-2.5 shadow-inner">
          <svg viewBox="0 0 140 20" className="w-full h-4">
            <motion.path
              d="M0,10 L18,10 L26,3 L34,17 L44,6 L56,14 L68,2 L80,18 L92,7 L106,13 L116,10 L140,10"
              fill="none"
              stroke="#67e8f9"
              strokeWidth="1.6"
              strokeLinecap="round"
              animate={{ opacity: [0.5, 1, 0.4, 0.95, 0.5] }}
              transition={{ duration: 1.9, repeat: Infinity, ease: 'easeInOut' }}
            />
          </svg>
        </div>

        {/* Vertical Energy Spine Connecting All 3 Crystals */}
        <div className="relative flex flex-col items-center gap-2.5 py-0.5">
          <div className="absolute inset-y-4 w-1 bg-gradient-to-b from-amber-300/75 via-teal-300/75 to-violet-400/75 rounded-full pointer-events-none" />

          {/* SLOT 1 (Top): HEXAGONAL CRYSTAL — INSTALLED & GLOWING */}
          <div className="relative w-[68px] h-[68px] flex items-center justify-center">
            <motion.div
              animate={{ rotate: [0, 360] }}
              transition={{ duration: 13, repeat: Infinity, ease: 'linear' }}
              style={{ transformOrigin: '50% 50%', willChange: 'transform' }}
              className="absolute inset-0"
            >
              <svg viewBox="0 0 100 100" className="w-full h-full">
                <circle cx="50" cy="50" r="46" fill="none" stroke="#f59e0b" strokeWidth="2.4" strokeDasharray="16 6" opacity="0.88" />
                <circle cx="50" cy="50" r="38" fill="rgba(245,158,11,0.12)" stroke="#fde68a" strokeWidth="1" opacity="0.6" />
              </svg>
            </motion.div>
            <svg
              viewBox="0 0 60 60"
              className="relative z-10 w-10 h-10"
              style={{ filter: 'drop-shadow(0 0 10px rgba(251,191,36,0.85))' }}
            >
              <defs>
                <linearGradient id="sigHex" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#fef9c3" />
                  <stop offset="48%" stopColor="#f59e0b" />
                  <stop offset="100%" stopColor="#92400e" />
                </linearGradient>
              </defs>
              <polygon points="30,5 52,17.5 52,42.5 30,55 8,42.5 8,17.5" fill="url(#sigHex)" stroke="#fef3c7" strokeWidth="1.5" />
              <polygon points="30,5 52,17.5 30,29 8,17.5" fill="rgba(255,255,255,0.3)" />
            </svg>
          </div>

          {/* SLOT 2 (Middle): CIRCULAR CRYSTAL — INSTALLED & GLOWING */}
          <div className="relative w-[68px] h-[68px] flex items-center justify-center">
            <motion.div
              animate={{ rotate: [0, -360] }}
              transition={{ duration: 10, repeat: Infinity, ease: 'linear' }}
              style={{ transformOrigin: '50% 50%', willChange: 'transform' }}
              className="absolute inset-0"
            >
              <svg viewBox="0 0 100 100" className="w-full h-full">
                <circle cx="50" cy="50" r="46" fill="none" stroke="#14b8a6" strokeWidth="2.4" strokeDasharray="12 5 4 5" opacity="0.9" />
                <circle cx="50" cy="50" r="38" fill="rgba(45,212,191,0.12)" stroke="#99f6e4" strokeWidth="1" opacity="0.6" />
              </svg>
            </motion.div>
            <div
              className="relative z-10 w-9 h-9 rounded-full border border-teal-100/85"
              style={{
                background: 'radial-gradient(circle at 32% 28%, #ecfeff 0%, #2dd4bf 36%, #0e7490 78%, #083344 100%)',
                boxShadow: '0 0 16px rgba(45,212,191,0.85), inset 0 0 8px rgba(255,255,255,0.55)',
              }}
            />
          </div>

          {/* SLOT 3 (Bottom): TRIANGULAR CRYSTAL — INSTALLED & GLOWING (Stage 1 intact!) */}
          <div className="relative w-[68px] h-[68px] flex items-center justify-center">
            <motion.div
              animate={{ rotate: [0, 360] }}
              transition={{ duration: 12, repeat: Infinity, ease: 'linear' }}
              style={{ transformOrigin: '50% 50%', willChange: 'transform' }}
              className="absolute inset-0"
            >
              <svg viewBox="0 0 100 100" className="w-full h-full">
                <circle cx="50" cy="50" r="46" fill="none" stroke="#a855f7" strokeWidth="2.4" strokeDasharray="14 6 6 6" opacity="0.9" />
                <circle cx="50" cy="50" r="38" fill="rgba(168,85,247,0.12)" stroke="#e9d5ff" strokeWidth="1" opacity="0.6" />
              </svg>
            </motion.div>
            <svg
              viewBox="0 0 60 60"
              className="relative z-10 w-10 h-10"
              style={{ filter: 'drop-shadow(0 0 11px rgba(192,132,252,0.9))' }}
            >
              <defs>
                <linearGradient id="sigTri" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#fdf4ff" />
                  <stop offset="48%" stopColor="#c084fc" />
                  <stop offset="100%" stopColor="#581c87" />
                </linearGradient>
              </defs>
              <polygon points="30,6 54,50 6,50" fill="url(#sigTri)" stroke="#f5d0fe" strokeWidth="1.5" />
              <polygon points="30,6 42,28 30,36 18,28" fill="rgba(255,255,255,0.28)" />
            </svg>
          </div>
        </div>

        {/* Sleek Redesigned Futuristic Time-Engagement Side Lever */}
        <div className="absolute -right-[32px] top-[128px] w-[36px] h-[108px] flex flex-col items-center pointer-events-none">
          <div className="absolute left-0 top-[56px] w-3.5 h-10 rounded-r-md bg-gradient-to-b from-[#64748b] via-[#334155] to-[#0f172a] border border-amber-200/35" />
          <div className="absolute top-[6px] flex flex-col items-center">
            <div
              className="w-6 h-6 rounded-full border border-amber-100/75 shadow-[0_0_12px_rgba(251,191,36,0.55)]"
              style={{
                background: 'radial-gradient(circle at 30% 26%, #fef08a 0%, #b45309 50%, #451a03 95%)',
              }}
            />
            <div className="w-2 h-[48px] bg-gradient-to-r from-[#475569] via-[#e2e8f0] to-[#334155] rounded-b-sm" />
          </div>
        </div>
      </div>
    </motion.div>
  );
}
