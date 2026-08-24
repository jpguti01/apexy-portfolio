#!/usr/bin/env node
/**
 * Auditoria nutricional da food_library.
 *
 * Aplica gates de qualidade em todos os itens, divide em 3 grupos:
 *   1. AUTO-FIX deterministic   → corrige direto (e.g. sodium *1000 bug)
 *   2. NEEDS REVIEW (outliers)  → marca needs_review=true + audit_notes
 *   3. OK                       → mantém (default needs_review=false)
 *
 * Gates aplicados:
 *   - macros negativos
 *   - sum(P+L+C) > 105g/100g (impossível em alimento sólido normalizado)
 *   - calories < 0 ou > 900/100g (limite teórico = óleo puro = 900)
 *   - calories=0 com macros >5 (rótulo errado ou produto sem dado de energia)
 *   - calories vs Atwater (P*4+C*4+L*9) divergência > 35% + base > 80kcal
 *   - sodium > 5000mg/100g (impossível em alimento normal; sal puro = 38g/100g mas isso
 *     não é alimento — qualquer item com sodium > 5g/100g é suspeito)
 *   - sodium > 100000mg/100g → AUTO-FIX (divide por 1000; bug OFF g→mg)
 *
 * Atwater factors: P=4, C=4, L=9 (regra simplificada que ignora fibra/álcool — bom o
 * suficiente pra detectar erro grosseiro de 35%+, não tem como ser preciso assim).
 *
 * Uso: node scripts/audit-food-library.mjs [--dry-run]
 */

import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}
const DRY_RUN = process.argv.includes("--dry-run");

const supabase = createClient(url, key, { auth: { persistSession: false } });

console.log(`Mode: ${DRY_RUN ? "DRY RUN (no DB writes)" : "LIVE"}`);
console.log("Carregando food_library (paginated)...");

// Supabase REST default page = 1000. Paginate até pegar tudo.
const PAGE_SIZE = 1000;
const foods = [];
for (let page = 0; ; page++) {
  const from = page * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;
  const { data, error } = await supabase
    .from("food_library")
    .select("id, name, brand, ref_weight_g, protein_g, fat_g, carbs_g, fiber_g, sodium_mg, calories")
    .order("id")
    .range(from, to);
  if (error) {
    console.error("Erro carregando food_library:", error.message);
    process.exit(1);
  }
  foods.push(...data);
  process.stdout.write(`  page ${page}: +${data.length} (total ${foods.length})\n`);
  if (data.length < PAGE_SIZE) break;
}
console.log(`${foods.length} itens carregados.`);

// ---- Audit logic ----
function per100g(food, key) {
  const ref = Number(food.ref_weight_g) || 100;
  const v = Number(food[key]) || 0;
  return (v / ref) * 100;
}

const SODIUM_AUTOFIX_THRESHOLD = 100000; // > 100g sodium / 100g ⇒ certeza que é o bug
const SODIUM_FLAG_THRESHOLD = 5000;      // > 5g sodium / 100g ⇒ implausível pra alimento normal

/**
 * Itens legitimamente salgadíssimos (sal puro, shoyu, caldos, temperos).
 * Threshold de sodium é mais permissivo. Match por substring no nome (lowercase).
 */
const HIGH_SODIUM_LEGITIMATE_PATTERNS = [
  // Sal puro (~38g sodium/100g em peso, TACO confirma)
  { regex: /\b(sal grosso|sal refinado|sal marinho|sal rosa|sal dietético|^sal\b)/i, max: 50000 },
  // Shoyu / soy sauce (~5-7g sodium/100g)
  { regex: /\b(shoyu|soy sauce)\b/i, max: 9000 },
  // Caldos cubo (~22g sodium/100g concentrado)
  { regex: /\b(caldo (de )?(carne|galinha|legumes|frango|costela)|caldo cubo|tablete)\b/i, max: 30000 },
  // Temperos / sazon / extrato concentrado
  { regex: /\b(tempero|sazon|extrato de carne|knorr cubo)\b/i, max: 35000 },
  // Molhos extremamente salgados (worcestershire, peixe)
  { regex: /\b(worcestershire|fish sauce|nam pla|garum)\b/i, max: 9000 },
  // Bacalhau salgado cru (~13g sodium/100g, antes de dessalga)
  { regex: /\bbacalhau salgado\b/i, max: 15000 },
];

