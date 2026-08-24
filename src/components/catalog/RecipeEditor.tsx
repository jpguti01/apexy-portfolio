'use client';
import { useEffect, useState, type ReactNode } from 'react';
import { IngredientListEditor, type Ingredient } from './IngredientListEditor';
import { useTranslations } from 'next-intl';

const MEAL_OPTIONS: { slug: RecipeMealType; label: string }[] = [
  { slug: 'cafe', label: 'Café' },
  { slug: 'almoco', label: 'Almoço' },
  { slug: 'jantar', label: 'Jantar' },
  { slug: 'lanche', label: 'Lanche' },
  { slug: 'pre_treino', label: 'Pré-treino' },
  { slug: 'pos_treino', label: 'Pós-treino' },
  { slug: 'sobremesa', label: 'Sobremesa' },
  { slug: 'shake', label: 'Shake' },
];

const AUDIENCE_TAGS: { slug: string; label: string }[] = [
  { slug: 'audience:hipertrofia', label: 'Hipertrofia' },
  { slug: 'audience:cutting', label: 'Cutting' },
  { slug: 'audience:gestantes', label: 'Gestantes' },
  { slug: 'audience:diabetes', label: 'Diabetes' },
  { slug: 'audience:idosos', label: 'Idosos' },
  { slug: 'audience:post_cirurgico', label: 'Pós-cirúrgico' },
];

const DRAFT_KEY = 'catalog_draft_recipe_v1';

export type RecipeMealType =
  | 'cafe'
  | 'almoco'
  | 'jantar'
  | 'lanche'
  | 'pre_treino'
  | 'pos_treino'
  | 'sobremesa'
  | 'shake';

export interface RecipePayload {
  title: string;
  description: string;
  tags: string[];
  cover_media_url: string | null;
  ingredients: Ingredient[];
  steps: string[];
  kcal: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  prep_minutes: number | null;
  meal_type: RecipeMealType | null;
}

const EMPTY: RecipePayload = {
  title: '',
  description: '',
  tags: [],
  cover_media_url: null,
  ingredients: [{ text: '' }],
  steps: [''],
  kcal: 0,
  protein_g: 0,
  carbs_g: 0,
  fat_g: 0,
  prep_minutes: null,
  meal_type: null,
};

interface Props {
  onSubmit: (p: RecipePayload) => Promise<void> | void;
  mode?: 'community' | 'professional';
  initial?: Partial<RecipePayload>;
  aiDraftSlot?: ReactNode;
}

