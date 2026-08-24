"use client";

import { useEffect, useRef, useState } from "react";
import type { Variant, ShareCardInput } from "@/lib/share-card";
import { renderShareCardByVariant } from "@/lib/share-card";

interface Props {
  variant: Variant;
  input: ShareCardInput;
  active: boolean;
}

const LABELS: Record<Variant, string> = {
  heatmap: "Heatmap",
  spotlight: "Destaque",
  splits: "Grupos",
};

export function VariantTile({ variant, input, active }: Props) {
  const [url, setUrl] = useState<string | null>(null);
  const generatingRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    if (generatingRef.current) return;
    generatingRef.current = true;
    (async () => {
      try {
        const blob = await renderShareCardByVariant(variant, input);
        if (cancelled) return;
        setUrl(URL.createObjectURL(blob));
      } catch (e) {
        console.error("variant render failed", variant, e);
      } finally {
        generatingRef.current = false;
      }
    })();
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [variant, input.pumpShotDataUrl, input.highlight.type]);

  return (
    <div className={`flex flex-col items-center gap-2 transition-opacity ${active ? "opacity-100" : "opacity-60"}`}>
      <div className="w-[270px] aspect-[9/16] rounded-card overflow-hidden bg-surface border border-[var(--color-border)]">
        {url ? (

          <img src={url} alt={`Card variante ${LABELS[variant]}`} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-text-faint text-sm">Gerando…</div>
        )}
      </div>
      <p className="text-xs uppercase tracking-wider text-text-muted">{LABELS[variant]}</p>
    </div>
  );
}
