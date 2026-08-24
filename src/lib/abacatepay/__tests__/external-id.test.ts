import { describe, it, expect } from "vitest";
import { parseSubscriptionExternalId } from "../external-id";

const PATIENT_ID = "11111111-1111-1111-1111-111111111111";
const DOCTOR_ID  = "22222222-2222-2222-2222-222222222222";

describe("parseSubscriptionExternalId", () => {
  it("parseia subscription de paciente", () => {
    const r = parseSubscriptionExternalId(`sub_pro_${PATIENT_ID}_1730304000000`);
    expect(r).toEqual({ kind: "patient", tier: "pro", ownerId: PATIENT_ID });
  });

  it("parseia subscription de doctor", () => {
    const r = parseSubscriptionExternalId(`sub_doctor_master_${DOCTOR_ID}_1730304000000`);
    expect(r).toEqual({ kind: "doctor", tier: "master", ownerId: DOCTOR_ID });
  });

  it("doctor é matched antes de patient (não cai no patient regex)", () => {
    // Sem o branch doctor primeiro, sub_doctor_pro_<uuid>_<ts> falharia o regex de paciente
    // (que espera sub_(pro|master)_) e devolveria null. Garante que doctor parse vence.
    const r = parseSubscriptionExternalId(`sub_doctor_pro_${DOCTOR_ID}_1730304000000`);
    expect(r?.kind).toBe("doctor");
    expect(r?.tier).toBe("pro");
  });

  it("retorna null pra externalId malformado", () => {
    expect(parseSubscriptionExternalId("garbage")).toBeNull();
    expect(parseSubscriptionExternalId("sub_pro_not-a-uuid_123")).toBeNull();
    expect(parseSubscriptionExternalId("sub_doctor_pro_not-a-uuid_123")).toBeNull();
    expect(parseSubscriptionExternalId("sub_invalid_tier_11111111-1111-1111-1111-111111111111_1")).toBeNull();
  });

  it("retorna null pra null/undefined/empty", () => {
    expect(parseSubscriptionExternalId(null)).toBeNull();
    expect(parseSubscriptionExternalId(undefined)).toBeNull();
    expect(parseSubscriptionExternalId("")).toBeNull();
  });

  it("retorna null pra cobrança de consulta (sem prefixo sub_)", () => {
    expect(parseSubscriptionExternalId("appointment-uuid-here")).toBeNull();
  });
});
