'use client';

import type { LucideIcon } from 'lucide-react';
import { ExternalLink } from 'lucide-react';
import Link from 'next/link';

type HelpMenuItemProps = {
  icon: LucideIcon;
  label: string;
  /** Mostra bolinha laranja (entries não vistas). */
  showNewBadge?: boolean;
  newCount?: number;
  newBadgeLabel?: string;
  /** Texto pequeno a direita (ex: atalho "?", contador ou status). */
  trailing?: React.ReactNode;
  /** Quando href está setado, vira link. Default: external (target=_blank). */
  href?: string;
  /** Quando true, navega in-app (Next Link) sem abrir nova aba. */
  internal?: boolean;
  onClick?: () => void;
  disabled?: boolean;
  ariaLabel?: string;
};

export function HelpMenuItem({
  icon: Icon,
  label,
  showNewBadge,
  newCount,
  newBadgeLabel,
  trailing,
  href,
  internal,
  onClick,
  disabled,
  ariaLabel,
}: HelpMenuItemProps) {
  const baseClass =
    'flex w-full items-center gap-3 px-4 py-2.5 text-sm text-left transition-colors';
  const interactiveClass = disabled
    ? 'text-text-muted/50 cursor-not-allowed'
    : 'text-text-primary hover:bg-[var(--material-control)]';

  const content = (
    <>
      <Icon size={16} className="flex-shrink-0 text-text-muted" strokeWidth={1.8} />
      <span className="flex-1 truncate">{label}</span>
      {showNewBadge && newCount ? (
        <span
          className="flex h-5 min-w-5 flex-shrink-0 items-center justify-center rounded-full bg-brand-primary px-1.5 text-[10px] font-black leading-none text-on-primary shadow-[0_0_16px_rgb(var(--color-primary-rgb)/0.45)]"
          aria-label={newBadgeLabel ?? `${newCount} novidades nao vistas`}
        >
          {newCount > 9 ? '9+' : newCount}
        </span>
      ) : showNewBadge ? (
        <span
          className="h-1.5 w-1.5 flex-shrink-0 rounded-full bg-orange-500"
          aria-label="novo"
        />
      ) : null}
      {trailing && (
        <span className="flex-shrink-0 text-[10px] text-text-muted">{trailing}</span>
      )}
      {href && !disabled && !internal && (
        <ExternalLink size={12} className="flex-shrink-0 text-text-muted/60" />
      )}
    </>
  );

  if (href && !disabled) {
    if (internal) {
      return (
        <Link
          role="menuitem"
          href={href}
          aria-label={ariaLabel ?? label}
          onClick={onClick}
          className={`${baseClass} ${interactiveClass}`}
        >
          {content}
        </Link>
      );
    }
    return (
      <a
        role="menuitem"
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={ariaLabel ?? label}
        onClick={onClick}
        className={`${baseClass} ${interactiveClass}`}
      >
        {content}
      </a>
    );
  }

  return (
    <button
      type="button"
      role="menuitem"
      onClick={disabled ? undefined : onClick}
      disabled={disabled}
      aria-disabled={disabled || undefined}
      aria-label={ariaLabel ?? label}
      tabIndex={disabled ? -1 : 0}
      className={`${baseClass} ${interactiveClass}`}
    >
      {content}
    </button>
  );
}
