"use client"

import { useEffect, useMemo, useState } from "react"
import { ArrowLeftRight, CheckCircle2, Sparkles } from "lucide-react"

type StructuredFood = {
  name: string
  quantity: number
  unit: string
  weight_g: number
  protein_g: number
  fat_g: number
  carbs_g: number
  calories: number
  substitutes: StructuredFood[]
}

type SubstituteDetail = {
  name: string
  amount: string
  calories: number
  protein: number
  fat: number
  carbs: number
  food: StructuredFood
}

type SelectedFood = {
  mealId: string
  foodIndex: number
  name: string
  amount: string
  calories: number
  protein: number
  fat: number
  carbs: number
  substitutes: SubstituteDetail[]
}

function macroLine(food: Pick<SelectedFood, "protein" | "fat" | "carbs" | "calories">) {
  return [
    `${food.protein.toFixed(1)}g P`,
    `${food.fat.toFixed(1)}g L`,
    `${food.carbs.toFixed(1)}g C`,
    `${Math.round(food.calories)} kcal`,
  ].join(" · ")
}

function similarityLabel(selected: SelectedFood, option: SubstituteDetail) {
  const selectedKcal = Math.max(1, selected.calories)
  const diff = Math.abs(option.calories - selected.calories) / selectedKcal
  if (diff <= 0.08) return "equivalência alta"
  if (diff <= 0.18) return "ajuste leve"
  return "recalcular porção"
}

export function SubstitutionRailCard() {
  const [selected, setSelected] = useState<SelectedFood | null>(null)
  const [appliedName, setAppliedName] = useState<string | null>(null)

  useEffect(() => {
    function handleFoodSelected(event: Event) {
      const detail = (event as CustomEvent<SelectedFood>).detail
      if (!detail?.mealId) return
      setSelected(detail)
      setAppliedName(null)
    }

    window.addEventListener("apexy:nutrition-food-selected", handleFoodSelected)
    return () => window.removeEventListener("apexy:nutrition-food-selected", handleFoodSelected)
  }, [])

  const options = useMemo(() => selected?.substitutes.slice(0, 4) ?? [], [selected])

  function applySubstitute(option: SubstituteDetail) {
    if (!selected) return

    window.dispatchEvent(
      new CustomEvent("apexy:nutrition-substitute-applied", {
        detail: {
          mealId: selected.mealId,
          foodIndex: selected.foodIndex,
          food: option.food,
        },
      }),
    )

    setSelected({
      ...selected,
      name: option.name,
      amount: option.amount,
      calories: option.calories,
      protein: option.protein,
      fat: option.fat,
      carbs: option.carbs,
    })
    setAppliedName(option.name)
  }

  return (
    <div className="apex-card p-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 font-syne text-sm font-bold text-text-primary">
          <ArrowLeftRight size={14} className="text-brand-primary" />
          Substituições
        </h3>
        <span className="rounded-full border border-brand-primary/25 bg-brand-primary/10 px-2 py-1 text-[9px] font-bold uppercase tracking-wide text-brand-primary">
          IA
        </span>
      </div>

      {!selected ? (
        <div className="rounded-2xl border border-dashed border-white/12 bg-white/[0.03] p-3">
          <div className="mb-3 inline-flex h-9 w-9 items-center justify-center rounded-2xl bg-brand-primary/10 text-brand-primary">
            <Sparkles size={16} />
          </div>
          <p className="text-xs font-bold text-text-primary">Clique em um ingrediente</p>
          <p className="mt-1 text-[11px] leading-relaxed text-text-muted">
            A lateral vira um gerenciador de substitutos com opções próximas em macros para trocar só neste dia.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="rounded-2xl border border-white/10 bg-white/[0.035] p-3">
            <p className="text-[10px] font-bold uppercase tracking-wide text-text-muted">Selecionado</p>
            <p className="mt-1 text-sm font-bold leading-snug text-text-primary">
              {selected.amount && <span className="text-text-muted">{selected.amount} · </span>}
              {selected.name}
            </p>
            <p className="mt-2 text-[10px] font-semibold text-text-faint">{macroLine(selected)}</p>
          </div>

          {appliedName && (
            <div className="flex items-start gap-2 rounded-2xl border border-brand-primary/25 bg-brand-primary/10 p-3 text-brand-primary">
              <CheckCircle2 size={14} className="mt-0.5 flex-shrink-0" />
              <p className="text-[11px] font-bold leading-relaxed">
                Troca aplicada para {appliedName}. Os totais do dia foram atualizados na tela.
              </p>
            </div>
          )}

          {options.length > 0 ? (
            <div className="space-y-2">
              <p className="text-[10px] font-bold uppercase tracking-wide text-text-muted">
                Alternativas equivalentes
              </p>
              {options.map((option) => (
                <div key={`${option.name}-${option.amount}`} className="rounded-2xl border border-white/10 bg-black/20 p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-bold leading-snug text-text-primary">
                        {option.amount && <span className="text-text-muted">{option.amount} · </span>}
                        {option.name}
                      </p>
                      <p className="mt-1 text-[10px] font-semibold text-text-faint">
                        {macroLine(option)}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-white/[0.06] px-2 py-1 text-[9px] font-bold text-text-muted">
                      {similarityLabel(selected, option)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => applySubstitute(option)}
                    className="mt-3 inline-flex min-h-9 w-full items-center justify-center rounded-2xl bg-brand-primary px-3 text-[11px] font-black text-on-primary transition hover:opacity-90"
                  >
                    Substituir neste dia
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
              <p className="text-xs font-bold text-text-primary">Sem substitutos cadastrados</p>
              <p className="mt-1 text-[11px] leading-relaxed text-text-muted">
                Este ingrediente já está limpo para leitura. Quando houver equivalentes no plano, eles aparecem aqui.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
