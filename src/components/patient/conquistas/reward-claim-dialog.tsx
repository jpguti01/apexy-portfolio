'use client'

import { useState, useTransition } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X } from 'lucide-react'
import { PHYSICAL_SKUS, type ShirtSize } from '@/lib/rewards-engine/physical-skus'
import { cn } from '@/lib/utils'

interface Props {
  open: boolean
  rewardId: string | null
  sku: string | null
  onClose: () => void
  onSubmitted: () => void
}

const SIZES: ShirtSize[] = ['P', 'M', 'G', 'GG', 'XGG']

export function RewardClaimDialog({ open, rewardId, sku, onClose, onSubmitted }: Props) {
  const skuConfig = sku ? PHYSICAL_SKUS[sku] : null
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  const [form, setForm] = useState({
    recipient_name: '',
    cep: '',
    address: '',
    number: '',
    complement: '',
    neighborhood: '',
    city: '',
    state: '',
    phone: '',
    size: 'M' as ShirtSize,
    notes: '',
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!rewardId) return
    setError(null)

    startTransition(async () => {
      try {
        const res = await fetch('/api/rewards/claim', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            reward_id: rewardId,
            shipping: {
              ...form,
              size: skuConfig?.needsSize ? form.size : undefined,
            },
          }),
        })
        if (!res.ok) {
          const j = (await res.json().catch(() => ({}))) as { error?: string }
          throw new Error(j.error ?? 'Erro ao enviar')
        }
        onSubmitted()
        onClose()
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erro desconhecido')
      }
    })
  }

  return (
    <AnimatePresence>
      {open && skuConfig && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[150] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-app-bg2 border border-border-strong rounded-cardLg max-w-md w-full max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between p-5 border-b border-border-subtle">
              <div>
                <p className="font-syne text-[10px] font-bold tracking-[0.2em] uppercase text-brand-primary">Resgatar brinde</p>
                <h2 className="font-syne text-lg font-extrabold text-text-primary mt-0.5">{skuConfig.label}</h2>
                <p className="text-xs text-text-muted mt-1">{skuConfig.description}</p>
              </div>
              <button onClick={onClose} className="p-2 rounded-lg hover:bg-app-bg3 text-text-muted">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-3">
              <Field label="Nome de quem recebe" required>
                <input
                  type="text"
                  required
                  value={form.recipient_name}
                  onChange={(e) => setForm({ ...form, recipient_name: e.target.value })}
                  className="inp"
                />
              </Field>

              <div className="grid grid-cols-2 gap-3">
                <Field label="CEP" required>
                  <input
                    type="text"
                    required
                    value={form.cep}
                    onChange={(e) => setForm({ ...form, cep: e.target.value })}
                    placeholder="00000-000"
                    className="inp"
                  />
                </Field>
                <Field label="Telefone" required>
                  <input
                    type="tel"
                    required
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="(11) 99999-9999"
                    className="inp"
                  />
                </Field>
              </div>

              <Field label="Endereço (rua/avenida)" required>
                <input
                  type="text"
                  required
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  className="inp"
                />
              </Field>

              <div className="grid grid-cols-2 gap-3">
                <Field label="Número" required>
                  <input
                    type="text"
                    required
                    value={form.number}
                    onChange={(e) => setForm({ ...form, number: e.target.value })}
                    className="inp"
                  />
                </Field>
                <Field label="Complemento">
                  <input
                    type="text"
                    value={form.complement}
                    onChange={(e) => setForm({ ...form, complement: e.target.value })}
                    placeholder="Apto 12"
                    className="inp"
                  />
                </Field>
              </div>

              <Field label="Bairro" required>
                <input
                  type="text"
                  required
                  value={form.neighborhood}
                  onChange={(e) => setForm({ ...form, neighborhood: e.target.value })}
                  className="inp"
                />
              </Field>

              <div className="grid grid-cols-3 gap-3">
                <Field label="Cidade" required className="col-span-2">
                  <input
                    type="text"
                    required
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    className="inp"
                  />
                </Field>
                <Field label="UF" required>
                  <input
                    type="text"
                    required
                    maxLength={2}
                    value={form.state}
                    onChange={(e) => setForm({ ...form, state: e.target.value.toUpperCase() })}
                    placeholder="SP"
                    className="inp uppercase"
                  />
                </Field>
              </div>

              {skuConfig.needsSize && (
                <Field label="Tamanho da camiseta" required>
                  <div className="flex gap-2">
                    {SIZES.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setForm({ ...form, size: s })}
                        className={cn(
                          'flex-1 py-2 rounded-card font-syne text-xs font-bold transition-all',
                          form.size === s
                            ? 'bg-brand-primary text-on-primary'
                            : 'bg-app-bg3 border border-border-subtle text-text-muted hover:text-text-primary'
                        )}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </Field>
              )}

              <Field label="Observações">
                <textarea
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  rows={2}
                  placeholder="Algo que devemos saber sobre a entrega?"
                  className="inp resize-none"
                />
              </Field>

              {error && (
                <p className="text-xs text-brand-red bg-brand-red/10 border border-brand-red/30 rounded-card p-2">
                  {error}
                </p>
              )}

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 py-2.5 rounded-card font-syne text-xs font-bold border border-border-subtle text-text-muted hover:text-text-primary"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="flex-1 py-2.5 rounded-card font-syne text-xs font-bold bg-brand-primary text-on-primary hover:opacity-90 disabled:opacity-50"
                >
                  {isPending ? 'Enviando...' : 'Confirmar resgate'}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

function Field({ label, required, children, className }: { label: string; required?: boolean; children: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <label className="block text-[11px] font-bold tracking-wide text-text-muted mb-1">
        {label}{required && <span className="text-brand-red ml-0.5">*</span>}
      </label>
      {children}
    </div>
  )
}