export function RecipeEditor({ onSubmit, mode, initial, aiDraftSlot }: Props) {
  const t = useTranslations('doctor.marketplace.catalog_recipe_editor');
  const isProfessional = mode === 'professional';
  const mealLabels: Record<RecipeMealType, string> = {
    cafe: t('meals.cafe'),
    almoco: t('meals.almoco'),
    jantar: t('meals.jantar'),
    lanche: t('meals.lanche'),
    pre_treino: t('meals.pre_treino'),
    pos_treino: t('meals.pos_treino'),
    sobremesa: t('meals.sobremesa'),
    shake: t('meals.shake'),
  };
  const audienceLabels: Record<string, string> = {
    'audience:hipertrofia': t('audience.hipertrofia'),
    'audience:cutting': t('audience.cutting'),
    'audience:gestantes': t('audience.gestantes'),
    'audience:diabetes': t('audience.diabetes'),
    'audience:idosos': t('audience.idosos'),
    'audience:post_cirurgico': t('audience.post_cirurgico'),
  };
  const [state, setState] = useState<RecipePayload>(() => {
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

  const set = <K extends keyof RecipePayload>(k: K, v: RecipePayload[K]) =>
    setState((s) => ({ ...s, [k]: v }));

  const toggleTag = (slug: string) =>
    setState((s) => ({
      ...s,
      tags: s.tags.includes(slug) ? s.tags.filter((t) => t !== slug) : [...s.tags, slug],
    }));

  const baseValid =
    state.title.trim().length >= 3 &&
    state.kcal > 0 &&
    state.protein_g >= 0 &&
    state.carbs_g >= 0 &&
    state.fat_g >= 0 &&
    state.meal_type !== null &&
    state.ingredients.some((i) => i.text.trim().length > 0);

  const minDescriptionMet = !isProfessional || state.description.trim().length >= 50;
  const coverRequiredMet = !isProfessional || !!state.cover_media_url;
  const isValid = baseValid && minDescriptionMet && coverRequiredMet;

  const submit = async () => {
    if (!isValid || submitting) return;
    setSubmitting(true);
    try {
      await onSubmit({
        ...state,
        ingredients: state.ingredients.filter((i) => i.text.trim().length > 0),
        steps: state.steps.filter((s) => s.trim().length > 0),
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
          {t('meal_type')} <span className="text-text-muted font-normal">{t('at_least_one')}</span>
        </h3>
        <div className="flex flex-wrap gap-1.5">
          {MEAL_OPTIONS.map((m) => {
            const on = state.meal_type === m.slug;
            return (
              <button
                key={m.slug}
                type="button"
                onClick={() => set('meal_type', on ? null : m.slug)}
                className={`px-3 py-1.5 rounded-full text-[12px] font-syne font-semibold border transition-colors ${
                  on
                    ? 'bg-brand-primary text-on-primary border-brand-primary'
                    : 'bg-app-bg2 text-text-muted border-border-subtle hover:text-text-primary'
                }`}
              >
                {mealLabels[m.slug]}
              </button>
            );
          })}
        </div>
      </section>

      <section>
        <h3 className="font-syne font-bold text-[13px] text-text-primary mb-2">
          {t('macros')}
        </h3>
        <div className="grid grid-cols-2 gap-3">
          <LabeledNumber label="Kcal" value={state.kcal} onChange={(v) => set('kcal', v)} />
          <LabeledNumber
            label={t('labels.protein')}
            value={state.protein_g}
            onChange={(v) => set('protein_g', v)}
          />
          <LabeledNumber
            label={t('labels.carbs')}
            value={state.carbs_g}
            onChange={(v) => set('carbs_g', v)}
          />
          <LabeledNumber
            label={t('labels.fat')}
            value={state.fat_g}
            onChange={(v) => set('fat_g', v)}
          />
        </div>
      </section>

      <section>
        <h3 className="font-syne font-bold text-[13px] text-text-primary mb-2">{t('ingredients')}</h3>
        <IngredientListEditor
          value={state.ingredients}
          onChange={(v) => set('ingredients', v)}
          copy={{
            placeholder: t('ingredient.placeholder'),
            remove: t('ingredient.remove'),
            add: t('ingredient.add'),
          }}
        />
      </section>

      <section>
        <h3 className="font-syne font-bold text-[13px] text-text-primary mb-2">{t('steps')}</h3>
        <textarea
          placeholder={t('placeholders.steps')}
          value={state.steps.join('\n')}
          onChange={(e) => set('steps', e.target.value.split('\n'))}
          rows={5}
          className="w-full bg-app-bg2 border border-border-subtle rounded-card px-3 py-2.5 text-[13.5px] text-text-primary focus:border-brand-primary outline-none"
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

function LabeledNumber({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
}) {
  const id = `num-${label.toLowerCase().replace(/[^a-z]/g, '')}`;
  return (
    <label htmlFor={id} className="block">
      <span className="text-[11px] text-text-muted font-syne uppercase tracking-wider">
        {label}
      </span>
      <input
        id={id}
        type="number"
        inputMode="numeric"
        min={0}
        value={value === 0 ? '' : value}
        onChange={(e) => onChange(Number(e.target.value) || 0)}
        className="mt-1 w-full bg-app-bg2 border border-border-subtle rounded-card px-3 py-2 text-[14px] text-text-primary focus:border-brand-primary outline-none"
      />
    </label>
  );
}
