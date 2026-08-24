export type MedicalLabResult = {
  name: string;
  value: string;
  unit: string | null;
  refRange: string | null;
  flag: "low" | "high" | "ok" | null;
};

export type MedicalExamInput = {
  id: string;
  examDate: string;
  labName: string | null;
  status: string | null;
  notes: string | null;
  results: unknown;
};

export type MedicalCheckinInput = {
  date: string;
  weightKg: number | null;
  sleepHours: number | null;
  mood: number | null;
  trained: boolean | null;
  hrRestBpm: number | null;
  recoveryScore: number | null;
  source: string | null;
};

export type MedicalAnamneseInput = {
  recordedAt: string;
  chiefComplaint: string | null;
  medications: string | null;
  allergies: string | null;
  personalHistory: string | null;
  familyHistory: string | null;
  observations: string | null;
  supplementsUsed: string | null;
  habitsSleep: string | null;
};

export type MedicalHormoneProfileInput = {
  pathway: "no_hormone_use" | "trt_prescribed" | "aas_harm_reduction" | string;
  consentAt: string | null;
  sportsContext: "bodybuilding_athlete" | "recreational" | "non_athlete" | string | null;
};

export type MedicalHormoneTherapyInput = {
  name: string;
  category: string;
  active: boolean | null;
  startDate: string | null;
  declaredBy: string | null;
};

export type MedicalSignedEncounterInput = {
  id: string;
  status: "draft" | "signed" | "voided" | string;
  signedAt: string;
  signatureHash: string;
  signatureVersion: string | null;
};

export type MedicalPatientInput = {
  id: string;
  name: string;
  age: number | null;
  goal: string | null;
  sex: string | null;
  heightCm: number | null;
  contraindications: string[];
  latestAnamnese: MedicalAnamneseInput | null;
  checkins: MedicalCheckinInput[];
  exams: MedicalExamInput[];
  hormoneProfile: MedicalHormoneProfileInput | null;
  hormoneTherapies: MedicalHormoneTherapyInput[];
  signedEncounters?: MedicalSignedEncounterInput[];
};

export type SafetySeverity = "critical" | "high" | "medium" | "low";

export type MedicalSafetyAlert = {
  id:
    | "missingMedicationReconciliation"
    | "missingAllergyReview"
    | "hormoneMonitoringOverdue"
    | "labUnitReview"
    | "rapidWeightShift"
    | "elevatedRestingHeartRate"
    | "lowSleepPattern";
  severity: SafetySeverity;
  ruleVersion: string;
  evidenceDate: string;
  inputs: string[];
};

export type MedicalTimelineEvent = {
  id: string;
  date: string;
  type: "encounter" | "lab" | "measurement" | "hormone" | "safety";
  title: string;
  source: "professional" | "patient" | "device" | "system";
  verified: boolean;
  detail: string | null;
};

export type MedicalSoapDraft = {
  subjective: string[];
  objective: string[];
  assessment: string[];
  plan: string[];
};

export type MedicalCarePlanTask = {
  id: string;
  owner: "physician" | "nutritionist" | "trainer" | "patient" | "team";
  status: "draft" | "planned" | "active" | "blocked";
  due: string;
};

export type MedicalCarePlan = {
  resourceType: "CarePlan";
  status: "draft";
  intent: "plan";
  subject: { reference: string; display: string };
  title: string;
  created: string;
  goals: string[];
  tasks: MedicalCarePlanTask[];
};

export type MedicalWorkspace = {
  patient: {
    id: string;
    name: string;
    age: number | null;
    goal: string | null;
    sex: string | null;
    heightCm: number | null;
  };
  dataCompleteness: number;
  riskLevel: SafetySeverity;
  lastActivityDate: string | null;
  latestWeightKg: number | null;
  latestExamDate: string | null;
  latestLabResults: MedicalLabResult[];
  signedEncounters: MedicalSignedEncounterInput[];
  lastSignedAt: string | null;
  alerts: MedicalSafetyAlert[];
  timeline: MedicalTimelineEvent[];
  soap: MedicalSoapDraft;
  carePlan: MedicalCarePlan;
};

