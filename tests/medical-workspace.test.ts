import { describe, expect, it } from "vitest";
import {
  buildMedicalCohortSummary,
  buildMedicalWorkspace,
  calculateAge,
  normalizeLabResults,
  type MedicalPatientInput,
} from "@/lib/medical/workspace";

const NOW = new Date("2026-07-01T12:00:00.000Z");

function basePatient(overrides: Partial<MedicalPatientInput> = {}): MedicalPatientInput {
  return {
    id: "patient-1",
    name: "Lucas Mendes",
    age: 34,
    goal: "Hipertrofia com reducao de gordura",
    sex: "male",
    heightCm: 178,
    contraindications: [],
    latestAnamnese: {
      recordedAt: "2026-06-20T12:00:00.000Z",
      chiefComplaint: "Retorno de acompanhamento",
      medications: "metformina 500 mg",
      allergies: "nega alergias conhecidas",
      personalHistory: null,
      familyHistory: null,
      observations: null,
      supplementsUsed: null,
      habitsSleep: "6-7 h",
    },
    checkins: [
      {
        date: "2026-06-30",
        weightKg: 82,
        sleepHours: 6.5,
        mood: 4,
        trained: true,
        hrRestBpm: 66,
        recoveryScore: 78,
        source: "manual",
      },
    ],
    exams: [
      {
        id: "exam-1",
        examDate: "2026-06-15",
        labName: "Lab Apex",
        status: "completed",
        notes: null,
        results: [{ name: "Hemograma", value: "ok", unit: null, ref_range: null }],
      },
    ],
    hormoneProfile: null,
    hormoneTherapies: [],
    ...overrides,
  };
}

describe("medical workspace", () => {
  it("calculates age from a birth date", () => {
    expect(calculateAge("1990-07-02", NOW)).toBe(35);
    expect(calculateAge("1990-07-01", NOW)).toBe(36);
    expect(calculateAge(null, NOW)).toBeNull();
  });

  it("normalizes lab result rows and preserves missing unit/reference for review", () => {
    expect(normalizeLabResults([{ name: "LDL", value: 130, unit: "mg/dL", ref_range: "<100", flag: "high" }])).toEqual([
      { name: "LDL", value: "130", unit: "mg/dL", refRange: "<100", flag: "high" },
    ]);
    expect(normalizeLabResults([{ name: "Ferritina", value: "55" }])[0]).toMatchObject({
      name: "Ferritina",
      unit: null,
      refRange: null,
    });
  });

  it("raises an overdue monitoring alert for declared hormone use without recent labs", () => {
    const workspace = buildMedicalWorkspace(
      basePatient({
        exams: [],
        hormoneProfile: {
          pathway: "aas_harm_reduction",
          consentAt: "2026-04-01T12:00:00.000Z",
          sportsContext: "bodybuilding_athlete",
        },
        hormoneTherapies: [{ name: "Uso declarado", category: "anabolic_androgenic_steroid", active: true, startDate: null, declaredBy: "patient" }],
      }),
      NOW,
    );

    expect(workspace.riskLevel).toBe("high");
    expect(workspace.alerts).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: "hormoneMonitoringOverdue", severity: "high" }),
      ]),
    );
  });

  it("keeps SOAP and CarePlan as drafts pending professional review", () => {
    const workspace = buildMedicalWorkspace(
      basePatient({
        latestAnamnese: {
          ...basePatient().latestAnamnese!,
          medications: null,
          allergies: null,
        },
      }),
      NOW,
    );

    expect(workspace.alerts.map((alert) => alert.id)).toEqual(
      expect.arrayContaining(["missingMedicationReconciliation", "missingAllergyReview"]),
    );
    expect(workspace.soap.assessment.join(" ")).toContain("Review");
    expect(workspace.carePlan).toMatchObject({
      resourceType: "CarePlan",
      status: "draft",
      intent: "plan",
      subject: { reference: "Patient/patient-1" },
    });
  });

  it("adds signed encounters to the clinical timeline", () => {
    const workspace = buildMedicalWorkspace(
      basePatient({
        signedEncounters: [
          {
            id: "encounter-1",
            status: "signed",
            signedAt: "2026-07-01T09:00:00.000Z",
            signatureHash: "abcdef1234567890abcdef",
            signatureVersion: "medical-signature-v1",
          },
        ],
      }),
      NOW,
    );

    expect(workspace.lastSignedAt).toBe("2026-07-01T09:00:00.000Z");
    expect(workspace.timeline).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          title: "signed_encounter",
          source: "professional",
          verified: true,
        }),
      ]),
    );
  });

  it("summarizes cohort risk without exposing individual details", () => {
    const cohort = buildMedicalCohortSummary([
      buildMedicalWorkspace(basePatient(), NOW),
      buildMedicalWorkspace(basePatient({ id: "patient-2", exams: [], hormoneProfile: { pathway: "trt_prescribed", consentAt: null, sportsContext: "recreational" } }), NOW),
    ]);

    expect(cohort.patientCount).toBe(2);
    expect(cohort.hormoneMonitoringCount).toBe(1);
    expect(cohort.avgCompleteness).toBeGreaterThan(0);
  });
});
