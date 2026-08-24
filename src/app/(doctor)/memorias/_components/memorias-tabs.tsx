'use client';
import { useState } from 'react';
import { MemoriesQueue, type PendingMemory } from './memories-queue';
import { ConflictsQueue, type ConflictRow } from './conflicts-queue';
import { Clock, Zap } from 'lucide-react';

type Props = {
  active: string;
  pendentesCount: number;
  conflitosCount: number;
  memorias: PendingMemory[];
  conflitos: ConflictRow[];
  kindLabels: Record<string, { label: string }>;
  resolutionLabels: Record<string, { label: string; color: string }>;
};

export function MemoriasTabs({
  active,
  pendentesCount,
  conflitosCount,
  memorias,
  conflitos,
  kindLabels,
  resolutionLabels,
}: Props) {
  const [tab, setTab] = useState<'pendentes' | 'conflitos'>(active === 'conflitos' ? 'conflitos' : 'pendentes');

  return (
    <div className="space-y-4">
      <div className="inline-flex items-center gap-1 rounded-full bg-white/[0.04] border border-[var(--color-border,rgba(255,255,255,0.08))] p-1">
        <button
          onClick={() => setTab('pendentes')}
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
            tab === 'pendentes'
              ? 'bg-brand-primary text-black'
              : 'text-text-muted hover:text-text-default'
          }`}
        >
          <Clock className="size-3.5" />
          Pendentes
          {pendentesCount > 0 && (
            <span className={`ml-1 rounded-full px-1.5 text-[10px] ${
              tab === 'pendentes' ? 'bg-black/20' : 'bg-white/10'
            }`}>{pendentesCount}</span>
          )}
        </button>
        <button
          onClick={() => setTab('conflitos')}
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
            tab === 'conflitos'
              ? 'bg-brand-primary text-black'
              : 'text-text-muted hover:text-text-default'
          }`}
        >
          <Zap className="size-3.5" />
          Conflitos resolvidos
          {conflitosCount > 0 && (
            <span className={`ml-1 rounded-full px-1.5 text-[10px] ${
              tab === 'conflitos' ? 'bg-black/20' : 'bg-white/10'
            }`}>{conflitosCount}</span>
          )}
        </button>
      </div>

      {tab === 'pendentes' && memorias.length > 0 && (
        <MemoriesQueue memories={memorias} kindLabels={kindLabels} />
      )}

      {tab === 'pendentes' && memorias.length === 0 && (
        <p className="text-sm text-text-muted py-4">Sem memórias pendentes de revisão.</p>
      )}

      {tab === 'conflitos' && conflitos.length > 0 && (
        <ConflictsQueue conflicts={conflitos} resolutionLabels={resolutionLabels} />
      )}

      {tab === 'conflitos' && conflitos.length === 0 && (
        <p className="text-sm text-text-muted py-4">
          Apex ainda não detectou contradições entre memórias deste paciente.
          Conflitos aparecem aqui quando uma nova memória contradiz uma antiga e o Apex auto-archiva a obsoleta.
        </p>
      )}
    </div>
  );
}
