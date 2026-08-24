'use client'

import { useEffect, useRef, useState, useTransition } from 'react'
import { motion } from 'framer-motion'
import {
  Send, Download, Utensils, Dumbbell, TrendingUp, HeartPulse,
  Salad, Copy, Check, Paperclip, X,
} from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { MessageContent } from './message-content'
import { SpecialistCta } from './specialist-cta'
import { SwapSheet, type SwapOption } from './swap-sheet'
import { UpgradeCta } from './upgrade-cta'
import { timeGreeting, firstName } from '@/lib/apex/greeting'
import { createTextDeltaBatcher } from '@/lib/apex/client-stream-batcher'
import { cn } from '@/lib/utils'
import { compressImage } from '@/lib/food-log/client-compress'
import type { MatchedItem, MealSlot, Confidence } from '@/lib/food-log/types'

// Food-log button actions (rendered inline in Bubble as clickable buttons)
interface MessageAction {
  label: string
  href?: string
  onClick?: () => void
  kind?: 'primary' | 'ghost'
}

// SSE action kinds sent by the backend
export type SSEAction =
  | { kind: 'meal_swap_options'; meal_id: string; options: SwapOption[] }
  | { kind: 'exercise_swap_options'; exercise_id: string; options: SwapOption[] }
  | { kind: 'regenerate_started'; kind_inner: 'nutrition' | 'workout' | 'both' }
  | { kind: 'regenerate_blocked'; days_remaining: number; kind_inner: 'nutrition' | 'workout' | 'both' }
  | { kind: 'upgrade_cta'; feature: 'meal_swap' | 'exercise_swap' | 'regenerate' }

interface Message {
  id: string
  role: string
  content: string
  created_at: string
  photo_url?: string
  actions?: MessageAction[]
  sseActions?: SSEAction[]
}

interface AnalysisPayload {
  photo_path: string
  items: MatchedItem[]
  totals: { kcal: number; protein_g: number; carb_g: number; fat_g: number }
  confidence: Confidence
  meal_slot: MealSlot
}

interface TodayCheckin {
  weight_kg: number | null
  water_ml: number | null
  trained: boolean | null
  mood: number | null
}

interface Props {
  patientId: string
  name: string
  tier: 'free' | 'pro' | 'master'
  /** Mensagens ja usadas hoje. */
  used: number
  /** Limite diario; null = ilimitado (master). */
  dailyLimit: number | null
  goal: string | null
  todayCheckin: TodayCheckin | null
  initialHistory: Message[]
  /** Master tier: mostra CTA "Falar com especialista" no topo do chat. */
  showSpecialist?: boolean
}

const PROMPT_GROUPS = [
  {
    icon: Utensils, label: 'Plano', color: 'text-brand-accent',
    ring: 'border-brand-accent/30 bg-brand-accent/[0.06]',
    prompts: [
      'Posso trocar o arroz por batata-doce?',
      'Quais são minhas refeições de hoje?',
      'O que comer antes do treino?',
    ],
  },
  {
    icon: Dumbbell, label: 'Treino', color: 'text-brand-orange',
    ring: 'border-brand-orange/30 bg-brand-orange/[0.06]',
    prompts: [
      'Como executar agachamento com segurança?',
      'Posso pular o treino hoje?',
      'Qual treino tenho para hoje?',
    ],
  },
  {
    icon: TrendingUp, label: 'Progresso', color: 'text-brand-teal',
    ring: 'border-brand-teal/30 bg-brand-teal/[0.06]',
    prompts: [
      'Como está minha evolução essa semana?',
      'Estou no ritmo certo para minha meta?',
      'Por que meu peso travou?',
    ],
  },
  {
    icon: HeartPulse, label: 'Bem-estar', color: 'text-amber-400',
    ring: 'border-amber-500/30 bg-amber-500/[0.06]',
    prompts: [
      'Como dormir melhor?',
      'Estou desmotivado, me ajuda?',
      'Dicas para controlar ansiedade por doce.',
    ],
  },
] as const

