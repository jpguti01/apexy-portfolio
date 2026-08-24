import { describe, it, expect } from "vitest";
import {
  computeNextPeriod,
  isPastDueOverdue,
  reminderDateFor,
} from "./subscription-status";

describe("computeNextPeriod", () => {
  it("cria período de 30 dias a partir da data", () => {
    const { startDate, endDate, nextChargeAt } = computeNextPeriod(new Date("2026-06-01T12:00:00Z"));
    expect(startDate).toBe("2026-06-01");
    expect(endDate).toBe("2026-07-01");
    expect(nextChargeAt.toISOString().slice(0, 10)).toBe("2026-06-28");
  });
});

describe("reminderDateFor", () => {
  it("retorna 3 dias antes do current_period_end", () => {
    const reminder = reminderDateFor("2026-07-01");
    expect(reminder.toISOString().slice(0, 10)).toBe("2026-06-28");
  });
});

describe("isPastDueOverdue", () => {
  it("não vencido — periodEnd no futuro", () => {
    const now = new Date("2026-06-15T00:00:00Z");
    expect(isPastDueOverdue("2026-07-01", now)).toBe(false);
  });
  it("vencido em D+5 do period_end", () => {
    const now = new Date("2026-07-06T00:00:01Z");
    expect(isPastDueOverdue("2026-07-01", now)).toBe(true);
  });
  it("ainda em grace period (D+3)", () => {
    const now = new Date("2026-07-04T00:00:00Z");
    expect(isPastDueOverdue("2026-07-01", now)).toBe(false);
  });
});
