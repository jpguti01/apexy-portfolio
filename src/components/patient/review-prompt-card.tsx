"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { StarRatingInput } from "@/components/marketplace/star-rating";

interface Props {
  appointmentId: string;
  doctorFirstName: string;
}

const SNOOZE_DAYS = 7;

export function ReviewPromptCard({ appointmentId, doctorFirstName }: Props) {
  const router = useRouter();
  const [hidden, setHidden] = useState(true);
  const [stars, setStars] = useState(0);

  useEffect(() => {
    const key = `review_snoozed_until_${appointmentId}`;
    const until = typeof window !== "undefined" ? window.localStorage.getItem(key) : null;
    if (until && Number(until) > Date.now()) {
      setHidden(true);
    } else {
      setHidden(false);
    }
  }, [appointmentId]);

  if (hidden) return null;

  function snooze() {
    const key = `review_snoozed_until_${appointmentId}`;
    window.localStorage.setItem(key, String(Date.now() + SNOOZE_DAYS * 86400_000));
    setHidden(true);
  }

  function go(initialStars?: number) {
    const qs = initialStars ? `?stars=${initialStars}` : "";
    router.push(`/avaliar/${appointmentId}${qs}`);
  }

  return (
    <section className="rounded-cardLg border border-brand-primary-soft-30 bg-brand-primary-soft-5 p-5 mb-4">
      <div className="flex items-start gap-3 mb-3">
        <div className="w-8 h-8 rounded-full bg-brand-primary-soft-15 flex items-center justify-center flex-shrink-0">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" className="text-brand-primary">
            <path d="M12 2l2.4 7.4H22l-6 4.4 2.3 7.2L12 16.8 5.7 21l2.3-7.2L2 9.4h7.6L12 2z" />
          </svg>
        </div>
        <div className="flex-1">
          <p className="font-syne text-sm font-bold text-text-primary">
            Como foi sua consulta com {doctorFirstName}?
          </p>
          <p className="text-xs text-text-muted mt-0.5">
            Sua avaliação ajuda outros pacientes a escolherem.
          </p>
        </div>
      </div>
      <div className="flex items-center gap-3 flex-wrap">
        <StarRatingInput
          value={stars}
          onChange={(v) => { setStars(v); go(v); }}
        />
        <button
          onClick={() => go()}
          className="text-xs font-semibold text-brand-primary hover:opacity-80 transition-opacity"
        >
          Avaliar agora
        </button>
        <button
          onClick={snooze}
          className="text-xs text-text-muted hover:text-text-primary ml-auto transition-colors"
        >
          Mais tarde
        </button>
      </div>
    </section>
  );
}
