"use client";
import { useRef, useState } from "react";

interface Props {
  bucket: "blog-images" | "portfolio-images" | "review-images";
  onUploaded: (url: string) => void;
  children: React.ReactNode;
  className?: string;
}

export function ImageUploadButton({ bucket, onUploaded, children, className }: Props) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handle(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setError(null);
    const fd = new FormData();
    fd.append("bucket", bucket);
    fd.append("file", file);
    const res = await fetch("/api/upload/image", { method: "POST", body: fd });
    setBusy(false);
    if (!res.ok) {
      const json = await res.json().catch(() => ({}));
      setError((json as { error?: string }).error ?? "Falha no upload");
      return;
    }
    const json = (await res.json()) as { url: string };
    onUploaded(json.url);
    if (ref.current) ref.current.value = "";
  }

  return (
    <span className="inline-flex items-center gap-2">
      <button
        type="button"
        onClick={() => ref.current?.click()}
        disabled={busy}
        className={
          className ??
          "px-3 py-2 text-xs rounded-input border border-[var(--color-border)] bg-[var(--material-control)] text-text-primary inline-flex items-center gap-1.5 disabled:opacity-50"
        }
      >
        {busy ? "Enviando..." : children}
      </button>
      <input
        ref={ref}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handle}
        className="hidden"
      />
      {error && <span className="text-[10px] text-red-400">{error}</span>}
    </span>
  );
}
