const dateFmt = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });

export function fmtDate(input: string | Date | null | undefined): string {
  if (!input) return '—';
  const d = typeof input === 'string' ? new Date(input) : input;
  if (isNaN(d.getTime())) return '—';
  return dateFmt.format(d);
}

export function fmtTime(input: string | null | undefined): string {
  if (!input) return '';
  // HH:MM:SS → HH:MM
  return String(input).slice(0, 5);
}

export function fmtWeight(grams: number | undefined): string {
  if (!grams) return '';
  if (grams >= 1000) return `${(grams / 1000).toFixed(1).replace('.', ',')}kg`;
  return `${Math.round(grams)}g`;
}

export function fmtKcal(value: number | undefined): string {
  if (!value) return '0 kcal';
  return `${Math.round(value)} kcal`;
}

export function fmtMacro(value: number | undefined): string {
  if (!value) return '0';
  return value < 10 ? value.toFixed(1).replace('.', ',') : String(Math.round(value));
}