export type MedicalCohortSummary = {
  patientCount: number;
  highRiskCount: number;
  avgCompleteness: number;
  missingReconciliationCount: number;
  hormoneMonitoringCount: number;
};

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const RULE_VERSION = "medical-v1.0.0";

function parseTime(value: string | null | undefined): number | null {
  if (!value) return null;
  const time = Date.parse(value.length === 10 ? `${value}T12:00:00` : value);
  return Number.isFinite(time) ? time : null;
}

function dateOnly(value: Date): string {
  return value.toISOString().slice(0, 10);
}

function daysBetween(a: string | null | undefined, b: Date): number | null {
  const time = parseTime(a);
  if (time == null) return null;
  return Math.floor((b.getTime() - time) / MS_PER_DAY);
}

function latestByDate<T>(rows: T[], getDate: (row: T) => string | null | undefined): T | null {
  return [...rows].sort((a, b) => {
    const at = parseTime(getDate(a)) ?? 0;
    const bt = parseTime(getDate(b)) ?? 0;
    return bt - at;
  })[0] ?? null;
}

function compactText(parts: Array<string | null | undefined>): string[] {
  return parts
    .map((part) => part?.trim())
    .filter((part): part is string => Boolean(part));
}

export function calculateAge(birthDate: string | null | undefined, now = new Date()): number | null {
  const time = parseTime(birthDate);
  if (time == null) return null;
  const birth = new Date(time);
  let age = now.getUTCFullYear() - birth.getUTCFullYear();
  const monthDelta = now.getUTCMonth() - birth.getUTCMonth();
  if (monthDelta < 0 || (monthDelta === 0 && now.getUTCDate() < birth.getUTCDate())) {
    age -= 1;
  }
  return age >= 0 ? age : null;
}

export function normalizeLabResults(raw: unknown): MedicalLabResult[] {
  if (!Array.isArray(raw)) return [];

  return raw.flatMap((item): MedicalLabResult[] => {
    if (!item || typeof item !== "object") return [];
    const row = item as Record<string, unknown>;
    const name = typeof row.name === "string" ? row.name.trim() : "";
    if (!name) return [];

    const value = row.value == null ? "" : String(row.value).trim();
    const unit = typeof row.unit === "string" && row.unit.trim() ? row.unit.trim() : null;
    const refRange = typeof row.ref_range === "string" && row.ref_range.trim()
      ? row.ref_range.trim()
      : typeof row.refRange === "string" && row.refRange.trim()
        ? row.refRange.trim()
        : null;
    const flag = row.flag === "low" || row.flag === "high" || row.flag === "ok" ? row.flag : null;

    return [{ name, value, unit, refRange, flag }];
  });
}

function determineRisk(alerts: MedicalSafetyAlert[]): SafetySeverity {
  if (alerts.some((alert) => alert.severity === "critical")) return "critical";
  if (alerts.some((alert) => alert.severity === "high")) return "high";
  if (alerts.some((alert) => alert.severity === "medium")) return "medium";
  return "low";
}

