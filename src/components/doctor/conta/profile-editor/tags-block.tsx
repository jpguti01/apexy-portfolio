"use client";
import { useState } from "react";

export interface TagOption {
  slug: string;
  label: string;
  emoji: string | null;
}

interface Props {
  available: TagOption[];
  selected: string[];
  onChange: (slugs: string[]) => void;
}

const MAX_SELECTED = 5;

export function TagsBlock({ available, selected, onChange }: Props) {
  const [error, setError] = useState<string | null>(null);

  function toggle(slug: string) {
    setError(null);
    if (selected.includes(slug)) {
      onChange(selected.filter((s) => s !== slug));
    } else {
      if (selected.length >= MAX_SELECTED) {
        setError(`Máximo ${MAX_SELECTED} tags. Desmarque uma antes de adicionar outra.`);
        return;
      }
      onChange([...selected, slug]);
    }
  }

  return (
    <section className="bg-surface rounded-card border border-[var(--color-border)] p-6 space-y-3">
      <div>
        <h2 className="heading-card text-base">Áreas de atuação</h2>
        <p className="meta mt-0.5">
          Escolha até {MAX_SELECTED} tags que representam suas especialidades. Selecionadas: {selected.length}/{MAX_SELECTED}
        </p>
      </div>

      {available.length === 0 ? (
        <p className="text-xs text-text-muted">
          Defina sua especialidade na seção principal pra ver as tags disponíveis.
        </p>
      ) : (
        <ul className="flex flex-wrap gap-1.5">
          {available.map((t) => {
            const active = selected.includes(t.slug);
            return (
              <li key={t.slug}>
                <button
                  type="button"
                  onClick={() => toggle(t.slug)}
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1.5 text-[11px] transition-colors ${
                    active
                      ? "bg-brand-primary/15 border-brand-primary/40 text-brand-primary"
                      : "bg-[var(--material-control)] border-[var(--color-border)] text-text-muted hover:bg-[var(--material-control)]"
                  }`}
                >
                  <span className="size-1.5 rounded-full bg-current opacity-70" aria-hidden />
                  <span>{t.label}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {error && <p className="text-xs text-red-400">{error}</p>}
    </section>
  );
}
