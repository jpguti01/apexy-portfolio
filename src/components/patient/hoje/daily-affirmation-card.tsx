"use client";

import { useEffect, useState } from "react";
import { Sparkles, Volume2 } from "lucide-react";
import { getAffirmationOfDay } from "@/lib/affirmations/daily";
import { speak } from "@/lib/voice/tts";
import { haptic } from "@/lib/feedback/celebrations";

const DISMISS_KEY = "apex-affirmation-dismissed";

function todayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

export function DailyAffirmationCard() {
  const [text, setText] = useState<string>("");
  const [dismissedToday, setDismissedToday] = useState(false);

  useEffect(() => {
    setText(getAffirmationOfDay());
    if (typeof window !== "undefined") {
      const dismissed = localStorage.getItem(DISMISS_KEY);
      setDismissedToday(dismissed === todayKey());
    }
  }, []);

  function dismiss() {
    haptic(8);
    localStorage.setItem(DISMISS_KEY, todayKey());
    setDismissedToday(true);
  }

  function readAloud() {
    haptic(8);
    speak(text);
  }

  if (!text || dismissedToday) return null;

  return (
    <div
      className="relative overflow-hidden rounded-[28px] border p-5 shadow-[0_18px_60px_rgba(0,0,0,0.28)] backdrop-blur-xl"
      style={{
        borderColor: "rgb(255 255 255 / 0.18)",
        background:
          "linear-gradient(135deg, rgb(168 85 247 / 0.18), rgb(212 245 106 / 0.12) 52%, rgb(212 245 106 / 0.08))",
      }}
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_92%_12%,rgba(212,245,106,0.18),transparent_38%),radial-gradient(circle_at_15%_90%,rgba(168,85,247,0.18),transparent_42%)]" />
      <div className="flex items-start gap-3">
        <div
          className="relative z-10 flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full shadow-[0_0_28px_rgba(168,85,247,0.35)]"
          style={{
            background:
              "linear-gradient(135deg, var(--color-primary, #d4f56a), rgb(168 85 247))",
          }}
        >
          <Sparkles size={16} className="text-on-primary" />
        </div>
        <div className="relative z-10 min-w-0 flex-1">
          <p className="mb-2 text-[11px] font-syne font-bold uppercase tracking-[0.15em] text-text-muted">
            Mantra do dia
          </p>
          <p className="font-syne text-[19px] leading-snug text-text-primary">
            &ldquo;{text}&rdquo;
          </p>
          <div className="flex items-center gap-3 mt-3">
            <button
              type="button"
              onClick={readAloud}
              className="inline-flex items-center gap-1.5 text-[11px] font-medium text-text-muted hover:text-text-primary transition-colors"
              aria-label="Ouvir mantra"
            >
              <Volume2 size={12} /> Ouvir
            </button>
            <button
              type="button"
              onClick={dismiss}
              className="text-[11px] font-medium text-text-muted hover:text-text-primary transition-colors"
            >
              Dispensar hoje
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
