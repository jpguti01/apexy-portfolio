'use client';
import { Plus, X } from 'lucide-react';

export type Exercise = {
  name: string;
  sets: number;
  reps: string;
  rest_sec: number | null;
  notes?: string;
};

interface Props {
  value: Exercise[];
  onChange: (next: Exercise[]) => void;
  copy?: {
    name_placeholder: string;
    remove: string;
    add: string;
    labels: {
      sets: string;
      reps: string;
      rest: string;
    };
  };
}

const DEFAULT_COPY = {
  name_placeholder: 'Supino reto',
  remove: 'Remover exercício',
  add: 'Adicionar exercício',
  labels: {
    sets: 'Séries',
    reps: 'Reps',
    rest: 'Descanso (s)',
  },
};

export function ExerciseListEditor({ value, onChange, copy = DEFAULT_COPY }: Props) {
  const update = (i: number, patch: Partial<Exercise>) => {
    const next = [...value];
    next[i] = { ...next[i], ...patch };
    onChange(next);
  };
  const add = () => onChange([...value, { name: '', sets: 3, reps: '10', rest_sec: 60 }]);
  const remove = (i: number) => onChange(value.filter((_, idx) => idx !== i));

  return (
    <div className="space-y-3">
      {value.map((ex, i) => (
        <div
          key={i}
          className="bg-app-bg2 border border-border-subtle rounded-card p-3 space-y-2"
        >
          <div className="flex gap-2">
            <input
              value={ex.name}
              onChange={(e) => update(i, { name: e.target.value })}
              placeholder={copy.name_placeholder}
              className="flex-1 bg-transparent border-b border-border-subtle pb-1 text-[14px] text-text-primary focus:border-brand-accent outline-none"
            />
            <button
              type="button"
              onClick={() => remove(i)}
              className="p-1 text-text-muted hover:text-brand-red"
              aria-label={copy.remove}
            >
              <X size={16} />
            </button>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <LabeledMini
              label={copy.labels.sets}
              value={ex.sets}
              onChange={(v) => update(i, { sets: Number(v) || 0 })}
              type="number"
            />
            <LabeledMini
              label={copy.labels.reps}
              value={ex.reps}
              onChange={(v) => update(i, { reps: String(v) })}
            />
            <LabeledMini
              label={copy.labels.rest}
              value={ex.rest_sec ?? ''}
              onChange={(v) => update(i, { rest_sec: v === '' ? null : Number(v) })}
              type="number"
            />
          </div>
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

function LabeledMini({
  label,
  value,
  onChange,
  type = 'text',
}: {
  label: string;
  value: string | number;
  onChange: (v: string) => void;
  type?: string;
}) {
  return (
    <label className="block">
      <span className="text-[10px] text-text-muted font-syne uppercase tracking-wider">
        {label}
      </span>
      <input
        type={type}
        inputMode={type === 'number' ? 'numeric' : undefined}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-0.5 w-full bg-app-bg border border-border-subtle rounded-md px-2 py-1.5 text-[13px] text-text-primary focus:border-brand-accent outline-none"
      />
    </label>
  );
}
