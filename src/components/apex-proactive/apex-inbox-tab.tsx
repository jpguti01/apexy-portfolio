'use client';
import { Bell } from 'lucide-react';
import { useApexEvents } from './hooks/use-apex-events';

export function ApexInboxTab() {
  const { events } = useApexEvents();
  if (events.length === 0) {
    return (
      <div className="p-6 text-center text-sm text-slate-500">
        Nada aqui ainda. O Apex vai te avisar quando tiver algo pra dizer.
      </div>
    );
  }
  return (
    <ul className="divide-y divide-white/5">
      {events.map((ev) => (
        <li key={ev.id} className="p-4">
          <div className="flex items-start gap-3">
            <Bell size={14} className="mt-1 shrink-0 text-lime-400" />
            <div className="min-w-0 flex-1">
              <h4 className="font-semibold text-slate-100">{ev.title}</h4>
              <p className="mt-0.5 text-sm text-slate-300">{ev.body}</p>
              <p className="mt-1 text-xs text-slate-500">
                {new Date(ev.created_at).toLocaleString('pt-BR')}
              </p>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
