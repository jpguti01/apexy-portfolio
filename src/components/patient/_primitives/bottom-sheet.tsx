'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { motion, AnimatePresence, useDragControls } from 'framer-motion'
import { cn } from '@/lib/utils'

type SnapPoint = 'compact' | 'expanded' | 'full'

const SNAP_HEIGHTS: Record<SnapPoint, string> = {
  compact: '40vh',
  expanded: '70vh',
  full: '95vh',
}

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  snapPoints?: SnapPoint[]
  defaultSnap?: SnapPoint
  closeOnBackdropClick?: boolean
  closeOnEscape?: boolean
  title?: string
  children: ReactNode
  className?: string
}

/**
 * BottomSheet — generalização de ExerciseBottomSheet. Snap states, drag,
 * backdrop, safe-area-inset, createPortal pra body (lição containing-block).
 *
 * Apex Excellence Fase 2A.0/16 patient primitives.
 *
 * Uso:
 * ```tsx
 * <BottomSheet open={open} onOpenChange={setOpen} title="Detalhes">
 *   {children}
 * </BottomSheet>
 * ```
 */
export function BottomSheet({
  open,
  onOpenChange,
  snapPoints = ['compact', 'expanded'],
  defaultSnap = 'expanded',
  closeOnBackdropClick = true,
  closeOnEscape = true,
  title,
  children,
  className,
}: Props) {
  const [snap, setSnap] = useState<SnapPoint>(defaultSnap)
  const [mounted, setMounted] = useState(false)
  const dragControls = useDragControls()
  const sheetRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (!closeOnEscape) return
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape' && open) onOpenChange(false)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, closeOnEscape, onOpenChange])

  useEffect(() => {
    if (open) setSnap(defaultSnap)
  }, [open, defaultSnap])

  if (!mounted) return null

  return createPortal(
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            data-testid="bottom-sheet-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => closeOnBackdropClick && onOpenChange(false)}
            className="fixed inset-0 z-[80] bg-black/50 backdrop-blur-sm"
          />
          <motion.div
            ref={sheetRef}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 280, damping: 30 }}
            drag="y"
            dragControls={dragControls}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.1, bottom: 0.4 }}
            onDragEnd={(_, info) => {
              if (info.velocity.y > 500 || info.offset.y > 150) {
                const currentIdx = snapPoints.indexOf(snap)
                const nextSnap = snapPoints[currentIdx - 1]
                if (nextSnap) {
                  setSnap(nextSnap)
                } else {
                  onOpenChange(false)
                }
              } else if (info.velocity.y < -500 || info.offset.y < -150) {
                const currentIdx = snapPoints.indexOf(snap)
                const nextSnap = snapPoints[currentIdx + 1]
                if (nextSnap) setSnap(nextSnap)
              }
            }}
            style={{ height: SNAP_HEIGHTS[snap] }}
            className={cn(
              'fixed bottom-0 left-0 right-0 z-[85] bg-[var(--color-bg)] rounded-t-3xl',
              'border-t border-[var(--color-border)] shadow-2xl',
              'pb-[max(0px,env(safe-area-inset-bottom))]',
              'flex flex-col overflow-hidden',
              className
            )}
          >
            <div
              onPointerDown={(e) => dragControls.start(e)}
              className="shrink-0 flex justify-center py-3 cursor-grab active:cursor-grabbing"
            >
              <div className="h-1 w-12 rounded-full bg-[var(--color-border)]" />
            </div>
            <div className="flex-1 overflow-y-auto">{children}</div>
          </motion.div>
        </>
      )}
    </AnimatePresence>,
    document.body
  )
}
