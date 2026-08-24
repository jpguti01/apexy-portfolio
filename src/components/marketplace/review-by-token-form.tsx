"use client";
import { useState, useRef } from "react";
import { Image as ImageIcon, Star, X } from "lucide-react";
import { StarRatingInput } from "./star-rating";

interface Props {
  token: string;
  doctorName: string;
  patientName: string;
}

export function ReviewByTokenForm({ token, doctorName, patientName }: Props) {
  const firstName = patientName.split(" ")[0];
  const [stars, setStars] = useState(0);
  const [comment, setComment] = useState("");
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  async function uploadPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    const fd = new FormData();
    fd.append("bucket", "review-images");
    fd.append("file", file);
    const res = await fetch("/api/upload/image", { method: "POST", body: fd });
    setUploading(false);
    if (!res.ok) {
      const json = await res.json().catch(() => ({}));
      setError((json as { error?: string }).error ?? "Falha no upload");
      return;
    }
    const json = (await res.json()) as { url: string };
    setPhotoUrl(json.url);
    if (fileRef.current) fileRef.current.value = "";
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (stars < 1) {
      setError("Selecione ao menos 1 estrela");
      return;
    }
    setSubmitting(true);
    setError(null);

    const res = await fetch(`/api/reviews/by-token/${token}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stars, comment: comment.trim() || null, photo_url: photoUrl }),
    });
    setSubmitting(false);
    if (!res.ok) {
      const json = await res.json().catch(() => ({}));
      setError((json as { error?: string }).error ?? "Falha ao enviar");
      return;
    }
    setDone(true);
  }

  if (done) {
    return (
      <div className="apex-card p-6 text-center space-y-3">
        <div className="mx-auto flex size-11 items-center justify-center rounded-2xl border border-brand-primary/25 bg-brand-primary/10 text-brand-primary">
          <Star size={20} fill="currentColor" aria-hidden="true" />
        </div>
        <p className="text-sm font-semibold">Obrigado, {firstName}!</p>
        <p className="text-xs text-text-muted">
          Sua avaliação foi enviada e ajuda outros pacientes a escolher o profissional certo.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="apex-card p-6 space-y-5">
      <div className="space-y-1">
        <p className="text-xs text-text-muted uppercase tracking-wider">Sua consulta</p>
        <p className="text-base font-semibold">com {doctorName}</p>
      </div>

      <div className="space-y-2">
        <label className="text-xs text-text-muted">Quantas estrelas você daria?</label>
        <StarRatingInput value={stars} onChange={setStars} size={36} />
      </div>

      <div className="space-y-2">
        <label className="text-xs text-text-muted">
          Comentário (opcional, máx 1000 caracteres)
        </label>
        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value.slice(0, 1000))}
          rows={4}
          placeholder="Como foi a experiência? O que você destacaria?"
          className="w-full bg-[var(--material-control)] border border-[var(--color-border)] rounded-input px-3 py-2 text-sm text-text-primary placeholder:text-text-muted/60 focus:outline-none focus:border-[rgb(var(--color-primary-rgb)/0.5)]"
        />
        <p className="text-[10px] text-text-muted text-right">{comment.length}/1000</p>
      </div>

      <div className="space-y-2">
        <label className="text-xs text-text-muted">Foto (opcional, máx 5MB)</label>
        {photoUrl ? (
          <div className="relative inline-block">
            { }
            <img src={photoUrl} alt="anexo" className="w-32 h-32 object-cover rounded-card" />
            <button
              type="button"
              onClick={() => setPhotoUrl(null)}
              className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1"
              aria-label="remover foto"
            >
              <X size={12} />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
            className="px-3 py-2 text-xs rounded-input border border-[var(--color-border)] bg-[var(--material-control)] text-text-primary inline-flex items-center gap-2 disabled:opacity-50"
          >
            <ImageIcon size={14} />
            {uploading ? "Enviando..." : "Adicionar foto"}
          </button>
        )}
        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={uploadPhoto}
          className="hidden"
        />
      </div>

      {error && <p className="text-xs text-red-400">{error}</p>}

      <button
        type="submit"
        disabled={submitting || stars < 1}
        className="w-full px-4 py-3 rounded-input bg-gradient-primary text-on-primary font-semibold text-sm disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {submitting ? "Enviando..." : "Enviar avaliação"}
      </button>

      <p className="text-[10px] text-text-muted text-center">
        Avaliação verificada — só pacientes com consulta realizada podem avaliar.
      </p>
    </form>
  );
}
