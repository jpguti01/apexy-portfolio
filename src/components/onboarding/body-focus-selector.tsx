'use client';

import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Check,
  ChevronDown,
  Dumbbell,
  RotateCcw,
  Sparkles,
  Target,
  X,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { BodyAnatomyFigure } from './body-anatomy-figure';
import { cn } from '@/lib/utils';
import {
  BODY_FOCUS_REGIONS,
  FOCUS_PRESETS,
  bodyFocusInsight,
  matchingPreset,
  normalizeBodyFocusRegions,
  safeModeRegions,
  type BodyFocusRegion,
  type FocusPriorities,
  type FocusPriority,
} from '@/lib/onboarding/body-focus';

export type Region = BodyFocusRegion;
export type { FocusPriorities, FocusPriority };

interface Props {
  value: Region[];
  priorities?: FocusPriorities;
  safetyRestrictions?: string[];
  onChange: (regions: Region[], priorities: FocusPriorities) => void;
  onContinue?: () => void;
}

const PRIORITY_LABELS: Record<FocusPriority, string> = {
  primary: 'Principal',
  secondary: 'Secundário',
};

function cleanPriorities(regions: Region[], priorities: FocusPriorities): FocusPriorities {
  const selected = new Set(normalizeBodyFocusRegions(regions));
  return Object.fromEntries(
    Object.entries(priorities).filter(([region]) => selected.has(region as Region)),
  ) as FocusPriorities;
}

