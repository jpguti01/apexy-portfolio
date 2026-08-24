'use client';

import { useCountUp } from '@/hooks/use-count-up';

type Props = {
  value: number;
  prefix?: string;
  suffix?: string;
  format?: 'pt-BR' | 'plain';
  durationMs?: number;
};

export function CountUp({ value, prefix = '', suffix = '', format = 'pt-BR', durationMs }: Props) {
  const animated = useCountUp(value, durationMs);
  const formatted = format === 'pt-BR' ? animated.toLocaleString('pt-BR') : String(animated);
  return <>{prefix}{formatted}{suffix}</>;
}