function buildAlerts(patient: MedicalPatientInput, today: Date): MedicalSafetyAlert[] {
  const alerts: MedicalSafetyAlert[] = [];
  const anamnese = patient.latestAnamnese;
  const latestExam = latestByDate(patient.exams, (exam) => exam.examDate);
  const latestCheckin = latestByDate(patient.checkins, (checkin) => checkin.date);
  const latestLabs = latestExam ? normalizeLabResults(latestExam.results) : [];
  const evidenceDate = dateOnly(today);

  if (!anamnese?.medications?.trim()) {
    alerts.push({
      id: "missingMedicationReconciliation",
      severity: "medium",
      ruleVersion: RULE_VERSION,
      evidenceDate,
      inputs: ["anamneses.medications"],
    });
  }

  if (!anamnese?.allergies?.trim()) {
    alerts.push({
      id: "missingAllergyReview",
      severity: "medium",
      ruleVersion: RULE_VERSION,
      evidenceDate,
      inputs: ["anamneses.allergies"],
    });
  }

  const hasHormoneUse =
    patient.hormoneProfile?.pathway === "trt_prescribed" ||
    patient.hormoneProfile?.pathway === "aas_harm_reduction" ||
    patient.hormoneTherapies.some((therapy) => therapy.active !== false);
  const daysSinceExam = daysBetween(latestExam?.examDate, today);
  if (hasHormoneUse && (daysSinceExam == null || daysSinceExam > 90)) {
    alerts.push({
      id: "hormoneMonitoringOverdue",
      severity: patient.hormoneProfile?.pathway === "aas_harm_reduction" ? "high" : "medium",
      ruleVersion: RULE_VERSION,
      evidenceDate,
      inputs: ["hormone_care_profiles.pathway", "lab_exams.exam_date"],
    });
  }

  if (latestLabs.some((result) => !result.unit || !result.refRange)) {
    alerts.push({
      id: "labUnitReview",
      severity: "low",
      ruleVersion: RULE_VERSION,
      evidenceDate,
      inputs: ["lab_exams.results.unit", "lab_exams.results.ref_range"],
    });
  }

  const weighted = patient.checkins
    .filter((checkin) => checkin.weightKg != null)
    .sort((a, b) => (parseTime(b.date) ?? 0) - (parseTime(a.date) ?? 0));
  const latestWeight = weighted[0] ?? null;
  const comparisonWeight = latestWeight
    ? weighted.find((checkin) => {
        const latestTime = parseTime(latestWeight.date);
        const checkTime = parseTime(checkin.date);
        if (latestTime == null || checkTime == null) return false;
        const diffDays = Math.abs((latestTime - checkTime) / MS_PER_DAY);
        return diffDays >= 7 && diffDays <= 21;
      }) ?? null
    : null;
  if (latestWeight?.weightKg && comparisonWeight?.weightKg) {
    const relativeShift = Math.abs(latestWeight.weightKg - comparisonWeight.weightKg) / comparisonWeight.weightKg;
    if (relativeShift >= 0.02) {
      alerts.push({
        id: "rapidWeightShift",
        severity: "medium",
        ruleVersion: RULE_VERSION,
        evidenceDate,
        inputs: ["daily_checkins.weight_kg"],
      });
    }
  }

  if ((latestCheckin?.hrRestBpm ?? 0) >= 100) {
    alerts.push({
      id: "elevatedRestingHeartRate",
      severity: "high",
      ruleVersion: RULE_VERSION,
      evidenceDate,
      inputs: ["daily_checkins.hr_rest_bpm"],
    });
  }

  const sleepRows = patient.checkins.filter((checkin) => checkin.sleepHours != null).slice(0, 14);
  if (sleepRows.length >= 3) {
    const avgSleep = sleepRows.reduce((sum, checkin) => sum + (checkin.sleepHours ?? 0), 0) / sleepRows.length;
    if (avgSleep < 5.5) {
      alerts.push({
        id: "lowSleepPattern",
        severity: "medium",
        ruleVersion: RULE_VERSION,
        evidenceDate,
        inputs: ["daily_checkins.sleep_hours"],
      });
    }
  }

  return alerts;
}

