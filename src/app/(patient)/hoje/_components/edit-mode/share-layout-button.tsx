'use client'

import { AnimatePresence, motion } from 'framer-motion'
import { Share2, Loader2, Check, X } from 'lucide-react'
import { useState } from 'react'
import { useEditMode } from './edit-mode-provider'

/**
 * "Compartilhar layout" — publica layout atual como template público.
 * Inputs: nome + descrição. Modal contextual no pill superior.
 */
export function ShareLayoutButton() {
  const { layout } = useEditMode()
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [success, setSuccess] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  async function handlePublish() {
    if (name.trim().length < 3) {
      setErr('Nome precisa ter 3+ caracteres')
      return
    }
    setSubmitting(true)
    setErr(null)
    try {
      const res = await fetch('/api/dashboard-layout/templates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim() || undefined,
          layout: {
            panels: layout.map((p) => ({
              id: p.id,
              hidden: p.hidden,
              slot_index: p.slot_index,
              col_span: p.col_span,
              row_span: p.row_span,
              col_start: p.col_start,
              row_start: p.row_start,
            })),
            version: 3,
          },
          is_public: true,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.detail ?? data.error ?? 'falha')
      setSuccess(true)
      setTimeout(() => {
        setOpen(false)
        setSuccess(false)
        setName('')
        setDescription('')
      }, 1400)
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        aria-label="Compartilhar layout"
        title="Publicar layout como template público"
        className="
          h-7 px-2.5 rounded-full
          flex items-center gap-1.5
          text-[11px] font-medium
          text-white/70 hover:text-white hover:bg-white/10
          transition
        "
      >
        <Share2 className="size-3.5" strokeWidth={2.5} />
        <span className="hidden lg:inline">Compartilhar</span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[80] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
            onClick={() => !submitting && setOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.92, y: 8, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.92, y: 8, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 400, damping: 28 }}
              onClick={(e) => e.stopPropagation()}
              className="
                w-full max-w-md
                rounded-2xl
                bg-[var(--color-bg,#1a1a1f)]
                border border-white/15
                shadow-2xl
                p-5
              "
            >
              <div className="flex items-center gap-3 mb-4">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-primary/15 text-brand-primary">
                  <Share2 className="size-4" strokeWidth={2.2} />
                </span>
                <h2 className="text-base font-semibold text-white">Compartilhar layout</h2>
                <button
                  onClick={() => !submitting && setOpen(false)}
                  className="ml-auto text-white/40 hover:text-white"
                >
                  <X className="size-4" />
                </button>
              </div>

              {success ? (
                <div className="py-8 flex flex-col items-center text-center">
                  <div className="h-12 w-12 rounded-full bg-brand-primary/20 flex items-center justify-center mb-3">
                    <Check className="size-6 text-brand-primary" strokeWidth={3} />
                  </div>
                  <p className="text-sm font-semibold text-white">Layout publicado!</p>
                  <p className="text-xs text-white/55 mt-1">Outros pacientes podem aplicar agora.</p>
                </div>
              ) : (
                <>
                  <p className="text-xs text-white/55 mb-3 leading-snug">
                    Seu layout vira template público. Outros pacientes podem copiar e usar.
                  </p>
                  <label className="block text-[10px] font-mono uppercase tracking-wider text-white/40 mb-1">
                    Nome
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    maxLength={60}
                    placeholder="Ex: Foco em hipertrofia"
                    disabled={submitting}
                    className="
                      w-full mb-3 rounded-lg
                      bg-white/5 border border-white/15
                      px-3 py-2 text-sm text-white
                      focus:outline-none focus:border-brand-primary/50
                    "
                  />
                  <label className="block text-[10px] font-mono uppercase tracking-wider text-white/40 mb-1">
                    Descrição (opcional)
                  </label>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    maxLength={300}
                    rows={3}
                    placeholder="Pra quem é? Por que esse layout funciona?"
                    disabled={submitting}
                    className="
                      w-full mb-3 rounded-lg
                      bg-white/5 border border-white/15
                      px-3 py-2 text-sm text-white resize-none
                      focus:outline-none focus:border-brand-primary/50
                    "
                  />
                  {err && (
                    <div className="text-xs text-rose-400 mb-3">{err}</div>
                  )}
                  <button
                    onClick={handlePublish}
                    disabled={submitting || name.trim().length < 3}
                    className="
                      w-full h-10 rounded-full
                      bg-brand-primary text-black font-semibold text-sm
                      hover:opacity-90 transition
                      disabled:opacity-40
                      flex items-center justify-center gap-2
                    "
                  >
                    {submitting ? <Loader2 className="size-4 animate-spin" /> : <Share2 className="size-4" />}
                    Publicar template
                  </button>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