export function ChatExperience({
  patientId, name, tier, used, dailyLimit, todayCheckin, initialHistory, showSpecialist = false,
}: Props) {
  const router = useRouter()
  const [messages, setMessages] = useState<Message[]>(initialHistory)
  const [input, setInput] = useState('')
  const [isPending, startTransition] = useTransition()
  const [usage, setUsage] = useState(used)
  const [activeGroup, setActiveGroup] = useState<number>(0)
  const [pendingPhoto, setPendingPhoto] = useState<File | null>(null)
  const [pendingPhotoUrl, setPendingPhotoUrl] = useState<string | null>(null)
  const [isAnalyzingPhoto, setIsAnalyzingPhoto] = useState(false)
  const [activeSheet, setActiveSheet] = useState<{
    type: 'meal' | 'exercise'
    id: string
    options: SwapOption[]
    current: { name: string; kcal: number }
  } | null>(null)
  const isUnlimited = dailyLimit == null
  const bottomRef = useRef<HTMLDivElement>(null)
  const taRef = useRef<HTMLTextAreaElement>(null)
  const photoInput = useRef<HTMLInputElement>(null)

  useEffect(() => {
    function handleOpenWithMessage(e: Event) {
      const ce = e as CustomEvent<{ message?: string }>
      if (ce.detail?.message) {
        setInput(ce.detail.message)
      }
    }
    window.addEventListener('apex:open-with-message', handleOpenWithMessage)
    return () => window.removeEventListener('apex:open-with-message', handleOpenWithMessage)
  }, [])

  useEffect(() => {
    if (!pendingPhoto) {
      setPendingPhotoUrl(null)
      return
    }
    const url = URL.createObjectURL(pendingPhoto)
    setPendingPhotoUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [pendingPhoto])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages, isPending])

  useEffect(() => {
    const ta = taRef.current
    if (!ta) return
    ta.style.height = 'auto'
    ta.style.height = `${Math.min(ta.scrollHeight, 140)}px`
  }, [input])

  async function saveDirect(data: AnalysisPayload) {
    const placeholderId = crypto.randomUUID()
    setMessages((prev) => [
      ...prev,
      {
        id: placeholderId,
        role: 'assistant',
        content: 'Salvando…',
        created_at: new Date().toISOString(),
      },
    ])
    try {
      const res = await fetch('/api/food-logs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          photo_path: data.photo_path,
          meal_slot: data.meal_slot,
          items: data.items,
          notes: null,
          confidence: data.confidence,
          source: 'chat',
          edited_before_save: false,
        }),
      })
      const final = res.ok
        ? 'Refeição salva no seu histórico de hoje.'
        : 'Não consegui salvar. Tenta abrir o preview completo.'
      setMessages((prev) =>
        prev.map((m) => (m.id === placeholderId ? { ...m, content: final } : m)),
      )
    } catch {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === placeholderId
            ? { ...m, content: 'Não consegui salvar. Tenta de novo.' }
            : m,
        ),
      )
    }
  }

  function openReview(data: AnalysisPayload) {
    try {
      sessionStorage.setItem('apex_pending_analysis', JSON.stringify(data))
    } catch {}
    router.push('/nutricao/foto?from=chat')
  }

  async function sendPhoto(file: File, captionText: string) {
    if (isPending || isAnalyzingPhoto) return
    if (!isUnlimited && dailyLimit != null && usage >= dailyLimit) return

    const captionTrim = captionText.trim()
    const photoUrl = URL.createObjectURL(file)
    const userMsg: Message = {
      id: crypto.randomUUID(),
      role: 'user',
      content: captionTrim || 'Foto da refeição',
      created_at: new Date().toISOString(),
      photo_url: photoUrl,
    }
    setMessages((prev) => [...prev, userMsg])
    setInput('')
    setPendingPhoto(null)
    setIsAnalyzingPhoto(true)

    const assistantId = crypto.randomUUID()
    setMessages((prev) => [
      ...prev,
      {
        id: assistantId,
        role: 'assistant',
        content: '',
        created_at: new Date().toISOString(),
      },
    ])

    try {
      const blob = await compressImage(file)
      const fd = new FormData()
      fd.append('photo', blob, 'meal.jpg')
      const res = await fetch('/api/food-logs/analyze', { method: 'POST', body: fd })

      if (res.status === 422) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? { ...m, content: 'Não consegui identificar alimentos na foto. Tenta uma imagem mais próxima e bem iluminada.' }
              : m,
          ),
        )
        return
      }
      if (res.status === 429) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? { ...m, content: 'Você atingiu o limite de fotos por hoje.' }
              : m,
          ),
        )
        return
      }
      if (!res.ok) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? { ...m, content: 'Não consegui analisar essa foto. Tenta outra ou descreve em texto.' }
              : m,
          ),
        )
        return
      }
      const data = (await res.json()) as AnalysisPayload
      const itemsList = data.items.map((i) => i.name).join(', ')
      const summary = `Vi ${itemsList}. Total aproximado: ${Math.round(data.totals.kcal)} kcal · ${data.totals.protein_g}g de proteína. Quer salvar agora?`
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId
            ? {
                ...m,
                content: summary,
                actions: [
                  { label: 'Salvar direto', kind: 'primary', onClick: () => saveDirect(data) },
                  { label: 'Revisar e salvar', kind: 'ghost', onClick: () => openReview(data) },
                ],
              }
            : m,
        ),
      )
    } catch (err) {
      console.error(err)
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId
            ? { ...m, content: 'Tive um problema processando essa foto. Tenta de novo.' }
            : m,
        ),
      )
    } finally {
      setIsAnalyzingPhoto(false)
    }
  }

  function send(text: string) {
    if (pendingPhoto) {
      void sendPhoto(pendingPhoto, text)
      return
    }
    const trimmed = text.trim()
    if (!trimmed || isPending) return
    if (!isUnlimited && dailyLimit != null && usage >= dailyLimit) return

    const userMsg: Message = {
      id: crypto.randomUUID(),
      role: 'user',
      content: trimmed,
      created_at: new Date().toISOString(),
    }
    const assistantId = crypto.randomUUID()
    const assistantMsg: Message = {
      id: assistantId,
      role: 'assistant',
      content: '',
      created_at: new Date().toISOString(),
    }
    setMessages((prev) => [...prev, userMsg])
    setInput('')

    startTransition(async () => {
      let accumulated = ''
      const deltas = createTextDeltaBatcher((chunk) => {
        accumulated += chunk
        setMessages((prev) =>
          prev.map((m) => (m.id === assistantId ? { ...m, content: accumulated } : m)),
        )
      })

      try {
        const res = await fetch('/api/nutri', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ patient_id: patientId, message: trimmed, stream: true }),
        })

        if (res.status === 429) {
          const data = await res.json().catch(() => ({}))
          setMessages((prev) => [
            ...prev,
            {
              id: assistantId,
              role: 'assistant',
              content: data.message ?? 'Limite diário atingido.',
              created_at: new Date().toISOString(),
            },
          ])
          if (dailyLimit != null) setUsage(dailyLimit)
          return
        }

        if (!res.ok || !res.body) {
          throw new Error(`HTTP ${res.status}`)
        }

        setMessages((prev) => [...prev, assistantMsg])

        const reader = res.body.getReader()
        const decoder = new TextDecoder()
        let buffer = ''

        while (true) {
          const { value, done } = await reader.read()
          if (done) break
          buffer += decoder.decode(value, { stream: true })
          const lines = buffer.split('\n\n')
          buffer = lines.pop() ?? ''
          for (const line of lines) {
            if (!line.startsWith('data:')) continue
            const payload = line.slice(5).trim()
            if (!payload) continue
            try {
              const parsed = JSON.parse(payload)
              if (parsed.delta) {
                deltas.push(parsed.delta)
              } else if (parsed.error) {
                deltas.cancel()
                accumulated = 'Desculpe, tive um problema ao responder. Tente novamente.'
                setMessages((prev) =>
                  prev.map((m) => (m.id === assistantId ? { ...m, content: accumulated } : m)),
                )
              } else if (parsed.actions && Array.isArray(parsed.actions)) {
                deltas.flush()
                setMessages((prev) => {
                  const next = [...prev]
                  const last = next[next.length - 1]
                  if (last && last.role === 'assistant') {
                    return next.map((m) =>
                      m.id === assistantId
                        ? { ...m, sseActions: [...(m.sseActions ?? []), ...(parsed.actions as SSEAction[])] }
                        : m,
                    )
                  }
                  return next
                })
              }
            } catch {}
          }
        }

        deltas.flush()
        if (!isUnlimited) setUsage((u) => u + 1)
      } catch {
        deltas.cancel()
        setMessages((prev) => {
          const exists = prev.some((m) => m.id === assistantId)
          const msg = {
            id: assistantId,
            role: 'assistant',
            content: 'Desculpe, tive um problema ao responder. Tente novamente.',
            created_at: new Date().toISOString(),
          }
          return exists ? prev.map((m) => (m.id === assistantId ? msg : m)) : [...prev, msg]
        })
      }
    })
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      send(input)
    }
  }

  const empty = messages.length === 0
  const limitReached = !isUnlimited && dailyLimit != null && usage >= dailyLimit
  const remaining = dailyLimit != null ? Math.max(0, dailyLimit - usage) : null
  const showLowWarning = remaining != null && remaining > 0 && remaining <= 3

  async function handleSwapConfirm(option: SwapOption) {
    if (!activeSheet) return
    const body = activeSheet.type === 'meal'
      ? {
          type: 'meal',
          plan_meal_id: activeSheet.id,
          new_options: [{
            name: option.name,
            foods: [{ name: option.name, qty: '1 porção', kcal: option.kcal, p: option.protein_g, c: option.carbs_g, f: option.fat_g }],
          }],
        }
      : {
          type: 'exercise',
          plan_exercise_id: activeSheet.id,
          new_exercise: {
            name: option.name,
            sets: option.sets ?? 3,
            reps: option.reps ?? '12',
            rest_seconds: option.rest_seconds ?? 60,
          },
        }
    await fetch('/api/plan/swap', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    })
    setActiveSheet(null)
  }

  return (
    <>
    <div className="flex flex-col flex-1 min-h-0">
      <div className="flex-1 overflow-y-auto px-4 md:px-5 py-4 space-y-3">
        {showSpecialist && <SpecialistCta />}
        {empty ? (
          <EmptyState
            name={name}
            todayCheckin={todayCheckin}
            activeGroup={activeGroup}
            setActiveGroup={setActiveGroup}
            onPrompt={send}
          />
        ) : (
          messages.map((m, i) => {
            const isLast = i === messages.length - 1
            const isStreaming = isPending && isLast && m.role === 'assistant'
            return (
              <Bubble
                key={m.id}
                role={m.role}
                content={m.content}
                createdAt={m.created_at}
                isStreaming={isStreaming}
                photoUrl={m.photo_url}
                actions={m.actions}
                sseActions={m.sseActions}
                onOpenSheet={setActiveSheet}
              />
            )
          })
        )}

        {isPending && messages.length > 0 && messages[messages.length - 1].role === 'user' && (
          <TypingIndicator />
        )}
        <div ref={bottomRef} />
      </div>

      {!empty && <SuggestionStrip onPrompt={send} />}

      <div className="flex-shrink-0 px-4 md:px-5 pt-2 pb-4 border-t border-white/5">
        {limitReached && (
          <p className="text-[11px] text-brand-orange text-center mb-2">
            Limite diário do {tier === 'free' ? 'Free' : 'Pro'} atingido.{' '}
            <Link href="/conta/plano" className="underline">
              Conhecer {tier === 'free' ? 'Pro' : 'Master'}
            </Link>
          </p>
        )}
        {!limitReached && showLowWarning && (
          <p className="text-[11px] text-text-muted text-center mb-2">
            Restam <span className="font-semibold text-text-primary">{remaining}</span> mensagens hoje.{' '}
            <Link href="/conta/plano" className="underline">
              Upgrade
            </Link>
          </p>
        )}
        {pendingPhoto && pendingPhotoUrl && (
          <div className="flex items-center gap-2 px-3 py-2 mb-2 rounded-xl bg-app-bg2 border border-[var(--color-border)]">
            { }
            <img
              src={pendingPhotoUrl}
              alt="Pré-visualização da refeição"
              className="w-10 h-10 rounded-lg object-cover"
            />
            <span className="flex-1 text-xs text-text-muted truncate">
              Foto pronta. Adicione texto (opcional) e envie.
            </span>
            <button
              type="button"
              onClick={() => setPendingPhoto(null)}
              aria-label="Remover foto"
              className="p-1 text-text-muted hover:text-danger"
            >
              <X size={14} />
            </button>
          </div>
        )}
        <input
          ref={photoInput}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) setPendingPhoto(f)
            e.target.value = ''
          }}
        />
        <div className={cn(
          'flex items-end gap-2 bg-app-bg3 border rounded-2xl px-3 py-2 transition-colors',
          limitReached ? 'border-brand-orange/30 opacity-60' : 'border-[var(--color-border)] focus-within:border-white/20',
        )}>
          <button
            type="button"
            onClick={() => photoInput.current?.click()}
            disabled={isPending || isAnalyzingPhoto}
            aria-label="Anexar foto da refeição"
            className="p-2 rounded-xl text-text-muted hover:bg-[var(--material-control)] hover:text-brand-accent transition-colors disabled:opacity-40"
          >
            <Paperclip size={16} />
          </button>
          <textarea
            ref={taRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder={
              limitReached
                ? 'Volte amanhã…'
                : pendingPhoto
                  ? 'Quer adicionar contexto? (opcional)'
                  : 'Pergunte ao Apex…'
            }
            rows={1}
            disabled={isPending || limitReached || isAnalyzingPhoto}
            className="flex-1 bg-transparent text-[14px] text-text-primary placeholder-text-muted resize-none focus:outline-none max-h-[140px] leading-relaxed disabled:opacity-50"
            style={{ minHeight: '1.5rem' }}
          />
          <motion.button
            whileTap={{ scale: 0.92 }}
            type="button"
            onClick={() => send(input)}
            disabled={(!input.trim() && !pendingPhoto) || isPending || limitReached || isAnalyzingPhoto}
            aria-label="Enviar mensagem"
            className="w-9 h-9 rounded-full bg-gradient-to-br from-brand-accent to-brand-teal flex items-center justify-center flex-shrink-0 disabled:opacity-40 disabled:cursor-not-allowed transition-opacity"
          >
            <Send size={15} className="text-app-bg" strokeWidth={2.5} />
          </motion.button>
        </div>
        <p className="text-[10px] text-text-muted/70 text-center mt-1.5">
          {firstName(name) ? `${firstName(name)}, ` : ''}
          Apex sabe seu plano, treino e progresso. Enter para enviar.
        </p>
      </div>
    </div>
    {activeSheet && (
      <SwapSheet
        open={true}
        title={activeSheet.type === 'meal' ? 'Trocar refeição' : 'Trocar exercício'}
        current={activeSheet.current}
        options={activeSheet.options}
        onCancel={() => setActiveSheet(null)}
        onConfirm={handleSwapConfirm}
      />
    )}
    </>
  )
}

