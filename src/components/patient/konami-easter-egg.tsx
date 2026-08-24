"use client";

import { useEffect } from "react";
import { celebrate } from "@/lib/feedback/celebrations";

// Konami code clássico: ↑ ↑ ↓ ↓ ← → ← → B A
const SEQUENCE = [
  "ArrowUp", "ArrowUp",
  "ArrowDown", "ArrowDown",
  "ArrowLeft", "ArrowRight",
  "ArrowLeft", "ArrowRight",
  "b", "a",
];

export function KonamiEasterEgg() {
  useEffect(() => {
    let cursor = 0;

    function onKey(e: KeyboardEvent) {
      // Não interfere quando o user está digitando num input/textarea
      const target = e.target;
      if (target instanceof HTMLElement) {
        const tag = target.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA" || target.isContentEditable) return;
      }

      const expected = SEQUENCE[cursor];
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (key === expected) {
        cursor++;
        if (cursor === SEQUENCE.length) {
          celebrate("big");
          // Mensagem efêmera
          const note = document.createElement("div");
          note.textContent = "↑ ↑ ↓ ↓ ← → ← → B A — você descobriu o caminho";
          note.style.cssText =
            "position:fixed;top:20px;left:50%;transform:translateX(-50%);background:rgb(20 20 25 / 0.9);color:#d4f56a;padding:10px 18px;border-radius:999px;font-family:system-ui;font-size:13px;font-weight:600;border:1px solid rgb(212 245 106 / 0.3);z-index:99999;backdrop-filter:blur(8px);";
          document.body.appendChild(note);
          setTimeout(() => note.remove(), 3500);
          cursor = 0;
        }
      } else {
        // Reset, mas se a tecla bate no início, continua
        cursor = key === SEQUENCE[0] ? 1 : 0;
      }
    }

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return null;
}
