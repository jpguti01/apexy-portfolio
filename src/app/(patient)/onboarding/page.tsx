'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { AnimatePresence } from 'framer-motion';
import { ConsentScreen } from '@/components/onboarding/consent-screen';
import { NicknameScreen } from '@/components/onboarding/nickname-screen';
import type { Sex } from '@/components/onboarding/sex-screen';
import { PhysiologyScreen } from '@/components/onboarding/physiology-screen';
import { BodyFocusScreen } from '@/components/onboarding/body-focus-screen';
import type { FocusPriorities } from '@/components/onboarding/body-focus-selector';
import { ActivityScreen, type ActivityLevel } from '@/components/onboarding/activity-screen';
import { GoalScreen, type NutritionGoal } from '@/components/onboarding/goal-screen';
import { TargetScreen } from '@/components/onboarding/target-screen';
import { RestrictionsScreen } from '@/components/onboarding/restrictions-screen';
import { PlansScreen, type BillingCycle, type Tier } from '@/components/onboarding/plans-screen';
import { GeneratingScreen } from '@/components/onboarding/generating-screen';
import { RevealFreeScreen } from '@/components/onboarding/reveal-free-screen';
import { RevealProMasterScreen } from '@/components/onboarding/reveal-promaster-screen';
import { ThemeOnboardingStep } from '@/components/theme/theme-onboarding-step';
import { ClinicalRedirectScreen } from '@/components/onboarding/clinical-redirect-screen';
import { MotivationsScreen } from '@/components/onboarding/motivations-screen';
import { RealTalkScreen } from '@/components/onboarding/real-talk-screen';
import { StarterProfileScreen } from '@/components/onboarding/starter-profile-screen';
import type { StarterLevel, TrainingEnvironment } from '@/lib/starter-plan/levels';
import {
  hasBlockingClinicalConditions,
  getBlockingConditions,
} from '@/lib/onboarding/clinical-conditions';
import type { Region } from '@/components/onboarding/body-focus-selector';
import type { Goal } from '@/lib/onboarding/weight-prediction';
import type { MotivationSlug } from '@/lib/onboarding/motivations';

const TOTAL = 13;

type Phase = 'form' | 'generating' | 'reveal';
type FinishResult = {
  plan_status?: string;
  whatsapp_status?: string;
  valid_until?: string;
  can_enter_app?: boolean;
  clinical_block?: boolean;
};

function nutritionGoalToGoal(g: NutritionGoal): Goal {
  switch (g) {
    case 'cutting': return 'lose_fat';
    case 'bulking': return 'gain_muscle';
    case 'maintenance': return 'maintain';
    case 'recomposition': return 'recomp';
    case 'food_reeducation': return 'maintain';
  }
}

function ageFromBirthDate(birthDate: string): number {
  const birth = new Date(`${birthDate}T12:00:00`);
  if (Number.isNaN(birth.getTime())) return 30;
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const beforeBirthday =
    today.getMonth() < birth.getMonth() ||
    (today.getMonth() === birth.getMonth() && today.getDate() < birth.getDate());
  if (beforeBirthday) age -= 1;
  return age;
}

interface Form {
  nickname: string;
  sex: Sex | null;
  birth_date: string;
  height_cm: string;
  current_weight_kg: string;
  body_focus_regions: Region[];
  body_focus_priorities: FocusPriorities;
  activity_level: ActivityLevel | null;
  starter_training_level: StarterLevel;
  starter_nutrition_level: StarterLevel;
  training_days_per_week: number;
  training_environment: TrainingEnvironment;
  nutrition_goal: NutritionGoal | null;
  motivations: MotivationSlug[];
  target_weight_kg: number | null;
  target_date: string | null;
  goal: string;
  dietary_restrictions: string[];
  phone: string;
  starter_plan_whatsapp_opt_in: boolean;
}