function EmptyState({
  name, todayCheckin, activeGroup, setActiveGroup, onPrompt,
}: {
  name: string
  todayCheckin: TodayCheckin | null
  activeGroup: number
  setActiveGroup: (i: number) => void
  onPrompt: (p: string) => void
}) {
  const greet = timeGreeting()
  const fname = firstName(name)
  const group = PROMPT_GROUPS[activeGroup]
  const GroupIcon = group.icon

  const hasContext = todayCheckin && (
    todayCheckin.weight_kg != null || todayCheckin.water_ml != null ||
    todayCheckin.trained != null || todayCheckin.mood != null
  )

  return (
    <div className="pt-4 pb-2 space-y-5">
      <div className="text-center space-y-3 pt-2">
        <motion.div
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 380, damping: 22 }}
          className="relative w-16 h-16 mx-auto rounded-full bg-gradient-to-br from-brand-accent to-brand-teal flex items-center justify-center"
        >
          <span className="font-syne font-extrabold text-2xl text-app-bg">A</span>
          <motion.span
            className="absolute inset-0 rounded-full bg-brand-accent/30"
            animate={{ scale: [1, 1.25, 1], opacity: [0.5, 0, 0.5] }}
            transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
          />
        </motion.div>
        <div>
          <p className="font-syne font-extrabold text-[17px] text-text-primary">
            {greet}{fname ? `, ${fname}` : ''}
          </p>
          <p className="text-[13px] text-text-muted mt-1 max-w-[280px] mx-auto">
            Sou o Apex, seu coach 24/7. Pergunte sobre seu plano, treino ou progresso.
          </p>
        </div>
      </div>

      {hasContext && todayCheckin && (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="bg-app-bg3 border border-border-subtle rounded-card px-3.5 py-2.5"
        >
          <p className="text-[10px] tracking-[0.14em] uppercase text-text-muted/80 font-syne font-semibold mb-1">
            Hoje
          </p>
          <p className="text-[12.5px] text-text-primary leading-relaxed">
            {[
              todayCheckin.weight_kg != null && `${todayCheckin.weight_kg}kg`,
              todayCheckin.water_ml != null && `${(todayCheckin.water_ml / 1000).toFixed(1)}L água`,
              todayCheckin.trained && 'treinou',
              todayCheckin.mood != null && `humor ${todayCheckin.mood}/5`,
            ].filter(Boolean).join(' · ')}
          </p>
        </motion.div>
      )}

      <div className="space-y-2.5">
        <div className="flex gap-1.5 overflow-x-auto scrollbar-none -mx-1 px-1">
          {PROMPT_GROUPS.map((g, i) => {
            const Icon = g.icon
            const active = i === activeGroup
            return (
              <button
                key={g.label}
                onClick={() => setActiveGroup(i)}
                className={cn(
                  'flex items-center gap-1.5 px-3 py-1.5 rounded-badge border text-[11px] font-syne font-semibold flex-shrink-0 transition-all',
                  active
                    ? 'bg-[var(--material-active)] border-white/20 text-text-primary'
                    : 'border-transparent text-text-muted hover:text-text-primary',
                )}
              >
                <Icon size={12} className={active ? g.color : ''} />
                {g.label}
              </button>
            )
          })}
        </div>

        <motion.div
          key={activeGroup}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18 }}
          className="space-y-2"
        >
          {group.prompts.map((p, i) => (
            <motion.button
              key={p}
              whileTap={{ scale: 0.98 }}
              onClick={() => onPrompt(p)}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className={cn(
                'w-full text-left p-3 rounded-card border transition-all',
                group.ring,
                'hover:border-white/25 hover:bg-[var(--material-card)]',
              )}
            >
              <div className="flex items-center gap-2.5">
                <div className={cn('w-7 h-7 rounded-lg border flex items-center justify-center flex-shrink-0', group.ring)}>
                  <GroupIcon size={13} className={group.color} />
                </div>
                <span className="text-[13px] text-text-primary leading-snug flex-1">{p}</span>
              </div>
            </motion.button>
          ))}
        </motion.div>
      </div>
    </div>
  )
}

