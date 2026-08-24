export interface ParsedMemberRow {
  name: string;
  phone: string | null;
  email: string | null;
  birthDate: string | null;
  status: "active" | "inactive" | "suspended";
  joinedAt: string | null;
}

export interface CsvParseError {
  lineNumber: number;
  rawLine: string;
  reason: string;
}

export interface CsvParseResult {
  rows: ParsedMemberRow[];
  errors: CsvParseError[];
  duplicates: ParsedMemberRow[];
}

const STATUS_MAP: Record<string, ParsedMemberRow["status"]> = {
  ativo: "active",
  active: "active",
  inativo: "inactive",
  inactive: "inactive",
  suspenso: "suspended",
  suspended: "suspended",
};

export function normalizePhone(raw: string | undefined | null): string | null {
  if (!raw) return null;
  const digits = raw.replace(/\D+/g, "");
  if (digits.length === 0) return null;
  if (digits.length < 10) return null;
  if (digits.length === 10 || digits.length === 11) return "55" + digits;
  if (digits.length === 12 || digits.length === 13) return digits;
  return null;
}

function normalizeEmail(raw: string | undefined | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim().toLowerCase();
  if (!trimmed.includes("@")) return null;
  return trimmed;
}

function normalizeStatus(raw: string | undefined): ParsedMemberRow["status"] {
  if (!raw) return "active";
  const key = raw.trim().toLowerCase();
  return STATUS_MAP[key] ?? "active";
}

function normalizeDate(raw: string | undefined | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!/^\d{4}-\d{2}-\d{2}/.test(trimmed)) return null;
  return trimmed.slice(0, 10);
}

function splitCsvLine(line: string): string[] {
  // Parser simples sem suporte a quotes-with-commas. Bom o suficiente pra MVP.
  return line.split(",").map((s) => s.trim());
}

export function parseGymMembersCsv(content: string): CsvParseResult {
  const lines = content.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length === 0) {
    return { rows: [], errors: [], duplicates: [] };
  }
  // skip header
  const body = lines.slice(1);
  const rows: ParsedMemberRow[] = [];
  const errors: CsvParseError[] = [];
  const duplicates: ParsedMemberRow[] = [];
  const seenPhones = new Set<string>();
  const seenEmails = new Set<string>();

  body.forEach((line, idx) => {
    const lineNumber = idx + 2; // +1 pra header, +1 pra 1-indexed
    const cols = splitCsvLine(line);
    const [nameRaw, phoneRaw, emailRaw, birthRaw, statusRaw, joinedRaw] = cols;
    const name = (nameRaw ?? "").trim();
    if (name.length < 1) {
      errors.push({ lineNumber, rawLine: line, reason: "Nome ausente ou muito curto" });
      return;
    }
    const phone = normalizePhone(phoneRaw);
    const email = normalizeEmail(emailRaw);
    if (!phone && !email) {
      errors.push({ lineNumber, rawLine: line, reason: "Sem canal de contato (phone ou email)" });
      return;
    }
    const row: ParsedMemberRow = {
      name,
      phone,
      email,
      birthDate: normalizeDate(birthRaw),
      status: normalizeStatus(statusRaw),
      joinedAt: normalizeDate(joinedRaw),
    };
    if (phone && seenPhones.has(phone)) {
      duplicates.push(row);
      return;
    }
    if (email && seenEmails.has(email)) {
      duplicates.push(row);
      return;
    }
    if (phone) seenPhones.add(phone);
    if (email) seenEmails.add(email);
    rows.push(row);
  });

  return { rows, errors, duplicates };
}
