'use client';

import { dailyScore, type CheckinRow } from '@/lib/adesao/score';

type Props = {
  checkins: CheckinRow[];
  todayStr: string;
  streakDays: number;
};

const DAY_MS = 1000 * 60 * 60 * 24;

export function AdherenceHeatmap({ checkins, todayStr, streakDays }: Props) {
  const today = new Date(todayStr + 'T00:00:00');
  const map = new Map<string, CheckinRow>();
  for (const c of checkins) map.set(c.date, c);

  // 13 cols × 7 rows = 91 dias.
  const cells: { date: string; score: number; }[][] = [];
  for (let col = 12; col >= 0; col--) {
    const colCells: { date: string; score: number; }[] = [];
    for (let row = 0; row < 7; row++) {
      const offset = col * 7 + row;
      const d = new Date(today.getTime() - offset * DAY_MS);
      const key = d.toISOString().split('T')[0];
      const r = map.get(key);
      const score = r ? dailyScore(r) : 0;
      colCells.push({ date: key, score });
    }
    cells.unshift(colCells);
  }

  const colorFor = (s: number): string => {
    if (s === 0) return 'bg-[var(--material-control)]';
    if (s === 1) return 'bg-brand-primary-soft-15';
    if (s === 2) return 'bg-brand-primary-soft-50';
    return 'bg-brand-primary';
  };

  return (
    <div data-design="2.0" className="bg-surface rounded-card border border-[var(--color-border)] p-4 md:p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-[9px] font-semibold text-text-muted/70 uppercase tracking-widest">— Adesão · últimos 90 dias</h3>
        {streakDays > 0 && (
          <span className="text-[10px] bg-[var(--material-control)] text-text-primary border border-[var(--color-border)] rounded-full px-2 py-0.5 font-medium">
            STREAK {streakDays}D
          </span>
        )}
      </div>

      <div className="flex gap-[3px]" role="grid" aria-label="Heatmap de adesão últimos 90 dias">
        {cells.map((col, ci) => (
          <div key={ci} className="flex flex-col gap-[3px]">
            {col.map(cell => (
              <div
                key={cell.date}
                title={`${cell.date} — Score ${cell.score}/3`}
                className={`w-3 h-3 rounded-[3px] ${colorFor(cell.score)}`}
              />
            ))}
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between mt-3 text-[10px] text-text-muted/70">
        <span>-90d</span><span>-60d</span><span>-30d</span><span>hoje</span>
      </div>

      <div className="flex items-center gap-2 mt-3 text-[10px] text-text-muted/70">
        <span>Menos</span>
        <div className="w-3 h-3 rounded-[3px] bg-[var(--material-control)]" />
        <div className="w-3 h-3 rounded-[3px] bg-brand-primary-soft-15" />
        <div className="w-3 h-3 rounded-[3px] bg-brand-primary-soft-50" />
        <div className="w-3 h-3 rounded-[3px] bg-brand-primary" />
        <span>Mais</span>
      </div>
    </div>
  );
}
