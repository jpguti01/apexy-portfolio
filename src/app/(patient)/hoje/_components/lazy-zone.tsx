"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

interface Props {
  children: ReactNode;
  /** Min height da zona pra evitar layout shift antes do hydrate. */
  minHeight?: number;
  /** Margem antes da viewport pra começar a hidratar (padrão 200px). */
  rootMargin?: string;
}

export function LazyZone({ children, minHeight = 300, rootMargin = "200px" }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") {
      // Fallback: navegadores muito antigos renderizam direto
      setVisible(true);
      return;
    }
    const node = ref.current;
    if (!node) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          obs.disconnect();
        }
      },
      { threshold: 0.1, rootMargin }
    );
    obs.observe(node);
    return () => obs.disconnect();
  }, [rootMargin]);

  return (
    <div
      ref={ref}
      style={!visible ? { minHeight } : undefined}
      role={!visible ? "status" : undefined}
      aria-busy={!visible || undefined}
    >
      {visible ? children : (
        <div
          aria-hidden="true"
          className="h-full min-h-24 animate-pulse rounded-lg bg-white/[0.015]"
        />
      )}
    </div>
  );
}
