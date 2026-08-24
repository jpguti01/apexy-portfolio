import type { AuditResponse } from "./parse-response";

export type AuditDecision =
  | { kind: "informational"; reason: string }
  | { kind: "flag_name"; flag: "ai_name_correction"; suggested_name: string }
  | { kind: "flag_macros"; flag: "ai_macros_drift" | "ai_macros_implausible"; reason: string }
  | { kind: "low_confidence"; reason: string };

/**
 * Decide a ação baseada no output do LLM. Encapsula a matriz de decisão do spec.
 *
 *   name_ok=true && consistent && conf>=0.8        → informational
 *   !name_ok && só rename && conf>=0.95            → flag_name
 *   minor_drift && conf>=0.7                       → flag_macros (drift)
 *   major_drift || implausible                     → flag_macros (implausible)
 *   conf<0.5                                       → low_confidence (não polui fila)
 */
export function decideAuditAction(r: AuditResponse): AuditDecision {
  if (r.confidence < 0.5) {
    return { kind: "low_confidence", reason: "LLM confidence baixa" };
  }

  if (r.macros_assessment === "implausible" || r.macros_assessment === "major_drift") {
    return {
      kind: "flag_macros",
      flag: "ai_macros_implausible",
      reason: r.reasoning || `macros classificados como ${r.macros_assessment}`,
    };
  }

  if (r.macros_assessment === "minor_drift" && r.confidence >= 0.7) {
    return {
      kind: "flag_macros",
      flag: "ai_macros_drift",
      reason: r.reasoning || "macros divergem da referência em 10-25%",
    };
  }

  if (!r.name_ok && r.suggested_name && r.confidence >= 0.95) {
    return {
      kind: "flag_name",
      flag: "ai_name_correction",
      suggested_name: r.suggested_name,
    };
  }

  return { kind: "informational", reason: r.reasoning || "valores OK" };
}
