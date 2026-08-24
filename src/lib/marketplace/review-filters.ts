type Reason = "cpf" | "email" | "phone" | "profanity";

const CPF_REGEX = /(?:\d{3}[.\s]?\d{3}[.\s]?\d{3}[-\s]?\d{2}|\b\d{11}\b)/;
const EMAIL_REGEX = /[\w.+-]+@[\w-]+\.[\w.-]+/;
const PHONE_REGEX = /\(?\d{2}\)?\s?9?\d{4}[-\s]?\d{4}/;

const PROFANITY_WORDS = [
  "merda","bosta","caralho","porra","puta","puto","cuzão","cuzao",
  "viado","viadinho","babaca","otário","otario","escroto","desgraça","desgraca",
  "filho da puta","fdp","arrombado","corno","cornos","vagabundo","vagabunda",
  "imbecil","retardado","retardada","idiota","palhaço","palhaco","safado","safada",
];

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function validateReviewComment(
  comment: string | null,
): { ok: true } | { ok: false; reason: Reason } {
  if (!comment || comment.trim() === "") return { ok: true };

  if (CPF_REGEX.test(comment)) return { ok: false, reason: "cpf" };
  if (EMAIL_REGEX.test(comment)) return { ok: false, reason: "email" };
  if (PHONE_REGEX.test(comment)) return { ok: false, reason: "phone" };

  const lower = comment.toLocaleLowerCase("pt-BR");
  for (const word of PROFANITY_WORDS) {
    const pattern = new RegExp(`\\b${escapeRegex(word)}\\b`, "i");
    if (pattern.test(lower)) return { ok: false, reason: "profanity" };
  }

  return { ok: true };
}
