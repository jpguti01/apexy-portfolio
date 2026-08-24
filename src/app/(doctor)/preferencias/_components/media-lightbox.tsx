'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Pencil, MoveVertical, Loader2, Check } from 'lucide-react';

interface BaseProps {
  open: boolean;
  onClose: () => void;
  src: string | null;
  alt: string;
  onRequestChange: () => void;
}

interface PhotoProps extends BaseProps {
  variant: 'photo';
}

interface CoverProps extends BaseProps {
  variant: 'cover';
  initialPositionY: number;
  onSavePositionY: (y: number) => Promise<void>;
}

type Props = PhotoProps | CoverProps;

export function MediaLightbox(props: Props) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  // ESC fecha
  useEffect(() => {
    if (!props.open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') props.onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [props.open, props]);

  // Trava scroll do body enquanto aberto
  useEffect(() => {
    if (!props.open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, [props.open]);

  if (!mounted || !props.open || !props.src) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={props.variant === 'photo' ? 'Visualizar foto' : 'Visualizar capa'}
      className="fixed inset-0 z-[9999] flex flex-col bg-black/90 backdrop-blur-md"
      onClick={props.onClose}
    >
      {/* Top bar */}
      <div
        className="absolute top-0 left-0 right-0 z-10 flex items-center justify-between px-5 py-4"
        onClick={(e) => e.stopPropagation()}
      >
        <span className="text-xs uppercase tracking-[0.32em] text-white/60">
          {props.variant === 'photo' ? 'Foto de perfil' : 'Capa'}
        </span>
        <button
          type="button"
          onClick={props.onClose}
          aria-label="Fechar"
          className="h-9 w-9 grid place-items-center rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
        >
          <X size={18} />
        </button>
      </div>

      {/* Conteúdo central */}
      <div
        className="flex-1 grid place-items-center px-6 py-16 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {props.variant === 'photo' ? (
          <PhotoView src={props.src} alt={props.alt} />
        ) : (
          <CoverView
            src={props.src}
            alt={props.alt}
            initialPositionY={props.initialPositionY}
            onSavePositionY={props.onSavePositionY}
          />
        )}
      </div>

      {/* Footer actions */}
      <div
        className="absolute bottom-0 left-0 right-0 z-10 flex items-center justify-center gap-2 px-5 py-5"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={props.onRequestChange}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white text-black text-sm font-medium hover:bg-white/90 transition-colors"
        >
          <Pencil size={14} />
          {props.variant === 'photo' ? 'Trocar foto' : 'Trocar capa'}
        </button>
        <button
          type="button"
          onClick={props.onClose}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white/10 hover:bg-white/15 text-white text-sm font-medium transition-colors"
        >
          Fechar
        </button>
      </div>
    </div>,
    document.body,
  );
}

function PhotoView({ src, alt }: { src: string; alt: string }) {
  return (

    <img
      src={src}
      alt={alt}
      className="max-h-full max-w-full rounded-2xl object-contain shadow-2xl"
      style={{ maxHeight: 'calc(100vh - 220px)' }}
    />
  );
}

function CoverView({
  src,
  alt,
  initialPositionY,
  onSavePositionY,
}: {
  src: string;
  alt: string;
  initialPositionY: number;
  onSavePositionY: (y: number) => Promise<void>;
}) {
  const [y, setY] = useState(initialPositionY);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const dirty = y !== initialPositionY;

  async function handleSave() {
    if (!dirty || saving) return;
    setSaving(true);
    setSaved(false);
    try {
      await onSavePositionY(y);
      setSaved(true);
      window.setTimeout(() => setSaved(false), 1500);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="w-full max-w-[1280px] flex flex-col gap-5">
      {/* Preview com posição aplicada (mesma proporção da capa real: 3:1) */}
      <div
        className="relative w-full overflow-hidden rounded-2xl border border-white/10 bg-black"
        style={{ aspectRatio: '3 / 1' }}
      >
        { }
        <img
          src={src}
          alt={alt}
          className="absolute inset-0 h-full w-full object-cover"
          style={{ objectPosition: `50% ${y}%` }}
        />
        {/* Linhas guia centro pra orientar o ajuste */}
        <div className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-white/15" />
        <div className="pointer-events-none absolute inset-y-0 left-1/2 w-px bg-white/15" />
      </div>

      {/* Slider Y */}
      <div className="flex items-center gap-4 rounded-2xl bg-white/5 border border-white/10 px-5 py-4">
        <MoveVertical size={18} className="text-white/60 shrink-0" />
        <div className="flex-1">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs uppercase tracking-widest text-white/60">Ajustar posição vertical</span>
            <span className="text-xs text-white/50 tabular-nums">{y}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            step={1}
            value={y}
            onChange={(e) => setY(Number(e.target.value))}
            className="w-full accent-[var(--color-primary,#d4f56a)]"
            aria-label="Posição vertical da capa"
          />
          <div className="flex justify-between mt-1 text-[10px] uppercase tracking-widest text-white/40">
            <span>Topo</span>
            <span>Centro</span>
            <span>Base</span>
          </div>
        </div>
        <button
          type="button"
          onClick={handleSave}
          disabled={!dirty || saving}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white text-black text-sm font-medium disabled:opacity-40 disabled:cursor-not-allowed hover:bg-white/90 transition-colors"
        >
          {saving ? (
            <Loader2 size={14} className="animate-spin" />
          ) : saved ? (
            <Check size={14} />
          ) : null}
          {saving ? 'Salvando…' : saved ? 'Salvo' : 'Salvar posição'}
        </button>
      </div>
    </div>
  );
}
