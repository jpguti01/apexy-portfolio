"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ChefHat, Pencil, X } from "lucide-react";
import type { Tables } from "@/types/database";
import { brandFaviconUrl } from "@/lib/food-library/brand-domains";
import { formatPortionRef } from "@/lib/food-library/format-portion";
import { ImageLightbox } from "./image-lightbox";

type Food = Tables<"food_library">;

interface Props {
  food: Food | null;
  onClose: () => void;
  /** Quando setado e o item é receita do doctor, mostra botão "Editar receita". */
  doctorId?: string | null;
  onEditRecipe?: (food: Food) => void;
}

const MACRO_COLORS = {
  protein: "212 245 106",
  carbs: "245 158 11",
  fat: "236 72 153",
} as const;

function per100g(food: Food, key: keyof Food): number {
  const ref = Number(food.ref_weight_g) || 100;
  const v = Number(food[key as "calories"]) || 0;
  return (v / ref) * 100;
}

/** Mapeamento + label legível dos campos de nutriments_extra. */
const EXTRA_FIELDS: Array<{ key: string; label: string; unit: string; group: string; indent?: boolean }> = [
  // Gorduras (sub-itens de "Gorduras totais")
  { key: "saturated_fat_g", label: "Saturadas", unit: "g", group: "fat", indent: true },
  { key: "trans_fat_g", label: "Trans", unit: "g", group: "fat", indent: true },
  { key: "monounsaturated_fat_g", label: "Monoinsaturadas", unit: "g", group: "fat", indent: true },
  { key: "polyunsaturated_fat_g", label: "Poli-insaturadas", unit: "g", group: "fat", indent: true },
  { key: "omega_3_g", label: "Ômega-3", unit: "g", group: "fat", indent: true },
  { key: "omega_6_g", label: "Ômega-6", unit: "g", group: "fat", indent: true },
  { key: "cholesterol_mg", label: "Colesterol", unit: "mg", group: "fat" },
  // Carboidratos sub
  { key: "sugars_g", label: "Açúcares", unit: "g", group: "carbs", indent: true },
  { key: "added_sugars_g", label: "Açúcares adicionados", unit: "g", group: "carbs", indent: true },
  // Sal direto rótulo BR
  { key: "salt_g", label: "Sal", unit: "g", group: "sodium" },
  // Minerais
  { key: "calcium_mg", label: "Cálcio", unit: "mg", group: "minerals" },
  { key: "iron_mg", label: "Ferro", unit: "mg", group: "minerals" },
  { key: "potassium_mg", label: "Potássio", unit: "mg", group: "minerals" },
  { key: "magnesium_mg", label: "Magnésio", unit: "mg", group: "minerals" },
  { key: "zinc_mg", label: "Zinco", unit: "mg", group: "minerals" },
  { key: "phosphorus_mg", label: "Fósforo", unit: "mg", group: "minerals" },
  { key: "copper_mg", label: "Cobre", unit: "mg", group: "minerals" },
  // Vitaminas
  { key: "vitamin_a_mcg", label: "Vitamina A", unit: "mcg", group: "vitamins" },
  { key: "vitamin_c_mg", label: "Vitamina C", unit: "mg", group: "vitamins" },
  { key: "vitamin_d_mcg", label: "Vitamina D", unit: "mcg", group: "vitamins" },
  { key: "vitamin_e_mg", label: "Vitamina E", unit: "mg", group: "vitamins" },
  { key: "vitamin_k_mcg", label: "Vitamina K", unit: "mcg", group: "vitamins" },
  { key: "vitamin_b1_mg", label: "Vitamina B1 (Tiamina)", unit: "mg", group: "vitamins" },
  { key: "vitamin_b2_mg", label: "Vitamina B2 (Riboflavina)", unit: "mg", group: "vitamins" },
  { key: "vitamin_b6_mg", label: "Vitamina B6", unit: "mg", group: "vitamins" },
  { key: "vitamin_b12_mcg", label: "Vitamina B12", unit: "mcg", group: "vitamins" },
  { key: "niacin_mg", label: "Niacina (B3)", unit: "mg", group: "vitamins" },
  { key: "folate_mcg", label: "Folato (B9)", unit: "mcg", group: "vitamins" },
  // Outros
  { key: "caffeine_mg", label: "Cafeína", unit: "mg", group: "other" },
  { key: "alcohol_g", label: "Álcool", unit: "g", group: "other" },
];

