import Link from "next/link";
import type { PublicSlot } from "@/lib/marketplace/queries";

function groupByDate(slots: PublicSlot[]) {
  const map = new Map<string, PublicSlot[]>();
  for (const s of slots) {
    const arr = map.get(s.date) ?? [];
    arr.push(s);
    map.set(s.date, arr);
  }
  return Array.from(map.entries());
}

function fmtDate(iso: string) {
  return new Date(`${iso}T12:00:00`).toLocaleDateString("pt-BR", {
    weekday: "long", day: "2-digit", month: "long",
  });
}

export function SlotPicker({ slug, slots }: { slug: string; slots: PublicSlot[] }) {
  if (slots.length === 0) {
    return <p className="text-text-muted">Sem horarios disponiveis no momento.</p>;
  }
  const groups = groupByDate(slots);
  return (
    <div className="space-y-5">
      {groups.map(([date, items]) => (
        <div key={date}>
          <h3 className="text-sm font-medium text-text-primary capitalize mb-2">{fmtDate(date)}</h3>
          <div className="flex flex-wrap gap-2">
            {items.map((s) => (
              <Link
                key={s.id}
                href={`/nutricionistas/${slug}/agendar/${s.id}`}
                className="rounded-lg border border-[var(--color-border)] bg-[var(--material-card)] px-3 py-2 text-sm hover:border-[rgb(var(--color-primary-rgb)/0.4)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--color-bg)]"
              >
                {s.time.slice(0, 5)}
              </Link>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
