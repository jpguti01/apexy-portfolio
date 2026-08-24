import Link from 'next/link';
import type { CSSProperties } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { CountUp } from './count-up';
import { cn } from '@/lib/utils';

export type StatVisual = 'patients' | 'revenue' | 'nps' | 'views' | 'returns';
export type StatPatientAvatar = { name: string; avatarUrl?: string | null };

interface Props {
  label: string;
  value: number | string;
  hint?: string;
  rgb: string;
  href: string;
  visual: StatVisual;
  pulse?: boolean;
  prefix?: string;
  suffix?: string;
  sparkline?: number[];
  patientAvatars?: StatPatientAvatar[];
}

function pointsToPolyline(points: number[]): string {
  if (points.length === 0) return '';
  const max = Math.max(...points);
  const min = Math.min(...points);
  const range = Math.max(1, max - min);

  return points
    .map((p, i) => {
      const x = (i / Math.max(1, points.length - 1)) * 160;
      const y = 52 - ((p - min) / range) * 42;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
}

function initialsFromName(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase() || 'P';
}

function PatientsSculpture({ rgb, patients = [] }: { rgb: string; patients?: StatPatientAvatar[] }) {
  const fallbackPatients: StatPatientAvatar[] = [
    { name: 'Ana Pereira' },
    { name: 'Roberto Lima' },
    { name: 'Julia Rocha' },
    { name: 'Pedro Castro' },
    { name: 'Carlos Mendes' },
    { name: 'Beatriz Lima' },
    { name: 'Marina Alves' },
  ];
  const displayPatients = [...patients, ...fallbackPatients].slice(0, 7);

  return (
    <div
      aria-hidden
      className="stat-object stat-object-patients stat-patient-cluster relative h-[108px] w-[166px] md:h-[120px] md:w-[188px]"
      style={{ '--patient-rgb': rgb } as CSSProperties}
    >
      <span className="absolute inset-x-4 bottom-0 h-5 rounded-full bg-black/50 blur-md" />
      <span className="stat-patient-hex-shell absolute left-1/2 top-1/2 h-[92px] w-[142px] -translate-x-1/2 -translate-y-1/2 md:h-[104px] md:w-[160px]" />
      <svg className="absolute inset-0 h-full w-full overflow-visible" viewBox="0 0 188 120">
        <path d="M94 14 L142 39 L142 82 L94 107 L46 82 L46 39 Z" fill="none" stroke={`rgb(${rgb} / 0.34)`} strokeWidth="1.25" />
        <path d="M94 31 L119 44 M94 31 L69 44 M94 31 L94 62 M69 44 L72 79 M119 44 L116 79 M72 79 L94 62 M116 79 L94 62 M94 62 L94 94" fill="none" stroke={`rgb(${rgb} / 0.24)`} strokeWidth="1" strokeLinecap="round" />
        <path d="M55 84 C76 101 113 101 134 84" fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="1.1" strokeLinecap="round" />
        <circle cx="94" cy="62" r="3.2" fill={`rgb(${rgb})`} opacity="0.86" />
        <circle cx="94" cy="31" r="2.6" fill={`rgb(${rgb})`} opacity="0.7" />
        <circle cx="69" cy="44" r="2.3" fill={`rgb(${rgb})`} opacity="0.62" />
        <circle cx="119" cy="44" r="2.3" fill={`rgb(${rgb})`} opacity="0.62" />
      </svg>
      {displayPatients.map((patient, index) => {
        const positions = [
          'left-[60px] top-[36px] h-[46px] w-[46px] md:left-[67px] md:top-[39px] md:h-[54px] md:w-[54px]',
          'left-[65px] top-[8px] h-[34px] w-[34px] md:left-[74px] md:top-[8px] md:h-[38px] md:w-[38px]',
          'left-[28px] top-[28px] h-[36px] w-[36px] md:left-[32px] md:top-[32px] md:h-[40px] md:w-[40px]',
          'right-[28px] top-[28px] h-[36px] w-[36px] md:right-[32px] md:top-[32px] md:h-[40px] md:w-[40px]',
          'left-[35px] top-[69px] h-[32px] w-[32px] md:left-[42px] md:top-[76px] md:h-[36px] md:w-[36px]',
          'right-[35px] top-[69px] h-[32px] w-[32px] md:right-[42px] md:top-[76px] md:h-[36px] md:w-[36px]',
          'left-[70px] top-[86px] h-[30px] w-[30px] md:left-[80px] md:top-[94px] md:h-[34px] md:w-[34px]',
        ];

        return (
          <span
            key={`${patient.name}-${index}`}
            className={cn(
              'stat-patient-avatar absolute flex items-center justify-center overflow-hidden rounded-full border border-white/28 bg-black/55 text-[11px] font-bold text-white shadow-[0_13px_28px_rgba(0,0,0,0.42),inset_0_1px_0_rgba(255,255,255,0.18)] ring-1 ring-[rgb(var(--color-primary-rgb)/0.2)] transition-transform duration-500 group-hover:-translate-y-1 group-hover:scale-110',
              positions[index],
            )}
          >
            {patient.avatarUrl ? (
              <img src={patient.avatarUrl} alt="" className="h-full w-full object-cover" loading="lazy" decoding="async" />
            ) : (
              <span className="relative z-10">{initialsFromName(patient.name)}</span>
            )}
          </span>
        );
      })}
      <span className="absolute left-1/2 top-[57px] h-2 w-2 -translate-x-1/2 rounded-full bg-white/80 shadow-[0_0_18px_rgb(var(--color-primary-rgb)/0.65)] md:top-[62px]" />
    </div>
  );
}

function RevenueSculpture({ rgb }: { rgb: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 220 132"
      className="stat-object stat-object-revenue h-[108px] w-[178px] overflow-visible md:h-[124px] md:w-[204px]"
    >
      <defs>
        <linearGradient id="revenue-frame" x1="4%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#8b634b" />
          <stop offset="42%" stopColor="#2b1c15" />
          <stop offset="72%" stopColor="#a96c48" />
          <stop offset="100%" stopColor="#1a100d" />
        </linearGradient>
        <linearGradient id="revenue-inner-frame" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#f0b18a" stopOpacity="0.9" />
          <stop offset="35%" stopColor="#4c2f22" stopOpacity="0.82" />
          <stop offset="100%" stopColor="#160d0a" stopOpacity="0.98" />
        </linearGradient>
        <linearGradient id="revenue-window" x1="9%" y1="0%" x2="92%" y2="100%">
          <stop offset="0%" stopColor="#2b221e" />
          <stop offset="54%" stopColor="#0a0807" />
          <stop offset="100%" stopColor="#1f120d" />
        </linearGradient>
        <linearGradient id="revenue-gold" x1="5%" y1="0%" x2="95%" y2="100%">
          <stop offset="0%" stopColor="#fff3b8" />
          <stop offset="38%" stopColor="#e9a64e" />
          <stop offset="72%" stopColor={`rgb(${rgb})`} />
          <stop offset="100%" stopColor="#5b2c12" />
        </linearGradient>
        <linearGradient id="revenue-note" x1="4%" y1="0%" x2="96%" y2="100%">
          <stop offset="0%" stopColor="#b9d0a5" />
          <stop offset="44%" stopColor="#526d4c" />
          <stop offset="100%" stopColor="#182314" />
        </linearGradient>
        <radialGradient id="revenue-coin" cx="35%" cy="25%" r="74%">
          <stop offset="0%" stopColor="#fff7d0" />
          <stop offset="40%" stopColor={`rgb(${rgb})`} />
          <stop offset="100%" stopColor="#3d1d0e" />
        </radialGradient>
        <filter id="revenue-panel-shadow" x="-28%" y="-35%" width="165%" height="180%">
          <feDropShadow dx="0" dy="16" stdDeviation="9" floodColor="#000000" floodOpacity="0.54" />
          <feDropShadow dx="0" dy="0" stdDeviation="10" floodColor={`rgb(${rgb})`} floodOpacity="0.17" />
        </filter>
        <filter id="revenue-neon" x="-80%" y="-80%" width="260%" height="260%">
          <feGaussianBlur stdDeviation="2.2" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <pattern id="revenue-brush" width="12" height="12" patternUnits="userSpaceOnUse">
          <path d="M0 8 C4 5 8 5 12 2 M-3 14 C2 10 7 10 15 6" fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="0.7" />
        </pattern>
      </defs>

      <ellipse cx="111" cy="117" rx="72" ry="12" fill="#000" opacity="0.44" />
      <g filter="url(#revenue-panel-shadow)">
        <rect x="14" y="8" width="192" height="104" rx="24" fill="url(#revenue-frame)" stroke="rgba(255,255,255,0.24)" strokeWidth="1.1" />
        <rect x="16" y="10" width="188" height="100" rx="22" fill="url(#revenue-brush)" opacity="0.72" />
        <rect x="28" y="19" width="164" height="67" rx="18" fill="url(#revenue-inner-frame)" stroke="rgba(255,255,255,0.18)" strokeWidth="1" />
        <rect x="38" y="29" width="144" height="47" rx="13" fill="url(#revenue-window)" stroke={`rgb(${rgb} / 0.42)`} strokeWidth="0.9" />
        <rect x="45" y="24" width="5" height="57" rx="2.5" fill={`rgb(${rgb} / 0.55)`} filter="url(#revenue-neon)" opacity="0.72" />
        <rect x="170" y="24" width="5" height="57" rx="2.5" fill={`rgb(${rgb} / 0.55)`} filter="url(#revenue-neon)" opacity="0.72" />
        <g className="stat-revenue-notes" transform="translate(67 35) rotate(-4)">
          <rect x="0" y="0" width="75" height="30" rx="4" fill="#130f0d" opacity="0.38" />
          <rect x="2" y="-2" width="75" height="31" rx="4" fill="url(#revenue-note)" stroke="rgba(255,255,255,0.18)" strokeWidth="0.8" />
          <path d="M11 6 H22 M58 6 H66 M11 23 H22 M58 23 H66" stroke="rgba(255,255,255,0.22)" strokeWidth="0.9" strokeLinecap="round" />
          <circle cx="39" cy="14" r="9" fill="rgba(0,0,0,0.18)" stroke="rgba(255,255,255,0.16)" />
          <path d="M39 7 V22 M34 11 C36 8.5 42.5 9 44 12 C45.7 15.6 34.2 14.2 34.5 18 C34.8 21.6 42.8 21.4 44.6 18.8" fill="none" stroke="#1b2f18" strokeWidth="1.8" strokeLinecap="round" />
        </g>
        <g className="stat-revenue-bars" transform="translate(76 67)">
          <polygon points="0,10 46,0 70,11 24,22" fill="url(#revenue-gold)" stroke="rgba(255,255,255,0.28)" strokeWidth="0.8" />
          <polygon points="24,22 70,11 70,22 24,33" fill="#6f3519" opacity="0.92" />
          <polygon points="0,10 24,22 24,33 0,21" fill="#a05c2b" opacity="0.92" />
          <g transform="translate(39 4)">
            <polygon points="0,10 42,0 64,10 21,20" fill="url(#revenue-gold)" stroke="rgba(255,255,255,0.28)" strokeWidth="0.8" />
            <polygon points="21,20 64,10 64,20 21,31" fill="#6a3118" opacity="0.92" />
            <polygon points="0,10 21,20 21,31 0,20" fill="#b26731" opacity="0.92" />
          </g>
        </g>
        <g className="stat-revenue-mini-chart" transform="translate(52 65)">
          <rect x="0" y="0" width="50" height="31" rx="8" fill="rgba(0,0,0,0.42)" stroke="rgba(255,255,255,0.16)" strokeWidth="0.9" />
          <path d="M8 23 H42" stroke="rgba(255,255,255,0.14)" strokeWidth="1" strokeLinecap="round" />
          <rect x="10" y="17" width="4" height="6" rx="1.5" fill={`rgb(${rgb})`} opacity="0.7" />
          <rect x="19" y="13" width="4" height="10" rx="1.5" fill={`rgb(${rgb})`} opacity="0.82" />
          <rect x="28" y="9" width="4" height="14" rx="1.5" fill="#f2bd74" opacity="0.9" />
          <rect x="37" y="6" width="4" height="17" rx="1.5" fill="#f7d19b" opacity="0.95" />
          <path d="M8 19 C15 17 17 10 24 13 C31 16 32 7 42 7" fill="none" stroke="#d7f56a" strokeWidth="1.7" strokeLinecap="round" />
        </g>
        <g className="stat-revenue-coin" transform="translate(142 28)">
          <circle cx="24" cy="24" r="23" fill="url(#revenue-coin)" stroke="rgba(255,255,255,0.4)" strokeWidth="1.2" />
          <circle cx="24" cy="24" r="15" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="1" />
          <path d="M24 12 V36 M18 18 C20 15 29 15 31 19 C33.2 24 18.2 21.7 18.5 28 C18.8 33.4 29.3 33.4 31.6 29" fill="none" stroke="#2f180d" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="17" cy="16" r="4" fill="#fff8d8" opacity="0.54" />
        </g>
        <g className="stat-revenue-coin" transform="translate(138 56) scale(0.56)" opacity="0.9">
          <circle cx="24" cy="24" r="23" fill="url(#revenue-coin)" stroke="rgba(255,255,255,0.34)" strokeWidth="1.4" />
          <path d="M24 12 V36 M18 18 C20 15 29 15 31 19 C33.2 24 18.2 21.7 18.5 28 C18.8 33.4 29.3 33.4 31.6 29" fill="none" stroke="#2f180d" strokeWidth="2.4" strokeLinecap="round" />
        </g>
        <g className="stat-revenue-coin" transform="translate(153 66) scale(0.42)" opacity="0.82">
          <circle cx="24" cy="24" r="23" fill="url(#revenue-coin)" stroke="rgba(255,255,255,0.34)" strokeWidth="1.6" />
          <path d="M24 12 V36 M18 18 C20 15 29 15 31 19 C33.2 24 18.2 21.7 18.5 28 C18.8 33.4 29.3 33.4 31.6 29" fill="none" stroke="#2f180d" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      </g>
    </svg>
  );
}

function NpsSculpture({ rgb }: { rgb: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 180 120"
      className="stat-object stat-object-nps h-[96px] w-[148px] overflow-visible md:h-[110px] md:w-[170px]"
    >
      <defs>
        <radialGradient id="nps-medal" cx="34%" cy="24%" r="78%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.86" />
          <stop offset="32%" stopColor="#fff6d1" stopOpacity="0.45" />
          <stop offset="70%" stopColor="#6c675d" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#090909" stopOpacity="0.96" />
        </radialGradient>
        <linearGradient id="nps-rim" x1="12%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.7" />
          <stop offset="46%" stopColor={`rgb(${rgb})`} stopOpacity="0.48" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0.08" />
        </linearGradient>
        <linearGradient id="nps-star-fill" x1="18%" y1="0%" x2="86%" y2="100%">
          <stop offset="0%" stopColor="#fff8cd" />
          <stop offset="48%" stopColor={`rgb(${rgb})`} />
          <stop offset="100%" stopColor="#7a4e19" />
        </linearGradient>
        <filter id="nps-shadow" x="-35%" y="-40%" width="180%" height="190%">
          <feDropShadow dx="0" dy="17" stdDeviation="9" floodColor="#000000" floodOpacity="0.47" />
          <feDropShadow dx="0" dy="0" stdDeviation="10" floodColor={`rgb(${rgb})`} floodOpacity="0.18" />
        </filter>
        <filter id="nps-star-glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="2.1" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <ellipse cx="90" cy="100" rx="48" ry="12" fill="#000" opacity="0.44" />
      <g filter="url(#nps-shadow)">
        <g transform="translate(45 10)">
          <circle cx="45" cy="47" r="43" fill="url(#nps-medal)" stroke="url(#nps-rim)" strokeWidth="1.3" />
          <path d="M45 4 L57 47 L45 90 L33 47 Z M2 47 H88 M15 19 L75 75 M75 19 L15 75" fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="1" strokeLinecap="round" />
          <circle cx="45" cy="47" r="30" fill={`rgb(${rgb})`} opacity="0.08" />
          <path
            className="stat-nps-star"
            d="M45 22 L52 39 L70 40 L56 51 L61 69 L45 59 L29 69 L34 51 L20 40 L38 39 Z"
            fill="url(#nps-star-fill)"
            stroke="rgba(255,255,255,0.5)"
            strokeWidth="1"
            filter="url(#nps-star-glow)"
          />
          <g className="stat-rating-dots" transform="translate(24 85)">
            {[0, 1, 2, 3, 4].map((i) => (
              <circle key={i} cx={i * 10.5} cy="0" r="2.2" fill={`rgb(${rgb})`} opacity={i < 5 ? '0.82' : '0.22'} />
            ))}
          </g>
          <circle cx="34" cy="29" r="4" fill="#fff" opacity="0.5" />
          <circle cx="68" cy="43" r="2.7" fill="#b58cff" opacity="0.68" />
        </g>
      </g>
    </svg>
  );
}

function ReturnsSculpture({ rgb, active }: { rgb: string; active: boolean }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 220 132"
      className={cn(
        'stat-object stat-object-returns h-[108px] w-[178px] overflow-visible md:h-[124px] md:w-[204px]',
        active && 'is-active',
      )}
      >
      <defs>
        <linearGradient id="returns-frame" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#6d4c83" />
          <stop offset="38%" stopColor="#211425" />
          <stop offset="72%" stopColor="#8c5ac2" />
          <stop offset="100%" stopColor="#120916" />
        </linearGradient>
        <linearGradient id="returns-inner-frame" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#d5b3ff" stopOpacity="0.78" />
          <stop offset="42%" stopColor="#4b2c66" stopOpacity="0.8" />
          <stop offset="100%" stopColor="#120916" stopOpacity="0.98" />
        </linearGradient>
        <linearGradient id="returns-window" x1="8%" y1="0%" x2="95%" y2="100%">
          <stop offset="0%" stopColor="#2a1c34" />
          <stop offset="54%" stopColor="#0b0710" />
          <stop offset="100%" stopColor="#22102e" />
        </linearGradient>
        <linearGradient id="returns-glass" x1="8%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#f0ddff" stopOpacity="0.55" />
          <stop offset="42%" stopColor={`rgb(${rgb})`} stopOpacity="0.38" />
          <stop offset="100%" stopColor="#16091f" stopOpacity="0.96" />
        </linearGradient>
        <radialGradient id="returns-core" cx="42%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.9" />
          <stop offset="38%" stopColor={`rgb(${rgb})`} stopOpacity="0.76" />
          <stop offset="100%" stopColor="#171021" stopOpacity="0.95" />
        </radialGradient>
        <filter id="returns-panel-shadow" x="-28%" y="-35%" width="165%" height="180%">
          <feDropShadow dx="0" dy="16" stdDeviation="9" floodColor="#000000" floodOpacity="0.56" />
          <feDropShadow dx="0" dy="0" stdDeviation="11" floodColor={`rgb(${rgb})`} floodOpacity="0.22" />
        </filter>
        <filter id="returns-neon" x="-80%" y="-80%" width="260%" height="260%">
          <feGaussianBlur stdDeviation="2.25" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <pattern id="returns-brush" width="12" height="12" patternUnits="userSpaceOnUse">
          <path d="M0 9 C4 5 8 5 12 1 M-4 15 C2 10 8 10 15 5" fill="none" stroke="rgba(255,255,255,0.065)" strokeWidth="0.7" />
        </pattern>
      </defs>

      <ellipse cx="111" cy="117" rx="72" ry="12" fill="#000" opacity="0.45" />
      <g filter="url(#returns-panel-shadow)">
        <rect x="14" y="8" width="192" height="104" rx="24" fill="url(#returns-frame)" stroke="rgba(255,255,255,0.24)" strokeWidth="1.1" />
        <rect x="16" y="10" width="188" height="100" rx="22" fill="url(#returns-brush)" opacity="0.72" />
        <rect x="28" y="19" width="164" height="67" rx="18" fill="url(#returns-inner-frame)" stroke="rgba(255,255,255,0.18)" strokeWidth="1" />
        <rect x="38" y="29" width="144" height="47" rx="13" fill="url(#returns-window)" stroke={`rgb(${rgb} / 0.42)`} strokeWidth="0.9" />
        <rect x="45" y="24" width="5" height="57" rx="2.5" fill={`rgb(${rgb} / 0.68)`} filter="url(#returns-neon)" opacity="0.9" />
        <rect x="170" y="24" width="5" height="57" rx="2.5" fill={`rgb(${rgb} / 0.68)`} filter="url(#returns-neon)" opacity="0.9" />

        <g className="stat-return-growth-path" transform="translate(52 63)" opacity="0.86">
          <path d="M0 26 C10 14 20 22 31 12 C42 2 51 9 62 0" fill="none" stroke={`rgb(${rgb} / 0.48)`} strokeWidth="2" strokeLinecap="round" />
          <path d="M5 30 V20 M18 30 V16 M31 30 V11" stroke="rgba(255,255,255,0.18)" strokeWidth="1.2" strokeLinecap="round" />
          <path d="M0 31 H65" stroke="rgba(255,255,255,0.12)" strokeWidth="1" strokeLinecap="round" />
        </g>
        <g className="stat-return-hourglass" transform="translate(96 34)">
          <path d="M8 0 H39 M8 50 H39" stroke="rgba(255,255,255,0.34)" strokeWidth="2.1" strokeLinecap="round" />
          <path d="M13 4 C14 17 26 20 26 25 C26 30 14 33 13 46 M34 4 C33 17 21 20 21 25 C21 30 33 33 34 46" fill="none" stroke="url(#returns-glass)" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M19 14 C23 18 28 18 32 14 M18 36 C23 31 29 31 34 36" fill="none" stroke={`rgb(${rgb} / 0.68)`} strokeWidth="1.7" strokeLinecap="round" />
          <circle cx="24" cy="25" r="4" fill={`rgb(${rgb})`} opacity={active ? 0.82 : 0.48} />
        </g>
        <g className="stat-return-orbit" transform="translate(75 24)">
          <circle cx="25" cy="25" r="25" fill="rgba(255,255,255,0.04)" stroke={`rgb(${rgb})`} strokeOpacity={active ? 0.5 : 0.28} strokeWidth="5.5" />
          <circle cx="25" cy="25" r="15" fill="url(#returns-core)" stroke="rgba(255,255,255,0.3)" strokeWidth="1" />
          <path className="stat-return-arrow" d="M41 20 C38 10 27 6 18 10 M18 10 L21 3 M18 10 L25 13" fill="none" stroke="rgba(255,255,255,0.86)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <path className="stat-return-arrow" d="M9 31 C13 41 25 45 34 40 M34 40 L31 47 M34 40 L27 37" fill="none" stroke={`rgb(${rgb})`} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="41" cy="20" r="2.4" fill="#fff" opacity="0.78" />
        </g>
        <g className="stat-return-calendar" transform="translate(137 55)">
          <rect x="0" y="0" width="34" height="29" rx="5" fill="rgba(0,0,0,0.38)" stroke="rgba(255,255,255,0.2)" />
          <path d="M0 9 H34" stroke={`rgb(${rgb} / 0.42)`} strokeWidth="1.5" />
          <path d="M9 17 H13 M20 17 H24 M9 23 H13 M20 23 H24" stroke="rgba(255,255,255,0.28)" strokeWidth="1.4" strokeLinecap="round" />
        </g>
        <g className="stat-return-plants" transform="translate(54 79)" opacity="0.72">
          <path d="M0 18 C3 8 7 4 12 0 M12 18 C14 10 18 8 24 4 M28 18 C27 10 30 5 36 1" fill="none" stroke={`rgb(${rgb} / 0.48)`} strokeWidth="1.4" strokeLinecap="round" />
          <ellipse cx="8" cy="7" rx="3" ry="6" fill={`rgb(${rgb} / 0.3)`} transform="rotate(-28 8 7)" />
          <ellipse cx="20" cy="10" rx="3" ry="5" fill={`rgb(${rgb} / 0.3)`} transform="rotate(24 20 10)" />
          <ellipse cx="32" cy="7" rx="3" ry="5" fill={`rgb(${rgb} / 0.3)`} transform="rotate(-18 32 7)" />
        </g>
      </g>
    </svg>
  );
}

function ViewSculpture({ rgb }: { rgb: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 180 120"
      className="stat-object stat-object-views h-[96px] w-[148px] overflow-visible md:h-[110px] md:w-[170px]"
    >
      <defs>
        <radialGradient id="views-lens" cx="44%" cy="34%" r="72%">
          <stop offset="0%" stopColor="white" stopOpacity="0.92" />
          <stop offset="36%" stopColor={`rgb(${rgb})`} stopOpacity="0.72" />
          <stop offset="100%" stopColor="#07090d" stopOpacity="0.95" />
        </radialGradient>
        <linearGradient id="views-frame" x1="8%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.22" />
          <stop offset="48%" stopColor={`rgb(${rgb})`} stopOpacity="0.18" />
          <stop offset="100%" stopColor="#07090d" stopOpacity="0.92" />
        </linearGradient>
        <filter id="views-shadow" x="-35%" y="-35%" width="170%" height="180%">
          <feDropShadow dx="0" dy="16" stdDeviation="10" floodColor="#000000" floodOpacity="0.44" />
          <feDropShadow dx="0" dy="0" stdDeviation="9" floodColor={`rgb(${rgb})`} floodOpacity="0.18" />
        </filter>
      </defs>

      <ellipse cx="91" cy="98" rx="58" ry="12" fill="#000" opacity="0.4" />
      <g filter="url(#views-shadow)">
        <path d="M32 58 C46 34 65 23 91 23 C117 23 136 34 150 58 C136 82 117 93 91 93 C65 93 46 82 32 58 Z" fill="url(#views-frame)" stroke="rgba(255,255,255,0.24)" strokeWidth="1.3" />
        <circle cx="91" cy="58" r="31" fill="url(#views-lens)" stroke="rgba(255,255,255,0.32)" strokeWidth="1.2" />
        <circle cx="91" cy="58" r="13" fill="#050609" stroke={`rgb(${rgb})`} strokeOpacity="0.55" strokeWidth="2.2" />
        <circle cx="83" cy="49" r="5" fill="white" opacity="0.72" />
        <path d="M53 58 C65 47 77 41 91 41 C105 41 117 47 129 58" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="1.1" />
      </g>
    </svg>
  );
}

function MetricSculpture({ visual, rgb, active, patientAvatars }: { visual: StatVisual; rgb: string; active: boolean; patientAvatars?: StatPatientAvatar[] }) {
  if (visual === 'patients') return <PatientsSculpture rgb={rgb} patients={patientAvatars} />;
  if (visual === 'revenue') return <RevenueSculpture rgb={rgb} />;
  if (visual === 'nps') return <NpsSculpture rgb={rgb} />;
  if (visual === 'returns') return <ReturnsSculpture rgb={rgb} active={active} />;
  return <ViewSculpture rgb={rgb} />;
}

function statLegend(visual: StatVisual): string {
  if (visual === 'patients') return 'RETENÇÃO';
  if (visual === 'revenue') return 'PAGAMENTOS';
  if (visual === 'nps') return 'AVALIAÇÃO';
  if (visual === 'returns') return 'RETORNO DE VENDAS';
  return 'VISIBILIDADE';
}

export function DashboardStatCard({
  label,
  value,
  hint,
  rgb,
  href,
  visual,
  pulse,
  prefix,
  suffix,
  sparkline,
  patientAvatars,
}: Props) {
  const polyline = sparkline ? pointsToPolyline(sparkline) : '';
  const numericValue = typeof value === 'number' ? value : Number.parseFloat(String(value).replace(/[^\d.-]/g, ''));
  const activeVisual = Number.isFinite(numericValue) && numericValue > 0;
  const isNegativeRevenue = visual === 'revenue' && typeof hint === 'string' && hint.trim().startsWith('-');
  const trendRgb = isNegativeRevenue ? '190 72 72' : rgb;
  const isMetalVisual = visual === 'revenue' || visual === 'returns';

  return (
    <Link
      href={href}
      data-visual={visual}
      className={cn(
        'dashboard-stat-card group relative block min-h-[210px] overflow-hidden rounded-card border border-[var(--color-border)] p-4 backdrop-blur-xl md:min-h-[230px] md:p-5',
        isMetalVisual && 'dashboard-stat-card-metal',
        pulse && 'animate-pulse-glow',
      )}
      style={{
        '--stat-rgb': rgb,
        '--trend-rgb': trendRgb,
      } as CSSProperties}
    >
      <span
        aria-hidden
        className="stat-card-orbit"
      />
      <span
        aria-hidden
        className="stat-card-wash"
      />
      <span
        aria-hidden
        className="stat-card-sheen"
      />
      {isMetalVisual && (
        <>
          <span aria-hidden className="stat-metal-plate" />
          <span aria-hidden className="stat-metal-side stat-metal-side-left" />
          <span aria-hidden className="stat-metal-side stat-metal-side-right" />
        </>
      )}
      <span
        aria-hidden
        className="absolute inset-x-4 top-0 h-px opacity-55"
        style={{ background: `linear-gradient(90deg, transparent, rgb(${rgb} / 0.38), transparent)` }}
      />
      <span
        aria-hidden
        className="absolute -left-16 -top-20 h-40 w-40 rounded-full opacity-40 blur-3xl transition-opacity duration-700 group-hover:opacity-70"
        style={{ background: `rgb(${rgb} / 0.18)` }}
      />
      <span
        className="stat-context-pill absolute right-12 top-5 z-20 rounded-full border px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.14em]"
        style={{
          borderColor: `rgb(${rgb} / 0.28)`,
          background: `rgb(${rgb} / 0.1)`,
          color: `rgb(${rgb})`,
        }}
      >
        {statLegend(visual)}
      </span>
      <div className="stat-visual-stage relative z-10 h-[108px] md:h-[122px]">
        <div className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center">
          <MetricSculpture visual={visual} rgb={rgb} active={activeVisual} patientAvatars={patientAvatars} />
        </div>
        <span
          className="stat-arrow absolute right-0 top-0 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/12 bg-white/[0.055] text-text-muted/70 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
          aria-hidden
        >
          <ArrowUpRight size={14} />
        </span>
      </div>

      {polyline && (
        <svg
          aria-hidden
          viewBox="0 0 160 58"
          className="stat-sparkline absolute bottom-4 right-4 h-16 w-36"
        >
          <polyline
            points={polyline}
            fill="none"
            stroke={`rgb(${trendRgb} / 0.16)`}
            strokeWidth="8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <polyline
            points={polyline}
            fill="none"
            stroke={`rgb(${trendRgb} / 0.68)`}
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}

      <div className="stat-value-block relative z-10 mt-1">
        <p className="text-3xl font-bold leading-none tabular-nums text-text-primary md:text-4xl" style={{ letterSpacing: '0' }}>
          {typeof value === 'number'
            ? <CountUp value={value} prefix={prefix} suffix={suffix} />
            : <>{prefix}{value}{suffix}</>
          }
        </p>
        <p className="mt-2 text-[13px] font-medium text-text-muted">{label}</p>
        {hint && (
          <p className={cn(
            'mt-1.5 max-w-[15rem] text-[11px] font-semibold leading-snug text-text-muted/78',
            isNegativeRevenue && 'text-red-300/82',
          )}>
            {hint}
          </p>
        )}
      </div>
    </Link>
  );
}
