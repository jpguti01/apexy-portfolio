import { describe, it, expect } from "vitest";
import { buildApexSystemPrompt } from "../system-prompt";

describe("buildApexSystemPrompt", () => {
  const baseCtx = {
    goal: "perder peso",
    currentWeight: 75,
    hasNutritionPlan: true,
    hasWorkoutPlan: true,
  };

  it("retorna string não vazia para todos os tiers", () => {
    for (const tier of ["free", "pro", "master"] as const) {
      const out = buildApexSystemPrompt(tier, baseCtx);
      expect(out).toBeTruthy();
      expect(out.length).toBeGreaterThan(100);
    }
  });

  it("inclui tier UPPERCASE no perfil", () => {
    expect(buildApexSystemPrompt("pro", baseCtx)).toContain("PRO");
    expect(buildApexSystemPrompt("master", baseCtx)).toContain("MASTER");
    expect(buildApexSystemPrompt("free", baseCtx)).toContain("FREE");
  });

  it("inclui guardrail de saúde mental crítico em todos os tiers", () => {
    for (const tier of ["free", "pro", "master"] as const) {
      const out = buildApexSystemPrompt(tier, baseCtx);
      expect(out).toContain("GUARDRAIL DE SAUDE MENTAL");
      expect(out).toContain("CVV");
    }
  });

  it("inclui block_with_upgrade_cta SOMENTE pro tier free", () => {
    expect(buildApexSystemPrompt("free", baseCtx)).toContain("block_with_upgrade_cta");
    expect(buildApexSystemPrompt("pro", baseCtx)).not.toContain("block_with_upgrade_cta");
    expect(buildApexSystemPrompt("master", baseCtx)).not.toContain("block_with_upgrade_cta");
  });

  it("escalation CTA difere entre Master e não-Master", () => {
    const masterOut = buildApexSystemPrompt("master", baseCtx);
    const proOut = buildApexSystemPrompt("pro", baseCtx);
    expect(masterOut).toContain("Vou te conectar com o profissional");
    expect(proOut).toContain("Recomendo agendar uma consulta");
  });

  it("contexto null vira 'nao definido' / 'nao registrado'", () => {
    const out = buildApexSystemPrompt("free", {
      goal: null,
      currentWeight: null,
      hasNutritionPlan: false,
      hasWorkoutPlan: false,
    });
    expect(out).toContain("nao definido");
    expect(out).toContain("nao registrado");
    expect(out).toMatch(/Possui plano alimentar:\s*nao/);
  });

  it("é determinístico — mesmo input retorna mesma string", () => {
    const a = buildApexSystemPrompt("pro", baseCtx);
    const b = buildApexSystemPrompt("pro", baseCtx);
    expect(a).toBe(b);
  });
});
