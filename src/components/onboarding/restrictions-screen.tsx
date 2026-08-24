'use client';

import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  BrainCircuit,
  Check,
  ChevronDown,
  LockKeyhole,
  Phone,
  Search,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { ScreenShell } from './screen-shell';
import { cn } from '@/lib/utils';
import {
  CATEGORY_LABELS,
  RESTRICTIONS,
  type Restriction,
  type RestrictionCategory,
} from '@/lib/onboarding/restrictions-catalog';
import {
  categoryForRestriction,
  clinicalAccuracy,
  requiredRestrictionValues,
  searchRestrictions,
  toggleRestriction,
  withRequiredRestrictions,
} from '@/lib/onboarding/restriction-logic';

function formatPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 2) return digits;
  if (digits.length <= 7) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

interface Props {
  initialRestrictions: string[];
  initialPhone: string;
  initialWhatsAppOptIn: boolean;
  onNext: (data: { dietary_restrictions: string[]; phone: string; starter_plan_whatsapp_opt_in: boolean }) => void;
  onBack: () => void;
  stepIndex: number;
  totalSteps: number;
}

const QUICK_OPTIONS = ['diabetes_tipo_2', 'sem_gluten', 'lesao_joelho', 'hipertensao'];
const PRIMARY_CATEGORIES: RestrictionCategory[] = ['alimentacao', 'alergias'];
const CLINICAL_CATEGORIES: RestrictionCategory[] = [
  'metabolica',
  'musculoesqueletica',
  'mental_neurologica',
  'gastrointestinal',
  'outras',
  'preferencias',
];

const CATEGORY_TONES: Record<RestrictionCategory, string> = {
  alimentacao: 'border-brand-primary/70 bg-brand-primary/10 text-brand-primary',
  alergias: 'border-amber-400/70 bg-amber-400/10 text-amber-200',
  metabolica: 'border-sky-400/70 bg-sky-400/10 text-sky-200',
  musculoesqueletica: 'border-sky-400/70 bg-sky-400/10 text-sky-200',
  mental_neurologica: 'border-sky-400/70 bg-sky-400/10 text-sky-200',
  gastrointestinal: 'border-sky-400/70 bg-sky-400/10 text-sky-200',
  outras: 'border-sky-400/70 bg-sky-400/10 text-sky-200',
  preferencias: 'border-brand-primary/70 bg-brand-primary/10 text-brand-primary',
};

function itemsForCategory(category: RestrictionCategory): Restriction[] {
  return RESTRICTIONS.filter((restriction) => categoryForRestriction(restriction) === category);
}

