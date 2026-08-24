"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Save, Send, Trash2 } from "lucide-react";
import { ImageUploadButton } from "@/components/doctor/blog/image-upload-button";

interface Props {
  itemId?: string;
  initial?: {
    title: string;
    description: string | null;
    before_url: string | null;
    after_url: string;
    duration_label: string | null;
    consent_obtained: boolean;
    status: "draft" | "published" | "archived";
  };
}

export function PortfolioEditor({ itemId, initial }: Props) {
  const router = useRouter();
  const [title, setTitle] = useState(initial?.title ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [beforeUrl, setBeforeUrl] = useState(initial?.before_url ?? "");
  const [afterUrl, setAfterUrl] = useState(initial?.after_url ?? "");
  const [duration, setDuration] = useState(initial?.duration_label ?? "");
  const [consent, setConsent] = useState(initial?.consent_obtained ?? false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  async function save(status: "draft" | "published") {
    setError(null);
    if (title.trim().length < 3) {
      setError("Título precisa ter pelo menos 3 caracteres");
      return;
    }
    if (!afterUrl) {
      setError("Foto 'depois' é obrigatória");
      return;
    }
    if (status === "published" && !consent) {
      setError("Marque o consentimento do paciente antes de publicar");
      return;
    }

    const body = {
      title: title.trim(),
      description: description.trim() || null,
      before_url: beforeUrl || null,
      after_url: afterUrl,
      duration_label: duration.trim() || null,
      consent_obtained: consent,
      status,
    };
    startTransition(async () => {
      const url = itemId ? `/api/doctor/portfolio/${itemId}` : `/api/doctor/portfolio`;
      const method = itemId ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        setError((json as { error?: string }).error ?? "Falha ao salvar");
        return;
      }
      router.push("/marketplace/conteudo");
      router.refresh();
    });
  }

  async function remove() {
    if (!itemId) return;
    if (!confirm("Apagar este case? Não dá pra desfazer.")) return;
    startTransition(async () => {
      const res = await fetch(`/api/doctor/portfolio/${itemId}`, { method: "DELETE" });
      if (!res.ok) {
        setError("Falha ao deletar");
        return;
      }
      router.push("/marketplace/conteudo");
      router.refresh();
    });
  }

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-xl font-bold">{itemId ? "Editar case" : "Novo case"}</h1>
        <div className="flex gap-2">
          {itemId && (
            <button
              onClick={remove}
              disabled={isPending}
              className="px-3 py-1.5 text-xs rounded-input border border-red-500/40 bg-red-500/10 text-red-400 inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              <Trash2 size={12} /> Apagar
            </button>
          )}
          <button
            onClick={() => save("draft")}
            disabled={isPending}
            className="px-3 py-1.5 text-xs rounded-input border border-[var(--color-border)] bg-[var(--material-control)] text-text-primary inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            <Save size={12} /> Rascunho
          </button>
          <button
            onClick={() => save("published")}
            disabled={isPending || !consent}
            className="px-3 py-1.5 text-xs rounded-input bg-gradient-primary text-on-primary font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
            title={!consent ? "Marque o consentimento primeiro" : ""}
          >
            <Send size={12} /> Publicar
          </button>
        </div>
      </div>

      <input
        value={title}
        onChange={(e) => setTitle(e.target.value.slice(0, 200))}
        placeholder='Título (ex: "Maria, 12 semanas — emagrecimento sustentável")'
        className="w-full bg-[var(--material-control)] border border-[var(--color-border)] rounded-input px-3 py-3 text-sm font-semibold text-text-primary placeholder:text-text-muted/60 focus:outline-none focus:border-[rgb(var(--color-primary-rgb)/0.5)]"
      />

      <textarea
        value={description}
        onChange={(e) => setDescription(e.target.value.slice(0, 2000))}
        placeholder="Descrição do caso, abordagem usada, resultados (opcional)"
        rows={4}
        className="w-full bg-[var(--material-control)] border border-[var(--color-border)] rounded-input px-3 py-2 text-sm text-text-primary placeholder:text-text-muted/60 focus:outline-none focus:border-[rgb(var(--color-primary-rgb)/0.5)]"
      />

      <input
        value={duration}
        onChange={(e) => setDuration(e.target.value.slice(0, 40))}
        placeholder="Duração (ex: '12 semanas', '6 meses')"
        className="w-full bg-[var(--material-control)] border border-[var(--color-border)] rounded-input px-3 py-2 text-sm text-text-primary placeholder:text-text-muted/60 focus:outline-none focus:border-[rgb(var(--color-primary-rgb)/0.5)]"
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="space-y-2">
          <label className="text-[10px] text-text-muted uppercase tracking-wider">Antes (opcional)</label>
          {beforeUrl ? (

            <img src={beforeUrl} alt="antes" className="w-full h-48 object-cover rounded-card" />
          ) : (
            <div className="w-full h-48 rounded-card border border-dashed border-[var(--color-border)] flex items-center justify-center text-xs text-text-muted">
              Sem foto
            </div>
          )}
          <ImageUploadButton bucket="portfolio-images" onUploaded={setBeforeUrl}>
            {beforeUrl ? "Trocar antes" : "Upload antes"}
          </ImageUploadButton>
        </div>

        <div className="space-y-2">
          <label className="text-[10px] text-text-muted uppercase tracking-wider">Depois (obrigatória)</label>
          {afterUrl ? (

            <img src={afterUrl} alt="depois" className="w-full h-48 object-cover rounded-card" />
          ) : (
            <div className="w-full h-48 rounded-card border border-dashed border-[var(--color-border)] flex items-center justify-center text-xs text-text-muted">
              Sem foto
            </div>
          )}
          <ImageUploadButton bucket="portfolio-images" onUploaded={setAfterUrl}>
            {afterUrl ? "Trocar depois" : "Upload depois"}
          </ImageUploadButton>
        </div>
      </div>

      <label className="apex-card p-4 flex items-start gap-3 cursor-pointer">
        <input
          type="checkbox"
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
          className="mt-0.5"
        />
        <div className="flex-1">
          <p className="text-sm font-medium">Consentimento do paciente obtido</p>
          <p className="text-[11px] text-text-muted mt-1">
            Confirmo que o paciente autorizou expressamente o uso destas imagens em material público.
            A responsabilidade legal pela autorização é minha (LGPD art. 7º).
          </p>
        </div>
      </label>

      {error && <p className="text-xs text-red-400">{error}</p>}
    </div>
  );
}
