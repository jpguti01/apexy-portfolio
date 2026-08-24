'use client'

import { createContext, useContext, useState, useCallback, useEffect, useMemo, type ReactNode } from 'react'
import { AnimatePresence } from 'framer-motion'
import type { Achievement } from '@/types/achievements'
import { AchievementToast } from './achievement-toast'
import { AchievementFullscreen } from './achievement-fullscreen'
import { ShareCardGenerator } from './share-card-generator'
import { TokenToast, type TokenToastData, hasTokenFirstBeenSeen } from './token-toast'
import { shareAchievement } from '@/lib/achievements/actions'
import { TierPromotionDialog } from './tier/tier-promotion-dialog'
import { normalizeAchievementTier, type AchievementTier } from '@/lib/achievements/tiers'
import { useApexEventsContext } from '@/components/apex-proactive/apex-events-provider'

export interface NotifyTokenInput {
  delta: number
  reasonLabel: string
  /**
   * Quando omitido, o provider escolhe `'token_first'` se for a 1ª vez do
   * usuário (controlado por localStorage) e `'token'` caso contrário.
   * Forçar um valor é útil em testes ou em fluxos que querem o caminho
   * curto (ex.: re-emissão de toast).
   */
  kind?: 'token' | 'token_first'
}

interface AchievementContextValue {
  celebrate: (achievements: Achievement[], patientId: string) => void
  notifyToken: (input: NotifyTokenInput) => void
}

const AchievementContext = createContext<AchievementContextValue>({
  celebrate: () => {},
  notifyToken: () => {},
})

export function useAchievements() {
  return useContext(AchievementContext)
}

interface ProviderProps {
  children: ReactNode
  level: number
  referralCode: string
  patientId: string
}

export function AchievementProvider({ children, level, referralCode, patientId }: ProviderProps) {
  const [queue, setQueue] = useState<Achievement[]>([])
  const [current, setCurrent] = useState<Achievement | null>(null)
  const [sharing, setSharing] = useState<Achievement | null>(null)
  const [tokenToasts, setTokenToasts] = useState<TokenToastData[]>([])
  // Espelho do localStorage pra evitar SSR-mismatch e custo de I/O em cada
  // notificação. `null` = ainda não inicializado (pré-mount).
  const [tokenFirstSeen, setTokenFirstSeen] = useState<boolean | null>(null)
  // Tier promotion dialog state — populated quando lemos um evento tier_promoted
  // via ApexEventsProvider polling.
  const [tierPromotion, setTierPromotion] = useState<{
    eventId: string
    fromTier: AchievementTier
    toTier: AchievementTier
    atLevel: number
  } | null>(null)

  const { events, markSeen } = useApexEventsContext()

  // Detecta primeiro evento tier_promoted não-visto e abre dialog.
  const unseenPromotion = useMemo(() => {
    return events.find(
      (e) => e.trigger_type === 'tier_promoted' && e.seen_at === null,
    )
  }, [events])

  useEffect(() => {
    if (!unseenPromotion || tierPromotion) return
    const payload = unseenPromotion.payload_json as {
      fromTier?: string
      toTier?: string
      atLevel?: number
    } | null
    if (!payload?.fromTier || !payload?.toTier || payload?.atLevel == null) return
    setTierPromotion({
      eventId: unseenPromotion.id,
      fromTier: normalizeAchievementTier(payload.fromTier),
      toTier: normalizeAchievementTier(payload.toTier),
      atLevel: payload.atLevel,
    })
  }, [unseenPromotion, tierPromotion])

  const handleTierPromotionClose = useCallback(() => {
    if (!tierPromotion) return
    void markSeen(tierPromotion.eventId)
    setTierPromotion(null)
  }, [tierPromotion, markSeen])

  useEffect(() => {
    setTokenFirstSeen(hasTokenFirstBeenSeen())
  }, [])

  const processNext = useCallback((remaining: Achievement[]) => {
    if (remaining.length === 0) {
      setCurrent(null)
      return
    }
    const [next, ...rest] = remaining
    setCurrent(next)
    setQueue(rest)
  }, [])

  const celebrate = useCallback((achievements: Achievement[]) => {
    if (achievements.length === 0) return
    const [first, ...rest] = achievements
    setCurrent(first)
    setQueue(rest)
  }, [])

  const handleDismiss = useCallback(() => {
    processNext(queue)
  }, [queue, processNext])

  const handleShare = useCallback(async (achievement: Achievement) => {
    setSharing(achievement)
    await shareAchievement(patientId, achievement.id)
  }, [patientId])

  const notifyToken = useCallback(
    (input: NotifyTokenInput) => {
      // Determina kind: explicit override > primeira-vez > padrão.
      // Se ainda não lemos o localStorage (tokenFirstSeen === null) usamos
      // 'token' como fallback safe — preferimos não mostrar o CTA do que
      // falsamente afirmar que é a primeira vez quando talvez não seja.
      const kind: 'token' | 'token_first' =
        input.kind ?? (tokenFirstSeen === false ? 'token_first' : 'token')

      setTokenToasts((prev) => [
        ...prev,
        { kind, delta: input.delta, reasonLabel: input.reasonLabel },
      ])

      // Após exibir um 'token_first', marcamos como visto pra próximo ganho
      // já cair no fluxo curto.
      if (kind === 'token_first') setTokenFirstSeen(true)
    },
    [tokenFirstSeen]
  )

  const dismissTokenToast = useCallback((index: number) => {
    setTokenToasts((prev) => prev.filter((_, i) => i !== index))
  }, [])

  return (
    <AchievementContext.Provider value={{ celebrate, notifyToken }}>
      {children}

      <div className="fixed bottom-24 right-4 z-[80] flex flex-col gap-2 md:bottom-6">
        <AnimatePresence mode="wait">
          {current && (current.celebration === 'toast' || current.celebration === 'animated') && (
            <AchievementToast
              key={current.id}
              achievement={current}
              onDismiss={handleDismiss}
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {tokenToasts.map((toast, i) => (
            <TokenToast
              key={`token-${i}-${toast.delta}-${toast.reasonLabel}`}
              data={toast}
              onDismiss={() => dismissTokenToast(i)}
            />
          ))}
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {current && current.celebration === 'fullscreen' && (
          <AchievementFullscreen
            key={current.id}
            achievement={current}
            onDismiss={handleDismiss}
            onShare={handleShare}
          />
        )}
      </AnimatePresence>

      {sharing && (
        <ShareCardGenerator
          achievement={sharing}
          level={level}
          referralCode={referralCode}
          onClose={() => setSharing(null)}
        />
      )}

      <TierPromotionDialog
        open={tierPromotion !== null}
        fromTier={tierPromotion?.fromTier ?? 'bronze'}
        toTier={tierPromotion?.toTier ?? 'bronze'}
        atLevel={tierPromotion?.atLevel ?? 1}
        onClose={handleTierPromotionClose}
      />
    </AchievementContext.Provider>
  )
}