function legitimateMaxSodium(name) {
  for (const { regex, max } of HIGH_SODIUM_LEGITIMATE_PATTERNS) {
    if (regex.test(name)) return max;
  }
  return SODIUM_FLAG_THRESHOLD;
}
const CALORIE_MAX = 900;                 // limite teórico
const ATWATER_DIVERGENCE_PCT = 0.35;     // 35%
const ATWATER_MIN_BASE = 80;             // só checa divergência se kcal>=80 (evita ruído em low-cal)

function audit(food) {
  const flags = [];
  const fixes = {};

  const protein = per100g(food, "protein_g");
  const fat = per100g(food, "fat_g");
  const carbs = per100g(food, "carbs_g");
  const fiber = per100g(food, "fiber_g");
  const sodium = per100g(food, "sodium_mg");
  const calories = per100g(food, "calories");

  // ---- 1. Macros negativos
  if (protein < 0) flags.push({ code: "protein_negative", value: protein });
  if (fat < 0) flags.push({ code: "fat_negative", value: fat });
  if (carbs < 0) flags.push({ code: "carbs_negative", value: carbs });
  if (sodium < 0) flags.push({ code: "sodium_negative", value: sodium });

  // ---- 2. Soma de macros > 105g/100g
  const sum = protein + fat + carbs;
  if (sum > 105) flags.push({ code: "macros_sum_impossible", value: Math.round(sum) });

  // ---- 3. Calorias absurdas
  if (calories < 0) flags.push({ code: "calories_negative", value: calories });
  if (calories > CALORIE_MAX) flags.push({ code: "calories_too_high", value: Math.round(calories) });

  // ---- 4. Calories=0 com macros não-zero
  if (calories === 0 && (protein > 5 || fat > 2 || carbs > 5)) {
    const atwater = protein * 4 + fat * 9 + carbs * 4;
    if (atwater >= ATWATER_MIN_BASE) {
      // AUTO-FIX: recalcula calorias via Atwater
      const newCalories = Math.round((atwater * (Number(food.ref_weight_g) || 100)) / 100);
      fixes.calories = newCalories;
      flags.push({ code: "calories_zero_recalculated", from: 0, to: newCalories });
    }
  }

  // ---- 5. Atwater divergência
  if (calories >= ATWATER_MIN_BASE && !fixes.calories) {
    const atwater = protein * 4 + fat * 9 + carbs * 4;
    if (atwater >= ATWATER_MIN_BASE) {
      const div = Math.abs(calories - atwater) / atwater;
      if (div > ATWATER_DIVERGENCE_PCT) {
        flags.push({
          code: "atwater_divergent",
          stated: Math.round(calories),
          atwater: Math.round(atwater),
          divergence_pct: Math.round(div * 100),
        });
      }
    }
  }

  // ---- 6. Sodium absurdo: AUTO-FIX para > 100g/100g (bug OFF g→mg duplicado)
  if (sodium > SODIUM_AUTOFIX_THRESHOLD) {
    // Sodium atual está em mg; per100g já normaliza. Pra desfazer o bug, divide o
    // valor stored pelo ref_weight_g e por 1000, mas mantém em mg per ref_weight.
    // Mais simples: assumimos que o valor stored está em "millimg" (mg×1000) por
    // erro de conversão. Divide por 1000 → mg correto.
    const newSodium = Math.round(Number(food.sodium_mg) / 1000);
    fixes.sodium_mg = newSodium;
    flags.push({
      code: "sodium_autofixed_g_to_mg_bug",
      from: food.sodium_mg,
      to: newSodium,
    });
  } else {
    const legitMax = legitimateMaxSodium(food.name ?? "");
    if (sodium > legitMax) {
      // Implausível mesmo permitindo exceção legítima → flag manual
      flags.push({ code: "sodium_implausible", value: Math.round(sodium), legit_max: legitMax });
    }
  }

  // ---- 7. Fiber > carbs (suspeito mas não impossível, ex: psyllium puro)
  if (fiber > carbs && carbs > 0 && fiber > 30) {
    flags.push({ code: "fiber_higher_than_carbs", fiber, carbs });
  }

  return { flags, fixes };
}

