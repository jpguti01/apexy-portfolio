'use client'

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Check, X, Edit2, Plus } from 'lucide-react'
import type { MatchedItem, MealSlot, Confidence } from '@/lib/food-log/types'
import { ItemEditSheet } from './item-edit-sheet'

interface PreviewData {
  photo_path: string | null
  items: MatchedItem[]
  totals: { kcal: number; protein_g: number; carb_g: number; fat_g: number }
  confidence: Confidence
  meal_slot: MealSlot
}

const SLOT_LABEL: Record<MealSlot, string> = {
  cafe: 'Café',
  almoco: 'Almoço',
  lanche: 'Lanche',
  jantar: 'Jantar',
  outro: 'Outro',
}

export function PhotoPreview({
  data,
  onChange,
  onSave,
  onDiscard,
}: {
  data: PreviewData
  onChange: (d: PreviewData) => void
  onSave: (d: PreviewData) => void
  onDiscard: () => void
}) {
  const [editingIdx, setEditingIdx] = useState<number | null>(null)
  const [adding, setAdding] = useState(false)

  function recompute(items: MatchedItem[]): PreviewData {
    const totals = items.reduce(
      (a, i) => ({
        kcal: round1(a.kcal + i.kcal),
        protein_g: round1(a.protein_g + i.protein_g),
        carb_g: round1(a.carb_g + i.carb_g),
        fat_g: round1(a.fat_g + i.fat_g),
      }),
      { kcal: 0, protein_g: 0, carb_g: 0, fat_g: 0 },
    )
    return { ...data, items, totals }
  }

  function removeAt(i: number) {
    const items = data.items.filter((_, idx) => idx !== i)
    onChange(recompute(items))
  }

  function updateAt(i: number, patch: Partial<MatchedItem>) {
    const items = data.items.map((it, idx) => (idx === i ? { ...it, ...patch } : it))
    onChange(recompute(items))
  }

  function addItem(item: MatchedItem) {
    onChange(recompute([...data.items, item]))
    setAdding(false)
  }

  return (
    <div className="space-y-5">
      <div className="flex gap-1 p-1 bg-app-bg2 border border-[var(--color-border)] rounded-2xl overflow-x-auto">
        {(['cafe', 'almoco', 'lanche', 'jantar', 'outro'] as MealSlot[]).map((slot) => (
          <button
            key={slot}
            onClick={() => onChange({ ...data, meal_slot: slot })}
            className={`flex-shrink-0 px-4 py-2 rounded-xl text-xs font-syne font-bold transition-colors ${
              data.meal_slot === slot
                ? 'bg-brand-accent text-app-bg'
                : 'text-text-muted hover:text-text-primary'
            }`}
          >
            {SLOT_LABEL[slot]}
          </button>
        ))}
      </div>

      <div className="rounded-2xl border border-[var(--color-border)] bg-app-bg2 divide-y divide-[var(--color-hairline)]">
        {data.items.map((it, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.04 }}
            className="flex items-center gap-3 p-4"
          >
            <div className="flex-shrink-0">
              {it.origin === 'catalog' ? (
                <span className="w-6 h-6 rounded-full bg-brand-accent/20 flex items-center justify-center">
                  <Check size={12} className="text-brand-accent" />
                </span>
              ) : (
                <span className="w-6 h-6 rounded-full bg-[var(--material-control)] flex items-center justify-center text-[10px] text-text-muted">
                  ~
                </span>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-text-primary truncate">{it.name}</p>
              <p className="text-xs text-text-muted">
                {it.quantity_g}g · {Math.round(it.kcal)} kcal
              </p>
            </div>
            <button
              onClick={() => setEditingIdx(i)}
              className="p-2 rounded-lg text-text-muted hover:bg-[var(--material-control)] hover:text-text-primary"
              aria-label="Editar"
            >
              <Edit2 size={14} />
            </button>
            <button
              onClick={() => removeAt(i)}
              className="p-2 rounded-lg text-text-muted hover:bg-danger/10 hover:text-danger"
              aria-label="Remover"
            >
              <X size={14} />
            </button>
          </motion.div>
        ))}
        <button
          onClick={() => setAdding(true)}
          className="w-full flex items-center justify-center gap-2 p-3 text-xs font-syne font-bold text-brand-accent hover:bg-[var(--material-control)] transition-colors"
        >
          <Plus size={14} /> Adicionar item
        </button>
      </div>

      <div className="rounded-2xl border border-brand-accent/30 bg-gradient-to-br from-brand-accent/10 to-transparent p-5">
        <p className="text-xs text-text-muted uppercase tracking-wider font-syne font-bold mb-1">
          Total
        </p>
        <AnimatedNumber value={data.totals.kcal} suffix=" kcal" />
        <p className="mt-2 text-xs text-text-muted">
          {data.totals.protein_g}g P · {data.totals.carb_g}g C · {data.totals.fat_g}g G
        </p>
      </div>

      <div className="flex gap-2">
        <button
          onClick={onDiscard}
          className="flex-1 py-3.5 rounded-2xl border border-[var(--color-border)] text-text-muted font-syne font-bold text-sm hover:bg-[var(--material-control)] transition-colors"
        >
          Descartar
        </button>
        <button
          onClick={() => onSave(data)}
          className="flex-[2] py-3.5 rounded-2xl bg-brand-accent text-app-bg font-syne font-extrabold text-sm hover:opacity-90 transition-opacity"
        >
          Salvar refeição
        </button>
      </div>

      {editingIdx !== null && (
        <ItemEditSheet
          item={data.items[editingIdx]}
          onSave={(patch) => {
            updateAt(editingIdx, patch)
            setEditingIdx(null)
          }}
          onClose={() => setEditingIdx(null)}
        />
      )}
      {adding && (
        <ItemEditSheet
          item={{
            name: '',
            quantity_g: 100,
            kcal: 0,
            protein_g: 0,
            carb_g: 0,
            fat_g: 0,
            content_item_id: null,
            origin: 'manual',
          }}
          onSave={addItem}
          onClose={() => setAdding(false)}
        />
      )}
    </div>
  )
}

function AnimatedNumber({ value, suffix }: { value: number; suffix: string }) {
  const [display, setDisplay] = useState(value)

  useEffect(() => {
    const start = display
    const target = value
    if (start === target) return
    const dur = 600
    const t0 = performance.now()
    let raf = 0
    function tick(t: number) {
      const p = Math.min(1, (t - t0) / dur)
      setDisplay(Math.round(start + (target - start) * easeOut(p)))
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value])

  return (
    <p className="font-syne text-3xl font-extrabold text-text-primary">
      {display}
      {suffix}
    </p>
  )
}

function easeOut(t: number) {
  return 1 - Math.pow(1 - t, 3)
}
function round1(n: number) {
  return Math.round(n * 10) / 10
}
