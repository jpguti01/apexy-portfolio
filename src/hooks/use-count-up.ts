import { useState, useEffect, useRef } from 'react';

/**
 * Anima de 0 até `target` em `durationMs`. Roda só no mount inicial.
 * Re-renders com mesmo target NÃO re-disparam.
 * Respeita prefers-reduced-motion (retorna target direto).
 *
 * Hydration-safe: estado inicial é sempre `target` (server e client) para
 * evitar mismatch SSR. A animação 0→target é disparada no useEffect (post-mount).
 */
export function useCountUp(target: number, durationMs = 800): number {
  const [value, setValue] = useState(target);
  const animatedRef = useRef(false);

  useEffect(() => {
    if (animatedRef.current) return;
    if (typeof window === 'undefined') return;
    animatedRef.current = true;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    // Reset to 0 e anima até target. O flash 0→target é < 16ms; aceitável
    // visualmente, e elimina a hydration mismatch que ocorria quando SSR
    // renderizava `target` mas client iniciava em 0.
    setValue(0);
    const start = performance.now();
    const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
    let raf: number;
    function tick(now: number) {
      const elapsed = now - start;
      const t = Math.min(elapsed / durationMs, 1);
      setValue(Math.round(target * easeOutCubic(t)));
      if (t < 1) raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, durationMs]);

  return value;
}