const EMPTY: Form = {
  nickname: '',
  sex: null,
  birth_date: '',
  height_cm: '',
  current_weight_kg: '',
  body_focus_regions: [],
  body_focus_priorities: {},
  activity_level: null,
  starter_training_level: 1,
  starter_nutrition_level: 1,
  training_days_per_week: 3,
  training_environment: 'bodyweight',
  nutrition_goal: null,
  motivations: [],
  target_weight_kg: null,
  target_date: null,
  goal: '',
  dietary_restrictions: [],
  phone: '',
  starter_plan_whatsapp_opt_in: true,
};

const STORAGE_KEY = 'apexy.patient_onboarding.draft.v2';

type DraftSnapshot = {
  version: 2;
  step: number;
  tier: Tier;
  form: Partial<Form>;
  savedAt: string;
};

function clampStep(value: unknown): number {
  const parsed = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(parsed)) return 1;
  return Math.min(TOTAL, Math.max(1, Math.round(parsed)));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function normalizeSex(value: unknown): Sex | null | undefined {
  if (value === 'M' || value === 'F') return value;
  if (value === 'male') return 'M';
  if (value === 'female') return 'F';
  if (value === 'unspecified' || value === null) return null;
  return undefined;
}

function normalizeNumber(value: unknown): number | null | undefined {
  if (value === null) return null;
  if (typeof value !== 'number') return undefined;
  return Number.isFinite(value) ? value : undefined;
}

function normalizeFormPatch(input: unknown): Partial<Form> {
  if (!isRecord(input)) return {};
  const out: Partial<Form> = {};

  if (typeof input.nickname === 'string') out.nickname = input.nickname;
  const sex = normalizeSex(input.sex);
  if (sex !== undefined) out.sex = sex;
  if (typeof input.birth_date === 'string') out.birth_date = input.birth_date;
  if (typeof input.height_cm === 'string') out.height_cm = input.height_cm;
  if (typeof input.height_cm === 'number' && Number.isFinite(input.height_cm)) out.height_cm = String(input.height_cm);
  if (typeof input.current_weight_kg === 'string') out.current_weight_kg = input.current_weight_kg;
  if (typeof input.current_weight_kg === 'number' && Number.isFinite(input.current_weight_kg)) out.current_weight_kg = String(input.current_weight_kg);
  if (Array.isArray(input.body_focus_regions)) out.body_focus_regions = input.body_focus_regions.filter(Boolean) as Region[];
  if (isRecord(input.body_focus_priorities)) out.body_focus_priorities = input.body_focus_priorities as FocusPriorities;
  if (
    input.activity_level === 'sedentary' ||
    input.activity_level === 'light' ||
    input.activity_level === 'moderate' ||
    input.activity_level === 'intense' ||
    input.activity_level === 'athlete'
  ) out.activity_level = input.activity_level;
  if (typeof input.starter_training_level === 'number') out.starter_training_level = Math.min(5, Math.max(1, Math.round(input.starter_training_level))) as StarterLevel;
  if (typeof input.starter_nutrition_level === 'number') out.starter_nutrition_level = Math.min(5, Math.max(1, Math.round(input.starter_nutrition_level))) as StarterLevel;
  if (typeof input.training_days_per_week === 'number') out.training_days_per_week = Math.min(5, Math.max(2, Math.round(input.training_days_per_week)));
  if (input.training_environment === 'bodyweight' || input.training_environment === 'home_basic' || input.training_environment === 'gym') {
    out.training_environment = input.training_environment;
  }
  if (
    input.nutrition_goal === 'cutting' ||
    input.nutrition_goal === 'bulking' ||
    input.nutrition_goal === 'maintenance' ||
    input.nutrition_goal === 'recomposition' ||
    input.nutrition_goal === 'food_reeducation'
  ) out.nutrition_goal = input.nutrition_goal;
  if (Array.isArray(input.motivations)) out.motivations = input.motivations.filter(Boolean) as MotivationSlug[];
  const targetWeight = normalizeNumber(input.target_weight_kg);
  if (targetWeight !== undefined) out.target_weight_kg = targetWeight;
  if (typeof input.target_date === 'string' || input.target_date === null) out.target_date = input.target_date;
  if (typeof input.goal === 'string') out.goal = input.goal;
  if (Array.isArray(input.dietary_restrictions)) out.dietary_restrictions = input.dietary_restrictions.filter(Boolean) as string[];
  if (typeof input.phone === 'string') out.phone = input.phone;
  if (typeof input.starter_plan_whatsapp_opt_in === 'boolean') out.starter_plan_whatsapp_opt_in = input.starter_plan_whatsapp_opt_in;

  return out;
}