const GROUP_LABELS: Record<string, string> = {
  fat: "Gorduras detalhadas",
  carbs: "Carboidratos detalhados",
  sodium: "Sal e sódio",
  minerals: "Minerais",
  vitamins: "Vitaminas",
  other: "Outros",
};

const GALLERY_KINDS: Array<{ key: "front" | "ingredients" | "nutrition" | "packaging"; label: string }> = [
  { key: "front", label: "Frente" },
  { key: "ingredients", label: "Ingredientes" },
  { key: "nutrition", label: "Tabela" },
  { key: "packaging", label: "Embalagem" },
];

interface GalleryEntry {
  url: string;
  label: string;
  key: string;
}

function buildGallery(food: Food): GalleryEntry[] {
  const out: GalleryEntry[] = [];
  const seen = new Set<string>();
  // Capa primeiro (sempre que existir)
  if (food.image_url) {
    out.push({ url: food.image_url, label: "Frente", key: "cover" });
    seen.add(food.image_url);
  }
  const urls = (food.image_urls ?? null) as Record<string, unknown> | null;
  if (urls) {
    for (const { key, label } of GALLERY_KINDS) {
      const u = urls[key];
      if (typeof u === "string" && u && !seen.has(u)) {
        out.push({ url: u, label, key });
        seen.add(u);
      }
    }
  }
  return out;
}

