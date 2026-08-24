'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import {
  ArrowRight,
  CheckCircle2,
  Dumbbell,
  FileText,
  Film,
  Image as ImageIcon,
  Sparkles,
  Utensils,
  X,
  type LucideIcon,
} from 'lucide-react';
import {
  buildMarketplaceCreationHref,
  type MarketplacePublicationKind,
} from '@/lib/marketplace/presence-engine';

export interface MarketplaceTopicSuggestion {
  id: string;
  title: string;
  description: string;
  kind: MarketplacePublicationKind;
  source: string;
  angle: string;
}

interface Props {
  suggestions: MarketplaceTopicSuggestion[];
}

const FORMATS: Array<{
  kind: MarketplacePublicationKind;
  labelKey: string;
  descriptionKey: string;
  icon: LucideIcon;
}> = [
  { kind: 'article', labelKey: 'formats.article.label', descriptionKey: 'formats.article.description', icon: FileText },
  { kind: 'recipe', labelKey: 'formats.recipe.label', descriptionKey: 'formats.recipe.description', icon: Utensils },
  { kind: 'video', labelKey: 'formats.video.label', descriptionKey: 'formats.video.description', icon: Film },
  { kind: 'case', labelKey: 'formats.case.label', descriptionKey: 'formats.case.description', icon: ImageIcon },
  { kind: 'workout', labelKey: 'formats.workout.label', descriptionKey: 'formats.workout.description', icon: Dumbbell },
];