function buildTimeline(patient: MedicalPatientInput, alerts: MedicalSafetyAlert[], today: Date): MedicalTimelineEvent[] {
  const events: MedicalTimelineEvent[] = [];
  const latestAnamnese = patient.latestAnamnese;
  const latestCheckin = latestByDate(patient.checkins, (checkin) => checkin.date);
  const latestExam = latestByDate(patient.exams, (exam) => exam.examDate);

  if (latestAnamnese) {
    events.push({
      id: `${patient.id}:anamnese`,
      date: latestAnamnese.recordedAt,
      type: "encounter",
      title: "anamnese",
      source: "professional",
      verified: true,
      detail: latestAnamnese.chiefComplaint ?? latestAnamnese.observations,
    });
  }

  if (latestExam) {
    events.push({
      id: `${patient.id}:exam:${latestExam.id}`,
      date: latestExam.examDate,
      type: "lab",
      title: latestExam.labName ?? "lab_exam",
      source: "professional",
      verified: latestExam.status !== "scheduled",
      detail: latestExam.notes,
    });
  }

  if (latestCheckin) {
    events.push({
      id: `${patient.id}:checkin:${latestCheckin.date}`,
      date: latestCheckin.date,
      type: "measurement",
      title: "checkin",
      source: latestCheckin.source === "wearable" ? "device" : "patient",
      verified: false,
      detail: compactText([
        latestCheckin.weightKg != null ? `${latestCheckin.weightKg} kg` : null,
        latestCheckin.sleepHours != null ? `${latestCheckin.sleepHours} h` : null,
        latestCheckin.hrRestBpm != null ? `${latestCheckin.hrRestBpm} bpm` : null,
      ]).join(" | ") || null,
    });
  }

  if (patient.hormoneProfile) {
    events.push({
      id: `${patient.id}:hormone`,
      date: patient.hormoneProfile.consentAt ?? dateOnly(today),
      type: "hormone",
      title: patient.hormoneProfile.pathway,
      source: "patient",
      verified: false,
      detail: patient.hormoneProfile.sportsContext,
    });
  }

  const latestSignedEncounter = latestByDate(patient.signedEncounters ?? [], (encounter) => encounter.signedAt);
  if (latestSignedEncounter) {
    events.push({
      id: `${patient.id}:signed:${latestSignedEncounter.id}`,
      date: latestSignedEncounter.signedAt,
      type: "encounter",
      title: "signed_encounter",
      source: "professional",
      verified: latestSignedEncounter.status === "signed",
      detail: latestSignedEncounter.signatureHash.slice(0, 16),
    });
  }

  for (const alert of alerts.slice(0, 2)) {
    events.push({
      id: `${patient.id}:alert:${alert.id}`,
      date: alert.evidenceDate,
      type: "safety",
      title: alert.id,
      source: "system",
      verified: false,
      detail: alert.inputs.join(", "),
    });
  }

  return events.sort((a, b) => (parseTime(b.date) ?? 0) - (parseTime(a.date) ?? 0)).slice(0, 8);
}

function buildSoap(patient: MedicalPatientInput, alerts: MedicalSafetyAlert[]): MedicalSoapDraft {
  const latestCheckin = latestByDate(patient.checkins, (checkin) => checkin.date);
  const latestExam = latestByDate(patient.exams, (exam) => exam.examDate);
  const labs = latestExam ? normalizeLabResults(latestExam.results) : [];
  const anamnese = patient.latestAnamnese;

  return {
    subjective: compactText([
      anamnese?.chiefComplaint,
      patient.goal ? `Goal: ${patient.goal}` : null,
      anamnese?.habitsSleep ? `Sleep history: ${anamnese.habitsSleep}` : null,
      anamnese?.observations,
    ]),
    objective: compactText([
      latestCheckin?.weightKg != null ? `Latest weight: ${latestCheckin.weightKg} kg (${latestCheckin.date})` : null,
      patient.heightCm != null ? `Height: ${patient.heightCm} cm` : null,
      latestCheckin?.hrRestBpm != null ? `Resting HR: ${latestCheckin.hrRestBpm} bpm` : null,
      latestExam ? `Latest lab: ${latestExam.labName ?? "lab"} on ${latestExam.examDate} (${labs.length} markers)` : null,
      patient.contraindications.length > 0 ? `Contraindications: ${patient.contraindications.join(", ")}` : null,
    ]),
    assessment: compactText([
      alerts.length > 0 ? `Review ${alerts.length} safety item(s) before signing.` : "No deterministic safety alert generated from available data.",
      !anamnese?.medications ? "Medication reconciliation is incomplete." : null,
      !anamnese?.allergies ? "Allergy review is incomplete." : null,
    ]),
    plan: [
      "Review and confirm medications, allergies, recent symptoms, and patient-reported data.",
      "Approve or dismiss each safety alert with clinical rationale before saving the encounter.",
      "Update the shared care plan with responsibilities and patient-visible instructions.",
      "Export only the minimum necessary clinical summary when interoperability is needed.",
    ],
  };
}