// ---- Run audit ----
const buckets = {
  ok: [],
  autoFixed: [],
  needsReview: [],
};

for (const food of foods) {
  const { flags, fixes } = audit(food);

  if (flags.length === 0) {
    buckets.ok.push(food);
    continue;
  }

  // Quais flags são auto-corrigíveis (já temos fix)?
  const onlyAutoFixedFlags = flags.every((f) =>
    f.code === "calories_zero_recalculated" || f.code === "sodium_autofixed_g_to_mg_bug"
  );

  if (onlyAutoFixedFlags && Object.keys(fixes).length > 0) {
    buckets.autoFixed.push({ food, flags, fixes });
  } else {
    // Tem flag não-corrigível → quarentena, mas ainda aplica o fix se houver
    buckets.needsReview.push({ food, flags, fixes });
  }
}

console.log(`\n--- Audit Summary ---`);
console.log(`OK           : ${buckets.ok.length}`);
console.log(`Auto-fixed   : ${buckets.autoFixed.length}`);
console.log(`Needs review : ${buckets.needsReview.length}`);

// Detalhes dos top 10 needs_review por gravidade
console.log(`\n--- Top 20 needs_review (samples) ---`);
buckets.needsReview.slice(0, 20).forEach(({ food, flags }) => {
  const labels = flags.map((f) => f.code).join(", ");
  console.log(`  [${food.id.slice(0, 8)}] ${food.name.slice(0, 50)}${food.brand ? ` (${food.brand})` : ""} → ${labels}`);
});

// Distribuição por flag
const flagCounts = {};
for (const item of [...buckets.autoFixed, ...buckets.needsReview]) {
  for (const f of item.flags) flagCounts[f.code] = (flagCounts[f.code] ?? 0) + 1;
}
console.log(`\n--- Flag distribution ---`);
Object.entries(flagCounts)
  .sort((a, b) => b[1] - a[1])
  .forEach(([code, n]) => console.log(`  ${code.padEnd(36)} ${n}`));

if (DRY_RUN) {
  console.log(`\n[DRY RUN] No DB writes performed.`);
  process.exit(0);
}

// ---- Apply changes ----
console.log(`\nAplicando alterações...`);

// 1. Auto-fixed: aplica fixes + needs_review=false (já está false default)
let autoFixApplied = 0;
for (const { food, flags, fixes } of buckets.autoFixed) {
  const update = { ...fixes, audit_notes: { audited_at: new Date().toISOString(), flags } };
  const { error } = await supabase.from("food_library").update(update).eq("id", food.id);
  if (error) {
    console.error(`  fix error ${food.id}: ${error.message}`);
  } else {
    autoFixApplied++;
  }
  if (autoFixApplied % 50 === 0) process.stdout.write(`.`);
}
console.log(`\nAuto-fixed: ${autoFixApplied} OK`);

// 2. Needs review: aplica fixes (se houver) + marca needs_review=true
let reviewMarked = 0;
for (const { food, flags, fixes } of buckets.needsReview) {
  const update = {
    ...fixes,
    needs_review: true,
    audit_notes: { audited_at: new Date().toISOString(), flags },
  };
  const { error } = await supabase.from("food_library").update(update).eq("id", food.id);
  if (error) {
    console.error(`  review error ${food.id}: ${error.message}`);
  } else {
    reviewMarked++;
  }
  if (reviewMarked % 50 === 0) process.stdout.write(`.`);
}
console.log(`\nReview marked: ${reviewMarked} OK`);

console.log(`\n✓ Audit complete.`);
console.log(`  ${buckets.ok.length} items OK`);
console.log(`  ${autoFixApplied} auto-fixed (sodium bug, calories recalc)`);
console.log(`  ${reviewMarked} marked needs_review (escondidos do feed default)`);
