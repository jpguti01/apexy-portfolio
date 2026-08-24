import Link from "next/link";
import { CalendarClock } from "lucide-react";

export interface PatientAppointment {
  id: string;
  status: "confirmed" | "aguardando_pagamento" | "pre_reservado" | "cancelled";
  date: string;
  time: string;
}

interface Props {
  doctorName: string;
  appointments: PatientAppointment[];
}

const STATUS_LABEL: Record<string, string> = {
  confirmed: "Confirmada",
  aguardando_pagamento: "Aguardando pagamento",
  pre_reservado: "Pré-reservada",
};

function formatDate(date: string, time: string): string {
  return new Date(`${date}T${time}:00`).toLocaleDateString("pt-BR", {
    weekday: "short", day: "2-digit", month: "short",
  }) + ` · ${time}`;
}

export function PatientConnection({ doctorName, appointments }: Props) {
  if (appointments.length === 0) return null;

  const upcoming = appointments.filter((a) => a.status !== "cancelled");
  const next = upcoming[0];
  const past = upcoming.slice(1);

  return (
    <section className="apex-card p-5 mt-6">
      <p className="label-caps text-text-muted">Sua conexão com {doctorName.split(" ")[0]}</p>

      {next && (
        <Link
          href={`/consulta/${next.id}`}
          className="flex items-center gap-3 mt-3 rounded-card bg-[var(--material-control)] p-3 hover:bg-[var(--material-active)] transition-colors"
        >
          <CalendarClock size={16} className="text-brand-primary shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="text-sm text-text-primary font-medium">Próxima consulta</p>
            <p className="text-xs text-text-muted">{formatDate(next.date, next.time)}</p>
          </div>
          <span className="text-[10px] uppercase tracking-wider text-brand-primary font-bold">
            {STATUS_LABEL[next.status]}
          </span>
        </Link>
      )}

      {past.length > 0 && (
        <ul className="mt-3 space-y-1.5 text-xs text-text-muted">
          {past.slice(0, 3).map((a) => (
            <li key={a.id} className="flex justify-between">
              <Link href={`/consulta/${a.id}`} className="hover:text-text-primary">
                {formatDate(a.date, a.time)}
              </Link>
              <span>{STATUS_LABEL[a.status] ?? a.status}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
