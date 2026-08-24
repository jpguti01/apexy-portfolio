'use client';

import { HormoneCareHub } from '@/components/hormone-care/hormone-care-hub';

export function HormoneCareSection({ patientId }: { patientId: string }) {
  return <HormoneCareHub mode="doctor" patientId={patientId} />;
}
