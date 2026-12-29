import React from 'react';

// Eerie cloaked skeletal Keeper figure inspired by a mysterious cosmic soul-guide.
// Pure lightweight SVG + soft floating drift — dramatic, menacing, zero heavy deps or blur shaders.
export default function AshKeeperEntity({
  isRevealing = false,
  isSpeaking = false,
  translated = false,
  alienText = 'ᚺᛟ ᚲᛃᚨ ᚹᛖᛚᚺᛟᚱ · ᛊᚺᚨᚱᛞ · ᛟᛗᛖᚾ',
  onTap = null,
}) {
  return (
    <div
      onClick={onTap}
      role={onTap ? 'button' : undefined}
      aria-label="Mysterious Hooded Figure"
      className={`relative flex flex-col items-center select-none ${
        onTap ? 'pointer-events-auto cursor-pointer' : 'pointer-events-none'
      }`}
    >
      <style>{`
        @keyframes keeper-hover {
          0%, 100% { transform: translate3d(0, 0px, 0); }
          50%      { transform: translate3d(0, -10px, 0); }
        }
        @keyframes keeper-reveal-pop {
          0%   { opacity: 0; transform: scale(0.86) translate3d(0, 18px, 0); }
          45%  { opacity: 1; transform: scale(1.04) translate3d(0, -4px, 0); }
          100% { opacity: 1; transform: scale(1) translate3d(0, 0, 0); }
        }
        @keyframes keeper-eye-pulse {
          0%, 100% { opacity: 0.72; }
          50%      { opacity: 1; }
        }
        @keyframes keeper-glyph-glitch {
          0%, 88%, 100% { opacity: 0.92; transform: translate3d(0, 0, 0); }
          91%           { opacity: 0.45; transform: translate3d(-2px, 0, 0); }
          95%           { opacity: 1; transform: translate3d(2px, 0, 0); }
        }
      `}</style>

      {/* Alien Voice Signal / Unknown Glyph Echo (NO English subtitle until Translator is built!) */}
      {isSpeaking && !translated && (
        <div
          className="mb-3 px-4 py-2 rounded-2xl bg-black/75 border border-red-500/45 text-center shadow-[0_0_24px_rgba(185,28,28,0.45)] max-w-[260px]"
          style={{ animation: 'keeper-glyph-glitch 1.8s steps(1, end) infinite' }}
        >
          <div className="flex items-center justify-center gap-1 mb-1">
            {[5, 11, 7, 14, 9, 13, 6, 10, 4].map((h, i) => (
              <span
                key={i}
                className="w-[2.5px] rounded-full bg-red-400/90"
                style={{ height: `${h}px` }}
              />
            ))}
          </div>
          <p className="text-[12px] font-bold tracking-[0.22em] text-red-200/95 leading-snug">
            {alienText}
          </p>
        </div>
      )}

      {/* Main Hovering Cloaked Figure */}
      <div
        className="relative w-[178px] h-[270px] flex items-center justify-center"
        style={{
          animation: isRevealing
            ? 'keeper-reveal-pop 0.65s cubic-bezier(0.22, 1, 0.36, 1) forwards, keeper-hover 4.6s ease-in-out 0.65s infinite'
            : 'keeper-hover 4.6s ease-in-out infinite',
        }}
      >
        {/* Soft eerie crimson shadow aura behind the cloak (radial gradient, zero filter: blur) */}
        <div
          className="absolute -inset-8 rounded-full pointer-events-none"
          style={{
            background:
              'radial-gradient(ellipse at 50% 42%, rgba(127,29,29,0.52) 0%, rgba(40,8,12,0.28) 46%, rgba(0,0,0,0) 76%)',
          }}
        />

        <svg viewBox="0 0 180 270" className="relative z-10 w-full h-full overflow-visible">
          <defs>
            <linearGradient id="ak-cloak-main" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#171216" />
              <stop offset="42%" stopColor="#120b0d" />
              <stop offset="78%" stopColor="#2b0b0e" />
              <stop offset="100%" stopColor="#090304" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="ak-cloak-rim" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#7f1d1d" stopOpacity="0.85" />
              <stop offset="55%" stopColor="#2a0a0d" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#0d0507" stopOpacity="0" />
            </linearGradient>
            <radialGradient id="ak-skull" cx="46%" cy="38%" r="58%">
              <stop offset="0%" stopColor="#b91c1c" />
              <stop offset="48%" stopColor="#7f1d1d" />
              <stop offset="86%" stopColor="#2f0909" />
              <stop offset="100%" stopColor="#110203" />
            </radialGradient>
            <radialGradient id="ak-hood-depth" cx="50%" cy="46%" r="54%">
              <stop offset="0%" stopColor="#040102" />
              <stop offset="72%" stopColor="#090305" />
              <stop offset="100%" stopColor="#1c0d11" />
            </radialGradient>
          </defs>

          {/* Outer tattered hovering cloak silhouette */}
          <path
            d="M90,14 C56,14 38,44 36,80 C24,104 16,146 18,196 L30,224 L42,202 L50,248 L66,220 L78,262 L92,232 L106,258 L120,218 L134,244 L144,200 L158,226 L164,192 C164,142 156,102 144,78 C142,42 124,14 90,14 Z"
            fill="url(#ak-cloak-main)"
            stroke="url(#ak-cloak-rim)"
            strokeWidth="2.2"
          />

          {/* Inner draped mantle folds across shoulders */}
          <path
            d="M42,88 C58,112 72,130 90,136 C108,130 122,112 138,88 C128,116 116,144 90,152 C64,144 52,116 42,88 Z"
            fill="#1f080b"
            opacity="0.88"
          />
          <path d="M56,112 C62,158 58,200 50,236" fill="none" stroke="#450a0a" strokeWidth="2.2" opacity="0.55" />
          <path d="M124,112 C118,158 122,200 132,234" fill="none" stroke="#450a0a" strokeWidth="2.2" opacity="0.55" />
          <path d="M90,148 L90,238" fill="none" stroke="#080203" strokeWidth="4" opacity="0.7" />

          {/* Thin ominous outstretched skeletal sleeve hint */}
          <path
            d="M36,104 C20,118 14,138 22,154 C28,156 34,146 38,134"
            fill="#170b0d"
            stroke="#5c1315"
            strokeWidth="1.2"
          />
          <path
            d="M144,104 C160,118 166,138 158,154 C152,156 146,146 142,134"
            fill="#170b0d"
            stroke="#5c1315"
            strokeWidth="1.2"
          />

          {/* Deep cavernous cowl / hood opening */}
          <path
            d="M90,24 C63,24 52,50 53,82 C54,102 68,120 90,124 C112,120 126,102 127,82 C128,50 117,24 90,24 Z"
            fill="url(#ak-hood-depth)"
            stroke="#3b1518"
            strokeWidth="2.5"
          />
          {/* Subtle hood rim highlights */}
          <path
            d="M55,70 C54,42 69,24 90,24 C111,24 126,42 125,70"
            fill="none"
            stroke="#991b1b"
            strokeWidth="1.6"
            opacity="0.75"
          />

          {/* Gaunt Crimson Skull Head inside the deep shadow of the hood */}
          <path
            d="M90,42 C72,42 64,56 66,74 C67,85 72,94 74,101 C76,108 82,114 90,114 C98,114 104,108 106,101 C108,94 113,85 114,74 C116,56 108,42 90,42 Z"
            fill="url(#ak-skull)"
            stroke="#2a0607"
            strokeWidth="1.4"
          />

          {/* Forehead & cheekbone gaunt skeletal ridges */}
          <path d="M74,56 Q90,50 106,56" fill="none" stroke="#dc2626" strokeWidth="1" opacity="0.4" />
          <path d="M69,80 Q78,86 84,82" fill="none" stroke="#1a0304" strokeWidth="1.6" opacity="0.8" />
          <path d="M111,80 Q102,86 96,82" fill="none" stroke="#1a0304" strokeWidth="1.6" opacity="0.8" />
          <path d="M74,90 L79,98 M106,90 L101,98" stroke="#1a0304" strokeWidth="1.4" opacity="0.75" />

          {/* Hollow deep eye sockets */}
          <ellipse cx="79" cy="70" rx="7.2" ry="5.6" fill="#060102" transform="rotate(10 79 70)" />
          <ellipse cx="101" cy="70" rx="7.2" ry="5.6" fill="#060102" transform="rotate(-10 101 70)" />

          {/* Faint haunting ember-white pinpoint eyes */}
          <g style={{ animation: 'keeper-eye-pulse 2.4s ease-in-out infinite' }}>
            <circle cx="79" cy="70.5" r="2.2" fill="#fef3c7" />
            <circle cx="79" cy="70.5" r="4.2" fill="rgba(251,146,60,0.34)" />
            <circle cx="101" cy="70.5" r="2.2" fill="#fef3c7" />
            <circle cx="101" cy="70.5" r="4.2" fill="rgba(251,146,60,0.34)" />
          </g>

          {/* Gaunt skeletal nasal cavity */}
          <path d="M90,77 L86.5,87 L90,85.5 L93.5,87 Z" fill="#090203" />

          {/* Subtle dark shadowed teeth / jaw line */}
          <path d="M79,99 Q90,104 101,99" fill="none" stroke="#0d0203" strokeWidth="2.8" />
          <path d="M83,98 L83,103 M87,99 L87,104 M90,99 L90,104.5 M93,99 L93,104 M97,98 L97,103" stroke="#7f1d1d" strokeWidth="0.9" opacity="0.7" />
        </svg>
      </div>
    </div>
  );
}
