import { cn } from '@/lib/utils'

export type MealPlateTone = 'morning' | 'fresh' | 'warm' | 'night' | 'protein'

type MealPlateArtProps = {
  className?: string
  tone?: MealPlateTone
  compact?: boolean
}

const TONES: Record<MealPlateTone, {
  plate: string
  rim: string
  accent: string
  accent2: string
  protein: string
  green: string
  shadow: string
}> = {
  morning: {
    plate: '#f5f7eb',
    rim: '#d8f56a',
    accent: '#f5c15f',
    accent2: '#b57cf5',
    protein: '#f8fafc',
    green: '#9cc84a',
    shadow: 'rgba(212,245,106,0.28)',
  },
  fresh: {
    plate: '#eefcf5',
    rim: '#d4f56a',
    accent: '#d4f56a',
    accent2: '#b57cf5',
    protein: '#f6f0df',
    green: '#9cc84a',
    shadow: 'rgba(212,245,106,0.26)',
  },
  warm: {
    plate: '#fff3df',
    rim: '#d4f56a',
    accent: '#f59e0b',
    accent2: '#b57cf5',
    protein: '#f7b267',
    green: '#84cc16',
    shadow: 'rgba(245,158,11,0.24)',
  },
  night: {
    plate: '#edf1ff',
    rim: '#8b5cf6',
    accent: '#d4f56a',
    accent2: '#f5874a',
    protein: '#d7c7ff',
    green: '#9cc84a',
    shadow: 'rgba(139,92,246,0.30)',
  },
  protein: {
    plate: '#f8fafc',
    rim: '#d4f56a',
    accent: '#d4f56a',
    accent2: '#f5874a',
    protein: '#c7d2fe',
    green: '#9cc84a',
    shadow: 'rgba(212,245,106,0.28)',
  },
}

export function mealPlateToneForType(mealType?: string | null): MealPlateTone {
  const key = (mealType ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\s-]/g, '_')

  if (key.includes('cafe') || key.includes('breakfast')) return 'morning'
  if (key.includes('almoco') || key.includes('lunch')) return 'fresh'
  if (key.includes('jantar') || key.includes('dinner')) return 'warm'
  if (key.includes('ceia') || key.includes('supper')) return 'night'
  return 'protein'
}

export function MealPlateArt({ className, tone = 'fresh', compact = false }: MealPlateArtProps) {
  const colors = TONES[tone]

  return (
    <div className={cn('relative shrink-0', className)} aria-hidden="true">
      <svg viewBox="0 0 160 160" className="h-full w-full overflow-visible">
        <ellipse cx="80" cy="138" rx="46" ry="10" fill="rgba(0,0,0,0.32)" />
        <circle cx="80" cy="78" r="57" fill={colors.shadow} opacity="0.5" />
        <circle cx="80" cy="76" r="55" fill={colors.plate} />
        <circle cx="80" cy="76" r="47" fill="none" stroke={colors.rim} strokeWidth="5" opacity="0.88" />
        <circle cx="80" cy="76" r="33" fill="rgba(15,23,42,0.05)" />

        <path
          d="M47 86c15-18 36-22 62-10-8 17-22 25-42 24-10 0-17-4-20-14Z"
          fill={colors.green}
          opacity="0.9"
        />
        <path
          d="M88 47c16 2 28 13 31 27-16 6-33 1-42-12 1-8 4-13 11-15Z"
          fill={colors.protein}
        />
        <path
          d="M55 55c12-13 28-14 42-3-6 16-18 23-35 20-7-3-10-9-7-17Z"
          fill={colors.accent}
          opacity="0.95"
        />
        <path
          d="M93 88c9-8 21-9 31-2-3 12-12 20-24 21-8-3-11-9-7-19Z"
          fill={colors.accent2}
          opacity="0.9"
        />

        {!compact && (
          <>
            <path d="M47 101c20 11 46 10 68-1" fill="none" stroke="rgba(15,23,42,0.18)" strokeWidth="3" strokeLinecap="round" />
            <path d="M38 43c-8 17-9 37-1 56" fill="none" stroke={colors.rim} strokeWidth="3" strokeLinecap="round" opacity="0.42" />
            <path d="M121 47c7 13 10 28 6 44" fill="none" stroke={colors.accent2} strokeWidth="3" strokeLinecap="round" opacity="0.42" />
            <path d="M130 30v62" stroke="rgba(255,255,255,0.72)" strokeWidth="4" strokeLinecap="round" />
            <path d="M139 34v54" stroke="rgba(255,255,255,0.35)" strokeWidth="3" strokeLinecap="round" />
          </>
        )}

        <circle cx="64" cy="61" r="4" fill="rgba(255,255,255,0.88)" />
        <circle cx="103" cy="69" r="3" fill="rgba(15,23,42,0.18)" />
        <circle cx="72" cy="94" r="3" fill="rgba(255,255,255,0.72)" />
      </svg>
    </div>
  )
}
