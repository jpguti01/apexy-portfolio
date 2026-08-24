'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Leaf } from 'lucide-react'
import { type MatchedItem, suggestsAdLibitum } from '@/lib/food-log/types'

export function ItemEditSheet({
  item,
  onSave,
  onClose,
}: {
  item: MatchedItem
  onSave: (item: MatchedItem) => void
  onClose: () => void
}) {
  const [draft, setDraft] = useState<MatchedItem>(item)

  // Sugestão automática de "à vontade" para saladas/folhas, mas só se o usuário
  // ainda não decidiu (não toca o estado se já tiver flag explícita).
  useEffect(() => {
    if (item.is_ad_libitum === undefined && suggestsAdLibitum(item.name)) {
      setDraft((d) => ({ ...d, is_ad_libitum: true, quantity_g: 0, kcal: 0, protein_g: 0, carb_g: 0, fat_g: 0 }))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item.name])

  const isAdLib = !!draft.is_ad_libitum

  function toggleAdLib() {
    setDraft((d) => {
      const next = !d.is_ad_libitum
      if (next) {
        return { ...d, is_ad_libitum: true, quantity_g: 0, kcal: 0, protein_g: 0, carb_g: 0, fat_g: 0 }
      }
      return { ...d, is_ad_libitum: false }
    })
  }

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 bg-black/60 flex items-end md:items-center justify-center p-0 md:p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ y: '100%' }}
          animate={{ y: 0 }}
          exit={{ y: '100%' }}
          transition={{ type: 'spring', stiffness: 380, damping: 32 }}
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-md bg-app-bg border-t md:border border-[var(--color-border)] rounded-t-3xl md:rounded-3xl p-5 space-y-4"
        >
          <h3 className="font-syne text-lg font-extrabold text-text-primary">Editar item</h3>
          <TextField label="Nome" value={draft.name} onChange={(v) => setDraft({ ...draft, name: v })} />

          {/* Toggle "À vontade" */}
          <button
            type="button"
            onClick={toggleAdLib}
            aria-pressed={isAdLib}
            className={`w-full flex items-center justify-between gap-3 p-3 rounded-2xl border transition-colors ${
              isAdLib
                ? 'border-brand-primary/40 bg-brand-primary/10'
                : 'border-[var(--color-border)] bg-app-bg2 hover:bg-app-bg3'
            }`}
          >
            <div className="flex items-center gap-3 text-left">
              <Leaf size={18} className={isAdLib ? 'text-brand-primary' : 'text-text-muted'} />
              <div>
                <p className={`text-sm font-semibold ${isAdLib ? 'text-brand-primary' : 'text-text-primary'}`}>
                  À vontade
                </p>
                <p className="text-[11px] text-text-muted">
                  Saladas, folhas verdes — sem limite de quantidade.
                </p>
              </div>
            </div>
            <div
              className={`w-10 h-5.5 rounded-full transition-colors relative flex-shrink-0 ${
                isAdLib ? 'bg-brand-primary' : 'bg-app-bg3'
              }`}
              style={{ height: '22px' }}
            >
              <span
                className={`block w-4 h-4 rounded-full bg-white absolute top-1 transition-transform ${
                  isAdLib ? 'translate-x-5' : 'translate-x-1'
                }`}
              />
            </div>
          </button>

          {!isAdLib && (
            <>
              <NumberField
                label="Quantidade (g)"
                value={draft.quantity_g}
                onChange={(v) => setDraft({ ...draft, quantity_g: v })}
              />
              <NumberField
                label="Calorias"
                value={draft.kcal}
                onChange={(v) => setDraft({ ...draft, kcal: v })}
              />
              <div className="grid grid-cols-3 gap-2">
                <NumberField label="P" value={draft.protein_g} onChange={(v) => setDraft({ ...draft, protein_g: v })} />
                <NumberField label="C" value={draft.carb_g} onChange={(v) => setDraft({ ...draft, carb_g: v })} />
                <NumberField label="G" value={draft.fat_g} onChange={(v) => setDraft({ ...draft, fat_g: v })} />
              </div>
            </>
          )}

          <div className="flex gap-2 pt-2">
            <button
              onClick={onClose}
              className="flex-1 py-3 rounded-2xl border border-[var(--color-border)] text-text-muted font-bold text-sm"
            >
              Cancelar
            </button>
            <button
              onClick={() =>
                onSave({
                  ...draft,
                  origin: draft.content_item_id ? draft.origin : 'manual',
                })
              }
              disabled={!draft.name.trim()}
              className="flex-1 py-3 rounded-2xl bg-brand-accent text-app-bg font-bold text-sm disabled:opacity-50"
            >
              Salvar
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}

function TextField({
  label,
  value,
  onChange,
}: {
  label: string
  value: string
  onChange: (v: string) => void
}) {
  return (
    <label className="block">
      <span className="text-xs text-text-muted block mb-1">{label}</span>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-3 py-2.5 rounded-xl bg-app-bg2 border border-[var(--color-border)] text-sm text-text-primary"
      />
    </label>
  )
}

function NumberField({
  label,
  value,
  onChange,
}: {
  label: string
  value: number
  onChange: (v: number) => void
}) {
  return (
    <label className="block">
      <span className="text-xs text-text-muted block mb-1">{label}</span>
      <input
        type="number"
        inputMode="decimal"
        value={value}
        min={0}
        onChange={(e) => onChange(Math.max(0, Number(e.target.value) || 0))}
        className="w-full px-3 py-2.5 rounded-xl bg-app-bg2 border border-[var(--color-border)] text-sm text-text-primary"
      />
    </label>
  )
}
