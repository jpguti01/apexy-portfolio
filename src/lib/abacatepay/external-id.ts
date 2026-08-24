export type SubscriptionKind = "patient" | "doctor";
export type SubscriptionTier = "pro" | "master";

export interface ParsedSubscriptionExternalId {
  kind: SubscriptionKind;
  tier: SubscriptionTier;
  ownerId: string; // patient_id ou doctor_id
}

const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const DOCTOR_RE  = new RegExp(`^sub_doctor_(pro|master)_(${UUID})_(\\d+)$`);
const PATIENT_RE = new RegExp(`^sub_(pro|master)_(${UUID})_(\\d+)$`);

/**
 * Parseia o `externalId` salvo em `payments.external_id`. Doctor é matched
 * primeiro porque `sub_doctor_*` também começa com `sub_` — sem essa ordem,
 * doctor cairia no regex de paciente e devolveria null silenciosamente.
 *
 * Retorna null pra qualquer coisa que não seja subscription (ex: cobrança
 * de consulta legada, ou string malformada).
 */
export function parseSubscriptionExternalId(
  externalId: string | null | undefined
): ParsedSubscriptionExternalId | null {
  if (!externalId) return null;

  const doctorMatch = externalId.match(DOCTOR_RE);
  if (doctorMatch) {
    return {
      kind: "doctor",
      tier: doctorMatch[1] as SubscriptionTier,
      ownerId: doctorMatch[2],
    };
  }

  const patientMatch = externalId.match(PATIENT_RE);
  if (patientMatch) {
    return {
      kind: "patient",
      tier: patientMatch[1] as SubscriptionTier,
      ownerId: patientMatch[2],
    };
  }

  return null;
}
