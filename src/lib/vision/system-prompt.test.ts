import { describe, it, expect } from "vitest";
import { buildVisionSystemPrompt } from "./system-prompt";

describe("buildVisionSystemPrompt", () => {
  it("inclui nome do paciente", () => {
    const out = buildVisionSystemPrompt({ patientName: "Camila", currentHour: 13 });
    expect(out).toContain("Camila");
  });

  it("inclui regras duras", () => {
    const out = buildVisionSystemPrompt({ patientName: "X", currentHour: 13 });
    expect(out).toContain("REGRAS DURAS");
    expect(out).toContain("Não inventa itens");
    expect(out).toContain("GRAMAS");
    expect(out).toContain("Máximo 5 itens");
  });

  it("hint de meal_slot por hora", () => {
    const morning = buildVisionSystemPrompt({ patientName: "X", currentHour: 8 });
    expect(morning).toContain("cafe");

    const noon = buildVisionSystemPrompt({ patientName: "X", currentHour: 13 });
    expect(noon).toContain("almoco");

    const afternoon = buildVisionSystemPrompt({ patientName: "X", currentHour: 16 });
    expect(afternoon).toContain("lanche");

    const evening = buildVisionSystemPrompt({ patientName: "X", currentHour: 20 });
    expect(evening).toContain("jantar");

    const late = buildVisionSystemPrompt({ patientName: "X", currentHour: 23 });
    expect(late).toContain("outro");
  });

  it("inclui plano ativo quando fornecido", () => {
    const out = buildVisionSystemPrompt({
      patientName: "X",
      currentHour: 13,
      planName: "Cutting Pro 1800kcal",
    });
    expect(out).toContain("Cutting Pro 1800kcal");
  });

  it("não inclui linha de plano quando ausente", () => {
    const out = buildVisionSystemPrompt({ patientName: "X", currentHour: 13 });
    expect(out).not.toContain("PLANO ATIVO");
  });

  it("inclui JSON schema esperado", () => {
    const out = buildVisionSystemPrompt({ patientName: "X", currentHour: 13 });
    expect(out).toContain("OUTPUT JSON SCHEMA");
    expect(out).toContain("items");
    expect(out).toContain("meal_slot_guess");
    expect(out).toContain("confidence");
  });

  it("proíbe markdown e prefixo no output", () => {
    const out = buildVisionSystemPrompt({ patientName: "X", currentHour: 13 });
    expect(out).toContain("APENAS o JSON");
    expect(out).toContain("Sem markdown");
  });
});
