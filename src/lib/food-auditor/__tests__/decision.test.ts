import { describe, it, expect } from "vitest";
import { decideAuditAction } from "../decision";
import type { AuditResponse } from "../parse-response";

function buildResponse(overrides: Partial<AuditResponse>): AuditResponse {
  return {
    name_ok: true,
    suggested_name: null,
    macros_assessment: "consistent",
    suggested_macros: null,
    confidence: 0.9,
    reasoning: "",
    sources: [],
    ...overrides,
  };
}

describe("decideAuditAction", () => {
  it("low_confidence quando conf < 0.5", () => {
    const r = decideAuditAction(buildResponse({ confidence: 0.3 }));
    expect(r.kind).toBe("low_confidence");
  });

  it("flag_macros (implausible) quando macros='implausible'", () => {
    const r = decideAuditAction(buildResponse({
      macros_assessment: "implausible", confidence: 0.85,
    }));
    expect(r.kind).toBe("flag_macros");
    if (r.kind === "flag_macros") expect(r.flag).toBe("ai_macros_implausible");
  });

  it("flag_macros (implausible) quando macros='major_drift'", () => {
    const r = decideAuditAction(buildResponse({
      macros_assessment: "major_drift", confidence: 0.85,
    }));
    expect(r.kind).toBe("flag_macros");
    if (r.kind === "flag_macros") expect(r.flag).toBe("ai_macros_implausible");
  });

  it("flag_macros (drift) quando minor_drift && conf >= 0.7", () => {
    const r = decideAuditAction(buildResponse({
      macros_assessment: "minor_drift", confidence: 0.75,
    }));
    expect(r.kind).toBe("flag_macros");
    if (r.kind === "flag_macros") expect(r.flag).toBe("ai_macros_drift");
  });

  it("informational quando minor_drift mas conf < 0.7 (não polui fila)", () => {
    const r = decideAuditAction(buildResponse({
      macros_assessment: "minor_drift", confidence: 0.6,
    }));
    expect(r.kind).toBe("informational");
  });

  it("flag_name quando !name_ok && conf >= 0.95 && suggested_name", () => {
    const r = decideAuditAction(buildResponse({
      name_ok: false, suggested_name: "Arroz integral cozido", confidence: 0.97,
    }));
    expect(r.kind).toBe("flag_name");
    if (r.kind === "flag_name") expect(r.suggested_name).toBe("Arroz integral cozido");
  });

  it("informational quando !name_ok mas conf < 0.95", () => {
    const r = decideAuditAction(buildResponse({
      name_ok: false, suggested_name: "X", confidence: 0.85,
    }));
    expect(r.kind).toBe("informational");
  });

  it("informational quando tudo OK", () => {
    const r = decideAuditAction(buildResponse({
      name_ok: true, macros_assessment: "consistent", confidence: 0.92,
    }));
    expect(r.kind).toBe("informational");
  });
});
