// Matches PT-BR exercise_library rows to free-exercise-db EN dataset
// and uploads matched start/end-pose JPG images to Supabase Storage,
// then updates thumbnail_url + preview_url in DB.
//
// Usage: node scripts/match-and-upload-exercise-images.mjs [--dry-run] [--limit N]
//
// Idempotent: skips rows that already have thumbnail_url set.
import fs from "node:fs";
import path from "node:path";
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

const url = env.NEXT_PUBLIC_SUPABASE_URL;
const key = env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) { console.error("Missing env"); process.exit(1); }

const supabase = createClient(url, key, { auth: { persistSession: false } });

const args = process.argv.slice(2);
const DRY_RUN = args.includes("--dry-run");
const limitIdx = args.indexOf("--limit");
const LIMIT = limitIdx >= 0 ? parseInt(args[limitIdx + 1], 10) : Infinity;
const FORCE = args.includes("--force");

const DATASET_ROOT = "C:/Users/gutie/AppData/Local/Temp/free-exercise-db";
const exercisesDb = JSON.parse(fs.readFileSync(path.join(DATASET_ROOT, "dist/exercises.json"), "utf8"));

// PT-BR muscle_group → EN primaryMuscles (multiple values, OR match)
const MUSCLE_MAP = {
  peito: ["chest"],
  costas: ["lats", "middle back", "lower back"],
  ombro: ["shoulders"],
  biceps: ["biceps"],
  triceps: ["triceps"],
  quadriceps: ["quadriceps"],
  posterior: ["hamstrings"],
  gluteo: ["glutes"],
  panturrilha: ["calves"],
  abdomen: ["abdominals"],
  funcional: ["abdominals", "quadriceps", "glutes", "chest", "shoulders", "lats", "middle back"], // wide
  mobilidade: ["hamstrings", "abdominals", "quadriceps", "glutes", "lower back", "lats"], // wide for stretches
  antebraco: ["forearms"],
  trapezio: ["traps"],
  cardio: [], // cardio category — match by category
  estabilidade: ["abdominals"],
};

// PT-BR equipment → EN equipment
const EQUIPMENT_MAP = {
  "halteres": ["dumbbell"],
  "barra": ["barbell", "e-z curl bar"],
  "polia": ["cable"],
  "máquina": ["machine"],
  "maquina": ["machine"],
  "peso corporal": ["body only"],
  "peso-corporal": ["body only"],
  "kettlebell": ["kettlebells"],
  "banda": ["bands"],
  "elástico": ["bands"],
  "elastico": ["bands"],
  "fitas": ["bands"],
  "smith": ["machine", "barbell"],
  "hack-machine": ["machine"],
  "anilha": ["other"],
  "trap-bar": ["barbell"],
  "landmine": ["barbell"],
  "swiss-ball": ["exercise ball"],
  "swiss-bar": ["barbell"],
  "slider": ["other"],
  "sled": ["other"],
  "battle-rope": ["other"],
  "slam-ball": ["medicine ball"],
  "medicine-ball": ["medicine ball"],
  "foam-roller": ["foam roll"],
  "esteira": ["other"],
  "bike": ["other"],
  "ergometro": ["other"],
  "ergometro-remo": ["other"],
  "salto-caixa": ["body only"],
  "parallettes": ["body only"],
  "TRX": ["body only"],
  "trx": ["body only"],
  "banco": ["other", "barbell", "dumbbell"],
  "banco-declinado": ["other"],
  "GHD": ["other"],
  "ghd": ["other"],
  "leg-press": ["machine"],
  "leg_press": ["machine"],
  "corda": ["other"],
  "agility-ladder": ["body only"],
  "cone": ["body only"],
};

// PT category → free-exercise-db category (for cardio specifically)
const CATEGORY_MAP = {
  cardio: ["cardio", "plyometrics"],
  mobilidade: ["stretching"],
  funcional: ["strength", "olympic weightlifting", "powerlifting", "strongman", "plyometrics"],
  estabilidade: ["strength"],
};

const STOPWORDS = new Set([
  "com","para","de","da","do","na","no","em","a","o","e","sem","sob","pelo","pela",
  "the","a","an","of","to","for","with","and","or","on","at","in","up","down",
  "and","exercise","exercise","exercício","exercicio","exercício","exercises"
]);

