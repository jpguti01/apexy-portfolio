'use client';
import { Plus, X } from 'lucide-react';

export type Ingredient = { text: string };

interface Props {
  value: Ingredient[];
  onChange: (next: Ingredient[]) => void;
  copy?: {
    placeholder: string;
    remove: string;
    add: string;
  };
}

const DEFAULT_COPY = {
  placeholder: 'ovos, 2 un',
  remove: 'Remover ingrediente',
  add: 'Adicionar ingrediente',
};

export function IngredientListEditor({ value, onChange, copy = DEFAULT_COPY }: Props) {
  const update = (i: number, text: string) => {
    const next = [...value];
    next[i] = { text };
    onChange(next);
  };
  const add = () => onChange([...value, { text: '' }]);
  const remove = (i: number) => onChange(value.filter((_, idx) => idx !== i));

  return (
    <div className="space-y-2">
      {value.map((ing, i) => (
        <div key={i} className="flex gap-2 items-center">
          <input
            value={ing.text}
            onChange={(e) => update(i, e.target.value)}
            placeholder={copy.placeholder}
            className="flex-1 bg-app-bg2 border border-border-subtle rounded-card px-3 py-2 text-[13.5px] text-text-primary focus:border-brand-accent outline-none"
          />
          <button
            type="button"
            onClick={() => remove(i)}
            className="p-2 text-text-muted hover:text-brand-red rounded-card"
            aria-label={copy.remove}
          >
            <X size={16} />
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={add}
        className="flex items-center gap-1.5 text-[12.5px] text-brand-accent font-syne font-semibold"
      >
        <Plus size={14} /> {copy.add}
      </button>
    </div>
  );
}
