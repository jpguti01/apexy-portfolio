// src/components/doctor/marketplace/insights-heatmap.tsx
'use client';

import { useTranslations } from 'next-intl';

interface Props {
  data: number[][];
}

export function InsightsHeatmap({ data }: Props) {
  const t = useTranslations('doctor.marketplace.insights_page.heatmap');
  const days = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const;
  const dayLabels = {
    sun: t('days.sun'),
    mon: t('days.mon'),
    tue: t('days.tue'),
    wed: t('days.wed'),
    thu: t('days.thu'),
    fri: t('days.fri'),
    sat: t('days.sat'),
  };
  const max = Math.max(1, ...data.flat());

  return (
    <div className="apex-card p-4 overflow-x-auto">
      <h3 className="text-sm font-semibold mb-3">{t('title')}</h3>
      <div className="inline-grid gap-px" style={{ gridTemplateColumns: 'auto repeat(24, 12px)' }}>
        {/* Hora header */}
        <div />
        {Array.from({ length: 24 }, (_, h) => (
          <div key={`h-${h}`} className="text-[8px] text-text-muted text-center">
            {h % 6 === 0 ? h : ''}
          </div>
        ))}
        {/* Linhas por dia */}
        {days.map((day, d) => (
          <span key={day} className="contents">
            <div className="text-[10px] text-text-muted pr-2 self-center">{dayLabels[day]}</div>
            {Array.from({ length: 24 }, (_, h) => {
              const v = data[d]?.[h] ?? 0;
              const intensity = v / max;
              return (
                <div
                  key={`${d}-${h}`}
                  className="w-3 h-3 rounded-sm"
                  style={{
                    backgroundColor: `rgb(var(--color-primary-rgb) / ${0.05 + intensity * 0.85})`,
                  }}
                  title={t('cell_title', { day: dayLabels[day], hour: h, count: v.toFixed(1) })}
                />
              );
            })}
          </span>
        ))}
      </div>
    </div>
  );
}
