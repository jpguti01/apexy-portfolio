import { describe, it, expect } from "vitest";
import {
  selectProSpecialist,
  isCompatibleSpecialty,
  type DoctorCandidate,
  type PatientForMatching,
} from "../auto-match-pro";

const PATIENT: PatientForMatching = {
  id: "11111111-1111-1111-1111-111111111111",
  nutrition_goal: "cutting",
};

function makeDoctor(overrides: Partial<DoctorCandidate> = {}): DoctorCandidate {
  return {
    id: "doc-1",
    specialty: "nutricionista",
    accepting_pro_patients: true,
    active_pro_count: 0,
    max_pro_patients: 30,
    ...overrides,
  };
}

describe("isCompatibleSpecialty", () => {
  it("aceita nutricionista, medico e general", () => {
    expect(isCompatibleSpecialty("nutricionista", "cutting")).toBe(true);
    expect(isCompatibleSpecialty("Nutricionista", "cutting")).toBe(true);
    expect(isCompatibleSpecialty("MEDICO", "cutting")).toBe(true);
    expect(isCompatibleSpecialty("general", null)).toBe(true);
  });

  it("rejeita personal/fisio/outros pra nutrition match", () => {
    expect(isCompatibleSpecialty("personal", "cutting")).toBe(false);
    expect(isCompatibleSpecialty("fisioterapeuta", "cutting")).toBe(false);
    expect(isCompatibleSpecialty("psicologo", "cutting")).toBe(false);
  });
});

describe("selectProSpecialist", () => {
  it("retorna null quando lista vazia", () => {
    expect(selectProSpecialist(PATIENT, [])).toBeNull();
  });

  it("retorna null quando todos não aceitam Pro", () => {
    const docs = [
      makeDoctor({ id: "a", accepting_pro_patients: false }),
      makeDoctor({ id: "b", accepting_pro_patients: false }),
    ];
    expect(selectProSpecialist(PATIENT, docs)).toBeNull();
  });

  it("retorna null quando todos cheios", () => {
    const docs = [
      makeDoctor({ id: "a", active_pro_count: 30, max_pro_patients: 30 }),
      makeDoctor({ id: "b", active_pro_count: 5, max_pro_patients: 5 }),
    ];
    expect(selectProSpecialist(PATIENT, docs)).toBeNull();
  });

  it("retorna null quando especialidade não bate", () => {
    const docs = [
      makeDoctor({ id: "a", specialty: "personal" }),
      makeDoctor({ id: "b", specialty: "fisioterapeuta" }),
    ];
    expect(selectProSpecialist(PATIENT, docs)).toBeNull();
  });

  it("escolhe único elegível", () => {
    const docs = [
      makeDoctor({ id: "a", specialty: "personal" }), // não compatível
      makeDoctor({ id: "b", specialty: "nutricionista", active_pro_count: 5 }),
    ];
    const result = selectProSpecialist(PATIENT, docs);
    expect(result?.id).toBe("b");
  });

  it("escolhe especialista com menor carga (load balance)", () => {
    const docs = [
      makeDoctor({ id: "heavy", active_pro_count: 25 }),
      makeDoctor({ id: "light", active_pro_count: 3 }),
      makeDoctor({ id: "mid", active_pro_count: 12 }),
    ];
    const result = selectProSpecialist(PATIENT, docs);
    expect(result?.id).toBe("light");
  });

  it("desempata aleatoriamente entre carga igual", () => {
    // Roda 100 vezes e verifica que ambos os tied appearecem
    const docs = [
      makeDoctor({ id: "a", active_pro_count: 5 }),
      makeDoctor({ id: "b", active_pro_count: 5 }),
      makeDoctor({ id: "c", active_pro_count: 20 }), // sempre rejeitado
    ];

    const seen = new Set<string>();
    for (let i = 0; i < 100; i++) {
      const result = selectProSpecialist(PATIENT, docs);
      if (result) seen.add(result.id);
    }
    expect(seen.has("a")).toBe(true);
    expect(seen.has("b")).toBe(true);
    expect(seen.has("c")).toBe(false);
  });

  it("ignora especialistas no limite (active === max)", () => {
    const docs = [
      makeDoctor({ id: "full", active_pro_count: 30, max_pro_patients: 30 }),
      makeDoctor({ id: "open", active_pro_count: 25, max_pro_patients: 30 }),
    ];
    const result = selectProSpecialist(PATIENT, docs);
    expect(result?.id).toBe("open");
  });

  it("aceita patient sem nutrition_goal (default match)", () => {
    const patientNoGoal: PatientForMatching = { id: "x", nutrition_goal: null };
    const docs = [makeDoctor({ id: "a", specialty: "nutricionista" })];
    const result = selectProSpecialist(patientNoGoal, docs);
    expect(result?.id).toBe("a");
  });
});
