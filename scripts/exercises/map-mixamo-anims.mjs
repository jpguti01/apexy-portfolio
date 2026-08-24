// Heurística pra mapear cada exercise_library row pra um mixamo_animation_id
// + render_status. Roda via Node, atualiza DB direto.
//
// Categorias de render_status:
//   'mixamo_ready'   — anim Mixamo standard cobre direto (squat, bench press, deadlift)
//   'mixamo_shared' — usa anim Mixamo de variação próxima (decline bench usa bench press)
//   'needs_custom'  — não tem anim Mixamo equivalente (equipamento exótico, isométrico, mobility)
//   'low_priority'  — variação rara, deixar pro long tail
//   'pending'       — não mapeado ainda
//
// Mixamo anim IDs seguem convenção snake_case que matche nome do .fbx baixado.
// Lista based em https://www.mixamo.com com filtro "fitness".

import fs from "node:fs";
import { createClient } from "@supabase/supabase-js";

const env = Object.fromEntries(
  fs.readFileSync(".env.local", "utf8")
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith("#"))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i), l.slice(i + 1).replace(/^"(.*)"$/, "$1")];
    }),
);

const supabase = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
});

const DRY_RUN = process.argv.includes("--dry-run");

// Mixamo fitness anim catalog (curated, ~40 unique anims)
// Each anim_id maps to a Mixamo search query. The actual FBX file will be:
//   assets/mixamo/<anim_id>.fbx
// Naming: snake_case, prefix com equipment + movement quando relevante.
const _MIXAMO_ANIMS = {
  squat: { name: "Squat", category: "compound", priority: 1 },
  bench_press: { name: "Bench Press", category: "compound", priority: 1 },
  deadlift: { name: "Deadlift", category: "compound", priority: 1 },
  overhead_press: { name: "Overhead Press", category: "compound", priority: 1 },
  bent_over_row: { name: "Bent Over Row", category: "compound", priority: 1 },
  pull_up: { name: "Pull Up", category: "bodyweight", priority: 1 },
  push_up: { name: "Push Up", category: "bodyweight", priority: 1 },
  dip: { name: "Dip", category: "bodyweight", priority: 2 },
  bicep_curl: { name: "Bicep Curl", category: "isolation", priority: 1 },
  hammer_curl: { name: "Hammer Curl", category: "isolation", priority: 2 },
  tricep_extension: { name: "Tricep Extension", category: "isolation", priority: 1 },
  lateral_raise: { name: "Lateral Raise", category: "isolation", priority: 1 },
  front_raise: { name: "Front Raise", category: "isolation", priority: 2 },
  shrug: { name: "Shrug", category: "isolation", priority: 2 },
  face_pull: { name: "Face Pull", category: "isolation", priority: 2 },
  lunge: { name: "Lunge", category: "compound", priority: 1 },
  step_up: { name: "Step Up", category: "compound", priority: 2 },
  hip_thrust: { name: "Hip Thrust", category: "compound", priority: 1 },
  glute_bridge: { name: "Glute Bridge", category: "compound", priority: 1 },
  romanian_deadlift: { name: "Romanian Deadlift", category: "compound", priority: 1 },
  good_morning: { name: "Good Morning", category: "compound", priority: 2 },
  leg_press: { name: "Leg Press", category: "compound", priority: 1 },
  leg_extension: { name: "Leg Extension", category: "isolation", priority: 1 },
  leg_curl: { name: "Leg Curl", category: "isolation", priority: 1 },
  calf_raise: { name: "Calf Raise", category: "isolation", priority: 1 },
  crunch: { name: "Crunch", category: "core", priority: 1 },
  leg_raise: { name: "Leg Raise", category: "core", priority: 1 },
  russian_twist: { name: "Russian Twist", category: "core", priority: 2 },
  plank: { name: "Plank", category: "core", priority: 1 },
  side_plank: { name: "Side Plank", category: "core", priority: 2 },
  mountain_climber: { name: "Mountain Climber", category: "cardio", priority: 1 },
  burpee: { name: "Burpee", category: "cardio", priority: 1 },
  jumping_jack: { name: "Jumping Jack", category: "cardio", priority: 1 },
  jump_squat: { name: "Jump Squat", category: "plyo", priority: 2 },
  box_jump: { name: "Box Jump", category: "plyo", priority: 2 },
  kettlebell_swing: { name: "Kettlebell Swing", category: "compound", priority: 1 },
  goblet_squat: { name: "Goblet Squat", category: "compound", priority: 2 },
  farmers_walk: { name: "Farmers Walk", category: "carry", priority: 2 },
  bear_crawl: { name: "Bear Crawl", category: "carry", priority: 2 },
  thruster: { name: "Thruster", category: "compound", priority: 2 },
  clean_and_press: { name: "Clean and Press", category: "olympic", priority: 3 },
  snatch: { name: "Snatch", category: "olympic", priority: 3 },
  turkish_getup: { name: "Turkish Get Up", category: "compound", priority: 3 },
  cable_row: { name: "Cable Row", category: "compound", priority: 2 },
  lat_pulldown: { name: "Lat Pulldown", category: "compound", priority: 2 },
  pec_fly: { name: "Pec Fly", category: "isolation", priority: 2 },
  reverse_fly: { name: "Reverse Fly", category: "isolation", priority: 2 },
  cable_crossover: { name: "Cable Crossover", category: "isolation", priority: 2 },
  cable_pushdown: { name: "Cable Pushdown", category: "isolation", priority: 2 },
  cable_curl: { name: "Cable Curl", category: "isolation", priority: 2 },
};

