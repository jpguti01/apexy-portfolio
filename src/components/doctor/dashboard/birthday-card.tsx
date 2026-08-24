import Link from "next/link";
import { Cake, Gift } from "lucide-react";
import type { BirthdayHit } from "@/lib/doctor/birthdays";

interface Props {
  today: BirthdayHit[];
  upcoming: BirthdayHit[];
}

function formatDaysUntil(days: number): string {
  if (days === 1) return "amanhã";
  if (days < 7) return `em ${days}d`;
  return `em ${days}d`;
}

export function BirthdayCard({ today, upcoming }: Props) {
  if (today.length === 0 && upcoming.length === 0) return null;

  return (
    <section className="rounded-card border border-brand-primary/30 bg-brand-primary-soft-10 overflow-hidden">
      <header className="px-5 py-3.5 flex items-center gap-2 border-b border-brand-primary/20">
        <Cake size={14} className="text-brand-primary" />
        <h2 className="text-sm font-semibold text-text-primary">Aniversários</h2>
        {(today.length + upcoming.length) > 0 && (
          <span className="ml-auto text-[10px] text-text-muted uppercase tracking-widest">
            {today.length + upcoming.length} {today.length + upcoming.length === 1 ? "paciente" : "pacientes"}
          </span>
        )}
      </header>

      {today.length > 0 && (
        <div className="px-5 py-4 border-b border-brand-primary/15">
          <div className="flex items-center gap-2 mb-3">
            <Gift size={12} className="text-brand-primary" />
            <p className="text-[11px] font-semibold text-brand-primary uppercase tracking-wider">
              Hoje
            </p>
          </div>
          <ul className="space-y-2">
            {today.map((p) => (
              <li key={p.id}>
                <Link
                  href={`/pacientes/${p.id}`}
                  className="flex items-center gap-2 text-sm text-text-primary hover:text-brand-primary transition-colors group"
                >
                  <span className="flex-1 truncate font-medium">{p.name}</span>
                  <span className="text-[10px] text-text-muted flex-shrink-0">
                    completou {p.age} anos
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <p className="text-[11px] text-text-muted/80 mt-3 italic">
            Um carinho hoje fortalece o vínculo do ano inteiro.
          </p>
        </div>
      )}

      {upcoming.length > 0 && (
        <div className="px-5 py-4">
          <p className="text-[11px] font-semibold text-text-muted uppercase tracking-wider mb-3">
            Próximos 14 dias
          </p>
          <ul className="space-y-2">
            {upcoming.map((p) => (
              <li key={p.id}>
                <Link
                  href={`/pacientes/${p.id}`}
                  className="flex items-center gap-2 text-sm text-text-primary hover:text-brand-primary transition-colors"
                >
                  <span className="flex-1 truncate">{p.name}</span>
                  <span className="text-[10px] text-text-muted flex-shrink-0">
                    {formatDaysUntil(p.daysUntil)} · {p.age} anos
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
