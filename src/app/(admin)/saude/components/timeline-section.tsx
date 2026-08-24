import { ClipboardList } from "lucide-react";
import { TimelineEventItem } from "./timeline-event";
import type { TimelineEvent } from "../data/types";

export function TimelineSection({ events }: { events: TimelineEvent[] }) {
  return (
    <section>
      <h2 className="mb-3 inline-flex items-center gap-2 text-xs uppercase tracking-wider text-[var(--color-muted)]">
        <ClipboardList size={14} className="text-brand-primary" />
        Últimas 24h
      </h2>
      {events.length === 0 ? (
        <div className="text-sm text-[var(--color-muted)] italic">Nada relevante nas últimas 24 horas.</div>
      ) : (
        <div className="divide-y divide-[var(--color-border)]">
          {events.map((e) => (
            <TimelineEventItem key={e.id} event={e} />
          ))}
        </div>
      )}
    </section>
  );
}
