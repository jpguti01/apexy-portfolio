import type { ScheduleConfig } from './registry';

/**
 * Calcula próximo run baseado no schedule do template.
 * - daily: próxima ocorrência do `time` em um dos `days` (1-7, seg-dom)
 * - weekly: próxima ocorrência do `time` no `days[0]` (apenas 1 dia da semana)
 * - on_demand: null (cron skip, dispara só via UI)
 */
export function computeNextRunAt(
  schedule: ScheduleConfig,
  from: Date = new Date(),
): Date | null {
  if (schedule.type === 'on_demand') return null;

  const [hourStr, minStr] = schedule.time.split(':');
  const hour = parseInt(hourStr, 10);
  const min = parseInt(minStr, 10);

  const days = new Set(schedule.days); // 1=seg, 7=dom (ISO)

  // Helper pra converter Date.getDay() (0=dom, 6=sáb) → ISO (1=seg, 7=dom)
  const isoDay = (d: Date) => {
    const js = d.getDay();
    return js === 0 ? 7 : js;
  };

  // Procura próximo slot nos próximos 8 dias (incluindo hoje)
  for (let offset = 0; offset < 8; offset++) {
    const candidate = new Date(from);
    candidate.setDate(candidate.getDate() + offset);
    candidate.setHours(hour, min, 0, 0);

    // Pula se dia não está no schedule
    if (!days.has(isoDay(candidate))) continue;

    // Pula se candidate já passou (mesmo dia, hora < now)
    if (candidate.getTime() <= from.getTime()) continue;

    return candidate;
  }

  // Fallback: 24h depois (shouldn't happen com config válida)
  const fallback = new Date(from);
  fallback.setHours(fallback.getHours() + 24);
  return fallback;
}
