/**
 * period_key:
 *  - daily   -> 'day:YYYY-MM-DD'
 *  - weekly  -> 'week:YYYY-Www' (ISO week, Mon-Sun)
 *  - monthly -> 'month:YYYY-MM'
 *
 * Tudo computado em America/Sao_Paulo via offset fixo na app
 * (suficiente para nosso caso — sem DST).
 */
export type Scope = 'daily' | 'weekly' | 'monthly'

function localToday(): Date {
  const now = new Date()
  // ajuste para São Paulo (-03:00)
  const sao = new Date(now.getTime() - 3 * 60 * 60 * 1000)
  return sao
}

function pad(n: number) { return n.toString().padStart(2, '0') }

export function todayKey(): string {
  const d = localToday()
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`
}

export function isoWeekKey(): string {
  const d = localToday()
  // ISO week (Monday as first day)
  const target = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()))
  const dayNum = (target.getUTCDay() + 6) % 7  // 0=Mon..6=Sun
  target.setUTCDate(target.getUTCDate() - dayNum + 3)
  const firstThursday = target.getTime()
  target.setUTCMonth(0, 1)
  if (target.getUTCDay() !== 4) {
    target.setUTCMonth(0, 1 + ((4 - target.getUTCDay() + 7) % 7))
  }
  const weekNum = 1 + Math.ceil((firstThursday - target.getTime()) / (7 * 24 * 3600 * 1000))
  const year = new Date(firstThursday).getUTCFullYear()
  return `${year}-W${pad(weekNum)}`
}

export function monthKey(): string {
  const d = localToday()
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}`
}

export function periodKey(scope: Scope): string {
  if (scope === 'daily') return `day:${todayKey()}`
  if (scope === 'weekly') return `week:${isoWeekKey()}`
  return `month:${monthKey()}`
}

/** Range [start, endExclusive) em YYYY-MM-DD para o periodo atual */
export function periodDateRange(scope: Scope): { start: string; endExclusive: string } {
  const d = localToday()
  if (scope === 'daily') {
    const t = todayKey()
    const next = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1))
    return {
      start: t,
      endExclusive: `${next.getUTCFullYear()}-${pad(next.getUTCMonth() + 1)}-${pad(next.getUTCDate())}`,
    }
  }
  if (scope === 'weekly') {
    // segunda da semana atual
    const dayNum = (d.getUTCDay() + 6) % 7
    const monday = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - dayNum))
    const nextMonday = new Date(monday.getTime() + 7 * 24 * 3600 * 1000)
    return {
      start: `${monday.getUTCFullYear()}-${pad(monday.getUTCMonth() + 1)}-${pad(monday.getUTCDate())}`,
      endExclusive: `${nextMonday.getUTCFullYear()}-${pad(nextMonday.getUTCMonth() + 1)}-${pad(nextMonday.getUTCDate())}`,
    }
  }
  // monthly
  const first = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1))
  const next = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1))
  return {
    start: `${first.getUTCFullYear()}-${pad(first.getUTCMonth() + 1)}-${pad(first.getUTCDate())}`,
    endExclusive: `${next.getUTCFullYear()}-${pad(next.getUTCMonth() + 1)}-${pad(next.getUTCDate())}`,
  }
}
