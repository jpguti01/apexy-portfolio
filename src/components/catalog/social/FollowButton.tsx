'use client';

import { useState, useTransition } from 'react';
import { motion } from 'framer-motion';
import { UserCheck, UserPlus } from 'lucide-react';
import { catalogFetch } from '@/lib/catalog/client';
import { cn } from '@/lib/utils';

/**
 * Catálogo Fase 2 — botão de Seguir/Seguindo otimista.
 *
 * Otimismo: alterna estado local antes da chamada e reverte caso o servidor
 * recuse. A fonte de verdade final é `now_following` do POST — quando presente
 * sobrescreve o estado para evitar drift entre abas que clicaram em paralelo.
 *
 * Acessibilidade: `aria-pressed` reflete o estado de toggle e `aria-label`
 * troca conforme o status para screen readers.
 */
interface Props {
  targetProfileId: string;
  initialFollowing: boolean;
  /** Quando o alvo é o próprio viewer; recomendamos ocultar via render do parent. */
  disabled?: boolean;
  onChange?: (now_following: boolean) => void;
  size?: 'sm' | 'md';
  variant?: 'primary' | 'subtle';
}

const SIZE_STYLES: Record<NonNullable<Props['size']>, string> = {
  sm: 'h-8 px-3 text-[12px] gap-1.5',
  md: 'h-10 px-4 text-[13px] gap-2',
};

const ICON_SIZE: Record<NonNullable<Props['size']>, number> = {
  sm: 14,
  md: 16,
};

export function FollowButton({
  targetProfileId,
  initialFollowing,
  disabled,
  onChange,
  size = 'md',
  variant = 'primary',
}: Props) {
  const [following, setFollowing] = useState(initialFollowing);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const onClick = () => {
    if (disabled || pending) return;
    setError(null);
    const optimistic = !following;
    setFollowing(optimistic);
    startTransition(async () => {
      try {
        const res = await catalogFetch('/api/catalog/follows', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ target_profile_id: targetProfileId }),
        });
        if (!res.ok) {
          setFollowing(!optimistic);
          const data = (await res.json().catch(() => ({}))) as { error?: string };
          setError(data.error ?? 'erro_seguir');
          return;
        }
        const data = (await res.json()) as { now_following?: boolean };
        if (typeof data.now_following === 'boolean') {
          setFollowing(data.now_following);
          onChange?.(data.now_following);
        } else {
          onChange?.(optimistic);
        }
      } catch {
        setFollowing(!optimistic);
        setError('erro_conexao');
      }
    });
  };

  const Icon = following ? UserCheck : UserPlus;
  const label = following ? 'Seguindo' : 'Seguir';

  // Variantes: 'primary' destaca o CTA quando o viewer ainda não segue;
  // após seguir adotamos visual mais sóbrio para não competir com o conteúdo.
  const palette =
    variant === 'subtle' || following
      ? 'bg-app-bg3 border-border-subtle text-text-primary hover:border-border-strong'
      : 'bg-brand-primary border-brand-primary text-on-primary hover:bg-brand-primary/90';

  return (
    <motion.button
      type="button"
      onClick={onClick}
      disabled={disabled || pending}
      aria-pressed={following}
      aria-label={following ? 'Deixar de seguir' : 'Seguir'}
      data-testid="follow-button"
      data-error={error ?? undefined}
      whileTap={disabled || pending ? undefined : { scale: 0.97 }}
      transition={{ type: 'spring', stiffness: 320, damping: 22 }}
      className={cn(
        'inline-flex items-center justify-center rounded-full border font-syne font-semibold transition-colors disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary/60 focus-visible:ring-offset-2 focus-visible:ring-offset-app-bg',
        SIZE_STYLES[size],
        palette
      )}
    >
      <Icon size={ICON_SIZE[size]} aria-hidden />
      <span>{label}</span>
    </motion.button>
  );
}
