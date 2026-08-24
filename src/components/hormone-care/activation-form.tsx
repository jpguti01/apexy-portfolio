'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import {
  Activity,
  Brain,
  CalendarClock,
  Check,
  Dumbbell,
  RotateCw,
  ShieldCheck,
  TestTube2,
  Trophy,
  UserRound,
} from 'lucide-react';
import type { HormoneCareAction } from '@/lib/hormone-care/schemas';
import {
  HORMONE_PATHWAYS,
  SPORTS_CONTEXTS,
  type FertilityGoal,
  type HormoneCareProfile,
  type HormonePathway,
  type SportsContext,
} from '@/lib/hormone-care/types';
import { ApexyIconBadge } from '@/components/brand/apexy-icon-badge';
import { cn } from '@/lib/utils';

type Props = {
  adultEligible: boolean;
  submitting: boolean;
  onSubmit: (action: HormoneCareAction) => Promise<boolean>;
  initialProfile?: HormoneCareProfile;
  onCancel?: () => void;
};

const CONTROL_CLASS = 'rounded-input border border-[var(--color-border)] bg-[var(--material-control)] px-3 py-2.5 text-sm text-text-primary placeholder:text-text-muted/60 outline-none transition-colors focus:border-brand-primary';

const PATHWAY_ICON = {
  no_hormone_use: ShieldCheck,
  trt_prescribed: Activity,
  aas_harm_reduction: Dumbbell,
} as const;

const ACTIVATION_TEASER = [
  {
    icon: CalendarClock,
    title: 'Agenda inteligente',
    body: 'Controle de doses, datas e lembretes declarados.',
  },
  {
    icon: TestTube2,
    title: 'Histórico de exames',
    body: 'Curvas de testosterona, E2, hematócrito e lipídios.',
  },
  {
    icon: Brain,
    title: 'Biofeedback',
    body: 'Libido, humor, sono e colaterais em check-ins rápidos.',
  },
  {
    icon: RotateCw,
    title: 'Rotação de spots',
    body: 'Mapa visual para lembrar locais de aplicação.',
  },
] as const;

