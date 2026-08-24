'use client';

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { TourOverlay } from './tour-overlay';
import { PATIENT_STEPS, DOCTOR_STEPS } from '@/lib/tutorial/steps';

interface Props {
  /** True quando o usuário ainda não concluiu/pulou o tour */
  needsTour: boolean;
  audience: 'patient' | 'doctor';
}

/**
 * Abre o tour apenas quando ?tour=1 esta na URL.
 * Mantemos needsTour no contrato para o layout decidir outros estados de onboarding.
 */
export function TourMount({ needsTour, audience }: Props) {
  const searchParams = useSearchParams();
  const forceTour = searchParams.get('tour') === '1';
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (forceTour) {
      // pequeno delay pra rota render terminar
      const t = setTimeout(() => setOpen(true), 250);
      return () => clearTimeout(t);
    }
    setOpen(false);
  }, [forceTour, needsTour]);

  const steps = audience === 'doctor' ? DOCTOR_STEPS : PATIENT_STEPS;

  return <TourOverlay steps={steps} open={open} onClose={() => setOpen(false)} />;
}
