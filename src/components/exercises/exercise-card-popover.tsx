"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface Props {
  previewUrl: string | null;
  thumbnailUrl: string | null;
  name: string;
  children: ReactNode;
  delayMs?: number;
  enabled?: boolean;
}

const POPOVER_WIDTH = 240;
const POPOVER_HEIGHT = 240;

export function ExerciseCardPopover({
  previewUrl,
  thumbnailUrl,
  name,
  children,
  delayMs = 300,
  enabled = true,
}: Props) {
  const [visible, setVisible] = useState(false);
  const [position, setPosition] = useState<{ top: number; left: number } | null>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Não renderiza popover se desligado ou sem assets
  const canShow = enabled && (previewUrl || thumbnailUrl);

  function handleEnter(e: React.MouseEvent<HTMLDivElement>) {
    if (!canShow) return;
    const rect = e.currentTarget.getBoundingClientRect();
    // Tenta posicionar à direita da row; se não couber, posiciona à esquerda.
    let left = rect.right + 12;
    if (left + POPOVER_WIDTH > window.innerWidth - 8) {
      left = rect.left - POPOVER_WIDTH - 12;
    }
    const top = Math.min(
      Math.max(rect.top, 8),
      window.innerHeight - POPOVER_HEIGHT - 8
    );
    setPosition({ top, left });
    timer.current = setTimeout(() => setVisible(true), delayMs);
  }

  function handleLeave() {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
    setVisible(false);
  }

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  return (
    <div ref={wrapperRef} onMouseEnter={handleEnter} onMouseLeave={handleLeave}>
      {children}
      <AnimatePresence>
        {visible && position && canShow && (
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.15 }}
            style={{
              position: "fixed",
              top: position.top,
              left: position.left,
              width: POPOVER_WIDTH,
              height: POPOVER_HEIGHT,
              zIndex: 60,
              pointerEvents: "none",
            }}
            className="rounded-card overflow-hidden bg-app-bg border border-[var(--color-border)] shadow-2xl"
          >
            {previewUrl ? (
              <video
                src={previewUrl}
                poster={thumbnailUrl ?? undefined}
                autoPlay
                muted
                loop
                playsInline
                className="w-full h-full object-cover"
                aria-label={`Demo ${name}`}
              />
            ) : thumbnailUrl ? (
              <img
                src={thumbnailUrl}
                alt={`Demo ${name}`}
                className="w-full h-full object-cover"
                loading="lazy"
              />
            ) : null}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