// PT→EN synonym normalization. Applied before tokenizing.
const SYNONYM_MAP = {
  // Movements
  "supino": "bench press",
  "agachamento": "squat",
  "agachamento livre": "squat",
  "agachamento frontal": "front squat",
  "agachamento bulgaro": "bulgarian split squat",
  "agachamento búlgaro": "bulgarian split squat",
  "afundo": "lunge",
  "passada": "lunge",
  "stiff": "romanian deadlift",
  "remada": "row",
  "remada curvada": "bent over row",
  "remada baixa": "seated row",
  "remada cavalinho": "t-bar row",
  "terra": "deadlift",
  "levantamento terra": "deadlift",
  "levantamento terra romeno": "romanian deadlift",
  "levantamento terra sumo": "sumo deadlift",
  "levantamento terra sumô": "sumo deadlift",
  "rosca": "curl",
  "rosca direta": "biceps curl",
  "rosca martelo": "hammer curl",
  "rosca scott": "preacher curl",
  "rosca concentrada": "concentration curl",
  "rosca alternada": "alternating curl",
  "rosca inversa": "reverse curl",
  "rosca reversa": "reverse curl",
  "rosca punho": "wrist curl",
  "rosca pronada": "reverse curl",
  "tríceps": "triceps",
  "triceps": "triceps",
  "tríceps testa": "skull crusher",
  "tríceps francês": "french press",
  "tríceps corda": "rope pushdown",
  "tríceps coice": "kickback",
  "tríceps pulley": "triceps pushdown",
  "tríceps polia": "triceps pushdown",
  "mergulho": "dip",
  "mergulho paralela": "dip",
  "mergulho paralelas": "dip",
  "paralelas": "parallel bars",
  "barra fixa": "pull up",
  "puxada": "pull down",
  "puxada alta": "lat pull down",
  "pulldown": "pull down",
  "pull down": "pull down",
  "pull up": "pull up",
  "pull-up": "pull up",
  "elevação": "raise",
  "elevacao": "raise",
  "elevação lateral": "lateral raise",
  "elevação frontal": "front raise",
  "elevação pélvica": "glute bridge",
  "encolhimento": "shrug",
  "desenvolvimento": "shoulder press",
  "desenvolvimento militar": "military press",
  "desenvolvimento arnold": "arnold press",
  "crucifixo": "fly",
  "crucifixo invertido": "rear delt fly",
  "voador": "pec deck fly",
  "voador peck deck": "pec deck",
  "peck deck": "pec deck",
  "crossover": "cable crossover",
  "pullover": "pullover",
  "abdominal supra": "crunch",
  "abdominal infra": "leg raise",
  "abdominal oblíquo": "oblique crunch",
  "abdominal obliquo": "oblique crunch",
  "abdominal": "crunch",
  "prancha": "plank",
  "prancha lateral": "side plank",
  "prancha frontal": "plank",
  "roda abdominal": "ab roller",
  "lenhador": "wood chopper",
  "extensora": "leg extension",
  "cadeira extensora": "leg extension",
  "flexora": "leg curl",
  "cadeira flexora": "seated leg curl",
  "mesa flexora": "lying leg curl",
  "adutora": "hip adductor",
  "abdutora": "hip abductor",
  "panturrilha": "calf raise",
  "panturrilha em pé": "standing calf raise",
  "panturrilha em pe": "standing calf raise",
  "panturrilha sentada": "seated calf raise",
  "leg press": "leg press",
  "hack squat": "hack squat",
  "hack": "hack squat",
  "goblet squat": "goblet squat",
  "sissy squat": "sissy squat",
  "good morning": "good morning",
  "hip thrust": "hip thrust",
  "kickback": "kickback",
  "face pull": "face pull",
  "burpee": "burpee",
  "mountain climber": "mountain climber",
  "wall ball": "wall ball shot",
  "kettlebell swing": "kettlebell swing",
  "box jump": "box jump",
  "farmer": "farmers walk",
  "farmers walk": "farmers walk",
  "battle rope": "battle rope",
  "thruster": "thruster",
  "snatch": "snatch",
  "clean": "clean",
  "power clean": "power clean",
  "turkish": "turkish get up",
  "dumbbell snatch": "dumbbell snatch",
  "renegade row": "renegade row",
  "toes to bar": "toes to bar",
  "pistol": "pistol squat",
  "muscle up": "muscle up",
  "muscle-up": "muscle up",
  "step up": "step up",
  "step-up": "step up",
  // Equipment terms
  "halter": "dumbbell",
  "halteres": "dumbbells",
  "barra": "barbell",
  "polia": "cable",
  "máquina": "machine",
  "maquina": "machine",
  "peso corporal": "bodyweight",
  "peso-corporal": "bodyweight",
  "smith": "smith machine",
  "trap bar": "trap bar",
  "landmine": "landmine",
  "kettlebell": "kettlebell",
  "banda": "band",
  "banda elástica": "resistance band",
  "banda elastica": "resistance band",
  "elástico": "resistance band",
  "elastico": "resistance band",
  "swiss ball": "exercise ball",
  "bola suiça": "exercise ball",
  // Anchors/positions
  "inclinado": "incline",
  "declinado": "decline",
  "reto": "flat",
  "alto": "high",
  "baixo": "low",
  "unilateral": "one arm",
  "bilateral": "",
  "sentado": "seated",
  "em pé": "standing",
  "em pe": "standing",
  "sentada": "seated",
  "deitado": "lying",
  "pegada fechada": "close grip",
  "pegada aberta": "wide grip",
  "pegada pronada": "overhand grip",
  "pegada supinada": "underhand grip",
  "pegada neutra": "neutral grip",
};