function Bubble({
  role, content, createdAt, isStreaming, photoUrl, actions, sseActions, onOpenSheet,
}: {
  role: string
  content: string
  createdAt: string
  isStreaming?: boolean
  photoUrl?: string
  actions?: MessageAction[]
  sseActions?: SSEAction[]
  onOpenSheet: (sheet: {
    type: 'meal' | 'exercise'
    id: string
    options: SwapOption[]
    current: { name: string; kcal: number }
  }) => void
}) {
  const isUser = role === 'user'
  const [copied, setCopied] = useState(false)

  async function copy() {
    try {
      await navigator.clipboard.writeText(content)
      setCopied(true)
      setTimeout(() => setCopied(false), 1400)
    } catch {}
  }

  const time = new Date(createdAt).toLocaleTimeString('pt-BR', {
    hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo',
  })

  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18 }}
      className={cn('flex gap-2 group', isUser ? 'justify-end' : 'justify-start')}
    >
      {!isUser && (
        <div className="w-7 h-7 rounded-full bg-gradient-to-br from-brand-accent to-brand-teal flex items-center justify-center flex-shrink-0 mt-0.5">
          <span className="font-syne font-extrabold text-[10px] text-app-bg">A</span>
        </div>
      )}

      <div className={cn('max-w-[80%] space-y-1', isUser && 'items-end flex flex-col')}>
        {photoUrl && (

          <img
            src={photoUrl}
            alt="Foto da refeição"
            className="rounded-2xl max-h-56 object-cover border border-[var(--color-border)]"
          />
        )}
        <div
          className={cn(
            'px-3.5 py-2.5 rounded-2xl text-[14px]',
            isUser
              ? 'bg-gradient-to-br from-brand-accent to-brand-teal text-app-bg rounded-br-md font-medium'
              : 'bg-app-bg3 border border-[var(--color-border)] text-text-primary rounded-bl-md',
          )}
        >
          {isUser ? (
            <p className="whitespace-pre-wrap leading-relaxed">{content}</p>
          ) : content ? (
            <span className="inline">
              <MessageContent text={content} />
              {isStreaming && <span className="inline-block w-1.5 h-3.5 ml-0.5 bg-brand-accent/70 align-text-bottom animate-pulse" />}
            </span>
          ) : (
            <span className="inline-flex gap-1 items-center py-1">
              <span className="w-1.5 h-1.5 rounded-full bg-text-muted animate-bounce" style={{ animationDelay: '0ms' }} />
              <span className="w-1.5 h-1.5 rounded-full bg-text-muted animate-bounce" style={{ animationDelay: '150ms' }} />
              <span className="w-1.5 h-1.5 rounded-full bg-text-muted animate-bounce" style={{ animationDelay: '300ms' }} />
            </span>
          )}
        </div>
        {!isUser && actions && actions.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {actions.map((a, i) => {
              const className = cn(
                'px-3 py-1.5 rounded-xl text-[12px] font-syne font-bold transition-colors',
                a.kind === 'primary'
                  ? 'bg-brand-accent text-app-bg hover:opacity-90'
                  : 'border border-[var(--color-border)] text-text-primary hover:bg-[var(--material-control)]',
              )
              return a.href ? (
                <Link key={i} href={a.href} className={className}>{a.label}</Link>
              ) : (
                <button key={i} type="button" onClick={a.onClick} className={className}>
                  {a.label}
                </button>
              )
            })}
          </div>
        )}
        {!isUser && sseActions && sseActions.length > 0 && (
          <div className="space-y-2 pt-1">
            {sseActions.map((action, i) => {
              if (action.kind === 'upgrade_cta') {
                return <UpgradeCta key={i} feature={action.feature} />
              }
              if (action.kind === 'meal_swap_options') {
                return (
                  <button
                    key={i}
                    onClick={() => onOpenSheet({
                      type: 'meal',
                      id: action.meal_id,
                      options: action.options,
                      current: { name: 'refeição atual', kcal: 0 },
                    })}
                    className="block w-full p-3 rounded-xl bg-app-bg3 border border-border-subtle text-left hover:border-brand-accent transition-colors"
                  >
                    <p className="text-xs text-text-muted">Toque pra ver as alternativas</p>
                    <p className="text-sm font-semibold text-text-primary mt-1">Escolher substituição</p>
                  </button>
                )
              }
              if (action.kind === 'exercise_swap_options') {
                return (
                  <button
                    key={i}
                    onClick={() => onOpenSheet({
                      type: 'exercise',
                      id: action.exercise_id,
                      options: action.options,
                      current: { name: 'exercício atual', kcal: 0 },
                    })}
                    className="block w-full p-3 rounded-xl bg-app-bg3 border border-border-subtle text-left hover:border-brand-accent transition-colors"
                  >
                    <p className="text-xs text-text-muted">Toque pra ver as alternativas</p>
                    <p className="text-sm font-semibold text-text-primary mt-1">Escolher exercício</p>
                  </button>
                )
              }
              if (action.kind === 'regenerate_started') {
                return (
                  <div key={i} className="p-3 rounded-xl bg-brand-accent/10 border border-brand-accent/30 text-sm text-text-primary inline-flex items-center gap-2">
                    <Check className="size-4 text-brand-primary" />
                    Estamos regenerando seu plano. Em ~30s eu te aviso aqui.
                  </div>
                )
              }
              if (action.kind === 'regenerate_blocked') {
                return (
                  <div key={i} className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-sm text-text-primary">
                    Faltam {action.days_remaining} dias pro próximo plano. Aguarde ou faça upgrade pro Master.
                  </div>
                )
              }
              return null
            })}
          </div>
        )}
        <div className={cn(
          'flex items-center gap-2 px-1 opacity-0 group-hover:opacity-100 transition-opacity',
          isUser ? 'flex-row-reverse' : '',
        )}>
          <span className="text-[10px] text-text-muted/60 numeric">{time}</span>
          {!isUser && (
            <button
              onClick={copy}
              aria-label="Copiar"
              className="text-text-muted/60 hover:text-text-primary transition-colors"
            >
              {copied ? <Check size={11} /> : <Copy size={11} />}
            </button>
          )}
        </div>
      </div>
    </motion.div>
  )
}

