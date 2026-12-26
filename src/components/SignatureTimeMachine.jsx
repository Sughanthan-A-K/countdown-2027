import React, { useMemo } from 'react';
import { motion } from 'framer-motion';

const CLOCK_TICKS = Array.from({ length: 12 }, (_, i) => i * 30);

export const SHARED_TIMELINE_LABEL = '14 Billion Years Ago';

// Reusable faceted crystal visuals exported so Galaxy crystal-separation trails match 1:1
export function CrystalHexIcon({ className = 'w-10 h-10', glow = true, idSuffix = 'stm' }) {
  return (
    <svg
      viewBox="0 0 60 60"
      className={className}
      style={glow ? { filter: 'drop-shadow(0 0 10px rgba(251,191,36,0.88))' } : undefined}
    >
      <defs>
        <linearGradient id={`sigHex-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fef9c3" />
          <stop offset="48%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#92400e" />
        </linearGradient>
      </defs>
      <polygon
        points="30,5 52,17.5 52,42.5 30,55 8,42.5 8,17.5"
        fill={`url(#sigHex-${idSuffix})`}
        stroke="#fef3c7"
        strokeWidth="1.5"
      />
      <polygon points="30,5 52,17.5 30,29 8,17.5" fill="rgba(255,255,255,0.32)" />
    </svg>
  );
}

export function CrystalCircleIcon({ className = 'w-9 h-9', glow = true }) {
  return (
    <div
      className={`${className} rounded-full border border-teal-100/85`}
      style={{
        background: 'radial-gradient(circle at 32% 28%, #ecfeff 0%, #2dd4bf 36%, #0e7490 78%, #083344 100%)',
        boxShadow: glow
          ? '0 0 16px rgba(45,212,191,0.88), inset 0 0 8px rgba(255,255,255,0.55)'
          : 'inset 0 0 6px rgba(255,255,255,0.45)',
      }}
    />
  );
}

export function CrystalTriIcon({ className = 'w-10 h-10', glow = true, idSuffix = 'stm' }) {
  return (
    <svg
      viewBox="0 0 60 60"
      className={className}
      style={glow ? { filter: 'drop-shadow(0 0 11px rgba(192,132,252,0.92))' } : undefined}
    >
      <defs>
        <linearGradient id={`sigTri-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fdf4ff" />
          <stop offset="48%" stopColor="#c084fc" />
          <stop offset="100%" stopColor="#581c87" />
        </linearGradient>
      </defs>
      <polygon
        points="30,6 54,50 6,50"
        fill={`url(#sigTri-${idSuffix})`}
        stroke="#f5d0fe"
        strokeWidth="1.5"
      />
      <polygon points="30,6 42,28 30,36 18,28" fill="rgba(255,255,255,0.28)" />
    </svg>
  );
}

// 100%-centered reverse-spinning analog clock pod integrated directly onto the Time Machine
// Uses pure GPU CSS keyframes so rotations never stutter or jump across state changes.
function IntegratedClock({
  size,
  dur,
  color = '#cbd5e1',
  faceBg = 'rgba(8,11,22,0.90)',
  borderColor = 'rgba(253,230,138,0.45)',
  glowShadow = '0 0 12px rgba(0,0,0,0.65)',
}) {
  return (
    <div
      style={{
        width: size,
        height: size,
        backgroundColor: faceBg,
        borderColor,
        boxShadow: glowShadow,
      }}
      className="relative rounded-full border pointer-events-none select-none flex items-center justify-center"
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
      <div
        style={{
          animation: `stm-spin-ccw ${(dur * 12).toFixed(2)}s linear infinite`,
          transformOrigin: '50% 50%',
          willChange: 'transform',
        }}
        className="absolute inset-0"
      >
        <svg viewBox="0 0 100 100" className="w-full h-full">
          <line x1="50" y1="50" x2="50" y2="27" stroke={color} strokeWidth="3.8" strokeLinecap="round" />
        </svg>
      </div>

      {/* Minute hand spinning backward */}
      <div
        style={{
          animation: `stm-spin-ccw ${dur.toFixed(2)}s linear infinite`,
          transformOrigin: '50% 50%',
          willChange: 'transform',
        }}
        className="absolute inset-0"
      >
        <svg viewBox="0 0 100 100" className="w-full h-full">
          <line x1="50" y1="50" x2="50" y2="15" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      </div>
    </div>
  );
}

// Precision centered mechanical gear SVG driven by pure CSS rotation
function MachineGear({ size, teeth = 10, color = '#9a7b56', innerBg = '#0f0b0b', dur = 16, reverse = false }) {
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
    <div
      style={{
        width: size,
        height: size,
        animation: `${reverse ? 'stm-spin-ccw' : 'stm-spin-cw'} ${dur.toFixed(2)}s linear infinite`,
        transformOrigin: '50% 50%',
        willChange: 'transform',
      }}
      className="pointer-events-none select-none"
    >
      <svg viewBox="0 0 100 100" className="w-full h-full">
        <polygon points={pts} fill={color} stroke="#1f1712" strokeWidth="1.5" />
        <circle cx="50" cy="50" r="23" fill={innerBg} stroke={color} strokeWidth="3" />
        <circle cx="50" cy="50" r="7" fill={color} />
      </svg>
    </div>
  );
}

// Empty damaged scorched socket rendered when a crystal has been pulled away
function EmptyCrystalSocket({ shape, dimFlicker, signalGlitch, sparkBurst, seedOffset = 0 }) {
  const strokeCol = signalGlitch ? '#ef4444' : '#f87171';
  return (
    <div className="relative w-12 h-12 flex items-center justify-center">
      <svg
        viewBox="0 0 60 60"
        className="w-11 h-11 transition-opacity duration-150"
        style={{
          opacity: signalGlitch ? 0.95 : dimFlicker ? 0.25 : 0.72,
        }}
      >
        {shape === 'hex' && (
          <>
            <polygon
              points="30,5 52,17.5 52,42.5 30,55 8,42.5 8,17.5"
              fill="rgba(10,4,4,0.94)"
              stroke={strokeCol}
              strokeWidth="1.7"
              strokeDasharray="6 4"
            />
            <path d="M30,11 L26,23 L33,28" fill="none" stroke="#fca5a5" strokeWidth="0.9" opacity="0.48" />
            <path d="M16,42 L23,36" fill="none" stroke="#78716c" strokeWidth="1" opacity="0.6" />
          </>
        )}
        {shape === 'circle' && (
          <>
            <circle
              cx="30"
              cy="30"
              r="21"
              fill="rgba(10,4,4,0.94)"
              stroke={strokeCol}
              strokeWidth="1.7"
              strokeDasharray="6 4"
            />
            <path d="M21,18 L27,28 L23,36" fill="none" stroke="#fca5a5" strokeWidth="0.9" opacity="0.48" />
            <path d="M40,39 L34,33" fill="none" stroke="#78716c" strokeWidth="1" opacity="0.6" />
          </>
        )}
        {shape === 'tri' && (
          <>
            <polygon
              points="30,6 54,48 6,48"
              fill="rgba(10,4,4,0.94)"
              stroke={strokeCol}
              strokeWidth="1.7"
              strokeDasharray="6 4"
            />
            <path d="M30,14 L26,26 L34,30" fill="none" stroke="#fca5a5" strokeWidth="0.9" opacity="0.52" />
            <path d="M16,44 L23,36" fill="none" stroke="#78716c" strokeWidth="1" opacity="0.6" />
            <path d="M44,44 L38,37" fill="none" stroke="#78716c" strokeWidth="1" opacity="0.6" />
          </>
        )}
      </svg>

      {sparkBurst > 0 && (
        <div key={`${shape}-${sparkBurst}`} className="absolute inset-0 pointer-events-none z-20">
          {[0, 1, 2, 3, 4].map((i) => {
            const angle = ((i + seedOffset) / 5) * Math.PI * 2 + (sparkBurst % 3) * 0.45;
            const dx = Math.cos(angle) * (20 + (i % 2) * 14);
            const dy = Math.sin(angle) * (18 + (i % 2) * 12);
            return (
              <motion.div
                key={i}
                initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
                animate={{ x: dx, y: dy, opacity: 0, scale: 0.2 }}
                transition={{ duration: 0.36 + (i % 3) * 0.08, ease: 'easeOut' }}
                style={{
                  left: '50%',
                  top: '50%',
                  backgroundColor: i % 2 === 0 ? '#fef08a' : '#fb923c',
                  boxShadow: '0 0 8px #f97316',
                }}
                className="absolute w-1.5 h-1.5 rounded-full"
              />
            );
          })}
        </div>
      )}
    </div>
  );
}

/**
 * ONE Identical Signature Ancient-Alien + Futuristic Time Machine used EVERYWHERE:
 *  - `mode="backdrop"`: Full-mobile-screen cinematic backdrop behind the pouring Dec 31 card stack
 *  - `mode="galaxy"`:   Floating inside the Milky Way Galaxy (intact -> crystal separation -> powerless -> fall)
 *  - `mode="orange"`:   Crashed & powerless on the Orange Planet surface (all 3 slots empty, interactive RED lever,
 *                       outer reverse-spinning clock mechanisms PRESERVED, warm orange lighting!)
 */
export default function SignatureTimeMachine({
  mode = 'backdrop',
  revealOpacity = 1,
  accentColor = '#fde68a',
  installedCrystals = { hex: true, circle: true, tri: true },
  powerTier = 'full', // 'full' | 'weak' | 'critical' | 'off'
  ambientTint = 'cosmic', // 'cosmic' | 'orange'
  timelineLabel = SHARED_TIMELINE_LABEL,
  crashedTilt = false,
  dimFlicker = false,
  signalGlitch = false,
  sparkBurst = 0,
  leverPulled = false,
  isAttempting = false,
  onLeverPull = null,
}) {
  const isGalaxy = mode === 'galaxy';
  const isOrange = mode === 'orange' || ambientTint === 'orange';
  const isBackdrop = mode === 'backdrop';

  const hasHex = Boolean(installedCrystals.hex);
  const hasCircle = Boolean(installedCrystals.circle);
  const hasTri = Boolean(installedCrystals.tri);
  const installedCount = (hasHex ? 1 : 0) + (hasCircle ? 1 : 0) + (hasTri ? 1 : 0);

  // Power multipliers (keep outer reverse clocks actively spinning backwards everywhere!)
  const powerOpacityMap = {
    full: 1,
    weak: 0.66,
    critical: 0.34,
    off: isAttempting ? 0.42 : 0.14,
  };
  const baseEnergy = dimFlicker ? 0.08 : powerOpacityMap[powerTier] ?? 1;
  const isLowPower = powerTier === 'critical' || powerTier === 'off';

  // Rotation speeds (seconds per revolution — outer clocks ALWAYS rotate backward!)
  const outerRingDur = isOrange ? 44 : powerTier === 'off' ? 42 : powerTier === 'critical' ? 36 : 28;
  const innerHaloDur = isOrange ? 38 : powerTier === 'off' ? 38 : 22;
  const gearSpeedMult = isAttempting ? 0.4 : powerTier === 'off' ? 2.4 : powerTier === 'critical' ? 1.8 : 1;
  const clockHandMult = isOrange ? 1.38 : powerTier === 'off' ? 1.35 : 1;

  // Environmental lighting / tint adaptation (geometry stays 100% identical!)
  const chassisBg = isOrange
    ? 'linear-gradient(180deg, #3a2016 0%, #20120e 42%, #130a08 78%, #0a0404 100%)'
    : 'linear-gradient(180deg, #272226 0%, #15141e 42%, #0e0e18 78%, #07070e 100%)';
  const chassisBorder = isOrange ? 'rgba(251,146,60,0.62)' : 'rgba(253,230,138,0.45)';
  const gearColorA = isOrange ? '#854d2d' : '#8c6d4f';
  const gearColorB = isOrange ? '#6d3f26' : '#786359';
  const gearColorC = isOrange ? '#5f463c' : '#64748b';
  const gearInnerBg = isOrange ? '#160905' : '#0f0b0b';
  const clockFaceBg = isOrange ? 'rgba(22,10,6,0.92)' : 'rgba(8,11,22,0.88)';
  const clockBorder = isOrange ? 'rgba(253,186,116,0.52)' : 'rgba(253,230,138,0.45)';
  const clockColorOuterA = isOrange ? '#fdba74' : accentColor;
  const clockColorOuterB = isOrange ? '#fb923c' : '#93c5fd';
  const clockColorLeft = isOrange ? '#fed7aa' : '#fde68a';
  const clockColorShoulder = isOrange ? '#fdba74' : '#99f6e4';
  const clockColorRight = isOrange ? '#fca5a5' : '#e9d5ff';
  const armStroke = isOrange ? '#573b2c' : '#475569';
  const cableStroke = isOrange ? '#3b2013' : '#334155';
  const monitorBorder = isOrange
    ? signalGlitch
      ? 'rgba(239,68,68,0.72)'
      : 'rgba(251,146,60,0.42)'
    : 'rgba(103,232,249,0.32)';
  const monitorTextColor = isOrange ? 'rgba(254,215,170,0.78)' : 'rgba(165,243,252,0.82)';

  const idSuffix = isOrange ? 'org' : isGalaxy ? 'gal' : 'bkd';

  const auraBg = isOrange
    ? 'radial-gradient(circle, rgba(234,88,12,0.28) 0%, rgba(154,52,18,0.16) 40%, rgba(67,20,7,0.06) 64%, transparent 78%)'
    : isGalaxy
      ? `radial-gradient(circle, rgba(99,102,241,${(0.28 * Math.max(0.2, baseEnergy)).toFixed(2)}) 0%, rgba(45,212,191,${(0.16 * Math.max(0.2, baseEnergy)).toFixed(2)}) 38%, rgba(251,191,36,${(0.10 * Math.max(0.2, baseEnergy)).toFixed(2)}) 62%, transparent 78%)`
      : 'radial-gradient(circle, rgba(251,191,36,0.22) 0%, rgba(56,189,248,0.16) 42%, rgba(99,102,241,0.08) 64%, transparent 78%)';

  const handlePointerDown = (e) => {
    if (!onLeverPull) return;
    e.stopPropagation();
    onLeverPull();
  };

  // Wrapper scale carefully tuned per environment:
  // - backdrop: fills full mobile screen (390x844) majestically behind the Dec 31 card!
  // - galaxy: compact centered hero so all 6 planets remain unobstructed!
  // - orange: fits entire 400px outer clock ring + both side clocks + red lever cleanly inside 390px!
  const scaleClass = isGalaxy
    ? 'scale-[0.58] sm:scale-[0.68]'
    : isOrange
      ? 'scale-[0.76] sm:scale-[0.90]'
      : 'scale-[1.46] sm:scale-[1.62] md:scale-[1.72]';

  const machineBody = (
    <div
      style={{
        opacity: revealOpacity,
        transition: isGalaxy ? 'opacity 0.9s ease-out' : isBackdrop ? 'opacity 0.85s ease-out' : undefined,
        willChange: 'transform, opacity',
        backfaceVisibility: 'hidden',
      }}
      className={`relative flex items-center justify-center select-none ${
        onLeverPull ? 'pointer-events-auto' : 'pointer-events-none'
      } ${scaleClass}`}
    >
      <div
        style={{
          transform: crashedTilt ? 'rotate(-7deg)' : undefined,
        }}
        className="relative flex items-center justify-center"
      >
      <style>{`
        @keyframes stm-spin-cw {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes stm-spin-ccw {
          from { transform: rotate(0deg); }
          to { transform: rotate(-360deg); }
        }
        @keyframes stm-float-bkd {
          0%, 100% { transform: translateY(-3px) rotate(-0.8deg); }
          50% { transform: translateY(3px) rotate(0.8deg); }
        }
        @keyframes stm-wave-pulse {
          0%, 100% { opacity: 0.45; }
          50% { opacity: 1; }
        }
      `}</style>

      {/* Full-viewport atmospheric energy rings ONLY as ambient light field behind Dec 31 */}
      {isBackdrop && (
        <div
          className="absolute w-[620px] h-[620px] rounded-full pointer-events-none"
          style={{
            background:
              'radial-gradient(circle, rgba(251,191,36,0.08) 0%, rgba(56,189,248,0.09) 34%, rgba(99,102,241,0.06) 56%, transparent 74%)',
          }}
        />
      )}

      {/* Ambient soft reactor aura behind the machine */}
      <div
        className="absolute w-[360px] h-[400px] rounded-full pointer-events-none transition-opacity duration-500"
        style={{ background: auraBg }}
      />

      {/* Outer Orbiting Chronometer Ring (ALWAYS preserved & rotating backward everywhere!) */}
      <div
        style={{
          animation: `stm-spin-ccw ${outerRingDur}s linear infinite`,
          transformOrigin: '50% 50%',
          willChange: 'transform',
        }}
        className="absolute w-[400px] h-[400px] flex items-center justify-center pointer-events-none"
      >
        <svg viewBox="0 0 420 420" className="w-full h-full">
          <circle
            cx="210"
            cy="210"
            r="196"
            fill="none"
            stroke={isOrange ? '#fdba74' : accentColor}
            strokeWidth="1.3"
            strokeDasharray="10 14"
            opacity={isOrange ? 0.34 : 0.40}
          />
          <circle
            cx="210"
            cy="210"
            r="180"
            fill="none"
            stroke={isOrange ? '#fb923c' : '#93c5fd'}
            strokeWidth="1.4"
            strokeDasharray="48 20 12 20"
            opacity={isOrange ? 0.28 : 0.36}
          />
        </svg>
        {/* Two small counter-orbiting chronometer clocks attached directly to the outer ring */}
        <div className="absolute -top-3">
          <IntegratedClock
            size={34}
            dur={2.2 * clockHandMult}
            color={clockColorOuterA}
            faceBg={clockFaceBg}
            borderColor={clockBorder}
          />
        </div>
        <div className="absolute -bottom-3">
          <IntegratedClock
            size={30}
            dur={1.8 * clockHandMult}
            color={clockColorOuterB}
            faceBg={clockFaceBg}
            borderColor={clockBorder}
          />
        </div>
      </div>

      {/* Secondary Counter-Rotating Inner Mechanical Halo */}
      <div
        style={{
          animation: `stm-spin-cw ${innerHaloDur}s linear infinite`,
          transformOrigin: '50% 50%',
          willChange: 'transform',
          opacity: isOrange ? 0.38 : Math.max(0.2, 0.48 * baseEnergy + 0.14),
        }}
        className="absolute w-[312px] h-[312px] pointer-events-none transition-opacity duration-500"
      >
        <svg viewBox="0 0 320 320" className="w-full h-full">
          <circle
            cx="160"
            cy="160"
            r="150"
            fill="none"
            stroke={isOrange ? '#fb923c' : accentColor}
            strokeWidth="1.4"
            strokeDasharray="24 12"
          />
          <circle
            cx="160"
            cy="160"
            r="136"
            fill="none"
            stroke={isOrange ? '#fdba74' : '#5eead4'}
            strokeWidth="0.9"
            strokeDasharray="4 8"
          />
        </svg>
      </div>

      {/* Rear Rotating Mechanical Gears peeking behind housing */}
      <div className="absolute -left-[62px] top-[56px] opacity-85 pointer-events-none">
        <MachineGear
          size={62}
          teeth={10}
          color={gearColorA}
          innerBg={gearInnerBg}
          dur={16 * gearSpeedMult}
        />
      </div>
      <div className="absolute -right-[56px] bottom-[56px] opacity-80 pointer-events-none">
        <MachineGear
          size={54}
          teeth={9}
          color={gearColorB}
          innerBg={gearInnerBg}
          dur={19 * gearSpeedMult}
          reverse
        />
      </div>
      <div className="absolute -left-[46px] bottom-[44px] opacity-75 pointer-events-none">
        <MachineGear
          size={44}
          teeth={8}
          color={gearColorC}
          innerBg={gearInnerBg}
          dur={12 * gearSpeedMult}
          reverse
        />
      </div>

      {/* Left & Right Mechanical Clock Arms + Exposed Cables */}
      <svg
        viewBox="0 0 360 360"
        className="absolute w-[360px] h-[360px] pointer-events-none z-10"
      >
        <path d="M108,148 L36,120" stroke={armStroke} strokeWidth="5" strokeLinecap="round" />
        <path
          d="M110,185 C62,195 44,232 62,272"
          fill="none"
          stroke={isOrange ? '#9a3412' : '#854d0e'}
          strokeWidth="3.2"
          strokeLinecap="round"
          opacity="0.78"
        />
        <path d="M108,210 C72,226 60,262 84,300" fill="none" stroke={cableStroke} strokeWidth="4" strokeLinecap="round" />
        <path d="M252,148 L324,120" stroke={armStroke} strokeWidth="5" strokeLinecap="round" />
        <path d="M250,210 C288,226 300,262 276,300" fill="none" stroke={cableStroke} strokeWidth="4" strokeLinecap="round" />
        <path
          d="M248,186 C296,196 312,228 292,268"
          fill="none"
          stroke={isOrange ? '#c2410c' : '#0f766e'}
          strokeWidth="2.8"
          strokeLinecap="round"
          opacity="0.75"
        />
      </svg>

      {/* Left Side Integrated Reverse-Spinning Clock Arm Pod */}
      <div className="absolute -left-[86px] top-[76px] z-20 pointer-events-none">
        <IntegratedClock
          size={62}
          dur={2.3 * clockHandMult}
          color={clockColorLeft}
          faceBg={clockFaceBg}
          borderColor={clockBorder}
        />
      </div>
      {/* Left Lower Shoulder Satellite Clock */}
      <div className="absolute -left-[58px] bottom-[88px] z-20 opacity-90 pointer-events-none">
        <IntegratedClock
          size={42}
          dur={1.65 * clockHandMult}
          color={clockColorShoulder}
          faceBg={clockFaceBg}
          borderColor={clockBorder}
        />
      </div>
      {/* Right Side Integrated Reverse-Spinning Clock Arm Pod */}
      <div className="absolute -right-[86px] top-[76px] z-20 pointer-events-none">
        <IntegratedClock
          size={58}
          dur={2.0 * clockHandMult}
          color={clockColorRight}
          faceBg={clockFaceBg}
          borderColor={clockBorder}
        />
      </div>

      {/* Grounded contact shadow when crashed on the Orange Planet dunes */}
      {isOrange && (
        <div
          className="absolute -bottom-6 w-[250px] h-7 rounded-[50%] pointer-events-none z-0"
          style={{
            background: 'radial-gradient(ellipse at center, rgba(16,4,2,0.92) 0%, rgba(44,11,4,0) 76%)',
          }}
        />
      )}

      {/* MAIN ANCIENT-ALIEN + FUTURISTIC REACTOR CHASSIS (IDENTICAL EVERYWHERE!) */}
      <div
        className={`relative z-20 w-[198px] rounded-t-[42px] rounded-b-[28px] border-2 px-3.5 pt-4 pb-4 flex flex-col items-center transition-transform duration-150 ${
          signalGlitch ? 'translate-x-[1.5px]' : ''
        }`}
        style={{
          borderColor: chassisBorder,
          background: chassisBg,
          boxShadow: isOrange
            ? '0 24px 65px rgba(0,0,0,0.9), inset 0 2px 18px rgba(251,146,60,0.20), 0 0 38px rgba(234,88,12,0.22)'
            : '0 24px 65px rgba(0,0,0,0.85), inset 0 2px 16px rgba(254,243,199,0.16)',
        }}
      >
        {/* Top Crest Finial */}
        <div
          className="absolute -top-3 left-1/2 -translate-x-1/2 w-12 h-3 rounded-t-lg border"
          style={{
            borderColor: chassisBorder,
            background: isOrange
              ? 'linear-gradient(0deg, #431407 0%, #fdba74 100%)'
              : 'linear-gradient(0deg, #334155 0%, rgba(203,213,225,0.75) 100%)',
          }}
        />

        {/* Left & Right Glowing Energy Conduits running through the machine */}
        <div className="absolute left-2 top-[70px] bottom-[26px] w-2 rounded-full bg-black/90 border border-white/15 overflow-hidden flex flex-col">
          <div
            className="flex-1 transition-opacity duration-300"
            style={{
              opacity: baseEnergy,
              background:
                installedCount === 0
                  ? 'linear-gradient(180deg, rgba(239,68,68,0.65) 0%, rgba(124,45,18,0.28) 100%)'
                  : 'linear-gradient(180deg, rgba(252,211,77,0.92) 0%, rgba(94,234,212,0.88) 50%, rgba(192,132,252,0.92) 100%)',
              boxShadow: installedCount > 0 ? '0 0 8px rgba(94,234,212,0.75)' : '0 0 5px rgba(239,68,68,0.4)',
            }}
          />
        </div>
        <div className="absolute right-2 top-[70px] bottom-[26px] w-2 rounded-full bg-black/90 border border-white/15 overflow-hidden flex flex-col">
          <div
            className="flex-1 transition-opacity duration-300"
            style={{
              opacity: baseEnergy,
              background:
                installedCount === 0
                  ? 'linear-gradient(180deg, rgba(239,68,68,0.62) 0%, rgba(124,45,18,0.26) 100%)'
                  : 'linear-gradient(180deg, rgba(252,211,77,0.92) 0%, rgba(94,234,212,0.88) 50%, rgba(192,132,252,0.92) 100%)',
              boxShadow: installedCount > 0 ? '0 0 8px rgba(192,132,252,0.75)' : '0 0 5px rgba(239,68,68,0.4)',
            }}
          />
        </div>

        {/* Shared Timeline Display Monitor (SAME timeline info across Galaxy & Orange Planet!) */}
        <div
          className="w-[90%] rounded-xl bg-black/88 border px-2 py-1.5 mb-2.5 shadow-inner overflow-hidden"
          style={{ borderColor: monitorBorder }}
        >
          <div className="flex items-center justify-between gap-1 mb-0.5">
            <span
              className="text-[7px] font-extrabold tracking-[0.07em] uppercase truncate leading-none"
              style={{ color: monitorTextColor }}
            >
              {timelineLabel}
            </span>
            <span
              className="w-1.5 h-1.5 shrink-0 rounded-full transition-opacity duration-150"
              style={{
                backgroundColor: isOrange || isLowPower ? '#ef4444' : '#34d399',
                opacity: dimFlicker ? 0.15 : 0.95,
                boxShadow: isOrange || isLowPower ? '0 0 6px #ef4444' : '0 0 6px #34d399',
              }}
            />
          </div>
          <svg viewBox="0 0 140 18" className="w-full h-3.5 overflow-visible">
            {isLowPower || installedCount === 0 ? (
              <>
                <path
                  d={
                    signalGlitch
                      ? 'M0,9 L14,2 L24,16 L36,4 L48,15 L56,9'
                      : 'M0,9 L18,9 L26,4 L34,14 L42,9 L56,9'
                  }
                  fill="none"
                  stroke={isOrange ? '#fb923c' : '#f59e0b'}
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  opacity={dimFlicker ? 0.2 : 0.85}
                />
                <path
                  d={
                    signalGlitch
                      ? 'M86,9 L98,2 L110,16 L124,4 L140,9'
                      : 'M86,9 L102,9 L110,13 L118,6 L126,9 L140,9'
                  }
                  fill="none"
                  stroke="#f87171"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  opacity={dimFlicker ? 0.18 : 0.82}
                />
                <circle
                  cx="71"
                  cy="9"
                  r={signalGlitch ? 2.4 : 1.3}
                  fill="#ef4444"
                  opacity={dimFlicker ? 0.12 : 0.85}
                />
              </>
            ) : (
              <path
                d="M0,9 L18,9 L26,2.5 L34,15.5 L44,5 L56,13 L68,2 L80,16 L92,6 L106,12 L116,9 L140,9"
                fill="none"
                stroke="#67e8f9"
                strokeWidth="1.6"
                strokeLinecap="round"
                style={{
                  animation: 'stm-wave-pulse 1.9s ease-in-out infinite',
                }}
              />
            )}
          </svg>
        </div>

        {/* Vertical Energy Spine Connecting All 3 Crystal Slots */}
        <div className="relative flex flex-col items-center gap-2.5 py-0.5">
          <div
            className="absolute inset-y-4 w-1 rounded-full pointer-events-none transition-opacity duration-300"
            style={{
              opacity: installedCount === 0 ? (dimFlicker ? 0.08 : 0.22) : baseEnergy * 0.78,
              background:
                installedCount === 0
                  ? 'linear-gradient(180deg, rgba(239,68,68,0.45) 0%, rgba(127,29,29,0.2) 100%)'
                  : 'linear-gradient(180deg, #fcd34d 0%, #5eead4 50%, #c084fc 100%)',
            }}
          />

          {/* SLOT 1 (Top): HEXAGONAL CRYSTAL */}
          <div className="relative w-[68px] h-[68px] flex items-center justify-center">
            <div
              style={{
                animation: hasHex ? `stm-spin-cw ${13 * gearSpeedMult}s linear infinite` : undefined,
                transformOrigin: '50% 50%',
                willChange: 'transform',
              }}
              className="absolute inset-0 pointer-events-none"
            >
              <svg viewBox="0 0 100 100" className="w-full h-full">
                {hasHex ? (
                  <>
                    <circle cx="50" cy="50" r="46" fill="none" stroke="#f59e0b" strokeWidth="2.4" strokeDasharray="16 6" opacity="0.88" />
                    <circle cx="50" cy="50" r="38" fill="rgba(245,158,11,0.12)" stroke="#fde68a" strokeWidth="1" opacity="0.6" />
                  </>
                ) : (
                  <>
                    <circle cx="50" cy="50" r="46" fill="none" stroke="#9a3412" strokeWidth="2.2" strokeDasharray="28 14 16 20" opacity="0.8" />
                    <circle cx="50" cy="50" r="38" fill="rgba(127,29,29,0.12)" stroke="#57534e" strokeWidth="1.1" opacity="0.65" />
                    <path d="M50,4 L50,14" stroke="#a8a29e" strokeWidth="2" />
                    <path d="M14,72 L23,65" stroke="#78716c" strokeWidth="2" />
                  </>
                )}
              </svg>
            </div>
            {hasHex ? (
              <div className="relative z-10">
                <CrystalHexIcon className="w-10 h-10" glow={!dimFlicker} idSuffix={idSuffix} />
              </div>
            ) : (
              <EmptyCrystalSocket
                shape="hex"
                dimFlicker={dimFlicker}
                signalGlitch={signalGlitch}
                sparkBurst={sparkBurst}
                seedOffset={0}
              />
            )}
          </div>

          {/* SLOT 2 (Middle): CIRCULAR CRYSTAL */}
          <div className="relative w-[68px] h-[68px] flex items-center justify-center">
            <div
              style={{
                animation: hasCircle ? `stm-spin-ccw ${10 * gearSpeedMult}s linear infinite` : undefined,
                transformOrigin: '50% 50%',
                willChange: 'transform',
              }}
              className="absolute inset-0 pointer-events-none"
            >
              <svg viewBox="0 0 100 100" className="w-full h-full">
                {hasCircle ? (
                  <>
                    <circle cx="50" cy="50" r="46" fill="none" stroke="#14b8a6" strokeWidth="2.4" strokeDasharray="12 5 4 5" opacity="0.9" />
                    <circle cx="50" cy="50" r="38" fill="rgba(45,212,191,0.12)" stroke="#99f6e4" strokeWidth="1" opacity="0.6" />
                  </>
                ) : (
                  <>
                    <circle cx="50" cy="50" r="46" fill="none" stroke="#991b1b" strokeWidth="2.2" strokeDasharray="24 16 14 22" opacity="0.78" />
                    <circle cx="50" cy="50" r="38" fill="rgba(127,29,29,0.12)" stroke="#57534e" strokeWidth="1.1" opacity="0.65" />
                    <path d="M88,28 L79,34" stroke="#a8a29e" strokeWidth="2" />
                    <path d="M12,30 L21,35" stroke="#78716c" strokeWidth="2" />
                  </>
                )}
              </svg>
            </div>
            {hasCircle ? (
              <div className="relative z-10">
                <CrystalCircleIcon className="w-9 h-9" glow={!dimFlicker} />
              </div>
            ) : (
              <EmptyCrystalSocket
                shape="circle"
                dimFlicker={dimFlicker}
                signalGlitch={signalGlitch}
                sparkBurst={sparkBurst}
                seedOffset={1.6}
              />
            )}
          </div>

          {/* SLOT 3 (Bottom): TRIANGULAR CRYSTAL */}
          <div className="relative w-[68px] h-[68px] flex items-center justify-center">
            <div
              style={{
                animation: hasTri ? `stm-spin-cw ${12 * gearSpeedMult}s linear infinite` : undefined,
                transformOrigin: '50% 50%',
                willChange: 'transform',
              }}
              className="absolute inset-0 pointer-events-none"
            >
              <svg viewBox="0 0 100 100" className="w-full h-full">
                {hasTri ? (
                  <>
                    <circle cx="50" cy="50" r="46" fill="none" stroke="#a855f7" strokeWidth="2.4" strokeDasharray="14 6 6 6" opacity="0.9" />
                    <circle cx="50" cy="50" r="38" fill="rgba(168,85,247,0.12)" stroke="#e9d5ff" strokeWidth="1" opacity="0.6" />
                  </>
                ) : (
                  <>
                    <circle cx="50" cy="50" r="46" fill="none" stroke="#991b1b" strokeWidth="2.3" strokeDasharray="34 14 18 22" opacity="0.82" />
                    <circle cx="50" cy="50" r="38" fill="rgba(127,29,29,0.12)" stroke="#57534e" strokeWidth="1.2" opacity="0.7" />
                    <path d="M50,4 L50,15" stroke="#a8a29e" strokeWidth="2.2" />
                    <path d="M12,72 L22,64" stroke="#a8a29e" strokeWidth="2.2" />
                    <path d="M88,72 L78,64" stroke="#78716c" strokeWidth="2.2" />
                  </>
                )}
              </svg>
            </div>
            {hasTri ? (
              <div className="relative z-10">
                <CrystalTriIcon className="w-10 h-10" glow={!dimFlicker} idSuffix={idSuffix} />
              </div>
            ) : (
              <EmptyCrystalSocket
                shape="tri"
                dimFlicker={dimFlicker}
                signalGlitch={signalGlitch}
                sparkBurst={sparkBurst}
                seedOffset={3.1}
              />
            )}
          </div>
        </div>

        {/* SAME RED SIDE LEVER & HANDLE EVERYWHERE (interactive when onLeverPull is provided!) */}
        <div
          onPointerDown={handlePointerDown}
          role={onLeverPull ? 'button' : undefined}
          aria-label={onLeverPull ? 'Pull Time Machine Lever' : undefined}
          className={`absolute -right-[42px] top-[124px] w-[48px] h-[126px] flex flex-col items-center z-30 ${
            onLeverPull ? 'cursor-pointer pointer-events-auto' : 'pointer-events-none'
          }`}
        >
          {/* Armored bolted pivot box */}
          <div
            className="absolute left-0 top-[62px] w-4 h-11 rounded-r-md border"
            style={{
              borderColor: isOrange ? 'rgba(253,186,116,0.45)' : 'rgba(253,230,138,0.38)',
              background: isOrange
                ? 'linear-gradient(180deg, #9a5b32 0%, #5c321c 50%, #27120a 100%)'
                : 'linear-gradient(180deg, #64748b 0%, #334155 50%, #0f172a 100%)',
            }}
          />
          {/* Moving lever shaft + crimson-RED ball knob */}
          <motion.div
            animate={{ rotate: leverPulled ? 124 : 0 }}
            transition={{ type: 'spring', stiffness: 250, damping: 16 }}
            style={{ transformOrigin: 'center bottom' }}
            className="absolute top-[6px] flex flex-col items-center"
          >
            <div
              className="w-7 h-7 rounded-full border border-red-100/75"
              style={{
                background: 'radial-gradient(circle at 30% 26%, #fca5a5 0%, #dc2626 38%, #7f1d1d 76%, #3b0a0a 100%)',
                boxShadow:
                  isOrange || isLowPower
                    ? '0 0 14px rgba(220,38,38,0.58), inset 0 1px 4px rgba(254,226,226,0.5)'
                    : '0 0 16px rgba(239,68,68,0.72), inset 0 1px 4px rgba(254,226,226,0.6)',
              }}
            />
            <div className="w-2.5 h-[56px] bg-gradient-to-r from-[#57534e] via-[#e5e7eb] to-[#3f3f46] rounded-b-sm" />
          </motion.div>
        </div>
      </div>
      </div>
    </div>
  );

  // Subtle ambient drift ONLY in backdrop mode (Galaxy owns its own drift/wobble/fall motion wrapper!)
  if (isBackdrop) {
    return (
      <div
        style={{ animation: 'stm-float-bkd 14s ease-in-out infinite', willChange: 'transform' }}
        className="flex items-center justify-center pointer-events-none"
      >
        {machineBody}
      </div>
    );
  }

  return machineBody;
}
