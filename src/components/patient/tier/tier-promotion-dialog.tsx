'use client'

import { useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { TierSeal } from './tier-seal'
import { TIER_CONFIG, type AchievementTier } from '@/lib/achievements/tiers'

interface Props {
  open: boolean
  fromTier: AchievementTier
  toTier: AchievementTier
  atLevel: number
  onClose: () => void
}

/**
 * Fullscreen overlay que celebra promoção de tier.
 * Auto-fecha em 4s ou ao tocar/clicar.
 *
 * Animação:
 * - 0.0s: Fade-in fundo escuro com cor do novo tier
 * - 0.5s: Selo do tier NOVO entra (scale-in com bounce)
 * - 1.5s: Texto "Você é {Tier}!"
 * - 2.5s: Tagline
 * - 3.0s: CTA "Toque pra continuar"
 * - 4.0s: Auto-close
 */
export function TierPromotionDialog({
  open,
  fromTier: _fromTier,
  toTier,
  atLevel,
  onClose,
}: Props) {
  const newCfg = TIER_CONFIG[toTier]

  useEffect(() => {
    if (!open) return
    const timer = setTimeout(onClose, 4000)
    return () => clearTimeout(timer)
  }, [open, onClose])

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.4 }}
          onClick={onClose}
          className="fixed inset-0 z-[200] flex items-center justify-center cursor-pointer"
          style={{
            background: `radial-gradient(circle at center, ${newCfg.color}40 0%, #0a0a0d 70%)`,
          }}
          role="dialog"
          aria-label={`Promovido a ${newCfg.label}`}
        >
          <div className="flex flex-col items-center gap-6 px-6 text-center">
            <motion.div
              initial={{ scale: 0, rotate: -180 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ delay: 0.5, duration: 0.8, type: 'spring', bounce: 0.5 }}
            >
              <TierSeal tier={toTier} size={240} />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.5, duration: 0.5 }}
            >
              <p className="font-syne text-xs font-bold tracking-[0.2em] uppercase opacity-70" style={{ color: newCfg.color }}>
                Promoção · Lv.{atLevel}
              </p>
              <h2
                className="font-syne text-5xl md:text-6xl font-extrabold mt-2"
                style={{ color: newCfg.color }}
              >
                {newCfg.label}
              </h2>
            </motion.div>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.85 }}
              transition={{ delay: 2.5, duration: 0.5 }}
              className="text-sm md:text-base text-white/80 max-w-sm"
            >
              {newCfg.tagline}
            </motion.p>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.5 }}
              transition={{ delay: 3.0, duration: 0.4 }}
              className="text-xs text-white/50 mt-4"
            >
              Toque pra continuar
            </motion.p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
