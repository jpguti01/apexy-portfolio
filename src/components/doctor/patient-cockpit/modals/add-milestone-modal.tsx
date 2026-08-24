'use client';

import { useState, useTransition } from 'react';
import { X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

type Props = {
  patientId: string;
  doctorId: string;
  onClose: () => void;
};

const KINDS: Array<{ value: string; label: string }> = [
  { value: 'avaliacao',    label: 'Avaliação' },
  { value: 'revisao',      label: 'Revisão' },
  { value: 'reavaliacao',  label: 'Reavaliação' },
  { value: 'outro',        label: 'Outro' },
];

export function AddMilestoneModal({ patientId, doctorId, onClose }: Props) {
  const [title, setTitle] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [kind, setKind] = useState('avaliacao');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !dueDate) {
      setError('Título e data são obrigatórios.');
      return;
    }
    start(async () => {
      const sb = createClient();
      const { error: err } = await sb.from('patient_milestones').insert({
        patient_id: patientId,
        doctor_id: doctorId,
        title: title.trim(),
        kind,
        due_date: dueDate,
        notes: notes.trim() || null,
      });
      if (err) {
        setError(err.message);
        return;
      }
      router.refresh();
      onClose();
    });
  }

  return (
    <div data-design="2.0" className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={onClose}>
      <form
        onSubmit={submit}
        onClick={e => e.stopPropagation()}
        className="bg-surface border border-[var(--color-border-mid)] rounded-card max-w-md w-full p-5 space-y-3"
      >
        <div className="flex items-center justify-between">
          <h3 className="font-syne font-bold text-text-primary text-base">Criar marco</h3>
          <button type="button" onClick={onClose} aria-label="Fechar"><X size={16} className="text-text-muted hover:text-text-primary" /></button>
        </div>

        <label className="block text-xs">
          <span className="text-text-muted">Título</span>
          <input type="text" value={title} onChange={e => setTitle(e.target.value)}
            placeholder="Ex: Avaliação de 12 semanas"
            className="mt-1 w-full bg-[var(--material-control)] border border-[var(--color-border)] rounded-input px-3 py-2 text-sm text-text-primary outline-none focus:border-[var(--color-border-mid)]" />
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className="block text-xs">
            <span className="text-text-muted">Data</span>
            <input type="date" value={dueDate} onChange={e => setDueDate(e.target.value)}
              className="mt-1 w-full bg-[var(--material-control)] border border-[var(--color-border)] rounded-input px-3 py-2 text-sm text-text-primary outline-none focus:border-[var(--color-border-mid)]" />
          </label>
          <label className="block text-xs">
            <span className="text-text-muted">Tipo</span>
            <select value={kind} onChange={e => setKind(e.target.value)}
              className="mt-1 w-full bg-[var(--material-control)] border border-[var(--color-border)] rounded-input px-3 py-2 text-sm text-text-primary outline-none">
              {KINDS.map(k => <option key={k.value} value={k.value}>{k.label}</option>)}
            </select>
          </label>
        </div>

        <label className="block text-xs">
          <span className="text-text-muted">Observações (opcional)</span>
          <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2}
            className="mt-1 w-full bg-[var(--material-control)] border border-[var(--color-border)] rounded-input px-3 py-2 text-sm text-text-primary outline-none focus:border-[var(--color-border-mid)] resize-none" />
        </label>

        {error && <p className="text-xs text-red-400">{error}</p>}

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="text-xs text-text-muted hover:text-text-primary px-3 py-2">Cancelar</button>
          <button type="submit" disabled={pending}
            className="text-xs bg-brand-primary text-on-primary font-medium rounded-input px-3 py-2 active:scale-[0.98] disabled:opacity-50">
            {pending ? 'Salvando…' : 'Criar marco'}
          </button>
        </div>
      </form>
    </div>
  );
}
