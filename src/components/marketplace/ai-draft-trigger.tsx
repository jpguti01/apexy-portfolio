'use client';
import { useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { AiDraftStreaming } from './ai-draft-streaming';

interface Props {
  kind: 'blog' | 'recipe' | 'workout';
  onApply: (text: string) => void;
}

type Phase = 'form' | 'streaming' | 'done' | 'error';

export function AiDraftTrigger({ kind, onApply }: Props) {
  const t = useTranslations('doctor.marketplace.ai_draft');
  const [open, setOpen] = useState(false);
  const [briefing, setBriefing] = useState('');
  const [phase, setPhase] = useState<Phase>('form');
  const [draft, setDraft] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const reset = () => {
    setPhase('form');
    setDraft('');
    setErrorMsg('');
  };

  const close = () => {
    setOpen(false);
    setBriefing('');
    reset();
  };

  const placeholder =
    kind === 'recipe'
      ? t('placeholders.recipe')
      : kind === 'workout'
      ? t('placeholders.workout')
      : t('placeholders.blog');

  const kindLabel =
    kind === 'blog' ? t('kinds.blog') : kind === 'recipe' ? t('kinds.recipe') : t('kinds.workout');

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-xs px-3 py-1.5 rounded-full border border-brand-primary-soft-40 text-brand-primary inline-flex items-center gap-1 hover:bg-brand-primary-soft-15 transition-colors"
      >
        <Sparkles size={12} /> {t('trigger')}
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end md:items-center justify-end"
          onClick={close}
        >
          <div
            className="apex-card w-full md:max-w-md md:mr-4 max-h-[90vh] overflow-y-auto p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold inline-flex items-center gap-2">
                <Sparkles size={16} /> Apex
              </h2>
              <button
                type="button"
                onClick={close}
                className="p-1 text-text-muted hover:text-text-primary"
                aria-label={t('close')}
              >
                <X size={18} />
              </button>
            </div>

            {phase === 'form' && (
              <>
                <p className="text-xs text-text-muted">
                  {t('briefing_label', { kind: kindLabel })}
                </p>
                <textarea
                  value={briefing}
                  onChange={(e) => setBriefing(e.target.value)}
                  rows={5}
                  placeholder={placeholder}
                  className="w-full text-xs bg-[var(--material-control)] border border-[var(--color-border)] rounded-lg p-3 text-text-primary placeholder:text-text-muted/60 focus:outline-none focus:border-brand-primary-soft-40"
                />
                <button
                  type="button"
                  disabled={briefing.trim().length < 10}
                  onClick={() => setPhase('streaming')}
                  className="w-full text-sm py-2 rounded-full bg-brand-primary text-on-primary font-medium disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center justify-center gap-1"
                >
                  <Sparkles size={14} /> {t('generate')}
                </button>
              </>
            )}

            {phase === 'streaming' && (
              <AiDraftStreaming
                kind={kind}
                briefing={briefing}
                onComplete={(text) => {
                  setDraft(text);
                  setPhase('done');
                }}
                onError={(msg) => {
                  setErrorMsg(msg);
                  setPhase('error');
                }}
              />
            )}

            {phase === 'done' && (
              <>
                <div className="apex-card p-4 max-h-80 overflow-y-auto">
                  <p className="text-[10px] uppercase tracking-wider text-text-muted mb-2">
                    {t('draft_ready')}
                  </p>
                  <pre className="text-xs whitespace-pre-wrap font-body text-text-primary">
                    {draft}
                  </pre>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onApply(draft);
                      close();
                    }}
                    className="text-sm py-2 rounded-full bg-brand-primary text-on-primary font-medium"
                  >
                    {t('apply')}
                  </button>
                  <button
                    type="button"
                    onClick={reset}
                    className="text-sm py-2 rounded-full border border-[var(--color-border)] text-text-muted"
                  >
                    {t('try_again')}
                  </button>
                </div>
              </>
            )}

            {phase === 'error' && (
              <>
                <div className="apex-card p-4 border-l-2 border-red-400">
                  <p className="text-xs text-red-400">{t('error_title')}</p>
                  <p className="text-xs text-text-muted mt-1">{errorMsg}</p>
                </div>
                <button
                  type="button"
                  onClick={reset}
                  className="w-full text-sm py-2 rounded-full bg-brand-primary text-on-primary font-medium"
                >
                  {t('try_again')}
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
