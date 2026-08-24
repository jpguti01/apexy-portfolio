'use client';

import { DAYS_PT_KEYS, DAYS_PT_LABEL, type DayKey, type EditablePlan } from './builder-shell';

type Props = {
  selected: DayKey;
  plansByDay: Record<DayKey, EditablePlan>;
  onSelect: (day: DayKey) => void;
};

export function DayTabs({ selected, plansByDay, onSelect }: Props) {
  return (
    <aside className="bg-surface rounded-card border border-[var(--color-border)] p-2 md:sticky md:top-20 md:self-start">
      <ul className="space-y-1">
        {DAYS_PT_KEYS.map((day) => {
          const plan = plansByDay[day];
          const isSelected = selected === day;
          const exCount = plan?.exercises.length ?? 0;
          return (
            <li key={day}>
              <button
                onClick={() => onSelect(day)}
                className={`w-full text-left px-3 py-2 rounded text-xs flex items-center justify-between ${
                  isSelected
                    ? 'bg-brand-primary text-on-primary font-medium'
                    : plan
                      ? 'text-text-primary hover:bg-[var(--material-control)]'
                      : 'text-text-muted hover:bg-[var(--material-control)]'
                }`}
              >
                <span>{DAYS_PT_LABEL[day]}</span>
                {plan && (
                  <span
                    className={`text-[10px] ${isSelected ? 'opacity-80' : 'text-text-muted'}`}
                  >
                    {exCount > 0 ? `${exCount}` : 'Vazio'}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}