function normalizeTier(value: unknown): Tier | undefined {
  return value === 'free' || value === 'pro' || value === 'master' ? value : undefined;
}

function readDraft(): DraftSnapshot | null {
  if (typeof window === 'undefined') return null;
  try {
    const parsed = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? 'null') as unknown;
    if (!isRecord(parsed)) return null;
    return {
      version: 2,
      step: clampStep(parsed.step),
      tier: normalizeTier(parsed.tier) ?? 'free',
      form: normalizeFormPatch(parsed.form),
      savedAt: typeof parsed.savedAt === 'string' ? parsed.savedAt : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

function writeDraft(step: number, form: Form, tier: Tier) {
  if (typeof window === 'undefined') return;
  try {
    const draft: DraftSnapshot = {
      version: 2,
      step: clampStep(step),
      tier,
      form,
      savedAt: new Date().toISOString(),
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
  } catch {
    // localStorage can be unavailable in private/restricted contexts.
  }
}

function clearDraft() {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {}
}

function resumeStepFromForm(form: Form): number {
  if (!form.nickname.trim()) return 2;
  if (!form.sex || !form.birth_date || !form.height_cm || !form.current_weight_kg) return 3;
  if (!form.activity_level && form.dietary_restrictions.length === 0 && !form.phone.trim()) return 4;
  if (!form.activity_level) return 5;
  if (!form.nutrition_goal) return 7;
  if (form.motivations.length === 0) return 8;
  if (!form.target_weight_kg || !form.target_date) return 9;
  if (form.body_focus_regions.length === 0) return 11;
  return 12;
}

function finishPayload(form: Form): Record<string, unknown> {
  const payload: Record<string, unknown> = {};
  const heightCm = Number(form.height_cm);
  const weightKg = Number(form.current_weight_kg);

  if (form.nickname.trim()) payload.nickname = form.nickname.trim();
  payload.sex = form.sex === 'M' ? 'male' : form.sex === 'F' ? 'female' : 'unspecified';
  if (form.birth_date) payload.birth_date = form.birth_date;
  if (Number.isFinite(heightCm)) payload.height_cm = Math.round(heightCm);
  if (Number.isFinite(weightKg)) payload.current_weight_kg = weightKg;
  if (form.body_focus_regions.length > 0) payload.body_focus_regions = form.body_focus_regions;
  if (Object.keys(form.body_focus_priorities).length > 0) payload.body_focus_priorities = form.body_focus_priorities;
  if (form.activity_level) payload.activity_level = form.activity_level;
  payload.starter_training_level = form.starter_training_level;
  payload.starter_nutrition_level = form.starter_nutrition_level;
  payload.training_days_per_week = form.training_days_per_week;
  payload.training_environment = form.training_environment;
  if (form.nutrition_goal) payload.nutrition_goal = form.nutrition_goal;
  if (form.motivations.length > 0) payload.motivations = form.motivations;
  if (typeof form.target_weight_kg === 'number' && Number.isFinite(form.target_weight_kg)) payload.target_weight_kg = form.target_weight_kg;
  if (form.target_date) payload.target_date = form.target_date;
  if (form.goal.trim()) payload.goal = form.goal.trim();
  payload.dietary_restrictions = form.dietary_restrictions;
  if (form.phone.trim()) payload.phone = form.phone.trim();
  payload.starter_plan_whatsapp_opt_in = form.starter_plan_whatsapp_opt_in;

  return payload;
}

async function saveStep(data: Record<string, unknown>) {
  try {
    const response = await fetch('/api/onboarding/step', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ step: 'any', data }),
    });
    return response.ok;
  } catch {
    return false;
  }
}

