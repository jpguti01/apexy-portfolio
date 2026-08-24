"use client";

import { useRef, useState, useTransition } from "react";
import { Camera } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Tables } from "@/types/database";

type Photo = Tables<"progress_photos"> & { signed_url?: string | null };

const ANGLES = [
  { value: "front", label: "Frontal" },
  { value: "side", label: "Lateral" },
  { value: "back", label: "Costas" },
  { value: "other", label: "Outro" },
];

const ACCEPT = "image/jpeg,image/png,image/webp";
const MAX_BYTES = 5 * 1024 * 1024;

export function PhotosSection({
  patientId,
  initial,
}: {
  patientId: string;
  initial: Photo[];
}) {
  const [items, setItems] = useState(initial);
  const [adding, setAdding] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [saveError, setSaveError] = useState<string | null>(null);
  const [preview, setPreview] = useState<Photo | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [pickedFile, setPickedFile] = useState<File | null>(null);
  const [pickedPreview, setPickedPreview] = useState<string | null>(null);

  const [form, setForm] = useState({
    taken_at: new Date().toISOString().split("T")[0],
    angle: "front",
    weight_kg: "",
    notes: "",
  });

  function reset() {
    setForm({
      taken_at: new Date().toISOString().split("T")[0],
      angle: "front",
      weight_kg: "",
      notes: "",
    });
    if (pickedPreview) URL.revokeObjectURL(pickedPreview);
    setPickedFile(null);
    setPickedPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
    setAdding(false);
  }

  function handlePickFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > MAX_BYTES) {
      setSaveError("Imagem maior que 5MB. Comprima ou escolha outra.");
      return;
    }
    setSaveError(null);
    if (pickedPreview) URL.revokeObjectURL(pickedPreview);
    setPickedFile(f);
    setPickedPreview(URL.createObjectURL(f));
  }

  async function save() {
    if (!pickedFile) return;
    setSaveError(null);
    startTransition(async () => {
      const fd = new FormData();
      fd.append("patient_id", patientId);
      fd.append("file", pickedFile);
      fd.append("angle", form.angle);
      fd.append("taken_at", form.taken_at);
      if (form.weight_kg) fd.append("weight_kg", form.weight_kg);
      if (form.notes) fd.append("notes", form.notes);
      const res = await fetch("/api/doctor/progress-photos", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok || !data.photo) {
        setSaveError(data.error === "file_too_large" ? "Imagem muito grande." : "Não foi possível salvar a foto. Tente novamente.");
        return;
      }
      setItems((prev) => [data.photo as Photo, ...prev]);
      reset();
    });
  }

  async function remove(id: string) {
    if (!confirm("Remover foto?")) return;
    const supabase = createClient();
    const backup = items;
    setItems((prev) => prev.filter((p) => p.id !== id));
    const { error } = await supabase.from("progress_photos").delete().eq("id", id);
    if (error) {
      setItems(backup);
      alert("Não foi possível remover a foto.");
    }
  }

  const byDate = items.reduce<Record<string, Photo[]>>((acc, p) => {
    acc[p.taken_at] = acc[p.taken_at] ?? [];
    acc[p.taken_at].push(p);
    return acc;
  }, {});

  return (
    <div className="space-y-4">
      <div className="bg-surface rounded-card border border-[var(--color-border)] p-5">
        {!adding ? (
          <button
            onClick={() => setAdding(true)}
            className="w-full text-sm text-brand-primary border border-brand-primary-soft-30 rounded-input py-2 hover:bg-brand-primary-soft-10"
          >
            + Adicionar foto de evolução
          </button>
        ) : (
          <div className="space-y-3">
            <Field label="Foto">
              {pickedPreview ? (
                <div className="relative">
                  { }
                  <img
                    src={pickedPreview}
                    alt="Pré-visualização"
                    className="w-full max-h-64 object-contain rounded-card border border-[var(--color-border)] bg-[var(--material-control)]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (pickedPreview) URL.revokeObjectURL(pickedPreview);
                      setPickedFile(null);
                      setPickedPreview(null);
                      if (fileInputRef.current) fileInputRef.current.value = "";
                    }}
                    className="absolute top-2 right-2 inline-flex items-center gap-1 rounded-full bg-black/70 backdrop-blur px-2 py-1 text-[10px] font-semibold text-white"
                  >
                    Trocar
                  </button>
                </div>
              ) : (
                <label className="flex flex-col items-center justify-center gap-2 border-2 border-dashed border-[var(--color-border)] rounded-card p-6 cursor-pointer hover:border-brand-primary/50 transition-colors">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept={ACCEPT}
                    onChange={handlePickFile}
                    className="hidden"
                  />
                  <Camera className="size-6 text-brand-primary" />
                  <span className="text-xs text-text-muted">
                    Clique pra escolher uma foto (JPG/PNG/WebP até 5MB)
                  </span>
                </label>
              )}
            </Field>
            <div className="grid grid-cols-3 gap-3">
              <Field label="Data">
                <input
                  type="date"
                  value={form.taken_at}
                  onChange={(e) => setForm({ ...form, taken_at: e.target.value })}
                  className="inp"
                />
              </Field>
              <Field label="Ângulo">
                <select
                  value={form.angle}
                  onChange={(e) => setForm({ ...form, angle: e.target.value })}
                  className="inp"
                >
                  {ANGLES.map((a) => (
                    <option key={a.value} value={a.value}>
                      {a.label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Peso (kg)">
                <input
                  type="number"
                  step="0.1"
                  value={form.weight_kg}
                  onChange={(e) => setForm({ ...form, weight_kg: e.target.value })}
                  className="inp"
                />
              </Field>
            </div>
            <Field label="Observações">
              <textarea
                rows={2}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                className="inp resize-none"
              />
            </Field>
            {saveError && (
              <p className="text-xs text-danger bg-danger/10 border border-danger/30 rounded-input px-3 py-2">
                {saveError}
              </p>
            )}
            <div className="flex gap-2">
              <button
                onClick={reset}
                className="flex-1 text-xs text-text-muted border border-[var(--color-border)] rounded-input py-2"
              >
                Cancelar
              </button>
              <button
                onClick={save}
                disabled={isPending || !pickedFile}
                className="flex-1 text-xs font-medium bg-brand-primary text-on-primary rounded-input py-2 disabled:opacity-60"
              >
                {isPending ? "Salvando..." : "Adicionar foto"}
              </button>
            </div>
          </div>
        )}
      </div>

      {items.length === 0 ? (
        <div className="bg-surface rounded-card border border-[var(--color-border)] p-8 text-center">
          <p className="text-sm text-text-muted">Nenhuma foto cadastrada.</p>
        </div>
      ) : (
        <div className="space-y-5">
          {Object.entries(byDate).map(([date, photos]) => (
            <div
              key={date}
              className="bg-surface rounded-card border border-[var(--color-border)] p-5"
            >
              <div className="flex items-center justify-between mb-3">
                <p className="text-sm font-semibold text-text-primary">
                  {new Date(date + "T12:00:00").toLocaleDateString("pt-BR", {
                    day: "2-digit",
                    month: "long",
                    year: "numeric",
                  })}
                </p>
                {photos[0]?.weight_kg != null && (
                  <span className="text-xs text-text-muted">
                    {photos[0].weight_kg} kg
                  </span>
                )}
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {photos.map((p) => (
                  <div
                    key={p.id}
                    className="group relative aspect-[3/4] rounded-input overflow-hidden bg-background cursor-pointer"
                    onClick={() => setPreview(p)}
                  >
                    { }
                    <img
                      src={p.signed_url ?? p.image_url}
                      alt={p.angle}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute top-2 left-2 text-[10px] px-2 py-0.5 rounded-badge bg-black/60 text-white uppercase tracking-widest">
                      {ANGLES.find((a) => a.value === p.angle)?.label ?? p.angle}
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        remove(p.id);
                      }}
                      className="absolute top-2 right-2 w-6 h-6 rounded-full bg-black/60 text-white opacity-0 group-hover:opacity-100 transition-opacity text-[11px]"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {preview && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4 cursor-zoom-out"
          onClick={() => setPreview(null)}
        >
          { }
          <img
            src={preview.signed_url ?? preview.image_url}
            alt=""
            className="max-w-full max-h-full object-contain"
          />
        </div>
      )}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-[10px] uppercase tracking-widest text-text-muted block mb-1">
        {label}
      </span>
      {children}
    </label>
  );
}
