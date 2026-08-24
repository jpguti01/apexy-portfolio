"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { Search, X } from "lucide-react";
import { brandFaviconUrl, brandLocalLogoUrl, brandSlug } from "@/lib/food-library/brand-domains";

interface BrandStat {
  brand: string;
  count: number;
}

interface Props {
  open: boolean;
  brands: BrandStat[];
  onClose: () => void;
}

export function AllBrandsDrawer({ open, brands, onClose }: Props) {
  const [q, setQ] = useState("");
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);

  // Scroll-lock — depende APENAS de `open`. Sempre restaura pra "" no cleanup
  // (não captura prevOverflow — causava body travado em "hidden" apos re-runs
  // quando onClose mudava de referencia, gerando o bug de scroll preso na
  // tela /alimentos).
  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  // Keyboard separado — re-registra livremente quando onClose mudar.
  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) { if (e.key === "Escape") onClose(); }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return brands;
    return brands.filter((b) => b.brand.toLowerCase().includes(term));
  }, [brands, q]);

  if (!open || !mounted) return null;

  return createPortal(
    <div
      data-design="2.0"
      className="fixed inset-0 z-[100] flex items-stretch justify-end bg-black/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-surface border-l border-[var(--color-border)] flex flex-col"
        onClick={(e) => e.stopPropagation()}
        style={{ background: "var(--color-bg2)" }}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--color-border)]">
          <div>
            <h3 className="text-sm font-semibold text-text-primary">Todas as marcas</h3>
            <p className="text-[11px] text-text-muted mt-0.5">{brands.length} marcas no catálogo</p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-full bg-background border border-[var(--color-border)] text-text-muted hover:text-text-primary"
            aria-label="Fechar"
          >
            <X size={16} />
          </button>
        </div>

        <div className="px-5 py-3 border-b border-[var(--color-border)]">
          <div className="relative">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" />
            <input
              autoFocus
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar marca..."
              className="w-full bg-background border border-[var(--color-border)] rounded-input pl-9 pr-8 py-2 text-sm text-text-primary outline-none focus:border-[var(--color-border-mid)]"
            />
            {q && (
              <button
                onClick={() => setQ("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 flex items-center justify-center text-text-muted hover:text-text-primary"
              >
                <X size={12} />
              </button>
            )}
          </div>
          {q && (
            <p className="text-[10px] text-text-muted mt-2">
              {filtered.length} resultado{filtered.length === 1 ? "" : "s"}
            </p>
          )}
        </div>

        <div className="flex-1 overflow-y-auto">
          {filtered.length === 0 ? (
            <div className="px-5 py-10 text-center text-sm text-text-muted">
              Nenhuma marca encontrada para &quot;{q}&quot;.
            </div>
          ) : (
            <ul className="divide-y divide-[var(--color-hairline)]">
              {filtered.map((b) => {
                const localLogo = brandLocalLogoUrl(b.brand);
                const fav = brandFaviconUrl(b.brand);
                const logo = localLogo || fav;
                return (
                  <li key={b.brand}>
                    <Link
                      href={`/alimentos/marca/${brandSlug(b.brand)}`}
                      onClick={onClose}
                      className="w-full flex items-center gap-3 px-5 py-2.5 hover:bg-[var(--material-card)] transition-colors"
                    >
                      {logo ? (

                        <img src={logo} alt="" width={20} height={20} loading="lazy" className="rounded-sm flex-shrink-0 object-contain" />
                      ) : (
                        <span
                          className="w-5 h-5 rounded-sm flex items-center justify-center text-[10px] font-bold flex-shrink-0 bg-[var(--color-border-mid)] text-text-primary"
                          aria-hidden
                        >
                          {b.brand[0]?.toUpperCase()}
                        </span>
                      )}
                      <span className="flex-1 text-left text-sm text-text-primary">
                        {b.brand}
                      </span>
                      <span className="text-[11px] text-text-muted tabular-nums">
                        {b.count} {b.count === 1 ? "item" : "itens"}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