export function RestrictionsScreen({
  initialRestrictions,
  initialPhone,
  initialWhatsAppOptIn,
  onNext,
  onBack,
  stepIndex,
  totalSteps,
}: Props) {
  const t = useTranslations('onboarding');
  const [selected, setSelected] = useState<Set<string>>(
    () => withRequiredRestrictions(new Set(initialRestrictions.length === 0 ? ['nenhuma'] : initialRestrictions))
  );
  const [phone, setPhone] = useState(initialPhone);
  const [whatsAppOptIn, setWhatsAppOptIn] = useState(initialWhatsAppOptIn);
  const [query, setQuery] = useState('');
  const [openCategories, setOpenCategories] = useState<Set<RestrictionCategory>>(
    () => new Set(['metabolica'])
  );

  const required = requiredRestrictionValues(selected);
  const validPhone = phone.replace(/\D/g, '').length >= 10;
  const accuracy = clinicalAccuracy(selected, validPhone);
  const searchResults = useMemo(() => searchRestrictions(query), [query]);
  const selectedItems = useMemo(
    () => RESTRICTIONS.filter((item) => item.value !== 'nenhuma' && selected.has(item.value)),
    [selected]
  );

  function select(value: string) {
    setSelected((current) => toggleRestriction(current, value));
  }

  function toggleCategory(category: RestrictionCategory) {
    setOpenCategories((current) => {
      const next = new Set(current);
      if (next.has(category)) next.delete(category);
      else next.add(category);
      return next;
    });
  }

  function handleNext() {
    onNext({
      dietary_restrictions: Array.from(selected).filter((value) => value !== 'nenhuma'),
      phone,
      starter_plan_whatsapp_opt_in: validPhone && whatsAppOptIn,
    });
  }

  function renderChip(restriction: Restriction, inferred = false) {
    const active = selected.has(restriction.value);
    const locked = required.has(restriction.value);
    const category = categoryForRestriction(restriction);
    return (
      <motion.button
        layout
        key={restriction.value}
        type="button"
        onClick={() => select(restriction.value)}
        whileHover={{ y: -2 }}
        whileTap={{ scale: 0.98 }}
        aria-pressed={active}
        title={locked ? 'Obrigatório por condição médica' : undefined}
        className={cn(
          'inline-flex min-h-10 items-center gap-2 rounded-full border px-3.5 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary',
          active
            ? CATEGORY_TONES[category]
            : 'border-border-subtle bg-black/20 text-text-muted hover:border-white/25 hover:text-text-primary',
          inferred && 'border-dashed'
        )}
      >
        {active && (locked ? <LockKeyhole size={13} /> : <Check size={13} />)}
        {restriction.label}
      </motion.button>
    );
  }

  return (
    <ScreenShell
      title="Seu perfil de alta performance"
      subtitle="Conte o essencial. A IA cruza as informações e aplica as proteções automaticamente."
      onBack={onBack}
      stepIndex={stepIndex}
      totalSteps={totalSteps}
      size="wide"
    >
      <div className="mx-auto grid w-full max-w-6xl gap-5 pb-24 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:pb-0">
        <main className="min-w-0 space-y-4">
          <section className="relative rounded-cardLg border border-brand-primary/25 bg-brand-primary/[0.045] p-4">
            <div className="mb-3 flex items-center gap-2 text-brand-primary">
              <Sparkles size={16} />
              <span className="text-xs font-bold uppercase tracking-[0.12em]">Busca inteligente</span>
            </div>
            <label className="field-shell group bg-black/30">
              <Search size={18} className="text-text-muted group-focus-within:text-brand-primary" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t('restrictions.search_placeholder')}
                className="min-w-0 flex-1 bg-transparent text-sm text-text-primary outline-none placeholder:text-text-muted"
                role="combobox"
                aria-expanded={searchResults.length > 0}
                aria-controls="restriction-search-results"
              />
              {query && (
                <button type="button" onClick={() => setQuery('')} aria-label="Limpar busca" className="text-text-muted hover:text-text-primary">
                  <X size={16} />
                </button>
              )}
            </label>

            <AnimatePresence>
              {searchResults.length > 0 && (
                <motion.div
                  id="restriction-search-results"
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  className="absolute inset-x-4 top-[104px] z-20 overflow-hidden rounded-card border border-border-subtle bg-app-bg2 shadow-2xl"
                >
                  {searchResults.map((restriction) => (
                    <button
                      key={restriction.value}
                      type="button"
                      onClick={() => {
                        select(restriction.value);
                        setQuery('');
                      }}
                      className="flex w-full items-center justify-between border-b border-border-subtle px-4 py-3 text-left last:border-0 hover:bg-white/[0.04]"
                    >
                      <span>
                        <span className="block text-sm font-semibold text-text-primary">{restriction.label}</span>
                        <span className="mt-0.5 block text-xs text-text-muted">{CATEGORY_LABELS[categoryForRestriction(restriction)]}</span>
                      </span>
                      {selected.has(restriction.value) && <Check size={16} className="text-brand-primary" />}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>

            <div className="mt-3 flex flex-wrap gap-2">
              {QUICK_OPTIONS.map((value) => {
                const restriction = RESTRICTIONS.find((item) => item.value === value);
                return restriction ? renderChip(restriction, true) : null;
              })}
            </div>
          </section>

          {PRIMARY_CATEGORIES.map((category) => (
            <section key={category} className="rounded-cardLg border border-border-subtle bg-app-bg2/60 p-4">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-bold text-text-primary">{CATEGORY_LABELS[category]}</h2>
                <span className="text-xs text-text-muted">
                  {itemsForCategory(category).filter((item) => item.value !== 'nenhuma' && selected.has(item.value)).length} selecionados
                </span>
              </div>
              <div className="flex flex-wrap gap-2">{itemsForCategory(category).map((item) => renderChip(item))}</div>
            </section>
          ))}

          <section className="overflow-hidden rounded-cardLg border border-border-subtle bg-app-bg2/60">
            <div className="flex items-center gap-3 border-b border-border-subtle px-4 py-4">
              <Activity size={18} className="text-sky-300" />
              <div>
                <h2 className="text-sm font-bold text-text-primary">Saúde, condições e lesões</h2>
                <p className="mt-0.5 text-xs text-text-muted">Abra apenas as categorias que fazem sentido para você.</p>
              </div>
            </div>
            {CLINICAL_CATEGORIES.map((category) => {
              const open = openCategories.has(category);
              const items = itemsForCategory(category);
              const count = items.filter((item) => selected.has(item.value)).length;
              return (
                <div key={category} className="border-b border-border-subtle last:border-0">
                  <button
                    type="button"
                    onClick={() => toggleCategory(category)}
                    className="flex min-h-14 w-full items-center justify-between px-4 text-left hover:bg-white/[0.025]"
                    aria-expanded={open}
                  >
                    <span className="flex items-center gap-2 text-sm font-semibold text-text-primary">
                      {CATEGORY_LABELS[category]}
                      {count > 0 && <span className="rounded-full bg-sky-400/15 px-2 py-0.5 text-xs text-sky-200">{count}</span>}
                    </span>
                    <ChevronDown size={17} className={cn('text-text-muted transition-transform', open && 'rotate-180')} />
                  </button>
                  <AnimatePresence initial={false}>
                    {open && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden"
                      >
                        <div className="flex flex-wrap gap-2 px-4 pb-4">{items.map((item) => renderChip(item))}</div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </section>
        </main>

        <aside className="overflow-hidden rounded-cardLg border border-brand-primary/20 bg-app-bg2/90 lg:sticky lg:top-6">
          <div className="border-b border-border-subtle p-4">
            <div className="flex items-center gap-2">
              <BrainCircuit size={18} className="text-brand-primary" />
              <p className="text-sm font-bold text-text-primary">IA Clinical Engine</p>
              <span className="ml-auto flex items-center gap-1 text-[10px] font-bold uppercase text-brand-primary">
                <span className="h-1.5 w-1.5 rounded-full bg-brand-primary shadow-[0_0_10px_rgba(212,245,106,.8)]" />
                Ativo
              </span>
            </div>
            <div className="mt-4 flex items-end justify-between">
              <div>
                <span className="text-3xl font-bold text-text-primary numeric">{accuracy}%</span>
                <p className="text-xs text-text-muted">precisão do perfil</p>
              </div>
              <ShieldCheck size={27} className={accuracy >= 90 ? 'text-brand-primary' : accuracy >= 50 ? 'text-amber-300' : 'text-orange-400'} />
            </div>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
              <motion.div
                animate={{ width: `${accuracy}%` }}
                className={cn('h-full rounded-full', accuracy >= 90 ? 'bg-brand-primary' : accuracy >= 50 ? 'bg-amber-300' : 'bg-orange-400')}
              />
            </div>
          </div>

          <div className="max-h-[310px] overflow-y-auto p-4">
            {selectedItems.length === 0 ? (
              <p className="py-6 text-center text-sm text-text-muted">Selecione itens para construir seu mapa clínico.</p>
            ) : (
              <motion.div layout className="space-y-2">
                <AnimatePresence initial={false}>
                  {selectedItems.map((item) => {
                    const locked = required.has(item.value);
                    return (
                      <motion.div
                        layout
                        key={item.value}
                        initial={{ opacity: 0, x: -16 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 16 }}
                        className={cn('flex items-center gap-2 rounded-card border px-3 py-2', CATEGORY_TONES[categoryForRestriction(item)])}
                      >
                        <span className="min-w-0 flex-1 truncate text-xs font-semibold">{item.label}</span>
                        {locked ? (
                          <LockKeyhole size={13} aria-label="Obrigatório por condição médica" />
                        ) : (
                          <button type="button" onClick={() => select(item.value)} aria-label={`Remover ${item.label}`}><X size={14} /></button>
                        )}
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </motion.div>
            )}
            {required.has('sem_gluten') && (
              <p className="mt-3 flex items-center gap-2 text-xs leading-relaxed text-amber-200">
                <LockKeyhole size={13} className="shrink-0" />
                Sem glúten obrigatório por condição médica.
              </p>
            )}
          </div>

          <div className="space-y-3 border-t border-border-subtle p-4">
            <label className="label-eyebrow block">{t('restrictions.phone_label')}</label>
            <label className="field-shell group">
              <Phone size={17} className="text-text-muted group-focus-within:text-brand-primary" />
              <input
                type="tel"
                inputMode="numeric"
                placeholder={t('restrictions.phone_placeholder')}
                value={phone}
                onChange={(event) => setPhone(formatPhone(event.target.value))}
                className="min-w-0 flex-1 bg-transparent text-sm text-text-primary outline-none placeholder:text-text-muted numeric"
              />
            </label>
            <label className="flex cursor-pointer items-start gap-3 rounded-card border border-border-subtle bg-black/20 p-3">
              <input
                type="checkbox"
                checked={whatsAppOptIn}
                onChange={(event) => setWhatsAppOptIn(event.target.checked)}
                className="mt-0.5 h-4 w-4 accent-brand-primary"
              />
              <span className="text-xs leading-relaxed text-text-muted">
                <strong className="block text-sm text-text-primary">{t('restrictions.whatsapp_opt_in')}</strong>
                Ativado assim que um telefone válido for informado.
              </span>
            </label>
            <button type="button" onClick={handleNext} className="btn-primary min-h-12">
              <Sparkles size={17} />
              Gerar plano de alta performance
            </button>
          </div>
        </aside>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border-subtle bg-app-bg/95 p-3 backdrop-blur lg:hidden">
        <button type="button" onClick={handleNext} className="btn-primary">
          <Sparkles size={17} />
          Gerar plano de alta performance
        </button>
      </div>
    </ScreenShell>
  );
}
