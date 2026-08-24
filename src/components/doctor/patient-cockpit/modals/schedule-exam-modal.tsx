'use client';

import { useState, useTransition } from 'react';
import { X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

type Props = { patientId: string; doctorId: string; onClose: () => void; };

export function ScheduleExamModal({ patientId, doctorId, onClose }: Props) {
  const [labName, setLabName] = useState('');
  const [examDate, setExamDate] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!labName.trim() || !examDate) {
      setError('Tipo de exame e data são obrigatórios.');
      return;
    }
    start(async () => {
      const sb = createClient();
      const { error: err } = await sb.from('lab_exams').insert({
        patient_id: patientId,
        doctor_id: doctorId,
        lab_name: labName.trim(),
        exam_date: examDate,
        status: 'scheduled',
        notes: notes.trim() || null,
      });
      if (err) { setError(err.message); return; }
      router.refresh();
      onClose();
    });
  }

  return (
    <div data-design="2.0" className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={onClose}>
      <form onSubmit={submit} onClick={e => e.stopPropagation()}
            className="bg-surface border border-[var(--color-border-mid)] rounded-card max-w-md w-full p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-syne font-bold text-text-primary text-base">Agendar exame</h3>
          <button type="button" onClick={onClose} aria-label="Fechar"><X size={16} className="text-text-muted hover:text-text-primary" /></button>
        </div>

        <label className="block text-xs">
          <span className="text-text-muted">Tipo de exame</span>
          <input type="text" value={labName} onChange={e => setLabName(e.target.value)}
            placeholder="Ex: Bloodwork, Bioimpedância, USG"
            className="mt-1 w-full bg-[var(--material-control)] border border-[var(--color-border)] rounded-input px-3 py-2 text-sm text-text-primary outline-none focus:border-[var(--color-border-mid)]" />
        </label>

        <label className="block text-xs">
          <span className="text-text-muted">Data</span>
          <input type="date" value={examDate} onChange={e => setExamDate(e.target.value)}
            className="mt-1 w-full bg-[var(--material-control)] border border-[var(--color-border)] rounded-input px-3 py-2 text-sm text-text-primary outline-none focus:border-[var(--color-border-mid)]" />
        </label>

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
            {pending ? 'Salvando…' : 'Agendar'}
          </button>
        </div>
      </form>
    </div>
  );
}
