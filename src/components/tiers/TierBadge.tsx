import { Crown, Sparkles, Zap, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Tier } from '@/lib/tiers';

interface Props {
  tier: Tier;
  size?: 'sm' | 'md';
  showIcon?: boolean;
}

const CONFIG: Record<Tier, { label: string; className: string; icon: LucideIcon }> = {
  free: {
    label: 'Free',
    className: 'bg-[var(--material-active)] text-text-muted border-[var(--color-border)]',
    icon: Zap,
  },
  pro: {
    label: 'Pro',
    className: 'bg-[#d4f56a]/15 text-[#d4f56a] border-[#d4f56a]/30',
    icon: Sparkles,
  },
  master: {
    label: 'Master',
    className:
      'bg-gradient-to-r from-[#a855f7]/20 to-[#9cc84a]/15 text-text-primary border-[#a855f7]/40',
    icon: Crown,
  },
};

export function TierBadge({ tier, size = 'sm', showIcon = true }: Props) {
  const cfg = CONFIG[tier];
  const Icon = cfg.icon;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-badge border font-semibold tracking-wide',
        size === 'sm' ? 'text-[10px] px-2 py-0.5' : 'text-xs px-2.5 py-1',
        cfg.className
      )}
    >
      {showIcon && <Icon size={size === 'sm' ? 9 : 11} strokeWidth={2} />}
      {cfg.label}
    </span>
  );
}
