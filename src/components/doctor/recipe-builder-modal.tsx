"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { ImagePlus, Loader2, Plus, Search, Trash2, X } from "lucide-react";
import type { Tables } from "@/types/database";
import { createRecipe, updateRecipe, uploadRecipeImage, type RecipeIngredientInput } from "@/app/(doctor)/alimentos/actions";
import { formatPortionRef } from "@/lib/food-library/format-portion";

type Food = Tables<"food_library">;

/** Quando passado, modal vira modo edit: pré-popula form e usa updateRecipe ao salvar. */
export interface EditingRecipe {
  id: string;
  name: string;
  category: string | null;
  imageUrl: string | null;
  isPublic: boolean;
  /** Vindos de food.recipe_ingredients (jsonb). qty_g + name + food_id. */
  ingredients: Array<{ food_id: string; name: string; qty_g: number }>;
}

interface Props {
  open: boolean;
  onClose: () => void;
  /** Pool de alimentos disponíveis pra usar como ingredientes (vem do FoodLibraryManager). */
  foods: Food[];
  /** Callback quando salva com sucesso — useful pra refresh da lista no parent. */
  onSaved?: (newRecipeId: string) => void;
  /** Quando setado, modal abre em modo edit. */
  editing?: EditingRecipe | null;
}

const CATEGORIES = ["Refeição","Carboidratos","Proteínas","Gorduras","Legumes","Frutas","Laticínios","Bebidas","Suplementos","Outros"];

const MACRO_COLORS = {
  protein: "212 245 106",
  carbs: "245 158 11",
  fat: "236 72 153",
} as const;

interface IngredientRow extends RecipeIngredientInput {
  /** Nome cached pro display (não mandado pro server, ele recomputa). */
  name: string;
  /** Macros per ref_weight_g cached pra cálculos live. */
  food: Food;
}