// Mapeamento por nome PT-BR → mixamo_animation_id (regex/keyword)
// Ordem importa: o primeiro match vence.
const NAME_PATTERNS = [
  // Powerlifting big three
  { re: /^supino .* (com barra|barra)/i, anim: "bench_press" },
  { re: /supino|bench press/i, anim: "bench_press" },
  { re: /agachamento (livre|frontal|com barra|smith|hack)/i, anim: "squat" },
  { re: /agachamento búlgaro|bulgarian|bulgaro/i, anim: "lunge" },
  { re: /agachamento|squat/i, anim: "squat" },
  { re: /terra (convencional|romeno|sumô|sumo)/i, anim: "deadlift" },
  { re: /terra|deadlift/i, anim: "deadlift" },
  { re: /stiff|RDL/i, anim: "romanian_deadlift" },
  { re: /good morning/i, anim: "good_morning" },

  // Shoulders
  { re: /desenvolvimento (militar|com barra)/i, anim: "overhead_press" },
  { re: /desenvolvimento|arnold|shoulder press/i, anim: "overhead_press" },
  { re: /elevação lateral|lateral raise/i, anim: "lateral_raise" },
  { re: /elevação frontal|front raise/i, anim: "front_raise" },
  { re: /encolhimento|shrug/i, anim: "shrug" },
  { re: /face pull/i, anim: "face_pull" },
  { re: /remada alta|upright row/i, anim: "overhead_press" },
  { re: /crucifixo invertido|reverse fly|rear delt/i, anim: "reverse_fly" },

  // Back
  { re: /remada curvada|bent.over row|barbell row/i, anim: "bent_over_row" },
  { re: /remada (baixa|na polia|cavalinho|t.bar)/i, anim: "cable_row" },
  { re: /remada (com halteres|unilateral)/i, anim: "bent_over_row" },
  { re: /remada/i, anim: "bent_over_row" },
  { re: /barra fixa|pull.?up/i, anim: "pull_up" },
  { re: /puxada|pull.?down|lat pulldown/i, anim: "lat_pulldown" },
  { re: /pull.?around/i, anim: "cable_row" },
  { re: /pullover/i, anim: "lat_pulldown" },

  // Chest
  { re: /crucifixo (reto|inclinado|declinado|halteres)/i, anim: "pec_fly" },
  { re: /voador|pec deck/i, anim: "pec_fly" },
  { re: /crossover/i, anim: "cable_crossover" },
  { re: /flexão (de braço|diamante|fechada|inclinada)|push.?up/i, anim: "push_up" },
  { re: /mergulho|dip/i, anim: "dip" },

  // Arms
  { re: /rosca martelo|hammer/i, anim: "hammer_curl" },
  { re: /rosca direta|rosca (com barra|halteres|na polia|scott|concentrada|alternada|inversa|reversa|spider|21|zottman)/i, anim: "bicep_curl" },
  { re: /rosca (punho|wrist)/i, anim: "bicep_curl" },
  { re: /rosca/i, anim: "bicep_curl" },
  { re: /tríceps (testa|francês|frances)/i, anim: "tricep_extension" },
  { re: /tríceps (corda|barra|pulley|polia|na polia|pushdown)/i, anim: "cable_pushdown" },
  { re: /tríceps (coice|kickback|overhead|JM)/i, anim: "tricep_extension" },
  { re: /tríceps|triceps|skull crusher/i, anim: "tricep_extension" },

  // Legs
  { re: /afundo|lunge|cossack/i, anim: "lunge" },
  { re: /step.?up/i, anim: "step_up" },
  { re: /leg press/i, anim: "leg_press" },
  { re: /cadeira extensora|extensora|leg extension/i, anim: "leg_extension" },
  { re: /(cadeira|mesa) flexora|leg curl|nordic/i, anim: "leg_curl" },
  { re: /adutora|adductor/i, anim: "leg_extension" },
  { re: /abdutora|abductor/i, anim: "leg_extension" },
  { re: /hack squat/i, anim: "squat" },
  { re: /goblet/i, anim: "goblet_squat" },
  { re: /sissy/i, anim: "squat" },
  { re: /pistol/i, anim: "squat" },
  { re: /panturrilha|calf raise/i, anim: "calf_raise" },

  // Glutes
  { re: /hip thrust/i, anim: "hip_thrust" },
  { re: /elevação pélvica|glute bridge|ponte/i, anim: "glute_bridge" },
  { re: /kickback|donkey/i, anim: "tricep_extension" },
  { re: /clamshell|lateral band/i, anim: "glute_bridge" },

  // Core
  { re: /prancha lateral|side plank/i, anim: "side_plank" },
  { re: /prancha|plank/i, anim: "plank" },
  { re: /abdominal infra|leg raise|elevação de pernas/i, anim: "leg_raise" },
  { re: /abdominal supra|crunch|sit.?up/i, anim: "crunch" },
  { re: /abdominal oblíquo|russian twist|bicicleta/i, anim: "russian_twist" },
  { re: /v.?up|hollow|jackknife/i, anim: "crunch" },
  { re: /lenhador|wood chop|chop/i, anim: "russian_twist" },
  { re: /roda abdominal|ab roller|ab wheel/i, anim: "plank" },
  { re: /pallof|anti.?rotation/i, anim: "russian_twist" },
  { re: /dead bug|bird.?dog/i, anim: "plank" },
  { re: /mountain climber/i, anim: "mountain_climber" },

  // Functional / Cardio / Plyo
  { re: /burpee/i, anim: "burpee" },
  { re: /jumping jack/i, anim: "jumping_jack" },
  { re: /box jump|salto na caixa/i, anim: "box_jump" },
  { re: /jump squat|salto agachado/i, anim: "jump_squat" },
  { re: /kettlebell swing|kb swing|swing/i, anim: "kettlebell_swing" },
  { re: /farmer|carry/i, anim: "farmers_walk" },
  { re: /bear crawl/i, anim: "bear_crawl" },
  { re: /thruster/i, anim: "thruster" },
  { re: /clean and (jerk|press)|clean/i, anim: "clean_and_press" },
  { re: /snatch/i, anim: "snatch" },
  { re: /turkish/i, anim: "turkish_getup" },

  // Misc
  { re: /battle rope/i, anim: "kettlebell_swing" }, // similar arm motion
  { re: /sled/i, anim: "farmers_walk" },
  { re: /wall ball/i, anim: "squat" },
  { re: /slam ball/i, anim: "kettlebell_swing" },
];

