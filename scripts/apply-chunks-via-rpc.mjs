// Apply all SQL chunks in supabase/migrations/_chunks/ via Supabase RPC
// (uses the _tmp_exec_sql function created earlier).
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

const chunksDir = process.argv[2] === "--full"
  ? "supabase/migrations"
  : "supabase/migrations/_chunks";
const pattern = process.argv[2] === "--full" ? /^20260515_00[2-5]_exercise_library/ : /\.sql$/;
const files = fs.readdirSync(chunksDir).filter((f) => f.endsWith(".sql") && pattern.test(f)).sort();

const skipList = new Set(process.argv.slice(2)); // optional: pass file names to skip

let ok = 0, failed = 0;
for (const f of files) {
  if (skipList.has(f)) {
    console.log(`[skip] ${f}`);
    continue;
  }
  const sql = fs.readFileSync(path.join(chunksDir, f), "utf8");
  process.stdout.write(`[apply] ${f} (${sql.length} bytes) ... `);
  const t0 = Date.now();
  const { error } = await supabase.rpc("_tmp_exec_sql", { p_sql: sql });
  const dt = Date.now() - t0;
  if (error) {
    console.log(`FAILED in ${dt}ms — ${error.message}`);
    failed++;
  } else {
    console.log(`OK in ${dt}ms`);
    ok++;
  }
}

const { count, error: countErr } = await supabase
  .from("exercise_library")
  .select("*", { count: "exact", head: true })
  .is("doctor_id", null);

if (!countErr) console.log(`\n[total seed rows now] ${count}`);
console.log(`[summary] ${ok} ok / ${failed} failed`);
process.exit(failed > 0 ? 2 : 0);
