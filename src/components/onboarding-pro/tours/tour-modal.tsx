'use client'

import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowRight, Pause, Play, SkipForward, X } from 'lucide-react'
import { TourVisual } from './tour-visuals'
import type { Tour } from './tour-content'

const TICK_MS = 50

interface Props {
  tour: Tour | null
  onClose: () => void
}

/**
 * Modal that walks the new specialist through a feature in 3-4 auto-advancing
 * slides. Shows: top bar (segments + close), main visual (mock UI), title +
 * description, footer controls (pause / skip slide / "Ir pra X" on last slide).
 */
export function TourModal({ tour, onClose }: Props) {
  const router = useRouter()
  const [slideIdx, setSlideIdx] = useState(0)
  const [paused, setPaused] = useState(false)
  /**
   * Elapsed time on the CURRENT slide (ms). Drives both the progress bar
   * width and the auto-advance trigger. Reset on slide change. Pauses
   * properly when paused=true (no advancement, bar freezes at current %).
   */
  const [elapsedMs, setElapsedMs] = useState(0)

  const slideDurationMs = tour ? (tour.durationSec * 1000) / tour.slides.length : 0

  // Reset everything when the active tour changes
  useEffect(() => {
    setSlideIdx(0)
    setPaused(false)
    setElapsedMs(0)
  }, [tour?.id])

  // Reset elapsed on slide change
  useEffect(() => {
    setElapsedMs(0)
  }, [slideIdx])

  // Tick clock — only when not paused. Bar width derives from elapsed,
  // so pausing freezes the bar at its current position.
  useEffect(() => {
    if (!tour || paused) return
    const interval = setInterval(() => {
      setElapsedMs((e) => Math.min(slideDurationMs, e + TICK_MS))
    }, TICK_MS)
    return () => clearInterval(interval)
  }, [tour, paused, slideDurationMs])

  // Advance slide when elapsed reaches duration
  useEffect(() => {
    if (!tour) return
    if (elapsedMs >= slideDurationMs && slideIdx < tour.slides.length - 1) {
      setSlideIdx((i) => i + 1)
    }
  }, [elapsedMs, slideDurationMs, tour, slideIdx])

  // ESC closes / arrows / space
  useEffect(() => {
    if (!tour) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') setSlideIdx((i) => Math.min((tour?.slides.length ?? 1) - 1, i + 1))
      if (e.key === 'ArrowLeft') setSlideIdx((i) => Math.max(0, i - 1))
      if (e.key === ' ') {
        e.preventDefault()
        setPaused((p) => !p)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [tour, onClose])

  const finishAndGo = useCallback(() => {
    if (!tour) return
    onClose()
    router.push(tour.destination)
  }, [router, tour, onClose])

  if (!tour) return null
  const slide = tour.slides[slideIdx]
  const Icon = slide.icon
  const isLast = slideIdx === tour.slides.length - 1

  return (
    <AnimatePresence>
      <motion.div
        key="tour-modal"
        data-design="2.0"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[80] flex items-center justify-center p-4 md:p-8"
        onClick={onClose}
      >
        {/* Backdrop */}
        <div className="absolute inset-0 bg-black/75 backdrop-blur-sm" />

        {/* Modal */}
        <motion.div
          initial={{ y: 24, scale: 0.96 }}
          animate={{ y: 0, scale: 1 }}
          exit={{ y: 24, scale: 0.96 }}
          transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
          onClick={(e) => e.stopPropagation()}
          className="relative w-full max-w-2xl bg-[var(--color-bg2)] border border-[var(--color-border)] rounded-cardLg shadow-[var(--shadow-floating)] overflow-hidden"
        >
          {/* Header — segments + close. Each segment width derives from elapsedMs
              so it pauses cleanly when paused=true. */}
          <header className="flex items-center gap-3 px-5 py-3.5 border-b border-[var(--color-border)]">
            <div className="flex gap-1.5 flex-1">
              {tour.slides.map((_, i) => {
                const filled = i < slideIdx
                const active = i === slideIdx
                const pct = filled ? 100 : active ? (elapsedMs / slideDurationMs) * 100 : 0
                return (
                  <div
                    key={i}
                    className="flex-1 h-[3px] rounded-full overflow-hidden bg-[var(--material-control)]"
                  >
                    <div
                      className="h-full bg-brand-primary"
                      style={{
                        width: `${pct}%`,
                        transition: filled ? 'none' : 'width 60ms linear',
                      }}
                    />
                  </div>
                )
              })}
            </div>
            <span className="text-[10px] font-mono text-text-muted">
              {slideIdx + 1}/{tour.slides.length}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="w-7 h-7 rounded-full flex items-center justify-center text-text-muted hover:text-text-primary hover:bg-[var(--material-control)] transition-colors"
              aria-label="Fechar tour"
            >
              <X size={14} />
            </button>
          </header>

          {/* Body */}
          <AnimatePresence mode="wait">
            <motion.div
              key={`${tour.id}-${slideIdx}`}
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              transition={{ duration: 0.22, ease: [0.32, 0.72, 0, 1] }}
              className="p-6 md:p-8"
            >
              <TourVisual kind={slide.visual} />

              <div className="mt-6">
                <div className="flex items-center gap-2 mb-2">
                  <span className="w-6 h-6 rounded-full flex items-center justify-center bg-brand-primary-soft-15">
                    <Icon size={11} className="text-brand-primary" />
                  </span>
                  <p className="label-uppercase font-syne text-[10px] font-bold tracking-[0.14em] text-brand-primary">
                    {slide.kicker}
                  </p>
                </div>
                <h2 className="font-syne text-2xl md:text-[28px] font-extrabold text-text-primary leading-[1.05]">
                  {slide.title}
                </h2>
                <p className="text-sm text-text-muted mt-3 leading-relaxed max-w-lg">
                  {slide.description}
                </p>
              </div>
            </motion.div>
          </AnimatePresence>

          {/* Footer */}
          <footer className="flex items-center gap-2 px-5 py-3.5 border-t border-[var(--color-border)] bg-[var(--material-card)]">
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              className="w-8 h-8 rounded-full flex items-center justify-center text-text-muted hover:text-text-primary hover:bg-[var(--material-control)] transition-colors"
              aria-label={paused ? 'Retomar' : 'Pausar'}
            >
              {paused ? <Play size={13} fill="currentColor" /> : <Pause size={13} />}
            </button>
            <button
              type="button"
              onClick={() => setSlideIdx((i) => Math.min(tour.slides.length - 1, i + 1))}
              disabled={isLast}
              className="w-8 h-8 rounded-full flex items-center justify-center text-text-muted hover:text-text-primary hover:bg-[var(--material-control)] transition-colors disabled:opacity-30"
              aria-label="Próximo slide"
            >
              <SkipForward size={13} />
            </button>

            <span className="text-[11px] text-text-muted ml-2">
              {tour.durationSec}s · {tour.label}
            </span>

            <div className="flex-1" />

            {isLast ? (
              <button
                type="button"
                onClick={finishAndGo}
                className="apex-cta-pill apex-cta-pill-primary text-xs"
              >
                Ir pra {tour.shortLabel} <ArrowRight size={12} />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setSlideIdx((i) => Math.min(tour.slides.length - 1, i + 1))}
                className="apex-cta-pill apex-cta-pill-secondary text-xs"
              >
                Próximo <ArrowRight size={12} />
              </button>
            )}
          </footer>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}
