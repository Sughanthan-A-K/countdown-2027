import React from 'react';

// Grounded hooded Orange-Planet nomad ("Vael") — full standing body with boots, arms,
// ember-gold tattered cloak, shadowed scarf & glowing amber eyes. Fits the Orange Planet natively!
export default function EmberGuideEntity({
  isRevealing = false,
  isSpeaking = false,
  translated = false,
  summoningPortal = false,
  alienText = 'ᚺᛟ ᚲᛃᚨ ᚹᛖᛚᚺᛟᚱ · ᛊᚺᚨᚱᛞ',
  onTap = null,
}) {
  return (
    <div
      onClick={onTap}
      role={onTap ? 'button' : undefined}
      aria-label="Vael, Ember World Nomad"
      className={`relative flex flex-col items-center select-none ${
        onTap ? 'pointer-events-auto cursor-pointer' : 'pointer-events-none'
      }`}
    >
      <style>{`
        @keyframes vael-breathe {
          0%, 100% { transform: translate3d(0, 0px, 0) scaleY(1); }
          50%      { transform: translate3d(0, -3px, 0) scaleY(1.012); }
        }
        @keyframes vael-arrive {
          0%   { opacity: 0; transform: scale(0.9) translate3d(0, 14px, 0); }
          55%  { opacity: 1; transform: scale(1.02) translate3d(0, -2px, 0); }
          100% { opacity: 1; transform: scale(1) translate3d(0, 0, 0); }
        }
        @keyframes vael-glyph-glitch {
          0%, 86%, 100% { opacity: 0.94; transform: translate3d(0, 0, 0); }
          90%           { opacity: 0.5; transform: translate3d(-2px, 0, 0); }
          94%           { opacity: 1; transform: translate3d(2px, 0, 0); }
        }
        @keyframes vael-eye {
          0%, 100% { opacity: 0.78; }
          50%      { opacity: 1; }
        }
      `}</style>

      {/* Alien Voice Echo (shown ONLY before Translator is built!) */}
      {isSpeaking && !translated && (
        <div
          className="mb-2.5 px-4 py-2 rounded-2xl bg-black/78 border border-amber-400/45 text-center shadow-[0_0_22px_rgba(245,158,11,0.38)] max-w-[260px]"
          style={{ animation: 'vael-glyph-glitch 2s steps(1, end) infinite' }}
        >
          <div className="flex items-center justify-center gap-1 mb-1">
            {[5, 11, 7, 13, 8, 12, 6, 10, 4].map((h, i) => (
              <span
                key={i}
                className="w-[2.5px] rounded-full bg-amber-400/90"
                style={{ height: `${h}px` }}
              />
            ))}
          </div>
          <p className="text-[11px] font-bold tracking-[0.2em] text-amber-200/95 leading-snug">
            {alienText}
          </p>
        </div>
      )}

      {/* Grounded Standing Ember Nomad Body */}
      <div
        className="relative w-[176px] h-[284px] flex items-end justify-center"
        style={{
          transformOrigin: 'bottom center',
          animation: isRevealing
            ? 'vael-arrive 0.65s cubic-bezier(0.22, 1, 0.36, 1) forwards, vael-breathe 4.4s ease-in-out 0.65s infinite'
            : 'vael-breathe 4.4s ease-in-out infinite',
        }}
      >
        {/* Warm desert shadow underfoot anchoring him solidly on the ground */}
        <div
          className="absolute bottom-[4px] left-1/2 -translate-x-1/2 w-[108px] h-[18px] rounded-[50%] pointer-events-none"
          style={{
            background: 'radial-gradient(ellipse at center, rgba(16,5,2,0.85) 0%, rgba(16,5,2,0) 76%)',
          }}
        />

        {/* Subtle amber aura behind shoulders */}
        <div
          className="absolute top-[16px] left-1/2 -translate-x-1/2 w-[140px] h-[160px] rounded-full pointer-events-none"
          style={{
            background: summoningPortal
              ? 'radial-gradient(circle, rgba(45,212,191,0.34) 0%, rgba(20,184,166,0) 72%)'
              : 'radial-gradient(circle, rgba(234,88,12,0.28) 0%, rgba(124,45,18,0) 72%)',
          }}
        />

        <svg viewBox="0 0 180 286" className="relative z-10 w-full h-full overflow-visible">
          <defs>
            <linearGradient id="ev-cloak" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#5c2410" />
              <stop offset="48%" stopColor="#3b160a" />
              <stop offset="100%" stopColor="#1d0b05" />
            </linearGradient>
            <linearGradient id="ev-tunic" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#7c3518" />
              <stop offset="100%" stopColor="#2c1006" />
            </linearGradient>
            <linearGradient id="ev-scarf" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#c26a2b" />
              <stop offset="100%" stopColor="#6e2e12" />
            </linearGradient>
          </defs>

          {/* Back legs & sturdy desert boots standing firmly on the planet surface */}
          <path d="M68,186 L62,256 L78,256 L84,186 Z" fill="#230e07" stroke="#5c2814" strokeWidth="1.2" />
          <path d="M98,186 L104,256 L120,256 L112,186 Z" fill="#230e07" stroke="#5c2814" strokeWidth="1.2" />
          {/* Boots */}
          <path d="M58,254 L80,254 L82,272 L50,274 Q48,262 58,254 Z" fill="#170804" stroke="#7c3b1c" strokeWidth="1.2" />
          <path d="M100,254 L122,254 L132,274 L98,272 Q96,262 100,254 Z" fill="#170804" stroke="#7c3b1c" strokeWidth="1.2" />

          {/* Swept back tattered desert traveler cloak */}
          <path
            d="M52,86 C36,120 26,174 28,236 L50,214 L62,240 L84,218 L98,242 L118,216 L134,238 L150,224 C154,166 144,116 128,86 Z"
            fill="url(#ev-cloak)"
            stroke="#9a4a24"
            strokeWidth="1.5"
          />

          {/* Inner armored tunic & weathered waist belt */}
          <path d="M62,92 L118,92 L114,202 L66,202 Z" fill="url(#ev-tunic)" stroke="#4a1d0d" strokeWidth="1.4" />
          <rect x="64" y="148" width="52" height="10" rx="2" fill="#2a1107" stroke="#b45309" strokeWidth="1.2" />
          <rect x="85" y="147" width="10" height="12" rx="1.5" fill="#d97706" opacity="0.85" />

          {/* Nomad arms & wrapped gauntlets (right arm raises when summoning the Emerald Portal!) */}
          <path
            d="M62,98 C44,118 36,144 40,174 L54,172 C52,148 56,128 66,112 Z"
            fill="#4e2010"
            stroke="#8c4420"
            strokeWidth="1.2"
          />
          <circle cx="46" cy="176" r="7" fill="#3a190d" stroke="#b45309" strokeWidth="1.1" />

          {summoningPortal ? (
            <g>
              <path
                d="M118,98 C138,88 152,78 164,62 L172,72 C158,92 142,106 118,116 Z"
                fill="#4e2010"
                stroke="#5eead4"
                strokeWidth="1.3"
              />
              <circle cx="168" cy="64" r="9" fill="#14b8a6" opacity="0.85" />
              <circle cx="168" cy="64" r="15" fill="rgba(45,212,191,0.32)" />
            </g>
          ) : (
            <g>
              <path
                d="M118,98 C136,118 144,144 140,174 L126,172 C128,148 124,128 114,112 Z"
                fill="#4e2010"
                stroke="#8c4420"
                strokeWidth="1.2"
              />
              <circle cx="134" cy="176" r="7" fill="#3a190d" stroke="#b45309" strokeWidth="1.1" />
            </g>
          )}

          {/* Weathered Ember Nomad Hood */}
          <path
            d="M90,14 C62,14 48,42 50,74 C52,92 66,104 90,106 C114,104 128,92 130,74 C132,42 118,14 90,14 Z"
            fill="#471d0d"
            stroke="#b45309"
            strokeWidth="1.8"
          />
          {/* Deep shaded hood interior */}
          <path
            d="M90,26 C68,26 59,48 60,72 C61,88 73,98 90,98 C107,98 119,88 120,72 C121,48 112,26 90,26 Z"
            fill="#0d0503"
          />

          {/* Warm wrapped nomad scarf masking lower face */}
          <path
            d="M62,72 Q90,82 118,72 L116,94 Q90,106 64,94 Z"
            fill="url(#ev-scarf)"
            stroke="#451a03"
            strokeWidth="1.2"
          />
          <path d="M68,82 Q90,90 112,82" fill="none" stroke="#f59e0b" strokeWidth="1" opacity="0.45" />

          {/* Glowing Amber Eyes peering softly from beneath the hood */}
          <g style={{ animation: 'vael-eye 2.8s ease-in-out infinite' }}>
            <ellipse cx="79" cy="60" rx="5.2" ry="2.6" fill="#fef3c7" />
            <ellipse cx="79" cy="60" rx="8.5" ry="5" fill="rgba(251,146,60,0.38)" />
            <ellipse cx="101" cy="60" rx="5.2" ry="2.6" fill="#fef3c7" />
            <ellipse cx="101" cy="60" rx="8.5" ry="5" fill="rgba(251,146,60,0.38)" />
          </g>
        </svg>
      </div>
    </div>
  );
}
