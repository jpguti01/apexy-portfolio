export const APP_TIME_ZONE = 'America/Sao_Paulo';

export function appDay(date: Date = new Date()): string {
  return date.toLocaleDateString('en-CA', { timeZone: APP_TIME_ZONE });
}

export function appDayFromOffset(offsetDays: number, base: Date = new Date()): string {
  return shiftAppDay(appDay(base), offsetDays);
}

export function shiftAppDay(day: string, offsetDays: number): string {
  const [year, month, date] = day.split('-').map(Number);
  const shifted = new Date(Date.UTC(year, month - 1, date + offsetDays, 12));
  return shifted.toISOString().slice(0, 10);
}