function TypingIndicator() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex gap-2"
    >
      <div className="w-7 h-7 rounded-full bg-gradient-to-br from-brand-accent to-brand-teal flex items-center justify-center flex-shrink-0 mt-0.5">
        <span className="font-syne font-extrabold text-[10px] text-app-bg">N</span>
      </div>
      <div className="bg-app-bg3 border border-[var(--color-border)] rounded-2xl rounded-bl-md px-4 py-3">
        <div className="flex gap-1 items-center">
          <span className="w-1.5 h-1.5 rounded-full bg-text-muted animate-bounce" style={{ animationDelay: '0ms' }} />
          <span className="w-1.5 h-1.5 rounded-full bg-text-muted animate-bounce" style={{ animationDelay: '150ms' }} />
          <span className="w-1.5 h-1.5 rounded-full bg-text-muted animate-bounce" style={{ animationDelay: '300ms' }} />
        </div>
      </div>
    </motion.div>
  )
}

function SuggestionStrip({ onPrompt }: { onPrompt: (p: string) => void }) {
  const quick = [
    { icon: Salad, label: 'Minha dieta', prompt: 'Resuma minha dieta de hoje' },
    { icon: Dumbbell, label: 'Meu treino', prompt: 'Qual é meu treino de hoje?' },
    { icon: TrendingUp, label: 'Meu progresso', prompt: 'Analise meu progresso da semana' },
    { icon: Download, label: 'Baixar plano', prompt: 'Gerar PDF do meu plano' },
  ]
  return (
    <div className="flex-shrink-0 px-4 md:px-5 pt-2 pb-1 overflow-x-auto scrollbar-none">
      <div className="flex gap-2">
        {quick.map((q) => {
          const Icon = q.icon
          return (
            <button
              key={q.label}
              onClick={() => onPrompt(q.prompt)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-badge bg-[var(--material-control)] border border-[var(--color-border)] text-[11px] font-syne font-semibold text-text-muted hover:text-text-primary hover:border-white/15 transition-all flex-shrink-0"
            >
              <Icon size={11} />
              {q.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}
