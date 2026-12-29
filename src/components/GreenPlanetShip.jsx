import React from 'react';

// Crashed, damaged futuristic Spaceship discovered on the Green World (destination after Vael's Emerald Portal).
export default function GreenPlanetShip({ onInspect = null }) {
  return (
    <div
      onClick={onInspect}
      role={onInspect ? 'button' : undefined}
      aria-label="Inspect crashed spaceship"
      className={`relative flex flex-col items-center select-none ${
        onInspect ? 'pointer-events-auto cursor-pointer' : 'pointer-events-none'
      }`}
    >
      <style>{`
        @keyframes ship-beacon {
          0%, 100% { opacity: 0.25; }
          50%      { opacity: 1; }
        }
        @keyframes ship-mist {
          0%   { transform: translate3d(0, 0, 0) scale(0.6); opacity: 0; }
          30%  { opacity: 0.34; }
          100% { transform: translate3d(18px, -110px, 0) scale(1.7); opacity: 0; }
        }
      `}</style>

      {/* Soft mist rising from cracked starboard engine */}
      <div
        className="absolute right-[20%] bottom-[90px] w-[74px] h-[74px] rounded-full pointer-events-none"
        style={{
          background: 'radial-gradient(circle, rgba(167,243,208,0.28) 0%, rgba(16,185,129,0) 74%)',
          animation: 'ship-mist 5.4s ease-out infinite',
        }}
      />
      <div
        className="absolute right-[28%] bottom-[98px] w-[62px] h-[62px] rounded-full pointer-events-none"
        style={{
          background: 'radial-gradient(circle, rgba(204,251,241,0.22) 0%, rgba(16,185,129,0) 74%)',
          animation: 'ship-mist 6.2s ease-out 2.1s infinite',
        }}
      />

      <svg viewBox="0 0 360 210" className="relative z-10 w-[320px] sm:w-[370px] h-auto overflow-visible">
        <defs>
          <linearGradient id="gs-hull" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#94a3b8" />
            <stop offset="48%" stopColor="#334155" />
            <stop offset="100%" stopColor="#0f172a" />
          </linearGradient>
          <linearGradient id="gs-glass" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#5eead4" stopOpacity="0.82" />
            <stop offset="55%" stopColor="#0d9488" stopOpacity="0.48" />
            <stop offset="100%" stopColor="#042f2e" stopOpacity="0.9" />
          </linearGradient>
        </defs>

        {/* Ground impact shadow */}
        <ellipse cx="182" cy="180" rx="146" ry="20" fill="rgba(2,18,16,0.85)" />

        {/* Tilted crashed hull group */}
        <g transform="rotate(-11 180 120)">
          {/* Rear swept wing (partially damaged) */}
          <polygon points="104,116 28,154 78,162 152,138" fill="#1e293b" stroke="#0f172a" strokeWidth="2" />
          <polygon points="242,118 326,144 282,158 214,136" fill="#1e293b" stroke="#5eead4" strokeWidth="1" opacity="0.85" />

          {/* Main fuselage nose-to-thruster */}
          <path
            d="M46,128 C78,86 154,66 232,74 C282,80 318,104 326,126 C296,148 218,156 126,152 C82,150 54,140 46,128 Z"
            fill="url(#gs-hull)"
            stroke="#64748b"
            strokeWidth="2"
          />

          {/* Emerald trim stripe */}
          <path d="M74,126 Q180,114 304,126" fill="none" stroke="#2dd4bf" strokeWidth="3" opacity="0.55" />

          {/* Cracked Cockpit Canopy */}
          <path
            d="M112,92 C142,74 188,74 216,92 L202,112 C176,104 142,104 120,112 Z"
            fill="url(#gs-glass)"
            stroke="#99f6e4"
            strokeWidth="1.6"
          />
          <path d="M158,80 L166,94 L156,104 M166,94 L182,89" fill="none" stroke="#ccfbf1" strokeWidth="1.2" opacity="0.85" />

          {/* Damaged thruster bay on right */}
          <rect x="292" y="106" width="28" height="30" rx="6" fill="#091118" stroke="#475569" strokeWidth="2" />
          <ellipse cx="320" cy="121" rx="6" ry="12" fill="#0d9488" opacity="0.35" />

          {/* Panel scorch crack */}
          <path d="M234,90 L248,118 L236,140" fill="none" stroke="#090f16" strokeWidth="2.4" />
          <path d="M234,90 L248,118 L236,140" fill="none" stroke="#f59e0b" strokeWidth="0.9" opacity="0.65" />

          {/* Blinking amber emergency beacon */}
          <circle
            cx="172"
            cy="72"
            r="4.2"
            fill="#fbbf24"
            style={{ animation: 'ship-beacon 1.8s ease-in-out infinite' }}
          />
          <circle cx="172" cy="72" r="9" fill="rgba(251,191,36,0.28)" style={{ animation: 'ship-beacon 1.8s ease-in-out infinite' }} />

          {/* Bent front landing strut */}
          <line x1="118" y1="146" x2="108" y2="178" stroke="#475569" strokeWidth="4.5" strokeLinecap="round" />
          <rect x="96" y="176" width="24" height="5" rx="2" fill="#1e293b" />
        </g>

        {/* Soft emerald soil berm burying lower edge */}
        <path d="M28,176 Q116,158 214,174 T344,170 L356,204 L20,204 Z" fill="#04221d" opacity="0.88" />
      </svg>

      {/* Crisp subtle tap-hint badge */}
      <span className="-mt-2 px-3 py-1 rounded-full bg-black/58 border border-emerald-300/35 text-emerald-200/90 text-[9px] font-mono font-bold tracking-[0.2em] uppercase">
        Wrecked Vessel · Inspect
      </span>
    </div>
  );
}
