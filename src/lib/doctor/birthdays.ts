export type BirthdayInput = {
  id: string;
  name: string;
  birthDate: string | null;
};

export type BirthdayHit = BirthdayInput & {
  age: number;
  daysUntil: number;
};

export type BirthdayBuckets = {
  today: BirthdayHit[];
  upcoming: BirthdayHit[];
};

function parseBirth(birthDate: string | null): { year: number; month: number; day: number } | null {
  if (!birthDate) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(birthDate);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (
    !Number.isFinite(year) ||
    month < 1 || month > 12 ||
    day < 1 || day > 31
  ) {
    return null;
  }
  return { year, month, day };
}

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

// Returns the next occurrence (>= today) of the patient's birthday, handling Feb 29.
function nextBirthdayOccurrence(
  parsed: { month: number; day: number },
  today: Date,
): Date {
  const todayStart = startOfDay(today);
  const occurMonth = parsed.month - 1;
  const occurDay = parsed.day;

  const candidateThisYear = buildOccurrence(today.getFullYear(), occurMonth, occurDay);
  if (candidateThisYear.getTime() >= todayStart.getTime()) {
    return candidateThisYear;
  }
  return buildOccurrence(today.getFullYear() + 1, occurMonth, occurDay);
}

function buildOccurrence(year: number, month0: number, day: number): Date {
  // Feb 29 fallback in non-leap years: clamp to Feb 28.
  if (month0 === 1 && day === 29 && !isLeapYear(year)) {
    return new Date(year, 1, 28);
  }
  return new Date(year, month0, day);
}

export function isBirthdayToday(birthDate: string | null, today: Date): boolean {
  const parsed = parseBirth(birthDate);
  if (!parsed) return false;
  const todayStart = startOfDay(today);
  const next = nextBirthdayOccurrence(parsed, today);
  return next.getTime() === todayStart.getTime();
}

export function daysUntilBirthday(birthDate: string | null, today: Date): number | null {
  const parsed = parseBirth(birthDate);
  if (!parsed) return null;
  const todayStart = startOfDay(today);
  const next = nextBirthdayOccurrence(parsed, today);
  const diffMs = next.getTime() - todayStart.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

export function ageOnDate(birthDate: string | null, refDate: Date): number | null {
  const parsed = parseBirth(birthDate);
  if (!parsed) return null;
  let age = refDate.getFullYear() - parsed.year;
  const reachedBirthday =
    refDate.getMonth() + 1 > parsed.month ||
    (refDate.getMonth() + 1 === parsed.month && refDate.getDate() >= parsed.day) ||
    // Feb 29 born → treat Feb 28 as birthday in non-leap years
    (parsed.month === 2 && parsed.day === 29 &&
      !isLeapYear(refDate.getFullYear()) &&
      refDate.getMonth() === 1 && refDate.getDate() >= 28);
  if (!reachedBirthday) age -= 1;
  return age;
}

export function getUpcomingBirthdays(
  patients: BirthdayInput[],
  today: Date,
  windowDays = 14,
): BirthdayBuckets {
  const hits: BirthdayHit[] = [];
  for (const p of patients) {
    const days = daysUntilBirthday(p.birthDate, today);
    if (days === null) continue;
    if (days > windowDays) continue;
    // age on the upcoming birthday
    const next = nextBirthdayOccurrence(parseBirth(p.birthDate)!, today);
    const ageThen = ageOnDate(p.birthDate, next);
    hits.push({ ...p, age: ageThen ?? 0, daysUntil: days });
  }
  hits.sort((a, b) => a.daysUntil - b.daysUntil);
  return {
    today: hits.filter((h) => h.daysUntil === 0),
    upcoming: hits.filter((h) => h.daysUntil > 0),
  };
}
