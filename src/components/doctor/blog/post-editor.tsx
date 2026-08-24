"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import ReactMarkdown from "react-markdown";
import { Image as ImageIcon, Save, Send, Trash2 } from "lucide-react";
import { ImageUploadButton } from "./image-upload-button";
import { AiDraftTrigger } from "@/components/marketplace/ai-draft-trigger";

interface Props {
  postId?: string;
  initial?: {
    title: string;
    excerpt: string | null;
    body_md: string;
    cover_url: string | null;
    tags: string[];
    status: "draft" | "published" | "archived";
  };
}

export function PostEditor({ postId, initial }: Props) {
  const router = useRouter();
  const [title, setTitle] = useState(initial?.title ?? "");
  const [excerpt, setExcerpt] = useState(initial?.excerpt ?? "");
  const [bodyMd, setBodyMd] = useState(initial?.body_md ?? "");
  const [coverUrl, setCoverUrl] = useState(initial?.cover_url ?? "");
  const [tagsRaw, setTagsRaw] = useState((initial?.tags ?? []).join(", "));
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const tags = tagsRaw
    .split(",").map((t) => t.trim()).filter((t) => t.length > 0).slice(0, 10);

  async function save(status: "draft" | "published") {
    setError(null);
    if (title.trim().length < 3) {
      setError("Título precisa ter pelo menos 3 caracteres");
      return;
    }
    if (bodyMd.trim().length < 1) {
      setError("Conteúdo não pode estar vazio");
      return;
    }
    const body = {
      title: title.trim(),
      excerpt: excerpt.trim() || null,
      body_md: bodyMd,
      cover_url: coverUrl.trim() || null,
      tags,
      status,
    };
    startTransition(async () => {
      const url = postId ? `/api/doctor/blog/${postId}` : `/api/doctor/blog`;
      const method = postId ? "PATCH" : "POST";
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
    if (!postId) return;
    if (!confirm("Apagar este post? Não dá pra desfazer.")) return;
    startTransition(async () => {
      const res = await fetch(`/api/doctor/blog/${postId}`, { method: "DELETE" });
      if (!res.ok) {
        setError("Falha ao deletar");
        return;
      }
      router.push("/marketplace/conteudo");
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h1 className="text-xl font-bold">{postId ? "Editar post" : "Novo post"}</h1>
        <div className="flex gap-2 items-center flex-wrap">
          <AiDraftTrigger
            kind="blog"
            onApply={(text) => setBodyMd((prev) => (prev ? `${prev}\n\n${text}` : text))}
          />
          {postId && (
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
            <Save size={12} /> Salvar rascunho
          </button>
          <button
            onClick={() => save("published")}
            disabled={isPending}
            className="px-3 py-1.5 text-xs rounded-input bg-gradient-primary text-on-primary font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            <Send size={12} /> Publicar
          </button>
        </div>
      </div>

      <input
        value={title}
        onChange={(e) => setTitle(e.target.value.slice(0, 200))}
        placeholder="Título do post"
        className="w-full bg-[var(--material-control)] border border-[var(--color-border)] rounded-input px-3 py-3 text-lg font-semibold text-text-primary placeholder:text-text-muted/60 focus:outline-none focus:border-[rgb(var(--color-primary-rgb)/0.5)]"
      />

      <textarea
        value={excerpt}
        onChange={(e) => setExcerpt(e.target.value.slice(0, 280))}
        placeholder="Resumo (até 280 chars — usado em previews)"
        rows={2}
        className="w-full bg-[var(--material-control)] border border-[var(--color-border)] rounded-input px-3 py-2 text-sm text-text-primary placeholder:text-text-muted/60 focus:outline-none focus:border-[rgb(var(--color-primary-rgb)/0.5)]"
      />

      <div className="flex items-center gap-3">
        <input
          value={coverUrl}
          onChange={(e) => setCoverUrl(e.target.value)}
          placeholder="URL da imagem de capa (opcional)"
          className="flex-1 bg-[var(--material-control)] border border-[var(--color-border)] rounded-input px-3 py-2 text-sm text-text-primary placeholder:text-text-muted/60 focus:outline-none focus:border-[rgb(var(--color-primary-rgb)/0.5)]"
        />
        <ImageUploadButton bucket="blog-images" onUploaded={setCoverUrl}>
          <ImageIcon size={14} /> Upload capa
        </ImageUploadButton>
      </div>

      <input
        value={tagsRaw}
        onChange={(e) => setTagsRaw(e.target.value)}
        placeholder="Tags (separadas por vírgula, máx 10)"
        className="w-full bg-[var(--material-control)] border border-[var(--color-border)] rounded-input px-3 py-2 text-sm text-text-primary placeholder:text-text-muted/60 focus:outline-none focus:border-[rgb(var(--color-primary-rgb)/0.5)]"
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="space-y-1">
          <label className="text-[10px] text-text-muted uppercase tracking-wider">Markdown</label>
          <textarea
            value={bodyMd}
            onChange={(e) => setBodyMd(e.target.value)}
            placeholder="# Sua história&#10;&#10;Escreva em markdown — **negrito**, *itálico*, [links](https://), listas, etc."
            rows={20}
            className="w-full bg-[var(--material-control)] border border-[var(--color-border)] rounded-input px-3 py-3 text-sm font-mono text-text-primary placeholder:text-text-muted/60 focus:outline-none focus:border-[rgb(var(--color-primary-rgb)/0.5)]"
          />
        </div>
        <div className="space-y-1">
          <label className="text-[10px] text-text-muted uppercase tracking-wider">Preview</label>
          <div className="apex-card p-4 prose prose-invert prose-sm max-w-none min-h-[400px]">
            <ReactMarkdown>{bodyMd || "_(nada por aqui ainda)_"}</ReactMarkdown>
          </div>
        </div>
      </div>

      {error && <p className="text-xs text-red-400">{error}</p>}
    </div>
  );
}
