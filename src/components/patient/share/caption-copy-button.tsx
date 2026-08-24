"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

interface Props {
  caption: string;
}

export function CaptionCopyButton({ caption }: Props) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(caption);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (e) {
      console.error("clipboard failed", e);
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="w-full h-12 rounded-card border border-[var(--color-border)] text-text-primary flex items-center justify-center gap-2 text-sm"
    >
      {copied ? <Check size={14} /> : <Copy size={14} />}
      {copied ? "Legenda copiada!" : "Copiar legenda sugerida"}
    </button>
  );
}
