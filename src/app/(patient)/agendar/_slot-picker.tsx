'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { CalendarClock, Check, Loader2, AlertCircle } from 'lucide-react';
import { bookMasterConsultation } from './actions';

export interface SlotDay {
  date: string; // YYYY-MM-DD
  weekday: string; // "Quarta"
  prettyDate: string; // "12 de maio"
  slots: Array<{ id: string; time: string; duration_min: number }>;
}

interface Props {
  doctorName: string;
  consultationsAvailable: number;
  days: SlotDay[];
}

export function SlotPicker({ doctorName, consultationsAvailable, days }: Props) {
  const router = useRouter();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState<{ date: string; time: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const noQuota = consultationsAvailable <= 0;

  function handleBook(slotId: string, date: string, time: string) {
    setError(null);
    setSelectedId(slotId);
    startTransition(async () => {
      const result = await bookMasterConsultation(slotId);
      if (!result.ok) {
        setError(result.error);
        setSelectedId(null);
        return;
      }
      setConfirmed({ date, time });
      router.refresh();
    });
  }

  if (confirmed) {
    return (
      <div data-design="2.0" className="bg-purple-500/10 border border-purple-500/40 rounded-cardLg p-8 text-center">
        <div className="mx-auto w-14 h-14 rounded-full bg-purple-500 text-app-bg flex items-center justify-center mb-4">
          <Check size={28} strokeWidth={2.5} />
        </div>
        <h2 className="font-syne text-2xl font-extrabold text-text-primary">
          Consulta confirmada
        </h2>
        <p className="text-sm text-text-muted mt-2">
          {confirmed.date} às {confirmed.time} com {doctorName}
        </p>
        <p className="text-xs text-text-faint mt-1">
          Sem cobrança — consulta inclusa no plano Master.
        </p>
        <button
          type="button"
          onClick={() => router.push('/hoje')}
          className="apex-cta-pill apex-cta-pill-primary mt-6"
        >
          Voltar pra hoje
        </button>
      </div>
    );
  }

  if (noQuota) {
    return (
      <div data-design="2.0" className="apex-card p-6 text-center space-y-3">
        <AlertCircle className="mx-auto text-amber-400" size={32} />
        <p className="font-syne font-bold text-text-primary">Cota mensal usada</p>
        <p className="text-sm text-text-muted">
          Você já usou sua consulta inclusa deste mês. Próximo ciclo, ela renova automaticamente.
        </p>
      </div>
    );
  }

  if (days.length === 0) {
    return (
      <div data-design="2.0" className="apex-card p-6 text-center space-y-2">
        <p className="font-syne font-bold text-text-primary">
          Sem horários nos próximos 14 dias
        </p>
        <p className="text-sm text-text-muted">
          {doctorName} não tem slots disponíveis. Tente conversar via chat pra abrir um horário.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {error && (
        <div className="apex-card border-red-500/40 bg-red-500/5 px-4 py-3 text-sm text-red-300 flex items-start gap-2">
          <AlertCircle size={16} className="flex-shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {days.map((day) => (
        <section key={day.date}>
          <div className="flex items-baseline gap-2 mb-3">
            <h3 className="font-syne text-lg font-extrabold text-text-primary capitalize">
              {day.weekday}
            </h3>
            <span className="text-sm text-text-muted">· {day.prettyDate}</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
            {day.slots.map((slot) => {
              const isLoading = pending && selectedId === slot.id;
              return (
                <button
                  key={slot.id}
                  type="button"
                  disabled={pending}
                  onClick={() => handleBook(slot.id, day.prettyDate, slot.time.slice(0, 5))}
                  className={`apex-card group flex flex-col items-center justify-center gap-1 min-h-[64px] py-4 transition-colors hover:border-purple-500/40 hover:bg-purple-500/5 disabled:opacity-50 ${isLoading ? 'border-purple-500/60 bg-purple-500/10' : ''}`}
                >
                  {isLoading ? (
                    <Loader2 size={18} className="text-purple-400 animate-spin" />
                  ) : (
                    <>
                      <span className="font-syne text-base font-extrabold text-text-primary">
                        {slot.time.slice(0, 5)}
                      </span>
                      <span className="text-[10px] uppercase tracking-wide text-text-muted">
                        {slot.duration_min}min
                      </span>
                    </>
                  )}
                </button>
              );
            })}
          </div>
        </section>
      ))}

      <p className="text-[11px] text-text-faint flex items-center gap-1.5 pt-2">
        <CalendarClock size={11} /> Consulta inclusa no plano Master · sem cobrança.
      </p>
    </div>
  );
}
