'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Check, X, Calendar, Plus } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { catalogFetch } from '@/lib/catalog/client';

interface Props {
  open: boolean;
  onClose: () => void;
  contentId: string;
  contentKind: 'recipe' | 'workout';
  contentTitle: string;
}

export function AddToPlanSheet({ open, onClose, contentId, contentKind, contentTitle }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  async function add() {
    setError(null);
    const res = await catalogFetch('/api/catalog/interact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        content_id: contentId,
        action: 'add_to_plan',
        target: contentKind === 'recipe' ? 'meal_free' : 'workout_extra',
      }),
    });
    const body = await res.json();
    if (!res.ok) {
      if (body.error === 'quota_exceeded') {
        const reset = body.resetAt
          ? new Date(body.resetAt).toLocaleDateString('pt-BR')
          : null;
        setError(
          reset
            ? `Limite mensal atingido (3 no plano free). Reseta em ${reset}.`
            : 'Limite mensal atingido (3 no plano free).'
        );
      } else if (body.error === 'unauthorized') {
        router.push('/login');
      } else {
        setError('Não foi possível adicionar. Tente de novo.');
      }
      return;
    }
    setSuccess(true);
    startTransition(() => {
      router.refresh();
      setTimeout(() => {
        onClose();
        setSuccess(false);
      }, 1400);
    });
  }

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 z-50"
          />
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 320 }}
            className="fixed bottom-0 left-0 right-0 z-50 bg-app-bg2 border-t border-border-strong rounded-t-3xl p-5 pb-8 max-w-xl mx-auto"
          >
            <div className="mx-auto w-10 h-1 bg-border-subtle rounded-full mb-4" />
            <header className="flex items-start justify-between mb-4">
              <div>
                <h2 className="font-syne font-bold text-lg text-text-primary">
                  Adicionar ao meu dia
                </h2>
                <p className="text-[12px] text-text-muted line-clamp-1">{contentTitle}</p>
              </div>
              <button type="button" onClick={onClose} className="p-1.5 text-text-muted" aria-label="Fechar">
                <X size={18} />
              </button>
            </header>

            <button
              type="button"
              onClick={add}
              disabled={pending || success}
              className={cn(
                'w-full flex items-center gap-3 p-3 rounded-card border transition-colors',
                success
                  ? 'bg-brand-primary/20 border-brand-primary/50 text-brand-primary'
                  : 'bg-app-bg3 border-border-subtle hover:border-brand-primary/60 text-text-primary'
              )}
            >
              <span
                className={cn(
                  'w-9 h-9 rounded-full flex items-center justify-center shrink-0',
                  success ? 'bg-brand-primary text-on-primary' : 'bg-app-bg2 text-brand-primary'
                )}
              >
                {success ? <Check size={18} /> : contentKind === 'recipe' ? <Plus size={18} /> : <Calendar size={18} />}
              </span>
              <div className="text-left">
                <p className="font-syne font-semibold text-[13.5px]">
                  {success
                    ? 'Adicionado!'
                    : contentKind === 'recipe'
                      ? 'Como refeição livre de hoje'
                      : 'Como treino extra de hoje'}
                </p>
                <p className="text-[11px] text-text-muted">
                  {success ? 'Aparece no seu plano como extra de hoje' : 'Não altera seu plano oficial'}
                </p>
              </div>
            </button>

            {error && <p className="mt-3 text-[12px] text-brand-red">{error}</p>}

            <p className="mt-4 text-[10px] text-text-muted/70 text-center">
              Substituir refeição oficial disponível nos planos Pro e Master.
            </p>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
