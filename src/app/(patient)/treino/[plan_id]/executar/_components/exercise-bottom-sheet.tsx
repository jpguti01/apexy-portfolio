"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useSpring, animated } from "@react-spring/web";
import { useDrag } from "@use-gesture/react";

interface Props {
  snap: "compact" | "expanded";
  onSnapChange: (snap: "compact" | "expanded") => void;
  children: ReactNode;
}

const COMPACT_RATIO = 0.30;
const EXPANDED_RATIO = 0.70;

export function ExerciseBottomSheet({ snap, onSnapChange, children }: Props) {
  const [viewportH, setViewportH] = useState(() => (typeof window !== "undefined" ? window.innerHeight : 800));

  useEffect(() => {
    function onResize() { setViewportH(window.innerHeight); }
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const compactY = viewportH * (1 - COMPACT_RATIO);
  const expandedY = viewportH * (1 - EXPANDED_RATIO);
  const targetY = snap === "expanded" ? expandedY : compactY;

  const [{ y }, api] = useSpring(() => ({ y: targetY, config: { tension: 220, friction: 28 } }));

  useEffect(() => { api.start({ y: targetY }); }, [targetY, api]);

  const bind = useDrag(
    ({ last, movement: [, my], velocity: [, vy] }) => {
      const current = targetY + my;
      if (last) {
        const fastUp = vy < -0.5 && my < 0;
        const fastDown = vy > 0.5 && my > 0;
        const midpoint = (compactY + expandedY) / 2;
        if (fastUp || current < midpoint) onSnapChange("expanded");
        else if (fastDown || current > midpoint) onSnapChange("compact");
        else onSnapChange(snap);
      } else {
        api.start({ y: Math.max(expandedY - 40, Math.min(compactY + 40, current)), immediate: true });
      }
    },
    { axis: "y", filterTaps: true }
  );

  return (
    <animated.div
      style={{ y, height: viewportH }}
      className="fixed left-0 right-0 top-0 z-30 will-change-transform"
    >
      <div className="h-full rounded-t-[20px] border-t border-[var(--color-border-mid)] bg-surface flex flex-col">
        <div
          {...bind()}
          role="button"
          aria-label="Arrastar painel de séries"
          className="pt-3 pb-2 px-6 flex items-center justify-center cursor-grab active:cursor-grabbing touch-none"
        >
          <span className="block h-1 w-10 rounded-full bg-[var(--color-border-mid)]" aria-hidden="true" />
        </div>
        <div className="flex-1 overflow-y-auto px-4 pb-[env(safe-area-inset-bottom)] pt-1">
          {children}
        </div>
      </div>
    </animated.div>
  );
}
