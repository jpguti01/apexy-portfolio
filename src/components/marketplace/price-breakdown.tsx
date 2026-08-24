"use client";

import type { CartItem } from "./cart-context";

function brl(cents: number): string {
  return `R$ ${(cents / 100).toFixed(2).replace(".", ",")}`;
}

interface Props {
  items: CartItem[];
  feePercent: number;
}

export function PriceBreakdown({ items, feePercent }: Props) {
  const subtotal = items.reduce((acc, it) => acc + it.monthlyPriceCents, 0);
  const fee = Math.round(subtotal * (feePercent / 100));
  const total = subtotal + fee;

  return (
    <div className="rounded-2xl bg-[var(--color-bg2)] p-4 space-y-2">
      {items.map((it) => (
        <div key={it.doctorId} className="flex justify-between text-sm">
          <span>{it.name} <span className="text-[var(--color-muted)]">({it.specialty})</span></span>
          <span>{brl(it.monthlyPriceCents)}</span>
        </div>
      ))}
      <div className="border-t border-[var(--color-border)] pt-2 flex justify-between text-sm">
        <span>Subtotal</span><span>{brl(subtotal)}</span>
      </div>
      <div className="flex justify-between text-sm text-[var(--color-muted)]">
        <span>Taxa Apex ({feePercent}%)</span><span>{brl(fee)}</span>
      </div>
      <div className="border-t border-[var(--color-border)] pt-2 flex justify-between font-syne text-lg">
        <span>Total mensal</span><span>{brl(total)}</span>
      </div>
    </div>
  );
}
