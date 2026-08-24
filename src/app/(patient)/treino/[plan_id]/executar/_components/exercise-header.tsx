"use client";

import { X, MoreVertical } from "lucide-react";

interface Props {
  exerciseName: string;
  currentIndex: number;
  total: number;
  onExit: () => void;
  onPause: () => void;
}

export function ExerciseHeader({ exerciseName, currentIndex, total, onExit, onPause }: Props) {
  return (
    <header className="absolute top-0 left-0 right-0 z-20 flex items-center justify-between px-4 pt-[env(safe-area-inset-top)] pb-2 bg-gradient-to-b from-[#1a1a1f] to-transparent pointer-events-none">
      <button
        type="button"
        onClick={onExit}
        aria-label="Sair do treino"
        className="pointer-events-auto w-10 h-10 flex items-center justify-center rounded-full bg-black/40 backdrop-blur-sm text-text-primary"
      >
        <X size={18} aria-hidden="true" />
      </button>
      <div className="pointer-events-none flex-1 text-center text-xs text-text-muted truncate px-2">
        <span className="text-text-faint">Ex {currentIndex + 1}/{total} ·</span> <span className="text-text-primary">{exerciseName}</span>
      </div>
      <button
        type="button"
        onClick={onPause}
        aria-label="Pausar treino"
        className="pointer-events-auto w-10 h-10 flex items-center justify-center rounded-full bg-black/40 backdrop-blur-sm text-text-primary"
      >
        <MoreVertical size={18} aria-hidden="true" />
      </button>
    </header>
  );
}
