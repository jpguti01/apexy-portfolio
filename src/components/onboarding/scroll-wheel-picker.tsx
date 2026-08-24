'use client';

import { motion } from 'framer-motion';
import { useId, useMemo, useRef } from 'react';
import { cn } from '@/lib/utils';

interface Props {
  min: number;
  max: number;
  step?: number;
  value: number;
  onChange: (v: number) => void;
  suffix?: string;
  formatLabel?: (v: number) => string;
  label?: string;
  compact?: boolean;
}

const ITEM_HEIGHT = 56;
const VISIBLE = 5;

export function ScrollWheelPicker({
  min,
  max,
  step = 1,
  value,
  onChange,
  suffix,
  formatLabel,
  label,
  compact = false,
}: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const wheelRef = useRef(0);
  const id = useId();

  const items = useMemo(() => {
    const values: number[] = [];
    for (let v = min; v <= max; v = Math.round((v + step) * 1e6) / 1e6) {
      values.push(v);
    }
    return values;
  }, [min, max, step]);
  const index = Math.max(0, items.findIndex((v) => Math.abs(v - value) < step / 2));
  const safeIndex = index === -1 ? 0 : index;

  function commitIndex(nextIndex: number) {
    const clamped = Math.max(0, Math.min(items.length - 1, nextIndex));
    const next = items[clamped];
    if (next === undefined || Math.abs(next - value) < step / 2) return;
    onChange(next);
    if (typeof navigator !== 'undefined') {
      const nav = navigator as Navigator & { vibrate?: (pattern: number) => boolean };
      nav.vibrate?.(8);
    }
  }

  function clampedChange(next: number) {
    if (next < min || next > max) return;
    const nextIndex = items.findIndex((v) => Math.abs(v - next) < step / 2);
    commitIndex(nextIndex);
  }

  function onKey(e: React.KeyboardEvent) {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      clampedChange(Math.round((value + step) * 1e6) / 1e6);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      clampedChange(Math.round((value - step) * 1e6) / 1e6);
    } else if (e.key === 'PageUp') {
      e.preventDefault();
      commitIndex(safeIndex + 5);
    } else if (e.key === 'PageDown') {
      e.preventDefault();
      commitIndex(safeIndex - 5);
    } else if (e.key === 'Home') {
      e.preventDefault();
      commitIndex(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      commitIndex(items.length - 1);
    }
  }

  function onDragEnd(_e: unknown, info: { offset: { y: number } }) {
    const delta = Math.round(-info.offset.y / ITEM_HEIGHT);
    commitIndex(safeIndex + delta);
  }

  function onWheel(e: React.WheelEvent<HTMLDivElement>) {
    e.preventDefault();
    const now = Date.now();
    if (now - wheelRef.current < 70) return;
    wheelRef.current = now;
    commitIndex(safeIndex + (e.deltaY > 0 ? 1 : -1));
  }

  return (
    <div
      ref={ref}
      role="listbox"
      tabIndex={0}
      aria-label={label}
      aria-activedescendant={`${id}-${safeIndex}`}
      onKeyDown={onKey}
      onWheel={onWheel}
      className={cn(
        'group relative overflow-hidden select-none touch-none rounded-cardLg focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary/70',
        compact ? 'h-[236px]' : 'h-[280px] md:h-[304px]'
      )}
    >
      <div className="absolute inset-x-0 top-0 z-20 h-20 bg-gradient-to-b from-app-bg via-app-bg/90 to-transparent pointer-events-none" />
      <div className="absolute inset-x-0 bottom-0 z-20 h-20 bg-gradient-to-t from-app-bg via-app-bg/90 to-transparent pointer-events-none" />
      <div className="absolute inset-x-0 top-1/2 z-10 h-16 -translate-y-1/2 rounded-card border-y border-border-subtle bg-white/[0.025] shadow-[0_0_28px_rgba(212,245,106,0.08)] pointer-events-none" />
      <motion.div
        drag="y"
        dragConstraints={{ top: -(items.length - 1) * ITEM_HEIGHT, bottom: 0 }}
        onDragEnd={onDragEnd}
        animate={{ y: -safeIndex * ITEM_HEIGHT + ITEM_HEIGHT * (VISIBLE - 1) / 2 }}
        transition={{ type: 'spring', stiffness: 260, damping: 28 }}
        className="absolute inset-x-0 top-0 cursor-grab active:cursor-grabbing"
      >
        {items.map((v, i) => {
          const dist = Math.abs(i - safeIndex);
          const selected = i === safeIndex;
          const opacity = Math.max(0.16, 1 - dist * 0.26);
          const scale = selected ? 1.14 : Math.max(0.88, 1 - dist * 0.035);
          return (
            <button
              key={v}
              id={`${id}-${i}`}
              type="button"
              role="option"
              aria-selected={selected}
              onClick={() => commitIndex(i)}
              style={{ height: ITEM_HEIGHT, opacity, transform: `scale(${scale})` }}
              className={cn(
                'mx-auto flex w-full items-center justify-center rounded-card text-2xl font-semibold text-text-primary transition-[opacity,transform,color] duration-200 numeric',
                selected ? 'text-[30px] md:text-[34px]' : 'text-text-muted hover:text-text-primary'
              )}
            >
              {formatLabel ? formatLabel(v) : v}
              {suffix && (
                <span
                  className={cn(
                    'ml-1.5 text-base font-normal',
                    selected ? 'text-text-muted' : 'text-text-faint'
                  )}
                >
                  {suffix}
                </span>
              )}
            </button>
          );
        })}
      </motion.div>
    </div>
  );
}
