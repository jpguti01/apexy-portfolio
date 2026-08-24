'use client'

import { useState } from 'react'
import Link from 'next/link'

interface Liker {
  user_id: string
  name: string
  avatar_url: string | null
}

function getInitials(name: string): string {
  return name.split(' ').filter(Boolean).map(w => w[0]).join('').slice(0, 2).toUpperCase() || 'A'
}

const COLLAPSED_LIMIT = 8

export function LikesPreview({ likers }: { likers: Liker[] }) {
  const [expanded, setExpanded] = useState(false)
  const visible = expanded ? likers : likers.slice(0, COLLAPSED_LIMIT)
  const hidden = likers.length - visible.length

  return (
    <div className="flex flex-wrap gap-2">
      {visible.map(l => (
        <Link
          key={l.user_id}
          href={`/voce/${l.user_id}`}
          className="inline-flex items-center gap-2 pl-1 pr-3 py-1 rounded-full bg-[var(--material-card)] border border-[var(--color-border)] hover:border-[var(--color-border-mid)] transition-colors"
        >
          {l.avatar_url ? (

            <img
              src={l.avatar_url}
              alt={l.name}
              className="w-6 h-6 rounded-full object-cover"
            />
          ) : (
            <div className="w-6 h-6 rounded-full bg-brand-primary-soft-10 border border-brand-primary-soft-30 flex items-center justify-center">
              <span className="font-syne font-extrabold text-brand-primary text-[9px]">
                {getInitials(l.name)}
              </span>
            </div>
          )}
          <span className="text-[12px] text-text-primary truncate max-w-[120px]">{l.name}</span>
        </Link>
      ))}
      {hidden > 0 && (
        <button
          type="button"
          onClick={() => setExpanded(true)}
          className="inline-flex items-center px-3 py-1 rounded-full bg-[var(--material-card)] border border-[var(--color-border)] hover:border-[var(--color-border-mid)] text-[12px] text-text-muted hover:text-text-primary transition-colors"
        >
          +{hidden}
        </button>
      )}
    </div>
  )
}
