"use client";

import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { MOOD_LABELS, MOOD_COLORS, type MoodValue } from "@/lib/checkin/mood-labels";

const LEVELS: MoodValue[] = [1, 2, 3, 4, 5];
const BAR_HEIGHTS = [8, 12, 16, 20, 24];

interface Props {
  value: number | null;
  onChange: (mood: MoodValue) => void;
  disabled?: boolean;
}

export function MoodSelector({ value, onChange, disabled }: Props) {
  const hasSelection = value != null && value >= 1 && value <= 5;

  return (
    <motion.div
      initial="hidden"
      animate="shown"
      variants={{
        shown: { transition: { staggerChildren: 0.05, delayChildren: 0.05 } },
      }}
      className="grid grid-cols-5 gap-2"
    >
      {LEVELS.map((level) => {
        const selected = value === level;
        const rawColor = MOOD_COLORS[level];
        const color = rawColor === "gradient" ? "var(--color-primary)" : rawColor;
        const dimmed = hasSelection && !selected;

        return (
          <motion.button
            key={level}
            type="button"
            disabled={disabled}
            onClick={() => onChange(level)}
            variants={{
              hidden: { opacity: 0, y: 8 },
              shown: {
                opacity: 1,
                y: 0,
                transition: { type: "spring", stiffness: 360, damping: 28 },
              },
            }}
            whileHover={
              !disabled
                ? {
                    scale: 1.03,
                    transition: { type: "spring", stiffness: 400, damping: 25 },
                  }
                : undefined
            }
            whileTap={!disabled ? { scale: 0.96 } : undefined}
            animate={{ opacity: dimmed ? 0.45 : 1 }}
            className={cn(
              "flex flex-col items-center gap-2 px-2 py-3 rounded-input transition-colors",
              "focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary/50",
              selected
                ? "border backdrop-blur-[2px]"
                : "border border-transparent hover:bg-[var(--material-card)]"
            )}
            style={
              selected
                ? {
                    borderColor: `${color}59`,
                    backgroundColor: `${color}10`,
                  }
                : undefined
            }
            aria-pressed={selected}
            aria-label={MOOD_LABELS[level]}
          >
            <svg
              width="48"
              height="28"
              viewBox="0 0 48 28"
              fill="none"
              style={
                selected && level === 5
                  ? { filter: "drop-shadow(0 0 8px rgba(212,245,106,0.5))" }
                  : undefined
              }
            >
              <defs>
                <linearGradient id="mood-bar-gradient" x1="0%" y1="100%" x2="0%" y2="0%">
                  <stop offset="0%" stopColor="#9cc84a" />
                  <stop offset="100%" stopColor="var(--color-primary)" />
                </linearGradient>
              </defs>
              {BAR_HEIGHTS.map((h, idx) => {
                const barX = 4 + idx * 8;
                const barY = 28 - h;
                const isActive = idx < level;
                const fill = isActive
                  ? level === 5
                    ? "url(#mood-bar-gradient)"
                    : color
                  : "rgba(255,255,255,0.08)";
                return (
                  <motion.rect
                    key={idx}
                    x={barX}
                    y={barY}
                    width={5}
                    height={h}
                    rx={1.5}
                    fill={fill}
                    initial={false}
                    animate={{ opacity: 1 }}
                    style={{ transformOrigin: `${barX + 2.5}px 28px` }}
                  />
                );
              })}
            </svg>
            <span
              className={cn(
                "label-eyebrow transition-colors text-center",
                selected ? "text-text-primary" : "text-text-muted"
              )}
              style={selected && level === 5 ? { color: "var(--color-primary)" } : undefined}
            >
              {MOOD_LABELS[level]}
            </span>
          </motion.button>
        );
      })}
    </motion.div>
  );
}
