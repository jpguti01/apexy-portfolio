const DAY_KEYS = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"] as const;
const MONTH_SHORT = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"] as const;

function localDateKey(d: Date): string {
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

export function formatRelativeDate(target: Date, today: Date): string {
  const weekday = DAY_KEYS[target.getDay()];
  if (localDateKey(target) === localDateKey(today)) {
    return `Hoje · ${weekday}`;
  }
  const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
  if (localDateKey(target) === localDateKey(yesterday)) {
    return `Ontem · ${weekday}`;
  }
  return `${target.getDate()} ${MONTH_SHORT[target.getMonth()]} · ${weekday}`;
}
