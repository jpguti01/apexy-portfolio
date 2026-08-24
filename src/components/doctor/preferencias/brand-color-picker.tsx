'use client';

import { useEffect, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { applyAccentColor, DEFAULT_BRAND_ACCENT, isValidAccentHex } from '@/components/theme/accent-color-bridge';

const PRESETS = [
  { name: 'Lime Apexy', value: '#d4f56a' },
  { name: 'Laranja', value: '#f5874a' },
  { name: 'Roxo', value: '#b57cf5' },
];

interface Props {
  doctorId: string;
  initialColor: string | null;
}

export function BrandColorPicker({ doctorId, initialColor }: Props) {
  const router = useRouter();
  const [color, setColor] = useState(isValidAccentHex(initialColor) ? initialColor.toLowerCase() : DEFAULT_BRAND_ACCENT);
  const [isPending, startTransition] = useTransition();
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    applyAccentColor(color);
  }, [color]);

  async function persist(newColor: string) {
    if (!isValidAccentHex(newColor)) {
      setError('Use um hex valido, ex: #d4f56a.');
      return;
    }

    const normalized = newColor.toLowerCase();
    setError(null);
    setColor(normalized);
    applyAccentColor(normalized);

    startTransition(() => {
      void (async () => {
        const supabase = createClient();
        const { error: err } = await supabase
          .from('doctor_settings')
          .upsert(
            { doctor_id: doctorId, accent_color: normalized, updated_at: new Date().toISOString() },
            { onConflict: 'doctor_id' },
          );

        if (err) {
          setError(err.message);
          return;
        }

        router.refresh();
        setSaved(true);
        setTimeout(() => setSaved(false), 2000);
      })();
    });
  }

  return (
    <div className="space-y-3">
      <div>
        <label className="block text-[10px] font-syne font-bold uppercase tracking-widest text-text-muted mb-2">
          Cor de destaque da marca
        </label>
        <p className="text-xs text-text-muted mb-3">
          Aplica nos botoes, foco, destaques da plataforma e PDFs enviados aos pacientes.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {PRESETS.map((p) => {
          const selected = color.toLowerCase() === p.value.toLowerCase();
          return (
            <button
              key={p.value}
              type="button"
              onClick={() => void persist(p.value)}
              className="h-10 w-10 rounded-full border-2 transition-transform active:scale-95"
              style={{
                backgroundColor: p.value,
                borderColor: selected ? 'var(--color-text)' : 'transparent',
                boxShadow: selected ? `0 0 0 3px ${p.value}44` : undefined,
              }}
              title={p.name}
            />
          );
        })}
      </div>

      <div className="flex items-center gap-2">
        <input
          type="text"
          value={color}
          onChange={(e) => {
            const value = e.target.value;
            if (/^#[0-9a-fA-F]{0,6}$/.test(value) || value === '') setColor(value);
          }}
          onBlur={() => {
            if (isValidAccentHex(color)) void persist(color);
          }}
          placeholder={DEFAULT_BRAND_ACCENT}
          maxLength={7}
          className="w-28 rounded-input border border-[var(--color-border)] bg-app-bg2 px-3 py-2 font-mono text-sm text-text-primary outline-none focus:border-brand-primary"
        />
        <div className="h-10 w-10 rounded-full border" style={{ backgroundColor: color, borderColor: 'var(--color-border)' }} />
        {isPending && <span className="text-xs text-text-muted">Salvando...</span>}
        {saved && <span className="text-xs text-brand-primary">Salvo OK</span>}
        {error && <span className="text-xs text-brand-red">{error}</span>}
      </div>
    </div>
  );
}
