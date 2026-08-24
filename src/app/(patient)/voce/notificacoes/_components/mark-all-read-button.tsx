'use client'

import { useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { CheckCheck } from 'lucide-react'
import { markAllReadAction } from '../actions'

export function MarkAllReadButton() {
  const router = useRouter()
  const [pending, start] = useTransition()

  return (
    <button
      type="button"
      onClick={() =>
        start(async () => {
          await markAllReadAction()
          router.refresh()
        })
      }
      disabled={pending}
      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-syne font-bold text-brand-primary bg-brand-primary-soft-10 border border-brand-primary-soft-30 hover:bg-brand-primary-soft-15 transition-colors disabled:opacity-50"
    >
      <CheckCheck size={12} />
      Marcar todas
    </button>
  )
}
