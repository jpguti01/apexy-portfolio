'use client'

import { useEffect } from 'react'
import { motion } from 'framer-motion'
import { useTranslations } from 'next-intl'
import { ApexyWordmark } from '@/components/brand/apexy-logo'

interface SplashScreenProps {
  onComplete: () => void
}

export function SplashScreen({ onComplete }: SplashScreenProps) {
  const t = useTranslations('auth')

  useEffect(() => {
    const timer = setTimeout(onComplete, 2350)
    return () => clearTimeout(timer)
  }, [onComplete])

  return (
    <motion.div
          className="fixed inset-0 flex flex-col items-center justify-center z-50 overflow-hidden"
          style={{ backgroundColor: '#07080f' }}
          initial={{ opacity: 1 }}
          animate={{ opacity: [1, 1, 0] }}
          transition={{ duration: 2.35, times: [0, 0.8, 1], ease: [0.4, 0, 0.2, 1] }}
        >
          {/* Ambient glow — appears after the wordmark */}
          <motion.div
            className="absolute inset-0 pointer-events-none"
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 1, 0] }}
            transition={{ duration: 2.1, times: [0, 0.45, 1] }}
          >
            <div
              className="absolute inset-0"
              style={{
                background: 'radial-gradient(ellipse 55% 30% at 50% 52%, rgba(212,245,106,0.1) 0%, transparent 65%)',
              }}
            />
          </motion.div>

          {/* Wordmark — reveal left-to-right */}
          <motion.div
            initial={{ clipPath: 'inset(0 100% 0 0)' }}
            animate={{ clipPath: 'inset(0 0% 0 0)' }}
            transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1], delay: 0.15 }}
            style={{ filter: 'drop-shadow(0 0 20px rgba(212,245,106,0.2))' }}
          >
            <ApexyWordmark width="68vw" priority />
          </motion.div>

          {/* Tagline — fades in after wordmark */}
          <motion.p
            className="font-syne font-medium text-white/20 mt-5"
            style={{ fontSize: '9px', letterSpacing: '0.22em', textTransform: 'uppercase' }}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: [0, 1, 0], y: [6, 0, 6] }}
            transition={{ duration: 1.7, delay: 0.45, times: [0, 0.35, 1] }}
          >
            {t('tagline')}
          </motion.p>

          {/* Film grain */}
          <div
            className="absolute inset-0 pointer-events-none opacity-[0.03]"
            style={{
              backgroundImage: "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
            }}
          />
    </motion.div>
  )
}