export function BodyFocusSelector({
  value,
  priorities = {},
  safetyRestrictions = [],
  onChange,
  onContinue,
}: Props) {
  const t = useTranslations('onboarding');
  const [view, setView] = useState<'front' | 'back'>('front');
  const [lastSelected, setLastSelected] = useState<Region | null>(null);
  const [mobilePanelOpen, setMobilePanelOpen] = useState(true);
  const selected = normalizeBodyFocusRegions(value);
  const selectedSet = new Set(selected);
  const safeRegions = useMemo(() => safeModeRegions(safetyRestrictions), [safetyRestrictions]);
  const labelFor = (region: Region) => t(`body_regions.${region}`);
  const allSelected = selected.includes('corpo_todo')
    || BODY_FOCUS_REGIONS.every((region) => selected.includes(region));
  const activePreset = matchingPreset(selected);
  const visibleSelected = allSelected
    ? []
    : selected.filter((region) => region !== 'corpo_todo');
  const insight = bodyFocusInsight(selected, priorities);
  const estimatedMinutes = allSelected
    ? 55
    : Math.min(65, 30 + Math.max(1, visibleSelected.length) * 6);

  function emit(regions: Region[], nextPriorities: FocusPriorities) {
    onChange(regions, cleanPriorities(regions, nextPriorities));
  }

  function toggleRegion(region: Region) {
    if (selected.includes('corpo_todo')) {
      const regions = BODY_FOCUS_REGIONS.filter((item) => item !== region);
      emit(regions, { ...priorities, [region]: undefined });
      setLastSelected(region);
      return;
    }
    if (selected.includes(region)) {
      const regions = selected.filter((item) => item !== region);
      emit(regions, priorities);
      setLastSelected(null);
      return;
    }
    const regions = [...selected, region];
    emit(regions, {
      ...priorities,
      [region]: visibleSelected.length === 0 ? 'primary' : 'secondary',
    });
    setLastSelected(region);
  }

  function applyPreset(presetId: (typeof FOCUS_PRESETS)[number]['id']) {
    const preset = FOCUS_PRESETS.find((item) => item.id === presetId);
    if (!preset) return;
    if (activePreset === presetId) {
      emit([], {});
      setLastSelected(null);
      return;
    }
    emit([...preset.regions], { ...preset.priorities });
    setLastSelected(preset.regions.find((region) => region !== 'corpo_todo') ?? null);
  }

  function setPriority(region: Region, priority: FocusPriority) {
    emit(selected, { ...priorities, [region]: priority });
  }

  function renderSelectedContent(compact = false) {
    if (allSelected) {
      return (
        <div className="flex items-center justify-between rounded-card border border-brand-primary/35 bg-brand-primary/10 p-3">
          <span className="flex items-center gap-2 text-sm font-semibold text-text-primary">
            <Dumbbell size={16} className="text-brand-primary" />
            Corpo inteiro equilibrado
          </span>
          <button type="button" onClick={() => applyPreset('full_body')} aria-label="Limpar corpo inteiro" className="text-text-muted hover:text-text-primary">
            <X size={16} />
          </button>
        </div>
      );
    }

    if (visibleSelected.length === 0) {
      return (
        <div className="py-6 text-center">
          <Target size={24} className="mx-auto text-text-muted" />
          <p className="mt-2 text-sm text-text-muted">Toque no modelo ou escolha uma divisão rápida.</p>
        </div>
      );
    }

    return (
      <motion.div layout className="space-y-2">
        <AnimatePresence initial={false}>
          {visibleSelected.map((region) => {
            const safe = safeRegions.has(region);
            const priority = priorities[region] ?? 'secondary';
            return (
              <motion.div
                layout
                key={region}
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 12 }}
                className="rounded-card border border-border-subtle bg-black/20 p-3"
              >
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-brand-primary shadow-[0_0_12px_rgba(212,245,106,.7)]" />
                  <span className="min-w-0 flex-1 truncate text-sm font-bold text-text-primary">{labelFor(region)}</span>
                  <button type="button" onClick={() => toggleRegion(region)} aria-label={t('body_selector.remove_aria', { region: labelFor(region) })} className="text-text-muted hover:text-text-primary">
                    <X size={15} />
                  </button>
                </div>
                {safe ? (
                  <div className="mt-2 flex items-center gap-2 rounded-md bg-amber-400/10 px-2 py-1.5 text-xs font-semibold text-amber-200">
                    <AlertTriangle size={13} />
                    Modo seguro · carga leve
                  </div>
                ) : (
                  <div className={cn('mt-2 grid grid-cols-2 gap-1 rounded-md bg-white/[0.035] p-1', compact && 'text-[11px]')}>
                    {(['primary', 'secondary'] as const).map((option) => (
                      <button
                        key={option}
                        type="button"
                        onClick={() => setPriority(region, option)}
                        className={cn(
                          'min-h-8 rounded px-2 text-xs font-semibold transition-colors',
                          priority === option
                            ? 'bg-brand-primary text-on-primary'
                            : 'text-text-muted hover:text-text-primary',
                        )}
                      >
                        {PRIORITY_LABELS[option]}
                      </button>
                    ))}
                  </div>
                )}
              </motion.div>
            );
          })}
        </AnimatePresence>
      </motion.div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-6xl">
      <div className="mb-4 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
        {FOCUS_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() => applyPreset(preset.id)}
            aria-pressed={activePreset === preset.id}
            aria-label={preset.id === 'full_body' ? labelFor('corpo_todo') : preset.label}
            className={cn(
              'inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-all',
              activePreset === preset.id
                ? 'border-brand-primary bg-brand-primary text-on-primary shadow-[0_0_20px_rgba(212,245,106,.24)]'
                : 'border-border-subtle bg-black/20 text-text-muted hover:-translate-y-0.5 hover:border-white/25 hover:text-text-primary',
            )}
          >
            {preset.id === 'full_body' ? <Activity size={15} /> : <Dumbbell size={15} />}
            {preset.label}
          </button>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.55fr)_minmax(310px,.75fr)] lg:items-start">
        <section className="relative overflow-hidden rounded-cardLg border border-border-subtle bg-app-bg2/70 p-3 shadow-[0_24px_80px_rgba(0,0,0,0.34)]">
          <div className="relative z-20 mx-auto flex w-fit items-center gap-1 rounded-full border border-border-subtle bg-black/40 p-1 backdrop-blur">
            {(['front', 'back'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setView(mode)}
                className={cn(
                  'inline-flex min-w-28 items-center justify-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-all',
                  view === mode
                    ? 'bg-brand-primary text-on-primary shadow-[0_0_22px_rgba(212,245,106,0.28)]'
                    : 'text-text-muted hover:text-text-primary',
                )}
              >
                {mode === 'front' ? <Target size={15} /> : <RotateCcw size={15} />}
                {mode === 'front' ? t('body_selector.front') : t('body_selector.back')}
              </button>
            ))}
          </div>

          <div className="relative z-10 mx-auto mt-2 w-full">
            <BodyAnatomyFigure
              view={view}
              selected={selected}
              warningRegions={safeRegions}
              onToggle={toggleRegion}
              labelFor={labelFor}
            />
          </div>

          <AnimatePresence>
            {lastSelected && selectedSet.has(lastSelected) && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 8 }}
                className="absolute bottom-4 left-1/2 z-20 w-[calc(100%_-_32px)] max-w-sm -translate-x-1/2 rounded-card border border-brand-primary/30 bg-app-bg/90 p-3 shadow-2xl backdrop-blur"
              >
                <div className="flex items-start gap-3">
                  {safeRegions.has(lastSelected)
                    ? <AlertTriangle size={17} className="mt-0.5 shrink-0 text-amber-300" />
                    : <Check size={17} className="mt-0.5 shrink-0 text-brand-primary" />}
                  <p className="min-w-0 flex-1 text-sm text-text-primary">
                    <strong>{labelFor(lastSelected)} selecionado.</strong>{' '}
                    {safeRegions.has(lastSelected)
                      ? 'A IA aplicará carga leve e movimentos protegidos.'
                      : 'Ajuste a prioridade no painel de foco.'}
                  </p>
                  <button type="button" onClick={() => setLastSelected(null)} aria-label="Fechar feedback" className="ml-auto shrink-0 text-text-muted">
                    <X size={15} />
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        <aside className="hidden overflow-hidden rounded-cardLg border border-brand-primary/20 bg-app-bg2/90 lg:sticky lg:top-6 lg:block">
          <div className="flex items-center border-b border-border-subtle p-4">
            <Target size={17} className="mr-2 text-brand-primary" />
            <h2 className="text-sm font-bold text-text-primary">Músculos selecionados</h2>
            <span className="ml-auto rounded-full bg-brand-primary/10 px-2 py-1 text-xs font-bold text-brand-primary">
              {allSelected ? BODY_FOCUS_REGIONS.length : visibleSelected.length}
            </span>
          </div>
          <div className="max-h-[390px] overflow-y-auto p-4">{renderSelectedContent()}</div>
          <div className="border-t border-border-subtle p-4">
            <div className="mb-4 rounded-card border border-brand-primary/15 bg-brand-primary/[0.055] p-3">
              <div className="flex items-center gap-2 text-brand-primary">
                <Sparkles size={15} />
                <span className="text-xs font-bold uppercase">Insight Apexy</span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-text-muted">{insight}</p>
              <p className="mt-2 text-xs font-semibold text-text-primary">Duração estimada: {estimatedMinutes} min</p>
            </div>
            <button type="button" onClick={onContinue} disabled={selected.length === 0} className="btn-primary inline-flex min-h-12 items-center justify-center gap-2">
              Continuar para ajustes
              <ArrowRight size={17} />
            </button>
          </div>
        </aside>
      </div>

      <div className="sticky bottom-0 z-30 mt-4 overflow-hidden rounded-t-cardLg border border-border-subtle bg-app-bg/95 shadow-[0_-18px_48px_rgba(0,0,0,.48)] backdrop-blur lg:hidden">
        <button
          type="button"
          onClick={() => setMobilePanelOpen((open) => !open)}
          className="flex min-h-14 w-full items-center px-4 text-left"
          aria-expanded={mobilePanelOpen}
        >
          <Target size={17} className="mr-2 text-brand-primary" />
          <span className="font-bold text-text-primary">
            {allSelected ? 'Corpo inteiro' : `${visibleSelected.length} músculos`}
          </span>
          <ChevronDown size={17} className={cn('ml-auto text-text-muted transition-transform', mobilePanelOpen && 'rotate-180')} />
        </button>
        <AnimatePresence initial={false}>
          {mobilePanelOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="max-h-[38vh] overflow-y-auto border-t border-border-subtle p-3">
                {renderSelectedContent(true)}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        <div className="border-t border-border-subtle p-3">
          <button type="button" onClick={onContinue} disabled={selected.length === 0} className="btn-primary inline-flex items-center justify-center gap-2">
            Continuar para ajustes
            <ArrowRight size={17} />
          </button>
        </div>
      </div>
    </div>
  );
}
