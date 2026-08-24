import type { Json } from '@/types/database';

export const HORMONE_PATHWAYS = ['no_hormone_use', 'trt_prescribed', 'aas_harm_reduction'] as const;
export type HormonePathway = (typeof HORMONE_PATHWAYS)[number];

export const SPORTS_CONTEXTS = [
  'bodybuilding_competitive',
  'bodybuilding_recreational',
  'other_athlete',
  'non_athlete',
] as const;
export type SportsContext = (typeof SPORTS_CONTEXTS)[number];

export const FERTILITY_GOALS = ['now', 'future', 'none', 'unsure'] as const;
export type FertilityGoal = (typeof FERTILITY_GOALS)[number];

export const HORMONE_CATEGORIES = [
  'testosterone',
  'anabolic_androgenic_steroid',
  'supporting_medication',
  'other',
] as const;
export type HormoneCategory = (typeof HORMONE_CATEGORIES)[number];

export const HORMONE_ROUTES = ['injectable', 'transdermal', 'oral', 'implant', 'nasal', 'other'] as const;
export type HormoneRoute = (typeof HORMONE_ROUTES)[number];

export const HORMONE_DOSE_UNITS = ['mg', 'mcg', 'g', 'ml', 'iu', 'other'] as const;
export type HormoneDoseUnit = (typeof HORMONE_DOSE_UNITS)[number];

export const HORMONE_SYMPTOMS = [
  'chest_pain',
  'shortness_of_breath',
  'fainting',
  'neurological_symptoms',
  'severe_headache',
  'unilateral_leg_swelling',
  'jaundice',
  'injection_site_infection',
  'severe_mood_change',
  'acne',
  'edema',
  'gynecomastia',
  'sexual_dysfunction',
] as const;
export type HormoneSymptom = (typeof HORMONE_SYMPTOMS)[number];

export type HormoneCareProfile = {
  patient_id: string;
  pathway: HormonePathway;
  status: 'active' | 'paused' | 'archived';
  medical_supervision: boolean;
  prescriber_name: string | null;
  indication: string | null;
  started_on: string | null;
  fertility_goal: FertilityGoal;
  sports_context: SportsContext;
  competitive_athlete: boolean;
  consent_at: string;
  created_at: string;
  updated_at: string;
};
export type HormoneTherapy = {
  id: string;
  patient_id: string;
  name: string;
  category: HormoneCategory;
  route: HormoneRoute;
  dose_value: number | null;
  dose_unit: HormoneDoseUnit | null;
  frequency_label: string | null;
  medically_prescribed: boolean;
  started_on: string | null;
  ended_on: string | null;
  active: boolean;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type HormoneCheckin = {
  id: string;
  patient_id: string;
  checkin_date: string;
  energy: number | null;
  mood: number | null;
  libido: number | null;
  sleep_quality: number | null;
  recovery: number | null;
  systolic_bp: number | null;
  diastolic_bp: number | null;
  symptoms: HormoneSymptom[];
  notes: string | null;
  source: 'patient' | 'doctor';
  created_at: string;
  updated_at: string;
};

export type HormoneLabExam = {
  id: string;
  patient_id: string;
  lab_name: string | null;
  exam_date: string;
  results: Json;
  status: string;
};

export type HormoneCareData = {
  profile: HormoneCareProfile | null;
  therapies: HormoneTherapy[];
  checkins: HormoneCheckin[];
  labExams: HormoneLabExam[];
};
