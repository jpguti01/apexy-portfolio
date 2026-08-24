"use client";

import Link from "next/link";
import { useCart } from "./cart-context";

interface Specialist {
  id: string;
  name: string;
  avatar_url: string | null;
  specialty: string;
  short_bio: string | null;
  monthly_price_cents: number;
}

function brl(cents: number): string {
  return `R$ ${(cents / 100).toFixed(2).replace(".", ",")}`;
}

export function SpecialistCard({
  s,
  variant,
}: {
  s: Specialist;
  variant: "marketplace" | "cart" | "team";
}) {
  const { add, remove, has } = useCart();
  const inCart = has(s.id);

  return (
    <div className="rounded-2xl bg-[var(--color-bg2)] p-4 flex flex-col gap-3">
      <Link href={`/especialistas/${s.id}`} className="flex items-center gap-3">
        <div className="size-14 rounded-full bg-[var(--color-border)] overflow-hidden">
          {s.avatar_url && (

            <img src={s.avatar_url} alt={s.name} className="size-full object-cover" />
          )}
        </div>
        <div className="flex-1">
          <div className="font-medium">{s.name}</div>
          <div className="text-xs text-[var(--color-muted)] capitalize">{s.specialty}</div>
        </div>
      </Link>

      {s.short_bio && (
        <p className="text-sm text-[var(--color-muted)] line-clamp-2">{s.short_bio}</p>
      )}

      <div className="flex items-center justify-between mt-auto">
        <div className="font-syne text-lg">
          {brl(s.monthly_price_cents)}
          <span className="text-xs text-[var(--color-muted)]">/mês</span>
        </div>

        {variant === "marketplace" &&
          (inCart ? (
            <button
              type="button"
              onClick={() => remove(s.id)}
              className="rounded-full px-3 py-1.5 text-xs bg-[var(--color-bg)] border border-[var(--color-border)]"
            >
              Remover
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                const r = add({
                  doctorId: s.id,
                  name: s.name,
                  specialty: s.specialty,
                  monthlyPriceCents: s.monthly_price_cents,
                });
                if (!r.ok) alert(r.reason);
              }}
              className="rounded-full px-3 py-1.5 text-xs bg-brand-primary text-black"
            >
              Adicionar à equipe
            </button>
          ))}
      </div>
    </div>
  );
}
