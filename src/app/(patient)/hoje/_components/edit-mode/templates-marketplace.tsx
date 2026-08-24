'use client'

import { AnimatePresence, motion } from 'framer-motion'
import { Store, Loader2, Download, X, User, Clock } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useEditMode } from './edit-mode-provider'

interface TemplateMeta {
  id: string
  name: string
  description: string | null
  copies_count: number
  author_name: string
  author_role: string | null
  created_at: string
  panels_count: number
}

/**
 * "Marketplace" — explore templates compartilhados por outros pacientes/specialists.
 * Botão Store icon abre sheet com lista. Tap "Aplicar" copia layout.
 */
export function TemplatesMarketplace() {
  const [open, setOpen] = useState(false)
  const [templates, setTemplates] = useState<TemplateMeta[]>([])
  const [loading, setLoading] = useState(false)
  const [applying, setApplying] = useState<string | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const { isEditMode } = useEditMode()

  // Reset on edit-mode exit
  useEffect(() => {
    if (!isEditMode) setOpen(false)
  }, [isEditMode])

  async function loadTemplates() {
    setLoading(true)
    setErr(null)
    try {
      const res = await fetch('/api/dashboard-layout/templates?filter=popular&limit=20')
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? 'falha')
      setTemplates(data.templates ?? [])
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (open) loadTemplates()
  }, [open])

  async function applyTemplate(id: string) {
    setApplying(id)
    try {
      const res = await fetch(`/api/dashboard-layout/templates/${id}/copy`, { method: 'POST' })
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error ?? 'falha')
      }
      // Force reload pra hidratar layout novo
      window.location.reload()
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e))
      setApplying(null)
    }
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        aria-label="Marketplace de templates"
        title="Explorar layouts compartilhados"
        className="
          h-7 px-2.5 rounded-full
          flex items-center gap-1.5
          text-[11px] font-medium
          text-white/70 hover:text-white hover:bg-white/10
          transition
        "
      >
        <Store className="size-3.5" strokeWidth={2.5} />
        <span className="hidden lg:inline">Marketplace</span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm"
            onClick={() => setOpen(false)}
          >
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              onClick={(e) => e.stopPropagation()}
              className="
                w-full sm:max-w-2xl sm:rounded-2xl rounded-t-3xl
                bg-[var(--color-bg,#1a1a1f)]
                border-t sm:border border-white/15
                shadow-2xl
                max-h-[85vh] flex flex-col
              "
            >
              <div className="flex items-center justify-between p-4 border-b border-white/10 flex-shrink-0">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-primary/15 text-brand-primary">
                    <Store className="size-4" strokeWidth={2.2} />
                  </span>
                  <div>
                    <h2 className="text-base font-semibold text-white">Marketplace</h2>
                    <p className="text-[11px] text-white/55">Layouts compartilhados pela comunidade</p>
                  </div>
                </div>
                <button onClick={() => setOpen(false)} className="text-white/40 hover:text-white">
                  <X className="size-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4">
                {loading ? (
                  <div className="py-16 flex flex-col items-center text-white/40">
                    <Loader2 className="size-6 animate-spin mb-2" />
                    <p className="text-xs">Carregando templates…</p>
                  </div>
                ) : templates.length === 0 ? (
                  <div className="py-16 text-center text-white/55">
                    <p className="text-sm">Nenhum template publicado ainda.</p>
                    <p className="text-xs mt-1">Seja o primeiro — use &quot;Compartilhar&quot; no pill.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {templates.map((t) => (
                      <div
                        key={t.id}
                        className="
                          rounded-xl border border-white/15 bg-white/5 p-4
                          hover:border-brand-primary/40 hover:bg-white/8
                          transition
                        "
                      >
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <h3 className="text-sm font-semibold text-white leading-tight flex-1">
                            {t.name}
                          </h3>
                          <span className="text-[10px] font-mono text-brand-primary tabular-nums whitespace-nowrap">
                            {t.copies_count}× usado
                          </span>
                        </div>
                        {t.description && (
                          <p className="text-[11px] text-white/55 leading-snug mb-3 line-clamp-3">
                            {t.description}
                          </p>
                        )}
                        <div className="flex items-center justify-between text-[10px] text-white/45 mb-3">
                          <span className="flex items-center gap-1">
                            <User className="size-3" />
                            {t.author_name}
                            {t.author_role && (
                              <span className="ml-1 px-1.5 py-px rounded-full bg-white/10 capitalize">
                                {t.author_role}
                              </span>
                            )}
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="size-3" />
                            {new Date(t.created_at).toLocaleDateString('pt-BR')}
                          </span>
                        </div>
                        <button
                          onClick={() => applyTemplate(t.id)}
                          disabled={applying !== null}
                          className="
                            w-full h-8 rounded-full
                            bg-brand-primary text-black font-semibold text-[11px]
                            hover:opacity-90 transition
                            disabled:opacity-40
                            flex items-center justify-center gap-1.5
                          "
                        >
                          {applying === t.id ? (
                            <Loader2 className="size-3 animate-spin" />
                          ) : (
                            <Download className="size-3" strokeWidth={2.5} />
                          )}
                          Aplicar
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {err && (
                  <div className="mt-3 text-xs text-rose-400">{err}</div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
