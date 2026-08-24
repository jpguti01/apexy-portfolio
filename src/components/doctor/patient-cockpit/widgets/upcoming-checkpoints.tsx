'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Plus, Video, TestTube, Flag, Calendar as CalIcon } from 'lucide-react';
import type { Checkpoint, CheckpointKind } from '@/lib/cockpit/checkpoints';

type Props = {
  checkpoints: Checkpoint[];
  onAddMilestone: () => void;
  onScheduleExam: () => void;
};

const BADGE: Record<CheckpointKind, { label: string; cls: string; Icon: typeof Video }> = {
  consulta_1a:    { label: '1ª CONSULTA', cls: 'bg-brand-primary-soft-15 text-brand-primary border-brand-primary-soft-30', Icon: Video },
  retorno:        { label: 'RETORNO',     cls: 'bg-brand-primary-soft-15 text-brand-primary border-brand-primary-soft-30', Icon: Video },
  reagendamento:  { label: 'REAGEND.',    cls: 'bg-amber-500/10 text-amber-500 border-amber-500/30', Icon: CalIcon },
  exame:          { label: 'EXAME',       cls: 'bg-blue-500/10 text-blue-500 border-blue-500/30', Icon: TestTube },
  marco:          { label: 'MARCO',       cls: 'bg-purple-500/10 text-purple-500 border-purple-500/30', Icon: Flag },
};

function fmtDate(date: string): string {
  const d = new Date(date + 'T12:00:00');
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
}
function fmtTime(time: string | null): string | null {
  return time ? time.slice(0, 5) : null;
}

export function UpcomingCheckpoints({ checkpoints, onAddMilestone, onScheduleExam }: Props) {
  const [showAddMenu, setShowAddMenu] = useState(false);
  const visible = checkpoints.slice(0, 5);

  return (
    <div data-design="2.0" className="bg-surface rounded-card border border-[var(--color-border)] p-4 md:p-5 relative">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-[9px] font-semibold text-text-muted/70 uppercase tracking-widest">— Próximos checkpoints</h3>
        <button
          onClick={() => setShowAddMenu(s => !s)}
          className="inline-flex items-center gap-1 bg-[var(--material-control)] border border-[var(--color-border)] text-text-primary text-[10px] font-medium rounded-full px-2 py-1 hover:bg-[var(--material-active)]"
          aria-label="Adicionar checkpoint"
        >
          <Plus size={11} />Adicionar
        </button>
        {showAddMenu && (
          <div className="absolute top-12 right-4 z-10 bg-surface border border-[var(--color-border-mid)] rounded-card shadow-lg p-1 min-w-[180px]">
            <Link href="/agenda" className="flex w-full items-center gap-2 text-left px-3 py-2 text-xs hover:bg-[var(--material-control)] rounded">
              <CalIcon className="size-3.5" /> Agendar consulta
            </Link>
            <button onClick={() => { setShowAddMenu(false); onScheduleExam(); }} className="flex w-full items-center gap-2 text-left px-3 py-2 text-xs hover:bg-[var(--material-control)] rounded">
              <TestTube className="size-3.5" /> Agendar exame
            </button>
            <button onClick={() => { setShowAddMenu(false); onAddMilestone(); }} className="flex w-full items-center gap-2 text-left px-3 py-2 text-xs hover:bg-[var(--material-control)] rounded">
              <Flag className="size-3.5" /> Criar marco
            </button>
          </div>
        )}
      </div>

      {visible.length === 0 ? (
        <p className="text-xs text-text-muted/70 italic py-4 text-center">Nada agendado nos próximos dias.</p>
      ) : (
        <ul className="space-y-2">
          {visible.map(cp => {
            const meta = BADGE[cp.kind];
            const Icon = meta.Icon;
            const time = fmtTime(cp.time);
            return (
              <li key={`${cp.source_table}-${cp.id}`} className="flex items-center gap-3 py-1.5">
                <div className="w-12 flex-shrink-0 text-center">
                  <div className="text-sm font-bold text-text-primary leading-tight">{fmtDate(cp.date)}</div>
                  {time && <div className="text-[10px] text-text-muted">{time}</div>}
                </div>
                <div className="flex-1 min-w-0 flex items-center gap-2">
                  <Icon size={13} className="text-text-muted flex-shrink-0" />
                  <span className="text-xs text-text-primary truncate">{cp.title}</span>
                </div>
                <span className={`text-[9px] uppercase tracking-wider rounded-full border px-2 py-0.5 ${meta.cls}`}>{meta.label}</span>
              </li>
            );
          })}
        </ul>
      )}

      {checkpoints.length > 5 && (
        <p className="text-[10px] text-text-muted/70 mt-3">+{checkpoints.length - 5} mais</p>
      )}
    </div>
  );
}