export default function OnboardingPage() {
  const router = useRouter();
  const t = useTranslations('onboarding');
  const [phase, setPhase] = useState<Phase>('form');
  const [step, setStep] = useState<number>(1);
  const [form, setForm] = useState<Form>(EMPTY);
  const [genError, setGenError] = useState<string | null>(null);
  const [tier, setTier] = useState<Tier>('free');
  const [finishResult, setFinishResult] = useState<FinishResult | null>(null);
  const [draftReady, setDraftReady] = useState(false);
  const [continuing, setContinuing] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function hydrateDraft() {
      const localDraft = readDraft();
      let serverPatch: Partial<Form> = {};
      let serverTier: Tier | undefined;

      try {
        const [meResponse, draftResponse] = await Promise.all([
          fetch('/api/me'),
          fetch('/api/onboarding/step'),
        ]);

        if (meResponse.ok) {
          const me = await meResponse.json();
          serverTier = normalizeTier(me?.tier);
        }

        if (draftResponse.ok) {
          const draft = await draftResponse.json();
          serverPatch = normalizeFormPatch(draft?.data);
          serverTier = normalizeTier(draft?.tier) ?? serverTier;
        }
      } catch {
        // Offline or transient server errors should never erase the local draft.
      }

      if (cancelled) return;
      const nextForm = {
        ...EMPTY,
        ...serverPatch,
        ...(localDraft?.form ?? {}),
      };
      setForm(nextForm);
      setTier(localDraft?.tier ?? serverTier ?? 'free');
      setStep(localDraft?.step ?? resumeStepFromForm(nextForm));
      setDraftReady(true);
    }

    hydrateDraft();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!draftReady || phase !== 'form') return;
    writeDraft(step, form, tier);
  }, [draftReady, form, phase, step, tier]);

  function update(partial: Partial<Form>) {
    setForm((f) => ({ ...f, ...partial }));
  }

  function goToStep(nextStep: number) {
    setStep(clampStep(nextStep));
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  async function continueToApp() {
    setContinuing(true);
    try {
      const response = await fetch('/api/onboarding/finish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ access_only: true }),
      });
      if (!response.ok) {
        setGenError(t('generating.access_error'));
        setContinuing(false);
        return;
      }
      clearDraft();
      router.replace('/hoje?tour=1&starter=deferred');
    } catch {
      setGenError(t('generating.access_error'));
      setContinuing(false);
    }
  }

  async function finish(_effectiveTier: Tier = tier, billingCycle: BillingCycle = 'monthly') {
    setPhase('generating');
    setGenError(null);
    try {
      const profileSaved = await saveStep(finishPayload(form));
      if (!profileSaved) throw new Error('profile_save_failed');

      let finishRes = await fetch('/api/onboarding/finish', { method: 'POST' });
      let result = await finishRes.json();
      for (let attempt = 0; finishRes.status === 202 && result?.plan_status === 'generating' && attempt < 30; attempt += 1) {
        await new Promise((resolve) => setTimeout(resolve, 2000));
        finishRes = await fetch('/api/onboarding/finish', { method: 'POST' });
        result = await finishRes.json();
      }
      if (!finishRes.ok) {
        throw new Error('finish_failed');
      }
      setFinishResult(result);
      if (result?.plan_status === 'failed' || result?.plan_status === 'generating') {
        setGenError(t('generating.error_body'));
        return;
      }
      clearDraft();
      if (_effectiveTier !== 'free') {
        const period = billingCycle === 'annual' ? 'yearly' : 'monthly';
        router.push(`/plano-profissional?upgrade=${_effectiveTier}&period=${period}#checkout`);
        return;
      }
      setPhase('reveal');
    } catch {
      setGenError(t('generating.error_body'));
      return;
    }
  }

  if (phase === 'generating') {
    return (
      <GeneratingScreen
        error={genError}
        onRetry={genError ? () => finish(tier) : undefined}
        onContinue={continueToApp}
        continuing={continuing}
      />
    );
  }

  if (phase === 'reveal') {
    return tier === 'free'
      ? <RevealFreeScreen
          nickname={form.nickname}
          validUntil={finishResult?.valid_until ?? null}
          whatsAppStatus={finishResult?.whatsapp_status ?? null}
        />
      : <RevealProMasterScreen nickname={form.nickname} />;
  }

  const common = { stepIndex: step - 1, totalSteps: TOTAL };
  const back = (prev: number) => () => goToStep(prev);

  return (
    <AnimatePresence mode="wait">
      {step === 1 && (
        <ConsentScreen
          key="s1"
          onAccept={async () => {
            const acknowledgedAt = new Date().toISOString();
            const consents = [
              {
                document_type: 'terms_of_use',
                terms_accepted: {
                  consent_given: true,
                  acknowledged_at_client: acknowledgedAt,
                  source: 'patient_onboarding',
                },
              },
              {
                document_type: 'privacy_policy',
                terms_accepted: {
                  consent_given: true,
                  acknowledged_at_client: acknowledgedAt,
                  source: 'patient_onboarding',
                },
              },
              {
                document_type: 'health_data',
                terms_accepted: {
                  consent_given: true,
                  acknowledged_at_client: acknowledgedAt,
                  physical_data: true,
                  activity_data: true,
                  dietary_restrictions: true,
                  source: 'patient_onboarding',
                },
              },
            ];
            const responses = await Promise.all(consents.map((consent) => fetch('/api/consent', {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify(consent),
            })));
            if (responses.some((response) => !response.ok)) {
              throw new Error('consent_write_failed');
            }
            goToStep(2);
          }}
          {...common}
        />
      )}
      {step === 2 && (
        <NicknameScreen
          key="s2"
          initial={form.nickname}
          onNext={async (nickname) => { update({ nickname }); await saveStep({ nickname }); goToStep(3); }}
          onBack={back(1)}
          {...common}
        />
      )}
      {step === 3 && (
        <PhysiologyScreen
          key="s3"
          initial={{
            sex: form.sex,
            birthDate: form.birth_date,
            heightCm: form.height_cm,
            weightKg: form.current_weight_kg,
          }}
          onNext={async ({ sex, birthDate, heightCm, weightKg }) => {
            const dbSex = sex === 'M' ? 'male' : 'female';
            update({
              sex,
              birth_date: birthDate,
              height_cm: String(heightCm),
              current_weight_kg: String(weightKg),
            });
            await saveStep({
              sex: dbSex,
              birth_date: birthDate,
              height_cm: heightCm,
              current_weight_kg: weightKg,
            });
            goToStep(4);
          }}
          onBack={back(2)}
          {...common}
        />
      )}
      {step === 4 && (
        <RestrictionsScreen
          key="s4"
          initialRestrictions={form.dietary_restrictions}
          initialPhone={form.phone}
          initialWhatsAppOptIn={form.starter_plan_whatsapp_opt_in}
          onNext={async ({ dietary_restrictions, phone, starter_plan_whatsapp_opt_in }) => {
            update({ dietary_restrictions, phone, starter_plan_whatsapp_opt_in });
            await saveStep({ dietary_restrictions, phone, starter_plan_whatsapp_opt_in });
            goToStep(5);
          }}
          onBack={back(3)}
          {...common}
        />
      )}
      {step === 5 && (
        <ActivityScreen
          key="s5"
          initial={form.activity_level}
          onNext={async (activity_level) => {
            update({ activity_level });
            await saveStep({ activity_level });
            goToStep(6);
          }}
          onBack={back(4)}
          {...common}
        />
      )}
      {step === 6 && (
        <StarterProfileScreen
          key="s6"
          initial={{
            starter_training_level: form.starter_training_level,
            starter_nutrition_level: form.starter_nutrition_level,
            training_days_per_week: form.training_days_per_week,
            training_environment: form.training_environment,
          }}
          onNext={async (profile) => {
            update(profile);
            await saveStep({ ...profile });
            goToStep(7);
          }}
          onBack={back(5)}
          {...common}
        />
      )}
      {step === 7 && (
        <GoalScreen
          key="s7"
          initialGoal={form.nutrition_goal}
          initialMotivation={form.goal}
          onNext={async ({ nutrition_goal, goal }) => {
            update({ nutrition_goal, goal });
            await saveStep({ nutrition_goal, goal });
            goToStep(8);
          }}
          onBack={back(6)}
          {...common}
        />
      )}
      {step === 8 && (
        <MotivationsScreen
          key="s8"
          initial={form.motivations}
          sex={form.sex}
          onNext={async (motivations) => {
            update({ motivations });
            await saveStep({ motivations });
            goToStep(9);
          }}
          onBack={back(7)}
          {...common}
        />
      )}
      {step === 9 && form.nutrition_goal && (
        <TargetScreen
          key="s9"
          currentWeightKg={Number(form.current_weight_kg) || 70}
          goal={nutritionGoalToGoal(form.nutrition_goal)}
          initialTargetWeight={form.target_weight_kg}
          initialTargetDate={form.target_date}
          metabolicProfile={{
            sex: form.sex === 'M' ? 'male' : form.sex === 'F' ? 'female' : 'unspecified',
            age: ageFromBirthDate(form.birth_date),
            heightCm: Number(form.height_cm) || 170,
            activityLevel: form.activity_level ?? 'moderate',
          }}
          onNext={async (target_weight_kg, target_date) => {
            update({ target_weight_kg, target_date });
            await saveStep({ target_weight_kg, target_date });
            goToStep(10);
          }}
          onBack={back(8)}
          {...common}
        />
      )}
      {step === 10 && form.nutrition_goal && form.target_weight_kg && form.target_date && (
        <RealTalkScreen
          key="s10"
          nutritionGoal={form.nutrition_goal}
          currentWeightKg={Number(form.current_weight_kg) || 70}
          targetWeightKg={form.target_weight_kg}
          targetDate={new Date(form.target_date)}
          onNext={() => goToStep(11)}
          onBack={back(9)}
          {...common}
        />
      )}
      {step === 11 && (
        <BodyFocusScreen
          key="s11"
          initial={form.body_focus_regions}
          initialPriorities={form.body_focus_priorities}
          safetyRestrictions={form.dietary_restrictions}
          onNext={async (regions, priorities) => {
            update({ body_focus_regions: regions, body_focus_priorities: priorities });
            await saveStep({ body_focus_regions: regions, body_focus_priorities: priorities });
            goToStep(12);
          }}
          onBack={back(10)}
          {...common}
        />
      )}
      {(step === 12 || step === 13) && hasBlockingClinicalConditions(form.dietary_restrictions) && (
        <ClinicalRedirectScreen
          key="clinical-redirect"
          conditions={getBlockingConditions(form.dietary_restrictions).map((r) => ({
            value: r.value,
            label: r.label,
          }))}
          nickname={form.nickname}
          onBack={back(11)}
          onContinue={continueToApp}
          continuing={continuing}
          {...common}
        />
      )}
      {step === 12 && !hasBlockingClinicalConditions(form.dietary_restrictions) && (
        <ThemeOnboardingStep
          key="s12"
          onNext={() => goToStep(13)}
          onBack={back(11)}
          {...common}
        />
      )}
      {step === 13 && !hasBlockingClinicalConditions(form.dietary_restrictions) && (
        <PlansScreen
          key="s13"
          initialTier={tier}
          onAccept={async (chosenTier, cycle) => {
            setTier(chosenTier);
            await finish(chosenTier, cycle);
          }}
          onBack={back(12)}
          {...common}
        />
      )}
    </AnimatePresence>
  );
}