export function FoodDetailModal({ food, onClose, doctorId, onEditRecipe }: Props) {
  const [mounted, setMounted] = useState(false);
  const [activeImage, setActiveImage] = useState<string | null>(null);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  useEffect(() => { setMounted(true); }, []);

  // Reset active image quando troca o food (modal reabre com item diferente)
  useEffect(() => {
    setActiveImage(food?.image_url ?? null);
    setLightboxUrl(null);
  }, [food?.id, food?.image_url]);

  // Scroll-lock — depende APENAS de `food` (open/close).
  // CRÍTICO: não capturar prevOverflow nem incluir onClose/lightboxUrl nas deps —
  // re-runs causavam o body ficar travado em "hidden" permanentemente após
  // múltiplas interações (lightbox abre/fecha, parent re-render). Sempre
  // restaura pra "" no cleanup, garantindo que scroll volta a funcionar.
  useEffect(() => {
    if (!food) return;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [food]);

  // Keyboard listener — separado, deps livres pra re-registrar.
  useEffect(() => {
    if (!food) return;
    function onKey(e: KeyboardEvent) {
      // ESC fecha o modal só quando o lightbox NÃO está aberto.
      // Quando lightbox está aberto, ele captura o ESC primeiro pra fechar a si próprio.
      if (e.key === "Escape" && !lightboxUrl) onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [food, onClose, lightboxUrl]);

  if (!food || !mounted) return null;

  const protein = per100g(food, "protein_g");
  const fat = per100g(food, "fat_g");
  const carbs = per100g(food, "carbs_g");
  const fiber = per100g(food, "fiber_g");
  const sodium = per100g(food, "sodium_mg");
  const calories = per100g(food, "calories");
  const totalKcal = protein * 4 + fat * 9 + carbs * 4;
  const pPct = totalKcal > 0 ? (protein * 4 / totalKcal) * 100 : 0;
  const fPct = totalKcal > 0 ? (fat * 9 / totalKcal) * 100 : 0;
  const cPct = totalKcal > 0 ? (carbs * 4 / totalKcal) * 100 : 0;

  const extra = (food.nutriments_extra ?? null) as Record<string, number | string | null> | null;
  const hasLogo = food.brand && brandFaviconUrl(food.brand) !== null;

  // Agrupa campos de nutriments_extra disponíveis
  const grouped: Record<string, Array<{ label: string; value: string; indent?: boolean }>> = {};
  if (extra) {
    for (const f of EXTRA_FIELDS) {
      const v = extra[f.key];
      if (v === null || v === undefined) continue;
      const num = typeof v === "number" ? v : Number(v);
      if (!Number.isFinite(num)) continue;
      const formatted = num >= 100 ? Math.round(num).toString() : num.toFixed(num >= 10 ? 1 : 2).replace(/\.?0+$/, "");
      if (!grouped[f.group]) grouped[f.group] = [];
      grouped[f.group].push({
        label: f.label,
        value: `${formatted} ${f.unit}`,
        indent: f.indent,
      });
    }
  }

  return createPortal(
    <div
      data-design="2.0"
      className="fixed inset-0 z-[100] flex items-start justify-center p-4 sm:p-8 overflow-y-auto bg-black/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative bg-surface rounded-card border border-[var(--color-border)] w-full max-w-2xl my-auto"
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

        {/* Hero image + gallery thumbs */}
        {(() => {
          const gallery = buildGallery(food);
          const hero = activeImage ?? gallery[0]?.url ?? null;
          if (!hero) {
            return (
              <div className="aspect-[16/6] rounded-t-card bg-gradient-to-br from-[var(--color-bg2)] to-background flex items-center justify-center text-text-muted/40 text-xs uppercase tracking-widest">
                Sem imagem disponível
              </div>
            );
          }
          return (
            <>
              <button
                type="button"
                onClick={() => setLightboxUrl(hero)}
                className="aspect-[16/10] rounded-t-card overflow-hidden bg-background flex items-center justify-center w-full group relative cursor-zoom-in"
                aria-label="Ampliar imagem"
              >
                { }
                <img
                  src={hero}
                  alt={food.name}
                  loading="eager"
                  decoding="async"
                  className="max-w-full max-h-full object-contain p-6 transition-transform duration-200 group-hover:scale-[1.02]"
                />
                <span className="absolute bottom-3 right-3 text-[10px] font-medium uppercase tracking-widest text-white/0 group-hover:text-white/80 bg-black/0 group-hover:bg-black/60 px-2 py-1 rounded backdrop-blur-sm transition-all">
                  Clique pra ampliar
                </span>
              </button>
              {gallery.length > 1 && (
                <div className="px-4 py-2.5 border-b border-[var(--color-hairline)] bg-background/50 flex items-center gap-2 overflow-x-auto">
                  {gallery.map((g) => {
                    const isActive = (activeImage ?? gallery[0].url) === g.url;
                    return (
                      <button
                        key={g.url}
                        type="button"
                        onClick={() => setActiveImage(g.url)}
                        className={`group flex-shrink-0 flex flex-col items-center gap-1 transition-opacity ${isActive ? "opacity-100" : "opacity-60 hover:opacity-100"}`}
                        aria-label={`Ver ${g.label}`}
                        aria-pressed={isActive}
                      >
                        <div className={`w-14 h-14 rounded-card overflow-hidden flex items-center justify-center bg-background border transition-colors ${isActive ? "border-brand-primary" : "border-[var(--color-border)] group-hover:border-[var(--color-border-mid)]"}`}>
                          { }
                          <img
                            src={g.url}
                            alt={g.label}
                            loading="lazy"
                            decoding="async"
                            className="max-w-full max-h-full object-contain p-1"
                          />
                        </div>
                        <span className={`text-[9px] uppercase tracking-widest ${isActive ? "text-text-primary" : "text-text-muted"}`}>
                          {g.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </>
          );
        })()}

        <div className="p-6 space-y-5">
          {/* Header */}
          <div>
            <h2 className="text-xl font-syne font-bold text-text-primary leading-tight" style={{ letterSpacing: "-0.02em" }}>
              {food.name}
            </h2>
            <div className="flex items-center gap-2 mt-1.5 flex-wrap">
              {food.brand && (
                <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-text-muted bg-background border border-[var(--color-border)] rounded px-2 py-1">
                  {hasLogo && (

                    <img src={brandFaviconUrl(food.brand)!} alt="" width={12} height={12} className="rounded-sm" />
                  )}
                  {food.brand}
                </span>
              )}
              {food.category && (
                <span className="text-[11px] text-text-muted">
                  {food.category}
                </span>
              )}
              <span className="text-[11px] text-text-muted/70">
                · porção referência: {formatPortionRef(food)}
              </span>
            </div>
          </div>

          {/* Ingredientes (só pra receitas) */}
          {Array.isArray(food.recipe_ingredients) && food.recipe_ingredients.length > 0 && (
            <div className="bg-background rounded-card border border-[var(--color-border)] overflow-clip">
              <div className="px-4 py-2.5 border-b border-[var(--color-border)] flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ChefHat size={12} className="text-brand-primary" />
                  <span className="text-[10px] uppercase tracking-widest text-text-primary font-semibold">
                    Ingredientes ({(food.recipe_ingredients as Array<unknown>).length})
                  </span>
                </div>
                {doctorId && food.doctor_id === doctorId && onEditRecipe && (
                  <button
                    onClick={() => onEditRecipe(food)}
                    className="inline-flex items-center gap-1 text-[10px] font-medium text-brand-primary hover:opacity-80 transition-opacity"
                    title="Editar receita"
                  >
                    <Pencil size={10} />
                    Editar
                  </button>
                )}
              </div>
              <div className="divide-y divide-[var(--color-hairline)]">
                {(food.recipe_ingredients as Array<{ name: string; qty_g: number }>).map((ing, idx) => (
                  <div key={`${ing.name}-${idx}`} className="flex items-center justify-between px-4 py-2 text-xs">
                    <span className="text-text-primary truncate min-w-0 flex-1">{ing.name}</span>
                    <span className="text-text-muted tabular-nums flex-shrink-0 ml-3">
                      {ing.qty_g} g
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Macro distribution bar */}
          {totalKcal > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] uppercase tracking-widest text-text-muted">
                  Distribuição calórica
                </span>
                <span className="text-[11px] text-text-muted tabular-nums">
                  por 100g
                </span>
              </div>
              <div className="flex h-2.5 rounded-full overflow-hidden bg-[var(--color-hairline)]">
                {pPct > 0 && <div style={{ width: `${pPct}%`, background: `rgb(${MACRO_COLORS.protein})` }} />}
                {fPct > 0 && <div style={{ width: `${fPct}%`, background: `rgb(${MACRO_COLORS.fat})` }} />}
                {cPct > 0 && <div style={{ width: `${cPct}%`, background: `rgb(${MACRO_COLORS.carbs})` }} />}
              </div>
              <div className="grid grid-cols-4 gap-2 pt-1">
                <MacroNum label="Proteína" value={protein} unit="g" rgb={MACRO_COLORS.protein} pct={pPct} />
                <MacroNum label="Gordura" value={fat} unit="g" rgb={MACRO_COLORS.fat} pct={fPct} />
                <MacroNum label="Carboidrato" value={carbs} unit="g" rgb={MACRO_COLORS.carbs} pct={cPct} />
                <MacroNum label="Energia" value={calories} unit="kcal" />
              </div>
            </div>
          )}

          {/* Tabela nutricional completa */}
          <div className="bg-background rounded-card border border-[var(--color-border)] overflow-clip">
            <div className="px-4 py-2.5 border-b border-[var(--color-border)] flex items-center justify-between">
              <span className="text-[10px] uppercase tracking-widest text-text-primary font-semibold">
                Tabela nutricional
              </span>
              <span className="text-[10px] text-text-muted">por 100g</span>
            </div>
            <div className="divide-y divide-[var(--color-hairline)]">
              <NutrientRow label="Valor energético" value={`${Math.round(calories)} kcal`} />
              <NutrientRow label="Proteínas" value={`${protein.toFixed(1)} g`} />
              <NutrientRow label="Carboidratos" value={`${carbs.toFixed(1)} g`} />
              {grouped.carbs?.map((row) => (
                <NutrientRow key={row.label} label={row.label} value={row.value} indent={row.indent} />
              ))}
              <NutrientRow label="Gorduras totais" value={`${fat.toFixed(1)} g`} />
              {grouped.fat?.map((row) => (
                <NutrientRow key={row.label} label={row.label} value={row.value} indent={row.indent} />
              ))}
              {fiber > 0 && <NutrientRow label="Fibra alimentar" value={`${fiber.toFixed(1)} g`} />}
              <NutrientRow label="Sódio" value={`${Math.round(sodium)} mg`} />
              {grouped.sodium?.map((row) => (
                <NutrientRow key={row.label} label={row.label} value={row.value} indent={row.indent} />
              ))}
            </div>
          </div>

          {/* Vitaminas / minerais / outros — só se houver dados */}
          {(["vitamins", "minerals", "other"] as const).map((g) => {
            const rows = grouped[g];
            if (!rows || rows.length === 0) return null;
            return (
              <div key={g} className="bg-background rounded-card border border-[var(--color-border)] overflow-clip">
                <div className="px-4 py-2.5 border-b border-[var(--color-border)]">
                  <span className="text-[10px] uppercase tracking-widest text-text-primary font-semibold">
                    {GROUP_LABELS[g]}
                  </span>
                </div>
                <div className="divide-y divide-[var(--color-hairline)]">
                  {rows.map((row) => (
                    <NutrientRow key={row.label} label={row.label} value={row.value} indent={row.indent} />
                  ))}
                </div>
              </div>
            );
          })}

          {/* Footer meta */}
          <div className="text-[10px] text-text-muted/60 pt-2 border-t border-[var(--color-hairline)] flex items-center justify-between flex-wrap gap-2">
            <div>
              {food.barcode && <span>Código de barras: <span className="font-mono">{food.barcode}</span></span>}
            </div>
            <div>
              {food.image_url && <span>Imagem: Open Food Facts</span>}
              {!extra && food.barcode && <span className="ml-2">· Tabela completa pendente</span>}
            </div>
          </div>
        </div>
      </div>

      {lightboxUrl && (
        <ImageLightbox src={lightboxUrl} alt={food.name} onClose={() => setLightboxUrl(null)} />
      )}
    </div>,
    document.body,
  );
}

function MacroNum({ label, value, unit, rgb, pct }: { label: string; value: number; unit: string; rgb?: string; pct?: number }) {
  return (
    <div className="text-center">
      <p className="text-base font-semibold tabular-nums" style={rgb ? { color: `rgb(${rgb})` } : { color: "var(--color-text)" }}>
        {value < 10 ? value.toFixed(1) : Math.round(value)}
        <span className="text-[10px] font-normal text-text-muted/70 ml-0.5">{unit}</span>
      </p>
      <p className="text-[9px] uppercase tracking-widest text-text-muted/70 mt-0.5">{label}</p>
      {pct !== undefined && pct > 0 && (
        <p className="text-[9px] text-text-muted/50 mt-0.5">{Math.round(pct)}%</p>
      )}
    </div>
  );
}

function NutrientRow({ label, value, indent }: { label: string; value: string; indent?: boolean }) {
  return (
    <div className="flex items-center justify-between px-4 py-2 text-xs">
      <span className={`text-text-muted ${indent ? "pl-4" : "text-text-primary"}`}>{label}</span>
      <span className="text-text-primary tabular-nums font-medium">{value}</span>
    </div>
  );
}
