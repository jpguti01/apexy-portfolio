// ── Date helpers ─────────────────────────────────────────────────────────────
// Todas as datas YYYY-MM-DD são tratadas como datas LOCAIS (não UTC)
// para evitar deslocamento de 1 dia em fusos negativos como BRT (UTC-3).

export function ymd(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function parseYmd(s: string): Date {
  // Constrói data local a partir de YYYY-MM-DD (evita interpretação UTC)
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function todayStr(): string {
  return ymd(new Date())
}

export function startOfWeek(d: Date = new Date()): Date {
  const out = new Date(d)
  out.setHours(0, 0, 0, 0)
  // Domingo como início (igual Strava/iOS)
  out.setDate(out.getDate() - out.getDay())
  return out
}

export function startOfMonth(d: Date = new Date()): Date {
  return new Date(d.getFullYear(), d.getMonth(), 1)
}

export function nDaysAgo(n: number, from: Date = new Date()): Date {
  const out = new Date(from)
  out.setHours(0, 0, 0, 0)
  out.setDate(out.getDate() - n)
  return out
}

// ── Streak calculation ───────────────────────────────────────────────────────

/**
 * Streak = consecutive days (counting back from today) with ANY activity in `dates`.
 * `dates` should be a deduped set of ISO date strings (yyyy-mm-dd).
 */
export function computeStreak(dates: string[]): { current: number; best: number } {
  if (dates.length === 0) return { current: 0, best: 0 }
  const set = new Set(dates)

  let current = 0
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  // Permite que o streak conte mesmo se hoje ainda não fez check-in (começa de ontem)
  const cursor = new Date(today)
  if (!set.has(ymd(cursor))) {
    cursor.setDate(cursor.getDate() - 1)
  }
  while (set.has(ymd(cursor))) {
    current++
    cursor.setDate(cursor.getDate() - 1)
  }

  // Best streak no histórico
  const sorted = [...set].sort()
  let best = 0
  let run = 0
  let prev: Date | null = null
  for (const s of sorted) {
    const cur = parseYmd(s)
    if (prev && (cur.getTime() - prev.getTime()) === 86_400_000) {
      run++
    } else {
      run = 1
    }
    if (run > best) best = run
    prev = cur
  }

  return { current, best: Math.max(best, current) }
}

// ── 12-week chart ────────────────────────────────────────────────────────────

export interface WeekBar {
  weekStart: string   // yyyy-mm-dd
  label: string       // dd/MM
  workouts: number
  minutes: number
}

export function computeWeeklyChart(
  rows: Array<{ date: string; duration_min: number | null }>,
  weeksBack: number = 12
): WeekBar[] {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const start = startOfWeek(today)

  const buckets: WeekBar[] = []
  for (let i = weeksBack - 1; i >= 0; i--) {
    const ws = new Date(start)
    ws.setDate(start.getDate() - i * 7)
    buckets.push({
      weekStart: ymd(ws),
      label: `${String(ws.getDate()).padStart(2, '0')}/${String(ws.getMonth() + 1).padStart(2, '0')}`,
      workouts: 0,
      minutes: 0,
    })
  }

  for (const r of rows) {
    const d = parseYmd(r.date)
    const ws = startOfWeek(d)
    const key = ymd(ws)
    const bucket = buckets.find(b => b.weekStart === key)
    if (bucket) {
      bucket.workouts++
      bucket.minutes += r.duration_min ?? 0
    }
  }

  return buckets
}

// ── Calorie estimate (rough — based on duration) ─────────────────────────────

export function estimateCalories(minutes: number): number {
  // ~7 kcal/min para treino moderado de musculação/cardio leve.
  return Math.round(minutes * 7)
}

// ── Formatters ───────────────────────────────────────────────────────────────

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes}min`
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return m === 0 ? `${h}h` : `${h}h${String(m).padStart(2, '0')}`
}

export function formatNumber(n: number): string {
  return n.toLocaleString('pt-BR')
}

// ── Tier helpers ─────────────────────────────────────────────────────────────
// Re-export do tier canônico de lib/tiers. Antes desta migração, /voce usava
// um tipo paralelo ('free' | 'premium' | 'elite') divergente do resto do app
// ('free' | 'pro' | 'master'). Unificado para evitar inconsistências de UI.

export type { Tier } from '@/lib/tiers'
import type { Tier } from '@/lib/tiers'

export function tierLabel(tier: Tier): string {
  if (tier === 'master') return 'MASTER'
  if (tier === 'pro') return 'PRO'
  return 'FREE'
}

export function memberSinceLabel(startedAt: string | null | undefined): string | null {
  if (!startedAt) return null
  const d = new Date(startedAt)
  const year = d.getFullYear()
  return `ASSINANTE DESDE ${year}`
}
