import { z } from 'zod';
import {
  FERTILITY_GOALS,
  HORMONE_CATEGORIES,
  HORMONE_DOSE_UNITS,
  HORMONE_PATHWAYS,
  HORMONE_ROUTES,
  HORMONE_SYMPTOMS,
  SPORTS_CONTEXTS,
} from './types';

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const patientId = z.string().uuid().optional();
const shortOptional = (max: number) => z.string().trim().max(max).optional().nullable();

const profileAction = z.object({
  action: z.literal('upsert_profile'),
  patientId,
  pathway: z.enum(HORMONE_PATHWAYS),
  medicalSupervision: z.boolean(),
  prescriberName: shortOptional(120),
  indication: shortOptional(300),
  startedOn: isoDate.optional().nullable(),
  fertilityGoal: z.enum(FERTILITY_GOALS),
  sportsContext: z.enum(SPORTS_CONTEXTS),
  competitiveAthlete: z.boolean(),
  consentAccepted: z.literal(true),
});

const therapyAction = z.object({
  action: z.literal('add_therapy'),
  patientId,
  name: z.string().trim().min(2).max(120),
  category: z.enum(HORMONE_CATEGORIES),
  route: z.enum(HORMONE_ROUTES),
  doseValue: z.number().positive().max(100000).optional().nullable(),
  doseUnit: z.enum(HORMONE_DOSE_UNITS).optional().nullable(),
  frequencyLabel: shortOptional(80),
  medicallyPrescribed: z.boolean(),
  startedOn: isoDate.optional().nullable(),
  notes: shortOptional(500),
});

const checkinAction = z.object({
  action: z.literal('upsert_checkin'),
  patientId,
  date: isoDate,
  energy: z.number().int().min(1).max(5).optional().nullable(),
  mood: z.number().int().min(1).max(5).optional().nullable(),
  libido: z.number().int().min(1).max(5).optional().nullable(),
  sleepQuality: z.number().int().min(1).max(5).optional().nullable(),
  recovery: z.number().int().min(1).max(5).optional().nullable(),
  systolicBp: z.number().int().min(60).max(260).optional().nullable(),
  diastolicBp: z.number().int().min(30).max(160).optional().nullable(),
  symptoms: z.array(z.enum(HORMONE_SYMPTOMS)).max(HORMONE_SYMPTOMS.length),
  notes: shortOptional(500),
}).refine((value) => {
  return [value.energy, value.mood, value.libido, value.sleepQuality, value.recovery,
    value.systolicBp, value.diastolicBp].some((item) => item != null)
    || value.symptoms.length > 0
    || Boolean(value.notes?.trim());
}, { message: 'empty_checkin' });

const archiveTherapyAction = z.object({
  action: z.literal('archive_therapy'),
  patientId,
  therapyId: z.string().uuid(),
});

export const HormoneCareActionSchema = z.discriminatedUnion('action', [
  profileAction,
  therapyAction,
  checkinAction,
  archiveTherapyAction,
]);

export type HormoneCareAction = z.infer<typeof HormoneCareActionSchema>;
