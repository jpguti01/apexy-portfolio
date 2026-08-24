'use client'

import { usePathname } from 'next/navigation'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import { pageTransition, reducedPageTransition } from '@/lib/motion/presets'

/**
 * Wrapper de transição Apple-like para páginas em route groups.
 * Reage à mudança de pathname (anima entre rotas do mesmo group).
 */
export function PageTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const shouldReduceMotion = useReducedMotion()
  const variants = shouldReduceMotion ? reducedPageTransition : pageTransition

  return (
    <AnimatePresence mode="sync" initial={false}>
      <motion.div
        key={pathname}
        variants={variants}
        initial="hidden"
        animate="show"
        exit="exit"
        className="route-page-transition"
        style={{ willChange: 'transform, opacity' }}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  )
}
