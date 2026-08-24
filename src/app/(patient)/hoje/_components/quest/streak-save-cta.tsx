'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Shield } from 'lucide-react'
import type { StreakSaveEligibility } from '@/lib/streak-protection'
import {
  StreakSaveExplainerModal,
  StreakSaveSuccessToast,
} from '@/components/patient/streak/streak-save-modals'

interface Props {
  eligibility: StreakSaveEligibility
}

export function StreakSaveCTA({ eligibility }: Props) {
  const router = useRouter()
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showExplainer, setShowExplainer] = useState(false)
  const [showSuccess, setShowSuccess] = useState(false)
  const [savesRemaining, setSavesRemaining] = useState(0)

  if (!eligibility.canSave) return null

  const handleRedeem = async () => {
    setSubmitting(true)
    setError(null)
    const res = await fetch('/api/streak-saves/redeem', { method: 'POST' })
    setSubmitting(false)
    if (!res.ok) {
      const body = await res.json().catch(() => ({}))
      setError(body.error ?? 'Falha ao salvar streak')
      return
    }
    setShowExplainer(false)
    setSavesRemaining(eligibility.monthlyCap - eligibility.savesUsedThisMonth - 1)
    setShowSuccess(true)
    router.refresh()
  }

  return (
    <>
      <div className="mt-2 pt-2 border-t border-white/5">
        <button
          onClick={() => setShowExplainer(true)}
          disabled={submitting}
          className="w-full inline-flex items-center justify-center gap-1.5 text-[11px] font-syne font-bold text-amber-400 hover:text-amber-300 transition-colors disabled:opacity-50"
        >
          <Shield size={12} />
          {submitting
            ? 'Salvando...'
            : `Salvar streak (${eligibility.costTokens} tokens)`}
        </button>
        {error && (
          <p className="text-[10px] text-brand-red mt-1 text-center">{error}</p>
        )}
      </div>
      <StreakSaveExplainerModal
        open={showExplainer}
        onClose={() => setShowExplainer(false)}
        onConfirm={handleRedeem}
        costTokens={eligibility.costTokens ?? 0}
        tokensBalance={eligibility.tokensBalance}
        submitting={submitting}
      />
      <StreakSaveSuccessToast
        open={showSuccess}
        onClose={() => setShowSuccess(false)}
        savesRemaining={savesRemaining}
      />
    </>
  )
}
