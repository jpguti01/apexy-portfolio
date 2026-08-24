'use client';

import { useEffect, useState } from 'react';

type Props = {
  value: number;        // 0-100
  size?: number;        // default 96
  label?: string;       // default "ADESÃO"
};

export function AdherenceGauge({ value, size = 96, label = 'ADESÃO' }: Props) {
  const clamped = Math.max(0, Math.min(100, value));
  const radius = (size - 12) / 2;
  const cx = size / 2;
  const cy = size / 2;
  const circumference = 2 * Math.PI * radius;
  const targetOffset = circumference - (clamped / 100) * circumference;

  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    if (reduced) {
      setMounted(true);
      return;
    }
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} aria-label={`${label}: ${clamped}%`}>
        <circle
          cx={cx} cy={cy} r={radius}
          fill="none"
          stroke="var(--color-border-mid)"
          strokeOpacity={0.3}
          strokeWidth={5}
        />
        <circle
          cx={cx} cy={cy} r={radius}
          fill="none"
          stroke="var(--color-primary)"
          strokeWidth={5}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={mounted ? targetOffset : circumference}
          style={{ transition: 'stroke-dashoffset 800ms cubic-bezier(0.16, 1, 0.3, 1)' }}
          transform={`rotate(-90 ${cx} ${cy})`}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-syne font-bold text-text-primary text-lg leading-none" style={{ letterSpacing: '0' }}>
          {clamped}%
        </span>
        <span className="text-[8px] uppercase tracking-widest text-text-muted/70 mt-0.5">{label}</span>
      </div>
    </div>
  );
}
