/**
 * Empty-state illustrations — SVG inline, brand-aware via currentColor.
 * Use com <EmptyState illustration={<EmptyPatients />} />.
 *
 * Princípio: gradiente lime em traço fino, fundo translúcido, mood premium.
 * currentColor herda do parent (cor do brand) → muda automático com accent.
 */

export function EmptyPatients() {
  return (
    <svg
      width="120"
      height="120"
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      style={{ color: "currentColor" }}
    >
      <defs>
        <linearGradient id="ep-glow" x1="0" y1="0" x2="120" y2="120" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="currentColor" stopOpacity="0.25" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <circle cx="60" cy="60" r="56" fill="url(#ep-glow)" />
      {/* dois pacientes estilizados */}
      <circle cx="44" cy="50" r="10" stroke="currentColor" strokeWidth="2" fill="none" opacity="0.9" />
      <path d="M28 80c0-9 7-16 16-16s16 7 16 16" stroke="currentColor" strokeWidth="2" fill="none" opacity="0.9" strokeLinecap="round" />
      <circle cx="76" cy="55" r="8" stroke="currentColor" strokeWidth="2" fill="none" opacity="0.55" />
      <path d="M62 82c0-7.5 6-13.5 14-13.5s14 6 14 13.5" stroke="currentColor" strokeWidth="2" fill="none" opacity="0.55" strokeLinecap="round" />
      {/* + indicando adicionar */}
      <circle cx="92" cy="34" r="11" fill="currentColor" opacity="0.15" />
      <path d="M92 29v10M87 34h10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function EmptyAgenda() {
  return (
    <svg
      width="120"
      height="120"
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      style={{ color: "currentColor" }}
    >
      <defs>
        <linearGradient id="ea-glow" x1="0" y1="0" x2="120" y2="120" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="currentColor" stopOpacity="0.25" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <circle cx="60" cy="60" r="56" fill="url(#ea-glow)" />
      {/* calendar */}
      <rect x="32" y="36" width="56" height="52" rx="6" stroke="currentColor" strokeWidth="2" fill="none" opacity="0.9" />
      <path d="M32 50h56" stroke="currentColor" strokeWidth="2" opacity="0.9" />
      <rect x="40" y="30" width="4" height="12" rx="2" fill="currentColor" opacity="0.9" />
      <rect x="76" y="30" width="4" height="12" rx="2" fill="currentColor" opacity="0.9" />
      {/* dots representando dias vazios */}
      <circle cx="44" cy="62" r="1.5" fill="currentColor" opacity="0.4" />
      <circle cx="56" cy="62" r="1.5" fill="currentColor" opacity="0.4" />
      <circle cx="68" cy="62" r="1.5" fill="currentColor" opacity="0.4" />
      <circle cx="80" cy="62" r="1.5" fill="currentColor" opacity="0.4" />
      <circle cx="44" cy="74" r="1.5" fill="currentColor" opacity="0.4" />
      <circle cx="56" cy="74" r="1.5" fill="currentColor" opacity="0.4" />
      <circle cx="68" cy="74" r="1.5" fill="currentColor" opacity="0.4" />
      <circle cx="80" cy="74" r="1.5" fill="currentColor" opacity="0.4" />
      {/* slot destacado */}
      <rect x="50" y="58" width="14" height="10" rx="2" fill="currentColor" opacity="0.25" />
    </svg>
  );
}

export function EmptyFoods() {
  return (
    <svg
      width="120"
      height="120"
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      style={{ color: "currentColor" }}
    >
      <defs>
        <linearGradient id="ef-glow" x1="0" y1="0" x2="120" y2="120" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="currentColor" stopOpacity="0.25" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <circle cx="60" cy="60" r="56" fill="url(#ef-glow)" />
      {/* prato estilizado */}
      <circle cx="60" cy="64" r="28" stroke="currentColor" strokeWidth="2" fill="none" opacity="0.9" />
      <circle cx="60" cy="64" r="20" stroke="currentColor" strokeWidth="1.5" fill="none" opacity="0.5" />
      {/* 3 quadrantes (P/L/C) */}
      <path d="M60 44 Q72 50 72 64" stroke="currentColor" strokeWidth="1.5" fill="none" opacity="0.5" />
      <path d="M60 44 Q48 50 48 64" stroke="currentColor" strokeWidth="1.5" fill="none" opacity="0.5" />
      {/* talheres */}
      <line x1="22" y1="44" x2="22" y2="84" stroke="currentColor" strokeWidth="2" opacity="0.8" strokeLinecap="round" />
      <line x1="98" y1="44" x2="98" y2="84" stroke="currentColor" strokeWidth="2" opacity="0.8" strokeLinecap="round" />
      <path d="M19 44v8a3 3 0 003 3 3 3 0 003-3v-8" stroke="currentColor" strokeWidth="1.5" fill="none" opacity="0.8" />
      {/* search hint */}
      <circle cx="84" cy="32" r="8" stroke="currentColor" strokeWidth="2" fill="none" opacity="0.55" />
      <line x1="90" y1="38" x2="94" y2="42" stroke="currentColor" strokeWidth="2" opacity="0.55" strokeLinecap="round" />
    </svg>
  );
}
