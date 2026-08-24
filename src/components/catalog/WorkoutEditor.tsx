'use client';
import { useEffect, useState, type ReactNode } from 'react';
import { ExerciseListEditor, type Exercise } from './ExerciseListEditor';
import { useTranslations } from 'next-intl';

const MUSCLE_OPTIONS: { slug: string; label: string }[] = [
  { slug: 'peito', label: 'Peito' },
  { slug: 'costas', label: 'Costas' },
  { slug: 'ombro', label: 'Ombro' },
  { slug: 'perna', label: 'Perna' },
  { slug: 'core', label: 'Core' },
  { slug: 'braco', label: 'Braço' },
  { slug: 'triceps', label: 'Tríceps' },
  { slug: 'biceps', label: 'Bíceps' },
  { slug: 'gluteos', label: 'Glúteos' },
  { slug: 'cardio', label: 'Cardio' },
];

const AUDIENCE_TAGS: { slug: string; label: string }[] = [
  { slug: 'audience:hipertrofia', label: 'Hipertrofia' },
  { slug: 'audience:cutting', label: 'Cutting' },
  { slug: 'audience:gestantes', label: 'Gestantes' },
  { slug: 'audience:diabetes', label: 'Diabetes' },
  { slug: 'audience:idosos', label: 'Idosos' },
  { slug: 'audience:post_cirurgico', label: 'Pós-cirúrgico' },
];

const DRAFT_KEY = 'catalog_draft_workout_v1';

export interface WorkoutPayload {
  title: string;
  description: string;
  tags: string[];
  cover_media_url: string | null;
  duration_min: number;
  difficulty: 'iniciante' | 'intermediario' | 'avancado';
  muscle_groups: string[];
  exercises: Exercise[];
}

const EMPTY: WorkoutPayload = {
  title: '',
  description: '',
  tags: [],
  cover_media_url: null,
  duration_min: 0,
  difficulty: 'intermediario',
  muscle_groups: [],
  exercises: [{ name: '', sets: 3, reps: '10', rest_sec: 60 }],
};

interface Props {
  onSubmit: (p: WorkoutPayload) => Promise<void> | void;
  mode?: 'community' | 'professional';
  initial?: Partial<WorkoutPayload>;
  aiDraftSlot?: ReactNode;
}

