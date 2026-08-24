'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, Check, UserCircle, ArrowRight, AlertCircle } from 'lucide-react';
import { requestSpecialistChange } from '../_actions';
import type { ChangeDecision } from '@/lib/specialist/change-rules';

export interface ChangeCandidate {
  id: string;
  name: string;
  avatar_url: string | null;
  specialty: string;
  tagline: string | null;
  bio: string | null;
  years_experience: number | null;
  slots_left: number;
}

interface Props {
  candidates: ChangeCandidate[];
  decision: ChangeDecision;
  currentDoctorName: string;
}

export function ChangePicker({ candidates, decision, currentDoctorName }: Props) {
  const router = useRouter();
  const [selected, setSelected] = useState<ChangeCandidate | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState<{ kind: 'pending_renewal' } | null>(null);
  const [pending, startTransition] = useTransition();

  function handleConfirm() {
    if (!selected) return;
    setError(null);
    startTransition(async () => {
      const result = await requestSpecialistChange(selected.id);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      if (result.kind === 'pending_renewal') {
        setConfirmed({ kind: 'pending_renewal' });
        router.refresh();
      } else {
        // fee_pix_created — re-renderiza a page; o server detecta o pending
        // payment e mostra PendingPixCard com QR Code gerado server-side.
        router.refresh();
      }
    });
  }

  if (confirmed) {
    return (
      <div className="bg-brand-primary-soft-5 border border-brand-primary-soft-30 rounded-cardLg p-6 text-center">
        <div className="mx-auto w-12 h-12 rounded-full bg-brand-primary text-on-primary flex items-center justify-center mb-3">
          <Check size={24} strokeWidth={2.5} />
        </div>
        <h2 className="font-syne text-xl font-extrabold text-text-primary mb-2">
          Troca agendada
        </h2>
        <p className="text-sm text-text-muted">
          Você vai trocar pra <strong className="text-text-primary">{selected?.name}</strong> automaticamente
          na próxima renovação do plano. Até lá, {currentDoctorName} segue cuidando de você.
        </p>
      </div>
    );
  }

  if (candidates.length === 0) {
    return (
      <div className="bg-[var(--color-bg2)] border border-[var(--color-border)] rounded-cardLg p-8 text-center">
        <UserCircle size={32} className="mx-auto mb-3 text-text-muted" />
        <p className="font-syne font-bold text-text-primary mb-1">Sem outros especialistas com vaga</p>
        <p className="text-sm text-text-muted">
          Nossa equipe pode te recomendar um perfil específico — entre em contato pelo suporte.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {error && (
        <div className="bg-red-500/5 border border-red-500/30 rounded-input px-3 py-2.5 flex items-start gap-2">
          <AlertCircle size={16} className="text-red-400 mt-0.5" />
          <p className="text-sm text-red-300">{error}</p>
        </div>
      )}

      <div className="space-y-3">
        {candidates.map((c) => {
          const isSelected = selected?.id === c.id;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => setSelected(c)}
              className={`w-full text-left rounded-cardLg p-5 border transition-colors ${
                isSelected
                  ? 'bg-purple-500/10 border-purple-500/60'
                  : 'bg-[var(--color-bg2)] border-[var(--color-border)] hover:border-purple-500/30'
              }`}
            >
              <div className="flex items-start gap-4">
                {c.avatar_url ? (

                  <img
                    src={c.avatar_url}
                    alt={c.name}
                    className="w-14 h-14 rounded-full object-cover border-2 border-purple-500/30 flex-shrink-0"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-full bg-purple-500/10 border-2 border-purple-500/30 flex items-center justify-center flex-shrink-0">
                    <UserCircle size={28} className="text-purple-400" />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <p className="font-syne font-extrabold text-text-primary">{c.name}</p>
                  <p className="text-xs text-text-muted mb-1">{c.specialty}</p>
                  {c.tagline && <p className="text-sm text-text-primary line-clamp-1 mb-1">{c.tagline}</p>}
                  <p className="text-[11px] text-text-muted">{c.slots_left} {c.slots_left === 1 ? 'vaga' : 'vagas'} disponível{c.slots_left === 1 ? '' : 'is'}</p>
                </div>
                {isSelected && (
                  <div className="w-6 h-6 rounded-full bg-purple-500 text-app-bg flex items-center justify-center flex-shrink-0">
                    <Check size={14} strokeWidth={3} />
                  </div>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {selected && (
        <div className="sticky bottom-4 bg-[var(--color-bg2)] border border-purple-500/40 rounded-cardLg p-4 shadow-2xl">
          <p className="text-xs text-text-muted mb-2">
            Trocar de <strong className="text-text-primary">{currentDoctorName}</strong> pra <strong className="text-text-primary">{selected.name}</strong>
          </p>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={pending}
            className="w-full inline-flex items-center justify-center gap-2 bg-purple-500 text-app-bg font-syne font-bold py-3 rounded-card hover:opacity-90 disabled:opacity-50 transition-opacity"
          >
            {pending ? (
              <Loader2 size={16} className="animate-spin" />
            ) : decision.kind === 'free' ? (
              <>Agendar troca pra renovação <ArrowRight size={14} /></>
            ) : decision.kind === 'fee' ? (
              <>Pagar R$ {(decision.feeCents / 100).toFixed(2).replace('.', ',')} e trocar agora <ArrowRight size={14} /></>
            ) : (
              <>Indisponível <ArrowRight size={14} /></>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