// Replace PT phrases with EN equivalents before tokenizing. Longest phrases first.
const SYNONYM_KEYS_SORTED = Object.keys(SYNONYM_MAP).sort((a, b) => b.length - a.length);

function applySynonyms(s) {
  let out = ` ${s} `;
  for (const key of SYNONYM_KEYS_SORTED) {
    const re = new RegExp(`\\b${key.replace(/[-\/\\^$*+?.()|[\]{}]/g, "\\$&")}\\b`, "gi");
    out = out.replace(re, ` ${SYNONYM_MAP[key]} `);
  }
  return out.trim();
}

const NAME_NORMALIZE = (s) => s
  .toLowerCase()
  .normalize("NFD").replace(/[̀-ͯ]/g, "") // strip accents
  .replace(/[^\p{L}\p{N}]+/gu, " ")
  .replace(/\s+/g, " ")
  .trim();

const TOKENIZE = (s) => NAME_NORMALIZE(applySynonyms(s)).split(" ").filter((w) => w.length > 1 && !STOPWORDS.has(w));

function scoreMatch(targetTokens, candidateTokens) {
  if (targetTokens.length === 0 || candidateTokens.length === 0) return 0;
  const tSet = new Set(targetTokens);
  const cSet = new Set(candidateTokens);
  let overlap = 0;
  for (const t of tSet) if (cSet.has(t)) overlap++;
  // Jaccard: intersection / union
  const union = new Set([...tSet, ...cSet]).size;
  return overlap / union;
}

function findBestMatch(row, dataset) {
  const muscleAliases = MUSCLE_MAP[row.muscle_group] || [];
  const equipAliases = EQUIPMENT_MAP[row.equipment] || [];
  const categoryAliases = CATEGORY_MAP[row.muscle_group] || [];

  // Build candidate list: match by equipment OR muscle (loose) — narrow but not too strict
  let candidates = dataset.filter((e) => {
    if (!e || !e.name || !e.images || e.images.length < 2) return false;
    const eqMatch = equipAliases.length === 0 || equipAliases.includes(e.equipment);
    const muscleMatch = muscleAliases.length === 0 || e.primaryMuscles?.some((m) => muscleAliases.includes(m));
    const categoryMatch = categoryAliases.length === 0 || categoryAliases.includes(e.category);
    // Require muscle OR category, AND equipment (when known)
    return (muscleMatch || categoryMatch) && eqMatch;
  });

  if (candidates.length === 0) {
    // Fallback: just muscle or category match without equipment filter
    candidates = dataset.filter((e) => {
      if (!e || !e.name || !e.images || e.images.length < 2) return false;
      const muscleMatch = muscleAliases.length === 0 || e.primaryMuscles?.some((m) => muscleAliases.includes(m));
      const categoryMatch = categoryAliases.length === 0 || categoryAliases.includes(e.category);
      return muscleMatch || categoryMatch;
    });
  }

  if (candidates.length === 0) return null;

  // Build target tokens: PT name + EN search_aliases combined
  const targetText = [row.name, ...(row.search_aliases || [])].join(" ");
  const targetTokens = TOKENIZE(targetText);

  let best = null;
  let bestScore = 0;
  for (const c of candidates) {
    const cTokens = TOKENIZE(c.name);
    const s = scoreMatch(targetTokens, cTokens);
    if (s > bestScore) {
      bestScore = s;
      best = c;
    }
  }
  return { match: best, score: bestScore, candidates: candidates.length };
}

