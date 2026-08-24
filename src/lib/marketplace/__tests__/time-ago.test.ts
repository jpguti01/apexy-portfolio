import { describe, it, expect } from "vitest";
import { timeAgo } from "../time-ago";

const NOW = new Date("2026-04-29T12:00:00Z");

describe("timeAgo", () => {
  it("< 60s retorna 'agora há pouco'", () => {
    expect(timeAgo(new Date(NOW.getTime() - 30_000), NOW)).toBe("agora há pouco");
  });
  it("minutos", () => {
    expect(timeAgo(new Date(NOW.getTime() - 5 * 60_000), NOW)).toBe("há 5 min");
    expect(timeAgo(new Date(NOW.getTime() - 1 * 60_000), NOW)).toBe("há 1 min");
  });
  it("horas", () => {
    expect(timeAgo(new Date(NOW.getTime() - 3 * 3600_000), NOW)).toBe("há 3 horas");
    expect(timeAgo(new Date(NOW.getTime() - 1 * 3600_000), NOW)).toBe("há 1 hora");
  });
  it("dias", () => {
    expect(timeAgo(new Date(NOW.getTime() - 2 * 86400_000), NOW)).toBe("há 2 dias");
    expect(timeAgo(new Date(NOW.getTime() - 1 * 86400_000), NOW)).toBe("há 1 dia");
  });
  it("semanas", () => {
    expect(timeAgo(new Date(NOW.getTime() - 14 * 86400_000), NOW)).toBe("há 2 semanas");
    expect(timeAgo(new Date(NOW.getTime() - 7 * 86400_000), NOW)).toBe("há 1 semana");
  });
  it("meses", () => {
    expect(timeAgo(new Date(NOW.getTime() - 60 * 86400_000), NOW)).toBe("há 2 meses");
    expect(timeAgo(new Date(NOW.getTime() - 30 * 86400_000), NOW)).toBe("há 1 mês");
  });
  it("anos", () => {
    expect(timeAgo(new Date(NOW.getTime() - 730 * 86400_000), NOW)).toBe("há 2 anos");
    expect(timeAgo(new Date(NOW.getTime() - 365 * 86400_000), NOW)).toBe("há 1 ano");
  });
  it("aceita ISO string", () => {
    expect(timeAgo("2026-04-29T11:55:00Z", NOW)).toBe("há 5 min");
  });
});
