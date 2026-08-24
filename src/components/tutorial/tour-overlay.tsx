'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ChevronRight, ChevronLeft } from 'lucide-react';
import type { TourStep } from '@/lib/tutorial/steps';

interface Props {
  steps: TourStep[];
  /** Se true, abre o tour. Controle externo. */
  open: boolean;
  onClose: (status: 'completed' | 'skipped') => void;
}

interface Rect {
  top: number;
  left: number;
  width: number;
  height: number;
}

const PADDING = 8;

export function TourOverlay({ steps, open, onClose }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [index, setIndex] = useState(0);
  const [targetRect, setTargetRect] = useState<Rect | null>(null);
  const finishedRef = useRef(false);

  const step = steps[index];
  const isLast = index === steps.length - 1;

  // Navega para a rota do step quando ele muda
  useEffect(() => {
    if (!open || !step) return;
    if (pathname !== step.route) {
      router.push(step.route);
    }
  }, [open, step, pathname, router]);

  // Mede o target após o paint
  useEffect(() => {
    if (!open || !step || !step.target) {
      setTargetRect(null);
      return;
    }
    let cancelled = false;
    let attempts = 0;

    const measure = () => {
      const el = document.querySelector(step.target!) as HTMLElement | null;
      if (el) {
        const r = el.getBoundingClientRect();
        if (!cancelled) {
          setTargetRect({
            top: r.top - PADDING,
            left: r.left - PADDING,
            width: r.width + PADDING * 2,
            height: r.height + PADDING * 2,
          });
        }
        return true;
      }
      return false;
    };

    if (measure()) return;
    // Retenta enquanto a rota carrega (até ~2s)
    const interval = setInterval(() => {
      attempts += 1;
      if (measure() || attempts > 20) clearInterval(interval);
    }, 100);

    const onResize = () => measure();
    window.addEventListener('resize', onResize);
    window.addEventListener('scroll', onResize, true);

    return () => {
      cancelled = true;
      clearInterval(interval);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onResize, true);
    };
  }, [open, step, pathname]);

  const finish = useCallback(
    async (status: 'completed' | 'skipped') => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      try {
        await fetch('/api/tutorial/complete', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status }),
        });
      } catch {
        // não-bloqueante
      }
      // Limpa ?tour=1 da URL
      if (searchParams.get('tour')) {
        const params = new URLSearchParams(searchParams.toString());
        params.delete('tour');
        const qs = params.toString();
        router.replace(pathname + (qs ? `?${qs}` : ''));
      }
      onClose(status);
    },
    [onClose, router, pathname, searchParams]
  );

  const next = () => {
    if (isLast) {
      finish('completed');
    } else {
      setIndex((i) => i + 1);
    }
  };
  const prev = () => setIndex((i) => Math.max(0, i - 1));
  const skip = () => finish('skipped');

  // ESC fecha
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') skip();
      if (e.key === 'ArrowRight') next();
      if (e.key === 'ArrowLeft') prev();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, isLast]);

  if (!open || !step) return null;

  const placement = step.placement ?? 'bottom';
  const isCenter = placement === 'center' || !targetRect;

  return (
    <AnimatePresence>
      <motion.div
        key="tour-root"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[9999] pointer-events-none"
      >
        {/* Backdrop com recorte do spotlight */}
        <svg className="absolute inset-0 w-full h-full pointer-events-auto" onClick={skip}>
          <defs>
            <mask id="tour-mask">
              <rect width="100%" height="100%" fill="white" />
              {targetRect && !isCenter && (
                <rect
                  x={targetRect.left}
                  y={targetRect.top}
                  width={targetRect.width}
                  height={targetRect.height}
                  rx={12}
                  fill="black"
                />
              )}
            </mask>
          </defs>
          <rect
            width="100%"
            height="100%"
            fill="rgba(7, 11, 20, 0.78)"
            mask="url(#tour-mask)"
          />
        </svg>

        {/* Halo no target */}
        {targetRect && !isCenter && (
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            className="absolute pointer-events-none rounded-[12px] ring-2 ring-[#d4f56a] ring-offset-0 shadow-[0_0_0_4px_rgba(212,245,106,0.25)]"
            style={{
              top: targetRect.top,
              left: targetRect.left,
              width: targetRect.width,
              height: targetRect.height,
            }}
          />
        )}

        {/* Tooltip */}
        <Tooltip
          step={step}
          index={index}
          total={steps.length}
          rect={targetRect}
          isCenter={isCenter}
          onPrev={prev}
          onNext={next}
          onSkip={skip}
          isFirst={index === 0}
          isLast={isLast}
        />
      </motion.div>
    </AnimatePresence>
  );
}

