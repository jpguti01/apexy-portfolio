'use client'

import { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { compressImage } from '@/lib/food-log/client-compress'
import type { FoodLogTier } from '@/lib/food-log/limits'
import type { MatchedItem, MealSlot, Confidence } from '@/lib/food-log/types'
import { PhotoCapture } from './photo-capture'
import { PhotoAnalyzing } from './photo-analyzing'
import { PhotoPreview } from './photo-preview'
import { UpgradePaywall } from './upgrade-paywall'

interface PreviewData {
  photo_path: string | null
  items: MatchedItem[]
  totals: { kcal: number; protein_g: number; carb_g: number; fat_g: number }
  confidence: Confidence
  meal_slot: MealSlot
}

type State =
  | { kind: 'capture' }
  | { kind: 'analyzing' }
  | { kind: 'preview'; data: PreviewData }
  | { kind: 'no_food' }
  | { kind: 'error'; message: string }

interface Props {
  tier: FoodLogTier
  quota: number
  remaining: number
}

export function FotoExperience({ tier, quota, remaining }: Props) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [state, setState] = useState<State>({ kind: 'capture' })
  const [editedBeforeSave, setEditedBeforeSave] = useState(false)

  useEffect(() => {
    if (searchParams.get('from') !== 'chat') return
    try {
      const raw = sessionStorage.getItem('apex_pending_analysis')
      if (!raw) return
      sessionStorage.removeItem('apex_pending_analysis')
      const data = JSON.parse(raw) as PreviewData
      // Mesmo override do ?slot=<id> no path "from chat"
      const slotParam = searchParams.get('slot')
      const VALID_SLOTS: MealSlot[] = ['cafe', 'almoco', 'lanche', 'jantar', 'outro']
      if (slotParam && (VALID_SLOTS as string[]).includes(slotParam)) {
        data.meal_slot = slotParam as MealSlot
      }
      setState({ kind: 'preview', data })
    } catch {}
  }, [searchParams])

  if (remaining <= 0) {
    return <UpgradePaywall tier={tier} quota={quota} />
  }

  async function handleFile(file: File) {
    setState({ kind: 'analyzing' })
    try {
      const blob = await compressImage(file)
      const fd = new FormData()
      fd.append('photo', blob, 'meal.jpg')

      const res = await fetch('/api/food-logs/analyze', { method: 'POST', body: fd })
      if (res.status === 422) {
        setState({ kind: 'no_food' })
        return
      }
      if (res.status === 429) {
        router.refresh()
        return
      }
      if (!res.ok) {
        setState({ kind: 'error', message: 'Não consegui processar essa foto. Tenta de novo.' })
        return
      }
      const data = (await res.json()) as PreviewData
      // Override meal_slot do AI se ?slot=<id> válido foi passado na URL
      const slotParam = searchParams.get('slot')
      const VALID_SLOTS: MealSlot[] = ['cafe', 'almoco', 'lanche', 'jantar', 'outro']
      if (slotParam && (VALID_SLOTS as string[]).includes(slotParam)) {
        data.meal_slot = slotParam as MealSlot
      }
      setState({ kind: 'preview', data })
    } catch (err) {
      console.error(err)
      setState({ kind: 'error', message: (err as Error).message })
    }
  }

  async function handleSave(updated: PreviewData) {
    const res = await fetch('/api/food-logs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        photo_path: updated.photo_path,
        meal_slot: updated.meal_slot,
        items: updated.items,
        notes: null,
        confidence: updated.confidence,
        source: 'photo',
        edited_before_save: editedBeforeSave,
      }),
    })
    if (!res.ok) {
      setState({ kind: 'error', message: 'Não consegui salvar. Tenta de novo.' })
      return
    }
    router.push('/hoje?meal_logged=1')
  }

  return (
    <div className="flex-1 px-5 py-6">
      {state.kind === 'capture' && (
        <PhotoCapture onFile={handleFile} remaining={remaining} quota={quota} />
      )}
      {state.kind === 'analyzing' && <PhotoAnalyzing />}
      {state.kind === 'preview' && (
        <PhotoPreview
          data={state.data}
          onChange={(d) => {
            setEditedBeforeSave(true)
            setState({ kind: 'preview', data: d })
          }}
          onSave={handleSave}
          onDiscard={() => setState({ kind: 'capture' })}
        />
      )}
      {state.kind === 'no_food' && (
        <EmptyState
          title="Não consegui identificar alimentos"
          subtitle="Tenta uma foto mais próxima e bem iluminada."
          actionLabel="Tirar outra"
          onAction={() => setState({ kind: 'capture' })}
        />
      )}
      {state.kind === 'error' && (
        <EmptyState
          title="Algo deu errado"
          subtitle={state.message}
          actionLabel="Tentar de novo"
          onAction={() => setState({ kind: 'capture' })}
        />
      )}
    </div>
  )
}

function EmptyState({
  title,
  subtitle,
  actionLabel,
  onAction,
}: {
  title: string
  subtitle: string
  actionLabel: string
  onAction: () => void
}) {
  return (
    <div className="text-center py-16">
      <p className="font-syne text-lg font-extrabold text-text-primary">{title}</p>
      <p className="mt-2 text-sm text-text-muted max-w-xs mx-auto">{subtitle}</p>
      <button
        onClick={onAction}
        className="mt-6 px-6 py-3 rounded-2xl bg-brand-accent text-app-bg font-syne font-extrabold text-sm hover:opacity-90 transition-opacity"
      >
        {actionLabel}
      </button>
    </div>
  )
}