export function PublicationAssistant({ suggestions }: Props) {
  const t = useTranslations('doctor.marketplace.publication_assistant');
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [kind, setKind] = useState<MarketplacePublicationKind>('recipe');
  const [topic, setTopic] = useState('');
  const [angle, setAngle] = useState('');

  const selectedFormat = FORMATS.find((format) => format.kind === kind) ?? FORMATS[0];
  const selectedFormatLabel = t(selectedFormat.labelKey);
  const draftTitle = t(`drafts.${kind}.title`);
  const draftAngle = t(`drafts.${kind}.angle`);
  const targetHref = buildMarketplaceCreationHref(kind, {
    topic: topic.trim() || selectedFormatLabel,
    source: 'marketplace-assistant',
    angle: angle.trim() || draftAngle,
  });

  useEffect(() => {
    if (!open) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  const openWithSuggestion = (suggestion: MarketplaceTopicSuggestion) => {
    setKind(suggestion.kind);
    setTopic(suggestion.title);
    setAngle(suggestion.angle);
    setStep(1);
    setOpen(true);
  };

  const fillApexDraft = () => {
    setTopic((current) => current || draftTitle);
    setAngle(draftAngle);
    setStep(2);
  };

  const start = () => {
    setStep(0);
    setOpen(true);
  };

  const close = () => setOpen(false);

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={start}
          className="inline-flex items-center gap-2 rounded-full bg-brand-primary px-5 py-2.5 text-sm font-semibold text-bg-app transition-[transform,opacity] duration-200 ease-out hover:-translate-y-0.5 hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary/60"
        >
          <Sparkles size={16} />
          {t('create')}
        </button>
        <span className="text-xs text-text-muted">{t('helper')}</span>
      </div>

      {suggestions.length > 0 && (
        <div className="grid gap-2 md:grid-cols-3">
          {suggestions.map((suggestion) => (
            <button
              key={suggestion.id}
              type="button"
              onClick={() => openWithSuggestion(suggestion)}
              className="apex-card p-4 text-left transition-[transform,border-color,background-color] duration-200 ease-out hover:-translate-y-0.5 hover:border-brand-primary-soft-40"
            >
              <p className="text-[10px] uppercase tracking-[0.16em] text-brand-primary font-bold">{suggestion.source}</p>
              <h3 className="mt-2 text-sm font-semibold text-text-primary">{suggestion.title}</h3>
              <p className="mt-1 text-xs text-text-muted line-clamp-2">{suggestion.description}</p>
              <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-brand-primary">
                {t('create_in_2min')} <ArrowRight size={12} />
              </span>
            </button>
          ))}
        </div>
      )}

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-black/80 px-4 py-4 backdrop-blur-xl">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="publication-assistant-title"
            className="flex max-h-[calc(100dvh-2rem)] w-full max-w-3xl flex-col overflow-hidden rounded-[28px] border border-[var(--color-border)] bg-[var(--color-bg2)] p-5 shadow-[0_32px_120px_rgba(0,0,0,0.72)]"
            style={{
              background:
                'radial-gradient(circle at 18% 0%, rgb(var(--color-primary-rgb) / 0.10), transparent 34%), linear-gradient(180deg, var(--color-bg2), var(--color-bg))',
            }}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[10px] uppercase tracking-[0.18em] text-brand-primary font-bold">{t('badge')}</p>
                <h2 id="publication-assistant-title" className="font-syne text-2xl font-extrabold text-text-primary">
                  {t('title')}
                </h2>
              </div>
              <button
                type="button"
                onClick={close}
                aria-label={t('close')}
                className="grid size-9 place-items-center rounded-full border border-[var(--color-border)] text-text-muted transition-colors hover:text-text-primary"
              >
                <X size={16} />
              </button>
            </div>

            <div className="mt-5 grid grid-cols-3 gap-2">
              {['format', 'draft', 'editor'].map((key, idx) => (
                <div key={key} className="space-y-1">
                  <div className="h-1.5 overflow-hidden rounded-full bg-[var(--material-control)]">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        step >= idx ? 'w-full bg-brand-primary' : 'w-0 bg-brand-primary'
                      }`}
                    />
                  </div>
                  <p className={`text-[10px] ${step >= idx ? 'text-text-primary' : 'text-text-muted'}`}>{t(`steps.${key}`)}</p>
                </div>
              ))}
            </div>

            {step === 0 && (
              <div className="mt-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {FORMATS.map((format) => {
                  const Icon = format.icon;
                  const active = kind === format.kind;
                  return (
                    <button
                      key={format.kind}
                      type="button"
                      onClick={() => {
                        setKind(format.kind);
                        setStep(1);
                      }}
                      className={`rounded-2xl border p-4 text-left transition-[transform,border-color,background-color] duration-200 ease-out hover:-translate-y-0.5 ${
                        active
                          ? 'border-brand-primary bg-brand-primary-soft-10'
                          : 'border-[var(--color-border)] bg-[var(--material-control)]'
                      }`}
                    >
                      <Icon size={18} className={active ? 'text-brand-primary' : 'text-text-muted'} />
                      <p className="mt-3 text-sm font-semibold text-text-primary">{t(format.labelKey)}</p>
                      <p className="mt-1 text-xs text-text-muted">{t(format.descriptionKey)}</p>
                    </button>
                  );
                })}
              </div>
            )}

            {step >= 1 && (
              <div className="mt-5 space-y-4">
                <label className="block">
                  <span className="text-[10px] uppercase tracking-[0.16em] text-text-muted font-bold">{t('topic')}</span>
                  <input
                    value={topic}
                    onChange={(event) => setTopic(event.target.value)}
                    placeholder={draftTitle}
                    className="mt-2 w-full rounded-2xl border border-[var(--color-border)] bg-[var(--material-control)] px-4 py-3 text-sm text-text-primary outline-none transition-colors focus:border-brand-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-[10px] uppercase tracking-[0.16em] text-text-muted font-bold">{t('angle')}</span>
                  <textarea
                    value={angle}
                    onChange={(event) => setAngle(event.target.value)}
                    placeholder={draftAngle}
                    rows={4}
                    className="mt-2 w-full resize-none rounded-2xl border border-[var(--color-border)] bg-[var(--material-control)] px-4 py-3 text-sm text-text-primary outline-none transition-colors focus:border-brand-primary"
                  />
                </label>
                <div className="flex flex-wrap justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setStep(0)}
                    className="rounded-full border border-[var(--color-border)] px-4 py-2 text-sm text-text-muted transition-colors hover:text-text-primary"
                  >
                    {t('switch_format')}
                  </button>
                  <button
                    type="button"
                    onClick={fillApexDraft}
                    className="inline-flex items-center gap-2 rounded-full border border-brand-primary/50 px-4 py-2 text-sm font-semibold text-brand-primary transition-colors hover:bg-brand-primary-soft-10"
                  >
                    <Sparkles size={14} /> {t('generate_draft')}
                  </button>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="mt-5 rounded-2xl border border-brand-primary/30 bg-brand-primary-soft-10 p-4">
                <p className="inline-flex items-center gap-2 text-sm font-semibold text-text-primary">
                  <CheckCircle2 size={16} className="text-brand-primary" />
                  {t('draft_ready', { format: selectedFormatLabel.toLowerCase() })}
                </p>
                <p className="mt-1 text-xs text-text-muted">
                  {t('draft_ready_body')}
                </p>
              </div>
            )}

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => router.push(targetHref)}
                disabled={step < 1}
                className="inline-flex items-center gap-2 rounded-full bg-brand-primary px-5 py-2.5 text-sm font-semibold text-bg-app transition-opacity disabled:opacity-40"
              >
                {t('open_editor')} <ArrowRight size={15} />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