// Status decision rules per category
function decideRenderStatus(animId, exerciseName) {
  if (!animId) return "needs_custom";

  // If it's a primary basic in our list, mixamo_ready
  // If it's a variation requiring same anim, mixamo_shared
  // If it's mobility/stretching/balance, needs_custom (Mixamo doesn't have these)
  const lower = exerciseName.toLowerCase();
  if (lower.includes("isomé") || lower.includes("isometr")) return "mixamo_shared";
  if (lower.includes("mobility") || lower.includes("stretch") || lower.includes("alongamento")) return "needs_custom";
  if (lower.includes("smith") || lower.includes("landmine") || lower.includes("swiss")) return "mixamo_shared";
  if (lower.includes("trx") || lower.includes("anel") || lower.includes("parallettes")) return "needs_custom";
  if (lower.includes("yoga") || lower.includes("pose")) return "needs_custom";

  // Default: assume Mixamo direct covers it
  return "mixamo_ready";
}

function findMapping(name) {
  for (const p of NAME_PATTERNS) {
    if (p.re.test(name)) return p.anim;
  }
  return null;
}

async function fetchAll() {
  const all = [];
  for (let from = 0; from < 1000; from += 500) {
    const { data } = await supabase
      .from("exercise_library")
      .select("id, name, slug, muscle_group, equipment, mixamo_animation_id, render_status")
      .is("doctor_id", null)
      .range(from, from + 499);
    if (!data || data.length === 0) break;
    all.push(...data);
    if (data.length < 500) break;
  }
  return all;
}

