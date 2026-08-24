"use client";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { StarRatingInput } from "@/components/marketplace/star-rating";

interface Props {
  appointmentId: string;
  doctorName: string;
  initialReview: { id: string; stars: number; comment: string | null } | null;
}

export function ReviewForm({ appointmentId, doctorName, initialReview }: Props) {
  const router = useRouter();
  const params = useSearchParams();
  const initialStars = (() => {
    if (initialReview) return initialReview.stars;
    const s = Number(params.get("stars"));
    return Number.isInteger(s) && s >= 1 && s <= 5 ? s : 0;
  })();

  const [stars, setStars] = useState(initialStars);
  const [comment, setComment] = useState(initialReview?.comment ?? "");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isEdit = !!initialReview;

  async function submit() {
    if (stars < 1) { setError("Escolha uma nota."); return; }
    setSubmitting(true);
    setError(null);
    const url = isEdit ? `/api/reviews/${initialReview!.id}` : "/api/reviews";
    const method = isEdit ? "PATCH" : "POST";
    const body: Record<string, unknown> = isEdit
      ? { stars, comment: comment || null }
      : { appointment_id: appointmentId, stars, comment: comment || null };

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    setSubmitting(false);
    if (!res.ok) {
      const json = await res.json().catch(() => ({}));
      setError((json as { error?: string }).error ?? "Falha ao enviar");
      return;
    }
    router.push(`/consulta/${appointmentId}`);
    router.refresh();
  }

  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs text-text-muted">Sua consulta com</p>
        <p className="font-syne text-lg font-bold text-text-primary mt-0.5">{doctorName}</p>
      </div>

      <div>
        <p className="text-xs text-text-muted mb-2">Sua nota</p>
        <StarRatingInput value={stars} onChange={setStars} />
      </div>

      <label className="block">
        <span className="text-xs text-text-muted">Comentário (opcional, max 1000)</span>
        <textarea
          rows={5}
          value={comment}
          onChange={(e) => setComment(e.target.value.slice(0, 1000))}
          placeholder="Conte como foi a consulta..."
          className="mt-1 w-full bg-[var(--material-control)] border border-[var(--color-border)] rounded-input px-3 py-2 text-sm resize-y"
        />
        <span className="text-[10px] text-text-muted">{comment.length}/1000</span>
      </label>

      {error && <p className="text-sm text-red-400">{error}</p>}

      <button
        onClick={submit}
        disabled={submitting || stars < 1}
        className="w-full rounded-input bg-gradient-to-r from-[#d4f56a] to-[#9cc84a] px-4 py-3 text-sm font-medium text-app-bg disabled:opacity-50"
      >
        {submitting ? "Enviando..." : isEdit ? "Salvar alterações" : "Enviar avaliação"}
      </button>
    </div>
  );
}
