import type { ContextEntityType } from "./doctor/context/types";
import type { ToolScope } from "./doctor/tools/types";

export type ApexRequestMode =
  | "autofill"
  | "admin"
  | "patient"
  | "lead"
  | "cfo"
  | null;

export type ApexHistoryMessage = {
  role: "user" | "assistant";
  content: string;
};

export function parseApexRequestMode(value: unknown): ApexRequestMode {
  return value === "autofill" ||
    value === "admin" ||
    value === "patient" ||
    value === "lead" ||
    value === "cfo"
    ? value
    : null;
}

const MAX_HISTORY_MESSAGES = 16;
const MAX_HISTORY_CHARS = 24_000;

export function compactApexHistory(raw: unknown): ApexHistoryMessage[] {
  let parsed: unknown = raw;
  if (typeof raw === "string") {
    try {
      parsed = JSON.parse(raw);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(parsed)) return [];

  const valid = parsed.filter(
    (item): item is ApexHistoryMessage =>
      typeof item === "object" &&
      item !== null &&
      ((item as ApexHistoryMessage).role === "user" ||
        (item as ApexHistoryMessage).role === "assistant") &&
      typeof (item as ApexHistoryMessage).content === "string",
  );

  const compacted: ApexHistoryMessage[] = [];
  let chars = 0;
  for (
    let index = valid.length - 1;
    index >= 0 && compacted.length < MAX_HISTORY_MESSAGES;
    index -= 1
  ) {
    const message = valid[index];
    const remaining = MAX_HISTORY_CHARS - chars;
    if (remaining <= 0) break;
    const content =
      message.content.length > remaining
        ? message.content.slice(message.content.length - remaining)
        : message.content;
    compacted.push({ role: message.role, content });
    chars += content.length;
  }

  return compacted.reverse();
}

export function requestToolScope(
  entityType: ContextEntityType | null,
  mode: ApexRequestMode,
): ToolScope | null {
  if (mode === "admin") return "admin";
  if (mode === "autofill") return "autofill";
  if (entityType === "patient" || mode === "patient") return "clinical";
  if (entityType === "lead" || mode === "lead") return "crm";
  if (entityType === "payment" || mode === "cfo") return "financial";
  return null;
}

export function requestPromptScope(
  entityType: ContextEntityType | null,
  mode: ApexRequestMode,
): ContextEntityType | null {
  if (entityType) return entityType;
  if (mode === "patient") return "patient";
  if (mode === "lead") return "lead";
  if (mode === "cfo") return "payment";
  return null;
}

const CLINICAL_REVIEW_PATTERN =
  /\b(dose|dosagem|mg\b|g\/kg|kcal|diagn[oó]st|prescri|medic|f[aá]rmaco|exame|laborator|press[aã]o|mmhg|protocolo|conduta|contraindica|sintoma|doen[cç]a|patolog|horm[oô]n|suplement|alerg|intera[cç][aã]o)\b/i;

export function needsClinicalCritique(
  userPrompt: string,
  responseText: string,
): boolean {
  if (responseText.trim().length < 160) return false;
  return CLINICAL_REVIEW_PATTERN.test(`${userPrompt}\n${responseText}`);
}
