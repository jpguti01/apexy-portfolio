import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, AlertTriangle } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth/require";
import { ReviewItemCard } from "@/components/doctor/review-item-card";
import { FoodAuditBatchButton } from "@/components/doctor/food-audit-batch-button";
import { FoodAuditFullRunner } from "@/components/doctor/food-audit-full-runner";

export const dynamic = "force-dynamic";

const FLAG_LABELS: Record<string, { label: string; severity: "warn" | "error" }> = {
  sodium_implausible:        { label: "Sódio implausível",            severity: "warn" },
  sodium_negative:           { label: "Sódio negativo",               severity: "error" },
  sodium_autofixed_g_to_mg_bug: { label: "Sódio auto-corrigido (×1000)", severity: "warn" },
  atwater_divergent:         { label: "Calorias divergem dos macros", severity: "warn" },
  macros_sum_impossible:     { label: "Soma de macros >105g/100g",    severity: "error" },
  fiber_higher_than_carbs:   { label: "Fibra > carboidratos",         severity: "warn" },
  protein_negative:          { label: "Proteína negativa",            severity: "error" },
  fat_negative:              { label: "Gordura negativa",             severity: "error" },
  carbs_negative:            { label: "Carboidrato negativo",         severity: "error" },
  calories_negative:         { label: "Calorias negativas",           severity: "error" },
  calories_too_high:         { label: "Calorias > 900/100g",          severity: "error" },
  calories_zero_recalculated:{ label: "Calorias recalculadas via Atwater", severity: "warn" },
  ai_name_correction:        { label: "IA sugeriu nome novo",         severity: "warn" },
  ai_macros_drift:           { label: "IA flagou drift nos macros",   severity: "warn" },
  ai_macros_implausible:     { label: "IA flagou macros implausíveis", severity: "error" },
};

export default async function RevisaoPage() {
  const { profile } = await requireUser();
  if (profile.role !== "admin") {
    redirect("/alimentos");
  }

  const supabase = await createClient();
  const { data: items } = await supabase
    .from("food_library")
    .select("id, name, brand, category, image_url, ref_qty, ref_weight_g, unit, protein_g, fat_g, carbs_g, fiber_g, sodium_mg, calories, audit_notes")
    .eq("needs_review", true)
    .order("created_at", { ascending: false })
    .limit(500);

  const total = items?.length ?? 0;

  // Pega sugestões IA pendentes pros itens em fila (apenas não applied e não rejected).
  const itemIds = (items ?? []).map((i) => i.id);
  const { data: suggestions } = itemIds.length > 0
    ? await supabase
        .from("food_audit_suggestions")
        .select("id, food_id, reviewer_model, name_ok, suggested_name, macros_assessment, suggested_macros, confidence, reasoning, sources, verification_links, created_at")
        .in("food_id", itemIds)
        .eq("applied", false)
        .eq("rejected", false)
        .order("created_at", { ascending: false })
    : { data: [] };

  type AiSuggestionRow = {
    id: string;
    food_id: string;
    reviewer_model: string;
    name_ok: boolean;
    suggested_name: string | null;
    macros_assessment: string;
    suggested_macros: {
      kcal: number; protein_g: number; fat_g: number; carbs_g: number;
      fiber_g: number | null; sodium_mg: number | null;
    } | null;
    confidence: number;
    reasoning: string | null;
    sources: unknown;
    verification_links: Array<{
      label: string; url: string;
      kind: "tbca" | "ibge" | "anvisa" | "off" | "usda";
      description: string;
    }> | null;
    created_at: string;
  };
  const suggestionByFood = new Map<string, AiSuggestionRow>();
  for (const s of (suggestions ?? []) as unknown as AiSuggestionRow[]) {
    if (!suggestionByFood.has(s.food_id)) suggestionByFood.set(s.food_id, s);
  }

  return (
    <div data-design="2.0" className="max-w-5xl mx-auto space-y-5">
      <Link
        href="/alimentos"
        className="inline-flex items-center gap-1.5 text-xs text-text-muted hover:text-text-primary transition-colors"
      >
        <ArrowLeft size={13} />
        Voltar para Alimentos
      </Link>

      <header
        className="rounded-card border border-[#EAB308]/30 p-5 flex items-start gap-3"
        style={{ background: "rgb(234 179 8 / 0.06)" }}
      >
        <AlertTriangle size={20} className="text-[#EAB308] flex-shrink-0 mt-0.5" />
        <div className="min-w-0 flex-1">
          <h1
            className="text-xl font-syne font-bold text-text-primary"
            style={{ letterSpacing: "-0.01em" }}
          >
            Painel de revisão nutricional
          </h1>
          <p className="text-xs text-text-muted mt-1 leading-relaxed">
            <strong className="text-text-primary">{total}</strong>{" "}
            {total === 1 ? "item está" : "itens estão"} em quarentena por suspeita de tabela nutricional inconsistente.
            Estes não aparecem para os nutricionistas até serem aprovados manualmente.
          </p>
          <p className="text-[11px] text-text-muted/70 mt-2">
            Revise os flags do auditor (gates automáticos), confira a tabela do produto e
            decida: <strong>Aprovar</strong> mantém os valores atuais; <strong>Corrigir</strong>{" "}
            edita e libera; <strong>Remover</strong> tira do catálogo. Cards com{" "}
            <strong className="text-purple-400">Sugestão IA</strong> têm pareceres do agente
            (TACO + Open Food Facts + Claude Sonnet 4.6) — aplique ou rejeite com 1 clique.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <FoodAuditBatchButton />
            <FoodAuditFullRunner />
          </div>
        </div>
      </header>

      {total === 0 ? (
        <div className="rounded-card border border-[var(--color-border)] p-10 text-center" style={{ background: "var(--color-bg2)" }}>
          <p className="text-sm text-text-muted">
            Nenhum item em quarentena. Catálogo está limpo. ✓
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {(items ?? []).map((item) => (
            <ReviewItemCard
              key={item.id}
              item={item}
              flagLabels={FLAG_LABELS}
              aiSuggestion={suggestionByFood.get(item.id) ?? null}
            />
          ))}
        </div>
      )}
    </div>
  );
}