export function ActivationForm({ adultEligible, submitting, onSubmit, initialProfile, onCancel }: Props) {
  const t = useTranslations('hormone-care');
  const [pathway, setPathway] = useState<HormonePathway>(initialProfile?.pathway ?? 'no_hormone_use');
  const [medicalSupervision, setMedicalSupervision] = useState(initialProfile?.medical_supervision ?? false);
  const [prescriberName, setPrescriberName] = useState(initialProfile?.prescriber_name ?? '');
  const [indication, setIndication] = useState(initialProfile?.indication ?? '');
  const [startedOn, setStartedOn] = useState(initialProfile?.started_on ?? '');
  const [fertilityGoal, setFertilityGoal] = useState<FertilityGoal>(initialProfile?.fertility_goal ?? 'unsure');
  const [sportsContext, setSportsContext] = useState<SportsContext>(initialProfile?.sports_context ?? 'non_athlete');
  const [competitiveAthlete, setCompetitiveAthlete] = useState(initialProfile?.competitive_athlete ?? false);
  const [consentAccepted, setConsentAccepted] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!consentAccepted || !adultEligible) return;
    const tracksUse = pathway !== 'no_hormone_use';
    await onSubmit({
      action: 'upsert_profile',
      pathway,
      medicalSupervision: tracksUse ? medicalSupervision : false,
      prescriberName: tracksUse ? prescriberName : null,
      indication: tracksUse ? indication : null,
      startedOn: tracksUse ? startedOn || null : null,
      fertilityGoal: tracksUse ? fertilityGoal : 'unsure',
      sportsContext,
      competitiveAthlete,
      consentAccepted: true,
    });
  }

  const fertilityOptions: FertilityGoal[] = ['now', 'future', 'none', 'unsure'];

  return (
    <form onSubmit={submit} className="space-y-8">
      <section className="border-y border-[var(--color-hairline)] py-6">
        <div className="mb-5 flex items-start gap-3">
          <div className="apex-icon-tile h-10 w-10"><ShieldCheck size={19} className="text-brand-primary" /></div>
          <div>
            <h2 className="font-syne text-lg font-bold text-text-primary">
              {t(initialProfile ? 'activation.edit_title' : 'activation.title')}
            </h2>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-text-muted">{t('activation.body')}</p>
          </div>
        </div>

        {!adultEligible && (
          <div className="mb-5 rounded-md border border-brand-orange/30 bg-brand-orange/10 px-4 py-3 text-sm text-brand-orange">
            {t('errors.adult_only')}
          </div>
        )}

        <fieldset disabled={!adultEligible || submitting}>
          <legend className="mb-3 text-xs font-semibold uppercase text-text-muted">{t('activation.pathway_label')}</legend>
          <div className="grid gap-3 md:grid-cols-3">
            {HORMONE_PATHWAYS.map((option) => {
              const selected = pathway === option;
              const Icon = PATHWAY_ICON[option];
              return (
                <button
                  key={option}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => {
                    setPathway(option);
                    if (option === 'no_hormone_use') setMedicalSupervision(false);
                  }}
                  className={cn(
                    'relative min-h-[116px] rounded-card border p-4 text-left transition-colors',
                    selected
                      ? 'border-brand-primary bg-brand-primary/8'
                      : 'border-[var(--color-border)] bg-surface hover:border-text-muted/40',
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <Icon size={19} className={selected ? 'text-brand-primary' : 'text-text-muted'} />
                    {selected && <Check size={17} className="text-brand-primary" />}
                  </div>
                  <p className="mt-4 font-syne text-sm font-bold text-text-primary">
                    {t(`activation.${option}_title`)}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-text-muted">
                    {t(`activation.${option}_desc`)}
                  </p>
                </button>
              );
            })}
          </div>
        </fieldset>
      </section>

      <section className="space-y-4">
        <div>
          <h3 className="flex items-center gap-2 text-xs font-semibold uppercase text-text-muted">
            <Trophy size={15} />{t('activation.sports_context_label')}
          </h3>
          <p className="mt-1 text-xs text-text-muted">{t('activation.sports_context_desc')}</p>
        </div>
        <fieldset disabled={!adultEligible || submitting}>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
            {SPORTS_CONTEXTS.map((option) => (
              <button
                key={option}
                type="button"
                role="radio"
                aria-checked={sportsContext === option}
                onClick={() => setSportsContext(option)}
                className={cn(
                  'flex min-h-12 items-center gap-2 rounded-input border px-3 text-left text-xs font-semibold transition-colors',
                  sportsContext === option
                    ? 'border-brand-primary bg-brand-primary/8 text-text-primary'
                    : 'border-[var(--color-border)] bg-[var(--material-control)] text-text-muted',
                )}
              >
                <UserRound size={15} className={sportsContext === option ? 'text-brand-primary' : undefined} />
                {t(`activation.sports_${option}`)}
              </button>
            ))}
          </div>
        </fieldset>
      </section>

      {pathway === 'no_hormone_use' ? (
        <section className="border-y border-brand-primary/25 bg-brand-primary/5 py-5">
          <p className="flex items-center gap-2 font-syne text-sm font-bold text-text-primary">
            <ShieldCheck size={18} className="text-brand-primary" />{t('activation.no_use_notice_title')}
          </p>
          <p className="mt-2 max-w-3xl text-xs leading-relaxed text-text-muted">{t('activation.no_use_notice_body')}</p>
        </section>
      ) : <>
      <section className="grid gap-5 md:grid-cols-2">
        <label className="flex items-center gap-3 md:col-span-2">
          <input
            type="checkbox"
            checked={medicalSupervision}
            onChange={(event) => setMedicalSupervision(event.target.checked)}
            className="h-4 w-4 accent-[var(--color-primary)]"
            disabled={!adultEligible || submitting}
          />
          <span className="text-sm font-medium text-text-primary">{t('activation.supervision')}</span>
        </label>

        <label className="space-y-2">
          <span className="text-xs font-semibold text-text-muted">{t('activation.prescriber')}</span>
          <input
            value={prescriberName}
            onChange={(event) => setPrescriberName(event.target.value)}
            placeholder={t('activation.prescriber_placeholder')}
            className={`${CONTROL_CLASS} w-full`}
            maxLength={120}
            disabled={!adultEligible || submitting}
          />
        </label>
        <label className="space-y-2">
          <span className="text-xs font-semibold text-text-muted">{t('activation.started_on')}</span>
          <input
            type="date"
            value={startedOn}
            onChange={(event) => setStartedOn(event.target.value)}
            className={`${CONTROL_CLASS} w-full`}
            disabled={!adultEligible || submitting}
          />
        </label>
        <label className="space-y-2 md:col-span-2">
          <span className="text-xs font-semibold text-text-muted">{t('activation.indication')}</span>
          <textarea
            value={indication}
            onChange={(event) => setIndication(event.target.value)}
            placeholder={t('activation.indication_placeholder')}
            className={`${CONTROL_CLASS} min-h-[88px] w-full resize-y py-3`}
            maxLength={300}
            disabled={!adultEligible || submitting}
          />
        </label>
      </section>

      <section className="space-y-4 border-y border-[var(--color-hairline)] py-6">
        <fieldset disabled={!adultEligible || submitting}>
          <legend className="mb-3 text-xs font-semibold text-text-muted">{t('activation.fertility_label')}</legend>
          <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
            {fertilityOptions.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setFertilityGoal(option)}
                className={cn(
                  'min-h-10 rounded-input border px-3 text-xs font-semibold transition-colors',
                  fertilityGoal === option
                    ? 'border-brand-primary bg-brand-primary text-on-primary'
                    : 'border-[var(--color-border)] bg-[var(--material-control)] text-text-muted',
                )}
              >
                {t(`activation.fertility_${option}`)}
              </button>
            ))}
          </div>
        </fieldset>
        <label className="flex items-center gap-3">
          <input
            type="checkbox"
            checked={competitiveAthlete}
            onChange={(event) => setCompetitiveAthlete(event.target.checked)}
            className="h-4 w-4 accent-[var(--color-primary)]"
            disabled={!adultEligible || submitting}
          />
          <span className="text-sm text-text-primary">{t('activation.athlete')}</span>
        </label>
      </section>
      </>}

      <section className="rounded-card border border-brand-primary/25 bg-brand-primary/5 p-4">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brand-primary">
          Ao ativar, você terá acesso a:
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {ACTIVATION_TEASER.map((item) => {
            const Icon = item.icon;
            return (
              <article key={item.title} className="relative isolate overflow-hidden rounded-input theme-subpanel-strong p-3">
                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-0 -z-10 opacity-70"
                  style={{ background: 'radial-gradient(circle at 20% 0%, rgb(var(--color-primary-rgb) / 0.12), transparent 42%)' }}
                />
                <ApexyIconBadge icon={Icon} tone="lime" size="sm" />
                <h3 className="mt-3 font-syne text-sm font-bold text-text-primary">{item.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-text-muted">{item.body}</p>
              </article>
            );
          })}
        </div>
      </section>

      <label className="flex items-start gap-3 rounded-md border border-[var(--color-border)] bg-[var(--material-control)] p-4">
        <input
          type="checkbox"
          checked={consentAccepted}
          onChange={(event) => setConsentAccepted(event.target.checked)}
          className="mt-0.5 h-4 w-4 accent-[var(--color-primary)]"
          disabled={!adultEligible || submitting}
        />
        <span className="text-xs leading-relaxed text-text-muted">{t('activation.consent')}</span>
      </label>

      <div className="flex flex-col gap-2 sm:flex-row">
        <button
          type="submit"
          disabled={!adultEligible || !consentAccepted || submitting}
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-input bg-brand-primary px-5 text-sm font-bold text-on-primary disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
        >
          <ShieldCheck size={17} />
          {submitting ? t('common.saving') : t(initialProfile ? 'activation.update' : 'activation.activate')}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} disabled={submitting} className="min-h-11 rounded-input border border-[var(--color-border)] px-5 text-sm font-semibold text-text-muted">
            {t('common.cancel')}
          </button>
        )}
      </div>
    </form>
  );
}
