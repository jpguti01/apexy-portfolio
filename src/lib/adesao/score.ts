// src/lib/adesao/score.ts
/**
 * Score de adesão diária (0-3) baseado em check-in matinal:
 *   +1 se houve check-in (qualquer linha em daily_checkins pra esse dia)
 *   +1 se trained === true
 *   +1 se sleep_hours >= 7
 *
 * Quando food-logging real chegar (sub-spec separada), evolui pra 0-4
 * adicionando "+1 se bateu calorias dentro de ±10% do target".
 */

export type CheckinRow = {
  date: string;
  weight_kg: number | null;
  sleep_hours: number | null;
  trained: boolean | null;
  mood: number | null;
  source: string;
};

export type DailyScore = 0 | 1 | 2 | 3;

export function dailyScore(checkin: CheckinRow): DailyScore {
  // "Houve check-in" = qualquer campo preenchido. Mood é o sinal mais forte.
  // Se a row existe mas todos campos são null, é uma row vazia — score 0.
  const hasCheckin =
    checkin.mood !== null ||
    checkin.weight_kg !== null ||
    checkin.sleep_hours !== null ||
    checkin.trained !== null;
  if (!hasCheckin) return 0;
  let s = 1;
  if (checkin.trained === true) s += 1;
  if (checkin.sleep_hours !== null && checkin.sleep_hours >= 7) s += 1;
  return s as DailyScore;
}

/** Média do score nos últimos 30 dias normalizada em 0..1 (multiplique por 100 pra %). */
export function score30d(rows: CheckinRow[]): number {
  if (rows.length === 0) return 0;
  const total = rows.reduce((acc, r) => acc + dailyScore(r), 0);
  return total / rows.length / 3;
}

/**
 * Conta dias consecutivos com score >= 1 a partir de hoje (ou ontem se hoje vazio).
 * `todayStr` em formato YYYY-MM-DD permite testar sem mockar Date.
 */
export function streakFromCheckins(rows: CheckinRow[], todayStr: string): number {
  if (rows.length === 0) return 0;
  const map = new Map<string, CheckinRow>();
  for (const r of rows) map.set(r.date, r);

  const today = new Date(todayStr + 'T00:00:00');
  const todayKey = todayStr;
  const yesterdayDate = new Date(today);
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterdayKey = yesterdayDate.toISOString().split('T')[0];

  const todayScore = map.has(todayKey) ? dailyScore(map.get(todayKey)!) : 0;
  const yesterdayScore = map.has(yesterdayKey) ? dailyScore(map.get(yesterdayKey)!) : 0;

  if (todayScore < 1 && yesterdayScore < 1) return 0;

  let cursor = new Date(today);
  if (todayScore < 1) cursor = yesterdayDate;

  let streak = 0;
  while (true) {
    const key = cursor.toISOString().split('T')[0];
    const r = map.get(key);
    if (!r || dailyScore(r) < 1) break;
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}
