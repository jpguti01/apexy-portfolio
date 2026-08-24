import { describe, it, expect } from "vitest";
import { buildCaption } from "./caption-template";

describe("buildCaption", () => {
  it("monta caption básica sem highlight nem handle", () => {
    const out = buildCaption({ durationMin: 58, tonnageKg: 6800 });
    expect(out).toContain("58min");
    expect(out).toContain("6.800kg");
    expect(out).toContain("Treinando no Apex → apex.app");
    expect(out).not.toContain("/u/");
  });

  it("inclui PR quando highlight é tipo pr", () => {
    const out = buildCaption({
      durationMin: 58,
      tonnageKg: 6800,
      highlight: { type: "pr", label: "NOVO PR", detail: "Supino +5kg → 100×5" },
    });
    expect(out).toContain("novo PR no Supino");
    expect(out).not.toContain("\u{1F3C6}");
  });

  it("inclui streak quando highlight é tipo streak", () => {
    const out = buildCaption({
      durationMin: 58,
      tonnageKg: 6800,
      highlight: { type: "streak", label: "STREAK 30", detail: "30 dias seguidos" },
    });
    expect(out).toContain("30 dias seguidos");
    expect(out).not.toContain("\u{1F525}");
  });

  it("inclui handle no link se preenchido", () => {
    const out = buildCaption({ durationMin: 58, tonnageKg: 6800, handle: "joaopedro" });
    expect(out).toContain("apex.app/u/joaopedro");
  });

  it("omite highlight pra tipos sem narrativa interessante (generic/duration_week)", () => {
    const out = buildCaption({
      durationMin: 58,
      tonnageKg: 6800,
      highlight: { type: "generic", label: "TREINO COMPLETO", detail: "" },
    });
    expect(out).not.toContain("TREINO COMPLETO");
  });
});
