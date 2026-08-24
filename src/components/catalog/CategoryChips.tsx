'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { cn } from '@/lib/utils';

export interface Chip {
  slug: string;
  label: string;
}

export function CategoryChips({
  chips,
  paramKey,
}: {
  chips: Chip[];
  paramKey: string;
}) {
  const pathname = usePathname() ?? '';
  const params = useSearchParams();
  const active = params?.get(paramKey) ?? null;

  function hrefFor(slug: string | null): string {
    const sp = new URLSearchParams(params?.toString() ?? '');
    if (slug == null) sp.delete(paramKey);
    else sp.set(paramKey, slug);
    const q = sp.toString();
    return q ? `${pathname}?${q}` : pathname;
  }

  return (
    <div className="flex gap-1.5 overflow-x-auto scrollbar-hide px-4 py-3">
      <Link
        href={hrefFor(null)}
        className={cn(
          'shrink-0 px-3 py-1.5 rounded-full text-[12px] font-syne font-semibold border transition-colors',
          !active
            ? 'bg-brand-primary text-on-primary border-brand-primary'
            : 'bg-app-bg2 text-text-muted border-border-subtle hover:text-text-primary'
        )}
      >
        Tudo
      </Link>
      {chips.map((c) => {
        const on = active === c.slug;
        return (
          <Link
            key={c.slug}
            href={hrefFor(c.slug)}
            className={cn(
              'shrink-0 px-3 py-1.5 rounded-full text-[12px] font-syne font-semibold border transition-colors',
              on
                ? 'bg-brand-primary text-on-primary border-brand-primary'
                : 'bg-app-bg2 text-text-muted border-border-subtle hover:text-text-primary'
            )}
          >
            {c.label}
          </Link>
        );
      })}
    </div>
  );
}
