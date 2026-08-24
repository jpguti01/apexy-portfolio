const DAY_MS = 24 * 60 * 60 * 1000;

function toDateString(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export interface PeriodWindow {
  startDate: string;
  endDate: string;
  nextChargeAt: Date;
}

export function computeNextPeriod(start: Date): PeriodWindow {
  const startDate = toDateString(start);
  const endTs = start.getTime() + 30 * DAY_MS;
  const endDate = toDateString(new Date(endTs));
  const nextChargeAt = new Date(endTs - 3 * DAY_MS);
  return { startDate, endDate, nextChargeAt };
}

export function reminderDateFor(periodEnd: string): Date {
  return new Date(new Date(periodEnd + "T00:00:00Z").getTime() - 3 * DAY_MS);
}

export function isPastDueOverdue(periodEnd: string, now: Date): boolean {
  const cutoff = new Date(periodEnd + "T00:00:00Z").getTime() + 5 * DAY_MS;
  return now.getTime() > cutoff;
}
