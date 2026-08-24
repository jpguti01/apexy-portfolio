"use client";

import { Printer } from "lucide-react";
import { haptic } from "@/lib/feedback/celebrations";

interface PrintButtonProps {
  label?: string;
  className?: string;
}

export function PrintButton({ label = "Imprimir", className = "" }: PrintButtonProps) {
  return (
    <button
      type="button"
      onClick={() => {
        haptic(8);
        if (typeof window !== "undefined") window.print();
      }}
      aria-label="Imprimir esta página"
      className={`inline-flex items-center gap-1.5 text-xs font-medium rounded-input px-3 py-1.5 border border-[var(--color-border)] hover:bg-app-bg3 transition-colors ${className}`}
    >
      <Printer size={12} />
      {label}
    </button>
  );
}