const MATCH_THRESHOLD = 0.30; // Jaccard — tighter to avoid bad low-confidence matches

async function fetchExercises() {
  const all = [];
  for (let from = 0; from < 1000; from += 500) {
    const { data, error } = await supabase
      .from("exercise_library")
      .select("id, name, slug, muscle_group, equipment, search_aliases, thumbnail_url, preview_url, doctor_id")
      .is("doctor_id", null)
      .range(from, from + 499);
    if (error) { console.error("fetch err:", error); process.exit(2); }
    if (!data || data.length === 0) break;
    all.push(...data);
    if (data.length < 500) break;
  }
  return all;
}

async function uploadImage(localPath, remotePath) {
  const buf = fs.readFileSync(localPath);
  const { error } = await supabase.storage
    .from("exercise-assets")
    .upload(remotePath, buf, { contentType: "image/jpeg", upsert: true });
  if (error) throw error;
  const { data } = supabase.storage.from("exercise-assets").getPublicUrl(remotePath);
  return data.publicUrl;
}

const summary = { processed: 0, matched: 0, skipped: 0, uploaded: 0, updated: 0, errors: 0, byScoreBucket: { low: 0, mid: 0, hi: 0 } };
const matchReport = [];

const exercises = await fetchExercises();
console.log(`[fetch] ${exercises.length} exercises from DB`);

for (const row of exercises) {
  if (summary.processed >= LIMIT) break;
  summary.processed++;

  if (row.thumbnail_url && !FORCE) {
    summary.skipped++;
    continue;
  }

  const m = findBestMatch(row, exercisesDb);
  if (!m || !m.match || m.score < MATCH_THRESHOLD) {
    matchReport.push({ slug: row.slug, name: row.name, match: null, score: m?.score ?? 0 });
    continue;
  }

  if (m.score < 0.35) summary.byScoreBucket.low++;
  else if (m.score < 0.6) summary.byScoreBucket.mid++;
  else summary.byScoreBucket.hi++;

  summary.matched++;
  matchReport.push({ slug: row.slug, name: row.name, match: m.match.name, score: m.score.toFixed(2) });

  if (DRY_RUN) continue;

  // Upload 0.jpg + 1.jpg
  try {
    const img0Local = path.join(DATASET_ROOT, "exercises", m.match.images[0]);
    const img1Local = path.join(DATASET_ROOT, "exercises", m.match.images[1]);
    if (!fs.existsSync(img0Local) || !fs.existsSync(img1Local)) {
      console.log(`[skip-noimg] ${row.slug}`);
      continue;
    }
    const remote0 = `seed/${row.slug}/0.jpg`;
    const remote1 = `seed/${row.slug}/1.jpg`;
    const url0 = await uploadImage(img0Local, remote0);
    const url1 = await uploadImage(img1Local, remote1);
    summary.uploaded += 2;

    const { error } = await supabase
      .from("exercise_library")
      .update({
        thumbnail_url: url0,
        preview_url: url1,
        image_start_url: url0,
        image_end_url: url1,
        media_source: "free_exercise_db",
        media_review_status: "needs_review",
        media_review_notes: "Imported human reference image. Replace with exact avatar media before showing as official demo.",
      })
      .eq("id", row.id);
    if (error) throw error;
    summary.updated++;
    if (summary.updated % 25 === 0) console.log(`[progress] ${summary.updated} updated...`);
  } catch (e) {
    summary.errors++;
    console.error(`[err] ${row.slug}:`, e.message);
  }
}

console.log("\n=== Summary ===");
console.log(JSON.stringify(summary, null, 2));

const reportPath = "tmp-exercise-match-report.json";
fs.writeFileSync(reportPath, JSON.stringify(matchReport, null, 2));
console.log(`Match report → ${reportPath} (${matchReport.length} entries)`);
