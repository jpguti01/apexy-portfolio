"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { Maximize2, Minus, Plus, RotateCcw, X } from "lucide-react";

interface Props {
  src: string;
  alt?: string;
  onClose: () => void;
}

const SCALE_MIN = 1;
const SCALE_MAX = 6;
const SCALE_STEP = 0.5;

function clampScale(scale: number) {
  return Math.max(SCALE_MIN, Math.min(SCALE_MAX, scale));
}

function subscribeToClient() {
  return () => {};
}

/**
 * Lightbox fullscreen com zoom (botões + scroll wheel) e pan (click+drag).
 * Usado pra ler rótulos pequenos em fotos de embalagem (peso, ingredientes, etc.).
 *
 * Comportamento:
 *  - Zoom: scroll wheel ou botões +/-
 *  - Pan: só ativo quando scale > 1; mousedown+drag move a imagem
 *  - Reset: botão volta scale=1, pos=0,0
 *  - Fechar: ESC, click no backdrop, ou X
 *  - Touch: pinch zoom (2 dedos) + drag (1 dedo)
 */
export function ImageLightbox({ src, alt, onClose }: Props) {
  const mounted = useSyncExternalStore(subscribeToClient, () => true, () => false);
  const [scale, setScale] = useState(1);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const dragStart = useRef<{ x: number; y: number; px: number; py: number } | null>(null);
  const pinchStart = useRef<{ dist: number; scale: number } | null>(null);

  const zoomIn = useCallback(() => setScale((current) => clampScale(current + SCALE_STEP)), []);
  const zoomOut = useCallback(() => {
    setScale((current) => {
      const next = clampScale(current - SCALE_STEP);
      if (next === 1) setPos({ x: 0, y: 0 });
      return next;
    });
  }, []);
  const reset = useCallback(() => {
    setScale(1);
    setPos({ x: 0, y: 0 });
  }, []);

  // ESC fecha + trava scroll do body
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
      else if (e.key === "+" || e.key === "=") zoomIn();
      else if (e.key === "-" || e.key === "_") zoomOut();
      else if (e.key === "0") reset();
    }
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose, reset, zoomIn, zoomOut]);

  function onWheel(e: React.WheelEvent) {
    e.preventDefault();
    const delta = e.deltaY < 0 ? SCALE_STEP : -SCALE_STEP;
    setScale((s) => {
      const next = clampScale(s + delta);
      if (next === 1) setPos({ x: 0, y: 0 });
      return next;
    });
  }

  function onMouseDown(e: React.MouseEvent) {
    if (scale <= 1) return;
    e.preventDefault();
    setDragging(true);
    dragStart.current = { x: e.clientX, y: e.clientY, px: pos.x, py: pos.y };
  }

  function onMouseMove(e: React.MouseEvent) {
    if (!dragging || !dragStart.current) return;
    const dx = e.clientX - dragStart.current.x;
    const dy = e.clientY - dragStart.current.y;
    setPos({ x: dragStart.current.px + dx, y: dragStart.current.py + dy });
  }

  function onMouseUp() {
    setDragging(false);
    dragStart.current = null;
  }

  // Touch: 1 dedo = pan, 2 dedos = pinch zoom
  function onTouchStart(e: React.TouchEvent) {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      pinchStart.current = { dist: Math.hypot(dx, dy), scale };
    } else if (e.touches.length === 1 && scale > 1) {
      dragStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY, px: pos.x, py: pos.y };
      setDragging(true);
    }
  }

  function onTouchMove(e: React.TouchEvent) {
    if (e.touches.length === 2 && pinchStart.current) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      const ratio = dist / pinchStart.current.dist;
      setScale(clampScale(pinchStart.current.scale * ratio));
    } else if (e.touches.length === 1 && dragging && dragStart.current) {
      const dx = e.touches[0].clientX - dragStart.current.x;
      const dy = e.touches[0].clientY - dragStart.current.y;
      setPos({ x: dragStart.current.px + dx, y: dragStart.current.py + dy });
    }
  }

  function onTouchEnd() {
    setDragging(false);
    dragStart.current = null;
    pinchStart.current = null;
  }

  if (!mounted) return null;

  const zoomed = scale > 1;
  const cursor = zoomed ? (dragging ? "grabbing" : "grab") : "zoom-in";

  return createPortal(
    <div
      className="fixed inset-0 z-[200] bg-black/95 backdrop-blur-sm flex items-center justify-center select-none"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Visualizador de imagem ampliada"
    >
      {/* Toolbar canto superior direito */}
      <div
        className="absolute top-4 right-4 flex items-center gap-1.5 z-10"
        onClick={(e) => e.stopPropagation()}
      >
        <ToolbarBtn onClick={zoomOut} disabled={scale <= SCALE_MIN} ariaLabel="Diminuir zoom (tecla -)">
          <Minus size={14} />
        </ToolbarBtn>
        <span className="text-[11px] font-medium text-white/70 tabular-nums w-10 text-center">
          {Math.round(scale * 100)}%
        </span>
        <ToolbarBtn onClick={zoomIn} disabled={scale >= SCALE_MAX} ariaLabel="Aumentar zoom (tecla +)">
          <Plus size={14} />
        </ToolbarBtn>
        <ToolbarBtn onClick={reset} disabled={scale === 1 && pos.x === 0 && pos.y === 0} ariaLabel="Resetar zoom (tecla 0)">
          <RotateCcw size={13} />
        </ToolbarBtn>
        <ToolbarBtn onClick={onClose} ariaLabel="Fechar (ESC)">
          <X size={14} />
        </ToolbarBtn>
      </div>

      {/* Hint de uso (some quando zoom > 1) */}
      {!zoomed && (
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 text-[11px] text-white/50 flex items-center gap-2 pointer-events-none">
          <Maximize2 size={11} />
          <span>Scroll ou +/- pra zoom · ESC pra fechar</span>
        </div>
      )}

      {/* Container que captura wheel/drag — clica no espaço vazio fecha (via parent) */}
      <div
        className="w-full h-full flex items-center justify-center overflow-hidden"
        onWheel={onWheel}
        onMouseDown={onMouseDown}
        onMouseMove={onMouseMove}
        onMouseUp={onMouseUp}
        onMouseLeave={onMouseUp}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        onClick={(e) => {
          // só fecha se clicou direto no container (não na imagem)
          if (e.target === e.currentTarget) onClose();
        }}
        style={{ cursor }}
      >
        { }
        <img
          src={src}
          alt={alt ?? ""}
          draggable={false}
          className="max-w-[95vw] max-h-[90vh] object-contain transition-transform duration-100 ease-out"
          style={{
            transform: `translate(${pos.x}px, ${pos.y}px) scale(${scale})`,
            transformOrigin: "center center",
            // Click na imagem em scale 1: aumenta zoom (one-tap to zoom)
            cursor: dragging ? "grabbing" : zoomed ? "grab" : "zoom-in",
          }}
          onClick={(e) => {
            e.stopPropagation();
            if (scale === 1) zoomIn();
          }}
        />
      </div>
    </div>,
    document.body,
  );
}

function ToolbarBtn({
  onClick,
  disabled,
  ariaLabel,
  children,
}: {
  onClick: () => void;
  disabled?: boolean;
  ariaLabel: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-30 disabled:cursor-not-allowed text-white flex items-center justify-center transition-colors backdrop-blur-sm"
    >
      {children}
    </button>
  );
}
