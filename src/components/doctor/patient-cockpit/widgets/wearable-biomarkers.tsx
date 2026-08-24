'use client';

import Link from 'next/link';
import { Watch, Moon, Dumbbell, Activity } from 'lucide-react';
import type { CheckinRow } from '@/lib/adesao/score';

type Props = {
  connected: boolean;
  recentCheckins: CheckinRow[];   // últimos 7d
};

function avg<T>(rows: T[], pick: (r: T) => number | null): number | null {
  const vals = rows.map(pick).filter((v): v is number => v !== null);
  if (vals.length === 0) return null;
  return vals.reduce((a, b) => a + b, 0) / vals.length;
}
function fmtSleep(h: number | null): string {
  if (h === null) return '—';
  const hh = Math.floor(h);
  const mm = Math.round((h - hh) * 60);
  return `${hh}h${mm.toString().padStart(2, '0')}`;
}

export function WearableBiomarkers({ connected, recentCheckins }: Props) {
  if (!connected) {
    return (
      <div data-design="2.0" className="bg-surface rounded-card border border-[var(--color-border)] p-4 md:p-5">
        <h3 className="text-[9px] font-semibold text-text-muted/70 uppercase tracking-widest mb-3">— Biomarcadores · wearable</h3>
        <div className="flex flex-col items-center text-center py-4 gap-3">
          <Watch size={28} className="text-text-muted/60" />
          <p className="text-xs text-text-muted max-w-[220px]">
            Conecte um wearable do paciente para ver biomarcadores em tempo real.
          </p>
          <Link href="/apex" className="text-xs bg-brand-primary text-on-primary rounded-input px-3 py-1.5 font-medium">
            Conectar dispositivo
          </Link>
        </div>
      </div>
    );
  }

  const sources = recentCheckins.filter(c =>
    c.source === 'wearable' || c.source === 'apple_health' || c.source === 'google_fit'
  );
  const avgSleep = avg(sources, r => r.sleep_hours);
  const trainedDays = sources.filter(r => r.trained === true).length;

  return (
    <div data-design="2.0" className="bg-surface rounded-card border border-[var(--color-border)] p-4 md:p-5">
      <h3 className="text-[9px] font-semibold text-text-muted/70 uppercase tracking-widest mb-3">— Biomarcadores · wearable</h3>
      <ul className="space-y-3">
        <Bio Icon={Moon}     label="Sono médio (7d)"     value={fmtSleep(avgSleep)} />
        <Bio Icon={Dumbbell} label="Treinos completados" value={`${trainedDays}/7`} />
        <Bio Icon={Activity} label="Sincronia Apexy Connect"  value={sources.length > 0 ? '✓ Ativa' : '—'} />
      </ul>
      <p className="text-[10px] text-text-muted/60 mt-4">
        Biomarcadores granulares aparecem conforme a integração do dispositivo enviar novos sinais.
      </p>
    </div>
  );
}

function Bio({ Icon, label, value }: { Icon: typeof Watch; label: string; value: string }) {
  return (
    <li className="flex items-center justify-between gap-2 text-xs">
      <span className="flex items-center gap-1.5 text-text-muted"><Icon size={12} />{label}</span>
      <span className="text-text-primary font-medium">{value}</span>
    </li>
  );
}
