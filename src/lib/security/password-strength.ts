export const PASSWORD_MIN_LENGTH = 12;

export const PASSWORD_REQUIREMENT_IDS = [
  "min_length",
  "lowercase",
  "uppercase",
  "number",
  "symbol",
  "uncommon",
] as const;

export type PasswordRequirementId = (typeof PASSWORD_REQUIREMENT_IDS)[number];

export type PasswordStrengthLevel =
  | "empty"
  | "very_weak"
  | "weak"
  | "fair"
  | "good"
  | "strong"
  | "excellent";

export type PasswordRequirementResult = {
  id: PasswordRequirementId;
  met: boolean;
};

export type PasswordStrengthResult = {
  score: number;
  level: PasswordStrengthLevel;
  percent: number;
  isPolicyCompliant: boolean;
  characterClasses: number;
  requirements: PasswordRequirementResult[];
};

const OBVIOUS_TERMS = [
  "123456",
  "password",
  "senha",
  "qwerty",
  "admin",
  "apexy",
  "letmein",
  "welcome",
];

const SEQUENCES = [
  "abcdefghijklmnopqrstuvwxyz",
  "qwertyuiop",
  "asdfghjkl",
  "zxcvbnm",
  "0123456789",
];

function normalizePassword(password: string): string {
  return password
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function hasSequentialRun(value: string): boolean {
  const compact = value.replace(/[^a-z0-9]/g, "");
  if (compact.length < 4) return false;

  return SEQUENCES.some((sequence) => {
    const reversed = sequence.split("").reverse().join("");
    for (let size = 4; size <= Math.min(6, compact.length); size += 1) {
      for (let index = 0; index <= compact.length - size; index += 1) {
        const chunk = compact.slice(index, index + size);
        if (sequence.includes(chunk) || reversed.includes(chunk)) return true;
      }
    }
    return false;
  });
}

export function hasObviousPasswordPattern(password: string): boolean {
  const normalized = normalizePassword(password);
  if (!normalized) return true;
  if (/(.)\1{3,}/.test(normalized)) return true;
  if (OBVIOUS_TERMS.some((term) => normalized.includes(term))) return true;
  return hasSequentialRun(normalized);
}

export function evaluatePasswordStrength(password: string): PasswordStrengthResult {
  const checks: Record<PasswordRequirementId, boolean> = {
    min_length: password.length >= PASSWORD_MIN_LENGTH,
    lowercase: /[a-z]/.test(password),
    uppercase: /[A-Z]/.test(password),
    number: /[0-9]/.test(password),
    symbol: /[^A-Za-z0-9]/.test(password),
    uncommon: !hasObviousPasswordPattern(password),
  };

  const characterClasses = [
    checks.lowercase,
    checks.uppercase,
    checks.number,
    checks.symbol,
  ].filter(Boolean).length;

  const requirements = PASSWORD_REQUIREMENT_IDS.map((id) => ({
    id,
    met: checks[id],
  }));

  const metRequirements = requirements.filter((item) => item.met).length;
  const rawScore = password
    ? Math.min(3, Math.max(1, Math.floor((metRequirements / PASSWORD_REQUIREMENT_IDS.length) * 4)))
    : 0;
  const isPolicyCompliant = requirements.every((item) => item.met);

  const score = isPolicyCompliant
    ? password.length >= 16
      ? 5
      : 4
    : rawScore;

  const level: PasswordStrengthLevel =
    score === 0
      ? "empty"
      : score === 1
        ? "very_weak"
        : score === 2
          ? "weak"
          : score === 3
            ? "fair"
            : score === 4
              ? "strong"
              : "excellent";

  return {
    score,
    level,
    percent: score * 20,
    isPolicyCompliant,
    characterClasses,
    requirements,
  };
}

export function getLocalPasswordPolicyFailure(password: string): "password_too_short" | "password_too_simple" | null {
  const strength = evaluatePasswordStrength(password);
  if (!strength.requirements.find((item) => item.id === "min_length")?.met) return "password_too_short";
  return strength.isPolicyCompliant ? null : "password_too_simple";
}