export function RecipeBuilderModal({ open, onClose, foods, onSaved, editing }: Props) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);

  const isEditMode = !!editing;
  const [name, setName] = useState("");
  const [category, setCategory] = useState<string>("Refeição");
  const [search, setSearch] = useState("");
  const [ingredients, setIngredients] = useState<IngredientRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [existingPhoto, setExistingPhoto] = useState<string | null>(null);
  const [isPublic, setIsPublic] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Hidrata form quando abre em modo edit (procura cada food_id no pool)
  useEffect(() => {
    if (!open) return;
    if (editing) {
      setName(editing.name);
      setCategory(editing.category ?? "Refeição");
      setExistingPhoto(editing.imageUrl);
      setIsPublic(editing.isPublic);
      const foodMap = new Map(foods.map((f) => [f.id, f]));
      const hydrated: IngredientRow[] = editing.ingredients
        .map((ing) => {
          const food = foodMap.get(ing.food_id);
          if (!food) return null;
          return { food_id: ing.food_id, qty_g: ing.qty_g, name: ing.name, food };
        })
        .filter((x): x is IngredientRow => x !== null);
      setIngredients(hydrated);
    } else {
      setName("");
      setCategory("Refeição");
      setIngredients([]);
      setExistingPhoto(null);
      setIsPublic(false);
    }
    setPhotoFile(null);
    if (photoPreview) { URL.revokeObjectURL(photoPreview); setPhotoPreview(null); }
    setSearch("");
    setError(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editing, foods]);

  // Scroll-lock — depende APENAS de `open`. Sempre restaura pra "" no cleanup
  // (não captura prevOverflow — causava body travado em "hidden" apos re-runs
  // quando onClose mudava de referencia).
  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  // Keyboard separado — re-registra livremente quando onClose mudar.
  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) { if (e.key === "Escape") onClose(); }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  // Search filtra os foods (max 30 resultados, exclui já adicionados)
  const searchResults = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q || q.length < 2) return [];
    const usedIds = new Set(ingredients.map((i) => i.food_id));
    return foods
      .filter((f) => !usedIds.has(f.id))
      .filter((f) =>
        f.name.toLowerCase().includes(q) ||
        (f.brand ?? "").toLowerCase().includes(q),
      )
      .slice(0, 30);
  }, [foods, search, ingredients]);

  // Totais agregados live
  const totals = useMemo(() => {
    let protein = 0, fat = 0, carbs = 0, fiber = 0, sodium = 0, calories = 0, weight = 0;
    for (const ing of ingredients) {
      const ratio = ing.qty_g / (Number(ing.food.ref_weight_g) || 100);
      protein += Number(ing.food.protein_g) * ratio;
      fat += Number(ing.food.fat_g) * ratio;
      carbs += Number(ing.food.carbs_g) * ratio;
      fiber += Number(ing.food.fiber_g ?? 0) * ratio;
      sodium += Number(ing.food.sodium_mg ?? 0) * ratio;
      calories += Number(ing.food.calories) * ratio;
      weight += ing.qty_g;
    }
    return { protein, fat, carbs, fiber, sodium, calories, weight };
  }, [ingredients]);

  const totalKcal = totals.calories;
  const macroKcal = totals.protein * 4 + totals.fat * 9 + totals.carbs * 4;
  const pPct = macroKcal > 0 ? (totals.protein * 4 / macroKcal) * 100 : 0;
  const fPct = macroKcal > 0 ? (totals.fat * 9 / macroKcal) * 100 : 0;
  const cPct = macroKcal > 0 ? (totals.carbs * 4 / macroKcal) * 100 : 0;

  function addIngredient(food: Food) {
    setIngredients((prev) => [
      ...prev,
      { food_id: food.id, name: food.name, qty_g: Number(food.ref_weight_g) || 100, food },
    ]);
    setSearch("");
  }

  function updateQty(idx: number, qty: number) {
    setIngredients((prev) => {
      const next = [...prev];
      next[idx] = { ...next[idx], qty_g: Math.max(0, qty) };
      return next;
    });
  }

  function removeIngredient(idx: number) {
    setIngredients((prev) => prev.filter((_, i) => i !== idx));
  }

  function pickPhoto(file: File | null) {
    if (photoPreview) URL.revokeObjectURL(photoPreview);
    if (!file) {
      setPhotoFile(null);
      setPhotoPreview(null);
      return;
    }
    const allowed = ["image/jpeg", "image/png", "image/webp"];
    if (!allowed.includes(file.type)) {
      setError("Formato inválido — use JPG, PNG ou WEBP");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Arquivo > 5MB — comprima antes de enviar");
      return;
    }
    setError(null);
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  }

  function handleSave() {
    setError(null);
    if (!name.trim()) { setError("Dê um nome pra receita"); return; }
    if (ingredients.length === 0) { setError("Adicione ao menos um ingrediente"); return; }
    startTransition(async () => {
      const payload = {
        name: name.trim(),
        category,
        ingredients: ingredients.map((i) => ({ food_id: i.food_id, qty_g: i.qty_g })),
        isPublic,
      };
      const r = isEditMode && editing
        ? await updateRecipe({ id: editing.id, ...payload })
        : await createRecipe(payload);
      if (!r.ok) {
        setError(r.error ?? "Falha ao salvar");
        return;
      }
      const createdId = !isEditMode && "id" in r ? (r as { id?: string }).id : undefined;
      const newId = createdId ?? editing?.id;

      // Upload da foto (só se nova foto foi escolhida) — após receita ter ID
      if (newId && photoFile) {
        const fd = new FormData();
        fd.append("file", photoFile);
        const upload = await uploadRecipeImage(newId, fd);
        if (!upload.ok) {
          // Receita salvou mas foto falhou — não bloqueia, só avisa
          setError(`Receita salva, mas falha no upload da foto: ${upload.error}`);
          // Mesmo com erro de foto, continua o flow (receita já salvou)
        }
      }

      // Reset (só pra create; edit preserva pra UX consistente)
      if (!isEditMode) {
        setName(""); setCategory("Refeição"); setIngredients([]); setSearch("");
        setPhotoFile(null);
        if (photoPreview) URL.revokeObjectURL(photoPreview);
        setPhotoPreview(null);
      }
      if (newId) onSaved?.(newId);
      onClose();
    });
  }

  if (!open || !mounted) return null;

  return createPortal(
    <div
      data-design="2.0"
      className="fixed inset-0 z-[100] flex items-start justify-center p-4 sm:p-8 overflow-y-auto bg-black/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative rounded-card border border-[var(--color-border)] w-full max-w-3xl my-auto"
        onClick={(e) => e.stopPropagation()}
        style={{ background: "var(--color-bg2)" }}
      >
        <button
          onClick={onClose}
          className="absolute top-3 right-3 z-10 w-8 h-8 flex items-center justify-center rounded-full bg-background/80 hover:bg-background border border-[var(--color-border)] text-text-muted hover:text-text-primary transition-colors"
          aria-label="Fechar"
        >
          <X size={16} />
        </button>

        <div className="p-6 space-y-5">
          <header>
            <h2 className="text-xl font-syne font-bold text-text-primary leading-tight" style={{ letterSpacing: "-0.02em" }}>
              {isEditMode ? "Editar receita" : "Nova receita"}
            </h2>
            <p className="text-xs text-text-muted mt-1">
              {isEditMode
                ? "Ajuste ingredientes ou quantidades. Macros são recalculados ao salvar."
                : "Combine N alimentos numa receita reutilizável. Macros calculados automaticamente."}
            </p>
          </header>

          {/* Foto da receita */}
          <div>
            <label className="text-[10px] uppercase tracking-widest text-text-muted block mb-1.5">
              Foto (opcional)
            </label>
            <div className="flex items-start gap-3">
              <div className="w-28 h-28 flex-shrink-0 rounded-md overflow-hidden bg-background border border-[var(--color-border)] flex items-center justify-center">
                {(photoPreview || existingPhoto) ? (

                  <img
                    src={photoPreview ?? existingPhoto ?? ""}
                    alt=""
                    className="max-w-full max-h-full object-cover"
                  />
                ) : (
                  <ImagePlus size={24} className="text-text-muted/40" />
                )}
              </div>
              <div className="flex-1 space-y-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => pickPhoto(e.target.files?.[0] ?? null)}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="text-xs font-medium text-text-muted hover:text-text-primary border border-[var(--color-border)] hover:border-[var(--color-border-mid)] rounded-input px-3 py-1.5 transition-colors inline-flex items-center gap-1.5"
                >
                  <ImagePlus size={12} />
                  {photoPreview || existingPhoto ? "Trocar foto" : "Adicionar foto"}
                </button>
                {(photoPreview || existingPhoto) && (
                  <button
                    type="button"
                    onClick={() => {
                      pickPhoto(null);
                      setExistingPhoto(null);
                      if (fileInputRef.current) fileInputRef.current.value = "";
                    }}
                    className="ml-2 text-xs text-text-muted hover:text-danger transition-colors"
                  >
                    Remover
                  </button>
                )}
                <p className="text-[10px] text-text-muted/60 leading-relaxed">
                  JPG, PNG ou WEBP até 5MB. Aparece como hero no detalhe da receita.
                </p>
              </div>
            </div>
          </div>

          {/* Nome + categoria */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="text-[10px] uppercase tracking-widest text-text-muted block mb-1">Nome</label>
              <input
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="ex: Vitamina banana com whey"
                className="inp w-full"
                maxLength={200}
              />
            </div>
            <div>
              <label className="text-[10px] uppercase tracking-widest text-text-muted block mb-1">Categoria</label>
              <select value={category} onChange={(e) => setCategory(e.target.value)} className="inp w-full">
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>

          {/* Search ingredientes */}
          <div>
            <label className="text-[10px] uppercase tracking-widest text-text-muted block mb-1">
              Adicionar ingrediente
            </label>
            <div className="relative">
              <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Busque alimento ou marca…"
                className="w-full bg-background border border-[var(--color-border)] rounded-input pl-9 pr-8 py-2 text-sm text-text-primary outline-none focus:border-[var(--color-border-mid)]"
              />
              {search && (
                <button
                  onClick={() => setSearch("")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 flex items-center justify-center text-text-muted hover:text-text-primary"
                >
                  <X size={12} />
                </button>
              )}
            </div>
            {searchResults.length > 0 && (
              <div className="mt-2 max-h-60 overflow-y-auto rounded-input border border-[var(--color-border)] bg-background divide-y divide-[var(--color-hairline)]">
                {searchResults.map((f) => (
                  <button
                    key={f.id}
                    onClick={() => addIngredient(f)}
                    className="w-full flex items-center gap-3 px-3 py-2 hover:bg-[var(--material-card)] text-left transition-colors"
                  >
                    {f.image_url ? (

                      <img src={f.image_url} alt="" width={28} height={28} className="rounded flex-shrink-0 object-contain bg-[var(--color-bg2)]" />
                    ) : (
                      <span className="w-7 h-7 rounded flex-shrink-0 bg-[var(--color-bg2)] flex items-center justify-center text-[10px] text-text-muted">—</span>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-sm text-text-primary truncate">{f.name}</p>
                      <p className="text-[10px] text-text-muted">
                        {f.brand && <span>{f.brand} · </span>}
                        {formatPortionRef(f)} · {Math.round(Number(f.calories))} kcal
                      </p>
                    </div>
                    <Plus size={14} className="text-text-muted flex-shrink-0" />
                  </button>
                ))}
              </div>
            )}
            {search.length >= 2 && searchResults.length === 0 && (
              <p className="text-[11px] text-text-muted mt-2">Nenhum alimento encontrado pra &quot;{search}&quot;.</p>
            )}
          </div>

          {/* Lista de ingredientes selecionados */}
          {ingredients.length > 0 && (
            <div>
              <label className="text-[10px] uppercase tracking-widest text-text-muted block mb-2">
                Ingredientes ({ingredients.length})
              </label>
              <div className="space-y-1.5">
                {ingredients.map((ing, idx) => (
                  <div
                    key={`${ing.food_id}-${idx}`}
                    className="flex items-center gap-2 bg-background rounded-input border border-[var(--color-border)] px-3 py-2"
                  >
                    <p className="flex-1 text-sm text-text-primary truncate">{ing.name}</p>
                    <input
                      type="number"
                      min="1"
                      max="5000"
                      value={ing.qty_g}
                      onChange={(e) => updateQty(idx, Number(e.target.value))}
                      className="w-20 bg-[var(--color-bg2)] border border-[var(--color-border)] rounded px-2 py-1 text-xs text-text-primary tabular-nums text-right outline-none focus:border-[var(--color-border-mid)]"
                    />
                    <span className="text-[10px] uppercase tracking-widest text-text-muted/70 w-3">g</span>
                    <button
                      onClick={() => removeIngredient(idx)}
                      className="w-6 h-6 flex items-center justify-center rounded text-text-muted/40 hover:text-danger transition-colors flex-shrink-0"
                      title="Remover"
                    >
                      <Trash2 size={11} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Totais agregados */}
          {ingredients.length > 0 && (
            <div className="rounded-card border border-[var(--color-border)] bg-background p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] uppercase tracking-widest text-text-primary font-semibold">
                  Totais da receita
                </span>
                <span className="text-[11px] text-text-muted">
                  {totals.weight.toFixed(0)} g · porção total
                </span>
              </div>
              {macroKcal > 0 && (
                <div className="flex h-2 rounded-full overflow-hidden bg-[var(--color-hairline)]">
                  {pPct > 0 && <div style={{ width: `${pPct}%`, background: `rgb(${MACRO_COLORS.protein})` }} />}
                  {fPct > 0 && <div style={{ width: `${fPct}%`, background: `rgb(${MACRO_COLORS.fat})` }} />}
                  {cPct > 0 && <div style={{ width: `${cPct}%`, background: `rgb(${MACRO_COLORS.carbs})` }} />}
                </div>
              )}
              <div className="grid grid-cols-4 gap-2">
                <Total label="Proteína" value={totals.protein} unit="g" rgb={MACRO_COLORS.protein} />
                <Total label="Gordura" value={totals.fat} unit="g" rgb={MACRO_COLORS.fat} />
                <Total label="Carb" value={totals.carbs} unit="g" rgb={MACRO_COLORS.carbs} />
                <Total label="Energia" value={totalKcal} unit="kcal" />
              </div>
              {(totals.fiber > 0 || totals.sodium > 0) && (
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[var(--color-hairline)]">
                  {totals.fiber > 0 && (
                    <div className="text-[11px] text-text-muted">
                      Fibra: <span className="text-text-primary tabular-nums">{totals.fiber.toFixed(1)} g</span>
                    </div>
                  )}
                  {totals.sodium > 0 && (
                    <div className="text-[11px] text-text-muted">
                      Sódio: <span className="text-text-primary tabular-nums">{Math.round(totals.sodium)} mg</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Compartilhamento */}
          <label className="flex items-start gap-3 cursor-pointer rounded-input border border-[var(--color-border)] bg-background px-3 py-2.5 hover:border-[var(--color-border-mid)] transition-colors">
            <input
              type="checkbox"
              checked={isPublic}
              onChange={(e) => setIsPublic(e.target.checked)}
              className="mt-0.5 accent-[var(--color-primary)]"
            />
            <div className="min-w-0 flex-1">
              <p className="text-sm text-text-primary font-medium">
                Compartilhar com outros nutricionistas
              </p>
              <p className="text-[11px] text-text-muted leading-relaxed mt-0.5">
                Quando ligado, a receita aparece no catálogo público e qualquer doctor pode usar nos planos. Você continua sendo a autora — outros doctors veem &quot;Compartilhada&quot; no item.
              </p>
            </div>
          </label>

          {error && (
            <p className="text-xs text-danger bg-danger/10 border border-danger/30 rounded-input px-3 py-2">
              {error}
            </p>
          )}

          <div className="flex items-center gap-2 pt-2">
            <button
              onClick={onClose}
              disabled={pending}
              className="flex-1 text-xs font-medium text-text-muted border border-[var(--color-border)] rounded-input py-2 hover:text-text-primary hover:border-[var(--color-border-mid)] transition-colors"
            >
              Cancelar
            </button>
            <button
              onClick={handleSave}
              disabled={pending || ingredients.length === 0 || !name.trim()}
              className="flex-1 text-xs font-medium bg-brand-primary text-on-primary rounded-input py-2 active:scale-[0.98] transition-transform disabled:opacity-60 flex items-center justify-center gap-2"
            >
              {pending
                ? <><Loader2 size={12} className="animate-spin" />Salvando…</>
                : isEditMode ? "Salvar alterações" : "Salvar receita"}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

function Total({ label, value, unit, rgb }: { label: string; value: number; unit: string; rgb?: string }) {
  return (
    <div className="text-center">
      <p
        className="text-base font-semibold tabular-nums"
        style={rgb ? { color: `rgb(${rgb})` } : undefined}
      >
        {value < 10 ? value.toFixed(1) : Math.round(value)}
        <span className="text-[10px] font-normal text-text-muted/70 ml-0.5">{unit}</span>
      </p>
      <p className="text-[9px] uppercase tracking-widest text-text-muted/70 mt-0.5">{label}</p>
    </div>
  );
}
