export function RedEnvelope({ className = '' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 210 245" role="img" aria-label="Bao lì xì đỏ">
      <defs>
        <linearGradient id="envelope-red" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#e43c31" />
          <stop offset="1" stopColor="#a9151d" />
        </linearGradient>
        <linearGradient id="envelope-gold" x1="0" x2="1">
          <stop offset="0" stopColor="#f4d77f" />
          <stop offset=".5" stopColor="#fff0b7" />
          <stop offset="1" stopColor="#c58b36" />
        </linearGradient>
      </defs>
      <path d="M29 30Q29 18 42 18h126q13 0 13 12v177q0 13-13 13H42q-13 0-13-13z" fill="url(#envelope-red)" />
      <path d="M36 34h138v167H36z" fill="none" stroke="url(#envelope-gold)" strokeWidth="3" />
      <path d="m30 62 75 55 75-55v20l-75 55-75-55z" fill="#bd2227" stroke="#e9c36c" strokeWidth="2" />
      <circle cx="105" cy="139" r="34" fill="#f7d77f" />
      <circle cx="105" cy="139" r="29" fill="#bd2525" stroke="#a61920" strokeWidth="2" />
      <text x="105" y="150" fill="#ffe8a1" fontFamily="serif" fontSize="28" fontWeight="700" textAnchor="middle">
        Lộc
      </text>
      <path d="M54 52h18m66 0h18M54 185h18m66 0h18" stroke="#efcf79" strokeLinecap="round" strokeWidth="2" />
      <circle cx="105" cy="77" r="4" fill="#f5dc9a" />
    </svg>
  )
}

export function EnvelopeBack() {
  return (
    <svg viewBox="0 0 120 166" aria-hidden="true">
      <rect x="4" y="4" width="112" height="158" rx="10" fill="#a91520" stroke="#f2cf78" strokeWidth="3" />
      <rect x="12" y="12" width="96" height="142" rx="7" fill="none" stroke="#d8a847" strokeWidth="1.5" />
      <path d="M14 32 60 67l46-35v13L60 81 14 45z" fill="#c42a2d" stroke="#e1b759" strokeWidth="1.5" />
      <circle cx="60" cy="101" r="20" fill="#f3d37b" />
      <circle cx="60" cy="101" r="16" fill="#bc262a" />
      <text x="60" y="106" fill="#ffe7a1" fontFamily="serif" fontSize="11" fontWeight="700" textAnchor="middle">
        Lộc
      </text>
      <circle cx="60" cy="28" r="2" fill="#f1d489" />
      <circle cx="60" cy="138" r="2" fill="#f1d489" />
    </svg>
  )
}

export function Blossom({ className = '' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 100 100" aria-hidden="true">
      <g fill="#fff5de" stroke="#f4d17d" strokeWidth="2">
        <ellipse cx="50" cy="23" rx="10" ry="17" />
        <ellipse cx="50" cy="23" rx="10" ry="17" transform="rotate(72 50 50)" />
        <ellipse cx="50" cy="23" rx="10" ry="17" transform="rotate(144 50 50)" />
        <ellipse cx="50" cy="23" rx="10" ry="17" transform="rotate(216 50 50)" />
        <ellipse cx="50" cy="23" rx="10" ry="17" transform="rotate(288 50 50)" />
      </g>
      <circle cx="50" cy="50" r="7" fill="#d69b35" />
    </svg>
  )
}
