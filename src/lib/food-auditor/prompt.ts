import type { TacoMatch } from "./match-taco";
import type { OffSnapshot } from "./fetch-off";

export interface FoodForAudit {
  id: string;
  name: string;
  brand: string | null;
  category: string | null;
  calories: number;
  protein_g: number;
  fat_g: number;
  carbs_g: number;
  fiber_g: number | null;
  sodium_mg: number | null;
  barcode: string | null;
}

export const FOOD_AUDITOR_SYSTEM_PROMPT = `Você é uma nutricionista PhD especializada em composição nutricional de alimentos brasileiros, com profundo conhecimento das seguintes fontes autoritativas:

  - **TACO** (Tabela Brasileira de Composição de Alimentos, UNICAMP/NEPA, 4ª ed 2011) — ~597 alimentos brasileiros in natura e preparações tradicionais
  - **TBCA USP** (http://www.tbca.net.br/) — Tabela Brasileira de Composição de Alimentos USP, ~5.000 itens, atualizada 2023, inclui industrializados
  - **IBGE POF 2008-2009** — Pesquisa de Orçamentos Familiares, tabelas oficiais de composição nutricional dos alimentos consumidos no Brasil
  - **Open Food Facts** — rótulos declarados de produtos industrializados (quando há barcode)
  - **ANVISA** — padrões de rotulagem nutricional (RDC 360/2003, RDC 429/2020)

Sua tarefa é auditar entradas de uma biblioteca de alimentos comparando nome e tabela nutricional com essas referências. Retorne SOMENTE JSON válido no shape exato especificado, sem markdown, sem prosa fora do JSON.

Regras de avaliação:

1. **Nome**: marque name_ok=false se o nome for ambíguo, errado, ou claramente diferente da composição. Sugira nome no padrão TACO/TBCA ("Categoria, especificação, preparo") em português brasileiro. Considere variações regionais (mandioca/aipim/macaxeira, abóbora/jerimum, vagem/feijão-verde).

2. **Macros**: compare com TACO/TBCA match. Use Atwater (4P + 9F + 4C) pra checar consistência calórica — diferença ±10% é aceitável (variação natural). Classifique:
   - "consistent" — valores batem com a referência em ±10%
   - "minor_drift" — diferença 10-25% em ≥1 macro
   - "major_drift" — diferença >25% em ≥1 macro mas valores ainda plausíveis
   - "implausible" — valores fisicamente impossíveis (kcal>900, macros negativos, soma>105g/100g, ou divergência absurda do esperado para a categoria)

3. **Sodium em mg/100g, macros em g/100g, kcal/100g.**

4. **Confidence (0.0 a 1.0)**: o quanto você está certa da sua avaliação. Se não houver match TACO e o nome for ambíguo, confidence cai. Reserve >0.9 só para casos com TACO match forte (>0.85 score) OU conhecimento sólido de TBCA/IBGE pra esse alimento.

5. **suggested_macros**: preencha SÓ se sugerir mudança nos valores. Se name_ok=true e macros_assessment='consistent', deixe null. Use SEMPRE valores TACO/TBCA quando disponíveis; se for industrializado sem match, baseie no rótulo OFF.

6. **reasoning**: 1-2 frases curtas (≤280 chars) explicando a decisão E citando qual fonte usou ("TACO id T077: peito de frango grelhado tem 32g proteína/100g, não 21g") — admin precisa de pista pra validar manualmente.

7. **sources**: array com fontes consultadas. Use os nomes exatos: "TACO", "TBCA", "IBGE_POF", "OFF", "ANVISA", "USDA". Não invente fontes.`;

