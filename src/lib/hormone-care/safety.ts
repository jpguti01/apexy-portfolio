import type { HormoneCheckin, HormoneSymptom } from './types';

export type HormoneSafetyLevel = 'stable' | 'attention' | 'urgent' | 'emergency';
export type HormoneSafetyReason =
  | 'bp_attention'
  | 'bp_urgent'
  | 'bp_emergency'
  | 'emergency_symptom'
  | 'urgent_symptom'
  | 'low_wellbeing';

export type HormoneSafetyAssessment = {
  level: HormoneSafetyLevel;
  reasons: HormoneSafetyReason[];
};

const EMERGENCY_SYMPTOMS = new Set<HormoneSymptom>([
  'chest_pain',
  'shortness_of_breath',
  'fainting',
  'neurological_symptoms',
]);

const URGENT_SYMPTOMS = new Set<HormoneSymptom>([
  'severe_headache',
  'unilateral_leg_swelling',
  'jaundice',
  'injection_site_infection',
  'severe_mood_change',
]);

const LEVEL_WEIGHT: Record<HormoneSafetyLevel, number> = {
  stable: 0,
  attention: 1,
  urgent: 2,
  emergency: 3,
};

export function evaluateHormoneSafety(
  checkin: Pick<
    HormoneCheckin,
    | 'energy'
    | 'mood'
    | 'recovery'
    | 'systolic_bp'
    | 'diastolic_bp'
    | 'symptoms'
  >,
): HormoneSafetyAssessment {
  let level: HormoneSafetyLevel = 'stable';
  const reasons: HormoneSafetyReason[] = [];

  const elevate = (next: HormoneSafetyLevel, reason: HormoneSafetyReason) => {
    if (LEVEL_WEIGHT[next] > LEVEL_WEIGHT[level]) level = next;
    if (!reasons.includes(reason)) reasons.push(reason);
  };

  const systolic = checkin.systolic_bp;
  const diastolic = checkin.diastolic_bp;
  if ((systolic != null && systolic >= 180) || (diastolic != null && diastolic >= 120)) {
    elevate('emergency', 'bp_emergency');
  } else if ((systolic != null && systolic >= 160) || (diastolic != null && diastolic >= 100)) {
    elevate('urgent', 'bp_urgent');
  } else if ((systolic != null && systolic >= 140) || (diastolic != null && diastolic >= 90)) {
    elevate('attention', 'bp_attention');
  }

  if (checkin.symptoms.some((symptom) => EMERGENCY_SYMPTOMS.has(symptom))) {
    elevate('emergency', 'emergency_symptom');
  }
  if (checkin.symptoms.some((symptom) => URGENT_SYMPTOMS.has(symptom))) {
    elevate('urgent', 'urgent_symptom');
  }

  const wellbeing = [checkin.energy, checkin.mood, checkin.recovery].filter(
    (value): value is number => value != null,
  );
  if (wellbeing.filter((value) => value <= 2).length >= 2) {
    elevate('attention', 'low_wellbeing');
  }

  return { level, reasons };
}