export function WorkoutEditor({ onSubmit, mode, initial, aiDraftSlot }: Props) {
  const t = useTranslations('doctor.marketplace.catalog_workout_editor');
  const isProfessional = mode === 'professional';
  const muscleLabels: Record<string, string> = {
    peito: t('muscles.peito'),
    costas: t('muscles.costas'),
    ombro: t('muscles.ombro'),
    perna: t('muscles.perna'),
    core: t('muscles.core'),
    braco: t('muscles.braco'),
    triceps: t('muscles.triceps'),
    biceps: t('muscles.biceps'),
    gluteos: t('muscles.gluteos'),
    cardio: t('muscles.cardio'),
  };
  const audienceLabels: Record<string, string> = {
    'audience:hipertrofia': t('audience.hipertrofia'),
    'audience:cutting': t('audience.cutting'),
    'audience:gestantes': t('audience.gestantes'),
    'audience:diabetes': t('audience.diabetes'),
    'audience:idosos': t('audience.idosos'),
    'audience:post_cirurgico': t('audience.post_cirurgico'),
  };
  const [state, setState] = useState<WorkoutPayload>(() => {
    const seeded = initial ? { ...EMPTY, ...initial } : EMPTY;
    if (typeof window === 'undefined') return seeded;
    try {
      const raw = sessionStorage.getItem(DRAFT_KEY);
      if (raw) return { ...EMPTY, ...JSON.parse(raw), ...(initial ?? {}) };
    } catch {
      /* ignore */
    }
    return seeded;
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    try {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify(state));
    } catch {
      /* ignore */
    }
  }, [state]);

  const set = <K extends keyof WorkoutPayload>(k: K, v: WorkoutPayload[K]) =>
    setState((s) => ({ ...s, [k]: v }));

  const baseValid =
    state.title.trim().length >= 3 &&
    state.duration_min > 0 &&
    state.muscle_groups.length > 0 &&
    state.exercises.some((e) => e.name.trim().length > 0);

  const minDescriptionMet = !isProfessional || state.description.trim().length >= 50;
  const coverRequiredMet = !isProfessional || !!state.cover_media_url;
  const isValid = baseValid && minDescriptionMet && coverRequiredMet;

  const toggleMuscle = (slug: string) =>
    setState((s) => ({
      ...s,
      muscle_groups: s.muscle_groups.includes(slug)
        ? s.muscle_groups.filter((m) => m !== slug)
        : [...s.muscle_groups, slug],
    }));

  const toggleTag = (slug: string) =>
    setState((s) => ({
      ...s,
      tags: s.tags.includes(slug) ? s.tags.filter((t) => t !== slug) : [...s.tags, slug],
    }));

  const submit = async () => {
    if (!isValid || submitting) return;
    setSubmitting(true);
    try {
      await onSubmit({
        ...state,
        exercises: state.exercises.filter((e) => e.name.trim().length > 0),
      });
      try {
        sessionStorage.removeItem(DRAFT_KEY);
      } catch {
        /* ignore */
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      className="space-y-5 max-w-lg mx-auto p-5"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      {aiDraftSlot && <div className="flex justify-end">{aiDraftSlot}</div>}
      <input
        placeholder={t('placeholders.title')}
        value={state.title}
        onChange={(e) => set('title', e.target.value)}
        maxLength={80}
        className="w-full bg-app-bg2 border border-border-subtle rounded-card px-3 py-2.5 text-[15px] text-text-primary focus:border-brand-primary outline-none"
      />

      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="text-[11px] text-text-muted font-syne uppercase tracking-wider">
            {t('duration')}
          </span>
          <input
            type="number"
            inputMode="numeric"
            min={5}
            value={state.duration_min === 0 ? '' : state.duration_min}
            onChange={(e) => set('duration_min', Number(e.target.value) || 0)}
            className="mt-1 w-full bg-app-bg2 border border-border-subtle rounded-card px-3 py-2 text-[14px] text-text-primary focus:border-brand-primary outline-none"
          />
        </label>
        <label className="block">
          <span className="text-[11px] text-text-muted font-syne uppercase tracking-wider">
            {t('difficulty')}
          </span>
          <select
            value={state.difficulty}
            onChange={(e) => set('difficulty', e.target.value as WorkoutPayload['difficulty'])}
            className="mt-1 w-full bg-app-bg2 border border-border-subtle rounded-card px-3 py-2 text-[14px] text-text-primary focus:border-brand-primary outline-none"
          >
            <option value="iniciante">{t('difficulty_options.iniciante')}</option>
            <option value="intermediario">{t('difficulty_options.intermediario')}</option>
            <option value="avancado">{t('difficulty_options.avancado')}</option>
          </select>
        </label>
      </div>

      <textarea
        placeholder={t('placeholders.description')}
        value={state.description}
        onChange={(e) => set('description', e.target.value)}
        maxLength={280}
        rows={2}
        className="w-full bg-app-bg2 border border-border-subtle rounded-card px-3 py-2.5 text-[13.5px] text-text-primary focus:border-brand-primary outline-none resize-none"
      />

      <section>
        <h3 className="font-syne font-bold text-[13px] text-text-primary mb-2">
          {t('muscle_groups')} <span className="text-text-muted font-normal">{t('at_least_one')}</span>
        </h3>
        <div className="flex flex-wrap gap-1.5">
          {MUSCLE_OPTIONS.map((m) => {
            const on = state.muscle_groups.includes(m.slug);
            return (
              <button
                key={m.slug}
                type="button"
                onClick={() => toggleMuscle(m.slug)}
                className={`px-3 py-1.5 rounded-full text-[12px] font-syne font-semibold border transition-colors ${
                  on
                    ? 'bg-brand-primary text-on-primary border-brand-primary'
                    : 'bg-app-bg2 text-text-muted border-border-subtle hover:text-text-primary'
                }`}
              >
                {muscleLabels[m.slug]}
              </button>
            );
          })}
        </div>
      </section>

      <section>
        <h3 className="font-syne font-bold text-[13px] text-text-primary mb-2">{t('exercises')}</h3>
        <ExerciseListEditor
          value={state.exercises}
          onChange={(v) => set('exercises', v)}
          copy={{
            name_placeholder: t('exercise.name_placeholder'),
            remove: t('exercise.remove'),
            add: t('exercise.add'),
            labels: {
              sets: t('exercise.labels.sets'),
              reps: t('exercise.labels.reps'),
              rest: t('exercise.labels.rest'),
            },
          }}
        />
      </section>

      {isProfessional && (
        <fieldset className="mb-1">
          <legend className="text-[11px] uppercase tracking-wider text-text-muted font-syne mb-2">
            {t('audience_label')}
          </legend>
          <div className="flex flex-wrap gap-2">
            {AUDIENCE_TAGS.map((t) => {
              const selected = state.tags.includes(t.slug);
              return (
                <button
                  key={t.slug}
                  type="button"
                  onClick={() => toggleTag(t.slug)}
                  className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${
                    selected
                      ? 'bg-brand-primary-soft-15 border-brand-primary-soft-40 text-brand-primary'
                      : 'border-[var(--color-border)] text-text-muted hover:text-text-primary'
                  }`}
                >
                  {audienceLabels[t.slug]}
                </button>
              );
            })}
          </div>
        </fieldset>
      )}

      {isProfessional && state.description.trim().length < 50 && (
        <p className="text-xs text-amber-400 mb-2">
          {t('warnings.description')}
        </p>
      )}
      {isProfessional && !state.cover_media_url && (
        <p className="text-xs text-amber-400 mb-2">
          {t('warnings.cover')}
        </p>
      )}

      <button
        type="submit"
        disabled={!isValid || submitting}
        className="w-full bg-brand-primary text-on-primary font-syne font-bold py-3 rounded-card disabled:opacity-40 transition-opacity"
      >
        {submitting ? t('publishing') : t('publish')}
      </button>
    </form>
  );
}