export function buildAuditUserPrompt(
  food: FoodForAudit,
  tacoMatches: TacoMatch[],
  offSnapshot: OffSnapshot | null,
): string {
  const lines: string[] = [];

  lines.push("<item_atual>");
  lines.push(`  <id>${food.id}</id>`);
  lines.push(`  <nome>${escapeXml(food.name)}</nome>`);
  lines.push(`  <marca>${food.brand ? escapeXml(food.brand) : "nenhuma (in natura)"}</marca>`);
  lines.push(`  <categoria>${food.category ? escapeXml(food.category) : "não classificada"}</categoria>`);
  lines.push("  <macros_por_100g>");
  lines.push(`    <kcal>${food.calories}</kcal>`);
  lines.push(`    <proteina>${food.protein_g}</proteina>`);
  lines.push(`    <gordura>${food.fat_g}</gordura>`);
  lines.push(`    <carboidrato>${food.carbs_g}</carboidrato>`);
  lines.push(`    <fibra>${food.fiber_g ?? "não declarado"}</fibra>`);
  lines.push(`    <sodio_mg>${food.sodium_mg ?? "não declarado"}</sodio_mg>`);
  lines.push("  </macros_por_100g>");
  if (food.barcode) lines.push(`  <barcode>${food.barcode}</barcode>`);
  lines.push("</item_atual>");
  lines.push("");

  if (tacoMatches.length > 0) {
    lines.push("<taco_matches>");
    for (const m of tacoMatches) {
      lines.push(`  <match score="${m.match_score.toFixed(2)}">`);
      lines.push(`    <taco_id>${m.taco_id}</taco_id>`);
      lines.push(`    <nome>${escapeXml(m.name_pt)}</nome>`);
      lines.push(`    <categoria>${m.category ? escapeXml(m.category) : "—"}</categoria>`);
      lines.push(`    <kcal>${m.kcal_per_100g}</kcal>`);
      lines.push(`    <proteina>${m.protein_g_per_100g}</proteina>`);
      lines.push(`    <gordura>${m.fat_g_per_100g}</gordura>`);
      lines.push(`    <carboidrato>${m.carbs_g_per_100g}</carboidrato>`);
      lines.push(`    <fibra>${m.fiber_g_per_100g ?? "—"}</fibra>`);
      lines.push(`    <sodio_mg>${m.sodium_mg_per_100g ?? "—"}</sodio_mg>`);
      lines.push("  </match>");
    }
    lines.push("</taco_matches>");
  } else {
    lines.push("<taco_matches>nenhum match encontrado (item provavelmente fora do catálogo TACO base — produto industrializado, preparação regional, ou ingrediente raro)</taco_matches>");
  }
  lines.push("");

  if (offSnapshot && offSnapshot.product_name) {
    lines.push("<openfoodfacts>");
    lines.push(`  <nome>${escapeXml(offSnapshot.product_name)}</nome>`);
    lines.push(`  <marca>${offSnapshot.brand ? escapeXml(offSnapshot.brand) : "—"}</marca>`);
    lines.push(`  <kcal>${offSnapshot.kcal_per_100g ?? "—"}</kcal>`);
    lines.push(`  <proteina>${offSnapshot.protein_g_per_100g ?? "—"}</proteina>`);
    lines.push(`  <gordura>${offSnapshot.fat_g_per_100g ?? "—"}</gordura>`);
    lines.push(`  <carboidrato>${offSnapshot.carbs_g_per_100g ?? "—"}</carboidrato>`);
    lines.push(`  <fibra>${offSnapshot.fiber_g_per_100g ?? "—"}</fibra>`);
    lines.push(`  <sodio_mg>${offSnapshot.sodium_mg_per_100g ?? "—"}</sodio_mg>`);
    lines.push("</openfoodfacts>");
  } else {
    lines.push("<openfoodfacts>nenhum (sem barcode ou produto não cadastrado)</openfoodfacts>");
  }
  lines.push("");

  lines.push(`<output_schema>
{
  "name_ok": boolean,
  "suggested_name": string | null,
  "macros_assessment": "consistent" | "minor_drift" | "major_drift" | "implausible",
  "suggested_macros": { "kcal": number, "protein_g": number, "fat_g": number, "carbs_g": number, "fiber_g": number | null, "sodium_mg": number | null } | null,
  "confidence": number,
  "reasoning": "string curta (≤280 chars)",
  "sources": [{ "name": "TACO" | "OFF" | "knowledge", "taco_id": string | null, "match_score": number | null }]
}
</output_schema>

Retorne SOMENTE o JSON, sem markdown, sem texto antes ou depois.`);

  return lines.join("\n");
}

function escapeXml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}