const rows = await fetchAll();
console.log(`Fetched ${rows.length} exercises`);

const summary = {
  mixamo_ready: 0,
  mixamo_shared: 0,
  needs_custom: 0,
  by_anim: {},
  unmapped: [],
};

const updates = [];

for (const row of rows) {
  if (row.mixamo_animation_id && row.render_status !== "pending") continue; // skip if already mapped

  const animId = findMapping(row.name);
  const status = decideRenderStatus(animId, row.name);

  summary[status] = (summary[status] || 0) + 1;
  if (animId) summary.by_anim[animId] = (summary.by_anim[animId] || 0) + 1;
  else summary.unmapped.push({ slug: row.slug, name: row.name });

  updates.push({ id: row.id, mixamo_animation_id: animId, render_status: status });
}

console.log("\n=== Coverage summary ===");
console.log("mixamo_ready  :", summary.mixamo_ready);
console.log("mixamo_shared :", summary.mixamo_shared);
console.log("needs_custom  :", summary.needs_custom);
console.log("\n=== Top anims by usage ===");
const sortedAnims = Object.entries(summary.by_anim).sort((a, b) => b[1] - a[1]);
sortedAnims.slice(0, 15).forEach(([k, v]) => console.log(`  ${k}: ${v}`));
console.log("\n=== First 10 unmapped ===");
summary.unmapped.slice(0, 10).forEach((x) => console.log(`  ${x.slug} — ${x.name}`));

if (DRY_RUN) {
  console.log("\n[dry-run] not applying updates");
  process.exit(0);
}

// Bulk update via individual statements (Postgres has no real UPSERT for partial cols)
let okCount = 0;
for (const u of updates) {
  const { error } = await supabase
    .from("exercise_library")
    .update({ mixamo_animation_id: u.mixamo_animation_id, animation_status: u.render_status })
    .eq("id", u.id);
  if (error) {
    console.error("err for", u.id, error.message);
  } else {
    okCount++;
  }
}
console.log(`\n[done] applied ${okCount} updates`);

// Write report
fs.writeFileSync("tmp-mixamo-mapping-report.json", JSON.stringify({ summary, updates: updates.length }, null, 2));
console.log("Report → tmp-mixamo-mapping-report.json");
