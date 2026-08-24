// src/components/doctor/marketplace/funnel-stepper.tsx
'use client';

import type { DoctorFunnel } from '@/lib/marketplace/insights';
import { ChevronRight } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface Props {
  funnel: DoctorFunnel;
}

export function FunnelStepper({ funnel }: Props) {
  const t = useTranslations('doctor.marketplace.insights_page.funnel');
  const steps = [
    { label: t('storefront'), value: funnel.profile_views, dropTo: funnel.drop_off_pct.profile_to_post },
    { label: t('content'), value: funnel.post_views, dropTo: funnel.drop_off_pct.post_to_booking },
    { label: t('bookings'), value: funnel.bookings_initiated, dropTo: funnel.drop_off_pct.booking_to_confirmed },
    { label: t('confirmed'), value: funnel.bookings_confirmed, dropTo: 0 },
  ];

  return (
    <div className="apex-card p-4">
      <h3 className="text-sm font-semibold mb-3">{t('title')}</h3>
      <div className="grid grid-cols-7 gap-2 items-center">
        {steps.map((s, i) => (
          <span key={s.label} className="contents">
            <div className="text-center">
              <p className="text-[10px] uppercase tracking-wider text-text-muted">{s.label}</p>
              <p className="font-syne text-2xl font-extrabold text-text-primary">{s.value}</p>
            </div>
            {i < steps.length - 1 && (
              <div className="flex flex-col items-center justify-center text-text-muted">
                <ChevronRight size={16} />
                <span className="text-[10px]">-{s.dropTo}%</span>
              </div>
            )}
          </span>
        ))}
      </div>
    </div>
  );
}
