'use client'

import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ApexyWordmark } from './apexy-logo'

/**
 * Transição cinemática de saída — 3 fases:
 * 1. Fade para preto (overlay entra com blur)
 * 2. Logo revela da esquerda com glow pulsante
 * 3. "Até logo" sobe
 */
export function LogoutTransition() {
  const [phase, setPhase] = useState<'fade' | 'logo' | 'bye'>('fade')

  useEffect(() => {
    const t1 = setTimeout(() => setPhase('logo'), 350)
    const t2 = setTimeout(() => setPhase('bye'), 1050)
    return () => { clearTimeout(t1); clearTimeout(t2) }
  }, [])

  return (
    <motion.div
      className="fixed inset-0 z-[200] flex flex-col items-center justify-center overflow-hidden"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.4, ease: 'easeIn' } }}
      transition={{ duration: 0.35, ease: [0.4, 0, 0.2, 1] }}
      style={{ backgroundColor: '#07080f' }}
    >
      {/* Ambient glow behind logo */}
      <AnimatePresence>
        {phase !== 'fade' && (
          <motion.div
            className="absolute inset-0 pointer-events-none"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8 }}
          >
            {/* radial glow — primary color */}
            <div
              className="absolute inset-0"
              style={{
                background: 'radial-gradient(ellipse 55% 35% at 50% 50%, rgba(212,245,106,0.12) 0%, transparent 70%)',
              }}
            />
            {/* outer halo */}
            <div
              className="absolute inset-0"
              style={{
                background: 'radial-gradient(ellipse 80% 50% at 50% 50%, rgba(156,200,74,0.06) 0%, transparent 70%)',
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Horizontal rule lines — cinematic bracketing */}
      <AnimatePresence>
        {phase !== 'fade' && (
          <>
            <motion.div
              className="absolute w-full"
              style={{ top: 'calc(50% - 56px)', height: '1px', background: 'rgba(255,255,255,0.05)' }}
              initial={{ scaleX: 0, originX: 0.5 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1], delay: 0.1 }}
            />
            <motion.div
              className="absolute w-full"
              style={{ top: 'calc(50% + 56px)', height: '1px', background: 'rgba(255,255,255,0.05)' }}
              initial={{ scaleX: 0, originX: 0.5 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1], delay: 0.15 }}
            />
          </>
        )}
      </AnimatePresence>

      {/* Logo reveal + glow */}
      <div className="relative flex items-center justify-center">
        {/* Glow ring behind wordmark */}
        <AnimatePresence>
          {phase !== 'fade' && (
            <motion.div
              className="absolute inset-0 rounded-full pointer-events-none"
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{
                opacity: [0, 0.6, 0.3, 0.55, 0.25],
                scale: [0.6, 1.1, 1.0, 1.15, 1.05],
              }}
              transition={{ duration: 1.8, times: [0, 0.25, 0.5, 0.75, 1], ease: 'easeOut' }}
              style={{
                width: '280px',
                height: '60px',
                background: 'radial-gradient(ellipse, rgba(212,245,106,0.35) 0%, transparent 70%)',
                filter: 'blur(12px)',
              }}
            />
          )}
        </AnimatePresence>

        {/* Wordmark clip reveal */}
        <motion.div
          initial={{ clipPath: 'inset(0 100% 0 0)' }}
          animate={phase !== 'fade' ? { clipPath: 'inset(0 0% 0 0)' } : {}}
          transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
        >
          <ApexyWordmark size="lg" />
        </motion.div>
      </div>

      {/* "Até logo" — slides up after logo */}
      <AnimatePresence>
        {phase === 'bye' && (
          <motion.p
            className="absolute font-syne font-medium text-white/25"
            style={{
              bottom: '15vh',
              fontSize: '10px',
              letterSpacing: '0.28em',
              textTransform: 'uppercase',
            }}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          >
            Até logo
          </motion.p>
        )}
      </AnimatePresence>

      {/* Film-grain noise overlay */}
      <div
        className="absolute inset-0 pointer-events-none opacity-[0.04]"
        style={{
          backgroundImage: "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
        }}
      />
    </motion.div>
  )
}