function buildCarePlan(patient: MedicalPatientInput, today: Date): MedicalCarePlan {
  const dueFollowUp = new Date(today.getTime() + 14 * MS_PER_DAY);
  const dueSafety = new Date(today.getTime() + 7 * MS_PER_DAY);
  const duePatient = new Date(today.getTime() + 3 * MS_PER_DAY);

  return {
    resourceType: "CarePlan",
    status: "draft",
    intent: "plan",
    subject: { reference: `Patient/${patient.id}`, display: patient.name },
    title: `Apexy medical care plan - ${patient.name}`,
    created: dateOnly(today),
    goals: compactText([
      patient.goal,
      "Maintain longitudinal clinical record with provenance.",
      "Coordinate physician, nutrition, training, and patient tasks by minimum necessary access.",
    ]),
    tasks: [
      { id: "clinical-review", owner: "physician", status: "planned", due: dateOnly(dueSafety) },
      { id: "nutrition-scope", owner: "nutritionist", status: "draft", due: dateOnly(dueFollowUp) },
      { id: "training-scope", owner: "trainer", status: "draft", due: dateOnly(dueFollowUp) },
      { id: "patient-summary", owner: "patient", status: "planned", due: dateOnly(duePatient) },
    ],
  };
}

function computeCompleteness(patient: MedicalPatientInput, alerts: MedicalSafetyAlert[]): number {
  const checks = [
    Boolean(patient.latestAnamnese),
    Boolean(patient.latestAnamnese?.medications?.trim()),
    Boolean(patient.latestAnamnese?.allergies?.trim()),
    patient.checkins.length > 0,
    patient.exams.length > 0,
    patient.heightCm != null,
    patient.age != null,
    alerts.length === 0,
  ];
  return Math.round((checks.filter(Boolean).length / checks.length) * 100);
}

export function buildMedicalWorkspace(patient: MedicalPatientInput, today = new Date()): MedicalWorkspace {
  const alerts = buildAlerts(patient, today);
  const latestCheckin = latestByDate(patient.checkins, (checkin) => checkin.date);
  const latestExam = latestByDate(patient.exams, (exam) => exam.examDate);
  const riskLevel = determineRisk(alerts);
  const signedEncounters = [...(patient.signedEncounters ?? [])].sort((a, b) => (parseTime(b.signedAt) ?? 0) - (parseTime(a.signedAt) ?? 0));

  return {
    patient: {
      id: patient.id,
      name: patient.name,
      age: patient.age,
      goal: patient.goal,
      sex: patient.sex,
      heightCm: patient.heightCm,
    },
    dataCompleteness: computeCompleteness(patient, alerts),
    riskLevel,
    lastActivityDate: latestCheckin?.date ?? latestExam?.examDate ?? patient.latestAnamnese?.recordedAt ?? null,
    latestWeightKg: latestCheckin?.weightKg ?? null,
    latestExamDate: latestExam?.examDate ?? null,
    latestLabResults: latestExam ? normalizeLabResults(latestExam.results).slice(0, 6) : [],
    signedEncounters,
    lastSignedAt: signedEncounters[0]?.signedAt ?? null,
    alerts,
    timeline: buildTimeline(patient, alerts, today),
    soap: buildSoap(patient, alerts),
    carePlan: buildCarePlan(patient, today),
  };
}

export function buildMedicalCohortSummary(workspaces: MedicalWorkspace[]): MedicalCohortSummary {
  const patientCount = workspaces.length;
  const highRiskCount = workspaces.filter((workspace) => workspace.riskLevel === "critical" || workspace.riskLevel === "high").length;
  const avgCompleteness = patientCount === 0
    ? 0
    : Math.round(workspaces.reduce((sum, workspace) => sum + workspace.dataCompleteness, 0) / patientCount);
  const missingReconciliationCount = workspaces.filter((workspace) =>
    workspace.alerts.some((alert) => alert.id === "missingMedicationReconciliation" || alert.id === "missingAllergyReview"),
  ).length;
  const hormoneMonitoringCount = workspaces.filter((workspace) =>
    workspace.alerts.some((alert) => alert.id === "hormoneMonitoringOverdue"),
  ).length;

  return {
    patientCount,
    highRiskCount,
    avgCompleteness,
    missingReconciliationCount,
    hormoneMonitoringCount,
  };
}
