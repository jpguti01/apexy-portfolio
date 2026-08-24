"use client";

import { useEffect } from "react";

function isTypingInField(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  if (target.isContentEditable) return true;
  return false;
}

type SingleShortcut = {
  combo: string;
  handler: () => void;
  allowInField?: boolean;
};

function matchesSingle(e: KeyboardEvent, combo: string): boolean {
  const parts = combo.toLowerCase().split("+");
  const wantsMod = parts.includes("mod");
  const wantsShift = parts.includes("shift");
  const wantsAlt = parts.includes("alt");
  const wantsCtrl = parts.includes("ctrl");
  const key = parts[parts.length - 1];

  const modPressed = e.metaKey || e.ctrlKey;
  if (wantsMod && !modPressed) return false;
  if (!wantsMod && !wantsCtrl && (e.metaKey || e.ctrlKey)) return false;
  if (wantsShift !== e.shiftKey) return false;
  if (wantsAlt !== e.altKey) return false;
  if (wantsCtrl && !e.ctrlKey) return false;

  return e.key.toLowerCase() === key;
}

export function useSingleShortcut({ combo, handler, allowInField = false }: SingleShortcut) {
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (!allowInField && isTypingInField(e.target)) return;
      if (matchesSingle(e, combo)) {
        e.preventDefault();
        handler();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [combo, handler, allowInField]);
}

type Chord = { sequence: string; handler: () => void };

export function useChordShortcuts(chords: Chord[]) {
  useEffect(() => {
    let firstKey: string | null = null;
    let timer: ReturnType<typeof setTimeout> | null = null;

    function reset() {
      firstKey = null;
      if (timer) clearTimeout(timer);
      timer = null;
    }

    function onKeyDown(e: KeyboardEvent) {
      if (isTypingInField(e.target)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const key = e.key.toLowerCase();
      if (key.length !== 1) return;

      if (!firstKey) {
        const relevant = chords.some((c) => c.sequence.split(" ")[0] === key);
        if (!relevant) return;
        firstKey = key;
        timer = setTimeout(reset, 1200);
        return;
      }

      const candidate = `${firstKey} ${key}`;
      const match = chords.find((c) => c.sequence === candidate);
      if (match) {
        e.preventDefault();
        match.handler();
      }
      reset();
    }

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      reset();
    };
  }, [chords]);
}
