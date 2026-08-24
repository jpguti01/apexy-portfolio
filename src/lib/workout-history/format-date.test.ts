import { describe, it, expect } from "vitest";
import { formatRelativeDate } from "./format-date";

describe("formatRelativeDate", () => {
  it("returns 'Hoje · <weekday>' for today", () => {
    const today = new Date("2026-05-14T10:00:00");
    expect(formatRelativeDate(today, today)).toBe("Hoje · Quinta");
  });

  it("returns 'Ontem · <weekday>' for yesterday", () => {
    const today = new Date("2026-05-14T10:00:00");
    const yesterday = new Date("2026-05-13T10:00:00");
    expect(formatRelativeDate(yesterday, today)).toBe("Ontem · Quarta");
  });

  it("returns 'DD mmm · <weekday>' for older dates", () => {
    const today = new Date("2026-05-14T10:00:00");
    const older = new Date("2026-05-10T10:00:00"); // Sunday
    expect(formatRelativeDate(older, today)).toBe("10 mai · Domingo");
  });
});
