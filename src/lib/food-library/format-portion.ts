/**
 * Formata a "porção referência" de um item da food_library em texto humano.
 *
 * O schema guarda `ref_weight_g` sempre em gramas, mas itens líquidos (sucos,
 * refris, leites) precisam aparecer em ml/L. Também respeita `unit` quando ela
 * representa um container concreto (lata, garrafa, pacote, etc.) e mostra o
 * conteúdo real entre parênteses.
 *
 * Convenção do schema:
 *  - `ref_qty + unit` é a porção display (ex: "100 g", "1 garrafa", "30 g")
 *  - `ref_weight_g` é o peso real dessa porção em gramas (pra normalizar macros)
 */

type PortionFood = {
  name?: string | null;
  category?: string | null;
  unit?: string | null;
  ref_qty?: number | string | null;
  ref_weight_g?: number | string | null;
};

const CONTAINER_UNITS = new Set([
  "lata",
  "garrafa",
  "garrafinha",
  "pote",
  "potinho",
  "pacote",
  "pct",
  "caixa",
  "caixinha",
  "sachê",
  "sache",
  "barra",
  "embalagem",
  "tablete",
  "saquinho",
  "frasco",
  "envelope",
]);

const LIQUID_CATEGORY_HINTS = [
  "bebida",
  "suco",
  "refrigerante",
  "água",
  "agua",
  "leite",
  "iogurte líquido",
  "iogurte liquido",
  "isotônico",
  "isotonico",
  "energético",
  "energetico",
  "café",
  "cafe",
  "chá",
  "cha",
  "vinho",
  "cerveja",
  "destilad",
  "kombucha",
  "néctar",
  "nectar",
  "shake",
  "smoothie",
  "drink",
];

const LIQUID_NAME_HINTS = [
  "suco",
  "néctar",
  "nectar",
  "refrigerante",
  "refri",
  "leite líquido",
  "leite liquido",
  "iogurte líquido",
  "iogurte liquido",
  "isotônico",
  "isotonico",
  "energético",
  "energetico",
  "shot",
  "shake",
  "smoothie",
  "kombucha",
  "cerveja",
  "vinho",
  "vodka",
  "gin",
  "whisky",
  "rum",
  "cachaça",
  "cachaca",
  "chá pronto",
  "cha pronto",
];

const SOLID_CONTAINER_NAME_HINTS = [
  "atum",
  "sardinha",
  "milho",
  "ervilha",
  "seleta",
  "biscoito",
  "bolacha",
  "cookie",
  "barra",
  "snack",
  "salgadinho",
  "chocolate",
  "bombom",
  "doce",
];

function isLiquid(food: PortionFood): boolean {
  const cat = (food.category ?? "").toLowerCase();
  const name = (food.name ?? "").toLowerCase();
  const u = (food.unit ?? "").toLowerCase();

  if (SOLID_CONTAINER_NAME_HINTS.some((h) => name.includes(h))) return false;
  if (u === "garrafa" || u === "garrafinha") return true;
  if (LIQUID_CATEGORY_HINTS.some((h) => cat.includes(h))) return true;
  if (LIQUID_NAME_HINTS.some((h) => name.includes(h))) return true;
  if ((u === "caixinha" || u === "caixa") && /\b(leite|suco|n[eé]ctar|ach[oô])\b/.test(name)) {
    return true;
  }
  return false;
}

/**
 * Extrai peso/volume da embalagem do nome do produto (ex: "Nutella 350g",
 * "Suco Natural One 1L", "Suflair Pacote 50g"). Pega o ÚLTIMO match — geralmente
 * o peso da embalagem aparece depois da palavra "Pote/Caixa/Garrafa/Pacote".
 */
function extractPackageFromName(name: string): { grams: number; liquid: boolean } | null {
  if (!name) return null;
  const re = /\b(\d+(?:[.,]\d+)?)\s*(kg|g|l|ml)\b/gi;
  const matches = Array.from(name.matchAll(re));
  if (matches.length === 0) return null;
  const last = matches[matches.length - 1];
  const v = parseFloat(last[1].replace(",", "."));
  const unit = last[2].toLowerCase();
  if (!Number.isFinite(v) || v <= 0) return null;

  let grams: number;
  let liquid = false;
  if (unit === "kg") grams = v * 1000;
  else if (unit === "l") { grams = v * 1000; liquid = true; }
  else if (unit === "ml") { grams = v; liquid = true; }
  else grams = v;

  if (grams < 50 || grams > 5000) return null;
  return { grams, liquid };
}

/** Formata gramas como "350 ml", "1 L", "200 g", "1,5 kg". */
function formatWeight(grams: number, liquid: boolean): string {
  if (!Number.isFinite(grams) || grams <= 0) return liquid ? "0 ml" : "0 g";
  const stripZeros = (n: number, digits = 2) =>
    n.toFixed(digits).replace(/\.?0+$/, "").replace(".", ",");

  if (liquid) {
    if (grams >= 1000) {
      const liters = grams / 1000;
      return `${Number.isInteger(liters) ? liters.toString() : stripZeros(liters)} L`;
    }
    return `${Math.round(grams)} ml`;
  }
  if (grams >= 1000) {
    const kg = grams / 1000;
    return `${Number.isInteger(kg) ? kg.toString() : stripZeros(kg)} kg`;
  }
  return `${Math.round(grams)} g`;
}

/**
 * Formata "ref_qty + unit + ref_weight_g" como texto humano.
 *
 * Exemplos:
 *  - garrafa 1L de suco            → "1 garrafa (1 L)"
 *  - lata 350ml de refri           → "1 lata (350 ml)"
 *  - pacote 200g de biscoito       → "1 pacote (200 g)"
 *  - 100g (default OFF) sólido     → "100 g"
 *  - 100g (default OFF) líquido    → "100 ml"
 *  - 30g de whey                   → "30 g"
 */
export function formatPortionRef(food: PortionFood): string {
  const qty = Number(food.ref_qty) || 0;
  const refG = Number(food.ref_weight_g) || 0;
  const unit = (food.unit ?? "").toLowerCase().trim();
  let liquid = isLiquid(food);

  // Item placeholder (default OFF: ref_qty=100, unit='g', ref_weight_g=100):
  // tenta extrair peso/volume real do nome do produto.
  const isPlaceholder = qty === 100 && refG === 100 && (unit === "g" || unit === "");
  if (isPlaceholder) {
    const fromName = extractPackageFromName(food.name ?? "");
    if (fromName) {
      if (fromName.liquid) liquid = true;
      return formatWeight(fromName.grams, liquid);
    }
  }

  // Container concreto: "1 garrafa (1 L)"
  if (CONTAINER_UNITS.has(unit) && qty > 0 && refG > 0) {
    const totalG = refG * qty;
    return `${qty} ${unit} (${formatWeight(totalG, liquid)})`;
  }

  if (refG <= 0 && qty <= 0) return liquid ? "100 ml" : "100 g";

  const totalG = refG > 0 ? refG : qty;
  return formatWeight(totalG, liquid);
}