function Tooltip({
  step,
  index,
  total,
  rect,
  isCenter,
  onPrev,
  onNext,
  onSkip,
  isFirst,
  isLast,
}: {
  step: TourStep;
  index: number;
  total: number;
  rect: Rect | null;
  isCenter: boolean;
  onPrev: () => void;
  onNext: () => void;
  onSkip: () => void;
  isFirst: boolean;
  isLast: boolean;
}) {
  const TOOLTIP_W = 320;
  const TOOLTIP_GAP = 16;

  let style: React.CSSProperties = {};
  if (isCenter || !rect) {
    style = {
      top: '50%',
      left: '50%',
      transform: 'translate(-50%, -50%)',
      width: Math.min(TOOLTIP_W, typeof window !== 'undefined' ? window.innerWidth - 32 : TOOLTIP_W),
    };
  } else {
    const placement = step.placement ?? 'bottom';
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1024;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 768;

    if (placement === 'right') {
      style.left = Math.min(rect.left + rect.width + TOOLTIP_GAP, vw - TOOLTIP_W - 16);
      style.top = Math.max(16, Math.min(rect.top, vh - 200));
      style.width = TOOLTIP_W;
    } else if (placement === 'left') {
      style.left = Math.max(16, rect.left - TOOLTIP_W - TOOLTIP_GAP);
      style.top = Math.max(16, Math.min(rect.top, vh - 200));
      style.width = TOOLTIP_W;
    } else if (placement === 'top') {
      style.left = Math.max(16, Math.min(rect.left, vw - TOOLTIP_W - 16));
      style.top = Math.max(16, rect.top - 180);
      style.width = TOOLTIP_W;
    } else {
      style.left = Math.max(16, Math.min(rect.left, vw - TOOLTIP_W - 16));
      style.top = Math.min(rect.top + rect.height + TOOLTIP_GAP, vh - 200);
      style.width = TOOLTIP_W;
    }
  }

  return (
    <motion.div
      key={step.id}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.18 }}
      className="absolute pointer-events-auto bg-[#0F1521] border border-white/10 rounded-2xl shadow-2xl p-5"
      style={style}
    >
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-center gap-2 text-[10px] font-semibold tracking-[0.14em] uppercase text-[#d4f56a]">
          <span>Tour</span>
          <span className="text-text-muted/60">·</span>
          <span className="text-text-muted">
            {index + 1} de {total}
          </span>
        </div>
        <button
          onClick={onSkip}
          aria-label="Fechar tour"
          className="text-text-muted hover:text-text-primary transition-colors -mt-1 -mr-1 p-1"
        >
          <X size={16} />
        </button>
      </div>

      <h3 className="text-text-primary font-semibold text-lg mb-1.5 leading-snug">{step.title}</h3>
      <p className="text-text-muted text-sm leading-relaxed mb-5">{step.body}</p>

      {/* Progress dots */}
      <div className="flex items-center gap-1.5 mb-4">
        {Array.from({ length: total }).map((_, i) => (
          <span
            key={i}
            className={`h-1 rounded-full transition-all ${
              i === index ? 'w-6 bg-[#d4f56a]' : 'w-1.5 bg-white/15'
            }`}
          />
        ))}
      </div>

      <div className="flex items-center justify-between gap-2">
        <button
          onClick={onSkip}
          className="text-xs text-text-muted hover:text-text-primary transition-colors px-2 py-1.5"
        >
          Pular tour
        </button>
        <div className="flex items-center gap-2">
          {!isFirst && (
            <button
              onClick={onPrev}
              className="flex items-center gap-1 text-sm text-text-muted hover:text-text-primary px-3 py-2 rounded-lg hover:bg-[var(--material-control)] transition"
            >
              <ChevronLeft size={14} />
              Voltar
            </button>
          )}
          <button
            onClick={onNext}
            className="flex items-center gap-1.5 text-sm font-semibold text-app-bg bg-gradient-to-r from-[#d4f56a] to-[#9cc84a] px-4 py-2 rounded-lg hover:opacity-95 transition"
          >
            {isLast ? 'Finalizar' : 'Próximo'}
            {!isLast && <ChevronRight size={14} />}
          </button>
        </div>
      </div>
    </motion.div>
  );
}
