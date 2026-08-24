// Split a big multi-row INSERT migration file into smaller SQL chunks,
// each a syntactically-valid INSERT INTO ... VALUES (...) ON CONFLICT ... ; statement.
// Usage: node scripts/split-exercise-migration.mjs <input.sql> <rows-per-chunk>
import fs from "node:fs";
import path from "node:path";

const inputPath = process.argv[2];
const rowsPerChunk = parseInt(process.argv[3] ?? "20", 10);
if (!inputPath) {
  console.error("Usage: node scripts/split-exercise-migration.mjs <input.sql> [rows-per-chunk=20]");
  process.exit(1);
}

const rawSql = fs.readFileSync(inputPath, "utf8");
// Strip line comments (-- ... up to EOL) which can break parsing.
const sql = rawSql.split(/\r?\n/).map((line) => {
  // Only strip if -- is OUTSIDE a string. Cheap heuristic: count quotes before --
  const idx = line.indexOf("--");
  if (idx === -1) return line;
  const before = line.slice(0, idx);
  const quoteCount = (before.match(/'/g) || []).length;
  // If even number of quotes (closed), the -- is outside a string → safe to strip.
  if (quoteCount % 2 === 0) return before.trimEnd();
  return line;
}).join("\n");

// Extract the INSERT INTO ... VALUES prefix
const valuesMatch = sql.match(/INSERT INTO[\s\S]*?VALUES\s*/);
if (!valuesMatch) {
  console.error("Could not locate INSERT INTO ... VALUES prefix");
  process.exit(2);
}
const prefix = valuesMatch[0].trimEnd() + "\n";

// Extract ON CONFLICT clause
const onConflictMatch = sql.match(/ON CONFLICT[\s\S]*?;$/m);
const suffix = onConflictMatch ? onConflictMatch[0] : "ON CONFLICT (name, muscle_group, doctor_id) DO NOTHING;";

// Extract rows by splitting between INSERT prefix and ON CONFLICT
const between = sql.slice(valuesMatch.index + valuesMatch[0].length, onConflictMatch ? onConflictMatch.index : sql.length);

// Parse rows: each row begins with `  (` and ends with `  )` followed by either `,` or whitespace before suffix
// Simple approach: track paren depth, split when depth returns to 0 outside string literals
const rows = [];
let depth = 0;
let start = -1;
let inStr = false;
for (let i = 0; i < between.length; i++) {
  const ch = between[i];
  if (ch === "'" && between[i - 1] !== "\\") {
    // toggle string mode unless it's an escaped quote ('')
    if (between[i + 1] === "'") { i++; continue; }
    inStr = !inStr;
    continue;
  }
  if (inStr) continue;
  if (ch === "(") {
    if (depth === 0) start = i;
    depth++;
  } else if (ch === ")") {
    depth--;
    if (depth === 0 && start !== -1) {
      rows.push(between.slice(start, i + 1));
      start = -1;
    }
  }
}

console.error(`[split] parsed ${rows.length} rows from ${inputPath}`);

const baseName = path.basename(inputPath, ".sql");
const dir = path.dirname(inputPath);
const outDir = path.join(dir, "_chunks");
fs.mkdirSync(outDir, { recursive: true });

let chunkIndex = 0;
for (let i = 0; i < rows.length; i += rowsPerChunk) {
  chunkIndex++;
  const slice = rows.slice(i, i + rowsPerChunk);
  const chunk = prefix + slice.map((r) => "  " + r).join(",\n") + "\n" + suffix + "\n";
  const outPath = path.join(outDir, `${baseName}_chunk_${String(chunkIndex).padStart(2, "0")}.sql`);
  fs.writeFileSync(outPath, chunk);
  console.error(`[split]   wrote ${outPath} (${slice.length} rows, ${chunk.length} bytes)`);
}
console.error(`[split] done: ${chunkIndex} chunks`);
