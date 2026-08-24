'use client';

import { useEffect, useRef, useState } from 'react';
import { Camera, ChevronsLeftRight, Maximize2 } from 'lucide-react';
import type { BodySession } from './body-360-card';

interface Props {
  before: BodySession;
  after: BodySession;
}

const ANGLES = ['front', 'side', 'back', 'other'] as const;
type Angle = typeof ANGLES[number];

const ANGLE_LABELS: Record<Angle, string> = {
  front: 'Frente',
  side: 'Lateral',
  back: 'Costas',
  other: 'Outra',
};

function fmtDate(iso: string): string {
  const d = new Date(iso + 'T12:00:00');
  return d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' });
}

/**
 * Slider draggable antes/depois com clip-path animado.
 * - Vertical handle lime no centro inicial (50%)
 * - Drag horizontal (mouse + touch) revela mais "depois" à direita ou mais "antes" à esquerda
 * - Tap nas thumbnails de ângulo troca qual par de fotos é mostrado
 * - Animação de "pulse" 2× no handle quando idle pra indicar interatividade
 */
export function Body360BeforeAfterSlider({ before, after }: Props) {
  const [angle, setAngle] = useState<Angle>('front');
  const [splitPct, setSplitPct] = useState(50);
  const [dragging, setDragging] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const beforePhoto = before.photos.find((p) => p.angle === angle);
  const afterPhoto = after.photos.find((p) => p.angle === angle);

  // Hint pulse: depois de 3s sem interação, pulse no handle
  useEffect(() => {
    if (hasInteracted) return;
    const t = setTimeout(() => {
      // re-trigger CSS animation via state flip
      setHasInteracted(false);
    }, 3000);
    return () => clearTimeout(t);
  }, [hasInteracted]);

  function updateFromClientX(clientX: number) {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setSplitPct(Math.max(0, Math.min(100, pct)));
  }

  function onPointerDown(e: React.PointerEvent) {
    setDragging(true);
    setHasInteracted(true);
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    updateFromClientX(e.clientX);
  }
  function onPointerMove(e: React.PointerEvent) {
    if (!dragging) return;
    updateFromClientX(e.clientX);
  }
  function onPointerUp(e: React.PointerEvent) {
    setDragging(false);
    try { (e.target as HTMLElement).releasePointerCapture(e.pointerId); } catch { /* noop */ }
  }

  // Track click pra mover o split direto pra posição (não só drag)
  function onTrackClick(e: React.MouseEvent) {
    if (dragging) return;
    setHasInteracted(true);
    updateFromClientX(e.clientX);
  }

  return (
    <div className="space-y-3">
      {/* Angle pills */}
      <div className="flex justify-center gap-1.5">
        {ANGLES.map((a) => {
          const hasPair = before.photos.some((p) => p.angle === a)
            && after.photos.some((p) => p.angle === a);
          if (!hasPair) return null;
          const active = a === angle;
          return (
            <button
              key={a}
              onClick={() => setAngle(a)}
              className={`inline-flex items-center rounded-full border px-2.5 py-1 font-syne text-[10px] font-bold tracking-wider uppercase transition-colors ${
                active
                  ? 'border-brand-primary bg-brand-primary text-on-primary'
                  : 'border-[var(--color-border)] text-text-muted hover:border-brand-primary/40'
              }`}
            >
              {ANGLE_LABELS[a]}
            </button>
          );
        })}
      </div>

      {/* Slider */}
      <div
        ref={containerRef}
        onClick={onTrackClick}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        className="relative aspect-[3/4] w-full overflow-hidden rounded-[14px] border border-[var(--color-border)] bg-[var(--material-control)] touch-none select-none cursor-ew-resize"
        style={{ touchAction: 'none' }}
      >
        {/* "After" full layer (será revelado conforme o split aumenta) */}
        {afterPhoto?.signed_url ? (

          <img
            src={afterPhoto.signed_url}
            alt={`Depois — ${ANGLE_LABELS[angle]}`}
            className="absolute inset-0 h-full w-full object-cover pointer-events-none"
            draggable={false}
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-text-faint">
            <Camera size={20} />
          </div>
        )}

        {/* "Before" layer com clip-path (esconde tudo > splitPct) */}
        {beforePhoto?.signed_url && (
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              clipPath: `inset(0 ${100 - splitPct}% 0 0)`,
              WebkitClipPath: `inset(0 ${100 - splitPct}% 0 0)`,
            }}
          >
            { }
            <img
              src={beforePhoto.signed_url}
              alt={`Antes — ${ANGLE_LABELS[angle]}`}
              className="absolute inset-0 h-full w-full object-cover"
              draggable={false}
            />
          </div>
        )}

        {/* Top labels */}
        <div className="absolute inset-x-0 top-2 flex justify-between px-3 pointer-events-none">
          <div className="rounded-full bg-black/60 px-2 py-0.5 backdrop-blur-sm">
            <p className="text-[10px] font-bold uppercase tracking-wider text-white">
              Antes · {fmtDate(before.taken_at)}
            </p>
          </div>
          <div className="rounded-full bg-brand-primary px-2 py-0.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-on-primary">
              Depois · {fmtDate(after.taken_at)}
            </p>
          </div>
        </div>

        {/* Vertical split line */}
        <div
          className="absolute top-0 bottom-0 w-0.5 bg-brand-primary shadow-[0_0_12px_rgba(212,245,106,0.6)] pointer-events-none"
          style={{ left: `${splitPct}%`, transform: 'translateX(-50%)' }}
        />

        {/* Draggable handle */}
        <div
          className={`absolute top-1/2 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-brand-primary shadow-lg ring-2 ring-brand-primary/20 ${
            !hasInteracted ? 'animate-pulse' : ''
          }`}
          style={{ left: `${splitPct}%`, cursor: dragging ? 'grabbing' : 'grab' }}
        >
          <ChevronsLeftRight size={18} className="text-on-primary" strokeWidth={2.5} />
        </div>

        {/* Weight delta footer (overlay) */}
        {after.weight_kg != null && before.weight_kg != null && (
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-3 pointer-events-none">
            <p className="text-center text-[11px] text-white/90">
              {before.weight_kg.toFixed(1)} kg →{' '}
              <span className="font-bold text-white">{after.weight_kg.toFixed(1)} kg</span>
              {' · '}
              <span
                className={
                  after.weight_kg < before.weight_kg
                    ? 'text-brand-primary font-bold'
                    : 'text-[rgb(245_135_74)] font-bold'
                }
              >
                {after.weight_kg > before.weight_kg ? '+' : ''}
                {(after.weight_kg - before.weight_kg).toFixed(1)} kg
              </span>
            </p>
          </div>
        )}
      </div>

      {/* Hint */}
      {!hasInteracted && (
        <p className="flex items-center justify-center gap-1.5 text-[10.5px] text-text-muted">
          <Maximize2 size={10} />
          Arraste o handle pra comparar antes e depois
        </p>
      )}
    </div>
  );
}
